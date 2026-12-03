const fs = require('fs')
const path = require('path')
const https = require('https')
const { Readable, Transform } = require('stream')
const { pipeline } = require('stream/promises')

const BIN_DIR = path.join(__dirname, '..', 'bin')
const BIN_PATH = path.join(BIN_DIR, process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp')

function assetForPlatform() {
  if (process.platform === 'linux' && process.arch === 'x64') return 'yt-dlp_linux'
  if (process.platform === 'linux' && process.arch === 'arm64') return 'yt-dlp_linux_aarch64'
  if (process.platform === 'darwin') return 'yt-dlp_macos'
  if (process.platform === 'win32' && process.arch === 'x64') return 'yt-dlp.exe'
  if (process.platform === 'win32' && process.arch === 'arm64') return 'yt-dlp_arm64.exe'
  throw new Error('Plataforma no compatible con el binario oficial: ' + process.platform + '/' + process.arch)
}

function descargar(url, destino, redirecciones = 0) {
  return new Promise((resolve, reject) => {
    if (redirecciones > 5) return reject(new Error('Demasiadas redirecciones al descargar yt-dlp'))

    https.get(url, response => {
      if ([301, 302, 303, 307, 308].includes(response.statusCode)) {
        const next = response.headers.location
        response.resume()
        if (!next) return reject(new Error('GitHub devolvió una redirección sin destino'))
        return descargar(new URL(next, url).toString(), destino, redirecciones + 1).then(resolve, reject)
      }

      if (response.statusCode !== 200) {
        response.resume()
        return reject(new Error('Descarga de yt-dlp falló: HTTP ' + response.statusCode))
      }

      let total = 0
      const limite = 100 * 1024 * 1024
      const control = new Transform({
        transform(chunk, encoding, callback) {
          total += chunk.length
          if (total > limite) return callback(new Error('El binario de yt-dlp supera el límite permitido'))
          callback(null, chunk)
        }
      })

      pipeline(response, control, fs.createWriteStream(destino))
        .then(resolve)
        .catch(reject)
    }).on('error', reject)
  })
}

function validarBinario(file) {
  const fd = fs.openSync(file, 'r')
  const header = Buffer.alloc(4)
  try { fs.readSync(fd, header, 0, 4, 0) } finally { fs.closeSync(fd) }

  if (process.platform === 'linux' && header.subarray(0, 4).toString('hex') !== '7f454c46') {
    throw new Error('El archivo descargado no es un ejecutable ELF válido')
  }
  if (process.platform === 'win32' && header.subarray(0, 2).toString() !== 'MZ') {
    throw new Error('El archivo descargado no es un ejecutable de Windows válido')
  }
  if (process.platform === 'darwin' && !['feedfacf', 'cffaedfe', 'feedface', 'cefaedfe'].includes(header.subarray(0, 4).toString('hex'))) {
    throw new Error('El archivo descargado no es un ejecutable macOS válido')
  }
}

async function main() {
  if (fs.existsSync(BIN_PATH)) {
    try {
      validarBinario(BIN_PATH)
      if (process.platform !== 'win32') fs.chmodSync(BIN_PATH, 0o755)
      console.log('[yt-dlp] Binario local disponible: ' + BIN_PATH)
      return BIN_PATH
    } catch (_) {
      try { fs.unlinkSync(BIN_PATH) } catch (_) {}
    }
  }

  const asset = assetForPlatform()
  const url = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/' + asset
  fs.mkdirSync(BIN_DIR, { recursive: true })
  const temporal = BIN_PATH + '.download'

  try {
    await descargar(url, temporal)
    validarBinario(temporal)
    if (process.platform !== 'win32') fs.chmodSync(temporal, 0o755)
    fs.renameSync(temporal, BIN_PATH)
    console.log('[yt-dlp] Instalado desde el binario oficial: ' + asset)
    return BIN_PATH
  } catch (error) {
    try { fs.unlinkSync(temporal) } catch (_) {}
    console.warn('[yt-dlp] No se pudo instalar el binario oficial: ' + error.message)
    return null
  }
}

if (require.main === module) {
  main().catch(error => {
    console.warn('[yt-dlp] Instalación automática fallida: ' + error.message)
  })
}

module.exports = { main, BIN_PATH }
