export function validRoll(m) {
 return m?.type==='roll' && typeof m.id==='string' && /^[a-f0-9-]{36}$/.test(m.id) && Number.isSafeInteger(m.version)
}
