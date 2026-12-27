/* Guard for app/utils/aturan-reservasi.ts, the twin of the API's ReservasiAturan
 * (tests/Unit/ReservasiAturanTest.php): node tools/uji-aturan-reservasi.mjs
 * 2026-12-26 is a Saturday. */
import * as A from '../app/utils/aturan-reservasi.ts'

let gagal = 0
const samakan = (nama, dapat, harap) => {
  const ok = JSON.stringify(dapat) === JSON.stringify(harap)
  if (!ok) gagal++
  console.log(`  ${ok ? 'OK   ' : 'GAGAL'} ${nama}`, ok ? '' : JSON.stringify({ dapat, harap }))
}
const a = {
  batasJam: { aktif: true, hari: [6], tanggal: ['2026-12-31'], jam: '22:00' },
  wajibDp: { aktif: true, hari: [6], tanggal: ['2026-12-31'] },
}
const batas = (t, j) => A.lewatBatasJam(a, t, j)
samakan('sebelum jam batas boleh', batas('2026-12-26', '21:55'), '')
samakan('tepat dan sesudah jam batas ditolak', [batas('2026-12-26', '22:00'), batas('2026-12-26', '23:30')], ['22:00', '22:00'])
samakan('lewat tengah malam ikut malam sebelumnya', [batas('2026-12-27', '00:30'), batas('2026-12-26', '00:30'), batas('2026-12-27', '05:00')], ['22:00', '', ''])
samakan('hari lain bebas, tanggal khusus kena', [batas('2026-12-25', '23:00'), batas('2026-12-31', '22:15')], ['', '22:00'])
samakan('wajib DP', [A.hariWajibDp(a, '2026-12-26', '19:00'), A.hariWajibDp(a, '2026-12-28', '19:00'), A.hariWajibDp(a, '2026-12-31', '19:00')], [true, false, true])
samakan('mati, kosong, jam rusak', [A.lewatBatasJam(null, '2026-12-26', '23:00'), A.lewatBatasJam(A.aturanKosong(), '2026-12-26', '23:00'), batas('2026-12-26', ''), batas('', '23:00')], ['', '', '', ''])
samakan('awal bulan mundur benar', A.malamReservasi('2027-01-01', '01:00'), { tgl: '2026-12-31', menit: 1500 })
samakan('nama malam', A.namaMalam('2026-12-27', '00:30'), 'Sabtu')
samakan('ringkasan hari', [A.ringkasHari({ hari: [0, 5, 6], tanggal: ['2026-12-31'] }, t => t), A.ringkasHari({ hari: [], tanggal: [] }, t => t)], ['Jumat, Sabtu, Minggu dan 2026-12-31', ''])
console.log(gagal ? `\nGAGAL ${gagal}\n` : '\nSEMUA OK\n')
process.exit(gagal ? 1 : 0)
