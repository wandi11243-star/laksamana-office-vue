/*
 * tools/uji-marketing-segmen.mjs — guard for app/utils/marketing-segmen.ts (Database Klien › Segmen tersimpan:
 * what is saved, who is in a segment, and Broadcast sending to it).
 *
 *   node tools/uji-marketing-segmen.mjs      (Node 24: imports the .ts directly)
 *
 * What fails SILENTLY here: a segment that quietly loses a filter and so means more people, a broadcast to
 * everyone because a segment was empty or deleted, and a "no promo" forgotten because the other row with that
 * number is outside the segment.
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

const S = await import('../app/utils/marketing-segmen.ts')
const W = await import('../app/utils/marketing-siaran.ts')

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

const K = S.SARING_KLIEN_KOSONG
const f = x => ({ ...K, ...x })
const klien = [
  { id: 'a', nama: 'Andi', hp: '081111111111', izinWa: 'ya', source: 'Instagram', birthday: '1990-02-02' },
  { id: 'b', nama: 'Budi', perusahaan: 'PT Maju', hp: '082222222222', izinWa: 'ya', source: 'Walk In', industri: 'Perbankan' },
  { id: 'c', nama: 'Cici', hp: '083333333333', izinWa: 'ya', source: 'Instagram' },
  { id: 'd', nama: 'Dodi', hp: '081111111111', izinWa: 'tidak', source: 'Walk In' },
]
const tanda = { a: ['vip', 'jarang'], b: ['vip', 'aktif'], c: ['baru', 'jarang'], d: ['baru', 'belum'] }
const ringkas = id => ({ tingkat: tanda[id][0], keaktifan: tanda[id][1] })
const isi = saring => S.saringKlienMkt(klien, [], f(saring), ringkas, '2026-12-25').map(c => c.id)

cek('tanpa saringan: semua', isi({}), ['a', 'b', 'c', 'd'])
cek('tingkat dan keaktifan sekaligus', isi({ tingkat: 'vip', keaktifan: 'jarang' }), ['a'])
cek('jenis perusahaan', isi({ jenis: 'perusahaan' }), ['b'])
cek('source dan jenis perorangan', isi({ source: 'Instagram', jenis: 'perorangan' }), ['a', 'c'])
cek('cari nama', isi({ q: '  budi ' }), ['b'])
cek('tanggal lahir belum diisi', isi({ ultah: 'kosong' }), ['b', 'c', 'd'])
cek('industri', isi({ industri: 'Perbankan' }), ['b'])

cek('baca: kunci asing dibuang', Object.keys(S.bacaSaringKlienMkt({ tingkat: 'vip', x: 1 })).sort(), Object.keys(K).sort())
cek('baca: nilai yang tidak dikenal tidak menyaring', S.bacaSaringKlienMkt({ tingkat: 'emas', rel: 'zzz', jenis: 'pt', ultah: 'x', keaktifan: 'toString', q: 5 }), { ...K })
const s1 = { id: 's1', nama: 'VIP jarang', saring: f({ tingkat: 'vip', keaktifan: 'jarang' }) }
cek('segmen rusak dan tanpa saringan dilewati', S.bacaSegmenKlienMkt([null, 'x', { id: 'y' }, { id: 'z', nama: 'Kosong', saring: {} }, s1]).map(s => s.id), ['s1'])
cek('bukan daftar: kosong', S.bacaSegmenKlienMkt(undefined), [])
cek('tambah menjaga yang lama', S.tambahSegmenMkt([s1], { id: 's2', nama: 'B', saring: f({ q: 'a' }) }).map(s => s.id), ['s1', 's2'])
cek('hapus satu saja', S.hapusSegmenMkt([s1, { ...s1, id: 's2', nama: 'B' }], 's1').map(s => s.id), ['s2'])
cek('sama: huruf besar dan spasi pencarian', S.samaSaringKlienMkt(f({ q: ' Andi ' }), f({ q: 'andi' })), true)
cek('tidak sama kalau satu saringan beda', S.samaSaringKlienMkt(s1.saring, f({ tingkat: 'vip' })), false)
cek('nama kosong ditolak', !!S.salahSegmenMkt('  ', []), true)
cek('nama kembar ditolak', !!S.salahSegmenMkt('vip JARANG', [s1]), true)
cek('penuh ditolak', !!S.salahSegmenMkt('baru', Array.from({ length: S.MAKS_SEGMEN_MKT }, (_, i) => ({ ...s1, id: `${i}`, nama: `n${i}` }))), true)
cek('nama baru diterima', S.salahSegmenMkt('Lain', [s1]), '')
cek('saringan dalam kata', S.ketSaringKlienMkt(f({ jenis: 'perusahaan', tingkat: 'vip', q: 'pt' })), ['Perusahaan', 'Cari "pt"', 'Tingkat: VIP'])

// ---- Broadcast ----
const kirim = segmen => W.rencanaSiaranMkt(klien, { segmen }, '2026-12-25')
cek('broadcast hanya ke isi segmen', kirim({ nama: 'x', ids: new Set(['b', 'c']) }).ok.map(c => c.id).sort(), ['b', 'c'])
cek('segmen kosong: tidak ke siapa pun', kirim({ nama: 'x', ids: new Set() }).ok, [])
cek('"tidak" dari nomor sama di luar segmen tetap menang', kirim({ nama: 'x', ids: new Set(['a']) }).ok, [])
cek('nama segmen tercatat di daftar broadcast', W.asalSiaranMkt({ segmen: { nama: 'VIP jarang', ids: new Set() } }, () => ''), 'Segmen: VIP jarang')

{
  const x = (id, nama) => ({ id, nama, saring: { jenis: 'perorangan' } })
  const hasil = S.gantiNamaSegmenMkt([x('a', 'Satu'), x('b', 'Dua')], 'a', '  Baru ')
  const bagus = JSON.stringify(hasil.map(y => [y.id, y.nama, y.saring.jenis])) === JSON.stringify([['a', 'Baru', 'perorangan'], ['b', 'Dua', 'perorangan']])
  if (!bagus) {
    console.log('  GAGAL ganti nama segmen ' + JSON.stringify(hasil))
    process.exit(1)
  }
  console.log('  OK    ganti nama segmen: tempat dan saringannya tetap')
}

console.log(`\nuji-marketing-segmen: OK ${ok}, GAGAL ${gagal}`)
process.exit(gagal ? 1 : 0)
