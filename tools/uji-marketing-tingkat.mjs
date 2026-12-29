/*
 * tools/uji-marketing-tingkat.mjs — guard for app/utils/marketing-tingkat.ts (Database Klien: a client's level
 * VIP / Loyal / Regular / Baru and activity Aktif / Mulai jarang / Klien tidur).
 *
 *   node tools/uji-marketing-tingkat.mjs      (Node 24: imports the .ts directly)
 *
 * What fails SILENTLY here: a stored empty limit that turns every client into a VIP, an old or unfinished event
 * counted as this year's, and a client with a booking called "tidur".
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

const T = await import('../app/utils/marketing-tingkat.ts')
const M = await import('../app/utils/marketing.ts')
const U = await import('../app/utils/marketing-uang.ts')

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

const B = T.ATURAN_TINGKAT_BAWAAN
/** Fixed example limits for the rules below, so changing the defaults does not move every case. */
const A = { vip: { n: 10, nilai: 10_000_000 }, loyal: { n: 5, nilai: 3_000_000 }, regular: { n: 2 }, aktif: 60, tidur: 120 }

console.log('\ntingkat: batas yang tersimpan')
cek('angka bawaan yang dipilih pemilik', B, { vip: { n: 10, nilai: 50_000_000 }, loyal: { n: 5, nilai: 3_000_000 }, regular: { n: 2 }, aktif: 180, tidur: 365 })
cek('belum pernah disimpan = angka bawaan', T.bacaAturanTingkatMkt(undefined), B)
cek('isian rusak = angka bawaan', T.bacaAturanTingkatMkt('abc'), B)
cek('kosong per angka = bawaan, bukan 0', T.bacaAturanTingkatMkt({ vip: { n: '', nilai: null } }).vip, B.vip)
cek('angka dari server dipakai', T.bacaAturanTingkatMkt({ vip: { n: 4, nilai: '50000000' }, aktif: 180, tidur: 365 }),
  { ...B, vip: { n: 4, nilai: 50_000_000 } })
cek('0 tetap 0 (syarat dimatikan)', T.bacaAturanTingkatMkt({ vip: { n: 0, nilai: 20_000_000 } }).vip, { n: 0, nilai: 20_000_000 })
cek('batas hari 0 atau minus = bawaan', [T.bacaAturanTingkatMkt({ aktif: 0, tidur: -5 }).aktif, T.bacaAturanTingkatMkt({ aktif: 0, tidur: -5 }).tidur], [180, 365])
cek('tidur tidak pernah lebih pendek dari aktif', T.bacaAturanTingkatMkt({ aktif: 200, tidur: 90 }).tidur, 200)

console.log('\ntingkat: cek isian form')
cek('bawaan lolos', [T.salahAturanTingkatMkt(B), T.salahAturanTingkatMkt(A)], ['', ''])
cek('tidur harus lebih lama dari aktif', T.salahAturanTingkatMkt({ ...A, tidur: 60 }) !== '', true)
cek('aktif minimal 1', T.salahAturanTingkatMkt({ ...A, aktif: 0 }) !== '', true)
cek('VIP tanpa syarat ditolak', T.salahAturanTingkatMkt({ ...A, vip: { n: 0, nilai: 0 } }) !== '', true)
cek('Loyal di atas VIP ditolak', T.salahAturanTingkatMkt({ ...A, loyal: { n: 11, nilai: 3_000_000 } }) !== '', true)
cek('belanja Loyal di atas VIP ditolak', T.salahAturanTingkatMkt({ ...A, loyal: { n: 5, nilai: 11_000_000 } }) !== '', true)
cek('Regular di atas Loyal ditolak', T.salahAturanTingkatMkt({ ...A, regular: { n: 6 } }) !== '', true)
cek('satu syarat saja boleh', T.salahAturanTingkatMkt({ ...A, vip: { n: 0, nilai: 50_000_000 } }), '')

console.log('\ntingkat: VIP / Loyal / Regular / Baru')
cek('VIP lewat jumlah event', T.tingkatMkt(10, 0, A), 'vip')
cek('VIP lewat belanja, pas di batas', T.tingkatMkt(1, 10_000_000, A), 'vip')
cek('Loyal lewat belanja', T.tingkatMkt(1, 9_999_999, A), 'loyal')
cek('Loyal lewat event', T.tingkatMkt(5, 0, A), 'loyal')
cek('Regular dari 2 event', T.tingkatMkt(2, 0, A), 'regular')
cek('Baru', [T.tingkatMkt(1, 0, A), T.tingkatMkt(0, 0, A)], ['baru', 'baru'])
cek('syarat 0 tidak membuat semua VIP', T.tingkatMkt(0, 0, { ...A, vip: { n: 0, nilai: 0 }, loyal: { n: 0, nilai: 0 }, regular: { n: 0 } }), 'baru')

console.log('\ntingkat: dari event klien')
const st = { ...M.SETTING_MKT_BAWAAN }
const hari = '2026-12-25'
const ev = (id, clientId, tanggal, status, extra = {}) => ({ id, clientId, nama: id, tanggal, status, detail: { sewaVenue: 2_000_000 }, ...extra })
const grand = U.eventFinance(ev('x', 'c', hari, 'Event Done'), st).grand
cek('event contoh punya nilai', grand > 0, true)

const r = es => T.ringkasKlienMkt(es, st, A, hari)
cek('tanpa event', [r([]).tingkat, r([]).keaktifan, r([]).terakhir, r([]).hariSejak], ['baru', 'belum', '', null])
cek('2 event selesai setahun ini', [r([ev('a', 'c', '2026-11-01', 'Event Done'), ev('b', 'c', '2026-12-01', 'Event Done')]).n12,
  r([ev('a', 'c', '2026-11-01', 'Event Done'), ev('b', 'c', '2026-12-01', 'Event Done')]).nilai12], [2, grand * 2])
cek('tepat 365 hari masih dihitung, 366 tidak', [r([ev('a', 'c', '2025-12-25', 'Event Done')]).n12, r([ev('a', 'c', '2025-12-24', 'Event Done')]).n12], [1, 0])
cek('event lama tetap tanggal terakhir datang', r([ev('a', 'c', '2024-01-01', 'Event Done')]).terakhir, '2024-01-01')
cek('Lead / Quotation / Lost tidak dihitung', (({ n12, keaktifan }) => [n12, keaktifan])(r(['Lead', 'Follow Up', 'Quotation', 'Lost'].map((s, i) => ev(`e${i}`, 'c', '2026-12-01', s)))), [0, 'belum'])
cek('Deal yang sudah lewat: datang, tapi belum menambah tingkat', (({ n12, terakhir, keaktifan }) => [n12, terakhir, keaktifan])(r([ev('a', 'c', '2026-12-20', 'Deal')])), [0, '2026-12-20', 'aktif'])
cek('event tanpa tanggal dilewati', r([ev('a', 'c', '', 'Event Done')]).n12, 0)
cek('acara dua hari yang sedang jalan = hari ini', r([ev('a', 'c', '2026-12-24', 'Deal', { tanggalSelesai: '2026-12-26' })]).hariSejak, 0)
cek('Event Done bertanggal depan dihitung, bukan "belum pernah"', (({ n12, hariSejak }) => [n12, hariSejak])(r([ev('a', 'c', '2027-01-10', 'Event Done')])), [1, 0])
cek('booking mendatang = Aktif walau lama tidak datang', (({ berikut, keaktifan }) => [berikut, keaktifan])(r([
  ev('a', 'c', '2025-01-01', 'Event Done'), ev('b', 'c', '2027-03-01', 'Confirmed'), ev('c2', 'c', '2027-01-05', 'Deal')])), ['2027-01-05', 'aktif'])

console.log('\ntingkat: keaktifan menurut hari sejak terakhir datang')
const lalu = n => new Date(Date.parse(hari) - n * 86_400_000).toISOString().slice(0, 10)
cek('60 hari Aktif, 61 Mulai jarang', [r([ev('a', 'c', lalu(60), 'Event Done')]).keaktifan, r([ev('a', 'c', lalu(61), 'Event Done')]).keaktifan], ['aktif', 'jarang'])
cek('120 hari Mulai jarang, 121 Klien tidur', [r([ev('a', 'c', lalu(120), 'Event Done')]).keaktifan, r([ev('a', 'c', lalu(121), 'Event Done')]).keaktifan], ['jarang', 'tidur'])
cek('batas yang diubah dipakai', T.ringkasKlienMkt([ev('a', 'c', lalu(121), 'Event Done')], st, { ...A, aktif: 180, tidur: 365 }, hari).keaktifan, 'aktif')

console.log('\ntingkat: semua klien sekaligus & saringan')
const per = T.ringkasPerKlienMkt([ev('a', 'c1', '2026-12-01', 'Event Done'), ev('b', 'c2', '2025-01-01', 'Event Done'), ev('c3', 'c1', '2026-12-02', 'Event Done')], st, A, hari)
cek('dikelompokkan per klien', [per('c1').n12, per('c2').keaktifan, per('tidakada').keaktifan], [2, 'tidur', 'belum'])
cek('pilihan tingkat berjumlah', T.opsiSaringTingkatMkt(['c1', 'c2', 'c9'], per).map(o => o.label), ['Semua tingkat', 'VIP (0)', 'Loyal (1)', 'Regular (0)', 'Baru (2)'])
cek('pilihan keaktifan berjumlah', T.opsiSaringKeaktifanMkt(['c1', 'c2', 'c9'], per).map(o => o.label), ['Semua keaktifan', 'Aktif (1)', 'Mulai jarang (0)', 'Klien tidur (1)', 'Belum pernah event (1)'])

console.log('\ntingkat: kalimat')
cek('syarat menyebut yang dipakai saja', [T.syaratTingkatMkt({ ...A, vip: { n: 0, nilai: 50_000_000 } }, 'vip').replace(/\u00A0/g, ' '), T.syaratTingkatMkt(A, 'regular')], ['belanja Rp 50.000.000', '2 event'])
cek('alasan tanpa event', T.alasanTingkatMkt(r([])), 'Belum ada event selesai dalam 12 bulan')

const tgl = d => d
cek('keterangan: terakhir datang', T.ketKeaktifanMkt(r([ev('a', 'c', lalu(10), 'Event Done')]), tgl), `Terakhir datang ${lalu(10)} · 10 hari lalu`)
cek('keterangan: hari ini', T.ketKeaktifanMkt(r([ev('a', 'c', hari, 'Event Done')]), tgl), `Terakhir datang ${hari} · hari ini`)
cek('keterangan: event berikutnya disebut dulu', T.ketKeaktifanMkt(r([ev('a', 'c', '2027-01-05', 'Deal')]), tgl), 'Event berikutnya 2027-01-05')
cek('keterangan: belum ada', T.ketKeaktifanMkt(r([]), tgl), 'Belum ada event yang jadi')

console.log('\ntingkat: Export lalu Import Excel')
const klien = [{ id: 'c1', nama: 'Budi', hp: '081200000001', updatedAt: 1 }]
const kepala = M.KOLOM_CSV_CLIENT.map(k => k.k)
cek('ada kolom Tingkat dan Keaktifan', ['Tingkat', 'Keaktifan'].map(k => kepala.includes(k)), [true, true])
const isi = M.KOLOM_CSV_CLIENT.map(k => ({ 'ID': 'c1', 'Nama': 'Budi', 'No HP': '081200000001', 'Tingkat': 'VIP', 'Keaktifan': 'Klien tidur' }[k.k] ?? (k.b === 'hp' ? '081200000001' : '')))
const rencana = M.rencanaImporClient([kepala, isi], klien, [], '')
cek('kolom itu tidak pernah disimpan ke klien', [rencana.baru.length, rencana.ubah.length, rencana.sama.length], [0, 0, 1])

console.log(`\n${ok} OK, ${gagal} gagal`)
process.exit(gagal ? 1 : 0)
