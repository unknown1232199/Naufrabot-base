const { spawnSync } = require('child_process')

function intentar(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit', timeout: 180000 })
  return !result.error && result.status === 0
}

function main() {
  const interpretes = ['python3', 'python']
  const variantes = [
    ['-m', 'pip', 'install', '--user', '--upgrade', '--disable-pip-version-check', 'yt-dlp'],
    ['-m', 'pip', 'install', '--user', '--break-system-packages', '--upgrade', '--disable-pip-version-check', 'yt-dlp']
  ]

  for (const python of interpretes) {
    for (const args of variantes) {
      if (intentar(python, args)) {
        console.log('[yt-dlp] Instalación lista mediante ' + python)
        return
      }
    }
  }

  console.warn('[yt-dlp] No se pudo instalar automáticamente. Instálalo en la consola del servidor con: python3 -m pip install --user -U yt-dlp')
}

main()
