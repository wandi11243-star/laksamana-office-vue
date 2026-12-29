/*
 * tools/uji-marketing-antrian.mjs — guard for app/utils/marketing-antrian.ts (Antrian Follow Up).
 *
 *   node tools/uji-marketing-antrian.mjs      (Node 24: imports the .ts directly)
 *
 * What fails SILENTLY here: an overdue follow-up dropping off the queue, a client's old date coming
 * back after a deal, a Ramadan event expected on last year's Gregorian day (eleven days late, after
 * the bookings are gone), a wedding offered again every year, and a client offered an event they
 * have already booked.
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

const A = await import('../app/utils/marketing-antrian.ts')
const K = await import('../app/utils/marketing-keuangan.ts')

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
const ev = (id, clientId, status, x = {}) => ({ id, clientId, nama: x.nama ?? `Event ${id}`, status, ...x })
const kl = (id, x = {}) => ({ id, nama: x.nama ?? `Klien ${id}`, ...x })
const fu = (clientId, at, eventId = '') => ({ id: `f-${clientId}-${at}`, clientId, eventId, at })

console.log('\nantrian: tanggal')
cek('tanggal sah, jam dipotong, teks dan 30 Februari ditolak',
  ['2026-12-22', '2026-12-22T10:00', '2026-02-30', 'besok', '', undefined].map(A.tglSahMkt),
  ['2026-12-22', '2026-12-22', '', '', '', ''])

console.log('\nantrian: jadwal follow up')
{
  const events = [
    ev('e1', 'c1', 'Lead', { nextFU: '2026-12-21' }),
    ev('e2', 'c2', 'Prospect', { nextFU: '2026-12-22' }),
    ev('e3', 'c3', 'Quotation Terkirim', { nextFU: '2026-12-25' }),
    ev('e4', 'c4', 'Deal', { nextFU: '2026-12-20' }),
    ev('e5', 'c5', 'Lead', { nextFU: '2027-01-10' }),
    ev('e6', 'c6', 'Approval', { nextFU: '2026-11-01' }),
    ev('e7', 'c11', 'Prospect', { nextFU: '2027-02-15' }),
  ]
  const clients = [
    kl('c1', { nextFU: '2026-12-01' }),
    kl('c7', { nextFU: '2026-12-20' }),
    kl('c8', { nextFU: '2026-12-15' }),
    kl('c9', { nextFU: '2026-12-15' }),
    kl('c10', { nextFU: 'besok' }),
  ]
  const followups = [fu('c8', '2026-12-16T10:00', 'e-lama'), fu('c9', '2026-12-10T10:00')]
  const q = A.antrianFuMkt(events, clients, followups, HARI)
  cek('urutan: terlambat (terdekat dulu), hari ini, 7 hari, 30 hari', q.map(b => b.kunci), ['e:e1', 'c:c7', 'c:c9', 'e:e6', 'e:e2', 'e:e3', 'e:e5'])
  cek('kelompok dan selisih hari', q.map(b => [b.kelompok, b.selisih]), [['telat', -1], ['telat', -2], ['telat', -7], ['telat', -51], ['hari', 0], ['pekan', 3], ['bulan', 19]])
  cek('event Deal tidak ikut walau tanggalnya tersisa', q.some(b => b.kunci === 'e:e4'), false)
  cek('lebih dari 30 hari ke depan tidak ikut', q.some(b => b.kunci === 'e:e7'), false)
  cek('jendela 7 hari (dipakai di tempat lain) tetap bisa diminta', A.antrianFuMkt(events, clients, followups, HARI, 7).some(b => b.kunci === 'e:e5'), false)
  cek('klien dengan peluang terbuka: tanggal klien diabaikan', q.some(b => b.kunci === 'c:c1'), false)
  cek('follow up sesudah tanggalnya (lewat event mana pun) menutup tanggal klien', q.some(b => b.kunci === 'c:c8'), false)
  cek('follow up SEBELUM tanggalnya tidak menutup', q.find(b => b.kunci === 'c:c9')?.terakhir?.at, '2026-12-10T10:00')
  cek('tanggal klien berupa teks diabaikan', q.some(b => b.kunci === 'c:c10'), false)
}

console.log('\nantrian: judul follow up klien')
{
  const events = [
    ev('a', 'k1', 'Event Done', { nama: 'Makan malam', tanggal: '2026-07-10' }),
    ev('b', 'k1', 'Event Done', { nama: 'Halalbihalal', tanggal: '2026-09-18' }),
    ev('c', 'k2', 'Confirmed', { nama: 'Arisan', tanggal: '2027-01-09' }),
    ev('d', 'k3', 'Lost', { nama: 'Seminar', tanggal: '2026-05-01' }),
  ]
  cek('yang sudah selesai: sapa lagi, sebut yang terakhir', A.judulFuKlienMkt(events, 'k1', HARI), 'Sapa lagi · terakhir Halalbihalal')
  cek('yang sudah deal dan belum lewat: persiapan', A.judulFuKlienMkt(events, 'k2', HARI), 'Persiapan · Arisan, 9 Januari')
  cek('hanya yang batal, dan tanpa event', [A.judulFuKlienMkt(events, 'k3', HARI), A.judulFuKlienMkt(events, 'k4', HARI)], ['Sapa lagi · terakhir Seminar (batal)', 'Sapa klien · belum ada event'])
}

console.log('\nantrian: lead belum di-follow up')
{
  const events = [
    ev('l1', 'c1', 'Lead', { tanggal: '2027-01-05', createdAt: '2026-12-10' }),
    ev('l2', 'c2', 'Prospect', { tanggal: '2026-12-28', createdAt: '2026-12-18' }),
    ev('l3', 'c3', 'Lead', { createdAt: '2026-12-01' }),
    ev('l4', 'c4', 'Lead', { createdAt: '2026-12-20' }),
    ev('l5', 'c5', 'Lead', { tanggal: '2026-12-01', createdAt: '2026-11-01' }),
    ev('l6', 'c6', 'Lead', { nextFU: '2026-12-30' }),
    ev('l7', 'c7', 'Deal', {}),
  ]
  const r = A.leadTanpaJadwalMkt(events, [], [], HARI)
  cek('acara terdekat dulu, lalu tanpa tanggal (terlama menunggu), tanggal lewat paling bawah', r.map(x => x.event.id), ['l2', 'l1', 'l3', 'l4', 'l5'])
  cek('umur lead dan H-minus', r.map(x => [x.umur, x.hMin]), [[4, 6], [12, 14], [21, null], [2, null], [51, -21]])
}

console.log('\nantrian: kalender Hijriah')
cek('5 Maret 2026 = 16 Ramadan 1447', A.hijriahMkt('2026-03-05'), { tahun: 1447, bulan: 9, hari: 16 })
cek('hari Hijriah yang sama tahun depan (16 Ramadan 1448)', A.hijriahBerikutMkt('2026-03-05'), '2027-02-23')
cek('awal Ramadan 1448', [A.awalRamadanMkt('2027-02-23'), A.awalRamadanMkt('2027-04-01')], ['2027-02-08', ''])
cek('setahun kemudian, 29 Februari ke 28', ['2024-02-29', '2026-12-31', '2027-02-28'].map(A.tahunBerikutMkt), ['2025-02-28', '2027-12-31', '2028-02-28'])
cek('ikut Ramadan: dari nama atau dari tanggal',
  [
    A.ikutRamadanMkt({ nama: 'BUKBER PT Sinar', tanggal: '2026-07-01' }),
    A.ikutRamadanMkt({ nama: 'Gathering Kantor', tanggal: '2026-03-05' }),
    A.ikutRamadanMkt({ nama: 'Halal Bihalal', tanggal: '2026-04-05' }),
    A.ikutRamadanMkt({ nama: 'Gathering Kantor', tanggal: '2026-07-01' }),
  ],
  [true, true, true, false])

console.log('\nantrian: acara tahunan')
{
  const events = [
    ev('a1', 'A', 'Event Done', { nama: 'Bukber PT A 2026', tanggal: '2026-03-05', jenis: 'Gathering' }),
    ev('b1', 'B', 'Event Done', { nama: 'Gathering Akhir Tahun', tanggal: '2025-12-28' }),
    ev('b0', 'B', 'Event Done', { nama: 'Gathering Akhir Tahun', tanggal: '2024-12-20' }),
    ev('c1', 'C', 'Deal', { nama: 'Gathering', tanggal: '2026-01-15' }),
    ev('c2', 'C', 'Lead', { nama: 'Gathering 2027', tanggal: '2027-01-20' }),
    ev('d1', 'D', 'Event Done', { nama: 'Pernikahan', tanggal: '2026-01-10', jenis: 'Wedding' }),
    ev('e1', 'E', 'Lost', { nama: 'Gathering', tanggal: '2026-01-10' }),
    ev('f1', 'F', 'Event Done', { nama: 'Seminar', tanggal: '2026-06-01' }),
    ev('i1', 'I', 'Event Done', { nama: 'Rapat Kerja', tanggal: '2026-03-15' }),
    ev('g1', 'G', 'Event Done', { nama: 'HUT Kantor', tanggal: '2026-01-05' }),
    ev('h1', 'H', 'Event Done', { nama: 'Gathering', tanggal: '2026-02-01' }),
    ev('h2', 'H', 'Lead', { nama: 'Acara baru', createdAt: '2026-12-10' }),
  ]
  const clients = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].map(id => kl(id, { nama: id === 'A' ? 'bu rina' : `PT ${id}`, perusahaan: id === 'A' ? 'PT A' : '' }))
  const followups = [fu('G', '2026-12-01T09:00'), fu('B', '2026-09-01T09:00')]
  const s = A.acaraTahunanMkt(events, clients, followups, HARI)
  cek('yang muncul, urut tanggal perkiraan', s.map(x => x.clientId), ['B', 'G', 'A', 'I'])
  const a = s.find(x => x.clientId === 'A')
  cek('bukber: tanggal Hijriah, bukan tanggal Masehi', [a?.perkiraan, a?.ramadan, a?.awalRamadan, a?.selisih], ['2027-02-23', true, '2027-02-08', 63])
  const b = s.find(x => x.clientId === 'B')
  cek('dua tahun berturut-turut jadi satu baris dari yang terbaru', [b?.sumber.id, b?.kali, b?.perkiraan], ['b1', 2, '2026-12-28'])
  cek('follow up sebelum jendela dibuka tidak dihitung', b?.dihubungi, undefined)
  cek('sudah dihubungi sejak jendela dibuka', s.find(x => x.clientId === 'G')?.dihubungi?.at, '2026-12-01T09:00')
  cek('sudah ada event di sekitar tanggalnya: tidak ditawarkan lagi', s.some(x => x.clientId === 'C'), false)
  cek('wedding dan event Lost bukan pola tahunan', s.some(x => ['D', 'E'].includes(x.clientId)), false)
  cek('di luar jendela 90 hari tidak muncul; 73 hari sudah', [s.some(x => x.clientId === 'F'), s.find(x => x.clientId === 'I')?.selisih], [false, 73])
  cek('peluang tanpa tanggal yang baru masuk: tidak ditawarkan lagi', s.some(x => x.clientId === 'H'), false)

  console.log('\nantrian: pesan WhatsApp')
  cek('sapaan: nama perusahaan tanpa nama, sapaan dipertahankan, huruf besar dirapikan',
    [A.sapaanMkt(kl('x', { nama: 'PT Sinar Jaya' })), A.sapaanMkt(kl('x', { nama: 'bu rina' })), A.sapaanMkt(kl('x', { nama: 'RINA WATI' }))],
    ['Halo', 'Halo Bu Rina', 'Halo Kak Rina'])
  const teksA = A.teksWaTahunanMkt(a, 'Dimas')
  cek('pesan bukber menyebut awal Ramadan dan tahun lalu',
    [teksA.startsWith('Halo Bu Rina, saya Dimas dari Laksamana Muda.'), teksA.includes('sekitar 8 Februari 2027'), teksA.includes('Pada Ramadan 2026, PT A mengadakan Bukber PT A 2026')],
    [true, true, true])
  cek('pesan acara biasa menyebut bulannya', A.teksWaTahunanMkt(b, 'Dimas').includes('Pada Desember 2025, PT B mengadakan Gathering Akhir Tahun'), true)
  cek('nama peluang baru: tahunnya diganti atau ditambah', [A.namaPeluangTahunanMkt(a), A.namaPeluangTahunanMkt(b)], ['Bukber PT A 2027', 'Gathering Akhir Tahun 2026'])
  cek('pesan follow up event menyebut tanggal acaranya',
    A.teksWaFuMkt({ klien: kl('x', { nama: 'Andi' }), event: ev('z', 'x', 'Lead', { nama: 'Gathering Q1', tanggal: '2027-01-15' }) }, 'Dimas'),
    'Halo Kak Andi, saya Dimas dari Laksamana Muda. Menindaklanjuti rencana Gathering Q1 tanggal 15 Januari 2027, apakah ada kabar terbaru? Kami siap bantu menyiapkan tempat dan paketnya.')
}

console.log('\nantrian: acara tahunan dari profil klien (HUT dan acara rutin)')
{
  const clients = [
    kl('H1', { nama: 'Bu Sari', perusahaan: 'PT Hutama', hut: '01-15' }),
    kl('R1', { nama: 'PT Rajawali', acaraRutin: 'Bukber, Halal bihalal' }),
    kl('N1', { nama: 'Andi', perusahaan: 'CV Nusa', acaraRutin: 'Natal, Rapat / meeting rutin' }),
    kl('G1', { nama: 'Budi', perusahaan: 'PT Gita', acaraRutin: 'Gathering akhir tahun' }),
    kl('X1', { nama: 'Caca', perusahaan: 'PT Sibuk', hut: '01-20' }),
    kl('M1', { nama: 'Dedi', perusahaan: 'PT Rapat', acaraRutin: 'Rapat / meeting rutin, Seminar / pelatihan' }),
    kl('J1', { nama: 'Joko', perusahaan: 'PT Jauh', hut: '06-01' }),
    kl('K1', { nama: 'Kiki', perusahaan: 'PT Kirana', hut: '01-08' }),
  ]
  const events = [
    ev('g1', 'G1', 'Event Done', { nama: 'Gathering PT Gita 2025', tanggal: '2025-12-27' }),
    ev('x1', 'X1', 'Lead', { nama: 'HUT PT Sibuk', tanggal: '2027-01-18' }),
    ev('k1', 'K1', 'Event Done', { nama: 'Anniversary PT Kirana', tanggal: '2026-01-10' }),
  ]
  const s = A.acaraTahunanMkt(events, clients, [], HARI)
  const r = id => s.find(x => x.clientId === id)
  cek('yang muncul, urut tanggal perkiraan', s.map(x => x.clientId), ['N1', 'G1', 'K1', 'H1', 'R1'])
  cek('HUT dari profil: tanggal HUT berikutnya, tanpa event sumber', [r('H1')?.perkiraan, r('H1')?.hut, r('H1')?.kali, r('H1')?.sumber, r('H1')?.acara], ['2027-01-15', true, 0, undefined, 'HUT perusahaan'])
  cek('bukber dari profil: pertengahan Ramadan berikutnya; halal bihalal di musim yang sama jadi satu baris',
    [r('R1')?.perkiraan, r('R1')?.ramadan, r('R1')?.awalRamadan, r('R1')?.acara], ['2027-02-22', true, '2027-02-08', 'Bukber, Halal bihalal'])
  cek('Natal dan gathering akhir tahun punya tanggal; rapat rutin tidak', [r('N1')?.perkiraan, r('N1')?.acara, s.some(x => x.clientId === 'M1')], ['2026-12-20', 'Natal', false])
  cek('event tahun lalu memimpin baris kalau musimnya sama dengan profil', [r('G1')?.sumber?.id, r('G1')?.kali, r('G1')?.perkiraan, r('G1')?.acara], ['g1', 1, '2026-12-27', undefined])
  cek('sudah ada peluang di sekitar HUT-nya: tidak ditawarkan', s.some(x => x.clientId === 'X1'), false)
  cek('HUT di luar 90 hari tidak muncul', s.some(x => x.clientId === 'J1'), false)
  cek('HUT dan event tahun lalu: barisnya dari event, tetap bertanda HUT', [r('K1')?.sumber?.id, r('K1')?.hut], ['k1', true])
  cek('pesan HUT menyebut tanggal HUT dari profil, bukan tanggal acara tahun lalu',
    A.teksWaTahunanMkt(r('K1'), 'Dimas'),
    'Halo Kak Kiki, saya Dimas dari Laksamana Muda. Sebentar lagi HUT PT Kirana, 8 Januari. Pada Januari 2026, PT Kirana mengadakan Anniversary PT Kirana bersama kami. Apakah ada rencana merayakannya bersama tim lagi? Kami siap bantu menyiapkan tempat dan paketnya.')
  cek('pesan HUT tanpa riwayat', A.teksWaTahunanMkt(r('H1'), 'Dimas'),
    'Halo Bu Sari, saya Dimas dari Laksamana Muda. Sebentar lagi HUT PT Hutama, 15 Januari. Apakah ada rencana merayakannya bersama tim? Kami siap bantu menyiapkan tempat dan paketnya.')
  cek('pesan bukber dari profil', A.teksWaTahunanMkt(r('R1'), 'Dimas'),
    'Halo, saya Dimas dari Laksamana Muda. Ramadan sebentar lagi, sekitar 8 Februari 2027. Apakah tahun ini PT Rajawali ada rencana buka bersama? Kami siap bantu menyiapkan tempat dan menunya.')
  cek('pesan acara rutin lain', A.teksWaTahunanMkt(r('N1'), 'Dimas'),
    'Halo Kak Andi, saya Dimas dari Laksamana Muda. Biasanya CV Nusa mengadakan acara Natal sekitar Desember. Apakah tahun ini sudah ada rencananya? Kami siap bantu menyiapkan tempat dan paketnya.')
  cek('nama dan jenis peluang baru dari profil',
    [A.namaPeluangTahunanMkt(r('H1')), A.jenisPeluangTahunanMkt(r('H1')), A.namaPeluangTahunanMkt(r('R1')), A.jenisPeluangTahunanMkt(r('R1'))],
    ['HUT PT Hutama 2027', 'Corporate Event', 'Bukber PT Rajawali 2027', 'Gathering'])
  // The client list shows "Perorangan" for no company, so people type it in: never a company name in a message.
  const p = A.acaraTahunanMkt([], [kl('P1', { nama: 'Junico Sadri Yusra', perusahaan: 'Perorangan', hut: '01-15', acaraRutin: 'Bukber' })], [], HARI)
  cek('"Perorangan" di kolom perusahaan tidak ikut ke pesan WhatsApp atau nama peluang',
    [p.map(x => x.acara), p.some(x => A.teksWaTahunanMkt(x, 'Dimas').includes('Perorangan')), A.namaPeluangTahunanMkt(p[0])],
    [['HUT perusahaan, Bukber'], false, 'HUT Junico Sadri Yusra 2027'])
}

console.log('\nantrian: pengingat acara tahunan (toggle di form klien)')
{
  const clients = [
    kl('T1', { nama: 'Tari', perusahaan: 'PT Tari', acaraRutin: 'Bukber', pengingatAcara: { Bukber: { ingat: false } } }),
    kl('T2', { nama: 'Tono', perusahaan: 'PT Tono', hut: '01-15', pengingatAcara: { 'HUT perusahaan': { ingat: false } } }),
    kl('T3', { nama: 'Tia', perusahaan: 'PT Tia', acaraRutin: 'Rapat / meeting rutin', pengingatAcara: { 'Rapat / meeting rutin': { ingat: true, bulan: 2 } } }),
    kl('T4', { nama: 'Tomi', perusahaan: 'PT Tomi', acaraRutin: 'Rapat / meeting rutin', pengingatAcara: { 'Rapat / meeting rutin': { ingat: true } } }),
    kl('T5', { nama: 'Tina', perusahaan: 'PT Tina', acaraRutin: 'Seminar / pelatihan', pengingatAcara: { 'Seminar / pelatihan': { ingat: true, bulan: 1 } } }),
    kl('T6', { nama: 'Tuti', perusahaan: 'PT Tuti', acaraRutin: 'Arisan / komunitas', pengingatAcara: { 'Arisan / komunitas': { ingat: false, bulan: 1 } } }),
  ]
  const s = A.acaraTahunanMkt([], clients, [], HARI)
  const r = id => s.find(x => x.clientId === id)
  cek('pengingat dimatikan: bukber dan HUT tidak muncul walau tanggalnya dekat', [!!r('T1'), !!r('T2')], [false, false])
  cek('rapat rutin dinyalakan dengan bulan saja: sebulan penuh, dihitung dari tanggal 1', [r('T3')?.perkiraan, r('T3')?.akhir, r('T3')?.acara, r('T3')?.hut, r('T3')?.ramadan], ['2027-02-01', '2027-02-28', 'Rapat / meeting rutin', false, false])
  cek('label bulan saja: nama bulannya, bukan tanggal tebakan', A.waktuTahunanMkt(r('T3')).label, 'Februari 2027')
  cek('menyala tanpa bulan, atau mati walau bulannya ada: tidak muncul', [!!r('T4'), !!r('T6')], [false, false])
  cek('pesan, nama, dan jenis peluang untuk acara tanpa musim',
    [A.teksWaTahunanMkt(r('T3'), 'Dimas'), A.namaPeluangTahunanMkt(r('T3')), A.jenisPeluangTahunanMkt(r('T3')), A.namaPeluangTahunanMkt(r('T5')), A.jenisPeluangTahunanMkt(r('T5'))],
    ['Halo Kak Tia, saya Dimas dari Laksamana Muda. Biasanya PT Tia mengadakan rapat rutin sekitar Februari. Apakah tahun ini sudah ada rencananya? Kami siap bantu menyiapkan tempat dan paketnya.',
      'Rapat PT Tia 2027', 'Corporate Event', 'Seminar PT Tina 2027', 'Seminar'])
  // An event marketing added themselves (+ Acara lain) is reminded like a meeting: by the month picked.
  const tambah = A.acaraTahunanMkt([], [kl('F1', { nama: 'Bu Fani', perusahaan: 'PT Fani', acaraRutin: 'Family day', pengingatAcara: { 'Family day': { ingat: true, bulan: 2 } } })], [], HARI)[0]
  cek('acara tambahan marketing: muncul di bulannya, dengan pesan dan nama peluang dari namanya',
    [tambah?.acara, tambah?.perkiraan, A.teksWaTahunanMkt(tambah, 'Dimas').includes('mengadakan family day sekitar Februari'), A.namaPeluangTahunanMkt(tambah)],
    ['Family day', '2027-02-01', true, 'Family day PT Fani 2027'])
  cek('rapat yang bulannya jatuh di Ramadan bukan bukber: tanpa tanda dan pesan Ramadan', [r('T3')?.awalRamadan, A.teksWaTahunanMkt(r('T3'), 'Dimas').includes('buka bersama')], [undefined, false])
  // Last year's seminar (15 Feb 2026, before Ramadan) falls in Ramadan this year: still a seminar.
  const sem = A.acaraTahunanMkt([ev('s1', 'S1', 'Event Done', { nama: 'Seminar Tahunan', tanggal: '2026-02-15' })], [kl('S1', { nama: 'PT Sinar' })], [], HARI)[0]
  cek('event tahun lalu yang kini jatuh di Ramadan tetap ditawarkan sebagai acaranya sendiri',
    [sem?.perkiraan, sem?.ramadan, sem?.awalRamadan, A.teksWaTahunanMkt(sem, 'Dimas')],
    ['2027-02-15', false, undefined, 'Halo, saya Dimas dari Laksamana Muda. Pada Februari 2026, PT Sinar mengadakan Seminar Tahunan bersama kami. Apakah tahun ini ada rencana mengadakannya lagi? Kami siap bantu menyiapkan tempat dan paketnya.'])
  // HUT and bukber in one row on 5 Jan: a follow-up made in December, when only the bukber showed, still counts.
  const gabung = A.acaraTahunanMkt([], [kl('B9', { nama: 'PT Bina', hut: '03-01', acaraRutin: 'Bukber' })], [fu('B9', '2026-12-01T10:00')], '2027-01-05')
  cek('satu baris HUT + bukber: dihubungi dihitung sejak saran pertamanya muncul', [gabung.length, gabung[0]?.hut, gabung[0]?.dihubungi?.at], [1, true, '2026-12-01T10:00'])

  // What the client form and card show: one row per event, the anniversary first.
  // Seminar early in the month, client books at the end of the month before: the day counts.
  const tgl = A.acaraTahunanMkt([], [kl('D1', { nama: 'PT Dini', acaraRutin: 'Seminar / pelatihan', pengingatAcara: { 'Seminar / pelatihan': { ingat: true, bulan: 2, tanggal: 3 } } })], [], HARI)[0]
  cek('dengan tanggal: dihitung dari tanggal itu', [tgl?.perkiraan, tgl?.akhir, A.waktuTahunanMkt(tgl).label], ['2027-02-03', undefined, 'Sekitar Rab, 3 Feb 2027'])
  // Only the month (December): stays through the month and a week after, never "late" mid-month.
  const des = c => A.acaraTahunanMkt([], [kl('D2', { nama: 'PT Desa', acaraRutin: 'Seminar / pelatihan', pengingatAcara: { 'Seminar / pelatihan': { ingat: true, bulan: 12 } } })], [], c)[0]
  cek('bulan saja: di tengah bulan "Bulan ini", lewat dihitung dari akhir bulan, lalu hilang',
    [A.waktuTahunanMkt(des(HARI)).label, A.waktuTahunanMkt(des('2027-01-05')).label, des('2027-01-08')?.perkiraan],
    ['Bulan ini (Desember 2026)', 'Lewat 5 hari', undefined])
  cek('tanggal peluang baru: tanggalnya, atau pertengahan bulan kalau hanya bulannya', [A.tanggalPeluangTahunanMkt(tgl), A.tanggalPeluangTahunanMkt(des(HARI))], ['2027-02-03', '2026-12-15'])

  const jaya = kl('J9', { nama: 'Jaya', perusahaan: 'PT Jaya', hut: '04-04', acaraRutin: 'Halal bihalal, Rapat / meeting rutin, Seminar / pelatihan',
    pengingatAcara: { 'Rapat / meeting rutin': { ingat: true, bulan: 6 }, 'Seminar / pelatihan': { ingat: false } } })
  const j = A.jadwalPengingatMkt(jaya, HARI)
  cek('jadwal: HUT dulu (dari tanggalnya, walau tidak dicentang), lalu acara rutin', j.map(x => x.acara), ['HUT perusahaan', 'Halal bihalal', 'Rapat / meeting rutin', 'Seminar / pelatihan'])
  cek('jadwal: kapan jatuhnya dan mulai kapan muncul (90 hari sebelumnya)',
    j.map(x => [x.ingat, x.waktu, x.perkiraan, x.mulai]),
    [[true, '4 April', '2027-04-04', '2027-01-04'], [true, 'Seminggu setelah Lebaran', '2027-03-16', '2026-12-16'],
      [true, 'Juni', '2027-06-01', '2027-03-03'], [false, '', undefined, undefined]])
  cek('jadwal: yang minta bulan, dan yang masih kurang', j.map(x => [x.pakaiBulan, x.bulan, x.kurang]),
    [[false, undefined, undefined], [false, undefined, undefined], [true, 6, undefined], [true, undefined, 'bulan']])
  const nb = t => t.replaceAll(' ', '\u00A0')
  cek('jadwal dalam kata-kata (tanggalnya tidak terpotong ke baris baru)', j.map(x => A.ketPengingatMkt(x, HARI)),
    [`4 April · muncul di Acara tahunan mulai ${nb('Sen, 4 Jan 2027')}`, `Seminggu setelah Lebaran · masuk Acara tahunan sejak ${nb('Rab, 16 Des 2026')}`,
      `Juni · muncul di Acara tahunan mulai ${nb('Rab, 3 Mar 2027')}`, 'Tidak diingatkan'])
  const tanpaTgl = A.jadwalPengingatMkt(kl('J8', { acaraRutin: 'HUT perusahaan, Rapat / meeting rutin', pengingatAcara: { 'Rapat / meeting rutin': { ingat: true } } }), HARI)
  cek('HUT dicentang tanpa tanggal, dan menyala tanpa bulan: dikatakan apa yang kurang',
    tanpaTgl.map(x => [x.acara, x.kurang, A.ketPengingatMkt(x, HARI)]),
    [['HUT perusahaan', 'tanggal', 'Tanggal HUT belum diisi, jadi belum bisa diingatkan'], ['Rapat / meeting rutin', 'bulan', 'Bulannya belum dipilih, jadi belum bisa diingatkan']])
  cek('tanpa HUT dan acara rutin: tidak ada jadwal', A.jadwalPengingatMkt(kl('J7'), HARI), [])

  // "Ulang tahun" (23 Dec 2026): a person's own party, on their birth date; "Ulang tahun karyawan" is read as it.
  const kevin = kl('U1', { nama: 'Kevin Ardian', birthday: '2002-02-10', acaraRutin: 'Ulang tahun' })
  const ju = A.jadwalPengingatMkt(kevin, HARI)
  cek('ulang tahun: dari tanggal lahir, menyala tanpa memilih bulan, 90 hari sebelumnya',
    ju.map(x => [x.acara, x.ingat, x.pakaiBulan, x.waktu, x.perkiraan, x.mulai, x.kurang]),
    [['Ulang tahun', true, false, '10 Februari', '2027-02-10', '2026-11-12', undefined]])
  const ut = A.acaraTahunanMkt([], [kevin], [], HARI)
  cek('ulang tahun masuk Acara tahunan, dengan pesan, nama, dan jenis peluangnya',
    [ut.map(x => [x.acara, x.perkiraan, x.hut]), A.teksWaTahunanMkt(ut[0], 'Dimas'), A.namaPeluangTahunanMkt(ut[0]), A.jenisPeluangTahunanMkt(ut[0])],
    [[['Ulang tahun', '2027-02-10', false]],
      'Halo Kak Kevin, saya Dimas dari Laksamana Muda. Sebentar lagi ulang tahun Kakak, 10 Februari. Apakah ada rencana merayakannya? Kami siap bantu menyiapkan tempat dan paketnya.',
      'Ulang tahun Kevin Ardian 2027', 'Birthday'])
  const tanpaLahir = A.jadwalPengingatMkt(kl('U2', { acaraRutin: 'Ulang tahun' }), HARI)
  cek('ulang tahun tanpa tanggal lahir: dikatakan yang kurang',
    tanpaLahir.map(x => [x.kurang, A.ketPengingatMkt(x, HARI)]), [['tanggal', 'Tanggal lahir belum diisi, jadi belum bisa diingatkan']])
  const lama = kl('U3', { nama: 'Fauzi', birthday: '2003-02-27', acaraRutin: 'Bukber, Ulang tahun karyawan',
    pengingatAcara: { 'Ulang tahun karyawan': { ingat: false, bulan: 12 } } })
  cek('nama lama "Ulang tahun karyawan" terbaca "Ulang tahun"; pilihan matinya tetap, bulan lamanya tidak dipakai',
    A.jadwalPengingatMkt(lama, HARI).map(x => [x.acara, x.ingat, x.pakaiBulan, x.bulan, x.waktu]),
    [['Bukber', true, false, undefined, 'Pertengahan Ramadan'], ['Ulang tahun', false, false, undefined, '27 Februari']])
  const kabisat = A.jadwalPengingatMkt(kl('U4', { birthday: '2004-02-29', acaraRutin: 'Ulang tahun' }), HARI)
  // Grouped as Jadwal follow up (23 Dec 2026): Terlambat, 7 hari (from today), 30 hari, and the weeks after.
  const kt = (selisih, perkiraan, akhir) => A.kelompokTahunanMkt({ selisih, perkiraan, akhir })
  cek('kelompok acara tahunan: lewat, sampai 7 hari, 8–30, 31–60, 61–90 hari',
    [kt(-1, '2026-12-21'), kt(0, HARI), kt(7, '2026-12-29'), kt(8, '2026-12-30'), kt(30, '2027-01-21'), kt(31, '2027-01-22'), kt(60, '2027-02-20'), kt(61, '2027-02-21')],
    ['telat', 'pekan', 'pekan', 'bulan', 'bulan', 'dua', 'dua', 'tiga'])
  cek('kelompok acara tahunan: yang hanya bulannya terlambat setelah bulannya habis, dan "minggu ini" selama bulannya berjalan',
    [kt(-21, '2026-12-01', '2026-12-31'), kt(-30, '2026-11-01', '2026-11-30'), kt(10, '2027-01-01', '2027-01-31')],
    ['pekan', 'telat', 'bulan'])
  cek('lahir 29 Februari: diingatkan 28 Februari di tahun biasa', kabisat.map(x => [x.waktu, x.perkiraan]), [['29 Februari', '2027-02-28']])
}

console.log('\nantrian: pengingat di Notification Center')
{
  const ST = { taxPct: 0, svcPct: 0, dpDefault: 50, fuTarget: 10, fuNextDays: 3, staleDays: 7 }
  const events = [
    ev('e1', 'c1', 'Lead', { nextFU: HARI }),
    ev('e2', 'c2', 'Prospect', { nextFU: '2026-12-20' }),
    ev('e3', 'c3', 'Lead', { nextFU: '2026-12-01' }),
  ]
  const clients = [kl('c1'), kl('c2'), kl('c3'), kl('c4', { nextFU: '2026-12-18' }), kl('c5', { nextFU: HARI })]
  const pg = K.pengingatMkt(events, clients, ST, HARI, () => 0, [fu('c5', `${HARI}T08:00`)])
  const fuRows = pg.filter(p => p.type === 'fu')
  cek('hari ini per baris + satu ringkasan terlambat', fuRows.map(p => p.title), ['Follow up hari ini', 'Follow up terlambat'])
  cek('ringkasan menghitung event dan klien terlambat', fuRows[1]?.body.startsWith('3 follow up'), true)
  cek('semua menuju Antrian Follow Up', fuRows.every(p => p.link === '/marketing/followup'), true)
  cek('klien yang sudah di-follow up hari ini tidak diingatkan', fuRows.some(p => p.body === 'Klien c5'), false)
}

console.log('marketing: acara berulang dan catatan')
{
  const k = (atur, extra = {}) => ({ id: 'u1', nama: 'Bu Sari', perusahaan: 'PT Uji', acaraRutin: 'Rapat / meeting rutin', pengingatAcara: { 'Rapat / meeting rutin': { ingat: true, bulan: 5, tanggal: 5, ...atur } }, ...extra })
  const jadwal = (atur, hari) => A.jadwalPengingatMkt(k(atur), hari)[0]
  cek('setahun sekali tidak berubah', [jadwal({}, '2026-12-26').perkiraan, jadwal({}, '2026-12-26').mulai], ['2027-05-05', '2027-02-04'])
  cek('tiap 3 bulan: giliran terdekat', [jadwal({ ulang: 3 }, '2026-12-26').perkiraan, jadwal({ ulang: 3 }, '2026-12-26').mulai], ['2027-02-05', '2027-01-15'])
  cek('tiap 6 bulan', jadwal({ ulang: 6 }, '2026-12-26').perkiraan, '2027-05-05')
  cek('tiap bulan: 7 hari sebelumnya', [jadwal({ ulang: 1 }, '2026-12-26').perkiraan, jadwal({ ulang: 1 }, '2026-12-26').mulai], ['2027-01-05', '2026-12-29'])
  cek('tanggal 31 di bulan pendek jadi hari terakhir', jadwal({ ulang: 1, tanggal: 31 }, '2027-04-10').perkiraan, '2027-04-30')
  cek('keterangan menyebut seberapa sering', A.ketPengingatMkt(jadwal({ ulang: 3 }, '2026-12-26'), '2026-12-26').startsWith('Tiap 3 bulan, berikutnya'), true)
  const baris = (atur, events, hari) => A.acaraTahunanMkt(events, [k(atur)], [], hari)
  const r = baris({ ulang: 3, catatan: 'Ruang VIP' }, [], '2027-01-20')
  cek('antrian membawa giliran dan catatan', [r.length, r[0]?.ulang, r[0]?.catatanAcara], [1, 3, 'Ruang VIP'])
  cek('nama peluang memuat bulan', A.namaPeluangTahunanMkt(r[0]), 'Rapat PT Uji Februari 2027')
  const lalu = [{ id: 'e', clientId: 'u1', nama: 'Rapat lalu', status: 'Lead', tanggal: '2026-12-28' }]
  cek('acara giliran sebelumnya tidak menyembunyikan giliran ini', baris({ ulang: 3 }, lalu, '2027-01-20').length, 1)
  cek('acara di sekitar giliran ini menutupnya', baris({ ulang: 3 }, [{ ...lalu[0], tanggal: '2027-02-10' }], '2027-01-20').length, 0)
}

console.log('marketing: acara Ramadan setelah lewat')
{
  const c = acara => ({ id: 'r1', nama: 'Bu Uji', acaraRutin: acara })
  const baris = (acara, hari) => A.acaraTahunanMkt([], [c(acara)], [], hari).map(r => r.perkiraan)
  cek('halal bihalal bertahan sampai 7 hari setelahnya', baris('Halal bihalal', '2027-03-23'), ['2027-03-16'])
  cek('halal bihalal hilang sesudahnya', baris('Halal bihalal', '2027-03-24'), [])
  cek('kartu klien menunjuk Ramadan berikutnya', A.jadwalPengingatMkt(c('Bukber'), '2027-03-10')[0].perkiraan, '2028-02-11')
}

console.log('marketing: acara berulang di antrian')
{
  const ar = 'Arisan / komunitas'
  const c = (acara, atur) => ({ id: 'k', nama: 'Bu Uji', acaraRutin: acara, pengingatAcara: atur })
  const baris = (cl, events, hari) => A.acaraTahunanMkt(events, [cl], [], hari).map(r => `${r.acara ?? r.sumber?.nama} ${r.perkiraan}`)
  const ev = (nama, tanggal, status = 'Lead') => ({ id: nama, clientId: 'k', nama, status, tanggal })
  const bulanan = c(ar, { [ar]: { ingat: true, bulan: 1, ulang: 1 } })
  cek('bulanan tanpa tanggal: bulan depan mengambil alih seminggu sebelumnya', [baris(bulanan, [], '2027-01-24'), baris(bulanan, [], '2027-01-28')], [[`${ar} 2027-01-01`], [`${ar} 2027-02-01`]])
  cek('event di bulan itu menutup gilirannya', baris(bulanan, [ev('Arisan Feb', '2027-02-25')], '2027-02-09'), [])
  cek('event bulan lalu tidak menutup', baris(bulanan, [ev('Arisan Jan', '2027-01-28')], '2027-02-09'), [`${ar} 2027-02-01`])
  const natal = c(`${ar}, Natal`, { [ar]: { ingat: true, bulan: 12, tanggal: 1, ulang: 1 }, Natal: { ingat: true } })
  cek('acara berulang tidak digabung dengan Natal', baris(natal, [], '2026-11-28'), [`${ar} 2026-12-01`, 'Natal 2026-12-20'])
  cek('event giliran sebelumnya tidak menyembunyikan Natal', baris(natal, [ev('Arisan Nov', '2026-11-01', 'Deal')], '2026-11-28'), [`${ar} 2026-12-01`, 'Natal 2026-12-20'])
  const tiga = c(ar, { [ar]: { ingat: true, bulan: 6, tanggal: 2, ulang: 3 } })
  cek('acara tahun lalu di hari yang sama jadi satu baris', baris(tiga, [ev('Arisan lama', '2026-06-02', 'Event Done')], '2027-05-20'), ['Arisan lama 2027-06-02'])
}

console.log(`\n${ok} OK, ${gagal} GAGAL`)
if (gagal) process.exit(1)
