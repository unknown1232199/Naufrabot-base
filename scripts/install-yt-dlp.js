const { spawnSync } = require('child_process')

const interpretes = ['python3', 'python']
const variantes = [
  ['-m', 'pip', 'install', '--user', '--upgrade', '--disable-pip-version-check', 'yt-dlp'],
  ['-m', 'pip', 'install', '--user', '--break-system-packages', '--upgrade', '--disable-pip-version-check', 'yt-dlp']
]

function ejecutar(command, args) {
  return spawnSync(command, args, {
    encoding: 'utf8',
    timeout: 180000,
    windowsHide: true
  })
}

function moduloDisponible(python) {
  const result = ejecutar(python, ['-c', 'import yt_dlp'])
  return !result.error && result.status === 0
}

function main() {
  for (const python of interpretes) {
    if (moduloDisponible(python)) {
      console.log('[yt-dlp] Disponible mediante ' + python)
      return true
    }

    for (const args of variantes) {
      const result = ejecutar(python, args)
      if (!result.error && result.status === 0 && moduloDisponible(python)) {
        console.log('[yt-dlp] Instalado correctamente mediante ' + python)
        return true
      }
    }
  }

  console.warn('[yt-dlp] No se pudo instalar automáticamente. Se volverá a intentar cuando se solicite una descarga.')
  return false
}

if (require.main === module) main()

module.exports = { main }
