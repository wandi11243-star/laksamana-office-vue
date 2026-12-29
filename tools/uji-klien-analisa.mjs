/*
 * tools/uji-klien-analisa.mjs — guard for app/utils/klien-analisa.ts (Database Klien › Analisa klien: per client the
 * events held, their omset, the last one and how often a year, plus the filters).
 *
 *   node tools/uji-klien-analisa.mjs      (Node 24: imports the .ts directly)
 *
 * What fails SILENTLY here: an event only booked or still offered counted as held (omset higher than Total
 * Spending), a period that leaks older events in, a "how often" from a single event, and a filter that drops
 * clients it should keep.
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

const A = await import('../app/utils/klien-analisa.ts')
const P = await import('../app/utils/klien-periode.ts')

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

const HARI = '2026-12-28'
const nilai = e => e.nilai ?? 0
const ev = (id, clientId, tanggal, status, jenis, n, nama = id) => ({ id, clientId, tanggal, status, jenis, nilai: n, nama })

const clients = [
  { id: 'pt', nama: 'PT Maju', perusahaan: 'PT Maju', pic: 'Bu Rina', mktPIC: 'u1', kode: 'LM-00001' },
  { id: 'andi', nama: 'Andi', mktPIC: 'u2', kode: 'LM-00002', hp: '0812' },
  { id: 'cici', nama: 'Cici', mktPIC: '' },
  { id: 'dodi', nama: 'Dodi', mktPIC: 'u1' },
]
const events = [
  ev('p1', 'pt', '2024-12-20', 'Event Done', 'Gathering', 30_000_000),
  ev('p2', 'pt', '2025-06-10', 'Event Done', 'Gathering', 20_000_000),
  ev('p3', 'pt', '2026-11-02', 'Event Done', 'Bukber', 10_000_000, 'Bukber kantor'),
  ev('p4', 'pt', '2027-01-15', 'Deal', 'Gathering', 40_000_000),
  ev('p5', 'pt', '2026-12-01', 'Quotation Terkirim', 'Gathering', 99_000_000),
  ev('a1', 'andi', '2026-08-17', 'Event Done', 'Ulang tahun', 3_000_000),
  ev('a2', 'andi', '2026-12-30', 'Confirmed', 'Ulang tahun', 4_000_000),
  ev('a3', 'andi', '', 'Event Done', 'Lainnya', 1_000_000),
  ev('c1', 'cici', '2026-01-01', 'Lost', 'Wedding', 80_000_000),
  ev('x1', 'hilang', '2026-01-01', 'Event Done', 'Wedding', 5_000_000),
]

console.log('Semua waktu')
const semua = A.barisAnalisaMkt(clients, events, nilai, '', HARI)
const pt = semua.find(r => r.c.id === 'pt')
cek('hanya Event Done dihitung acara', pt.acara, 3)
cek('omset hanya dari Event Done (bukan Deal, bukan penawaran)', pt.nilai, 60_000_000)
cek('rata-rata per acara', pt.rata, 20_000_000)
cek('jenis terbanyak dulu', pt.jenis, ['Gathering', 'Bukber'])
cek('acara pertama dan terakhir', [pt.pertama, pt.terakhir], ['2024-12-20', '2026-11-02'])
cek('jenis dan nama acara terakhir', [pt.jenisTerakhir, pt.namaTerakhir], ['Bukber', 'Bukber kantor'])
cek('3 acara dalam ±2 tahun ≈ 1,5× setahun', Math.round(pt.perTahun * 10) / 10, 1.5)
cek('Deal mendatang = akan datang', pt.akan, 1)
const andi = semua.find(r => r.c.id === 'andi')
cek('semua waktu ikut menghitung acara selesai tanpa tanggal (seperti Total Spending)', [andi.acara, andi.nilai], [2, 4_000_000])
cek('tanpa tanggal tidak jadi acara terakhir', andi.terakhir, '2026-08-17')
cek('jenis "Lainnya" tanpa keterangan tetap terbaca', andi.jenis.includes('Lainnya'), true)
cek('Confirmed mendatang = akan datang', andi.akan, 1)
const cici = semua.find(r => r.c.id === 'cici')
cek('Lost tidak dihitung', [cici.acara, cici.nilai, cici.total], [0, 0, 0])
cek('tanpa acara: frekuensi kosong', A.teksFrekuensiMkt(cici), '')
cek('satu baris per klien, event klien yang terhapus diabaikan', semua.length, 4)

console.log('Periode 12 bulan')
const p12 = A.barisAnalisaMkt(clients, events, nilai, '2025-12-28', HARI)
const pt12 = p12.find(r => r.c.id === 'pt')
cek('acara di luar periode tidak dihitung', [pt12.acara, pt12.nilai], [1, 10_000_000])
cek('terakhir dan frekuensi tetap dari semua waktu', [pt12.terakhir, pt12.total], ['2026-11-02', 3])
const andi12 = p12.find(r => r.c.id === 'andi')
cek('acara tanpa tanggal tidak masuk periode', andi12.acara, 1)

console.log('Frekuensi')
const sekali = A.barisAnalisaMkt([{ id: 's', nama: 'S' }], [ev('s1', 's', '2026-03-01', 'Event Done', 'Meeting', 1)], nilai, '', HARI)[0]
cek('satu acara: belum ada frekuensi', [sekali.perTahun, A.teksFrekuensiMkt(sekali)], [null, 'Baru sekali'])
cek('acara tanpa tanggal ikut total, jadi dua acara punya frekuensi', andi.perTahun, 2)
cek('dua acara dalam sebulan dihitung paling sedikit setahun', A.barisAnalisaMkt(
  [{ id: 'k', nama: 'K' }],
  [ev('k1', 'k', '2026-12-01', 'Event Done', 'Meeting', 1), ev('k2', 'k', '2026-12-20', 'Event Done', 'Meeting', 1)],
  nilai, '', HARI,
)[0].perTahun, 2)
cek('teks frekuensi memakai koma', A.teksFrekuensiMkt({ perTahun: 2.46, total: 5 }), '2,5× setahun')

console.log('Saringan')
const awal = { ...A.SARING_ANALISA_AWAL }
const ids = rows => rows.map(r => r.c.id)
cek('awal: hanya yang pernah acara selesai', ids(A.saringAnalisaMkt(semua, awal, HARI)), ['pt', 'andi'])
cek('semua klien', ids(A.saringAnalisaMkt(semua, { ...awal, acara: '' }, HARI)), ['pt', 'andi', 'cici', 'dodi'])
cek('belum ada acara selesai', ids(A.saringAnalisaMkt(semua, { ...awal, acara: 'belum' }, HARI)), ['cici', 'dodi'])
cek('minimal 3 acara', ids(A.saringAnalisaMkt(semua, { ...awal, acara: '3' }, HARI)), ['pt'])
cek('omset minimal Rp10 juta', ids(A.saringAnalisaMkt(semua, { ...awal, omset: '10000000' }, HARI)), ['pt'])
cek('jenis acara', ids(A.saringAnalisaMkt(semua, { ...awal, jenisAcara: 'Ulang tahun' }, HARI)), ['andi'])
cek('terakhir dalam 3 bulan', ids(A.saringAnalisaMkt(semua, { ...awal, terakhir: '90' }, HARI)), ['pt'])
cek('terakhir dalam 6 bulan', ids(A.saringAnalisaMkt(semua, { ...awal, terakhir: '180' }, HARI)), ['pt', 'andi'])
cek('terakhir lebih dari 12 bulan: tidak ada', ids(A.saringAnalisaMkt(semua, { ...awal, terakhir: 'lama' }, HARI)), [])
cek('yang belum pernah acara tidak lolos saringan terakhir', ids(A.saringAnalisaMkt(semua, { ...awal, acara: '', terakhir: 'lama' }, HARI)), [])
cek('frekuensi minimal 1× setahun', ids(A.saringAnalisaMkt(semua, { ...awal, frekuensi: '1' }, HARI)), ['pt', 'andi'])
cek('frekuensi minimal 2× setahun', ids(A.saringAnalisaMkt(semua, { ...awal, frekuensi: '2' }, HARI)), ['andi'])
cek('baru sekali: dihitung dari semua acara selesai', ids(A.saringAnalisaMkt(p12, { ...awal, frekuensi: 'sekali' }, HARI)), [])
cek('perusahaan saja', ids(A.saringAnalisaMkt(semua, { ...awal, jenisKlien: 'perusahaan' }, HARI)), ['pt'])
cek('perorangan saja', ids(A.saringAnalisaMkt(semua, { ...awal, jenisKlien: 'perorangan' }, HARI)), ['andi'])
cek('marketing PIC', ids(A.saringAnalisaMkt(semua, { ...awal, acara: '', pic: 'u1' }, HARI)), ['pt', 'dodi'])
cek('tanpa marketing PIC', ids(A.saringAnalisaMkt(semua, { ...awal, acara: '', pic: A.KOSONG_PIC_ANALISA }, HARI)), ['cici'])
cek('cari kode', ids(A.saringAnalisaMkt(semua, { ...awal, q: 'lm-00002' }, HARI)), ['andi'])
cek('cari PIC client', ids(A.saringAnalisaMkt(semua, { ...awal, q: 'rina' }, HARI)), ['pt'])
const kuadran = new Map([['pt', 'jaga'], ['andi', 'kembangkan'], ['cici', 'kembangkan'], ['dodi', 'rawat']])
cek('kelompok potensi: Kembangkan', ids(A.saringAnalisaMkt(semua, { ...awal, acara: '', potensi: 'kembangkan' }, HARI, kuadran)), ['andi', 'cici'])
cek('kelompok potensi bersama saringan lain', ids(A.saringAnalisaMkt(semua, { ...awal, potensi: 'kembangkan' }, HARI, kuadran)), ['andi'])
cek('tanpa peta kelompok, saringan potensi tidak menyaring', ids(A.saringAnalisaMkt(semua, { ...awal, potensi: 'jaga' }, HARI)), ['pt', 'andi'])
cek('pilihan kelompok potensi urut seperti Analitik', A.OPSI_POTENSI_ANALISA.map(o => o.value), ['', 'kembangkan', 'jaga', 'hargai', 'rawat'])
cek('jumlah saringan yang diubah', A.jumlahSaringAnalisaMkt({ ...awal, omset: '1000000', acara: '' }), 2)
cek('pilihan jenis acara dengan jumlah klien', A.opsiJenisAnalisaMkt(semua).map(o => o.label), ['Bukber (1)', 'Gathering (1)', 'Lainnya (1)', 'Ulang tahun (1)'])

console.log('Ringkasan dan Excel')
const r = A.ringkasAnalisaMkt(A.saringAnalisaMkt(semua, { ...awal, acara: '' }, HARI))
cek('ringkasan', r, { klien: 4, klienAcara: 2, acara: 5, nilai: 64_000_000, rataKlien: 32_000_000, rataAcara: 12_800_000 })
const csv = A.barisCsvAnalisaMkt([pt], id => ({ u1: 'Sari' })[id] ?? '')
cek('Excel: kepala dan satu baris', csv.length, 2)
cek('Excel: kode, PIC client, marketing PIC', [csv[1][0], csv[1][3], csv[1][4]], ['LM-00001', 'Bu Rina', 'Sari'])
cek('Excel: frekuensi berkoma', csv[1][13], '1,5')

console.log('Periode (12 bulan terakhir, per tahun, semua waktu)')
cek('12 bulan terakhir', P.rentangKlienMkt('12', HARI), { dari: '2025-12-28', sampai: HARI, label: '12 bulan terakhir' })
cek('tahun berjalan berhenti hari ini', P.rentangKlienMkt('2026', HARI), { dari: '2026-01-01', sampai: HARI, label: 'tahun 2026' })
cek('tahun yang sudah lewat sampai 31 Des', P.rentangKlienMkt('2025', HARI), { dari: '2025-01-01', sampai: '2025-12-31', label: 'tahun 2025' })
cek('semua waktu tanpa awal', P.rentangKlienMkt('semua', HARI).dari, '')
cek('12 bulan dibanding 12 bulan sebelumnya', P.pembandingKlienMkt('12', HARI), { dari: '2024-12-28', sampai: '2025-12-27', label: '12 bulan sebelumnya' })
cek('tahun berjalan dibanding tahun lalu sampai tanggal yang sama', P.pembandingKlienMkt('2026', HARI), { dari: '2025-01-01', sampai: '2025-12-28', label: '1 Jan–28 Des 2025' })
cek('tahun penuh dibanding tahun penuh sebelumnya', P.pembandingKlienMkt('2025', HARI), { dari: '2024-01-01', sampai: '2024-12-31', label: 'tahun 2024' })
cek('29 Februari dibanding 28 Februari', P.pembandingKlienMkt('2028', '2028-02-29').sampai, '2027-02-28')
cek('semua waktu tanpa pembanding', P.pembandingKlienMkt('semua', HARI), null)
cek('periode dari alamat', ['12', '3', '1', 'semua', '2025', 'th', '13', '0', '25', 7].map(P.periodeSahMkt), [true, true, true, true, true, false, false, false, false, false])
cek('3 bulan terakhir', P.rentangKlienMkt('3', HARI), { dari: '2026-09-28', sampai: HARI, label: '3 bulan terakhir' })
cek('1 bulan terakhir', P.rentangKlienMkt('1', HARI).dari, '2026-11-28')
cek('3 bulan dibanding 3 bulan sebelumnya', P.pembandingKlienMkt('3', HARI), { dari: '2026-06-28', sampai: '2026-09-27', label: '3 bulan sebelumnya' })
cek('mundur bulan ke tanggal terakhir bulan itu', [P.mundurBulanMkt('2026-03-31', 1), P.mundurBulanMkt('2028-03-31', 1), P.mundurBulanMkt('2026-01-15', 1)], ['2026-02-28', '2028-02-29', '2025-12-15'])
cek('pilihan bulan 12 sampai 1', [P.PILIHAN_BULAN_MKT.length, P.PILIHAN_BULAN_MKT[0], P.PILIHAN_BULAN_MKT.at(-1)], [12, '12', '1'])
cek('daftar tahun: yang ada datanya, terbaru dulu, selalu tahun ini', P.tahunAdaMkt(clients, events, HARI), ['2026', '2025', '2024'])
cek('perubahan persen', [P.perubahanMkt(118, 100), P.perubahanMkt(88, 100), P.perubahanMkt(5, 0)], [18, -12, null])
const th2025 = A.barisAnalisaMkt(clients, events, nilai, '2025-01-01', HARI, '2025-12-31').find(r => r.c.id === 'pt')
cek('tahun 2025 hanya menghitung acara 2025', [th2025.acara, th2025.nilai], [1, 20_000_000])
cek('tahun lalu tetap tahu yang akan datang (dari hari ini)', th2025.akan, 1)

console.log(`\n${ok} OK, ${gagal} gagal`)
if (gagal) process.exit(1)
