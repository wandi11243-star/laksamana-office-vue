/* Guard untuk app/utils/radar.ts: nominal uang "Rp 100.000", Ketentuan Bill, DP VIP.
 * node tools/uji-radar.mjs (Node 24: impor .ts langsung)
 */
import { register } from 'node:module'

register('data:text/javascript,' + encodeURIComponent(`
  import { pathToFileURL } from 'node:url'
  import path from 'node:path'
  export async function resolve(spec, ctx, next) {
    if (spec.startsWith('~/')) return next(pathToFileURL(path.resolve('app', spec.slice(2) + '.ts')).href, ctx)
    if ((spec.startsWith('./') || spec.startsWith('../')) && !path.extname(spec) && ctx.parentURL?.endsWith('.ts')) return next(spec + '.ts', ctx)
    return next(spec, ctx)
  }
`))

const R = await import('../app/utils/radar.ts')

let gagal = 0
const cek = (nama, dapat, harap) => {
  const d = typeof dapat === 'string' ? dapat.replace(/\u00a0/g, ' ') : JSON.stringify(dapat)
  const h = typeof harap === 'string' ? harap : JSON.stringify(harap)
  if (d !== h) gagal++
  console.log(`  ${d === h ? 'OK    ' : 'GAGAL '}${nama}${d === h ? '' : ` — dapat ${d}, harap ${h}`}`)
}

const u = R.uangTeks
cek('angka polos di kunci uang', u('depositNominal', '1500000'), 'Rp 1.500.000')
cek('sudah bertitik', u('sewaVenue', '1.500.000'), 'Rp 1.500.000')
cek('Rp tidak dobel', u('sewaVenue', 'Rp. 500.000 + Rp500000'), 'Rp 500.000 + Rp 500.000')
cek('Rp.500.000 tanpa spasi', u('', 'DP Rp.500.000,- cash'), 'DP Rp 500.000,- cash')
cek('Rp di teks biasa', u('internalNote', 'titip Rp500000 ke kasir'), 'titip Rp 500.000 ke kasir')
cek('angka polos di teks biasa dibiarkan', u('internalNote', 'kode 500000'), 'kode 500000')
cek('kalimat berakhir titik', u('limitAnggaran', 'maksimal 5000000.'), 'maksimal Rp 5.000.000.')
cek('rekening dibiarkan', u('depositVia', 'BCA 1234567890'), 'BCA 1234567890')
cek('persen dibiarkan', u('biayaLain', '1000%'), '1000%')
cek('rb dan juta dibiarkan', u('limitAnggaran', 'Rp 500rb, 1,5 juta'), 'Rp 500rb, 1,5 juta')
cek('jam dan tanggal dibiarkan', u('biayaLain', '19.00, 12-10-2026, 12/10/2026'), '19.00, 12-10-2026, 12/10/2026')
cek('coffee bukan fee', u('coffeeBreak', '2000'), '2000')
cek('nomor HP dibiarkan', u('deposit', '081234567890'), '081234567890')

cek('detailFields memberi Rp', R.detailFields({ sewaVenue: 2000000 })[0].teks, 'Rp 2.000.000')
const bill = R.detailFields({ billKetentuan: { open: 'VIP meja utama', close: '' } })
cek('Ketentuan Bill ikut tampil', [bill[0]?.label, bill[0]?.teks], ['Ketentuan Bill', 'Open Bill: VIP meja utama'])
cek('Ketentuan Bill kosong tidak tampil', R.detailFields({ billKetentuan: { open: '', close: ' ' } }).length, 0)

cek('VIP belum DP', R.dpVipTeks({ ada: false, total: 0, rincian: [] }), 'Belum DP')
cek('VIP DP tanpa hak nominal', R.dpVipTeks({ ada: true, total: null, rincian: [] }), 'Sudah DP')
cek('VIP DP dua kali', R.dpVipTeks({ ada: true, total: 750000, rincian: [{ nominal: 500000, metode: 'Cash' }, { nominal: 250000, metode: '' }] }),
  'Rp 750.000 = Rp 500.000 (Cash) + Rp 250.000')

console.log(gagal ? `\n${gagal} gagal` : '\nSemua lolos')
process.exit(gagal ? 1 : 0)
