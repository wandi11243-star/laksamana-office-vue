/*
 * tools/uji-marketing-profil.mjs — guard for app/utils/marketing-profil.ts (the client's profile: job
 * title, WhatsApp consent, industry, company anniversary, recurring events, usual group size) and the
 * Export / Import Excel columns that carry it (app/utils/marketing.ts KOLOM_CSV_CLIENT).
 *
 *   node tools/uji-marketing-profil.mjs      (Node 24: imports the .ts directly)
 *
 * What fails SILENTLY here: a "Tidak" read as consent (a promo to someone who said no), an anniversary
 * typed day-first read month-first (greeted on the wrong day), a re-import that wipes or changes
 * what marketing collected, and a filter that hides clients or counts them twice.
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

const P = await import('../app/utils/marketing-profil.ts')
const M = await import('../app/utils/marketing.ts')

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

console.log('\nprofil: izin WhatsApp')
cek('jawaban "ya" dalam berbagai bentuk', ['Ya', 'y', 'YES', 'boleh', 'Boleh dikirimi promo', 'bersedia', '1'].map(P.bacaIzinWaMkt), ['ya', 'ya', 'ya', 'ya', 'ya', 'ya', 'ya'])
cek('jawaban "tidak" tidak pernah terbaca ya', ['Tidak', 'tdk', 'no', 'Tidak mau', 'jangan', 'stop', '0'].map(P.bacaIzinWaMkt), ['tidak', 'tidak', 'tidak', 'tidak', 'tidak', 'tidak', 'tidak'])
cek('kosong = belum ditanya, isian lain = tidak terbaca', ['', '  ', 'mungkin', 'nanti'].map(P.bacaIzinWaMkt), ['', '', null, null])
cek('ditulis ke Excel sebagai Ya / Tidak / kosong', ['ya', 'tidak', '', undefined].map(P.tulisIzinWaMkt), ['Ya', 'Tidak', '', ''])

console.log('\nprofil: HUT perusahaan')
cek('cara menulis yang umum, hari dulu baru bulan', ['14 Maret', '14 Mar 2010', '14/03', '14-03-2010', '2010-03-14', '1 agustus', '5 Agt', '9 Des'].map(P.bacaHutMkt),
  ['03-14', '03-14', '03-14', '03-14', '03-14', '08-01', '08-05', '12-09'])
cek('tanggal yang tidak ada dan isian lain ditolak', ['31 April', '30/02', '45000', 'Maret', 'HUT', ''].map(P.bacaHutMkt), [null, null, null, null, null, ''])
cek('29 Februari diterima', P.bacaHutMkt('29/02'), '02-29')
cek('ditulis dengan nama bulan (Excel tidak mengubahnya jadi tanggal)', ['03-14', '12-01', 'x', ''].map(P.tulisHutMkt), ['14 Maret', '1 Desember', '', ''])
cek('HUT berikutnya: tahun ini kalau belum lewat, tahun depan kalau sudah', [P.hutBerikutMkt('12-25', '2026-12-22'), P.hutBerikutMkt('03-14', '2026-12-22'), P.hutBerikutMkt('12-22', '2026-12-22')], ['2026-12-25', '2027-03-14', '2026-12-22'])
cek('HUT 29 Februari jatuh di 28 Februari pada tahun biasa', [P.hutBerikutMkt('02-29', '2027-01-01'), P.hutBerikutMkt('02-29', '2028-01-01')], ['2027-02-28', '2028-02-29'])
cek('HUT kosong atau rusak tidak menghasilkan tanggal', [P.hutBerikutMkt('', '2026-12-22'), P.hutBerikutMkt('13-01', '2026-12-22')], [null, null])

console.log('\nprofil: acara rutin, jumlah orang, industri')
cek('acara rutin: dipisah koma / titik koma / baris, tanpa dobel, ejaan baku', P.bacaAcaraRutinMkt('bukber; Natal,  family   day\nBUKBER, halal bihalal'), ['Bukber', 'Natal', 'family day', 'Halal bihalal'])
cek('jumlah orang: angka pertama, titik ribuan, kosong bila tak ada angka', ['40', '± 40 orang', '40-50', '1.200', 'banyak', '0', ''].map(P.bacaPaxMkt), [40, 40, 40, 1200, '', '', ''])
cek('rombongan per ukuran', [5, 19, 20, 49, 50, 99, 100, 0, ''].map(P.rombonganMkt), ['kecil', 'kecil', 'sedang', 'sedang', 'besar', 'besar', 'akbar', '', ''])
cek('industri: ejaan daftar dipakai, ketikan lain dibiarkan', ['f&b', ' perbankan  &  keuangan ', 'Konsultan pajak', ''].map(P.bacaIndustriMkt), ['F&B', 'Perbankan & keuangan', 'Konsultan pajak', ''])
cek('profil kosong: urutan seperti di form', P.profilKosongMkt({ perusahaan: 'PT Maju', jabatan: 'HRD', izinWa: 'ya', hut: '03-14' }), ['Industri', 'Acara rutin', 'Jumlah orang'])
cek('profil lengkap tidak menyisakan apa pun', P.profilKosongMkt({ perusahaan: 'PT Maju', jabatan: 'HRD', izinWa: 'tidak', industri: 'BUMN', hut: '03-14', acaraRutin: 'Bukber', paxBiasa: 40 }), [])
cek('perusahaan: enam pertanyaan', P.profilDitanyaMkt({ perusahaan: 'PT Maju' }).length, 6)
cek('perorangan: tanpa jabatan, industri, dan HUT perusahaan', P.profilDitanyaMkt({ perusahaan: '' }), ['Izin WhatsApp', 'Acara rutin', 'Jumlah orang'])
cek('perorangan ("Perorangan" di kolom perusahaan = kosong) yang lengkap tidak diminta melengkapi',
  P.profilKosongMkt({ perusahaan: 'Perorangan', izinWa: 'ya', acaraRutin: 'Arisan', paxBiasa: 15 }), [])
cek('perorangan: yang kosong hanya dari tiga pertanyaannya', P.profilKosongMkt({ izinWa: 'ya' }), ['Acara rutin', 'Jumlah orang'])

cek('acara rutin: "Ulang tahun karyawan" terbaca "Ulang tahun", tanpa dobel', P.bacaAcaraRutinMkt('Ulang tahun karyawan, ulang tahun, Natal'), ['Ulang tahun', 'Natal'])
cek('pilihan acara: perorangan tanpa HUT perusahaan, perusahaan tanpa Ulang tahun',
  [P.opsiAcaraRutinMkt(true).includes('HUT perusahaan'), P.opsiAcaraRutinMkt(true).includes('Ulang tahun'), P.opsiAcaraRutinMkt(false).includes('Ulang tahun'), P.opsiAcaraRutinMkt(false).includes('HUT perusahaan')],
  [false, true, false, true])
cek('pilihan acara: yang sudah dicentang tetap tampil supaya bisa dilepas', P.opsiAcaraRutinMkt(true, ['HUT perusahaan']).includes('HUT perusahaan'), true)

console.log('\nprofil: acara rutin yang ditambah marketing sendiri (+ Acara lain)')
{
  const klien = [
    { acaraRutin: 'Bukber, family day' }, { acaraRutin: 'Family Day' }, { acaraRutin: 'Outbound' },
    { acaraRutin: 'Ulang tahun karyawan, Natal' }, { acaraRutin: '' }, {},
  ]
  cek('daftar tambahan: dari semua klien, tanpa acara bawaan dan nama lamanya, yang paling banyak dipakai dulu',
    P.acaraTambahanMkt(klien), ['family day', 'Outbound'])
  cek('pilihan form: bawaan dulu, lalu tambahan, tanpa dobel',
    P.opsiAcaraRutinMkt(false, [], ['Outbound', 'bukber']).slice(-2), ['Arisan / komunitas', 'Outbound'])
  cek('pilihan form perorangan tetap tanpa HUT perusahaan walau ada tambahan',
    P.opsiAcaraRutinMkt(true, [], ['Outbound']).includes('HUT perusahaan'), false)
  cek('nama baru: spasi dirapikan, huruf pertama besar', P.acaraBaruMkt('  family   day ', false), { nama: 'Family day' })
  cek('nama baru dengan koma tidak terpecah jadi dua acara', P.acaraBaruMkt('Rapat, evaluasi', false), { nama: 'Rapat evaluasi' })
  cek('nama yang sudah ada di daftar: ejaan daftar dipakai', P.acaraBaruMkt('BUKBER', false), { nama: 'Bukber' })
  cek('nama yang sudah ditambah orang lain: ejaannya dipakai, tidak jadi dua', P.acaraBaruMkt('OUTBOUND', false, ['Outbound']), { nama: 'Outbound' })
  cek('kosong ditolak', 'galat' in P.acaraBaruMkt('   ', true), true)
  cek('terlalu panjang ditolak', 'galat' in P.acaraBaruMkt('x'.repeat(P.PANJANG_ACARA_MKT + 1), true), true)
  cek('ulang tahun hanya untuk perorangan, HUT perusahaan hanya untuk perusahaan',
    ['galat' in P.acaraBaruMkt('ulang tahun karyawan', false), 'galat' in P.acaraBaruMkt('hut perusahaan', true), P.acaraBaruMkt('Ulang Tahun', true)],
    [true, true, { nama: 'Ulang tahun' }])
  cek('acara tambahan tersimpan dan terbaca lagi utuh',
    P.bacaAcaraRutinMkt(P.tulisAcaraRutinMkt(['Bukber', 'Family day', 'Rapat evaluasi'])), ['Bukber', 'Family day', 'Rapat evaluasi'])
}
cek('tanggal lahir → bulan-hari; tanggal yang tidak ada ditolak', ['2002-12-31', '2004-02-29', '2003-02-29', '31/12/2002', ''].map(P.bulanHariLahirMkt), ['12-31', '02-29', '', '', ''])
cek('pengingat: nama lama terbaca nama baru; nama baru menang kalau keduanya ada',
  [P.bacaPengingatAcaraMkt({ 'Ulang tahun karyawan': { ingat: false, bulan: 12 } }), P.bacaPengingatAcaraMkt({ 'Ulang tahun karyawan': { ingat: false }, 'Ulang tahun': { ingat: true } })],
  [{ 'Ulang tahun': { ingat: false, bulan: 12 } }, { 'Ulang tahun': { ingat: true } }])
cek('ulang tahun belum diatur: menyala kalau tanggal lahirnya ada', [P.pengingatAcaraMkt({ birthday: '2002-12-31' }, 'Ulang tahun').ingat, P.pengingatAcaraMkt({}, 'Ulang tahun').ingat], [true, false])

console.log('\nprofil: pengingat acara tahunan')
{
  const kosong = { hut: '', pengingatAcara: undefined }
  cek('belum diatur: acara bermusim menyala, acara tanpa musim mati',
    ['Bukber', 'Halal bihalal', 'Gathering akhir tahun', 'Natal', 'Rapat / meeting rutin', 'Seminar / pelatihan', 'Family day'].map(a => P.pengingatAcaraMkt(kosong, a).ingat),
    [true, true, true, true, false, false, false])
  cek('belum diatur: HUT menyala hanya kalau tanggalnya terisi',
    [P.pengingatAcaraMkt({ hut: '04-04' }, 'HUT perusahaan').ingat, P.pengingatAcaraMkt({ hut: '' }, 'HUT perusahaan').ingat, P.pengingatAcaraMkt({ hut: '02-31' }, 'HUT perusahaan').ingat],
    [true, false, false])
  const diatur = { hut: '04-04', pengingatAcara: { 'Bukber': { ingat: false }, 'HUT perusahaan': { ingat: false }, 'Rapat / meeting rutin': { ingat: true, bulan: 6 } } }
  cek('yang sudah diatur marketing menang atas bawaan',
    [P.pengingatAcaraMkt(diatur, 'Bukber'), P.pengingatAcaraMkt(diatur, 'HUT perusahaan'), P.pengingatAcaraMkt(diatur, 'Rapat / meeting rutin'), P.pengingatAcaraMkt(diatur, 'Natal')],
    [{ ingat: false }, { ingat: false }, { ingat: true, bulan: 6 }, { ingat: true }])
  cek('isian rusak dibersihkan: bulan di luar 1–12 dibuang, ingat harus true persis',
    P.bacaPengingatAcaraMkt({ A: { ingat: true, bulan: 13 }, B: { ingat: 'ya', bulan: '3' }, C: 'nyala', D: null, E: { ingat: true, bulan: 2.5 } }),
    { A: { ingat: true }, B: { ingat: false, bulan: 3 }, E: { ingat: true } })
  cek('tanggal disimpan hanya kalau bulannya punya tanggal itu',
    P.bacaPengingatAcaraMkt({ A: { ingat: true, bulan: 2, tanggal: 3 }, B: { ingat: true, bulan: 2, tanggal: 31 }, C: { ingat: true, tanggal: 5 }, D: { ingat: true, bulan: 2, tanggal: 29 } }),
    { A: { ingat: true, bulan: 2, tanggal: 3 }, B: { ingat: true, bulan: 2 }, C: { ingat: true }, D: { ingat: true, bulan: 2, tanggal: 29 } })
  cek('bentuk lain (kosong dari server, daftar, teks) = belum diatur',
    [P.bacaPengingatAcaraMkt(undefined), P.bacaPengingatAcaraMkt([]), P.bacaPengingatAcaraMkt('Bukber'), P.bacaPengingatAcaraMkt(null)],
    [{}, {}, {}, {}])
}

console.log('\nprofil: saringan Database Klien')
{
  const cs = [
    { id: 'a', nama: 'A', industri: 'F&B', paxBiasa: 25 },
    { id: 'b', nama: 'B', industri: 'f&b', paxBiasa: 120 },
    { id: 'c', nama: 'C', industri: 'Konsultan pajak' },
    { id: 'd', nama: 'D' },
  ]
  const lolos = s => cs.filter(c => P.cocokProfilMkt(c, s)).map(c => c.id)
  cek('industri tanpa beda huruf besar', lolos({ industri: 'F&B' }), ['a', 'b'])
  cek('industri belum diisi', lolos({ industri: P.KOSONG_PROFIL_MKT }), ['d'])
  cek('rombongan dan "jumlah orang belum diisi"', [lolos({ rombongan: 'akbar' }), lolos({ rombongan: P.KOSONG_PROFIL_MKT })], [['b'], ['c', 'd']])
  cek('saringan industri hanya memuat yang terpakai, dengan jumlahnya', P.opsiSaringIndustriMkt(cs).map(o => o.label),
    ['Semua industri', 'F&B (2)', 'Konsultan pajak (1)', 'Industri belum diisi (1)'])
  cek('saringan rombongan memuat semua ukuran, dengan jumlahnya', P.opsiSaringRombonganMkt(cs).map(o => o.label),
    ['Semua jumlah orang', 'Di bawah 20 orang (0)', '20–49 orang (1)', '50–99 orang (0)', '100 orang ke atas (1)', 'Jumlah orang belum diisi (2)'])
  cek('saringan acara rutin: salah satu acaranya cocok, huruf bebas', (() => {
    const k = [{ id: 'a', acaraRutin: 'Bukber, Boxing' }, { id: 'b', acaraRutin: 'bukber' }, { id: 'c' }]
    const lolos = acara => k.filter(c => P.cocokProfilMkt(c, { acara })).map(c => c.id).join()
    return lolos('boxing') === 'a' && lolos('Bukber') === 'a,b' && lolos('') === 'a,b,c'
  })(), true)
  cek('saringan acara rutin: urutan form, jumlahnya', P.opsiSaringAcaraMkt([{ acaraRutin: 'Natal, Bukber' }, { acaraRutin: 'bukber' }]).map(o => o.label),
    ['Semua acara rutin', 'Bukber (2)', 'Natal (1)'])
}

console.log('\nprofil: kolom perusahaan')
cek('"Perorangan", "-" dan sejenisnya berarti tanpa perusahaan; nama perusahaan asli tetap',
  ['Perorangan', ' perorangan ', '(Perorangan)', '-', '—', 'Pribadi', 'N/A', '', null, 'PT Maju', 'Perorangan Jaya'].map(v => P.perusahaanMkt({ perusahaan: v })),
  ['', '', '', '', '', '', '', '', '', 'PT Maju', 'Perorangan Jaya'])
cek('tanpa data klien: kosong', [P.perusahaanMkt(undefined), P.perusahaanMkt(null), P.perusahaanMkt({})], ['', '', ''])

console.log('\nprofil: Export / Import Excel')
{
  const kolom = M.KOLOM_CSV_CLIENT.map(k => k.k)
  cek('kolom profil ada di berkas ekspor, di urutan yang disepakati', ['Jabatan', 'Izin WA', 'Industri', 'HUT Perusahaan', 'Acara Rutin', 'Jumlah Orang'].map(k => kolom.indexOf(k) > 0), [true, true, true, true, true, true])
  const lama = { id: 'c1', nama: 'Rina', hp: '0812', izinWa: 'ya', hut: '03-14', acaraRutin: 'Bukber, Natal', paxBiasa: 40, industri: 'F&B', jabatan: 'HRD' }
  const tulis = c => M.KOLOM_CSV_CLIENT.map(k => (k.tulis ? String(k.tulis(c)) : String(c[k.b] ?? '')))
  const kolPt = M.KOLOM_CSV_CLIENT.find(k => k.k === 'Perusahaan')
  const barisPt = kolom.map(k => ({ 'Nama': 'Sinta', 'No. HP': '081300000001', 'Perusahaan': 'Perorangan' })[k] ?? '')
  cek('"Perorangan" di Excel disimpan kosong, dan diekspor kosong',
    [M.rencanaImporClient([kolom, barisPt], [], [], 'u1').baru[0]?.c.perusahaan, kolPt.tulis({ perusahaan: 'Perorangan' }), kolPt.tulis({ perusahaan: 'PT A' })], ['', '', 'PT A'])
  const r1 = M.rencanaImporClient([kolom, tulis(lama)], [lama], [], 'u1')
  cek('ekspor lalu impor lagi tanpa diubah: tidak ada yang berubah', [r1.ubah.length, r1.sama, r1.ingat], [0, ['Rina'], []])
  const ubah = tulis(lama)
  ubah[kolom.indexOf('Izin WA')] = 'Tidak'
  ubah[kolom.indexOf('HUT Perusahaan')] = '1 Agustus'
  ubah[kolom.indexOf('Industri')] = 'perbankan & keuangan'
  const r2 = M.rencanaImporClient([kolom, ubah], [lama], [], 'u1')
  cek('isian baru terbaca ke bentuk yang disimpan', [r2.ubah[0]?.nilai.izinWa, r2.ubah[0]?.nilai.hut, r2.ubah[0]?.nilai.industri], ['tidak', '08-01', 'Perbankan & keuangan'])
  const rusak = tulis(lama)
  rusak[kolom.indexOf('HUT Perusahaan')] = '31 April'
  rusak[kolom.indexOf('Izin WA')] = 'mungkin'
  const r3 = M.rencanaImporClient([kolom, rusak], [lama], [], 'u1')
  cek('isian yang tidak terbaca: datanya tidak diubah, dan disebut', [r3.ubah.length, r3.ingat.length, r3.ingat.every(t => t.includes('tidak terbaca'))], [0, 2, true])
}

console.log('\nprofil: orang yang dihubungi di klien perusahaan (Database Klien)')
cek('perorangan: namanya sendiri', P.orangMkt({ nama: 'Andi Pratama' }), 'Andi Pratama')
cek('perusahaan dengan orangnya di Nama: Nama itu', P.orangMkt({ nama: 'Bapak Ujang', perusahaan: 'PT. Tamaddun Riau', pic: 'Pak Ujang' }), 'Bapak Ujang')
cek('Nama mengulang perusahaannya: PIC-nya', P.orangMkt({ nama: 'CV Melati Jaya', perusahaan: 'CV Melati Jaya', pic: 'Bu Melati' }), 'Bu Melati')
cek('"PT", titik, dan huruf besar tidak membedakan', P.orangMkt({ nama: 'Bahari Nusantara', perusahaan: 'PT. BAHARI NUSANTARA', pic: 'Pak Rudi' }), 'Pak Rudi')
cek('PIC belum diisi: kosong, bukan nama perusahaannya', P.orangMkt({ nama: 'PT Sawit Lestari', perusahaan: 'PT Sawit Lestari' }), '')
cek('"Perorangan" di kolom perusahaan: tetap orangnya', P.orangMkt({ nama: 'Rina', perusahaan: 'Perorangan', pic: 'X' }), 'Rina')
cek('nama yang hanya mirip perusahaannya tetap Nama', P.orangMkt({ nama: 'Komunitas Lari Pekanbaru', perusahaan: 'Komunitas Lari', pic: 'Dedi' }), 'Komunitas Lari Pekanbaru')
cek('cari lewat nama PIC menemukan kliennya',
  M.saringClientMkt([{ id: 'c1', nama: 'CV Melati Jaya', perusahaan: 'CV Melati Jaya', pic: 'Bu Melati' }, { id: 'c2', nama: 'Andi' }], [], { q: 'bu melati', rel: '', source: '' }).map(c => c.id), ['c1'])
cek('cari tanpa perusahaan tidak cocok dengan kata "undefined"',
  M.saringClientMkt([{ id: 'c2', nama: 'Andi' }], [], { q: 'undefined', rel: '', source: '' }).length, 0)

console.log(`\n${ok} OK, ${gagal} GAGAL`)
if (gagal) process.exit(1)
