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
// Baileys 7.0.0-rc14 requiere extender WAProto antes del envío. El postinstall añade los campos 134 y 26
// siguiendo el parche OG; el mensaje se construye explícitamente como audioStickerMessage.

const fs = require('fs')
const os = require('os')
const path = require('path')
const crypto = require('crypto')
const { execFile } = require('child_process')
const ffmpegPath = process.env.FFMPEG_PATH || require('ffmpeg-static') || 'ffmpeg'

const ESPERA_MS = 2 * 60 * 1000
const MAX_AUDIO_SEG = 10
const MAX_VIDEO_SOURCE_SEG = 40
const MAX_STICKER_MS = 5000
const pendientes = new Map() // `${chat}|${persona}` → { webp, animado, ts }

const _b = {}
async function baileys() {
  if (!_b.ok) { Object.assign(_b, await import('@whiskeysockets/baileys')); _b.ok = true }
  return _b
}
const pick = (b, k) => b[k] || (b.default && b.default[k])

// ---------------------------------------------------------------- audio
function ffmpeg(args) {
  return new Promise((ok, mal) => execFile(ffmpegPath, args, { timeout: 120000 }, e => e ? mal(e) : ok()))
}
function duracion(archivo) {
  return new Promise(ok => execFile(ffmpegPath, ['-i', archivo, '-f', 'null', '-'], { timeout: 30000 }, (e, out, err) => { const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(String(err || '')); ok(m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0) }))
}
// ¿El video trae sonido de verdad? (pista de audio y que no sea puro silencio)
async function tieneSonido(buffer) {
  const archivo = path.join(os.tmpdir(), crypto.randomBytes(6).toString('hex') + '.mp4')
  fs.writeFileSync(archivo, buffer)
  try {
    const max = await new Promise(ok => execFile(ffmpegPath, ['-hide_banner', '-i', archivo, '-t', String(MAX_AUDIO_SEG), '-vn', '-af', 'volumedetect', '-f', 'null', '-'], { timeout: 60000 }, (e, so, se) => {
      const log = String(se || '')
      if (!/Stream #\d+:\d+.*Audio:/.test(log)) return ok(-999)
      const m = /max_volume:\s*(-?[\d.]+|-inf) dB/.exec(log)
      ok(m ? (m[1] === '-inf' ? -999 : Number(m[1])) : -999)
    }))
    return max > -50
  } catch (e) { return false } finally {
    try { fs.unlinkSync(archivo) } catch (e) {}
  }
}

async function aOpus(buffer, maxSeg = MAX_AUDIO_SEG) {
  const id = crypto.randomBytes(6).toString('hex')
  const entrada = path.join(os.tmpdir(), id + '.in')
  const intermedio = path.join(os.tmpdir(), id + '.step1.ogg')
  const salida = path.join(os.tmpdir(), id + '.ogg')
  fs.writeFileSync(entrada, buffer)
  try {
    // Compatibilidad WhatsApp: codificar primero estéreo 64k y luego mono 32k.
    await ffmpeg([
      '-y', '-hide_banner', '-loglevel', 'error',
      '-i', entrada, '-vn', '-t', String(maxSeg),
      '-c:a', 'libopus', '-b:a', '64k',
      '-f', 'ogg', intermedio
    ])
    await ffmpeg([
      '-y', '-hide_banner', '-loglevel', 'error',
      '-i', intermedio, '-ac', '1',
      '-c:a', 'libopus', '-b:a', '32k',
      '-vbr', 'on', '-application', 'voip',
      '-f', 'ogg', salida
    ])
    const ogg = fs.readFileSync(salida)
    const seg = Math.max(1, Math.min(maxSeg, await duracion(salida)))
    const soundSha256 = crypto.createHash('sha256').update(ogg).digest('base64')
    if (ogg.subarray(0, 4).toString() !== 'OggS') throw new Error('FFmpeg no generó un OGG válido')
    return { ogg, seg, soundSha256 }
  } finally {
    for (const file of [entrada, intermedio, salida]) {
      try { fs.unlinkSync(file) } catch (e) {}
    }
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
  // Formato TIFF EXIF de WhatsApp: little-endian (II), tag WA (0x5741).
  // El bloque tiene 22 bytes; el JSON comienza inmediatamente después.
  const head = Buffer.from([
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x16, 0x00, 0x00, 0x00
  ])
  head.writeUInt32LE(json.length, 14)
  return Buffer.concat([head, json])
}
function limitarDuracionAnimacion(chunks, maxMs = MAX_STICKER_MS) {
  let total = 0
  const out = []
  for (const chunk of chunks) {
    if (chunk.name !== 'ANMF') {
      out.push(chunk)
      continue
    }
    if (chunk.data.length < 16 || total >= maxMs) continue
    const data = Buffer.from(chunk.data)
    const frameMs = data.readUIntLE(12, 3)
    const restante = maxMs - total
    if (frameMs > restante) escribir24(data, 12, restante)
    out.push({ name: chunk.name, data })
    total += Math.min(frameMs, restante)
  }
  return out
}

function prepararWebpSonido(webp, soundSha256, durationMs) {
  const chunks = leerChunksWebp(webp)
  const dims = dimensionesWebp(chunks)
  const oldX = chunks.find(c => c.name === 'VP8X')
  const oldFlags = oldX?.data?.[0] || 0
  const hasAnim = chunks.some(c => c.name === 'ANIM') && chunks.some(c => c.name === 'ANMF')
  let frames = hasAnim ? limitarDuracionAnimacion(chunks) : chunks
  let anim = hasAnim
  if (!hasAnim) {
    const imageParts = chunks.filter(c => ['ALPH', 'VP8 ', 'VP8L'].includes(c.name))
    if (!imageParts.some(c => c.name === 'VP8 ' || c.name === 'VP8L')) throw new Error('WebP sin imagen VP8/VP8L')
    const frameHeader = Buffer.alloc(16)
    escribir24(frameHeader, 0, 0); escribir24(frameHeader, 3, 0)
    escribir24(frameHeader, 6, dims.w - 1); escribir24(frameHeader, 9, dims.h - 1)
    escribir24(frameHeader, 12, Math.max(100, Math.min(10000, Math.round(Math.min(MAX_STICKER_MS, durationMs || 1000)))))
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
  return { buffer: Buffer.concat([riff, body]), dims }
}

// ---------------------------------------------------------------- envío
async function enviar(sock, jid, webp, animado, audioBuffer, quoted, maxSeg = MAX_AUDIO_SEG) {
  const b = await baileys()
  const proto = pick(b, 'proto')
  const prepare = pick(b, 'prepareWAMessageMedia')
  const generateFromContent = pick(b, 'generateWAMessageFromContent')
  if (!prepare || !generateFromContent || !proto?.Message?.AudioMessage) {
    throw new Error('Baileys no exporta las funciones o el esquema necesarios para audioStickerMessage')
  }

  const { ogg, seg, soundSha256 } = await aOpus(audioBuffer, maxSeg)
  const { buffer: webpSonido, dims } = prepararWebpSonido(webp, soundSha256, seg * 1000)
  const userJid = sock.authState?.creds?.me?.id || sock.user?.id
  if (!userJid) throw new Error('No se encontró el JID autenticado de Baileys')

  const t0 = Date.now()
  const uploadOpts = { upload: sock.waUploadToServer }
  const { audioMessage } = await prepare({
    audio: ogg,
    mimetype: 'audio/ogg; codecs=opus',
    ptt: false,
    seconds: seg
  }, uploadOpts)
  const { stickerMessage } = await prepare({
    sticker: webpSonido
  }, uploadOpts)

  stickerMessage.isAnimated = true
  stickerMessage.width = dims.w
  stickerMessage.height = dims.h
  stickerMessage.audioMessage = audioMessage

  const content = { audioStickerMessage: { message: { stickerMessage } } }
  const waMsg = generateFromContent(jid, content, { userJid, quoted })
  await sock.relayMessage(jid, waMsg.message, { messageId: waMsg.key.id })

  console.log('[stickersonido] audio OGG:', ogg.length, 'bytes |', seg, 's | WebP+EXIF:', webpSonido.length, 'bytes | subida y envío:', Date.now() - t0, 'ms')
  return { ok: true }
}

// TikTok: crea un sticker animado con el audio original del video.
// La animación conserva el máximo habitual de 5 s; el audio puede durar hasta 10 s.
async function enviarVideoTikTok(sock, jid, videoBuffer, quoted, metadata = {}, maxAudioSeg = MAX_AUDIO_SEG) {
  if (!await tieneSonido(videoBuffer)) throw new Error('El video de TikTok no contiene audio utilizable');
  const { writeExifVid } = require('../../fuction/sticker/exif.js');
  const ruta = await writeExifVid(videoBuffer, metadata, MAX_STICKER_MS / 1000);
  try {
    const webp = fs.readFileSync(ruta);
    if (!webp.length) throw new Error('La conversión generó un WebP vacío');
    return await enviar(sock, jid, webp, true, videoBuffer, quoted, maxAudioSeg);
  } finally {
    try { fs.unlinkSync(ruta); } catch (e) {}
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
3️⃣ Si es foto, GIF o sticker, luego envía un *audio o nota de voz* (máx. ${MAX_AUDIO_SEG} s)

Y listo: un sticker que suena al tocarlo 🎶`)
  if (sel.tipo === 'video' && Number(sel.media.seconds || 0) > MAX_VIDEO_SOURCE_SEG) return void reply('🎞️ El video original puede durar hasta 40 segundos; el audio del sticker, hasta 10 segundos y la animación, 5 segundos.')

  let webp, animado = false, buf
  try {
    buf = await bufferDe(naufra, sel.media, sel.tipo, sel.cit, from)
    if (sel.tipo === 'sticker') {
      webp = buf
      animado = !!sel.media.isAnimated
    } else {
      const { writeExifImg, writeExifVid } = require('../../fuction/sticker/exif.js')
      const meta = { packname: botName || 'Bot', author: pushname || '' }
      const ruta = sel.tipo === 'image' ? await writeExifImg(buf, meta) : await writeExifVid(buf, meta, 5)
      webp = fs.readFileSync(ruta)
      try { fs.unlinkSync(ruta) } catch (e) {}
      animado = sel.tipo === 'video'
    }
  } catch (e) {
    console.log('[stickersonido] imagen:', e.message)
    return void reply('❌ No pude preparar la imagen. Si es antigua, reenvíala e inténtalo de nuevo.')
  }
  // 🎬 Video con sonido (no GIF): se usa el sonido del mismo video, sin pedir audio
  const esGif = sel.tipo === 'video' && !!sel.media.gifPlayback
  if (sel.tipo === 'video' && !esGif && await tieneSonido(buf)) {
    try {
      const r = await enviar(naufra, from, webp, animado, buf, info, MAX_AUDIO_SEG)
      if (!r.ok) reply('⚠️ No pude unir el sonido al sticker, así que te los mandé por separado.')
    } catch (e) {
      console.log('[stickersonido] video:', e.message)
      reply('❌ No pude crear el sticker con sonido. Intenta con otro video.')
      return false
    }
    return true
  }
  pendientes.set(clave(from, info.key.participant || from), { webp, animado, ts: Date.now() })
  if (sel.tipo === 'video' && !esGif) { reply(`🔇 Ese video no tiene sonido. Envía un *audio o nota de voz* (máx. ${MAX_AUDIO_SEG} s).\n⏳ Tienes 2 minutos.`); return true }
  reply(`🎙️ ¡Imagen lista! Ahora envía un *audio o nota de voz* (máx. ${MAX_AUDIO_SEG} s).\n⏳ Tienes 2 minutos.`)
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

module.exports = { iniciar, alRecibir, hayPendiente, enviarVideoTikTok, _pendientes: pendientes, _tieneSonido: tieneSonido }
