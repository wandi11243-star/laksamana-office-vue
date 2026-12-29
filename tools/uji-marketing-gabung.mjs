/*
 * tools/uji-marketing-gabung.mjs — guard for app/utils/marketing-gabung.ts (Database Klien › Data dobel: who
 * looks like the same person, what the merged record holds, and what moves with it).
 *
 *   node tools/uji-marketing-gabung.mjs      (Node 24: imports the .ts directly)
 *
 * What fails SILENTLY here: a number or e-mail that disappears with the deleted record, a client who said no to
 * promos put back on the list, an event left pointing at a deleted client, and a broadcast sent twice.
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

const G = await import('../app/utils/marketing-gabung.ts')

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

const k = (id, lain = {}) => ({ id, nama: `Klien ${id}`, ...lain })
const pasang = (clients, beda) => G.cariDobelMkt(clients, beda).pasangan.map(p => `${p.kunci}:${p.sebab.join('+')}`)
const info = { tgl: '2026-12-25', oleh: 'Junico' }
const gabung = (a, b) => G.gabungKlienMkt(a, b, info)

console.log('— siapa yang dianggap dobel')
cek('nomor sama walau ditulis beda', pasang([k('a', { nama: 'Andi', hp: '0812 3456 789' }), k('b', { nama: 'Budi', hp: '+628123456789' })]), ['a|b:hp'])
cek('nomor terlalu pendek tidak dihitung', pasang([k('a', { nama: 'Andi', hp: '-' }), k('b', { nama: 'Budi', hp: '-' })]), [])
cek('email sama, huruf besar diabaikan', pasang([k('a', { nama: 'Andi', email: 'Andi@Contoh.id ' }), k('b', { nama: 'Budi', email: 'andi@contoh.id' })]), ['a|b:email'])
cek('isian email tanpa @ tidak dihitung', pasang([k('a', { nama: 'Andi', email: '-' }), k('b', { nama: 'Budi', email: '-' })]), [])
cek('nama sama, sapaan diabaikan', pasang([k('a', { nama: 'Pak Andika' }), k('b', { nama: 'andika' })]), ['a|b:nama'])
cek('nama tiga huruf tidak dihitung', pasang([k('a', { nama: 'Ani' }), k('b', { nama: 'Bu Ani' })]), [])
cek('satu perusahaan, dua PIC: bukan dobel', pasang([
  k('a', { nama: 'PT Maju', perusahaan: 'PT Maju', pic: 'Sari' }), k('b', { nama: 'Budiman', perusahaan: 'PT Maju' }),
]), [])
cek('orang yang sama ditulis lewat nama dan lewat PIC', pasang([
  k('a', { nama: 'PT Maju', perusahaan: 'PT Maju', pic: 'Budiman' }), k('b', { nama: 'Pak Budiman', perusahaan: 'Maju' }),
]), ['a|b:nama'])
cek('perusahaan sama tanpa nama orang di keduanya', pasang([
  k('a', { nama: 'PT Maju', perusahaan: 'PT Maju' }), k('b', { nama: 'Maju', perusahaan: 'Maju, PT' }),
]), ['a|b:nama'])
const tiga = [k('a', { nama: 'Andika', hp: '08111111111' }), k('b', { nama: 'Andika', hp: '08111111111' }), k('c', { nama: 'Rudi', email: 'r@x.id' }), k('d', { nama: 'Tono', email: 'r@x.id' })]
cek('satu pasangan, semua sebabnya; nomor didahulukan', pasang(tiga), ['a|b:hp+nama', 'c|d:email'])
cek('yang ditandai beda tidak ditawarkan lagi', pasang(tiga, ['a|b']), ['c|d:email'])
cek('tapi masih bisa ditampilkan', G.cariDobelMkt(tiga, ['a|b']).diabaikan.map(p => p.kunci), ['a|b'])
cek('tanda beda yang rusak dibuang', G.bacaBedaKlienMkt(['a|b', 'a|b', 'x', 3, null]), ['a|b'])

console.log('— isi data hasil gabungan')
const utama = k('a', { nama: 'Andika', hp: '0812000111', email: 'andika@a.id', catatan: 'Suka ruang VIP.', createdAt: '2026-03-01', lastContact: '2026-05-01' })
const lain = k('b', {
  nama: 'Pak Andika', hp: '0813999888', email: 'andika@b.id', alamat: 'Jl. Sudirman', perusahaan: 'PT Maju', catatan: 'Alergi udang.',
  createdAt: '2026-01-10', lastContact: '2026-12-01', updatedAt: 5,
})
const h = gabung(utama, lain)
cek('yang sudah terisi di data utama menang', [h.id, h.nama, h.hp, h.email], ['a', 'Andika', '0812000111', 'andika@a.id'])
cek('yang kosong diisi dari data kedua', [h.alamat, h.perusahaan], ['Jl. Sudirman', 'PT Maju'])
cek('nomor dan email yang tidak terpakai masuk catatan, sapaan bukan nama lain', h.catatan,
  'Suka ruang VIP.\nAlergi udang.\nDigabung dari data Pak Andika (25 Des 2026). Data lain: No. HP 0813999888; email andika@b.id.')
cek('tanggal daftar terlama, kontak terakhir terbaru', [h.createdAt, h.lastContact], ['2026-01-10', '2026-12-01'])
cek('baris yang dihapus disimpan utuh', [h.gabungan.length, h.gabungan[0].id, h.gabungan[0].oleh, h.gabungan[0].data.hp], [1, 'b', 'Junico', '0813999888'])
const ulang = gabung(h, lain)
cek('diulang setelah terputus: catatan dan riwayat tidak bertambah', [ulang.catatan, ulang.gabungan.length], [h.catatan, 1])
cek('yang ditambal hanya yang berubah', Object.keys(G.tambalanGabungMkt(h, ulang)), [])
cek('id dan versi tidak ikut ditambal', ['id' in G.tambalanGabungMkt(utama, h), 'updatedAt' in G.tambalanGabungMkt(utama, h)], [false, false])
cek('"Perorangan" dianggap perusahaan kosong', gabung(k('a', { perusahaan: 'Perorangan' }), k('b', { perusahaan: 'PT Maju' })).perusahaan, 'PT Maju')
cek('nomor "-" dianggap kosong', gabung(k('a', { hp: '-' }), k('b', { hp: '081234567890' })).hp, '081234567890')
cek('klien perusahaan tanpa PIC mendapat PIC dari data orangnya',
  gabung(k('a', { nama: 'PT Maju', perusahaan: 'PT Maju' }), k('b', { nama: 'Budiman', perusahaan: 'PT Maju' })).pic, 'Budiman')
cek('penggabungan kedua membawa riwayat penggabungan pertama',
  gabung(k('c'), h).gabungan.map(g => g.id), ['b', 'a'])
cek('kolom yang tidak dikenal ikut terbawa', gabung(k('a'), k('b', { kolomLama: 'x' })).kolomLama, 'x')

console.log('— izin, acara, jadwal, broadcast')
cek('"tidak mau" di data kedua menang', gabung(k('a', { izinWa: 'ya' }), k('b', { izinWa: 'tidak' })).izinWa, 'tidak')
cek('"tidak mau" di data utama bertahan', gabung(k('a', { izinWa: 'tidak' }), k('b', { izinWa: 'ya' })).izinWa, 'tidak')
cek('"boleh" mengisi yang belum ditanya', gabung(k('a'), k('b', { izinWa: 'ya' })).izinWa, 'ya')
cek('acara rutin disatukan tanpa ganda', gabung(k('a', { acaraRutin: 'Bukber' }), k('b', { acaraRutin: 'bukber, Natal' })).acaraRutin, 'Bukber, Natal')
cek('pengingat: pilihan data utama menang, yang lain ditambah', gabung(
  k('a', { pengingatAcara: { Natal: { ingat: false } } }),
  k('b', { pengingatAcara: { Natal: { ingat: true }, Arisan: { ingat: true, bulan: 3 } } }),
).pengingatAcara, { Natal: { ingat: false }, Arisan: { ingat: true, bulan: 3 } })
cek('jadwal follow up yang lebih dulu', gabung(k('a', { nextFU: '2027-02-01' }), k('b', { nextFU: '2027-01-05' })).nextFU, '2027-01-05')
cek('jadwal follow up hanya di data kedua', gabung(k('a', { nextFU: '' }), k('b', { nextFU: '2027-01-05' })).nextFU, '2027-01-05')
cek('broadcast: stop > terkirim > dilewati', gabung(
  k('a', { siaran: { x: { tgl: '2026-12-01', hasil: 'lewati' }, y: { tgl: '2026-12-02' }, z: { tgl: '2026-12-03' } } }),
  k('b', { siaran: { x: { tgl: '2026-12-04' }, y: { tgl: '2026-12-05', hasil: 'stop' }, z: { tgl: '2026-12-06', hasil: 'lewati' }, w: { tgl: '2026-12-07' } } }),
).siaran, { x: { tgl: '2026-12-04' }, y: { tgl: '2026-12-05', hasil: 'stop' }, z: { tgl: '2026-12-03' }, w: { tgl: '2026-12-07' } })
cek('ucapan ulang tahun tahun yang sama disatukan', gabung(
  k('a', { ultah: { tahun: 2026, hadiah: 'siap' } }),
  k('b', { ultah: { tahun: 2026, ucap: '2026-12-01', ucapOleh: 'Sari', hadiah: 'beri' } }),
).ultah, { tahun: 2026, ucap: '2026-12-01', ucapOleh: 'Sari', hadiah: 'beri' })
cek('ucapan tahun yang lebih baru menang', gabung(k('a', { ultah: { tahun: 2025, hadiah: 'beri' } }), k('b', { ultah: { tahun: 2026 } })).ultah, { tahun: 2026 })

console.log('— yang ikut pindah')
const st = {
  events: [{ id: 'e1', clientId: 'b' }, { id: 'e2', clientId: 'a' }],
  followups: [{ id: 'f1', clientId: 'b' }, { id: 'f2', clientId: 'b' }],
  vip: [{ id: 'v1', clientId: 'b' }, { id: 'v2' }],
  settings: { kampanyeWa: [{ id: 'x', nama: 'Promo', teks: 't', dibuat: '2026-12-01', penerima: ['b', 'c'] }, { id: 'y', nama: 'Lain', teks: 't', dibuat: '2026-11-01', penerima: ['c'] }] },
}
const p = G.pindahanMkt('b', st)
cek('event, follow up, VIP, daftar broadcast milik data kedua', [p.events.map(x => x.id), p.followups.map(x => x.id), p.vip.map(x => x.id), p.kampanye.map(x => x.id)], [['e1'], ['f1', 'f2'], ['v1'], ['x']])
cek('dalam kata-kata', G.ketPindahanMkt(p), '1 event · 2 follow up · 1 reservasi VIP · 1 daftar penerima broadcast')
cek('tidak ada apa-apa', G.ketPindahanMkt(G.pindahanMkt('zz', st)), '')
cek('penerima diganti, tidak pernah ganda', [
  G.gantiPenerimaMkt(st.settings.kampanyeWa, 'b', 'a')[0].penerima,
  G.gantiPenerimaMkt(st.settings.kampanyeWa, 'b', 'c')[0].penerima,
], [['a', 'c'], ['c']])

console.log('— sebelum digabung: usulan data utama dan ringkasan hasil')
cek('yang punya lebih banyak event diusulkan', G.usulUtamaMkt(k('a'), k('b'), { ...st, events: [{ id: 'e1', clientId: 'b' }] }), 'b')
const sepi = { events: [], followups: [], vip: [], settings: {} }
cek('lalu yang isiannya lebih lengkap', G.usulUtamaMkt(k('a'), k('b', { hp: '0812000111' }), sepi), 'b')
cek('lalu yang lebih lama terdaftar', G.usulUtamaMkt(k('a', { createdAt: '2026-05-01' }), k('b', { createdAt: '2026-01-01' }), sepi), 'b')
const baris = G.ringkasanHasilMkt(utama, h, () => 'Sari')
cek('yang datang dari data kedua ditandai', baris.filter(r => r.dariKedua).map(r => r.label), ['Perusahaan', 'Alamat', 'Catatan'])
cek('kolom kosong tidak ditampilkan', baris.some(r => r.label === 'Instagram'), false)

console.log(`\n${ok} lulus, ${gagal} gagal`)
process.exit(gagal ? 1 : 0)
