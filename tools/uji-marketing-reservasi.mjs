/*
 * tools/uji-marketing-reservasi.mjs — guard for app/utils/marketing-reservasi.ts (client card › Riwayat reservasi:
 * which bookings belong to the client, and how often they came).
 *
 *   node tools/uji-marketing-reservasi.mjs      (Node 24: imports the .ts directly)
 *
 * What fails SILENTLY here: another guest's booking shown on a client, a booking missed because the number was
 * written another way, and a visit counted twice or a no-show counted as a visit.
 */
import { register } from 'node:module'

register('data:text/javascript,' + encodeURIComponent(`
  import { pathToFileURL, fileURLToPath } from 'node:url'
  import path from 'node:path'
  export async function resolve(spec, ctx, next) {
    if (spec.startsWith('~/')) return next(pathToFileURL(path.resolve('app', spec.slice(2) + '.ts')).href, ctx)
    if (spec.startsWith('./') && !path.extname(spec) && ctx.parentURL?.endsWith('.ts'))
      return next(pathToFileURL(path.resolve(path.dirname(fileURLToPath(ctx.parentURL)), spec + '.ts')).href, ctx)
    return next(spec, ctx)
  }
`))

const R = await import('../app/utils/marketing-reservasi.ts')

let ok = 0
let gagal = 0
const cek = (nama, dapat, harap) => {
  if (JSON.stringify(dapat) === JSON.stringify(harap)) {
    ok++
    console.log('  OK    ' + nama)
  }
  else {
    gagal++
    console.log('  GAGAL ' + nama + '\n        dapat ' + JSON.stringify(dapat) + '\n        harap ' + JSON.stringify(harap))
  }
}

const r = (id, phone, date, status, time = '19:00') => ({ id, phone, date, time, status })
const rows = [
  r('a', '6281234567801', '2026-10-01', 'Datang'),
  r('b', '0812-3456-7801', '2026-11-05', 'Completed'),
  r('c', '+62 812 3456 7801', '2026-11-05', 'Checked-in', '20:00'),
  r('d', '81234567801', '2026-11-20', 'No-show'),
  r('e', '081234567801', '2026-12-31', 'Confirmed'),
  r('f', '081234567801', '2026-12-30', 'Cancelled'),
  r('g', '081234567801', '2026-12-01', 'Confirmed'),
  r('x', '081999997801', '2026-12-02', 'Datang'),
  r('y', '', '2026-12-02', 'Datang'),
]
const h = R.riwayatReservasiMkt(rows, '081234567801', '2026-12-25')

cek('cari: empat angka terakhir', R.cariReservasiMkt('+62 812-3456-7801'), '7801')
cek('cari: tanpa nomor yang bisa dipakai', [R.cariReservasiMkt(''), R.cariReservasiMkt('123'), R.cariReservasiMkt('-')], ['', '', ''])
cek('nomor lain dengan akhiran sama tidak ikut', h.baris.map(x => x.id).includes('x'), false)
cek('semua cara menulis nomor ikut, terbaru dulu', h.baris.map(x => x.id), ['e', 'f', 'g', 'd', 'c', 'b', 'a'])
cek('datang: dua meja satu malam satu kali', h.datang, 2)
cek('tidak datang', h.noshow, 1)
cek('akan datang: batal dan yang sudah lewat tidak dihitung', h.akan, 1)
cek('terakhir datang', h.terakhir, '2026-11-05')
cek('klien tanpa nomor: kosong, walau ada baris tanpa nomor', R.riwayatReservasiMkt(rows, '', '2026-12-25'), { baris: [], datang: 0, noshow: 0, akan: 0, belum: 0, terakhir: '', rombongan: 0 })
cek('lewat tapi masih Confirmed: disebut, tidak dihitung datang', h.belum, 1)
cek('"+62 0812" di data klien tetap cocok', R.riwayatReservasiMkt(rows, '+62 0812-3456-7801', '2026-12-25').baris.length, 7)

const n = '081234567801'
const hitung = isi => R.riwayatReservasiMkt(isi, n, '2026-12-25')
cek('tidak datang di satu meja, datang di meja lain: datang saja', (({ datang, noshow }) => ({ datang, noshow }))(hitung([r('1', n, '2026-12-01', 'Datang'), r('2', n, '2026-12-01', 'No-show')])), { datang: 1, noshow: 0 })
cek('dua meja mendatang satu malam: satu', hitung([r('1', n, '2026-12-31', 'Confirmed'), r('2', n, '2026-12-31', 'Pending')]).akan, 1)
cek('hari ini masih mendatang, bukan lewat', (({ akan, belum }) => ({ akan, belum }))(hitung([r('1', n, '2026-12-25', 'Confirmed')])), { akan: 1, belum: 0 })
cek('tanpa tanggal tidak dihitung sebagai hari', (({ datang, terakhir, baris }) => ({ datang, terakhir, n: baris.length }))(hitung([r('1', n, '', 'Datang')])), { datang: 0, terakhir: '', n: 1 })
cek('status lama Booking yang lewat ikut belum ditandai', hitung([r('1', n, '2026-12-01', 'Booking')]).belum, 1)

const orang = (pax, status) => ({ ...r(String(pax), n, '2026-12-01', status), pax })
cek('rombongan terbesar: hanya dari yang datang', hitung([orang(4, 'Datang'), orang('12', 'Datang'), orang(30, 'Cancelled')]).rombongan, 12)

const tamu = { k6281234567801: [3, 1] }
const tiga = [r('1', n, '2026-12-01', 'Datang'), r('2', n, '2026-12-02', 'Datang'), r('3', n, '2026-12-03', 'Datang')]
cek('pencarian lengkap: tidak perlu baca semua', R.kurangReservasiMkt(tamu, n, tiga), false)
cek('server menghitung lebih banyak: baca semua', R.kurangReservasiMkt(tamu, '+62 812-3456-7801', tiga.slice(0, 2)), true)
cek('baris tanpa tanggal tidak menutupi yang hilang', R.kurangReservasiMkt(tamu, n, [...tiga.slice(0, 2), r('4', n, '', 'Datang')]), true)
cek('nomor tidak dikenal server, atau tanpa nomor', [R.kurangReservasiMkt({}, n, []), R.kurangReservasiMkt(tamu, '', [])], [false, false])

console.log(`\nuji-marketing-reservasi: OK ${ok}, GAGAL ${gagal}`)
process.exit(gagal ? 1 : 0)
