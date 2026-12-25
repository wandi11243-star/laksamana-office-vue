/*
 * tools/uji-marketing-siaran.mjs — guard for app/utils/marketing-siaran.ts (Broadcast WhatsApp).
 *
 *   node tools/uji-marketing-siaran.mjs      (Node 24: imports the .ts directly)
 *
 * What fails SILENTLY here: a promo to a client who never said yes or said no (on any of their rows),
 * one number sent to twice, a client sent to again two days after the last broadcast, a skipped client
 * counted as sent, the daily limit counting the whole crew instead of one phone, a text that still says
 * "(tulis promonya di sini…)" or "{nama_perusahaan}", and one broadcast's mark wiping another's.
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

const S = await import('../app/utils/marketing-siaran.ts')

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

const HARI = '2026-12-22'
// Each client its own number unless the test gives one.
const kl = (id, x = {}) => ({ id, nama: x.nama ?? `Klien ${id}`, hp: `0812${String(id.charCodeAt(0)).padStart(6, '0')}`, izinWa: 'ya', ...x })

console.log('\nsiaran: nomor dan pesan')
cek('nomor jadi bentuk WhatsApp; terlalu pendek ditolak', ['0812-3456-789', '+62 812 3456 789', '8123456789', '0812', ''].map(S.nomorWaMkt),
  ['628123456789', '628123456789', '628123456789', '', ''])
cek('sapaan: Kak + nama depan, sapaan sendiri dipakai, nama perusahaan cukup Halo',
  [{ nama: 'Rina Wijaya' }, { nama: 'Bu Rina Wijaya' }, { nama: 'PT Maju Jaya' }].map(c => S.isiPesanSiaranMkt('{sapaan}!', c)),
  ['Halo Kak Rina!', 'Halo Bu Rina!', 'Halo!'])
cek('{perusahaan}: perusahaannya, nama lembaga, atau Kakak',
  [{ nama: 'Rina', perusahaan: 'PT A' }, { nama: 'Bank B' }, { nama: 'Rina' }].map(c => S.isiPesanSiaranMkt('untuk {perusahaan}', c)),
  ['untuk PT A', 'untuk Bank B', 'untuk Kakak'])
cek('"Perorangan" di kolom perusahaan tidak dianggap nama perusahaan',
  [S.isiPesanSiaranMkt('untuk {perusahaan}', { nama: 'Junico Sadri Yusra', perusahaan: 'Perorangan' }), S.judulKlienMkt({ nama: 'Junico Sadri Yusra', perusahaan: 'Perorangan' }), S.judulKlienMkt({ nama: 'Rina', perusahaan: 'PT A' })],
  ['untuk Kakak', 'Junico Sadri Yusra', 'PT A'])
cek('pesan bawaan belum bisa dikirim sebelum promonya ditulis', S.cekPesanSiaranMkt(S.PESAN_SIARAN_BAWAAN), 'Ganti tulisan dalam kurung dengan isi promonya.')
cek('isian kurung kurawal yang salah ketik disebut', S.cekPesanSiaranMkt('{sapaan}, promo untuk {nama_perusahaan} bulan ini ya'), '{nama_perusahaan} tidak dikenal. Yang bisa dipakai: {sapaan} dan {perusahaan}.')
cek('pesan kosong / terlalu pendek / siap', [S.cekPesanSiaranMkt('  '), S.cekPesanSiaranMkt('Promo!'), S.cekPesanSiaranMkt('{sapaan}, paket bukber 2027 mulai 150 ribu per orang.')],
  ['Tulis isi pesannya.', 'Pesannya masih terlalu pendek.', ''])

console.log('\nsiaran: siapa yang menerima')
{
  const cs = [
    kl('a', { nama: 'Andi', perusahaan: 'PT Alfa', industri: 'BUMN', paxBiasa: 40, acaraRutin: 'Bukber', mktPIC: 'u1' }),
    kl('b', { nama: 'Budi', izinWa: '' }),
    kl('c', { nama: 'Caca', izinWa: 'tidak' }),
    kl('d', { nama: 'Dodi', hp: '' }),
    kl('e', { nama: 'Eka', hp: '0811111111' }),
    kl('f', { nama: 'Fajar', hp: '0811111111' }),
    kl('g', { nama: 'Gita', hp: '0822222222' }),
    kl('h', { nama: 'Hana', hp: '0822222222', izinWa: 'tidak' }),
    kl('i', { nama: 'Indra', siaran: { lama: { tgl: '2026-12-18', oleh: 'Rina' } } }),
    kl('j', { nama: 'Joko', siaran: { lama: { tgl: '2026-12-10', oleh: 'Rina' } } }),
    kl('k', { nama: 'Kiki', siaran: { lama: { tgl: '2026-12-20', oleh: 'Rina', hasil: 'lewati' } } }),
  ]
  const r = S.rencanaSiaranMkt(cs, {}, HARI)
  cek('yang menerima: setuju, bernomor, satu per nomor, A–Z menurut nama yang tampil (PT Alfa di belakang)', r.ok.map(c => c.id), ['e', 'j', 'k', 'a'])
  cek('alasan yang dilewati', [r.belumIzin, r.tidakMau, r.tanpaNomor, r.baru, r.dobel], [1, 3, 1, 1, 1])
  cek('"tidak" di satu data menang atas "ya" di data lain bernomor sama', r.ok.some(c => c.id === 'g'), false)
  cek('dilewati (salah nomor) bukan kiriman: jeda 7 hari tidak berlaku', r.ok.some(c => c.id === 'k'), true)
  cek('kelompok: industri, rombongan, acara rutin, marketing',
    [S.rencanaSiaranMkt(cs, { industri: 'BUMN' }, HARI).ok.map(c => c.id), S.rencanaSiaranMkt(cs, { rombongan: 'sedang' }, HARI).ok.map(c => c.id),
      S.rencanaSiaranMkt(cs, { acara: 'bukber' }, HARI).ok.map(c => c.id), S.rencanaSiaranMkt(cs, { pic: 'u1' }, HARI).ok.map(c => c.id)],
    [['a'], ['a'], ['a'], ['a']])
  cek('"Bisa dikirimi" tidak memperhitungkan jeda', S.bisaDikirimiMkt(cs), 5)
  cek('kelompok dalam kata-kata', [S.asalSiaranMkt({}, () => ''), S.asalSiaranMkt({ industri: 'BUMN', rombongan: 'sedang', acara: 'Bukber', pic: 'u1' }, () => 'Rina')],
    ['Semua klien yang setuju', 'BUMN · 20–49 orang · Acara rutin: Bukber · Marketing: Rina'])
}

console.log('\nsiaran: daftar kirim satu broadcast')
{
  const k = { id: 'kw1', nama: 'Promo Bukber 2027', teks: 'x', dibuat: HARI, oleh: 'Rina', asal: '', penerima: ['a', 'b', 'c', 'd', 'e', 'f', 'hilang', 'a'] }
  const cs = [
    kl('a', { nama: 'Andi' }),
    kl('b', { nama: 'Budi', siaran: { kw1: { tgl: HARI, oleh: 'Rina' } } }),
    kl('c', { nama: 'Caca', siaran: { kw1: { tgl: HARI, oleh: 'Rina', hasil: 'stop' } }, izinWa: 'tidak' }),
    kl('d', { nama: 'Dodi', siaran: { kw1: { tgl: HARI, oleh: 'Sari', hasil: 'lewati' } } }),
    kl('e', { nama: 'Eka', izinWa: 'tidak' }),
    kl('f', { nama: 'Fajar', hp: '' }),
  ]
  const baris = S.barisKampanyeMkt(k, cs)
  cek('status tiap klien; yang terhapus dan dobel di daftar hilang', baris.map(b => `${b.c.id}:${b.status}`), ['a:antri', 'b:terkirim', 'c:stop', 'd:lewati', 'e:batal', 'f:batal'])
  cek('alasan tidak bisa dikirimi lagi', baris.filter(b => b.status === 'batal').map(b => b.ket), ['Tidak mau dikirimi promo', 'Nomor HP kosong'])
  cek('hitungan: minta berhenti tetap terhitung terkirim', S.hitungSiaranMkt(baris), { total: 6, antri: 1, terkirim: 2, stop: 1, lewati: 3 })
  cek('kiriman hari ini dihitung per orang, yang dilewati tidak', [S.terkirimHariIniMkt(cs, HARI, 'Rina'), S.terkirimHariIniMkt(cs, HARI, 'Sari'), S.terkirimHariIniMkt(cs, '2026-12-23', 'Rina')], [2, 0, 0])
}

console.log('\nsiaran: menyimpan')
{
  const c = { siaran: { lama: { tgl: '2026-12-01', oleh: 'Rina' } } }
  cek('menandai satu broadcast tidak menghapus tanda broadcast lain', S.siaranBaruMkt(c, 'kw1', { tgl: HARI, oleh: 'Sari' }), { lama: { tgl: '2026-12-01', oleh: 'Rina' }, kw1: { tgl: HARI, oleh: 'Sari' } })
  cek('membatalkan tanda hanya membuang tanda broadcast itu', S.siaranBaruMkt({ siaran: { lama: c.siaran.lama, kw1: { tgl: HARI } } }, 'kw1', null), { lama: { tgl: '2026-12-01', oleh: 'Rina' } })
  cek('tanda rusak dibaca sebagai belum ada', [S.kirimanMkt({ siaran: { kw1: '2026-12-01' } }, 'kw1'), S.kirimanMkt({ siaran: { kw1: { tgl: 'kemarin' } } }, 'kw1'), S.kirimanMkt({}, 'kw1')], [null, null, null])
  const k = (id, dibuat) => ({ id, nama: id, teks: 't', dibuat, oleh: '', asal: '', penerima: [] })
  const lama = [k('k1', '2026-12-01'), k('k2', '2026-12-10'), { id: '', nama: 'rusak' }, null]
  cek('daftar broadcast: yang rusak dibuang, terbaru dulu', S.daftarKampanyeMkt({ kampanyeWa: lama }).map(x => x.id), ['k2', 'k1'])
  cek('broadcast baru di depan, yang diubah tetap di tempatnya', [S.simpanKampanyeMkt(lama, k('k3', HARI)).map(x => x.id), S.simpanKampanyeMkt(lama, { ...k('k1', '2026-12-01'), nama: 'baru' }).map(x => x.nama)],
    [['k3', 'k2', 'k1'], ['k2', 'baru']])
  const banyak = Array.from({ length: S.MAKS_KAMPANYE_MKT }, (_, i) => k(`x${i}`, `2026-01-${String(i + 1).padStart(2, '0')}`))
  cek(`paling banyak ${S.MAKS_KAMPANYE_MKT} broadcast disimpan, yang tertua lepas`, [S.simpanKampanyeMkt(banyak, k('baru', HARI)).length, S.simpanKampanyeMkt(banyak, k('baru', HARI)).some(x => x.id === 'x0')], [S.MAKS_KAMPANYE_MKT, false])
  cek('menghapus satu broadcast', S.hapusKampanyeMkt(lama, 'k1').map(x => x.id), ['k2'])
}

console.log('broadcast: siapa yang dilewati')
{
  const cs = [
    kl('a', { hp: '081200000001', siaran: { k1: { tgl: '2026-12-20' } } }),
    kl('b', { hp: '081200000001' }),
    kl('c', { hp: '081200000002' }),
    kl('d', { hp: '081200000002' }),
    kl('e', { hp: '123' }),
    kl('f', { izinWa: undefined }),
  ]
  const r = S.rencanaSiaranMkt(cs, {}, '2026-12-25')
  cek('tiap yang dilewati tercatat alasannya', r.dilewati.map(x => [x.c.id, x.alasan]), [['a', 'baru'], ['b', 'baru'], ['d', 'dobel'], ['e', 'tanpaNomor'], ['f', 'belumIzin']])
  cek('yang baru menerima: kapan, lewat mana, ke siapa', [r.dilewati[1].kirim.tgl, r.dilewati[1].kirim.kampanyeId, r.dilewati[1].kirim.ke.id], ['2026-12-20', 'k1', 'a'])
  cek('nomor dobel menunjuk yang dikirimi', r.dilewati[2].sama.id, 'c')
  cek('jumlahnya cocok dengan daftarnya', r.belumIzin + r.tidakMau + r.tanpaNomor + r.baru + r.dobel, r.dilewati.length)
}

console.log('broadcast: batas dari Pengaturan')
{
  const cs = [kl('a', { hp: '081200000001', siaran: { k1: { tgl: '2026-12-20' } } })]
  cek('jeda yang diubah dipakai', [S.rencanaSiaranMkt(cs, {}, '2026-12-25', 3).ok.length, S.rencanaSiaranMkt(cs, {}, '2026-12-25', 6).baru], [1, 1])
  cek('tanpa setelan: angka bawaan', S.bacaBatasSiaranMkt(undefined), { jeda: 7, maks: 80 })
  cek('setelan rusak atau di luar batas: angka bawaan', S.bacaBatasSiaranMkt({ jeda: 0, maks: 5000 }), { jeda: 7, maks: 80 })
  cek('setelan sah dibaca', S.bacaBatasSiaranMkt({ jeda: '14', maks: 50 }), { jeda: 14, maks: 50 })
  cek('ditolak sebelum disimpan', [!!S.salahBatasSiaranMkt({ jeda: 0, maks: 80 }), !!S.salahBatasSiaranMkt({ jeda: 7, maks: 201 }), S.salahBatasSiaranMkt({ jeda: 7, maks: 80 })], [true, true, ''])
}

console.log(`\n${ok} OK, ${gagal} GAGAL`)
if (gagal) process.exit(1)
