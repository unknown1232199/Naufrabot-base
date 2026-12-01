// Menú reducido: esta instalación solo crea stickers con sonido.
const Menu = (timeFt, Bot, prefixo) => `🔊 *STICKERS CON SONIDO*

1. Responde a una foto, video, GIF o sticker con *${prefixo}stickersonido*.
2. Si el video tiene sonido, se usa ese mismo audio.
3. Si es una imagen, GIF o sticker, envía después un audio o nota de voz de hasta 10 segundos.

El bot enviará un sticker que reproduce el sonido al tocarlo. 🎶`

module.exports = Menu
