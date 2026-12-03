//Base 100% Editable creditos a Naufrabot — VERSIÓN 6

//Página oficial naufrabot.com

//Sígueme en todas mis redes para estar informados con las novedades de la base 

// ══════════════════════════════════════════════════════════
// 🗺️  GUÍA RÁPIDA DE ESTE ARCHIVO (index.js)
// ══════════════════════════════════════════════════════════
// Todo el bot vive en este único archivo, ordenado así de arriba a abajo:
//
//   1. MÓDULOS Y CONFIGURACIÓN            -> qué librerías se usan y datos de settings.json
//   2. CONEXIÓN A WHATSAPP (startProo)     -> cómo se conecta el bot (código de vinculación, reconexión)
//   3. EVENTOS DE GRUPO                    -> bienvenida / despedida / nuevo admin
//   4. LECTOR DE MENSAJES (messages.upsert)-> aquí se detectan comandos y variables como "sender", "isGroup", etc.
//   5. COMANDOS (switch/case)              -> cada bloque "case 'nombre':" es UN comando.
//      Están agrupados con banners "📦 COMANDOS: ..." para que los encuentres rápido.
//
// 🎨 PERSONALIZACIÓN RÁPIDA (sin tocar código):
//   - Nombre del bot, prefijo, foto de menú, dueño y API key -> editar settings/settings.json
//   - Mensajes de bienvenida/despedida -> settings/Grupo/Js/bienvenidas.js
//     (o desde WhatsApp con /setbienvenida y /setdespedida, cada grupo el suyo)
//
// ✏️ CÓMO AGREGAR UN COMANDO NUEVO:
//   Copia un bloque como el de "case 'prueba':" (más abajo), cámbiale el nombre y el texto.
//
// ══════════════════════════════════════════════════════════

//Modulos
// 📡 Modo de conexión (web / android / business). Va ANTES de Baileys. Ver /modoconexion
const _conexion = require('./settings/lib/conexion.js')
// 👁️ Vista única: guardado al llegar, /revelar y stickers de vista única
const VU = require('./settings/lib/vistaunica.js')
const vistaUnicaPath = './settings/Grupo/Json/vistaunica.json'
const gruposVistaUnica = () => { try { return JSON.parse(fs.readFileSync(vistaUnicaPath)) } catch { return [] } }
const { default: makeWASocket,
  DisconnectReason, getAggregateVotesInPollMessage, delay, makeCacheableSignalKeyStore, useMultiFileAuthState,
 fetchLatestBaileysVersion, fetchLatestWaWebVersion, 
 generateForwardMessageContent,
 prepareWAMessageMedia, 
 generateWAMessageFromContent, 
 generateMessageID,
  downloadContentFromMessage, 
  jidDecode,
   proto } = require("@whiskeysockets/baileys")
const fs = require('fs')
const { Boom } = require('@hapi/boom')
const NodeCache = require("node-cache")
const readline = require("readline")
const PhoneNumber = require('awesome-phonenumber')
const cfonts = require('cfonts');
const fetch = require('node-fetch')
const pino = require('pino')
const util = require("util")
const speed = require("performance-now");
const mimetype = require('mime-types')
const { exec, spawn, execSync } = require("child_process")
let phoneNumber = "5199999999"; // cambiar número
const axios = require("axios")
 const ffmpeg = require('fluent-ffmpeg')
 
 //color
const chalk = require('chalk')
const color = (text, color) => { return !color ? chalk.green(text) : chalk.keyword(color)(text) };
 
 //baner
const banner = cfonts.render("Naufra| Bot| Base", {
  font: 'pallet',
  align: 'center',
  gradient: ["green","blue"]
})
      // FUNCIONES DESCARGA 
const { fetchJson , getBuffer ,fetchBuffer } = require('./fuction/download/gets.js')


const {getExtension, getRandom } =require('./fuction/settings/fuctions.js')

 //Stickers
const { sendVideoAsSticker, sendImageAsSticker } = require('./fuction/sticker/rename.js');
const { sendVideoAsSticker2, sendImageAsSticker2 } = require('./fuction/sticker/rename2.js');
 
 //Grupos js
const { MoneyOfSender, addkoin, delkoin, AddReg, checkOfReg , addLevel, addXp,levelOfsender , xpOfsender ,checkOfRegM ,addkoinM , delkoinM , MoneyOfM,Rxp, addRxp ,addRep , delRep , repUser  } = require('./settings/Grupo/Js/reg.js')
     

    // Menu bot js
const Menu = require ('./settings/Bot/Js/menu.js')

//configurar ggrupos
// 👋 Bienvenidas y despedidas (V6: ahora separadas, ver settings/Grupo/Js/bienvenidas.js)
const Bienvenidas = require('./settings/Grupo/Js/bienvenidas.js')
// ☁️ Sube imágenes a internet para mandarlas a la API (hd, removebg...)
const { subirImagen } = require('./fuction/settings/subirImagen.js')
const antilink = JSON.parse(fs.readFileSync('./settings/Grupo/Json/antilink.json'))
let bngp = JSON.parse(fs.readFileSync('./settings/Grupo/Json/grupo.json'))
const Antipv = JSON.parse(fs.readFileSync('./settings/Grupo/Json/chat.json'))
const registro = JSON.parse(fs.readFileSync('./settings/Grupo/Json/registros.json')) 
// 🔇 Lista de usuarios silenciados por grupo (comando .mute / .desmute)
const muted = JSON.parse(fs.readFileSync('./settings/Grupo/Json/muted.json'))

   // 𝚃𝙸𝙼𝙴
const moment = require("moment-timezone") 
const time = moment.tz('America/Lima').format('DD/MM HH:mm:ss')
const horap = moment().format('HH')
var timeFt ='𝘽𝙪𝙚𝙣𝙖𝙨 🙋'
if (horap >= '01' && horap <= '05') {
  timeFt = '𝘽𝙪𝙚𝙣𝙤𝙨 𝙙𝙞𝙖𝙨 ✨'
} else if (horap >= '05' && horap <= '12') {
  timeFt = '𝘽𝙪𝙚𝙣𝙤𝙨 𝙙𝙞𝙖𝙨 ☀️'
} else if (horap >= '12' && horap <= '18') {
  timeFt = '𝘽𝙪𝙚𝙣𝙖𝙨 𝙩𝙖𝙧𝙙𝙚𝙨 ⛅'
} else if (horap >= '18' && horap <= '23') {
  timeFt = '𝙗𝙪𝙚𝙣𝙖𝙨 𝙣𝙤𝙘𝙝𝙚𝙨 🌑'
} 



 //Configuraciones 
var { creador, owner, Bot, prefijo, JpgBot, NAUFRA_KEY } = require("./settings/settings.json");
// 🔑 ¿El dueño ya puso su clave de api.naufrabot.com en settings.json?
const tieneApiKey = () => !!NAUFRA_KEY && !/coloca|aqu[ií]|tu clave/i.test(NAUFRA_KEY) && NAUFRA_KEY.trim().length > 3        
let prefixo = prefijo;

const APINAUFRA = 'https://api.naufrabot.com'



const pairingCode = true;

// 🌐 MODO SUB-BOT (lo usa el panel web: panel/panel.js)
// Cuando el panel arranca este bot para un usuario, le pasa su número por
// NAUFRA_NUMERO y recibe el código de vinculación por IPC (process.send).
// Si arrancas el bot normal con "node index.js", nada de esto cambia.
const ES_SUBBOT = !!process.env.NAUFRA_SUBBOT
const avisarPanel = (datos) => { try { if (process.send) process.send(datos) } catch (e) {} }
// El panel puede pedirle al bot que le escriba a su dueño (ej.: "te quedan pocas NaufraCoins")
if (ES_SUBBOT) process.on('message', async (m) => {
  const sock = global.__naufraSock
  if (!m || m.tipo !== 'avisar' || !sock?.user?.id) return
  try { await sock.sendMessage(String(sock.user.id).replace(/:\d+@/, '@'), { text: String(m.texto || '') }) } catch (e) {}
})

const useMobile = process.argv.includes("--mobile")

function getGroupAdmins(participants) {
admins = []
for (let i of participants) {
if(i.admin == 'admin') admins.push(i.id)
if(i.admin == 'superadmin') admins.push(i.id)
}
return admins
}
// 🗂️ Caché de datos de grupos (se borra sola a los 5 min y cada vez que alguien
// entra, sale o cambia de admin). En la V5 nunca se borraba: si hacías admin al
// bot, seguía diciendo "el bot debe ser admin" hasta reiniciar.
const groupCache = new Map();
const CACHE_TTL = 5 * 60 * 1000
const cacheGet = (jid) => {
  const c = groupCache.get(jid)
  if (!c) return null
  if (Date.now() - c.t > CACHE_TTL) { groupCache.delete(jid); return null }
  return c.data
}
const cacheSet = (jid, data) => groupCache.set(jid, { data, t: Date.now() })
// ══════════════════════════════════════════════════════════
// 🔌 CONEXIÓN A WHATSAPP
// ══════════════════════════════════════════════════════════
let reconexionTimer = null;
let intentosReconexion = 0;
let cachedWaVersion = null;
let cachedWaVersionAt = 0;
let numeroVinculacion = process.env.NAUFRA_NUMERO || null;
const VERSION_CACHE_TTL = 30 * 60 * 1000;
// Reintentos ilimitados con espera creciente y tope de 5 minutos.
function programarReconexion(motivo = 'conexión cerrada') {
  if (reconexionTimer) return;
  const espera = Math.min(300000, 10000 * Math.pow(2, Math.min(intentosReconexion, 5)));
  intentosReconexion++;
  console.log(chalk.yellow('⌛ Reintento ' + intentosReconexion + ' en ' + Math.round(espera / 1000) + ' segundos. Motivo: ' + motivo));
  avisarPanel({ tipo: 'reconectando', mensaje: motivo, intento: intentosReconexion });
  reconexionTimer = setTimeout(() => {
    reconexionTimer = null;
    startProo().catch(e => {
      console.log(chalk.red('❌ Error al reconectar:'), e.message);
      programarReconexion(e.message);
    });
  }, espera);
}

// Registrar fallos asíncronos para que no se conviertan en apagados silenciosos.
process.on('unhandledRejection', reason => {
  console.error(chalk.red('❌ Promesa rechazada sin manejar:'), reason?.stack || reason);
  try { global.__naufraSock?.ws?.close(); } catch (e) {}
  programarReconexion('promesa rechazada sin manejar: ' + (reason?.message || String(reason)));
});
process.on('uncaughtException', error => {
  console.error(chalk.red('❌ Excepción no controlada:'), error?.stack || error);
  try { global.__naufraSock?.ws?.close(); } catch (e) {}
  programarReconexion('excepción no controlada: ' + (error?.message || String(error)));
});

async function startProo() {
  console.log(banner.string);
  console.log(chalk.cyanBright("🔥 NaufraBot Base V6 · BUILD 2026-12-01-D"));
  console.log(chalk.cyan("📡 Conexión: " + _conexion.texto() + " · Baileys " + (_conexion.info.version || "?")));

  // La sesión queda en una ruta absoluta y persistente dentro del proyecto.
  const sessionDir = require("path").resolve(__dirname, "session");
  fs.mkdirSync(sessionDir, { recursive: true });
  const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
  // Priorizar siempre la versión anunciada por WhatsApp Web.
  // isLatest compara contra la versión incluida en Baileys y puede ser false
  // aunque la versión viva de WhatsApp sea justamente la que necesitamos.
  let version
  let origenVersion = 'caché'
  let versionWA = null
  const cacheVigente = cachedWaVersion && (Date.now() - cachedWaVersionAt < VERSION_CACHE_TTL)
  if (cacheVigente) {
    version = cachedWaVersion
  } else {
    try {
      versionWA = typeof fetchLatestWaWebVersion === 'function' ? await fetchLatestWaWebVersion() : null
    } catch (e) {
      console.log(chalk.yellow('⚠️ No se pudo consultar la versión de WhatsApp Web; se usará la versión compatible de Baileys.'), e.message)
    }
    if (Array.isArray(versionWA?.version) && versionWA.version.length === 3) {
      version = versionWA.version
      origenVersion = 'WhatsApp Web'
    } else {
      const versionBaileys = await fetchLatestBaileysVersion()
      if (!Array.isArray(versionBaileys?.version) || versionBaileys.version.length !== 3) {
        if (cachedWaVersion) {
          version = cachedWaVersion
          origenVersion = 'caché de respaldo'
        } else {
          throw new Error('No se pudo obtener una versión válida de WhatsApp Web ni de Baileys.')
        }
      } else {
        version = versionBaileys.version
        origenVersion = 'respaldo Baileys'
        console.log(chalk.yellow('⚠️ Se usará la versión recomendada por Baileys.'), versionWA?.error?.message || 'WhatsApp Web no devolvió una versión válida')
      }
    }
    cachedWaVersion = [...version]
    cachedWaVersionAt = Date.now()
  }
  console.log(chalk.cyan('🌐 Versión WA Web (' + origenVersion + '):'), version.join('.'))
  const msgRetryCounterCache = new NodeCache({ stdTTL: 300, checkperiod: 600, useClones: false });

  // Crear socket
  const Naufra = makeWASocket({
    version,
    logger: pino({ level: "silent" }),
    printQRInTerminal: false, // Desactivado para no mostrar QR
    // Web = como siempre. Android = le llegan las vistas únicas (ver /modoconexion)
    browser: _conexion.navegador(require("@whiskeysockets/baileys")),
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, pino({ level: "fatal" }))
    },
    markOnlineOnConnect: true,
    generateHighQualityLinkPreview: true,
    msgRetryCounterCache,
    syncFullHistory: false,
  });
  // Mantener una referencia al socket desde el inicio para poder recuperarlo ante fallos.
  global.__naufraSock = Naufra;
  Naufra.ev.on("creds.update", saveCreds);

  // 🔄 Monitorear la conexión desde el inicio para registrar cierres reales.
  Naufra.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === "close") {
      const reason = new Boom(lastDisconnect?.error)?.output?.statusCode;
      const mensaje = lastDisconnect?.error?.message || "Sin mensaje";
      console.log(chalk.magenta("🩺 Motivo del corte -> código:"), reason, chalk.magenta("| mensaje:"), mensaje);

      if (!state.creds.registered) {
        console.log(chalk.yellow("⚠️ WhatsApp cerró la conexión antes de completar el emparejamiento."));
        avisarPanel({ tipo: 'reconectando', codigo: reason, mensaje });
        programarReconexion(`emparejamiento: ${reason ?? 'N/D'} - ${mensaje}`);
        return;
      }

      if (reason === DisconnectReason.loggedOut) {
        console.log(chalk.red("❌ Sesión cerrada. Solo un cierre loggedOut requiere volver a vincular."));
        if (ES_SUBBOT) { avisarPanel({ tipo: 'cerrada' }); setTimeout(() => process.exit(3), 500) }
      } else if (reason === 405) {
        // Pausa larga para renovar la versión de WA sin abandonar la reconexión.
        cachedWaVersionAt = 0;
        intentosReconexion = Math.max(intentosReconexion, 5);
        console.log(chalk.red("🛑 WhatsApp rechazó el handshake (405). Se conserva la sesión y se renovará la versión antes de reintentar."));
        avisarPanel({ tipo: 'reconectando', codigo: 405, mensaje: 'Handshake 405: se renovará la versión de WhatsApp Web.' });
        programarReconexion('handshake 405; renovar versión de WhatsApp Web');
      } else {
        console.log(chalk.yellow("⚠️ Conexión cerrada; se programará una reconexión con espera."));
        avisarPanel({ tipo: 'reconectando', codigo: reason });
        programarReconexion(`código ${reason ?? 'N/D'}: ${mensaje}`);
      }
    } else if (connection === "open") {
      if (reconexionTimer) {
        clearTimeout(reconexionTimer);
        reconexionTimer = null;
      }
      intentosReconexion = 0;
      await saveCreds().catch(e => console.log(chalk.red("❌ No se pudieron guardar las credenciales:"), e.message));
      console.log(chalk.greenBright("✅ Conectado exitosamente · sesión guardada"));
      avisarPanel({ tipo: 'conectado', id: Naufra.user?.id, nombre: Naufra.user?.name || '' });
      exec("rm -rf tmp && mkdir tmp");
    }
  });

  // El listener de connection.update ya está activo antes de solicitar el código.
  if (!state.creds.registered) {
    if (!numeroVinculacion) {
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
      const question = (text) => new Promise((resolve) => rl.question(text, resolve))
      numeroVinculacion = await question(chalk.cyan("📱 Escribe tu número de WhatsApp con código de país (solo números): "))
      rl.close()
    }
    const number = String(numeroVinculacion).replace(/[^0-9]/g, "");
    numeroVinculacion = number

    if (!number) {
      console.log(chalk.red("❌ Número inválido."));
      process.exit(1);
    }

    // Espera pasiva: no hay sondeos ni bucles que consuman CPU.
    console.log(chalk.yellow("⌛ Esperando que WhatsApp abra el WebSocket (máximo 15 segundos)..."));
    const conectado = await new Promise(resolve => {
      let terminado = false
      let esperarApertura
      const finalizar = valor => {
        if (terminado) return
        terminado = true
        clearTimeout(limite)
        if (esperarApertura) Naufra.ev.off('connection.update', esperarApertura)
        resolve(valor)
      }
      const limite = setTimeout(() => finalizar(false), 15000)
      if (Naufra.ws?.readyState === 1) finalizar(true)
      else {
        esperarApertura = update => {
          if (update.connection === 'open' || Naufra.ws?.readyState === 1) finalizar(true)
          else if (update.connection === 'close') finalizar(false)
        }
        Naufra.ev.on('connection.update', esperarApertura)
      }
    })
    if (!conectado || Naufra.ws?.readyState !== 1) {
      console.log(chalk.yellow("⚠️ WhatsApp no abrió el WebSocket. Se reintentará con espera."));
      programarReconexion("timeout esperando WebSocket para vinculación")
      return;
    }

    console.log(chalk.yellow("⌛ Solicitando código de vinculación..."));
    try {
      const code = await Naufra.requestPairingCode(number);
      console.log(chalk.bgGreen.black("✅ CÓDIGO DE VINCULACIÓN:"), chalk.white(code));
      avisarPanel({ tipo: 'codigo', codigo: code })
    } catch (err) {
      console.error(chalk.red("❌ No se pudo generar el código; se reintentará con espera:"), err.message);
      avisarPanel({ tipo: 'error', mensaje: err.message })
      programarReconexion(err.message)
      return;
    }
  }



  // El socket ya quedó registrado desde su creación.



    
               // 𝙲𝙾𝙽𝙴𝚇𝙸𝙾𝙽 
        // 𝙱𝙸𝙴𝙽𝚅𝙴𝙽𝙸𝙳𝙰 𝚈 𝙳𝙴𝚂𝙿𝙴𝙳𝙸𝙳𝙰 
// ══════════════════════════════════════════════════════════
// 👋 EVENTOS DE GRUPO — BIENVENIDA Y DESPEDIDA
// ══════════════════════════════════════════════════════════
Naufra.ev.on("group-participants.update", async (anu) => {
  // Alguien entró / salió / cambió de admin: borramos la caché para tener datos frescos
  const metadataVieja = cacheGet(anu.id)
  groupCache.delete(anu.id)
  try {
    await Bienvenidas.manejarEvento(Naufra, anu, metadataVieja)
  } catch (e) {
    console.log('Error: %s', color(String(e), "red"))
  }
})

// Si cambian nombre, descripción o ajustes del grupo, también se refresca la caché
Naufra.ev.on("groups.update", (updates) => {
  for (const u of updates || []) if (u?.id) groupCache.delete(u.id)
})

// ══════════════════════════════════════════════════════════
// 📩 LECTOR DE MENSAJES — aquí se detectan los comandos
// ══════════════════════════════════════════════════════════
Naufra.ev.on('messages.upsert', async m => {
 try {
 const info = m?.messages?.[0]
 if (!info?.key || !info.message) return
 if (info.key.remoteJid === "status@broadcast") return

 // Desempaquetar solo mensajes efímeros; no recorrer ni guardar otros mensajes.
 let mensajeBase = info.message
 for (let i = 0; i < 5 && mensajeBase?.ephemeralMessage?.message; i++) {
   mensajeBase = mensajeBase.ephemeralMessage.message
 }
 if (mensajeBase && mensajeBase !== info.message) info.message = mensajeBase

 const from = info.key.remoteJid
 const altpdf = Object.keys(info.message)
 const type = altpdf[0] === "senderKeyDistributionMessage"
   ? (altpdf[1] === "messageContextInfo" ? altpdf[2] : altpdf[1])
   : altpdf[0]

 // Solo se procesan audios de usuarios con una creación de sticker pendiente.
 const _sson = require('./settings/lib/stickersonido.js')
 const _participante = info.key.participant || from
 if (_sson.hayPendiente(from, _participante)) {
   try {
     if (await _sson.alRecibir(Naufra, info, from)) return
   } catch (e) {
     console.log('[stickersonido]', e.message)
   }
 }

 // Lista blanca: ningún otro texto, comando, imagen o evento entra al procesamiento pesado.
 var body = (type === 'conversation') ? info.message.conversation
   : (type === 'imageMessage') ? info.message.imageMessage?.caption
   : (type === 'videoMessage') ? info.message.videoMessage?.caption
   : (type === 'extendedTextMessage') ? info.message.extendedTextMessage?.text
   : (type === 'buttonsResponseMessage') ? info.message.buttonsResponseMessage?.selectedButtonId
   : (type === 'listResponseMessage') ? info.message.listResponseMessage?.singleSelectReply?.selectedRowId
   : (type === 'templateButtonReplyMessage') ? info.message.templateButtonReplyMessage?.selectedId
   : ''
 body = typeof body === 'string' ? body.trim() : ''
 if (!body.startsWith(prefixo)) return
 const _comandoEntrada = body.slice(prefixo.length).trim().split(/\s+/, 1)[0].toLowerCase()
 if (!['stickersonido', 'stickeraudio', 'saudio', 'ssonido', 'stickersound', 'ttdsticker', 'tsticker'].includes(_comandoEntrada)) return


const budy = (type === 'conversation') ? info.message.conversation : (type === 'extendedTextMessage') ? info.message.extendedTextMessage.text : ''

var pes = (type === 'conversation' && info.message.conversation) ? info.message.conversation : (type == 'imageMessage') && info.message.imageMessage.caption ? info.message.imageMessage.caption : (type == 'videoMessage') && info.message.videoMessage.caption ? info.message.videoMessage.caption : (type == 'extendedTextMessage') && info.message.extendedTextMessage.text ? info.message.extendedTextMessage.text : ''

const numerodono = [
  `${owner}`
];
// 🌐 Sub-bot: quien conectó su WhatsApp por la página es dueño de SU bot
if (ES_SUBBOT && Naufra.user) {
  for (const j of [Naufra.user.id, Naufra.user.lid]) {
    if (j) numerodono.push(String(j).replace(/:\d+@/, '@'))
  }
}


const verificarN = async(sla) => {
const [result] = await Naufra.onWhatsApp(sla)
if(result == undefined) {
enviar("Este usuário no existe en WhatsApp")
} else {
enviar(`${sla} Número existente en WhatsApp con  id: ${result.jid}`)
}
}
    
// Constantes is
 const isGroup = info.key.remoteJid.endsWith('@g.us')
// ✅ V6: en los mensajes que manda el propio bot, Baileys 7 a veces deja el
// participante vacío (null) y eso daba "Cannot read properties of null (reading 'split')".
const sender = (isGroup
  ? (info.key.participantPn || info.key.participant || info.participant)
  : (info.key.senderPn || from))
  || (info.key.fromMe ? (Naufra.user.id.split(':')[0] + '@s.whatsapp.net') : from)
let groupMetadata = null;

if (isGroup) {
    groupMetadata = cacheGet(from);

    if (!groupMetadata) {
        groupMetadata = await Naufra.groupMetadata(from).catch(() => null);
        if (groupMetadata) cacheSet(from, groupMetadata);
    }
}

const groupName = groupMetadata?.subject || '';
const groupDesc = groupMetadata?.desc || '';
const groupMembers = groupMetadata?.participants || [];
const nome = info.pushName ? info.pushName : ''
const groupAdmins = groupMembers.filter(p => p.admin);
const Sadm = isGroup ? getGroupAdmins(groupAdmins) :''
// Indonesia usa el código telefónico +62. Baileys puede entregar PN o LID;
 // se priorizan los campos PN y se conservan los demás como respaldo.
const _idsTelefono = [info.key.senderPn, info.key.participantPn, sender, from, info.key.participant, info.key.participantAlt]
  .filter(Boolean)
  .map(j => String(j).split('@')[0].split(':')[0].replace(/\D/g, ''));
const esIndonesia = _idsTelefono.some(n => n.startsWith('62')) || String(info.pushName || '').trim().toLowerCase() === 'levi ghazali';
const esBantuanIndonesia = esIndonesia && /^\/bantuan(?:\s|$)/i.test(body);
const isCmd = typeof body === 'string' && (body.startsWith(prefixo) || esBantuanIndonesia);
const messagesC = pes.slice(0).trim().split(/ +/).shift().toLowerCase();
const cuerpoComando = esBantuanIndonesia ? body.slice(1) : body.slice(prefixo.length);
const partesComando = isCmd ? cuerpoComando.trim().split(/\s+/).filter(Boolean) : [];
const args = partesComando.slice(1);
const q = args.join(' ');
const text = args.join(' ');

// MULTIPREFIJO
const removeAccents = (str) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const comando = isCmd
  ? removeAccents(partesComando[0].toLowerCase())
  : "";
const mentions = (teks, memberr, id) => {
(id == null || id == undefined || id == false) ? Naufra.sendMessage(from, {text: teks.trim(), mentions: memberr}) : Naufra.sendMessage(from, {text: teks.trim(), mentions: memberr})}
const quoted = info.quoted ? info.quoted : info
const mime = (quoted.info || quoted).Mimetype || ""
const sleep = async (ms) => {return new Promise(resolve => setTimeout(resolve, ms))}
const pushname = info.pushName ? info.pushName : ''
const isBot = info.key.fromMe ? true : false
const senderNumber = sender.split("@")[0]
const BotNumber = Naufra.user.id.split(':')[0]+'@s.whatsapp.net'
const senderAlt = isGroup ? info.key.participant : from
const OWNER_NUMERO = '5492324344327'
const isOwner = numerodono.includes(sender) || numerodono.includes(senderAlt) ||
  [sender, senderAlt, info.key.participantPn, info.key.participantLid, info.key.participantAlt]
    .filter(Boolean)
    .some(j => String(j).split(':')[0].split('@')[0] === OWNER_NUMERO)


// 🛡️ En Baileys 7 los admins pueden venir con LID (@lid) o con número (@s.whatsapp.net).
// Comparamos todas las formas para que los admins sí sean reconocidos.
const _idsDelQueEscribe = [sender, info.key.participant, info.key.participantPn, info.key.participantLid, info.key.participantAlt]
  .filter(Boolean).map(j => String(j).split(':')[0].split('@')[0])
const isGroupAdmins = groupAdmins.some(admin =>
  [admin.id, admin.phoneNumber, admin.lid].filter(Boolean)
    .some(j => _idsDelQueEscribe.includes(String(j).split(':')[0].split('@')[0])));
const isBotGroupAdmins = esAdminFlexible(Naufra, groupAdmins.flatMap(p => [p.id, p.phoneNumber, p.lid].filter(Boolean)));

function esAdminFlexible(Naufra, listaDeAdmins = []) {
  if (!Naufra?.authState?.creds?.me) return false;
  // Número y LID del bot, sin ":xx" ni "@..."
  const base = (jid) => String(jid || '').split(':')[0].split('@')[0];
  const botIds = [Naufra.authState.creds.me.id, Naufra.authState.creds.me.lid, Naufra.user?.id, Naufra.user?.lid]
    .filter(Boolean).map(base);
  return listaDeAdmins.some(adminJid => adminJid && botIds.includes(base(adminJid)));
}

const isUrl = (url) => { return url.match(new RegExp(/https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&/=]*)/, 'gi')) }
const deviceType = info.key.id.length > 21 ? 'Android' : info.key.id.substring(0, 2) == '3A' ? 'IPhone' : 'WhatsApp web'
const options = { timeZone: 'America/Lima', hour12: false }
const data = new Date().toLocaleDateString('PE', { ...options, day: '2-digit', month: '2-digit', year: '2-digit' })
const hora = new Date().toLocaleTimeString('PE', options) 

           // Constantes if nuevas
const isBanGp = isGroup ? bngp.includes(from) : false
const isAntipv = Antipv.includes('activo')
const isReg = checkOfReg(sender)
 const isAntiLink = isGroup ? antilink.includes(from) : false 
const coins = MoneyOfSender(sender)
 
 // 🟢 Sistema de encendido/apagado global del bot

const estadoPath = './settings/estadoBot.json'


if (!fs.existsSync(estadoPath)) {
  fs.writeFileSync(estadoPath, JSON.stringify({ activo: true }, null, 2))
}
let botActivo = JSON.parse(fs.readFileSync(estadoPath)).activo
function guardarEstadoBot(estado) {
  fs.writeFileSync(estadoPath, JSON.stringify({ activo: estado }, null, 2))
  botActivo = estado
}

//

//MODO ADMIN 

const modoAdminPath = './settings/Grupo/Json/modo_admin.json';
const modoAdminList = fs.existsSync(modoAdminPath) ? JSON.parse(fs.readFileSync(modoAdminPath)) : [];
const isModoAdmin = isGroup ? modoAdminList.includes(from) : false;



 //Funciones nuevas
function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
} 
function DLT_FL(file) {
        try {
            fs.unlinkSync(file);
        } catch (error) {
            return;
        }
    }
    

 const enviar = (texto, extra = {}) => {
 Naufra.sendMessage(from,{ text : texto, ...extra }, {quoted : info})
 }
 
 //rangos
const rangos = JSON.parse(fs.readFileSync('./settings/rangos.json'))
const YouN = levelOfsender(sender)
const Mlevel = rangos[YouN] || '🎖️𝐒𝐢𝐧 𝐑𝐚𝐧𝐠𝐨🎖️'

 
 

 
 const Rrxp = Rxp(sender)
 const Crxp = xpOfsender(sender)
 var Mrxp ;
 if(Crxp <= Rrxp + 50){
 var Mrxp = '*▒▒▒▒▒▒▒▒▒▒ 0%*'
 }else if(Crxp <= Rrxp + 100){
 var Mrxp = '*█▒▒▒▒▒▒▒▒▒ 10%*'
 }else if(Crxp <= Rrxp + 200){
 var Mrxp = '*██▒▒▒▒▒▒▒▒ 20%*'
 }else if(Crxp <= Rrxp + 300){
 var Mrxp = '*███▒▒▒▒▒▒▒ 30%*'
 } else if(Crxp <= Rrxp + 400){
 var Mrxp = '*████▒▒▒▒▒▒ 40%*'
 }else if(Crxp <= Rrxp + 500){
 var Mrxp = '*█████▒▒▒▒▒ 50%*'
 }else if(Crxp <= Rrxp + 600){
 var Mrxp = '*██████▒▒▒▒ 60%*'
 }else if(Crxp <= Rrxp + 700){
 var Mrxp = '*███████▒▒▒ 70%*'
 }else if(Crxp <= Rrxp + 800){
 var Mrxp = '*████████▒▒ 80%*'
 }else if(Crxp <= Rrxp + 999){
 var Mrxp = '*█████████▒ 90%*'
 } else if(Crxp >= Rrxp + 1000){
 var Mrxp = '*██████████ 100%*'
 }
 
             // 𝙽iveles
 // Constantes if
 const isImage = type == "imageMessage"
const isVideo = type == "videoMessage"
const isAudio = type == "audioMessage"
const isSticker = type == "stickerMessage"
const isContact = type == "contactMessage"
const isLocation = type == "locationMessage"
const isProduct = type == "productMessage"
const isMedia = (type === "imageMessage" || type === "videoMessage" || type === "audioMessage") 
typeMessage = body.substr(0, 50).replace(/\n/g, "")
if (isImage) typeMessage = "Image"
else if (isVideo) typeMessage = "Video"
else if (isAudio) typeMessage = "Audio"
else if (isSticker) typeMessage = "Sticker"
else if (isContact) typeMessage = "Contact"
else if (isLocation) typeMessage = "Location"
else if (isProduct) typeMessage = "Product"
const content = JSON.stringify(info.message || {})
const isQuotedMsg = type === "extendedTextMessage" && content.includes("textMessage")
const isQuotedImage = type === "extendedTextMessage" && content.includes("imageMessage")
const isQuotedVideo = type === "extendedTextMessage" && content.includes("videoMessage")
const isQuotedDocument = type === "extendedTextMessage" && content.includes("documentMessage")
const isQuotedAudio = type === "extendedTextMessage" && content.includes("audioMessage")
const isQuotedSticker = type === "extendedTextMessage" && content.includes("stickerMessage")
const isQuotedContact = type === "extendedTextMessage" && content.includes("contactMessage")
const isQuotedLocation = type === "extendedTextMessage" && content.includes("locationMessage")
const isQuotedProduct = type === "extendedTextMessage" && content.includes("productMessage")


// ¿El mensaje citado trae una foto o video "normal" (que el /s de siempre ya sabe leer)?
const RSMtieneMediaNormal = (q) => !!(q?.imageMessage || q?.videoMessage || q?.viewOnceMessageV2?.message?.imageMessage || q?.viewOnceMessageV2?.message?.videoMessage || q?.viewOnceMessage?.message?.imageMessage || q?.viewOnceMessage?.message?.videoMessage)

const getFileBuffer = async (mediakey, MediaType) => {
const stream = await downloadContentFromMessage(mediakey, MediaType)
let buffer = Buffer.from([])
for await(const chunk of stream) {
buffer = Buffer.concat([buffer, chunk]) }
return buffer}



// 🖼️ Devuelve la imagen que mandaron con el comando o la imagen respondida (o null)
const obtenerImagenDelMensaje = async () => {
  try {
    const citado = info.message?.extendedTextMessage?.contextInfo?.quotedMessage
    const img = info.message?.imageMessage
      || citado?.imageMessage
      || citado?.viewOnceMessageV2?.message?.imageMessage
      || citado?.viewOnceMessage?.message?.imageMessage
      || info.message?.viewOnceMessageV2?.message?.imageMessage
    if (!img) return null
    return await getFileBuffer(img, 'image')
  } catch (e) {
    console.log('Error leyendo imagen:', e.message)
    return null
  }
}

//funcion para mencionar 

const obtenerMencionado = (info) => {
    const context = info.message?.extendedTextMessage?.contextInfo
        || info.message?.contextInfo
        || null;

    if (context?.mentionedJid && context.mentionedJid.length > 0) {
        return context.mentionedJid[0];
    }

    if (context?.participant) {
        return context.participant;
    }

    return null;
};

     //  Time
const runtime = function(seconds) {
    seconds = Number(seconds);
    const days = Math.floor(seconds / (3600 * 24));
    const hours = Math.floor((seconds % (3600 * 24)) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = Math.floor(seconds % 60); // Utilizando Math.floor() para asegurar que los segundos sean enteros
    const parts = [];    
    if (days > 0) {
        parts.push(days + (days === 1 ? " 𝙳𝙸𝙰" : " 𝙳𝙸𝙰𝚂"));
    }
    if (hours > 0) {
        parts.push(hours + (hours === 1 ? " 𝙷𝙾𝚁𝙰" : " 𝙷𝙾𝚁𝙰𝚂"));
    }
    if (minutes > 0) {
        parts.push(minutes + (minutes === 1 ? "  𝙼𝙸𝙽𝚄𝚃𝙾" : " 𝙼𝙸𝙽𝚄𝚃𝙾𝚂"));
    }
   if (remainingSeconds > 0) {
    parts.push(remainingSeconds + (remainingSeconds === 1 ? " 𝚂𝙴𝙶𝚄𝙽𝙳𝙾" : " 𝚂𝙴𝙶𝚄𝙽𝙳𝙾𝚂"));
    }    
    return parts.join(', ');
}

  // Respuesta
     const respuesta = {
  admin: "『 🚫 𝒏𝒐 𝒆𝒓𝒆𝒔 𝒖𝒏 𝒂𝒅𝒎𝒊𝒏 』",
  botadmin: "『 ⚠️ 𝒆𝒍 𝒃𝒐𝒕 𝒅𝒆𝒃𝒆 𝒕𝒆𝒏𝒆𝒓 𝒑𝒆𝒓𝒎𝒊𝒔𝒐 𝒅𝒆 𝒂𝒅𝒎𝒊𝒏 』",
  grupos: "『 💬 𝒄𝒐𝒎𝒂𝒏𝒅𝒐 𝒅𝒊𝒔𝒑𝒐𝒏𝒊𝒃𝒍𝒆 𝒔𝒐𝒍𝒐 𝒆𝒏 𝒈𝒓𝒖𝒑𝒐𝒔 』",
  vacio: "『 ❓ 𝒆𝒔𝒄𝒓𝒊𝒃𝒆 𝒂𝒍𝒈𝒐, 𝒏𝒐 𝒑𝒖𝒆𝒅𝒐 𝒂𝒅𝒊𝒗𝒊𝒏𝒂𝒓 』",
  miowner: "『 ⛔ 𝒏𝒐 𝒆𝒓𝒆𝒔 𝒎𝒊 𝒄𝒓𝒆𝒂𝒅𝒐𝒓 』",

  registro: `
╔════◇◆◇════╗
💬 ❝ 𝑷𝒓𝒊𝒎𝒆𝒓𝒐 𝒅𝒆𝒃𝒆𝒔 𝒓𝒆𝒈𝒊𝒔𝒕𝒓𝒂𝒓𝒕𝒆 🤔 ¡𝑬𝒔 𝒇𝒂𝒄𝒊𝒍! 😄 ❞
💬 ❝ 𝑬𝒔𝒄𝒓𝒊𝒃𝒆:  .𝒓𝒆𝒈 ❞
╚════◇◆◇════╝
`,

  yaregistro: `
╔══════◇◆◇══════╗
💬 ❝ 𝑳𝒐 𝒍𝒂𝒎𝒆𝒏𝒕𝒐, 𝒚𝒂 𝒆𝒔𝒕𝒂́𝒔 𝒓𝒆𝒈𝒊𝒔𝒕𝒓𝒂𝒅𝒐 🗒 ❞
╚══════◇◆◇══════╝
`,

  coins: `『 💰 ᴄᴏɪɴs ɪɴsᴜғɪᴄɪᴇɴᴛᴇs @${sender.split('@')[0]} 』`
}

 
   // Verificados
 const SvnC = {key : {participant : '0@s.whatsapp.net'},message : {contactMessage : {displayName : `${pushname}`}}};
 
  // Funciones para crear códigos de 6 Digitos
  
  function generarCodigo() {
    const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let codigo = '';
    for (let i = 0; i < 6; i++) {
        const indice = Math.floor(Math.random() * caracteres.length);
        codigo += caracteres.charAt(indice);
    }
    return codigo;
}


 // MENSAJES EN CONSOLA
 
// comando pv
if (!isGroup && isCmd) console.log( '\n  ╔─━━━━ ', color(' 𝗖𝗠𝗗 「 𝗨𝗦𝗨𝗔𝗥𝗜𝗢 」','blue'), '━━━━─╗','\n',
color(' GRUPO :','lime'),color(groupName,'cyan'),'\n',
color(' NOMBRE :','lime'),color(pushname,'cyan'),'\n',
color(' COMANDO :','lime'),color(comando,'cyan'),'\n',
color(' HORA :','lime'),color(hora,'cyan'),'\n',
color(' DATOS :','lime'),color(data,'cyan'),'\n',color(' ╚─━━━━━━ '),color ('𝗘𝗹𝗶𝘀𝘃𝗮𝗻 | 𝗥𝘆𝘂𝗸','red'), '━━━━━─╝')

//pv
if (!isCmd && !isGroup) console.log( '\n  ╔─━━━━━', color(' 𝗖𝗛𝗔𝗧 「 𝗕𝗢𝗧 」','blue'), '━━━━━─╗','\n',
color(' GRUPO :','lime'),color(groupName,'cyan'),'\n',
color(' NOMBRE :','lime'),color(pushname,'cyan'),'\n',
color(' MENSAJE :','lime'),color(budy,'cyan'),'\n',
color(' HORA :','lime'),color(hora,'cyan'),'\n',
color(' DATOS :','lime'),color(data,'cyan'),'\n',color(' ╚─━━━━━━━━ '),color ('【✔】 ','red'), '━━━━━━━━━─╝')

//comando grupo
if (isCmd && isGroup) console.log( '\n  ╔─━━━ ', color('  𝗖𝗠𝗗「 𝗨𝗦𝗨𝗔𝗥𝗜𝗢 」','blue'), '━━━─╗','\n',
color(' GRUPO :','lime'),color(groupName,'cyan'),'\n',
color(' NOMBRE :','lime'),color(pushname,'cyan'),'\n',
color(' COMANDO :','lime'),color(comando,'cyan'),'\n',
color(' HORA :','lime'),color(hora,'cyan'),'\n',
color(' DATOS :','lime'),color(data,'cyan'),'\n',color(' ╚─━━━━━━ '),color ('𝗘𝗹𝗶𝘀𝘃𝗮𝗻 | 𝗥𝘆𝘂𝗸','red'), '━━━━━─╝')

//mensaje grupo
if (!isCmd && isGroup) console.log( '\n  ╔─━━━━━', color(' 𝗖𝗛𝗔𝗧「 𝗕𝗢𝗧 」','blue'), '━━━━━─╗','\n',
color(' GRUPO :','lime'),color(groupName,'cyan'),'\n',
color(' NOMBRE :','lime'),color(pushname,'cyan'),'\n',
color(' MENSAJE :','lime'),color(budy,'cyan'),'\n',
color(' HORA :','lime'),color(hora,'cyan'),'\n',
color(' DATOS :','lime'),color(data,'cyan'),'\n',color(' ╚─━━━━━━━━━ '),color ('【✔】 ','red'), '━━━━━━━━━─╝')
   
  
//ban grupo
// En un grupo baneado el bot no responde... salvo al dueño para que pueda usar /unbangp
if(isBanGp && !(isOwner && comando === 'unbangp')) {
return
}
      // antiprivado
if(isAntipv && !isGroup && !isOwner){
Naufra.updateBlockStatus(sender, 'block')
}

// 🔇 Aplica el silencio del comando .mute: si el que escribe está silenciado en
// este grupo, se le borra el mensaje (menos si ya venció el tiempo, ahí se le
// levanta el silencio automáticamente).
if (isGroup) {
  const grupoSilenciado = muted.find(g => g.jid === from)
  if (grupoSilenciado && grupoSilenciado.numbers.includes(sender)) {
    const limiteMute = (grupoSilenciado.untils && grupoSilenciado.untils[sender]) || 0
    if (Date.now() < limiteMute) {
      try {
        await Naufra.sendMessage(from, { delete: { remoteJid: from, fromMe: false, id: info.key.id, participant: sender } })
      } catch (e) {}
      return
    } else {
      grupoSilenciado.numbers = grupoSilenciado.numbers.filter(u => u !== sender)
      if (grupoSilenciado.untils) delete grupoSilenciado.untils[sender]
      fs.writeFileSync('./settings/Grupo/Json/muted.json', JSON.stringify(muted, null, 2))
    }
  }
}

// 🚫 ANTILINK — en la V5 estaba dentro de los comandos y solo revisaba mensajes
// que empezaban con el prefijo, por eso casi nunca funcionaba.
{
/// 🚫 ANTILINK MEJORADO CON DEPURACIÓN Y COMPATIBILIDAD LID/JID

const { jidNormalizedUser } = require("@whiskeysockets/baileys")
const texto = (budy || "").toLowerCase()

if (isGroup && isAntiLink && !isBot && !isGroupAdmins && !isOwner) { // !isBot: que no se expulse a sí mismo por sus propios links
  if (texto.includes(".com") || texto.includes("http://") || texto.includes("https://")) {
    console.log("⚠️ Enlace detectado:", texto)

    const groupMetadata = await Naufra.groupMetadata(from)
    const botIsAdmin = groupMetadata.participants.find(p => p.id === owner && p.admin)
    if (!isBotGroupAdmins) return enviar("⚠️ No soy administrador, no puedo expulsar.")

    const member = groupMetadata.participants.find(p => p.id === sender)
    if (!member) return console.log("⚠️ El usuario ya no está en el grupo.")

    const Kick = jidNormalizedUser(sender)
    console.log("👞 Intentando expulsar a:", Kick)

    try {
      console.log("🗑️ Eliminando mensaje...")
      await Naufra.sendMessage(from, { 
        delete: { remoteJid: from, fromMe: false, id: info.key.id, participant: sender } 
      })

      console.log("🚷 Expulsando usuario...")
      const result = await Naufra.groupParticipantsUpdate(from, [Kick], "remove")
      console.log("✅ Resultado expulsión:", result)

      await enviar(`🚫 Se detectó un link prohibido, el usuario @${sender.split("@")[0]} fue eliminado`, { mentions: [sender] })

    } catch (err) {
      console.log("❌ Error al ejecutar antilink:")
      console.log("Mensaje:", err.message)
      console.log("Stack completo:", err)
      await enviar(`⚠️ No se pudo expulsar a @${sender.split("@")[0]}.\nMotivo: ${err.message}`, { mentions: [sender] })
    }
  }
}
}

// El bot solo responde a comandos; no ejecuta juegos ni acciones sin prefijo.
if (!isCmd) return;

// INICIO DE COMANDOS
// 🔊 Esta instalación está dedicada exclusivamente a stickers con sonido.
if (!['stickersonido', 'stickeraudio', 'saudio', 'ssonido', 'stickersound', 'ttdsticker', 'tsticker', 'menu', 'help', 'bantuan'].includes(comando)) return;

//solo funciona si está activado el bot
// Si el grupo está en modo admin y el usuario no es admin ni owner, se bloquea su acceso
if (isModoAdmin && !isGroupAdmins && !isOwner) return;
if (!botActivo && !isOwner) return

// 🔑 COMANDOS QUE USAN LA API OFICIAL (api.naufrabot.com)
// Si el dueño todavía no puso su NAUFRA_KEY en settings.json, en vez de dar
// un error raro, el bot explica cómo conseguir la clave.
const comandosConApi = ['ttdsticker', 'tsticker'];
if (comandosConApi.includes(comando) && !tieneApiKey()) {
  return enviar(`🔑 *Este comando necesita la API oficial de NaufraBot*

El dueño del bot todavía no colocó su *API Key*.
👑 Dueño: escribe *${prefixo}setclave TU_CLAVE* (o ponla en settings/settings.json, campo NAUFRA_KEY).

🌐 Consigue tu clave aquí: https://api.naufrabot.com
📚 Escribe *${prefixo}comprarapi* para ver los pasos.`)
}

switch (comando) {
  case 'menu':
  case 'help':
  case 'bantuan': {
    const comandos = [
      `${prefixo}stickersonido`,
      `${prefixo}stickeraudio`,
      `${prefixo}saudio`,
      `${prefixo}ssonido`,
      `${prefixo}stickersound`
    ].join('\n');

    await enviar(`🔊 *STICKERS CON SONIDO*

Responde a una foto, video, GIF o sticker con uno de estos comandos:
${comandos}

Si el video tiene sonido, se utiliza ese audio. Si es una imagen, GIF o sticker, envía después un audio o nota de voz de hasta 10 segundos.

La animación del sticker dura como máximo 5 segundos. 🎶

🎬 *TikTok → Sticker animado*
${prefixo}TTDsticker <enlace>
También puedes usar ${prefixo}Tsticker.`);
    break;
  }

  case 'stickersonido':
  case 'stickeraudio':
  case 'saudio':
  case 'ssonido':
  case 'stickersound': {
    const replySeguro = async (texto, extra = {}) => {
      try {
        await enviar(texto, extra);
      } catch (errorAviso) {
        console.log('[stickersonido] No se pudo enviar el aviso:', errorAviso.message);
      }
    };

    try {
      await require('./settings/lib/stickersonido.js').iniciar({
        naufra: Naufra,
        info,
        from,
        reply: replySeguro,
        prefix: prefixo,
        pushname,
        botName: Bot
      });
    } catch (e) {
      console.error('[stickersonido]', e?.stack || e);
      await replySeguro('❌ No pude crear el sticker con sonido.');
    }
    break;
  }

  case 'ttdsticker':
  case 'tsticker': {
    if (!q) {
      return enviar('🎬 Envía un enlace de TikTok.\n\nEjemplo: ' + prefixo + 'TTDsticker https://www.tiktok.com/@usuario/video/...');
    }

    let parsedTikTokUrl;
    try {
      parsedTikTokUrl = new URL(q.trim());
    } catch (_) {
      return enviar('❌ El enlace no parece ser de TikTok.');
    }

    if (
      !['http:', 'https:'].includes(parsedTikTokUrl.protocol) ||
      !(parsedTikTokUrl.hostname === 'tiktok.com' || parsedTikTokUrl.hostname.endsWith('.tiktok.com'))
    ) {
      return enviar('❌ El enlace no parece ser de TikTok.');
    }

    let stickerPath = null;
    try {
      await enviar('📥 Descargando el video de TikTok y convirtiéndolo en sticker...');
      const videoURL = `${APINAUFRA}/tiktok?apikey=${encodeURIComponent(NAUFRA_KEY)}&url=${encodeURIComponent(q.trim())}`;
      const response = await axios.get(videoURL, {
        responseType: 'arraybuffer',
        timeout: 90000,
        maxContentLength: 40 * 1024 * 1024,
        maxBodyLength: 40 * 1024 * 1024,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36'
        }
      });

      const videoBuffer = Buffer.from(response.data || []);
      const contentType = String(response.headers?.['content-type'] || '').toLowerCase();
      if (!videoBuffer.length) throw new Error('La descarga llegó vacía');
      if (videoBuffer.length > 40 * 1024 * 1024) throw new Error('El video supera el límite de 40 MB');
      if (contentType.includes('json') || (!contentType.includes('video/') && videoBuffer.subarray(4, 8).toString() !== 'ftyp')) {
        throw new Error('La API no devolvió un archivo de video válido');
      }

      const { writeExifVid } = require('./fuction/sticker/exif.js');
      stickerPath = await writeExifVid(videoBuffer, {
        packname: Bot || 'NaufraBot',
        author: 'NaufraBot'
      }, 5);

      if (!stickerPath || !fs.existsSync(stickerPath)) throw new Error('No se pudo generar el WebP');
      const stickerBuffer = fs.readFileSync(stickerPath);
      if (!stickerBuffer.length) throw new Error('El sticker generado está vacío');

      await Naufra.sendMessage(from, { sticker: stickerBuffer }, { quoted: info });
    } catch (e) {
      console.error('[tiktok-sticker]', e?.stack || e);
      await enviar('❌ No pude convertir ese TikTok en sticker. Prueba con otro enlace.');
    } finally {
      if (stickerPath) {
        try { fs.unlinkSync(stickerPath); } catch (_) {}
      }
    }
    break;
  }

  default:
    return;
}
 
 } catch (e) {

 e = String(e)
if (!e.includes("this.isZero") && !e.includes("Could not find MIME for Buffer <null>") && !e.includes("Cannot read property 'conversation' of null") && !e.includes("Cannot read property 'contextInfo' of undefined") && !e.includes("Cannot set property 'mtype' of undefined") && !e.includes("jid is not defined")) {
console.log('Error : %s', color(e, 'red'))
}
 
 }   
 
 
 
 
 
 
        
    })


    
}
///////////MODIFIC INDEX 
startProo().catch(e => {
  console.log(chalk.red('❌ No se pudo iniciar el bot:'), e.message)
  programarReconexion(e.message)
})
fs.watchFile('./index.js', (curr, prev) => {
if (curr.mtime.getTime() !== prev.mtime.getTime()) {
console.log(color('  [❗] El archivo Index fue modificada',"blue"));
process.exit()
}
})

