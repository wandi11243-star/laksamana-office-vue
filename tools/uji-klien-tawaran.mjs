/*
 * tools/uji-klien-tawaran.mjs — guard for app/utils/klien-tawaran.ts (Database Klien › Siapa ditawari apa:
 * who fits a package, why, and who is left out).
 *
 *   node tools/uji-klien-tawaran.mjs      (Node 24: imports the .ts directly)
 *
 * What fails SILENTLY here: offering a promo to someone who said no, offering again what is already being worked
 * on, and a saved package list that loses a built-in one.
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

const T = await import('../app/utils/klien-tawaran.ts')
const L = await import('../app/utils/marketing-tingkat.ts')

let ok = 0
let gagal = 0
const cek = (nama, dapat, harap) => {
  if (JSON.stringify(dapat) === JSON.stringify(harap)) {
    ok++
    console.log('  OK    ' + nama)
  }
  else {
    gagal++
    console.log(`  GAGAL ${nama}\n        dapat ${JSON.stringify(dapat)}\n        harap ${JSON.stringify(harap)}`)
  }
}

const HARI = '2026-12-25'
const st = { dpPercent: 50, pb1: 10, serviceCharge: 5 }
let n = 0
const ev = (clientId, jenis, tanggal, status = 'Event Done', lain = {}) => ({ id: `e${++n}`, clientId, nama: `${jenis} ${clientId}`, jenis, tanggal, status, ...lain })
const bahan = (clients, events, followups = []) => ({
  clients, events, followups, hari: HARI,
  ringkas: L.ringkasPerKlienMkt(events, st, L.ATURAN_TINGKAT_BAWAAN, HARI),
  nilai: () => 1000,
})
const paket = id => T.PAKET_BAWAAN.find(p => p.id === id)
const siapa = r => r.calon.map(x => x.c.id)

// ---- ulang tahun ----
{
  const k = (id, birthday, lain = {}) => ({ id, nama: id, birthday, ...lain })
  const clients = [k('dekat', '1990-01-05'), k('hariini', '1990-12-25'), k('jauh', '1990-03-01'), k('batas', '1990-02-08'), k('lewat', '1990-02-09'), k('tanpa', ''), k('tolak', '1990-01-06', { izinWa: 'tidak' })]
  const r = T.tawaranMkt(paket('ultah'), bahan(clients, []))
  cek('ulang tahun: 1 sampai 45 hari, hari ini tidak', siapa(r).sort(), ['batas', 'dekat'])
  cek('yang minta tidak dikirimi promo tidak ditawari, tapi dihitung', r.tidakMau, 1)
  cek('alasan menyebut sisa hari', r.calon.find(x => x.c.id === 'dekat').alasan[0], 'Ulang tahun 11 hari lagi')
  const jalan = T.tawaranMkt(paket('ultah'), bahan([k('a', '1990-01-05')], [ev('a', 'Birthday', '2027-01-05', 'Lead')]))
  cek('sudah ada peluang ulang tahun: tidak ditawarkan lagi', [siapa(jalan), jalan.berjalan], [[], 1])
  const lain = T.tawaranMkt(paket('ultah'), bahan([k('a', '1990-01-05')], [ev('a', 'Wedding', '2027-05-05', 'Lead')]))
  cek('peluang jenis lain tidak menghalangi', siapa(lain), ['a'])
  const e = ev('a', 'Birthday', '2027-01-05', 'Lost')
  const tolak = T.tawaranMkt(paket('ultah'), bahan([k('a', '1990-01-05')], [e], [{ id: 'f', clientId: 'a', eventId: e.id, hasil: 'Lost', at: '2026-12-01T10:00:00Z' }]))
  cek('baru menolak: dibiarkan dulu', [siapa(tolak), tolak.menolak], [[], 1])
  const lama = T.tawaranMkt(paket('ultah'), bahan([k('a', '1990-01-05')], [e], [{ id: 'f', clientId: 'a', eventId: e.id, hasil: 'Lost', at: '2026-09-01T10:00:00Z' }]))
  cek('penolakan lama tidak menghalangi', siapa(lama), ['a'])
}

// ---- gathering ----
{
  const clients = [
    { id: 'a', nama: 'Ani', perusahaan: 'PT Maju' },
    { id: 'b', nama: 'Budi', perusahaan: 'Maju' },
    { id: 'c', nama: 'Cici', perusahaan: 'CV Baru', hut: '02-01' },
    { id: 'd', nama: 'Dodi' },
  ]
  const events = [ev('a', 'Gathering', '2026-01-10'), ev('d', 'Gathering', '2026-01-10')]
  const r = T.tawaranMkt(paket('gathering'), bahan(clients, events))
  cek('satu perusahaan satu baris, perorangan tidak ikut', siapa(r).sort(), ['a', 'c'])
  cek('alasan HUT', r.calon.find(x => x.c.id === 'c').alasan, ['HUT perusahaan 38 hari lagi'])
  cek('nilai riwayat perusahaan', r.calon.find(x => x.c.id === 'a').nilai, 1000)
  const baru = T.tawaranMkt(paket('gathering'), bahan(clients.slice(0, 2), [ev('a', 'Gathering', '2026-11-01')]))
  cek('gathering belum lama: tidak ditawari', siapa(baru), [])
  const jalan = T.tawaranMkt(paket('gathering'), bahan(clients.slice(0, 2), [ev('a', 'Gathering', '2026-01-10'), ev('b', 'Corporate Event', '2027-02-10', 'Approval')]))
  cek('rekan sekantor sedang mengurus: perusahaan tidak ditawari lagi', [siapa(jalan), jalan.berjalan], [[], 1])
  const izin = T.tawaranMkt(paket('gathering'), bahan([{ ...clients[0], izinWa: 'tidak' }, clients[1]], [events[0]]))
  cek('yang menolak promo diganti rekan yang boleh', siapa(izin), ['b'])
}

// ---- bukber & musim ----
{
  cek('Ramadan berikutnya kira-kira 8 Feb 2027', T.ramadanBerikutMkt(HARI), '2027-02-08')
  cek('di tengah Ramadan: hari pertamanya', T.ramadanBerikutMkt('2027-02-20'), '2027-02-08')
  cek('musim bukber sedang jalan 45 hari sebelumnya', T.musimPaketMkt(paket('bukber'), HARI, d => d).sedang, true)
  cek('tiga bulan sebelumnya belum', T.musimPaketMkt(paket('bukber'), '2026-11-01', d => d).sedang, false)
  const clients = [
    { id: 'a', nama: 'Ani', perusahaan: 'PT Maju' },
    { id: 'b', nama: 'Budi', acaraRutin: 'Bukber' },
    { id: 'c', nama: 'Cici', paxBiasa: 100 },
  ]
  const r = T.tawaranMkt(paket('bukber'), bahan(clients, [ev('a', 'Gathering', '2026-03-05')]))
  cek('riwayat Ramadan dan acara rutin; rombongan besar saja tidak cukup', siapa(r).sort(), ['a', 'b'])
  const sudah = T.tawaranMkt(paket('bukber'), bahan([clients[0]], [ev('a', 'Gathering', '2026-03-05'), ev('a', 'Gathering', '2027-02-10', 'Deal')]))
  cek('bukber Ramadan ini sudah dipesan', [siapa(sudah), sudah.berjalan], [[], 1])
}

// ---- ajak datang lagi ----
{
  const clients = [{ id: 'lama', nama: 'L' }, { id: 'baru', nama: 'B' }, { id: 'belum', nama: 'X' }]
  const events = [ev('lama', 'Wedding', '2025-10-01'), ev('baru', 'Wedding', '2026-12-01')]
  const r = T.tawaranMkt(paket('kangen'), bahan(clients, events))
  cek('hanya yang pernah datang lalu lama tidak', siapa(r), ['lama'])
  const pt = [{ id: 'a', nama: 'Ani', perusahaan: 'PT Maju' }, { id: 'b', nama: 'Budi', perusahaan: 'PT Maju' }]
  const rekan = T.tawaranMkt(paket('kangen'), bahan(pt, [ev('a', 'Gathering', '2025-10-01'), ev('b', 'Gathering', '2026-12-01')]))
  cek('rekan sekantor baru datang: perusahaannya tidak hilang', siapa(rekan), [])
}

// ---- paket sendiri & simpanan ----
{
  const sendiri = { id: 'p1', nama: 'Wedding lagi', pola: 'kriteria', aktif: true, pesan: '{sapaan}, ada paket baru untuk {perusahaan}.', kriteria: { jenisKlien: 'perorangan', jenisEvent: 'Wedding', acara: '' } }
  const clients = [{ id: 'a', nama: 'A' }, { id: 'b', nama: 'B', perusahaan: 'PT X' }, { id: 'c', nama: 'C' }]
  cek('semua syarat harus cocok', siapa(T.tawaranMkt(sendiri, bahan(clients, [ev('a', 'Wedding', '2026-01-01'), ev('b', 'Wedding', '2026-01-01')]))), ['a'])
  cek('tanpa syarat: tidak ke siapa pun', siapa(T.tawaranMkt({ ...sendiri, kriteria: { jenisKlien: '', jenisEvent: '', acara: '' } }, bahan(clients, []))), [])
  cek('belum disimpan: empat paket bawaan', T.bacaPaketMkt(undefined).map(p => p.id), ['bukber', 'gathering', 'ultah', 'kangen'])
  const s = T.bacaPaketMkt([{ ...sendiri, kriteria: { jenisKlien: 'perorangan', jenisEvent: null, acara: null } }, { id: 'ultah', nama: 'HUT', aktif: false, pola: 'kriteria', pesan: null }, null, { id: '' }])
  cek('bawaan yang hilang dikembalikan, urutan tetap', s.map(p => p.id), ['bukber', 'gathering', 'ultah', 'kangen', 'p1'])
  cek('aturan bawaan tidak bisa diubah, pesan kosong kembali ke bawaan', [s[2].pola, s[2].nama, s[2].aktif, s[2].pesan === paket('ultah').pesan], ['ultah', 'HUT', false, true])
  cek('null dari API dibaca kosong', s[4].kriteria, { jenisKlien: 'perorangan', jenisEvent: '', acara: '' })
  cek('paket bawaan tidak bisa dihapus', T.hapusPaketMkt(s, 'ultah').length, 5)
  cek('paket sendiri bisa dihapus', T.hapusPaketMkt(s, 'p1').length, 4)
  cek('nama kembar ditolak', T.salahPaketMkt({ ...sendiri, id: 'p2', nama: 'hut' }, s), 'Nama ini sudah dipakai paket lain.')
  cek('paket tanpa syarat ditolak', T.salahPaketMkt({ ...sendiri, kriteria: { jenisKlien: '', jenisEvent: '', acara: '' } }, s), 'Pilih minimal satu syarat klien.')
  cek('semua pesan bawaan lolos pemeriksaan broadcast', T.PAKET_BAWAAN.map(p => T.salahPaketMkt(p, T.bacaPaketMkt(undefined))), ['', '', '', ''])
  cek('paket yang dimatikan tidak dihitung', T.semuaTawaranMkt(s, bahan(clients, [])).map(x => x.p.id), ['bukber', 'gathering', 'kangen', 'p1'])
  cek('untuk satu klien: hanya paket yang cocok', T.tawaranKlienMkt(s, bahan(clients, [ev('a', 'Wedding', '2026-12-01')]), 'a').map(x => x.p.id), ['p1'])
}

// ---- regressions found while debugging (26 Dec 2026) ----
{
  const c = { id: 'r', nama: 'Ana', perusahaan: 'PT Ana', izinWa: 'ya', acaraRutin: 'Bukber' }
  const ringkas = () => ({ tingkat: 'baru', keaktifan: 'belum' })
  const jalan = events => T.tawaranMkt(T.PAKET_BAWAAN[0], { clients: [c], events, followups: [], hari: '2026-12-26', ringkas, nilai: () => 0 })
  const ganti = { ...T.PAKET_BAWAAN[0], nama: 'Paket Puasa Hemat' }
  const baru = { id: 'e', clientId: 'r', tanggal: '', status: 'Lead', ...T.awalPeluangMkt(ganti) }
  cek('paket bukber yang diganti nama: peluangnya tetap terhitung Ramadan', jalan([baru]).calon.length, 0)
  const kangen = T.PAKET_BAWAAN.find(p => p.pola === 'kangen')
  const lalu = [{ jenis: 'Seminar', tanggal: '2025-01-05', status: 'Event Done' }, { jenis: 'Gathering', tanggal: '2025-06-05', status: 'Event Done' }, { jenis: 'Birthday', tanggal: '2026-06-05', status: 'Lost' }]
  cek('ajak datang lagi: jenis dari event terakhir yang jadi', T.awalPeluangMkt(kangen, lalu, '2026-12-26').jenis, 'Gathering')
  cek('tanpa event yang jadi: Lainnya, bukan pilihan pertama', T.awalPeluangMkt(kangen, [], '2026-12-26').jenis, 'Lainnya')
  cek('nama paket yang sudah jelas tidak ditambahi', T.awalPeluangMkt(T.PAKET_BAWAAN[0]), { nama: 'Buka puasa bersama', jenis: 'Gathering' })
  const geser = jalan([{ id: 'e', clientId: 'r', nama: 'Bukber', jenis: 'Gathering', tanggal: '', status: 'Lost', createdAt: '2026-05-01', updatedAt: Date.parse('2026-12-24T10:00:00Z') }])
  cek('Lost dengan digeser di Pipeline (tanpa follow up) tetap dihitung baru menolak', [geser.calon.length, geser.menolak], [0, 1])
}

const M = await import('../app/utils/marketing.ts')
cek('jenis tambahan: rapi, sekali saja, tanpa yang bawaan', M.jenisTambahanMkt([' Arisan ', 'arisan', 'wedding', '', null]), ['Arisan'])
cek('Lainnya selalu paling bawah, jenis yang sudah dihapus tetap terpilih', M.daftarJenisEventMkt(['Arisan'], 'Boxing').slice(-3), ['Arisan', 'Boxing', 'Lainnya'])
cek('nama kembar ditolak', [M.salahJenisEventMkt('BIRTHDAY', []), M.salahJenisEventMkt('Arisan', ['Arisan']), M.salahJenisEventMkt('Akikah', [])].map(Boolean), [true, true, false])

const P = await import('../app/utils/marketing-profil.ts')
cek('industri tambahan: rapi, sekali saja, tanpa yang bawaan', P.industriTambahanMkt([' Kepolisian ', 'kepolisian', 'bumn', '']), ['Kepolisian'])
cek('industri kembar ditolak', [P.salahIndustriMkt('f&b', []), P.salahIndustriMkt('Lainnya', []), P.salahIndustriMkt('Brand', [])].map(Boolean), [true, true, false])

console.log(`\nuji-klien-tawaran: OK ${ok}, GAGAL ${gagal}`)
process.exit(gagal ? 1 : 0)
