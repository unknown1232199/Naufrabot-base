const fs = require('fs')
const path = require('path')

const target = path.join(__dirname, '..', 'node_modules', '@whiskeysockets', 'baileys', 'lib', 'Socket', 'messages-send.js')
const marker = 'retrying sender-key sessions per JID'
const replacement = `let reachableRecipients = [...senderKeyJids]
try {
  await assertSessions(senderKeyJids, false)
} catch (sessionErr) {
  const reason = String(sessionErr && sessionErr.message || sessionErr)
  const recoverable = /not-acceptable|timed out|no sessions/i.test(reason)
  if (!recoverable || senderKeyJids.length <= 1) throw sessionErr

  logger.warn(
    { count: senderKeyJids.length, err: reason },
    'retrying sender-key sessions per JID'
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

let result = { nodes: [], shouldIncludeDeviceIdentity: false }
if (reachableRecipients.length) {
  result = await createParticipantNodes(reachableRecipients, senderKeyMsg, extraAttrs)
}
shouldIncludeDeviceIdentity = shouldIncludeDeviceIdentity || result.shouldIncludeDeviceIdentity
participants.push(...result.nodes);`

if (!fs.existsSync(target)) {
  console.warn('[patch-baileys] No se encontró messages-send.js; se omite el parche.')
  process.exit(0)
}

let source = fs.readFileSync(target, 'utf8')

if (source.includes(marker)) {
  const firstPush = source.indexOf('participants.push(...result.nodes)')
  const secondPush = source.indexOf('participants.push(...result.nodes)', firstPush + 1)

  if (firstPush >= 0 && secondPush > firstPush) {
    const patchStart = source.lastIndexOf('let reachableRecipients = [...senderKeyJids]', firstPush)
    const patchEnd = secondPush + 'participants.push(...result.nodes)'.length
    if (patchStart < 0) {
      console.warn('[patch-baileys] No se pudo localizar el parche anterior; no se modificó.')
      process.exit(0)
    }
    source = source.slice(0, patchStart) + replacement + source.slice(patchEnd)
    fs.writeFileSync(target, source)
    console.log('[patch-baileys] Parche grupal actualizado y corregido (v2).')
    process.exit(0)
  }

  console.log('[patch-baileys] El parche grupal ya está aplicado.')
  process.exit(0)
}

const original = /await assertSessions\(senderKeyJids, false\);\s*const result = await createParticipantNodes\(senderKeyJids, senderKeyMsg, extraAttrs\);\s*shouldIncludeDeviceIdentity = shouldIncludeDeviceIdentity \|\| result\.shouldIncludeDeviceIdentity;\s*participants\.push\(\.\.\.result\.nodes\);/

if (!original.test(source)) {
  console.warn('[patch-baileys] No coincide la versión instalada de Baileys; no se modificó.')
  process.exit(0)
}

source = source.replace(original, replacement)
fs.writeFileSync(target, source)
console.log('[patch-baileys] Parche de sesiones grupales aplicado correctamente (v2).')
