/*
 * tools/uji-promo.mjs — guard for app/utils/promo-voucher.ts, the rules the Promo & Voucher screens show. The
 * server decides (laksamana-api PromoRules); what fails silently here is a screen that says something else than
 * the server: "Berlaku sekarang" outside the hours, a quota shown as open when it is used up, a form that
 * promises "bisa langsung terbit" and then lands in approval.
 *
 *   node tools/uji-promo.mjs      (Node 24: imports the .ts directly)
 */
import { register } from 'node:module'

register('data:text/javascript,' + encodeURIComponent(`
  import { pathToFileURL } from 'node:url'
  import path from 'node:path'
  export async function resolve(spec, ctx, next) {
    if (spec.startsWith('~/')) return next(pathToFileURL(path.resolve('app', spec.slice(2) + '.ts')).href, ctx)
    return next(spec, ctx)
  }
`))

const P = await import('../app/utils/promo-voucher.ts')

let ok = 0
let gagal = 0
const cek = (nama, dapat, harap) => {
  const sama = JSON.stringify(dapat) === JSON.stringify(harap)
  if (sama) {
    ok++
    console.log('  OK    ' + nama)
  }
  else {
    gagal++
    console.log(`  GAGAL ${nama}  — dapat ${JSON.stringify(dapat)}, harusnya ${JSON.stringify(harap)}`)
  }
}

const SET = { batasPersen: 25, batasBiaya: 2000000, sponsorSetuju: true, ingatHari: 3, ingatKuota: 20, rataBill: 75000 }
const program = (over = {}) => ({
  ...P.programKosong('promo'),
  status: 'terbit',
  versi: 1,
  hitung: { n: 0, hariIni: 0, potong: 0, hpp: 0, omzet: 0, orang: 0 },
  mulai: '2026-12-01',
  selesai: '2026-12-31',
  manfaat: { ...P.programKosong('promo').manfaat, n: 10, max: 20000 },
  kuota: { total: 100, hari: null, orang: null },
  ...over,
})
const jam = (tanggal, j, menit = 0) => ({ tanggal, jam: j, menit })

console.log('\npromo: waktu WIB')
cek('WIB dari UTC', P.kiniWib(new Date('2026-12-29T17:30:00Z')), { tanggal: '2026-12-30', jam: 0, menit: 30 })
cek('lewat tengah malam masih hari kemarin', P.tanggalOps(jam('2026-12-30', 3, 59)), '2026-12-29')
cek('pukul 04.00 sudah hari baru', P.tanggalOps(jam('2026-12-30', 4)), '2026-12-30')

console.log('\npromo: hari dan jam')
const sore = program({ syarat: { ...P.programKosong('promo').syarat, jam: ['18:00', '00:00'] } })
cek('sebelum jam: nanti', P.waktuP(sore, jam('2026-12-29', 12)).nanti, true)
cek('di dalam jam', P.waktuP(sore, jam('2026-12-29', 23, 59)).ok, true)
cek('tengah malam sudah lewat', P.waktuP(sore, jam('2026-12-30', 0, 0)).ok, false)
const larut = program({ syarat: { ...P.programKosong('promo').syarat, jam: ['22:00', '02:00'] } })
cek('jam melewati tengah malam', P.waktuP(larut, jam('2026-12-30', 1)).ok, true)
const senin = program({ syarat: { ...P.programKosong('promo').syarat, hari: [1, 2, 3, 4, 5] } })
cek('Sabtu ditolak untuk Senin–Jumat', P.waktuP(senin, jam('2027-01-02', 12)).ok, false)
cek('nama rentang hari', P.hariT([1, 2, 3, 4, 5]), 'Senin–Jumat')
cek('akhir pekan', P.hariT([0, 6]), 'Sabtu–Minggu')

console.log('\npromo: status')
const k = jam('2026-12-15', 12)
cek('berjalan', P.faseP(program(), k), 'jalan')
cek('kuota habis', P.faseP(program({ hitung: { n: 100 } }), k), 'habis')
cek('belum mulai', P.faseP(program(), jam('2026-11-30', 12)), 'jadwal')
cek('berakhir', P.faseP(program(), jam('2027-01-01', 12)), 'berakhir')
cek('jeda tetap jeda', P.faseP(program({ status: 'jeda' }), k), 'jeda')
cek('peringatan hari terakhir', P.segeraP(program(), SET, jam('2026-12-31', 12)), ['Hari terakhir'])
cek('peringatan sisa kuota', P.segeraP(program({ hitung: { n: 85 } }), SET, k), ['Sisa kuota 15'])

console.log('\npromo: persetujuan (sama dengan server)')
cek('kecil: langsung terbit', P.perluSetuju(program(), SET), [])
cek('diskon di batas', P.perluSetuju(program({ manfaat: { ...program().manfaat, n: 25 } }), SET).length, 1)
cek('tanpa kuota', P.perluSetuju(program({ kuota: { total: null, hari: null, orang: null } }), SET), ['Tanpa batas kuota, biayanya tidak bisa dihitung'])
cek('biaya per hari dikali hari yang berlaku', P.risikoP(program({ kuota: { total: null, hari: 2, orang: null }, syarat: { ...P.programKosong('promo').syarat, hari: [1] } }), SET).kali, 8)
cek('sponsor selalu', P.perluSetuju(program({ jenis: 'sponsor' }), SET).length, 1)

console.log('\npromo: kata-kata')
cek('manfaat persen', P.manfaatT(program()).replace(/\s/g, ' '), 'Diskon 10%, maks Rp 20.000')
cek('judul ribuan', P.manfaatS({ manfaat: { t: 'potong', n: 10000 } }), 'Rp10rb')
cek('syarat tanpa gabung', P.snk(program()).includes('Tidak bisa digabung dengan promo lain.'), true)
cek('tugas sendiri mengganti yang otomatis', P.instrP(program({ instr: { kasir: 'Cek kartu.' } }), 'kasir'), 'Cek kartu.')

console.log('\npromo: briefing dan hak')
const kru = { key: 'u1', nama: 'A', peran: 'kru', div: ['bar'] }
const untukBar = program({ id: 'p1', div: ['bar'] })
const st = { saya: kru, program: [untukBar, program({ id: 'p2', div: ['kasir'] })], baca: {} }
cek('hanya program divisinya', P.belumBaca(st, k).map(p => p.id), ['p1'])
cek('sudah dibaca hilang', P.belumBaca({ ...st, baca: { 'p1:u1': { v: 1 } } }, k).length, 0)
cek('versi baru diminta baca lagi', P.belumBaca({ ...st, program: [{ ...untukBar, versi: 2 }], baca: { 'p1:u1': { v: 1 } } }, k).length, 1)
cek('kru tidak mencatat', P.bisaPromo(kru, 'catat'), false)
cek('kasir mencatat, tidak membatalkan', [P.bisaPromo({ peran: 'kasir' }, 'catat'), P.bisaPromo({ peran: 'kasir' }, 'batal')], [true, false])

console.log('\npromo: CSV dan laporan')
cek('rumus spreadsheet dimatikan', P.csvPromo([['=1+1', -5]]), '\uFEFF"\'=1+1","-5"')
const lap = P.ringkasLaporan({ program: [untukBar] }, [
  { pid: 'p1', potong: 5000, hpp: 0, sub: 50000, batal: false },
  { pid: 'p1', potong: 9000, hpp: 0, sub: 90000, batal: true },
])
cek('yang dibatalkan tidak dihitung', [lap.sah.length, lap.program[0].potong, lap.program[0].omzet], [1, 5000, 50000])

console.log('\npromo: khusus member')
const tm = P.programTemplate('member')
cek('template diskon member', [tm.jenis, tm.manfaat.n, tm.manfaat.max, tm.syarat.member, tm.mulai], ['loyalty', 10, 25000, true, ''])
cek('program biasa terbuka untuk semua', P.programKosong('loyalty').syarat.member, false)
const tmIsi = { ...tm, mulai: '2026-12-01', selesai: '2026-12-31' }
cek('syarat tamu menyebut member', P.snk(tmIsi).some(x => x.startsWith('Khusus member')), true)
cek('tugas kasir menyebut nomor HP', P.autoInstr(tmIsi, 'kasir').includes('nomor HP'), true)

console.log(`\nPromo & Voucher: ${ok} OK, ${gagal} gagal`)
process.exit(gagal ? 1 : 0)
