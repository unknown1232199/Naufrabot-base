// 🔊 STICKERS CON SONIDO (WhatsApp los lanzó el 24/11/2026)
//
// Cómo se usa:
//   1) Responde a una foto, video, GIF o sticker con /stickersonido
//      · Si es un VIDEO con sonido, el bot usa el sonido del mismo video y listo.
//   2) Si es foto, GIF, sticker o video sin sonido: envía un audio o nota de voz (máx. 10 s) en 2 minutos
//   → el bot manda UN sticker que suena al tocarlo.
//
// Cómo funciona por dentro (igual que WhatsApp):
//   Message.audioStickerMessage (campo 134, FutureProofMessage)
//     └ message.stickerMessage (campo 26)
//         └ stickerMessage.audioMessage (campo 26 dentro del sticker) ← el sonido (OGG Opus)
// Baileys 7.0.0-rc14 todavía no conoce esos campos y los borraría al enviar, así que el mensaje
// se arma aquí en bytes ("en crudo"). Si algo falla, se manda el sticker y el audio por separado.

const fs = require('fs')
const os = require('os')
const path = require('path')
const crypto = require('crypto')
const { execFile } = require('child_process')

const ESPERA_MS = 2 * 60 * 1000
const MAX_SEG = 10
const pendientes = new Map() // `${chat}|${persona}` → { webp, animado, ts }

const _b = {}
async function baileys() {
  if (!_b.ok) { Object.assign(_b, await import('@whiskeysockets/baileys')); _b.ok = true }
  return _b
}
const pick = (b, k) => b[k] || (b.default && b.default[k])

// ---------------------------------------------------------------- protobuf a mano
function varint(n) {
  const out = []
  n = Number(n)
  while (n > 127) { out.push((n & 0x7f) | 0x80); n = Math.floor(n / 128) }
  out.push(n)
  return Buffer.from(out)
}
// campo "length-delimited" (tipo 2): tag + largo + bytes
const campo = (num, bytes) => Buffer.concat([varint(num * 8 + 2), varint(bytes.length), Buffer.from(bytes)])

// Message con audioStickerMessage, en bytes
// Baileys no conoce los campos nuevos de sound stickers. Conservamos el
// mensaje StickerMessage normal para que genere el stanza mediatype="sticker"
// y solo cambiamos su serialización protobuf al formato nativo de WhatsApp.
let parcheado = false
function parchearEncode(proto) {
  if (parcheado) return
  parcheado = true
  const orig = proto.Message.encode.bind(proto.Message)
  const comoWriter = bytes => ({ finish: () => new Uint8Array(bytes) })

  proto.Message.encode = function (m, w) {
    if (m && !w && m.stickerMessage && m.stickerMessage.audioMessage) {
      const resto = { ...m }
      const sticker = { ...m.stickerMessage }
      const audio = sticker.audioMessage
      delete sticker.audioMessage
      delete resto.stickerMessage

      const base = Buffer.from(orig(resto).finish())
      const stickerBase = Buffer.from(proto.Message.StickerMessage.encode(sticker).finish())
      const audioBytes = Buffer.from(proto.Message.AudioMessage.encode(audio).finish())
      const premiumCero = Buffer.from([0xc0, 0x01, 0x00])
      const stickerConSonido = Buffer.concat([
        stickerBase,
        premiumCero,
        campo(26, audioBytes)
      ])
      const wrapper = campo(134, campo(1, campo(26, stickerConSonido)))
      return comoWriter(Buffer.concat([base, wrapper]))
    }

    const dsm = m && m.deviceSentMessage
    if (!w && dsm && dsm.message && dsm.message.stickerMessage && dsm.message.stickerMessage.audioMessage) {
      const resto = { ...m }
      delete resto.deviceSentMessage
      const base = Buffer.from(orig(resto).finish())
      const partes = []
      if (dsm.destinationJid) partes.push(campo(1, Buffer.from(String(dsm.destinationJid))))
      partes.push(campo(2, Buffer.from(proto.Message.encode(dsm.message).finish())))
      if (dsm.phash) partes.push(campo(3, Buffer.from(String(dsm.phash))))
      return comoWriter(Buffer.concat([base, campo(31, Buffer.concat(partes))]))
    }

    return orig(m, w)
  }
}

// ---------------------------------------------------------------- audio
function ffmpeg(args) {
  return new Promise((ok, mal) => execFile('ffmpeg', args, { timeout: 60000 }, e => e ? mal(e) : ok()))
}
function duracion(archivo) {
  return new Promise(ok => execFile('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', archivo], (e, out) => ok(e ? 0 : Math.ceil(Number(out) || 0))))
}
// ¿El video trae sonido de verdad? (pista de audio y que no sea puro silencio)
async function tieneSonido(buffer) {
  const archivo = path.join(os.tmpdir(), crypto.randomBytes(6).toString('hex') + '.mp4')
  fs.writeFileSync(archivo, buffer)
  try {
    // Basta comprobar que exista una pista de audio. volumedetect obligaba a decodificar
    // todo el video y duplicaba el trabajo en hostings con CPU limitada.
    const pistas = await new Promise(ok => execFile('ffprobe', [
      '-v', 'error', '-select_streams', 'a:0',
      '-show_entries', 'stream=index', '-of', 'csv=p=0', archivo
    ], { timeout: 15000 }, (e, out) => ok(e ? '' : String(out).trim())))
    return !!pistas
  } catch (e) { return false } finally {
    try { fs.unlinkSync(archivo) } catch (e) {}
  }
}

async function ajustarVideo(buffer) {
  const id = crypto.randomBytes(6).toString('hex')
  const entrada = path.join(os.tmpdir(), id + '.in.mp4')
  const salida = path.join(os.tmpdir(), id + '.out.mp4')
  fs.writeFileSync(entrada, buffer)
  try {
    const dur = await new Promise((ok, mal) => execFile('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', entrada], (e, out) => {
      if (e) return mal(e)
      const n = Number(String(out).trim())
      return Number.isFinite(n) && n > 0 ? ok(n) : mal(new Error('No se pudo leer la duración del video'))
    }))
    if (dur <= MAX_SEG) return buffer
    const factor = dur / MAX_SEG
    const tieneAudio = await new Promise(ok => execFile('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', entrada], (e, out) => ok(!e && !!String(out).trim())))
    const filtros = []
    let restante = factor
    while (restante > 2) { filtros.push('atempo=2'); restante /= 2 }
    filtros.push('atempo=' + restante.toFixed(6))
    const args = ['-y', '-i', entrada, '-map', '0:v:0', '-vf', 'setpts=PTS/' + factor.toFixed(8)]
    if (tieneAudio) args.push('-map', '0:a:0?', '-af', filtros.join(','))
    args.push('-t', String(MAX_SEG), '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '30', '-pix_fmt', 'yuv420p')
    if (tieneAudio) args.push('-c:a', 'aac', '-b:a', '96k')
    args.push('-movflags', '+faststart', salida)
    await ffmpeg(args)
    return fs.readFileSync(salida)
  } finally {
    try { fs.unlinkSync(entrada) } catch (e) {}
    try { fs.unlinkSync(salida) } catch (e) {}
  }
}

async function aOpus(buffer) {
  const id = crypto.randomBytes(6).toString('hex')
  const entrada = path.join(os.tmpdir(), id + '.in')
  const salida = path.join(os.tmpdir(), id + '.ogg')
  fs.writeFileSync(entrada, buffer)
  try {
    // Una sola pasada: mono/48 kHz/32 kbps. La conversión anterior codificaba
    // primero a estéreo y volvía a codificar el mismo audio a mono.
    await ffmpeg([
      '-y', '-i', entrada, '-vn', '-t', String(MAX_SEG),
      '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '32k',
      '-threads', '1', salida
    ])
    const seg = Math.max(1, Math.min(MAX_SEG, await duracion(salida)))
    return { ogg: fs.readFileSync(salida), seg }
  } finally {
    for (const archivo of [entrada, salida]) {
      try { fs.unlinkSync(archivo) } catch (e) {}
    }
  }
}

function agregarExifSonido(webp, audio) {
  if (webp.toString('ascii', 0, 4) !== 'RIFF' || webp.toString('ascii', 8, 12) !== 'WEBP') throw new Error('El sticker generado no es un WebP válido')
  const json = Buffer.from(JSON.stringify({
    'sticker-pack-id': 'com.whatsapp.soundsticker',
    'sticker-pack-name': 'Sound Sticker',
    'sticker-pack-publisher': 'NaufraBot',
    emojis: ['🔊'],
    'sound-sha256': crypto.createHash('sha256').update(audio).digest('base64')
  }), 'utf8')
  const header = Buffer.from([0x49,0x49,0x2a,0x00,0x08,0x00,0x00,0x00,0x01,0x00,0x41,0x57,0x07,0x00,0x00,0x00,0x00,0x00,0x16,0x00,0x00,0x00])
  header.writeUInt32LE(json.length, 14)
  const exif = Buffer.concat([header, json])
  const chunk = (name, data) => {
    const h = Buffer.alloc(8)
    h.write(name, 0, 4, 'ascii')
    h.writeUInt32LE(data.length, 4)
    return Buffer.concat([h, data, data.length % 2 ? Buffer.from([0]) : Buffer.alloc(0)])
  }
  const chunks = []
  let offset = 12
  let tieneVp8x = false
  while (offset + 8 <= webp.length) {
    const name = webp.toString('ascii', offset, offset + 4)
    const size = webp.readUInt32LE(offset + 4)
    const start = offset + 8
    const end = start + size
    if (end > webp.length) throw new Error('WebP truncado')
    if (name !== 'EXIF') {
      const data = Buffer.from(webp.subarray(start, end))
      if (name === 'VP8X') {
        if (data.length < 10) throw new Error('Cabecera VP8X inválida')
        data[0] |= 0x08
        tieneVp8x = true
      }
      chunks.push(chunk(name, data))
    }
    offset = end + (size % 2)
  }
  if (!tieneVp8x) throw new Error('El WebP no contiene cabecera VP8X')
  chunks.push(chunk('EXIF', exif))
  const body = Buffer.concat(chunks)
  const out = Buffer.alloc(12)
  out.write('RIFF', 0, 4, 'ascii')
  out.writeUInt32LE(body.length + 4, 4)
  out.write('WEBP', 8, 4, 'ascii')
  return Buffer.concat([out, body])
}

// ---------------------------------------------------------------- envío
async function enviar(sock, jid, webp, animado, audioBuffer, quoted) {
  const b = await baileys()
  const proto = pick(b, 'proto')
  const prepare = pick(b, 'prepareWAMessageMedia')
  const generar = pick(b, 'generateWAMessageFromContent')
  const tAudio = Date.now()
  const { ogg, seg } = await aOpus(audioBuffer)
  const msAudio = Date.now() - tAudio
  webp = agregarExifSonido(webp, ogg)

  try {
    parchearEncode(proto)
    const opts = { upload: sock.waUploadToServer }
    const tSubida = Date.now()
    const [s, a] = await Promise.all([
      prepare({ sticker: webp }, opts),
      prepare({ audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: false, seconds: seg }, opts)
    ])
    console.log('[stickersonido] opus:', msAudio + 'ms | subida:', (Date.now() - tSubida) + 'ms')

    const stickerMessage = s.stickerMessage
    stickerMessage.isAnimated = !!animado
    stickerMessage.width = stickerMessage.width || 512
    stickerMessage.height = stickerMessage.height || 512
    stickerMessage.audioMessage = a.audioMessage
    stickerMessage.audioMessage.mimetype = 'audio/ogg; codecs=opus'
    stickerMessage.audioMessage.ptt = false
    stickerMessage.audioMessage.seconds = seg
    if (quoted && quoted.key) {
      stickerMessage.contextInfo = {
        stanzaId: quoted.key.id,
        participant: quoted.key.participant || quoted.key.remoteJid,
        quotedMessage: quoted.message
      }
    }

    // Generar un mensaje de sticker estándar. El parche protobuf lo convierte
    // en audioStickerMessage(134) sin perder el tipo de stanza de sticker.
    const waMsg = generar(jid, { stickerMessage }, { userJid: sock.user && sock.user.id })
    const tEnvio = Date.now()
    await sock.relayMessage(jid, waMsg.message, { messageId: waMsg.key.id })
    console.log('[stickersonido] envío nativo:', (Date.now() - tEnvio) + 'ms')
    return { ok: true }
  } catch (e) {
    console.log('[stickersonido] envío como sticker con sonido falló, mando por separado:', e.message)
    await sock.sendMessage(jid, { sticker: webp }, { quoted })
    await sock.sendMessage(jid, { audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted })
    return { ok: false, error: e.message }
  }
}

// ---------------------------------------------------------------- comando
const clave = (chat, persona) => `${chat}|${String(persona || '').split('@')[0].split(':')[0]}`

async function bufferDe(sock, media, tipo, citado, chat) {
  const vu = require('./vistaunica.js')
  if (citado) {
    const r = await vu.obtener(sock, citado.id, citado.msg, chat, citado.autor)
    if (r && r.buffer) return r.buffer
  }
  return vu.descargarMedia(media, tipo)
}

async function iniciar(ctx) {
  const { naufra, info, from, reply, prefix, pushname, botName } = ctx
  const vu = require('./vistaunica.js')
  const c = info.message?.extendedTextMessage?.contextInfo
  const propio = vu.extraer(info.message)
  const citado = c?.quotedMessage ? vu.extraer(c.quotedMessage) : null
  const sel = (propio && ['image', 'video', 'sticker'].includes(propio.tipo)) ? { ...propio, cit: null }
    : (citado && ['image', 'video', 'sticker'].includes(citado.tipo)) ? { ...citado, cit: { id: c.stanzaId, msg: c.quotedMessage, autor: c.participant } }
    : null
  if (!sel) return void reply(
`🔊 *STICKER CON SONIDO*

1️⃣ Responde a una *foto, video, GIF o sticker* con *${prefix}stickersonido*
2️⃣ Si es un *video con sonido*, el bot usa ese mismo sonido 🎬
3️⃣ Si es foto, GIF o sticker, luego envía un *audio o nota de voz* (máx. ${MAX_SEG} s)

Y listo: un sticker que suena al tocarlo 🎶`)

  let webp, animado = false, buf, audioEnVideo = false
  const esGif = sel.tipo === 'video' && !!sel.media.gifPlayback
  try {
    const tDescarga = Date.now()
    buf = await bufferDe(naufra, sel.media, sel.tipo, sel.cit, from)
    const msDescarga = Date.now() - tDescarga
    if (sel.tipo === 'sticker') {
      webp = buf
      animado = !!sel.media.isAnimated
    } else {
      const { imageToWebp, videoToWebp } = require('../../fuction/sticker/exif.js')
      if (sel.tipo === 'video' && !esGif) {
        // La inspección de audio es ligera: ejecutarla en paralelo con WebP evita
        // sumar el tiempo de ffprobe al tiempo de conversión del video.
        const tProceso = Date.now()
        const resultados = await Promise.all([videoToWebp(buf), tieneSonido(buf)])
        webp = resultados[0]
        audioEnVideo = resultados[1]
        console.log('[stickersonido] descarga:', msDescarga + 'ms | video+audio:', (Date.now() - tProceso) + 'ms')
      } else {
        webp = sel.tipo === 'image' ? await imageToWebp(buf) : await videoToWebp(buf)
        console.log('[stickersonido] descarga:', msDescarga + 'ms | conversion:', (Date.now() - tDescarga - msDescarga) + 'ms')
      }
      animado = sel.tipo === 'video'
    }
  } catch (e) {
    console.log('[stickersonido] preparación:', e.message)
    return void reply('❌ No pude preparar la imagen. Si es antigua, reenvíala e inténtalo de nuevo.')
  }
  // 🎬 Video con sonido (no GIF): se usa el sonido del mismo video, sin pedir audio
  if (sel.tipo === 'video' && !esGif && audioEnVideo) {
    try {
      const r = await enviar(naufra, from, webp, animado, buf, info)
      if (!r.ok) reply('⚠️ No pude unir el sonido al sticker, así que te los mandé por separado.')
    } catch (e) {
      console.log('[stickersonido] video:', e.message)
      reply('❌ No pude crear el sticker con sonido. Intenta con otro video.')
      return false
    }
    return true
  }
  pendientes.set(clave(from, info.key.participant || from), { webp, animado, ts: Date.now() })
  if (sel.tipo === 'video' && !esGif) { reply(`🔇 Ese video no tiene sonido. Envía un *audio o nota de voz* (máx. ${MAX_SEG} s).\n⏳ Tienes 2 minutos.`); return true }
  reply(`🎙️ ¡Imagen lista! Ahora envía un *audio o nota de voz* (máx. ${MAX_SEG} s).\n⏳ Tienes 2 minutos.`)
  return true
}

function hayPendiente(chat, persona) {
  const p = pendientes.get(clave(chat, persona))
  if (!p) return false
  if (Date.now() - p.ts > ESPERA_MS) { pendientes.delete(clave(chat, persona)); return false }
  return true
}

// Se llama con cada mensaje: si es el audio que esperábamos, arma el sticker
async function alRecibir(sock, info, chat) {
  const persona = info.key.participant || chat
  if (!hayPendiente(chat, persona)) return false
  const vu = require('./vistaunica.js')
  const c = info.message?.extendedTextMessage?.contextInfo
  const propio = vu.extraer(info.message)
  const citado = c?.quotedMessage ? vu.extraer(c.quotedMessage) : null
  const aud = propio && propio.tipo === 'audio' ? { m: propio, cit: null }
    : citado && citado.tipo === 'audio' ? { m: citado, cit: { id: c.stanzaId, msg: c.quotedMessage, autor: c.participant } } : null
  if (!aud) return false
  const p = pendientes.get(clave(chat, persona))
  pendientes.delete(clave(chat, persona))
  try {
    const tDescargaAudio = Date.now()
    const buf = await bufferDe(sock, aud.m.media, 'audio', aud.cit, chat)
    console.log('[stickersonido] descarga audio:', (Date.now() - tDescargaAudio) + 'ms')
    const r = await enviar(sock, chat, p.webp, p.animado, buf, info)
    if (!r.ok) await sock.sendMessage(chat, { text: '⚠️ No pude unir el sonido al sticker, así que te los mandé por separado.' }, { quoted: info })
  } catch (e) {
    console.log('[stickersonido]', e.message)
    await sock.sendMessage(chat, { text: '❌ No pude crear el sticker con sonido. Intenta con otro audio.' }, { quoted: info }).catch(() => {})
  }
  return true
}

module.exports = { iniciar, alRecibir, hayPendiente, armarBytes, parchearEncode, campo, varint, _pendientes: pendientes, _tieneSonido: tieneSonido, _ajustarVideo: ajustarVideo, _agregarExifSonido: agregarExifSonido }
