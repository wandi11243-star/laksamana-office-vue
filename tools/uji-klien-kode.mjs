/*
 * tools/uji-klien-kode.mjs — guard for app/utils/klien-kode.ts (Database Klien: each client's own code, LM-00001).
 *
 *   node tools/uji-klien-kode.mjs      (Node 24: imports the .ts directly)
 *
 * What fails SILENTLY here: a code handed out twice (a merged client's code forgotten, a double not seen), a client
 * that already has a code getting another one, and the old clients numbered in the wrong order.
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

const K = await import('../app/utils/klien-kode.ts')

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

console.log('Menulis dan membaca kode')
cek('42 → LM-00042', K.tulisKodeKlienMkt(42), 'LM-00042')
cek('lebih dari 5 angka tetap utuh', K.tulisKodeKlienMkt(123456), 'LM-123456')
cek('LM-00042 → 42', K.angkaKodeKlienMkt('LM-00042'), 42)
cek('huruf kecil dan spasi tetap terbaca', K.angkaKodeKlienMkt(' lm-00042 '), 42)
cek('bukan kode kita → null', K.angkaKodeKlienMkt('MBR-1001'), null)
cek('angka kurang dari 5 digit → null', K.angkaKodeKlienMkt('LM-42'), null)
cek('kosong → null', K.angkaKodeKlienMkt(undefined), null)
cek('kode klien dirapikan', K.kodeKlienMkt({ kode: 'lm-00007' }), 'LM-00007')
cek('tanpa kode → kosong', K.kodeKlienMkt({}), '')

console.log('Kode berikutnya')
cek('database kosong mulai dari LM-00001', K.kodeBerikutMkt([]), 'LM-00001')
const ada = [{ id: 'a', kode: 'LM-00003' }, { id: 'b', kode: 'LM-00010' }, { id: 'c' }]
cek('setelah yang tertinggi, bukan mengisi lubang', K.kodeBerikutMkt(ada), 'LM-00011')
cek('import 3 klien dapat 3 kode berurutan', K.kodeBaruMkt(ada, 3), ['LM-00011', 'LM-00012', 'LM-00013'])
cek('import 0 klien tidak dapat kode', K.kodeBaruMkt(ada, 0), [])
const gabung = [{ id: 'a', kode: 'LM-00003', gabungan: [{ id: 'x', tgl: '2026-12-25', oleh: '', data: { kode: 'LM-00020' } }] }]
cek('kode klien yang sudah digabung tidak dipakai lagi', K.kodeBerikutMkt(gabung), 'LM-00021')

console.log('Memberi kode ke klien lama')
const lama = [
  { id: 'c3', nama: 'Cici', createdAt: '2026-12-20' },
  { id: 'c1', nama: 'Andi', createdAt: 1700000000000 }, // Nov 2023, stored by the server as milliseconds
  { id: 'c2', nama: 'Budi', createdAt: '2026-01-05' },
  { id: 'c0', nama: 'Lama sekali' }, // no date: the oldest records
]
const r1 = K.rencanaKodeMkt(lama)
cek('urut dari yang paling lama', r1.beri.map(x => [x.c.id, x.kode]), [['c0', 'LM-00001'], ['c1', 'LM-00002'], ['c2', 'LM-00003'], ['c3', 'LM-00004']])
cek('tidak ada yang diganti', r1.ganti, [])
cek('belum ada yang punya', r1.punya, 0)

const campur = [
  { id: 'p1', nama: 'Punya', kode: 'LM-00005', createdAt: '2026-12-01' },
  { id: 'n1', nama: 'Baru', createdAt: '2025-01-01' },
]
const r2 = K.rencanaKodeMkt(campur)
cek('yang sudah punya kode tidak diubah', r2.beri.map(x => x.c.id), ['n1'])
cek('yang belum punya melanjutkan dari tertinggi', r2.beri.map(x => x.kode), ['LM-00006'])
cek('jumlah yang sudah punya', r2.punya, 1)

const dobel = [
  { id: 'baru', nama: 'Baru', kode: 'LM-00002', createdAt: '2026-12-28' },
  { id: 'lama', nama: 'Lama', kode: 'LM-00002', createdAt: '2026-12-27' },
  { id: 'tanpa', nama: 'Tanpa', createdAt: '2026-12-26' },
]
const r3 = K.rencanaKodeMkt(dobel)
cek('kode dobel: klien yang lebih lama tetap memakainya', r3.ganti.map(x => x.c.id), ['baru'])
cek('kode dobel: yang lebih baru dapat kode baru', r3.ganti.map(x => [x.lama, x.kode]), [['LM-00002', 'LM-00004']])
cek('yang tanpa kode didahulukan', r3.beri.map(x => [x.c.id, x.kode]), [['tanpa', 'LM-00003']])
cek('dua klien punya kode yang sama dihitung satu', r3.punya, 1)

const selesai = K.rencanaKodeMkt([{ id: 'a', kode: 'LM-00001' }, { id: 'b', kode: 'LM-00002' }])
cek('dijalankan lagi setelah selesai: tidak ada yang ditulis', [selesai.beri.length, selesai.ganti.length], [0, 0])
const sama = K.rencanaKodeMkt([{ id: 'b', createdAt: '2026-12-01' }, { id: 'a', createdAt: '2026-12-01' }])
cek('hari sama: urut menurut id, jadi hasilnya selalu sama', sama.beri.map(x => x.c.id), ['a', 'b'])

console.log(`\n${ok} OK, ${gagal} gagal`)
if (gagal) process.exit(1)
