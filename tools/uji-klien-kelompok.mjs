/*
 * tools/uji-klien-kelompok.mjs — guard for app/utils/klien-kelompok.ts (Database Klien › Perusahaan and
 * Kategori & event) and app/utils/klien-analitik.ts (Analitik and the potential score).
 *
 *   node tools/uji-klien-kelompok.mjs      (Node 24: imports the .ts directly)
 *
 * What fails SILENTLY here: two spellings of one company counted as two, a company's total missing a contact's
 * events, an inquiry counted as attendance, and a score that does not match its reasons.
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

const K = await import('../app/utils/klien-kelompok.ts')
const A = await import('../app/utils/klien-analitik.ts')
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
const nilai = () => 1000

const clients = [
  { id: 'a', nama: 'Ani', perusahaan: 'PT Maju', industri: 'BUMN', source: 'Instagram', createdAt: '2026-12-01', izinWa: 'ya' },
  { id: 'b', nama: 'Budi', perusahaan: 'Maju', industri: 'BUMN', createdAt: '2026-05-01' },
  { id: 'c', nama: 'Cici', perusahaan: 'PT Maju', acaraRutin: 'Bukber, Natal', createdAt: '2025-01-01', source: 'Instagram' },
  { id: 'd', nama: 'Dodi', perusahaan: 'Perorangan', acaraRutin: 'natal' },
]
const events = [
  ev('a', 'Gathering', '2026-03-01'),
  ev('b', 'Corporate Event', '2026-12-01'),
  ev('d', 'Lainnya', '2026-11-01', 'Event Done', { nama: 'Nobar Boxing', detail: { jenisLain: 'Nobar' } }),
  ev('a', 'Wedding', '2027-05-01', 'Lead', { nama: 'Boxing night' }),
  ev('c', 'Wedding', '2024-01-01'),
  ev('zz', 'Wedding', '2026-01-01'),
]

// ---- perusahaan ----
{
  const p = K.perusahaanKlienMkt(clients, events, st, L.ATURAN_TINGKAT_BAWAAN, HARI, nilai)
  cek('"PT Maju" dan "Maju" satu perusahaan, "Perorangan" bukan perusahaan', p.map(x => [x.nama, x.anggota.length, x.ejaan]), [['PT Maju', 3, ['Maju']]])
  cek('total semua kontak', [p[0].nEvent, p[0].nilai], [3, 3000])
  cek('keaktifan perusahaan dari semua kontak', [p[0].ringkas.keaktifan, p[0].ringkas.terakhir, p[0].ringkas.n12], ['aktif', '2026-12-01', 2])
}

// ---- kategori ----
{
  cek('jenis "Lainnya" memakai yang diketik', K.jenisEventKlienMkt(events[2]), 'Nobar')
  const j = K.kategoriJenisMkt(clients, events, nilai)
  cek('penawaran dan klien yang sudah dihapus tidak dihitung', j.map(x => [x.label, x.klien, x.event]), [['Corporate Event', 1, 1], ['Gathering', 1, 1], ['Nobar', 1, 1], ['Wedding', 1, 1]])
  cek('dengan penawaran', K.kategoriJenisMkt(clients, events, nilai, true)[0].label, 'Wedding')
  const cari = q => K.pesertaMkt(clients, events, e => K.cocokCariAcaraMkt(e, q), nilai).map(x => x.c.id)
  cek('cari "boxing": hanya yang jadi datang', cari('BOXING'), ['d'])
  cek('semua kata harus ada', [cari('nobar boxing'), cari('boxing wedding'), cari('  ')], [['d'], [], []])
  const hobi = [...clients, { id: 'h', nama: 'Hana', acaraRutin: 'Boxing, Natal' }]
  const lengkap = q => K.cariPesertaMkt(hobi, events, q, nilai).map(x => [x.c.id, x.kali > 0, x.rutin])
  cek('cari: yang punya event dulu, lalu yang hanya acara rutin', lengkap('boxing'), [['d', true, []], ['h', false, ['Boxing']]])
  cek('cari kosong tidak mengembalikan siapa pun', lengkap('  '), [])
  cek('acara rutin tanpa peduli huruf besar', K.kategoriAcaraRutinMkt(clients).map(x => [x.label, x.anggota.map(c => c.id)]), [['Natal', ['c', 'd']], ['Bukber', ['c']]])
}

// ---- analitik ----
{
  const bln = A.perBulanMkt(clients, events, nilai, HARI)
  cek('12 bulan, berakhir bulan ini', [bln.length, bln[0].bulan, bln[11].bulan], [12, '2026-01', '2026-12'])
  cek('Desember: satu event, satu klien baru', [bln[11].event, bln[11].nilai, bln[11].klienBaru], [1, 1000, 1])
  const semua = A.analitikKlienMkt(clients, events, [], nilai, '', HARI)
  cek('semua waktu', [semua.event, semua.nilai, semua.klienEvent, semua.pernah, semua.berulang], [4, 4000, 4, 4, 0])
  const tahun = A.analitikKlienMkt(clients, events, [], nilai, '2026-01-01', HARI)
  cek('periode membuang event lama', [tahun.event, tahun.klienEvent], [3, 3])
  cek('sumber: hanya klien yang masuk di periode itu', tahun.sumber.map(x => [x.sumber, x.klien, x.pernahEvent]), [['Belum diisi', 1, 1], ['Instagram', 1, 1]])
  const e = ev('a', 'Wedding', '2027-01-01', 'Lost', { nama: 'Nikah' })
  const lost = A.analitikKlienMkt(clients, [e], [{ eventId: e.id, hasil: 'Lost', at: '2026-12-02T01:00:00Z', note: 'Harga' }], nilai, '2026-01-01', HARI).lost
  cek('Lost dengan catatannya', lost.map(x => [x.c.id, x.tgl, x.catatan]), [['a', '2026-12-02', 'Harga']])
}

// ---- potensi ----
{
  const s = A.POTENSI_BAWAAN
  const c = [{ id: 'x', nama: 'X', perusahaan: 'PT Y', izinWa: 'ya', paxBiasa: 40 }, { id: 'y', nama: 'Y' }]
  const es = [ev('x', 'Gathering', '2026-12-01'), ev('x', 'Wedding', '2026-11-01'), ev('y', 'Birthday', '2026-01-01')]
  const r = A.potensiSemuaMkt(c, es, s, e2 => (e2.clientId === 'x' ? 500 : 9000), HARI)
  const x = r.daftar.find(k => k.c.id === 'x')
  cek('skor = jumlah poin yang punya alasan', [x.skor, x.alasan.length], [100, 5])
  cek('belanja teratas 10%', [r.batas, r.daftar.find(k => k.c.id === 'y').kuadran, x.kuadran], [9000, 'hargai', 'kembangkan'])
  cek('tanpa belanja tidak ada yang "tinggi"', A.potensiSemuaMkt(c, [], s, nilai, HARI).daftar.map(k => k.kuadran), ['kembangkan', 'rawat'])
  cek('setelan rusak kembali ke bawaan, 0 tetap 0', A.bacaPotensiMkt({ perusahaan: 0, ambang: 0, naik: 'x', izin: null, ragam: 200 }), { ...s, perusahaan: 0 })
  cek('batas yang tak mungkin dicapai ditolak', A.salahPotensiMkt({ ...s, ambang: 100, izin: 0 }) !== '', true)
  cek('bawaan sah', A.salahPotensiMkt(s), '')
}

console.log(`\nuji-klien-kelompok: OK ${ok}, GAGAL ${gagal}`)
process.exit(gagal ? 1 : 0)
