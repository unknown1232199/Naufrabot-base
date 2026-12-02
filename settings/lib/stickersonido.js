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
// Baileys 7.0.0-rc14 todavía no conoce los campos de sonido. Se conserva el envío multimedia normal de Baileys
// y se añade el campo protobuf 134 junto con el audio y el hash EXIF que WhatsApp necesita.

const fs = require('fs')
const os = require('os')
const path = require('path')
const crypto = require('crypto')
const { execFile } = require('child_process')
const ffmpegPath = process.env.FFMPEG_PATH || require('ffmpeg-static') || 'ffmpeg'

const ESPERA_MS = 2 * 60 * 1000
const MAX_SEG = 10
const pendientes = new Map() // `${chat}|${persona}` → { webp, animado, ts }

const _b = {}
async function baileys() {
  if (!_b.ok) { Object.assign(_b, await import('@whiskeysockets/baileys')); _b.ok = true }
  return _b
}
const pick = (b, k) => b[k] || (b.default && b.default[k])

// ---------------------------------------------------------------- codec nativo de sound stickers para Baileys rc14
const INSTALLED = Symbol.for('naufra.soundStickerCodec.installed')
const ATTACHMENT = Symbol.for('naufra.soundStickerCodec.attachment')
const pendingWeak = new WeakMap()
const pendingByHash = new Map()

function cloneOmit(obj, omitted) {
  const copy = Object.create(Object.getPrototypeOf(obj) || Object.prototype)
  for (const key of Object.keys(obj)) if (!omitted.has(key)) copy[key] = obj[key]
  return copy
}

function registrarAudioSticker(stickerMessage, audioBytes) {
  const entry = { audioBytes: Buffer.from(audioBytes), premium: 0, emojis: '🔊', ts: Date.now() }
  pendingWeak.set(stickerMessage, entry)
  try { Object.defineProperty(stickerMessage, ATTACHMENT, { value: entry, enumerable: false, configurable: true }) } catch (e) {}
  if (stickerMessage.fileEncSha256) {
    const key = Buffer.from(stickerMessage.fileEncSha256).toString('hex')
    pendingByHash.set(key, entry)
  }
}

function buscarAudioSticker(stickerMessage) {
  if (!stickerMessage || typeof stickerMessage !== 'object') return null
  if (stickerMessage[ATTACHMENT]) return stickerMessage[ATTACHMENT]
  if (pendingWeak.has(stickerMessage)) return pendingWeak.get(stickerMessage)
  if (stickerMessage.fileEncSha256) {
    const key = Buffer.from(stickerMessage.fileEncSha256).toString('hex')
    const entry = pendingByHash.get(key)
    if (entry && Date.now() - entry.ts < 10 * 60 * 1000) return entry
    pendingByHash.delete(key)
  }
  return null
}

function instalarCodec(proto) {
  if (proto.Message[INSTALLED]) return
  const originalEncode = proto.Message.encode
  const hasNativeAudio = Object.prototype.hasOwnProperty.call(proto.Message.StickerMessage.prototype || {}, 'audioMessage')

  function escribirStickerConAudio(writer, sticker, attachment) {
    writer.uint32((26 << 3) | 2).fork()
    const clean = hasNativeAudio
      ? cloneOmit(sticker, new Set(['premium', 'emojis', 'audioMessage']))
      : sticker
    proto.Message.StickerMessage.encode(clean, writer)
    writer.uint32((24 << 3) | 0).uint32(attachment.premium || 0)
    if (attachment.emojis) writer.uint32((25 << 3) | 2).string(attachment.emojis)
    if (attachment.audioBytes?.length) writer.uint32((26 << 3) | 2).bytes(attachment.audioBytes)
    writer.ldelim()
  }

  proto.Message.encode = function encodeConAudioSticker(message, writer) {
    if (message && typeof message === 'object' && message.stickerMessage) {
      const attachment = buscarAudioSticker(message.stickerMessage)
      if (attachment) {
        const rest = cloneOmit(message, new Set(['stickerMessage', 'audioStickerMessage']))
        const out = originalEncode.call(this, rest, writer)
        out.uint32((134 << 3) | 2).fork()
        out.uint32((1 << 3) | 2).fork()
        escribirStickerConAudio(out, message.stickerMessage, attachment)
        out.ldelim()
        out.ldelim()
        return out
      }
    }
    return originalEncode.call(this, message, writer)
  }

  Object.defineProperty(proto.Message, INSTALLED, { value: true, enumerable: false })
}

// ---------------------------------------------------------------- audio
function ffmpeg(args) {
  return new Promise((ok, mal) => execFile(ffmpegPath, args, { timeout: 60000 }, e => e ? mal(e) : ok()))
}
function duracion(archivo) {
  return new Promise(ok => execFile(ffmpegPath, ['-i', archivo, '-f', 'null', '-'], { timeout: 30000 }, (e, out, err) => { const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(String(err || '')); ok(m ? Math.ceil(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])) : 0) }))
}
// Comprueba si el video tiene una pista de audio decodificable.
// No usamos volumedetect: puede dar falsos negativos con audios bajos o ciertos códecs.
async function tieneSonido(buffer) {
  const archivo = path.join(os.tmpdir(), crypto.randomBytes(6).toString('hex') + '.mp4')
  fs.writeFileSync(archivo, buffer)
  try {
    return await new Promise(resolve => execFile(
      ffmpegPath,
      ['-hide_banner', '-loglevel', 'error', '-i', archivo, '-map', '0:a:0', '-t', '0.25', '-f', 'null', '-'],
      { timeout: 30000 },
      error => resolve(!error)
    ))
  } catch (e) {
    return false
  } finally {
    try { fs.unlinkSync(archivo) } catch (e) {}
  }
}

async function aOpus(buffer, maxSeg = MAX_SEG) {
  const id = crypto.randomBytes(6).toString('hex')
  const entrada = path.join(os.tmpdir(), id + '.in'), salida = path.join(os.tmpdir(), id + '.ogg')
  fs.writeFileSync(entrada, buffer)
  try {
    await ffmpeg(['-y', '-hide_banner', '-loglevel', 'error', '-i', entrada, '-vn', '-map', '0:a:0', '-t', String(maxSeg), '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', '32k', '-vbr', 'on', '-application', 'voip', '-f', 'ogg', salida])
    const ogg = fs.readFileSync(salida)
    const seg = Math.max(1, Math.min(maxSeg, await duracion(salida)))
    const soundSha256 = crypto.createHash('sha256').update(ogg).digest('base64')
    if (ogg.subarray(0, 4).toString() !== 'OggS') throw new Error('FFmpeg no generó un OGG válido')
    return { ogg, seg, soundSha256 }
  } finally {
    try { fs.unlinkSync(entrada) } catch (e) {}
    try { fs.unlinkSync(salida) } catch (e) {}
  }
}

// ---------------------------------------------------------------- WebP EXIF de WhatsApp: el hash debe coincidir con el OGG subido
function chunkWebp(name, data) {
  const pad = data.length & 1
  const out = Buffer.alloc(8 + data.length + pad)
  out.write(name, 0, 4, 'ascii')
  out.writeUInt32LE(data.length, 4)
  data.copy(out, 8)
  return out
}
function leerChunksWebp(buf) {
  if (buf.length < 12 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') throw new Error('WebP inválido')
  const out = []
  let p = 12
  while (p + 8 <= buf.length) {
    const name = buf.toString('ascii', p, p + 4)
    const len = buf.readUInt32LE(p + 4)
    if (p + 8 + len > buf.length) throw new Error('WebP truncado: ' + name)
    out.push({ name, data: buf.subarray(p + 8, p + 8 + len) })
    p += 8 + len + (len & 1)
  }
  return out
}
function escribir24(buf, p, n) {
  buf[p] = n & 255
  buf[p + 1] = (n >> 8) & 255
  buf[p + 2] = (n >> 16) & 255
}
function dimensionesWebp(chunks) {
  const x = chunks.find(c => c.name === 'VP8X')
  if (x && x.data.length >= 10) return { w: x.data.readUIntLE(4, 3) + 1, h: x.data.readUIntLE(7, 3) + 1 }
  const l = chunks.find(c => c.name === 'VP8L')
  if (l && l.data.length >= 5 && l.data[0] === 0x2f) {
    const bits = l.data.readUInt32LE(1)
    return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 }
  }
  const v = chunks.find(c => c.name === 'VP8 ')
  if (v && v.data.length >= 10) return { w: v.data.readUInt16LE(6) & 0x3fff, h: v.data.readUInt16LE(8) & 0x3fff }
  throw new Error('No pude leer las dimensiones del WebP')
}
function exifWhatsApp(chunks, soundSha256) {
  let meta = {}
  const old = chunks.find(c => c.name === 'EXIF')
  if (old) {
    const i = old.data.indexOf(Buffer.from('{'))
    if (i >= 0) { try { meta = JSON.parse(old.data.subarray(i).toString('utf8')) } catch (e) {} }
  }
  meta['sticker-pack-id'] = meta['sticker-pack-id'] || 'https://github.com/NaufraZapp/Naufrabot-base'
  meta['sticker-pack-name'] = meta['sticker-pack-name'] || 'NaufraBot'
  meta['sticker-pack-publisher'] = meta['sticker-pack-publisher'] || 'Naufra'
  meta.emojis = ['🔊']
  meta['sound-sha256'] = soundSha256

  const json = Buffer.from(JSON.stringify(meta), 'utf8')
  const head = Buffer.alloc(26)
  head[0] = 0x4d; head[1] = 0x4d; head[2] = 0; head[3] = 0x2a
  head.writeUInt32BE(8, 4)
  head.writeUInt16BE(1, 8)
  head.writeUInt16BE(0x5741, 10)
  head.writeUInt16BE(7, 12)
  head.writeUInt32BE(json.length, 14)
  head.writeUInt32BE(26, 18)
  head.writeUInt32BE(0, 22)
  return Buffer.concat([head, json])
}
function prepararWebpSonido(webp, soundSha256, durationMs) {
  const chunks = leerChunksWebp(webp)
  const dims = dimensionesWebp(chunks)
  const oldX = chunks.find(c => c.name === 'VP8X')
  const oldFlags = oldX?.data?.[0] || 0
  const hasAnim = chunks.some(c => c.name === 'ANIM') && chunks.some(c => c.name === 'ANMF')
  let frames = chunks
  let anim = hasAnim
  if (!hasAnim) {
    const imageParts = chunks.filter(c => ['ALPH', 'VP8 ', 'VP8L'].includes(c.name))
    if (!imageParts.some(c => c.name === 'VP8 ' || c.name === 'VP8L')) throw new Error('WebP sin imagen VP8/VP8L')
    const frameHeader = Buffer.alloc(16)
    escribir24(frameHeader, 0, 0); escribir24(frameHeader, 3, 0)
    escribir24(frameHeader, 6, dims.w - 1); escribir24(frameHeader, 9, dims.h - 1)
    escribir24(frameHeader, 12, Math.max(100, Math.min(10000, Math.round(durationMs || 1000))))
    frameHeader[15] = 0x02
    const frameData = Buffer.concat(imageParts.map(c => chunkWebp(c.name, c.data)))
    const kept = chunks.filter(c => !['VP8X', 'EXIF', 'ALPH', 'VP8 ', 'VP8L'].includes(c.name))
    frames = [
      { name: 'VP8X', data: Buffer.alloc(10) },
      ...kept.filter(c => c.name === 'ICCP'),
      { name: 'ANIM', data: Buffer.alloc(6) },
      { name: 'ANMF', data: Buffer.concat([frameHeader, frameData]) },
      ...kept.filter(c => c.name !== 'ICCP')
    ]
    anim = true
  }
  const vp8x = Buffer.alloc(10)
  if (oldX?.data?.length >= 10) oldX.data.copy(vp8x)
  vp8x[0] = oldFlags | 0x08 | (anim ? 0x02 : 0)
  escribir24(vp8x, 4, dims.w - 1)
  escribir24(vp8x, 7, dims.h - 1)
  const body = Buffer.concat([
    chunkWebp('VP8X', vp8x),
    ...frames.filter(c => c.name !== 'VP8X' && c.name !== 'EXIF').map(c => chunkWebp(c.name, c.data)),
    chunkWebp('EXIF', exifWhatsApp(chunks, soundSha256))
  ])
  const riff = Buffer.alloc(12)
  riff.write('RIFF', 0, 4, 'ascii')
  riff.writeUInt32LE(4 + body.length, 4)
  riff.write('WEBP', 8, 4, 'ascii')
  return Buffer.concat([riff, body])
}

// ---------------------------------------------------------------- envío
async function enviar(sock, jid, webp, animado, audioBuffer, quoted, maxSeg = MAX_SEG) {
  const b = await baileys()
  const proto = pick(b, 'proto')
  const prepare = pick(b, 'prepareWAMessageMedia')
  const generate = pick(b, 'generateWAMessage')
  if (!prepare || !generate) throw new Error('Baileys no exporta prepareWAMessageMedia/generateWAMessage')
  instalarCodec(proto)

  const { ogg, seg, soundSha256 } = await aOpus(audioBuffer, maxSeg)
  const webpSonido = prepararWebpSonido(webp, soundSha256, seg * 1000)
  const userJid = sock.authState?.creds?.me?.id || sock.user?.id
  if (!userJid) throw new Error('No se encontró el JID autenticado de Baileys')

  const t0 = Date.now()
  const audioPrepared = await prepare({
    audio: ogg,
    mimetype: 'audio/ogg; codecs=opus',
    ptt: false,
    seconds: seg
  }, { upload: sock.waUploadToServer })
  const audioMessage = audioPrepared.audioMessage
  const audioBytes = proto.Message.AudioMessage.encode(audioMessage).finish()

  const full = await generate(jid, {
    sticker: webpSonido,
    mimetype: 'image/webp',
    isAnimated: true,
    width: 512,
    height: 512
  }, {
    userJid,
    upload: sock.waUploadToServer,
    quoted
  })
  if (!full.message?.stickerMessage) throw new Error('Baileys no generó stickerMessage')
  full.message.stickerMessage.isAnimated = true
  full.message.stickerMessage.width = 512
  full.message.stickerMessage.height = 512
  registrarAudioSticker(full.message.stickerMessage, audioBytes)

  await sock.relayMessage(jid, full.message, { messageId: full.key.id })
  console.log('[stickersonido] audio OGG:', ogg.length, 'bytes |', seg, 's | WebP+EXIF:', webpSonido.length, 'bytes | subida y envío:', Date.now() - t0, 'ms')
  return { ok: true }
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
  // El sticker animado y su audio usan solo los primeros 5 segundos del video.
  // Permitimos clips más largos para no rechazar videos como el de 11 segundos.
  if (sel.tipo === 'video' && Number(sel.media.seconds || 0) > 60) return void reply('🎞️ El video debe durar máximo 60 segundos.')

  let webp, animado = false, buf
  try {
    buf = await bufferDe(naufra, sel.media, sel.tipo, sel.cit, from)
    if (sel.tipo === 'sticker') {
      webp = buf
      animado = !!sel.media.isAnimated
    } else {
      const { writeExifImg, writeExifVid } = require('../../fuction/sticker/exif.js')
      const meta = { packname: botName || 'Bot', author: pushname || '' }
      const ruta = sel.tipo === 'image' ? await writeExifImg(buf, meta) : await writeExifVid(buf, meta)
      webp = fs.readFileSync(ruta)
      try { fs.unlinkSync(ruta) } catch (e) {}
      animado = sel.tipo === 'video'
    }
  } catch (e) {
    console.log('[stickersonido] imagen:', e.message)
    return void reply('❌ No pude preparar la imagen. Si es antigua, reenvíala e inténtalo de nuevo.')
  }
  // 🎬 Video con sonido (no GIF): se usa el sonido del mismo video, sin pedir audio.
  // Solo comprobamos que exista una pista decodificable; no exigimos volumen mínimo.
  const esGif = sel.tipo === 'video' && !!sel.media.gifPlayback
  if (sel.tipo === 'video' && !esGif) {
    const conAudio = await tieneSonido(buf)
    console.log('[stickersonido] video:', conAudio ? 'pista de audio detectada' : 'sin pista de audio')
    if (conAudio) {
      try {
        const r = await enviar(naufra, from, webp, animado, buf, info, 5)
        if (!r.ok) reply('⚠️ No pude unir el sonido al sticker, así que te los mandé por separado.')
      } catch (e) {
        console.log('[stickersonido] video:', e.message)
        reply('❌ No pude crear el sticker con sonido. Intenta con otro video.')
        return false
      }
      return true
    }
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
    const buf = await bufferDe(sock, aud.m.media, 'audio', aud.cit, chat)
    const r = await enviar(sock, chat, p.webp, p.animado, buf, info)
    if (!r.ok) await sock.sendMessage(chat, { text: '⚠️ No pude unir el sonido al sticker, así que te los mandé por separado.' }, { quoted: info })
  } catch (e) {
    console.log('[stickersonido]', e.message)
    await sock.sendMessage(chat, { text: '❌ No pude crear el sticker con sonido. Intenta con otro audio.' }, { quoted: info }).catch(() => {})
  }
  return true
}

module.exports = { iniciar, alRecibir, hayPendiente, _pendientes: pendientes, _tieneSonido: tieneSonido }
