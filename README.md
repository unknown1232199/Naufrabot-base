# NaufraBot · Stickers con sonido 🔊

Bot de WhatsApp especializado en crear stickers animados con sonido.

## Funciones

### Sticker con sonido

Comando principal:

```text
/stickersonido
```

También acepta `/stickeraudio`, `/saudio`, `/ssonido` y `/stickersound`.

1. Responde a una foto, video, GIF o sticker con el comando.
2. Si es un video con sonido, utiliza el audio del propio video.
3. Si es una foto, GIF, sticker o video sin sonido, envía después un audio o nota de voz dentro de los 2 minutos.

Límites actuales:
- Audio del sticker: máximo 10 segundos.
- Animación WebP: máximo 5 segundos.
- Video de origen para sticker con sonido: hasta 40 segundos.
- El sticker animado se limita a los primeros 5 segundos; el audio se procesa con su propio límite de 10 segundos.

### TikTok a sticker animado

Comandos:

```text
/TTDsticker https://www.tiktok.com/...
/Tsticker https://www.tiktok.com/...
```

Descarga el video de TikTok y lo convierte en sticker WebP animado de hasta 5 segundos. Límite de descarga: 40 MB. Requiere configurar `NAUFRA_KEY` en `settings/settings.json`.

## Requisitos

- Node.js 18.17 o superior.
- FFmpeg (el proyecto incluye `ffmpeg-static`).
- Baileys fijado en `7.0.0-rc14`.

## Instalación

```bash
git clone https://github.com/unknown1232199/Naufrabot-base
cd Naufrabot-base
npm install
npm start
```

En el primer inicio, introduce el número de WhatsApp para recibir el código de vinculación. La sesión se guarda en la carpeta `session`.

## Configuración

Edita `settings/settings.json` para configurar el nombre del bot, prefijo, dueño y `NAUFRA_KEY`.

El parche de WAProto para stickers con sonido y la instalación de yt-dlp se intentan automáticamente durante `npm install`.

## Ayuda en WhatsApp

Usa `/help` o `/menu` para ver los comandos disponibles.

## Reconexión

El proceso conserva la sesión ante cortes de conexión y programa reintentos automáticos. Un cierre de sesión explícito de WhatsApp (`loggedOut`) requiere volver a vincular el dispositivo.
