/* Guard for pinLemah(): it must match PinWajibGanti::lemah() in laksamana-api (LM-SEC-006).
 * node tools/uji-pin.mjs (Node 24: imports .ts directly)
 */
import assert from 'node:assert/strict'

const { pinLemah } = await import('../app/utils/pin.ts')

for (const p of ['', '1111', '0000', '999999', '1234', '4567', '123456', '9876', '3210', '2468', '1212', '112233']) {
  assert.equal(pinLemah(p), true, `${p} should be weak`)
}
for (const p of ['5791', '8264', '147258', '1243', '90817', 'kunci-abcdef']) {
  assert.equal(pinLemah(p), false, `${p} should not be weak`)
}
console.log('uji-pin: OK')
