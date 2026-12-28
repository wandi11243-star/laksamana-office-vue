/*
 * tools/uji-stock-catat.mjs — guard for app/utils/stock-catat.ts.
 *
 *   node tools/uji-stock-catat.mjs      (Node 24+: imports the .ts directly)
 *
 * The Usage panel's rules: the stock book (opening + masuk − keluar), 0 ≠ empty,
 * unit conversion only where the ratio is certain, the recap merging families,
 * the Daily SO area/category grouping and the CSV quoting. A drift here moves
 * numbers silently on four screens (docs/migrasi/stock.md bagian F.10-12).
 */
import * as S from '../app/utils/stock-catat.ts'
import * as W from '../app/utils/wa-vendor.ts'
import * as B from '../app/utils/batch-stock.ts'
import * as N from '../app/utils/angka.ts'
import * as K from '../app/utils/pack-stock.ts'
import * as V from '../app/utils/order-vendor.ts'
import * as L from '../app/utils/vendor-tutup.ts'

let ok = 0
let gagal = 0
const cek = (nama, syarat, ket) => {
  if (syarat) {
    ok++
    console.log('  OK    ' + nama)
  }
  else {
    gagal++
    console.log('  GAGAL ' + nama + (ket !== undefined ? '  — ' + JSON.stringify(ket) : ''))
  }
}
const samakan = (nama, dapat, harap) => cek(nama, JSON.stringify(dapat) === JSON.stringify(harap), { dapat, harap })

// The product master used all over: Ayam has a smallest unit + a pack size;
// Beras has NO measure at all (legacy data), Tisu is floor-only.
const info = {
  'Ayam Fillet': { nama: 'Ayam Fillet', satuan: ['Gram', 'Kg'], kategori: 'CHILLER ITEM', area: ['Kitchen'], satuanDasar: 'Gram', isi: { Kg: 1000 } },
  'Beras': { nama: 'Beras', satuan: [], kategori: 'DRY ITEM', area: ['Kitchen'], satuanDasar: '', isi: {} },
  'Gula Pasir': { nama: 'Gula Pasir', satuan: ['Gram', 'Kg'], kategori: 'DRY ITEM', area: ['Kitchen', 'Bar'], satuanDasar: 'Gram', isi: { Kg: 1000 } },
  'Air Mineral': { nama: 'Air Mineral', satuan: ['Botol', 'Dus'], kategori: 'DRY ITEM', area: ['Bar', 'Floor'], satuanDasar: 'Botol', isi: { Dus: 24 } },
  'Tisu': { nama: 'Tisu', satuan: ['Pack'], kategori: 'OPERATIONAL', area: ['Floor'], satuanDasar: '', isi: {} },
  'Es Batu': { nama: 'Es Batu', satuan: ['Pack'], kategori: '', area: [], satuanDasar: '', isi: {} },
}

console.log('\nstock-catat: buku stok (Daily SO)')
{
  const h = S.soHitung({ opening: 10, masuk: 2, keluar: 3, fisik: 9 })
  samakan('seharusnya = opening + masuk − keluar', h.seharusnya, 9)
  samakan('selisih = fisik − seharusnya', h.selisih, 0)
  cek('hitungan lanjutan bukan "baru"', h.baru === false)

  const baru = S.soHitung({ opening: null, masuk: '', keluar: 0, fisik: 12 })
  cek('hitungan pertama tidak punya seharusnya', baru.seharusnya === null)
  cek('hitungan pertama tidak punya selisih', baru.selisih === null)
  cek('hitungan pertama ditandai baru', baru.baru === true)
  samakan('closing tetap terbaca', baru.closing, 12)

  cek('0 ≠ kosong: 0 dihitung 0', S.soAngka(0) === 0)
  cek('kosong = belum dihitung', S.soAngka('') === null)
  cek('koma dibaca desimal', S.soAngka('2,5') === 2.5)

  const entries = [
    { tanggal: '2026-10-05', tim: 'Kitchen', waktu: 'x', items: [{ item: 'Beras', fisik: 5 }] },
    { tanggal: '2026-10-06', tim: 'Kitchen', waktu: 'a', items: [{ item: 'Beras', fisik: 7 }] },
    { tanggal: '2026-10-06', tim: 'Bar', waktu: 'b', items: [{ item: 'Beras', fisik: 99 }] },
    { tanggal: '2026-10-07', tim: 'Kitchen', waktu: 'c', items: [{ item: 'Beras', fisik: 8 }] },
  ]
  cek('opening = closing terakhir tim yang sama sebelum tanggal', S.soKemarin(entries, 'Beras', '2026-10-07', 'Kitchen') === 7)
  cek('tim ALL mencocokkan tim mana pun', S.soKemarin(entries, 'Beras', '2026-10-07', 'ALL') === 99)

  const cells = [
    S.soSelisihTeks({ closing: null, baru: false, selisih: null }),
    S.soSelisihTeks({ closing: 5, baru: true, selisih: null }),
    S.soSelisihTeks({ closing: 5, baru: false, selisih: 0 }),
    S.soSelisihTeks({ closing: 5, baru: false, selisih: -2 }),
  ]
  samakan('selisih teks: —, awal, 0, −2', cells.map(c => [c.teks, c.tone]), [['—', 'neutral'], ['awal', 'warning'], ['0', 'success'], ['-2', 'error']])
}

console.log('\nstock-catat: konversi satuan')
{
  cek('Kg → Gram = ×1000', S.soKonvFam(1, 'Kg', 'Gram') === 1000)
  cek('Kg → Liter tidak sekeluarga', S.soKonvFam(1, 'Kg', 'Liter') === null)
  cek('Pcs diskrit tidak ditawar', S.soKonvFam(1, 'Pcs', 'Pack') === null)
  cek('ukuran per barang: 2 Kg → Gram', S.soKonversi(info, 2, 'Kg', 'Gram', 'Ayam Fillet') === 2000)
  cek('ukuran per barang: 1 Dus → Botol', S.soKonversi(info, 1, 'Dus', 'Botol', 'Air Mineral') === 24)
  cek('barang tanpa ukuran tetap null', S.soKonversi(info, 1, 'Dus', 'Pcs', 'Beras') === null)
  cek('Liter → ML universal', S.soKonversi(info, 0.5, 'Liter', 'ML', 'Beras') === 500)
}

console.log('\nstock-catat: keluar harian (pemakaian + waste + serah)')
{
  const out = S.soKeluarHitung({
    pemakaian: [
      { tanggal: '2026-10-07', tim: 'Kitchen', items: [{ item: 'Ayam Fillet', qty: 1500, unit: 'Gram' }, { item: 'Beras', qty: 2, unit: 'Kg' }] },
      { tanggal: '2026-10-07', tim: 'Bar', items: [{ item: 'Gula Pasir', qty: 100, unit: 'Gram' }] },
      { tanggal: '2026-10-06', tim: 'Kitchen', items: [{ item: 'Ayam Fillet', qty: 999, unit: 'Gram' }] },
    ],
    waste: [{ tanggal: '2026-10-07', tim: 'Kitchen', item: 'Ayam Fillet', qty: 0.2, unit: 'Kg' }],
    serah: [{ tanggal: '2026-10-07', tim: 'Kitchen', items: [{ item: 'Ayam Fillet', qty: 100, unit: 'Gram' }, { item: 'Air Mineral', qty: 1, unit: 'Dus' }] }],
    tanggal: '2026-10-07',
    tim: 'Kitchen',
    info,
  })
  cek('hanya tanggal+tim yang cocok (Kg→Gram + waste 0,2 Kg + serah)', out.keluar['Ayam Fillet'] === 1500 + 200 + 100)
  cek('item tim lain tidak ikut', out.keluar['Gula Pasir'] === undefined)
  cek('item tanpa satuan dijumlah apa adanya (Beras 2 Kg)', out.keluar['Beras'] === 2)
  cek('Dus pada barang berukuran dikonversi ke dasar (24 Botol)', out.keluar['Air Mineral'] === 24)
  cek('konversi berhasil → tidak ditandai campur', out.campur['Air Mineral'] === undefined)
}

console.log('\nstock-catat: rekap per bahan & total lintas bahan')
{
  const baris = [
    { item: 'Ayam Fillet', qty: 1500, unit: 'Gram' },
    { item: 'Ayam Fillet', qty: 1, unit: 'Kg' },
    { item: 'Ayam Fillet', qty: 2, unit: 'Kg', rencana: true },
    { item: 'Air Mineral', qty: 1, unit: 'Dus' },
    { item: 'Air Mineral', qty: 3, unit: 'Pcs' },
  ]
  const rekap = S.rekapBaris(info, baris)
  const ayam = rekap.find(r => r.item === 'Ayam Fillet')
  const air = rekap.find(r => r.item === 'Air Mineral' && r.unit === 'Botol')
  const airPcs = rekap.find(r => r.item === 'Air Mineral' && r.unit === 'Pcs')
  samakan('Gram+Kg digabung ke satuan terkecil barang', { total: ayam.total, selesai: ayam.selesai, rencana: ayam.rencana, unit: ayam.unit }, { total: 4500, selesai: 2500, rencana: 2000, unit: 'Gram' })
  cek('Dus dikonversi ke Botol', air !== undefined && air.total === 24)
  cek('Pcs yang tak bisa dikonversi tetap baris sendiri', airPcs !== undefined && airPcs.total === 3)

  const tot = S.totalPerSatuan([{ qty: 0.3, unit: 'Kg' }, { qty: 1000, unit: 'Gram' }, { qty: 2, unit: 'Pcs' }, { qty: 1, unit: 'Liter' }])
  samakan('keluarga berat digabung ke Kg', tot.Kg, 1.3)
  samakan('volume ke Liter', tot.Liter, 1)
  samakan('diskrit tetap Pcs', tot.Pcs, 2)
  samakan('urutan tetap: Kg, Liter, diskrit', S.urutSatuan(tot).map(([u]) => u), ['Kg', 'Liter', 'Pcs'])
  samakan('teks total untuk kartu', S.teksTotal(tot), '1,3 Kg · 1 Liter · 2 Pcs')

  const bars = S.dataBarQty(rekap)
  cek('barang dengan dua satuan tampil dua batang', bars.filter(b => b.label.startsWith('Air Mineral')).length === 2)
  cek('persen batang relatif yang terbesar', bars[0].persen === 100)
}

console.log('\nstock-catat: area & kategori Daily SO')
{
  samakan('area dinormalkan', S.soAreas(info, 'Air Mineral'), ['Bar', 'Floor'])
  samakan('area asing dibuang (jadi Umum)', S.soAreas({ X: { nama: 'X', area: ['Gudang'] } }, 'X'), [])
  cek('Floor-murni dipisah', S.soFloorMurni(info, 'Tisu') === true)
  cek('Floor+Bar BUKAN floor-murni', S.soFloorMurni(info, 'Air Mineral') === false)
  cek('item Kitchen tidak muncul untuk Bar', S.soAreaCocok(info, 'Beras', 'Bar') === false)
  cek('item Bar+Floor muncul untuk Floor', S.soAreaCocok(info, 'Air Mineral', 'Floor') === true)
  cek('admin (tim "ALL") melihat semua', S.soAreaCocok(info, 'Beras', 'ALL') === true)

  const { grup, urut } = S.soKelompok(info, Object.keys(info), 'Floor')
  cek('kelompok FLOOR · membawa judul area', urut.includes('FLOOR · OPERATIONAL'))
  cek('kategori dikenal berurutan sesuai SO_KATEGORI', urut[0] === 'DRY ITEM')
  cek('kategori tak dikenal jatuh setelah yang dikenal', urut.indexOf('FLOOR · OPERATIONAL') > urut.indexOf('DRY ITEM'))
  cek('"Belum dikategori" paling bawah', urut[urut.length - 1] === S.SO_LAIN)
  cek('grup Floor hanya berisi item Floor', grup['FLOOR · OPERATIONAL'].join() === 'Tisu')
}

console.log('\nstock-catat: CSV')
{
  const pem = S.csvPemakaian([{ tanggal: '2026-10-07', jenis: 'RND', status: 'Selesai', namaEvent: 'Uji "sambal"', tim: 'Kitchen', pic: 'K', catatan: '', items: [{ item: 'Gula', qty: 1, unit: 'Kg', note: '' }] }])
  const baris = pem.split('\n')
  cek('satu baris bahan = satu baris CSV', baris.length === 2)
  cek('kutip ganda di-escape', baris[1].includes('"Uji ""sambal"""'))
  cek('header pemakaian lengkap', baris[0].startsWith('"Tanggal","Jenis","Status",'))
  const was = S.csvWaste([{ tanggal: '2026-10-07', item: 'Tisu', qty: 1, unit: 'Pack', sebab: 'Rusak', tim: 'Floor', pic: 'F', waktu: 'x', catatan: '', adaFoto: true }])
  cek('CSV waste menulis ada foto = Ya', was.includes('"Ya"'))
  const srh = S.csvSerah([{ tanggal: '2026-10-07', tujuan: 'Kitchen', tim: 'Bar', penerima: 'P', pic: 'B', waktu: 'x', catatan: '', adaFoto: false, items: [{ item: 'Gula', qty: 2, unit: 'Kg' }] }])
  cek('CSV serah satu baris per item', srh.split('\n').length === 2 && srh.includes('"Kitchen"'))
  const opn = S.csvOpname('2026-10-07', 'Kitchen', [{ item: 'Beras', unit: '', opening: 12, masuk: null, keluar: 2, seharusnya: 10, fisik: 9, selisih: -1 }])
  cek('CSV opname menulis angka & kosong', opn.includes('"9"') && opn.includes('"-1"') && opn.includes('""'))
}

console.log('\nstock-catat: rentang bulan')
{
  samakan('Februari pendek', S.rentangBulanCatat('2026-02'), { dari: '2026-02-01', ke: '2026-02-28' })
  samakan('kabisat', S.rentangBulanCatat('2024-02'), { dari: '2024-02-01', ke: '2024-02-29' })
  cek('24 bulan pilihan, terbaru dulu', S.daftarBulanPilih().length === 24 && S.daftarBulanPilih()[0].value === S.bulanIni())
}

console.log('\nwa-vendor: pesan ke vendor')
{
  const baris = [{ item: 'Gas 3 Kg', jumlah: '1 Tabung', catatan: '' }, { item: 'Tepung', jumlah: '2 Kg', catatan: 'merek A' }]
  const isi = { vendor: 'Tegar', tgl: 'Rabu, 2 Des 2026', pic: 'Putra', baris }
  samakan('daftar bernomor, catatan di bawah barisnya', W.daftarBarang(baris), '1. Gas 3 Kg — 1 Tabung\n2. Tepung — 2 Kg\n   Catatan: merek A')
  const teks = W.susunPesan(W.TEMPLATE_GABUNG, isi)
  cek('templat gabungan terisi penuh', teks.includes('Halo Tegar,') && teks.includes('Tgl Kedatangan: Rabu, 2 Des 2026') && teks.includes('2. Tepung — 2 Kg') && !/\{\w+\}/.test(teks))
  samakan('templat tersimpan lama (per item) tetap jalan', W.susunPesan('{item} : {qty} {unit} ({note}) {x}', isi, { qty: '1', unit: 'Tabung' }), 'Gas 3 Kg : 1 Tabung (-) {x}')
  samakan('isi tidak diisi ulang', W.susunPesan('{vendor}', { ...isi, vendor: '{pic}' }), '{pic}')
  samakan('catatan "-" dianggap kosong', [W.catatanBarang(' - '), W.catatanBarang(' dingin ')], ['', 'dingin'])
  samakan('nomor 62 ditulis 08..', [W.nomorTampil('6281234567890'), W.nomorTampil('081234567890')], ['0812-3456-7890', '0812-3456-7890'])
  const t = h => h.slice(5)
  samakan('rentang diinput', [W.rentangHariInput(['2026-12-02', '2026-12-02'], t), W.rentangHariInput(['2026-12-02', '2026-12-01'], t), W.rentangHariInput(['2026-11-28', '2026-12-02', ''], t), W.rentangHariInput([''], t)], ['12-02', '1–12-02', '11-28 – 12-02', ''])
}

console.log('\nbatch-stock: judul batch, bukan kode')
{
  samakan('kosong, "-" dan kode dianggap tanpa nama', ['', '-', 'BATCH-260721-183312-725B', 'LKS-260721-183312-AYM-4'].map(B.namaOtomatis), [true, true, true, true])
  samakan('nama yang diketik dipakai apa adanya', [B.namaOtomatis('Bahan untuk ivent'), B.judulBatch({ batchName: ' Bahan untuk ivent ', tim: 'Bar' })], [false, 'Bahan untuk ivent'])
  samakan('judul pendek menurut tim', [B.judulBatch({ batchName: '', tim: 'Kitchen' }), B.judulBatch({ batchName: 'BATCH-260721-183312-725B' })], ['Belanja Kitchen', 'Belanja'])
  samakan('jam dibuat diambil apa adanya', [B.ketDibuat('2026-07-21 18:33:12').slice(-5), B.ketDibuat(''), B.ketDibuat('kemarin')], ['18.33', '', ''])
  const tanpa = B.pilihanBatch({ batchName: '', tim: 'Kitchen', tglDatang: '2026-12-03', jmlItem: 5, waktu: '2026-12-01 09:05:00' })
  cek('pilihan tanpa nama: tanggal & jumlah di judul, tanpa kode', /^Belanja Kitchen · datang .*3 Des · 5 barang$/.test(tanpa.label) && /^dibuat 1 Des 09\.05$/.test(tanpa.description) && !/BATCH/.test(tanpa.label), JSON.stringify(tanpa))
  const bernama = B.pilihanBatch({ batchName: 'Pasar Kamis', tglDatang: '2026-12-03', jmlItem: 2 })
  cek('pilihan bernama: rinciannya di bawah judul', bernama.label === 'Pasar Kamis' && /^datang .* · 2 barang$/.test(bernama.description), JSON.stringify(bernama))
}

console.log('\nbatch-stock: Bar dan Kitchen tidak tercampur')
{
  const area = { Ayam: ['Kitchen'], Beras: ['Kitchen'], Sirup: ['Bar'], Teh: ['Bar'], Gula: ['Bar', 'Kitchen'] }
  const pecah = rows => B.pecahPerTim(rows, i => area[i] ?? []).map(x => [x.tim, x.baris.map(b => b.item)])
  const r = (pic, item, tim = 'Bar') => ({ pic, item, tim })
  samakan('dua divisi dalam satu batch jadi dua bagian', pecah([r('Arif', 'Sirup'), r('Putra', 'Ayam'), r('Arif', 'Gula'), r('Putra', 'Gula')]), [['Bar', ['Sirup', 'Gula']], ['Kitchen', ['Ayam', 'Gula']]])
  samakan('satu pemesan tidak dipecah walau ada barang divisi lain', pecah([r('Arif', 'Sirup'), r('Arif', 'Teh'), r('Arif', 'Ayam')]), [['Bar', ['Sirup', 'Teh', 'Ayam']]])
  samakan('dua pemesan sedivisi tetap satu', pecah([r('Putra', 'Ayam', 'Kitchen'), r('Aditya', 'Beras', 'Kitchen')]), [['Kitchen', ['Ayam', 'Beras']]])
  samakan('batch tanpa tim memakai divisi pemesannya', pecah([r('Putra', 'Ayam', ''), r('Putra', 'Gula', '')]), [['Kitchen', ['Ayam', 'Gula']]])
  samakan('master belum dimuat: apa adanya', pecah([r('A', 'x'), r('B', 'y')]), [['Bar', ['x', 'y']]])
  samakan('gabung hanya ke batch sedivisi', [
    B.batchSetim({ tim: 'Bar' }, ['Bar']), B.batchSetim({ tim: 'Bar' }, ['Kitchen'], 'Putra'), B.batchSetim({ tim: 'Kitchen, Bar' }, ['Bar']),
    B.batchSetim({ tim: '', pic: 'Putra' }, ['Kitchen'], 'Putra'), B.batchSetim({ tim: '', pic: 'Arif' }, ['Kitchen'], 'Putra'), B.batchSetim({ tim: 'Bar' }, []),
  ], [true, false, true, true, false, true])
}

console.log('\nangka: isian jumlah gaya Indonesia')
{
  samakan('tampil titik ribuan & koma', [N.tulisAngka(15000), N.tulisAngka('1250.5'), N.tulisAngka(0), N.tulisAngka(''), N.tulisAngka(null)], ['15.000', '1.250,5', '0', '', ''])
  /** Type a string key by key, the way the field sees it. */
  const ketik = (huruf, desimal = 2) => [...huruf].reduce((a, c) => N.bacaKetik(a.teks + c, a.teks, desimal), { teks: '', nilai: '' })
  samakan('ribuan tidak jadi desimal saat terus mengetik', ketik('15000'), { teks: '15.000', nilai: '15000' })
  samakan('koma desimal', ketik('1250,5'), { teks: '1.250,5', nilai: '1250.5' })
  samakan('titik yang diketik dianggap koma', [ketik('0.5'), ketik('1250.75')], [{ teks: '0,5', nilai: '0.5' }, { teks: '1.250,75', nilai: '1250.75' }])
  samakan('koma belum selesai tetap tampil', ketik('12,'), { teks: '12,', nilai: '12' })
  samakan('huruf diabaikan, kosong tetap kosong', [N.bacaKetik('12a', '12'), N.bacaKetik('', '1')], [{ teks: '12', nilai: '12' }, { teks: '', nilai: '' }])
  samakan('tempel', [N.bacaKetik('0.25', ''), N.bacaKetik('15.000', ''), N.bacaKetik('1.250,5', '')], [{ teks: '0,25', nilai: '0.25' }, { teks: '15.000', nilai: '15000' }, { teks: '1.250,5', nilai: '1250.5' }])
  const minus = [...'-12,5'].reduce((a, c) => N.bacaKetik(a.teks + c, a.teks, 6, true), { teks: '', nilai: '' })
  samakan('minus hanya bila diizinkan', [minus, N.bacaKetik('-', '', 2, true), N.bacaKetik('-5', '', 2)], [{ teks: '-12,5', nilai: '-12.5' }, { teks: '-', nilai: '' }, { teks: '5', nilai: '5' }])
  samakan('desimal panjang resep tidak dipotong', N.bacaKetik('0,0025', '0,002', 6), { teks: '0,0025', nilai: '0.0025' })
  samakan('batas desimal & bilangan bulat', [ketik('1,2345', 3), ketik('12,5', 0)], [{ teks: '1,234', nilai: '1.234' }, { teks: '125', nilai: '125' }])
}

console.log('\ntombol − / + form order')
{
  samakan('di atas 1 per satuan, di bawah 1 per 0,1', [[5, 1], [5, -1], [1, 1], [1, -1], [0.5, -1], [0.5, 1], [0.9, 1], [2.5, -1]].map(([q, a]) => N.geserJumlah(q, a)), [6, 4, 2, 0.9, 0.4, 0.6, 1, 1.5])
  samakan('paling kecil 0,1, kosong mulai dari 0,1', [N.geserJumlah(0.1, -1), N.geserJumlah('', 1), N.geserJumlah('', -1), N.geserJumlah('1.05', -1)], [0.1, 0.1, 0.1, 0.1])
}

console.log('\npack-stock: cara barang gudang disimpan')
{
  samakan('barang tersimpan: dipack hanya bila isinya > 0', [K.muatPack({ packIsi: 500, packSatuan: 'Gram' }), K.muatPack({ packIsi: 0, packSatuan: 'ML' })], [{ packSatuan: 'Gram', dipack: true, packIsi: 500 }, { packSatuan: 'ML', dipack: false, packIsi: 0 }])
  samakan('barang baru: dipack, isi kosong, satuan tidak ditebak', K.muatPack(), { packSatuan: '', dipack: true, packIsi: 0 })
  const f = x => ({ sumber: 'ck', packSatuan: 'Gram', dipack: true, packIsi: 500, ...x })
  samakan('kirim apa adanya', K.kirimPack(f({})), { packIsi: 500, packSatuan: 'Gram' })
  samakan('curah mengirim 0 walau kotaknya masih berisi', K.kirimPack(f({ dipack: false })), { packIsi: 0, packSatuan: 'Gram' })
  samakan('barang vendor saja tidak membawa pack', K.kirimPack(f({ sumber: 'vendor' })), { packIsi: 0, packSatuan: '' })
  samakan('ditolak: tanpa satuan, Pack dipack, isi kosong', [f({ packSatuan: '' }), f({ packSatuan: 'Pack' }), f({ packIsi: 0 })].map(x => K.periksaPack(x)?.judul), ['Satuan simpan stok kosong', 'Satuan simpan Pack', 'Isi pack kosong'])
  samakan('lolos: lengkap, curah per Pack, vendor saja', [f({}), f({ packSatuan: 'Pack', dipack: false }), f({ sumber: 'vendor', packSatuan: '' })].map(x => K.periksaPack(x)), [null, null, null])
  // opening and saving a stored product must not change how it is stored
  const bolakBalik = [{ packIsi: 500, packSatuan: 'Gram' }, { packIsi: 0, packSatuan: 'Pcs' }, { packIsi: 2.5, packSatuan: 'Kg' }]
  samakan('buka lalu simpan tidak mengubah data', bolakBalik.map(p => K.kirimPack({ sumber: 'both', ...K.muatPack(p) })), bolakBalik)
}

// --- Monitor Order › Order pop-up ---
{
  const o = x => ({ nomorOrder: 'A', item: 'Ayam', qty: 8, unit: 'Kg', tglDatang: '2026-12-30', note: '-', ...x })
  const wa = x => ({ id: 'WA1', status: 'terkirim', vendor: 'Toko A', qty: 5, dasar: 0, unit: 'Kg', at: '2026-12-29 09:15:00', ...x })
  const b = x => V.barisOrderVendor(o(x), 'Toko A', '2026-12-29')
  samakan('baris baru: ikut, jumlah utuh, catatan "-" kosong', [b({}).ikut, b({}).qty, b({}).catatan, b({}).ket], [true, 8, '', ''])
  samakan('ditambah dapur: hanya tambahannya', [b({ kirimWa: wa({}) }).qty, b({ kirimWa: wa({}) }).ikut], [3, true])
  samakan('dikembalikan dari arsip: utuh, tidak ikut dulu', [b({ kirimWa: wa({ qty: 8 }) }).qty, b({ kirimWa: wa({ qty: 8 }) }).ikut], [8, false])
  samakan('tidak pasti: tidak ikut, bagian lama tetap dihitung', [b({ kirimWa: wa({ status: 'ragu', qty: 8, dasar: 5 }) }).qty, b({ kirimWa: wa({ status: 'ragu', qty: 8 }) }).ragu, b({ kirimWa: wa({ status: 'mengirim' }) }).ikut], [3, 'WA1', false])
  samakan('satuan berubah: dihitung dari awal', V.sudahDiorder(o({ kirimWa: wa({ unit: 'Pack' }) })), 0)
  samakan('tanggal lewat: tidak ikut', b({ tglDatang: '2026-12-28' }).ikut, false)
  samakan('kurang vendor / jumlah', [{ vendor: '', qty: 1 }, { vendor: 'A', qty: '' }, { vendor: 'A', qty: '0' }, { vendor: 'A', qty: '1.5' }].map(V.kurangBaris), ['Pilih vendornya', 'Isi jumlahnya', 'Isi jumlahnya', ''])
  const p = V.pesanPerVendor([b({}), { ...b({}), vendor: 'Toko B' }, { ...b({}), tgl: '2026-12-29' }, b({}), { ...b({}), ikut: false }])
  samakan('satu pesan per vendor per tanggal, terdekat dulu', p.map(x => [x.vendor, x.tgl, x.baris.length]), [['Toko A', '2026-12-29', 1], ['Toko A', '2026-12-30', 2], ['Toko B', '2026-12-30', 1]])
  const ayam = { ...b({}), nomor: '1', vendor: 'Toko A' }
  const cabe = { ...b({}), nomor: '2', vendor: 'Toko A' }
  const es = { ...b({}), nomor: '3', vendor: 'Toko A' }
  const kenal = { 'Toko A': 1, 'Toko B': 1, 'Toko C': 1, 'Toko D': 1 }
  samakan('pilihan vendor: utama lalu alternatif yang masih ada', [V.vendorTerdaftar('Toko A', ['Toko C', 'Hilang', 'Toko A'], kenal), V.vendorTerdaftar('', [], kenal)], [['Toko A', 'Toko C'], []])
  const punya = { 1: ['Toko A', 'Toko B'], 2: ['Toko A', 'Toko B', 'Toko C'], 3: ['Toko A'] }
  const g = V.kelompokVendor([ayam, cabe, es])[0]
  samakan('pindah satu kelompok: hanya vendor milik barangnya, terbanyak dulu', V.tujuanKelompok(g, x => punya[x.nomor], Object.keys(kenal)), [{ vendor: 'Toko B', jumlah: 2 }, { vendor: 'Toko C', jumlah: 1 }])
  samakan('barang tanpa vendor terdaftar boleh ke mana saja', V.tujuanKelompok(g, x => x.nomor === '3' ? [] : punya[x.nomor], Object.keys(kenal)), [{ vendor: 'Toko B', jumlah: 3 }, { vendor: 'Toko C', jumlah: 2 }, { vendor: 'Toko D', jumlah: 1 }])
}

// Closed days of a vendor against the arrival date (28 Dec 2026 is a Monday).
{
  const v = { A: { nama: 'A', tutupHari: [0] }, B: { nama: 'B', tutupHari: '0,6' }, C: { nama: 'C' } }
  samakan('tutup hari Minggu', ['A', 'B', 'C'].map(n => L.vendorTutupTgl(v[n], '2026-12-27')), [true, true, false])
  samakan('Senin semua buka, tanggal kosong tidak menuduh tutup', [L.vendorTutupTgl(v.A, '2026-12-28'), L.vendorTutupTgl(v.A, ''), L.vendorTutupTgl(undefined, '2026-12-27')], [false, false, false])
  samakan('saran: hanya yang buka dan terdaftar', L.vendorBuka(v, 'A', ['B', 'Hilang', 'C'], '2026-12-27'), ['C'])
  samakan('saran: vendor utama dulu kalau buka', L.vendorBuka(v, 'A', ['C'], '2026-12-28'), ['A', 'C'])
  samakan('tanpa pengganti', L.vendorBuka(v, 'A', undefined, '2026-12-27'), [])
  samakan('nama hari', [L.namaHariTgl('2026-12-27'), L.namaHariTgl('')], ['Minggu', 'hari itu'])
}

console.log('\n' + (gagal ? 'GAGAL ' + gagal : 'SEMUA OK') + ' — ' + ok + ' cek\n')
process.exit(gagal ? 1 : 0)
