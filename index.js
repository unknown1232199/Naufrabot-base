// ══════════════════════════════════════════════════════════
case 'stickersonido':
case 'stickeraudio':
case 'saudio':
case 'ssonido':
case 'stickersound': {
  try {
    await require('./settings/lib/stickersonido.js').iniciar({ naufra: Naufra, info, from, reply: async (texto, extra = {}) => { try { await enviar(texto, extra) } catch (e) { console.log('[stickersonido] no se pudo enviar el aviso:', e.message) } }, prefix: prefixo, pushname, botName: Bot })
  } catch (e) {
    console.log('[stickersonido]', e)
    await enviar('❌ No pude crear el sticker con sonido.').catch(e => console.log('[stickersonido] no se pudo enviar el aviso:', e.message))
  }
}
break