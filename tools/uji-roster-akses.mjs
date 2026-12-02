/* Guard for app/utils/roster-akses.ts (who sees other crew's personal data in the rosters).
 *   node tools/uji-roster-akses.mjs     (Node 24: imports the .ts directly)
 *
 * The server blanks the fields (laksamana-api AccountService::rosterAccess); this is the same
 * rule on the screen. A drift here makes the Jadwal export either refuse an HRD or hand a
 * head a file whose Employee ID column is empty (Talenta then skips every row silently).
 */
const A = await import('../app/utils/roster-akses.ts')

let ok = 0
let gagal = 0
const cek = (nama, syarat, ket = '') => {
  if (syarat) {
    ok++
    console.log('  OK    ' + nama)
  }
  else {
    gagal++
    console.log('  GAGAL ' + nama + (ket ? ' — ' + ket : ''))
  }
}

const me = (modules = [], adminModules = []) => ({ modules, adminModules })

// [label, me, data HR, nomor HP]
const kasus = [
  ['crew biasa', me(['jadwal']), false, false],
  ['tanpa modul', me(), false, false],
  ['anggota event', me(['event']), false, false],
  ['admin modul lain', me(['event'], ['event']), false, false],
  ['anggota marketing', me(['marketing']), false, true],
  ['anggota bd', me(['bd']), false, true],
  ['anggota hr', me(['hr']), true, true],
  ['admin hr', me([], ['hr']), true, true],
  ['admin jadwal (HRD)', me(['jadwal'], ['jadwal']), true, true],
  ['superadmin', me([], ['*']), true, true],
]
for (const [nama, m, hr, hp] of kasus) {
  cek(`${nama}: data HR ${hr ? 'terlihat' : 'disembunyikan'}`, A.bolehDataHr(m) === hr)
  cek(`${nama}: nomor HP ${hp ? 'terlihat' : 'disembunyikan'}`, A.bolehNoHp(m) === hp)
}
cek('belum masuk (null) tidak melihat apa pun', !A.bolehDataHr(null) && !A.bolehNoHp(null))
cek('me tanpa daftar modul tidak melempar', !A.bolehDataHr({}) && !A.bolehNoHp({}))

console.log(`\n${ok} OK, ${gagal} GAGAL`)
process.exit(gagal ? 1 : 0)
