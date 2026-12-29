/*
 * tools/uji-ulang-tahun.mjs — guard for app/utils/ulang-tahun.ts (Ulang Tahun Klien).
 *
 *   node tools/uji-ulang-tahun.mjs      (Node 24: imports the .ts directly)
 *
 * What fails SILENTLY here: a birthday counted in the wrong year around New Year, 29 February in an
 * ordinary year, free text from an Excel import read as a date, and last year's "sudah diucapkan"
 * still showing on this year's birthday (the client would get no greeting).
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

const U = await import('../app/utils/ulang-tahun.ts')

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

console.log('\nulang tahun: tanggal')
cek('tanggal yang benar diterima', U.tglLahirSah('1990-05-12'), '1990-05-12')
cek('jam di belakang tanggal dipotong', U.tglLahirSah('1990-05-12T00:00:00Z'), '1990-05-12')
cek('teks bebas, kosong, dan 30 Februari ditolak', ['12 Mei 1990', '', undefined, null, '1990-02-30', '1990-13-01', '0000-05-12'].map(U.tglLahirSah), ['', '', '', '', '', '', ''])
cek('hari ini tetap dihitung hari ini', U.ultahBerikut('1990-12-21', '2026-12-21'), '2026-12-21')
cek('kemarin berarti tahun depan', U.ultahBerikut('1990-12-20', '2026-12-21'), '2027-12-20')
cek('Januari dilihat dari Desember = tahun depan', U.ultahBerikut('1985-01-03', '2026-12-28'), '2027-01-03')
cek('29 Februari di tahun biasa = 28 Februari', U.ultahBerikut('1992-02-29', '2027-02-01'), '2027-02-28')
cek('29 Februari di tahun kabisat tetap 29', U.ultahBerikut('1992-02-29', '2028-02-01'), '2028-02-29')
cek('lahir 29 Februari, sesudah 28 Februari = tahun berikutnya', U.ultahBerikut('1992-02-29', '2027-03-01'), '2028-02-29')
cek('umur di ulang tahun itu', U.umurPada('1996-12-21', '2026-12-21'), 30)
cek('tahun lahir yang mustahil tidak ditulis sebagai umur', [U.umurPada('2030-01-01', '2026-01-01'), U.umurPada('1890-01-01', '2026-01-01'), U.umurPada('2026-01-01', '2026-01-01')], [null, null, null])

console.log('\nulang tahun: daftar')
const klien = [
  { id: 'a', nama: 'Zaki', birthday: '1990-12-21' },
  { id: 'b', nama: 'Ani', birthday: '1991-12-21', ultah: { tahun: 2026, ucap: '2026-12-21' } },
  { id: 'c', nama: 'Budi', birthday: '1980-12-22', ultah: { tahun: 2025, ucap: '2025-12-22' } },
  { id: 'd', nama: 'Citra', birthday: '1980-12-28' },
  { id: 'e', nama: 'Dewi', birthday: '1980-12-29' },
  { id: 'f', nama: 'Eko', birthday: '1980-01-20', ultah: { tahun: 2027, hadiah: 'siap' } },
  { id: 'g', nama: 'Feri', birthday: '1980-01-21' },
  { id: 'h', nama: 'Gita', birthday: '' },
  { id: 'i', nama: 'Hana', birthday: '12/05/1990' },
  { id: 'j', nama: 'Indra' },
]
const d = U.daftarUltah(klien, '2026-12-21')
cek('terdekat dulu, lalu nama; tanpa tanggal tidak ikut', d.map(x => `${x.c.nama} ${x.sisa}`), ['Ani 0', 'Zaki 0', 'Budi 1', 'Citra 7', 'Dewi 8', 'Eko 30'])
const jauh = n => ({ id: `j${n}`, nama: `J${n}`, birthday: `1990${new Date(Date.parse('2026-12-21') + n * 86_400_000).toISOString().slice(4, 10)}` })
cek('sampai 30 hari: hari ke-30 ikut, ke-31 tidak', U.daftarUltah([jauh(30), jauh(31)], '2026-12-21').map(x => x.sisa), [30])
cek('catatan tahun ini terbaca', d.find(x => x.c.id === 'b').catatan, { tahun: 2026, ucap: '2026-12-21' })
cek('catatan TAHUN LALU tidak dianggap sudah diucapkan', d.find(x => x.c.id === 'c').catatan, null)
cek('hadiah yang disiapkan Desember untuk Januari terbaca', d.find(x => x.c.id === 'f').catatan, { tahun: 2027, hadiah: 'siap' })
cek('kelompok', U.kelompokUltah(d).map(g => `${g.judul}: ${g.isi.length}`), ['Hari ini: 2', 'Besok: 1', '7 hari ke depan: 1', '30 hari ke depan: 2'])
cek('saat kosong: "Hari ini", 7 dan 30 hari tetap ada, "Besok" tidak', U.kelompokUltah([]).map(g => g.judul), ['Hari ini', '7 hari ke depan', '30 hari ke depan'])
cek('kalender Desember', [...U.ultahDiBulan(klien, '2026-12')].map(([t, c]) => `${t} ${c.length}`), ['2026-12-21 2', '2026-12-22 1', '2026-12-28 1', '2026-12-29 1'])
cek('sisa hari: hari ini 0, besok 1, Januari dari Desember lewat tahun baru, tanpa tanggal null',
  ['1990-12-21', '1980-12-22', '1980-01-20', '12/05/1990', undefined].map(t => U.sisaUltah(t, '2026-12-21')), [0, 1, 30, null, null])
cek('saringan daftar klien: tanggal lahir kosong atau tak terbaca', klien.filter(c => U.cocokSaringUltah(c, 'kosong', '2026-12-21')).map(c => c.id), ['h', 'i', 'j'])
cek('saringan kosong = semua klien', klien.filter(c => U.cocokSaringUltah(c, '', '2026-12-21')).length, klien.length)
cek('kalender Februari tahun biasa memuat 29 Februari di tanggal 28', [...U.ultahDiBulan([{ id: 'x', nama: 'X', birthday: '1992-02-29' }], '2027-02')].map(([t]) => t), ['2027-02-28'])

console.log('\nulang tahun: ucapan & hadiah')
cek('panggilan', ['Rina Wijaya', 'Bu Rina Wijaya', 'BUDI SANTOSO', 'andi', 'PAK JOKO', 'AJ Putra', 'McKenzie Lee', 'Ibu', '  ', undefined].map(U.panggilanKlien), ['Rina', 'Bu Rina', 'Budi', 'Andi', 'Pak Joko', 'AJ', 'McKenzie', 'Ibu', '', ''])
cek('pesan terisi, kata lain di kurung kurawal dibiarkan', U.isiPesanUltah('Hai {panggilan} ({nama}) {promo}', 'Bu Rina Wijaya'), 'Hai Bu Rina (Bu Rina Wijaya) {promo}')
cek('nama berisi tanda $ tidak merusak pesan', U.isiPesanUltah('Hai {nama}!', 'A$& B'), 'Hai A$& B!')
cek('pesan bawaan menyapa dan tidak menyisakan isian', [U.isiPesanUltah(U.PESAN_ULTAH_BAWAAN, 'Rina').startsWith('Selamat ulang tahun, Rina!'), /\{\w+\}/.test(U.isiPesanUltah(U.PESAN_ULTAH_BAWAAN, 'Rina'))], [true, false])
cek('usulan hadiah untuk setiap tingkat', ['vip', 'loyal', 'regular', 'baru'].map(t => !!U.USULAN_HADIAH[t]), [true, true, true, true])
cek('usulan yang diubah dipakai, yang kosong kembali ke bawaan', (({ vip, loyal, hut }) => [vip, loyal, hut])(U.bacaUsulanHadiahMkt({ vip: ' Bunga ', loyal: '  ', hut: 5 })), ['Bunga', U.USULAN_HADIAH.loyal, U.USULAN_HUT])
cek('usulan terlalu panjang dipotong', U.bacaUsulanHadiahMkt({ baru: 'x'.repeat(500) }).baru.length, U.MAKS_USULAN_HADIAH)

console.log('\nulang tahun: HUT perusahaan')
{
  const cs = [
    { id: 'p1', nama: 'Bu Rina Wijaya', perusahaan: 'PT Maju Bersama', hut: '12-21', birthday: '1990-12-21' },
    { id: 'p2', nama: 'PT Sinar Jaya', hut: '12-25', hutCatatan: { tahun: 2025, ucap: '2025-12-25' } },
    { id: 'p3', nama: 'Andi', perusahaan: 'CV Andalas', hut: '02-29' },
    { id: 'p4', nama: 'Budi', perusahaan: 'PT Rusak', hut: '31-12' },
  ]
  const d = U.daftarUcapan(cs, '2026-12-21')
  cek('ulang tahun dan HUT di satu daftar; di hari yang sama orangnya dulu', d.map(b => `${b.hut ? 'hut' : 'ultah'}:${b.c.id}:${b.sisa}`), ['ultah:p1:0', 'hut:p1:0', 'hut:p2:4'])
  cek('baris HUT memakai nama perusahaan, tanpa umur', [U.namaBarisUltah(d[1]), d[1].umur, U.namaBarisUltah(d[2])], ['PT Maju Bersama', null, 'PT Sinar Jaya'])
  cek('ucapan HUT tahun lalu tidak dianggap sudah untuk tahun ini', d[2].catatan, null)
  cek('HUT yang isinya rusak tidak muncul', d.some(b => b.c.id === 'p4'), false)
  cek('kalender: HUT 29 Februari di tanggal 28 pada tahun biasa', [...U.hutDiBulan(cs, '2027-02')].map(([t, c]) => `${t} ${c.map(x => x.id)}`), ['2027-02-28 p3'])
  cek('pesan HUT: {perusahaan}, {panggilan} PIC-nya; nama lembaga dipakai kalau tanpa perusahaan',
    [U.isiPesanHut('Selamat HUT {perusahaan}, {panggilan}!', cs[0]), U.isiPesanHut('Selamat HUT {perusahaan}!', cs[1])],
    ['Selamat HUT PT Maju Bersama, Bu Rina!', 'Selamat HUT PT Sinar Jaya!'])
  cek('pesan HUT bawaan tidak menyisakan isian', /\{\w+\}/.test(U.isiPesanHut(U.PESAN_HUT_BAWAAN, cs[0])), false)
  const orang = { nama: 'Junico Sadri Yusra', perusahaan: 'Perorangan' }
  cek('"Perorangan" di kolom perusahaan: baris HUT dan pesannya memakai nama klien',
    [U.namaBarisUltah({ c: orang, hut: true }), U.isiPesanHut('Selamat HUT {perusahaan}!', orang)],
    ['Junico Sadri Yusra', 'Selamat HUT Junico Sadri Yusra!'])
}

console.log('\nulang tahun: PIC klien perusahaan')
{
  const cs = [
    { id: 'q1', nama: 'Bu Melati', perusahaan: 'CV Melati Jaya', birthday: '1985-12-28' },
    { id: 'q2', nama: 'CV Sinar Abadi', perusahaan: 'CV Sinar Abadi', pic: 'Pak Budi', birthday: '1980-12-30', hut: '12-30' },
    { id: 'q3', nama: 'PT Tanpa PIC', perusahaan: 'PT Tanpa PIC', birthday: '1980-12-29' },
  ]
  const d = U.daftarUcapan(cs, '2026-12-24')
  cek('baris ulang tahun memakai orangnya: PIC kalau Nama hanya mengulang perusahaan', d.map(b => `${b.hut ? 'hut' : 'ultah'}:${U.namaBarisUltah(b)}`),
    ['ultah:Bu Melati', 'ultah:PT Tanpa PIC', 'ultah:Pak Budi', 'hut:CV Sinar Abadi'])
  cek('ucapan ulang tahun menyapa PIC-nya, bukan "CV"; tanpa orang menyapa Kakak',
    cs.map(c => U.isiPesanUltah('Selamat ulang tahun, {panggilan}!', U.orangUltah(c))),
    ['Selamat ulang tahun, Bu Melati!', 'Selamat ulang tahun, Pak Budi!', 'Selamat ulang tahun, Kakak!'])
  cek('ucapan HUT: {panggilan} PIC-nya walau Nama berisi nama perusahaan', U.isiPesanHut('Selamat HUT {perusahaan}, {panggilan}!', cs[1]), 'Selamat HUT CV Sinar Abadi, Pak Budi!')
}

console.log(`\n${ok} OK, ${gagal} GAGAL\n`)
process.exit(gagal ? 1 : 0)
