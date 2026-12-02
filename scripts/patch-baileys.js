const fs = require('fs')
const path = require('path')

const target = path.join(__dirname, '..', 'node_modules', '@whiskeysockets', 'baileys', 'lib', 'Socket', 'messages-send.js')

if (!fs.existsSync(target)) {
  console.warn('[patch-baileys] No se encontró messages-send.js; se omite el parche.')
  process.exit(0)
}

let source = fs.readFileSync(target, 'utf8')
const original = /await assertSessions\(senderKeyJids, false\);\s*const result = await createParticipantNodes\(senderKeyJids, senderKeyMsg, extraAttrs\);/

if (source.includes('retrying sender-key sessions per JID')) {
  console.log('[patch-baileys] El parche para envíos grupales ya está aplicado.')
  process.exit(0)
}

if (!original.test(source)) {
  console.warn('[patch-baileys] No coincide la versión instalada de Baileys; no se modificó.')
  process.exit(0)
}

const replacement = `let reachableRecipients = [...senderKeyJids]
try {
  await assertSessions(senderKeyJids, false)
} catch (sessionErr) {
  const reason = String(sessionErr && sessionErr.message || sessionErr)
  const recoverable = /not-acceptable|timed out|no sessions/i.test(reason)
  if (!recoverable || senderKeyJids.length <= 1) throw sessionErr

  logger.warn(
    { count: senderKeyJids.length, err: reason },
    'batch assertSessions failed — retrying sender-key sessions per JID'
  )

  reachableRecipients = []
  for (const candidateJid of senderKeyJids) {
    try {
      await assertSessions([candidateJid], false)
      reachableRecipients.push(candidateJid)
    } catch (deviceErr) {
      logger.warn(
        { jid: candidateJid, err: String(deviceErr && deviceErr.message || deviceErr) },
        'skipping unreachable participant device'
      )
    }
  }
}

if (reachableRecipients.length) {
  const result = await createParticipantNodes(reachableRecipients, senderKeyMsg, extraAttrs);
  shouldIncludeDeviceIdentity = shouldIncludeDeviceIdentity || result.shouldIncludeDeviceIdentity
  participants.push(...result.nodes)
}`

source = source.replace(original, replacement)
fs.writeFileSync(target, source)
console.log('[patch-baileys] Parche de sesiones grupales aplicado correctamente.')
