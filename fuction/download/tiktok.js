const fs = require('fs')
const os = require('os')
const path = require('path')
const crypto = require('crypto')
const { execFile } = require('child_process')
const { main: instalarYtDlp, BIN_PATH } = require('../../scripts/install-yt-dlp')

const MAX_BYTES_DEFAULT = 40 * 1024 * 1024
let instalacionIntentada = null

function ejecutar(comando, args, timeout) {
  return new Promise((resolve, reject) => {
    execFile(comando, args, {
      timeout,
      maxBuffer: 4 * 1024 * 1024,
      windowsHide: true
    }, (error, stdout, stderr) => {
      if (error) {
        error.stdout = stdout
        error.stderr = stderr
        return reject(error)
      }
      resolve({ stdout: String(stdout || ''), stderr: String(stderr || '') })
    })
  })
}

async function ejecutarYtDlp(url, output, timeout) {
  const args = [
    '--no-warnings',
    '--no-progress',
    '--no-playlist',
    '--no-part',
    '--socket-timeout', '30',
    '--retries', '2',
    '--fragment-retries', '2',
    '--max-filesize', '40M',
    '-f', 'bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/best[ext=mp4]/best',
    '--merge-output-format', 'mp4',
    '-o', output,
    url
  ]

  const intentos = [
    { command: BIN_PATH, args },
    { command: 'yt-dlp', args },
    { command: 'python3', args: ['-m', 'yt_dlp', ...args] },
    { command: 'python', args: ['-m', 'yt_dlp', ...args] }
  ]

  async function probar() {
    let ultimoError
    for (const intento of intentos) {
      try {
        await ejecutar(intento.command, intento.args, timeout)
        return null
      } catch (error) {
        ultimoError = error
        const detalle = String(error.stderr || error.message || '')
        const noDisponible = error.code === 'ENOENT' ||
          /No module named yt_dlp|No module named 'yt_dlp'|can't open file/i.test(detalle)
        if (!noDisponible) throw new Error(detalle.trim().slice(-1200) || error.message)
      }
    }
    return ultimoError
  }

  let error = await probar()
  if (!error) return

  if (!instalacionIntentada) {
    instalacionIntentada = instalarYtDlp()
  }
  const binario = await instalacionIntentada
  if (binario) {
    try {
      await ejecutar(binario, args, timeout)
      return
    } catch (retryError) {
      const detalle = String(retryError.stderr || retryError.message || '')
      throw new Error(detalle.trim().slice(-1200) || retryError.message)
    }
  }

  throw new Error('No encuentro yt-dlp y tampoco se pudo descargar el binario oficial. Detalle: ' + (error?.message || 'comando no disponible'))
}

async function descargarTikTok(url, options = {}) {
  const maxBytes = Number(options.maxBytes) || MAX_BYTES_DEFAULT
  const timeout = Number(options.timeout) || 120000
  const dir = path.join(os.tmpdir(), 'naufra-tiktok-' + crypto.randomBytes(8).toString('hex'))
  fs.mkdirSync(dir, { recursive: true })

  try {
    const output = path.join(dir, 'video.%(ext)s')
    await ejecutarYtDlp(url, output, timeout)

    const archivos = fs.readdirSync(dir)
      .map(nombre => path.join(dir, nombre))
      .filter(archivo => {
        try { return fs.statSync(archivo).isFile() && !archivo.endsWith('.part') } catch (_) { return false }
      })
    if (!archivos.length) throw new Error('yt-dlp terminó sin generar un archivo de video')

    archivos.sort((a, b) => fs.statSync(b).size - fs.statSync(a).size)
    const archivo = archivos[0]
    const stat = fs.statSync(archivo)
    if (!stat.size) throw new Error('El video descargado está vacío')
    if (stat.size > maxBytes) throw new Error('El video supera el límite de 40 MB')

    const buffer = fs.readFileSync(archivo)
    if (buffer.length < 12 || buffer.subarray(4, 8).toString() !== 'ftyp') {
      throw new Error('yt-dlp no devolvió un video MP4 válido')
    }
    return buffer
  } finally {
    try { fs.rmSync(dir, { recursive: true, force: true }) } catch (_) {}
  }
}

module.exports = { descargarTikTok }
