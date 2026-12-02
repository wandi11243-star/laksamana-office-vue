# Rencana revisi modul Stock (2 Des 2026)

Disusun dengan Opus; **dieksekusi dengan Sonnet, satu tahap per sesi** (berhenti dan lapor
tiap tahap, demi hemat token). Hanya `laksamana-office-vue`; **tidak ada perubahan API**.
`nuxt.config.ts` adalah perubahan lokal: jangan di-commit, jangan dibuang.

Aturan tiap tahap:
- Baca dulu `.agents/skills/laksamana-office-vue-change/SKILL.md` dan `DESIGN.md`.
- Sebelum selesai: `npx eslint . --ignore-pattern nuxt.config.ts`, `npm run typecheck`,
  dan uji yang disebut di tahapnya.
- Cek di browser 1366px dan 390px (dev server menunjuk API **dev**, bukan production).
- Commit & merge lewat GPT Luna (skill `commit-merge`), hanya saat user minta.

## Status

- Tahap 1: selesai di kode (lint berkas terkait, uji:stock-catat 63 cek, build lolos; belum dicek di browser, belum di-commit).
- Tahap 2: selesai di kode (uji:stock-catat 69 cek, build lolos; belum dicek di browser, belum di-commit). Judul batch juga dipakai di Monitor Order dan Check-in.
- Tahap 3: selesai di kode (uji:stock-catat 77 cek, build lolos; belum dicek di browser, belum di-commit). Harga tidak ada di halaman ini, jadi AppNominal tidak dipakai.
- Bug isi pack: diperbaiki (`utils/pack-stock.ts`, aturan form lama). Form kini punya "Satuan simpan stok gudang" (`packSatuan`) dan "Dipack / Curah". Belum diuji simpan ke server.
- Tahap 4: selesai di kode, dengan asumsi A5 (user minta langsung lanjut). uji:stock-catat 87 cek, uji:stock-hpp 39 cek, build lolos; belum dicek di browser, belum di-commit.
- Sisa di luar rencana: 13 error typecheck dan lint di berkas BD sudah ada sebelumnya; uji:stock-forecast gagal karena app/utils/stock-forecast.ts tidak ada.

## Permintaan user (asli)

1. Tampilan kirim ke vendor lebih rapi.
2. Di bagian gabung vendor ada keterangan "input kapan" juga.
3. Nama batch jangan kode, cukup judul. Batch yang bisa digabung hanya yang belum diproses
   dan belum diarsip; yang sudah diarsip tidak muncul.
4. Rubah tampilan Database & Vendor (isian), detail vendor dan bahan baku terlalu kecil,
   format angka `0.000`.
5. Daftar Resep, Bahan & Harga, Barang Floor, Pemakaian & Selisih.

**Asumsi yang perlu dikonfirmasi user** (eksekusi boleh jalan dengan asumsi ini):
- A2: "input kapan" = **waktu order diinput/submit** tiap baris (bukan tanggal kedatangan,
  yang sudah tampil di judul grup).
- A4: "format 0.000" = **pemisah ribuan titik** gaya Indonesia (`15.000`, `1.250,5`), di
  tabel maupun di kotak isian.
- A5: poin 5 kalimatnya terpotong; diasumsikan **perlakuan sama dengan poin 4** (format
  angka + detail/isian lebih lega). Kalau maksudnya lain, tahap 4 ditunda.

---

## Tahap 1 — Monitor Order: draf chat vendor & gabung per vendor (poin 1, 2)

File: `app/pages/stock/purchasing/dashboard.vue`.

**1a. Isi pesan WhatsApp lebih rapi** (`TEMPLATE_ITEM`, `TEMPLATE_GABUNG`, `drafItem`,
`drafGabung`, baris 24-26 dan ~322-357):
- Tanggal kedatangan ditulis `Rabu, 2 Des 2026`, bukan `2026-12-02`.
- Daftar barang bernomor: `1. Gas 3 Kg — 1 Tabung`; catatan per barang (`o.note`) di
  bawahnya kalau ada.
- Satu baris kosong sebelum penutup ("Mohon dikonfirmasi…"); judul bagian tebal gaya WA
  (`*INFO PESANAN*`, `*RINCIAN BARANG*`).
- Cek dulu tab **Database › Format chat**: kalau templat di sana tersimpan di server,
  pakai templat itu dan template hardcoded jadi cadangan. Kalau tidak tersimpan, cukup
  rapikan konstanta.

**1b. Sheet "Draf chat vendor" lebih rapi** (~baris 1057-1079):
- Kepala: nama vendor + nomor WA (format `0812-3456-7890`).
- Kotak ringkas: Tanggal datang, PIC, jumlah barang.
- Daftar barang sebagai tabel kecil (Barang, Jumlah) — bukan teks mentah.
- Pratinjau pesan dalam "gelembung chat" (latar `bg-muted`, sudut membulat, `whitespace-pre-wrap`),
  bisa dilipat.
- Tombol: **Salin teks** (clipboard + toast), Tutup, **Buka WhatsApp** (utama, `color="success"`).
- Simpan data terstruktur di ref (mis. `wa = { vendor, no, tgl, pic, baris[], teks, link }`)
  supaya sheet tidak mem-parse teks.

**1c. Gabung per vendor tampilkan waktu input** (~baris 847-915):
- Tiap baris barang: tambah `Diinput {labelSubmit(o.timestamp)}` (fungsi sudah ada, baris 71)
  di samping PIC. Di HP turun ke baris kedua dengan `text-xs text-muted`.
- Deskripsi grup: `Datang Rab, 2 Des · 2 barang · diinput 1–2 Des` (rentang dari timestamp
  terlama s.d. terbaru).

Uji: `npm run uji:stock-catat`. Browser: buka Monitor Order › Gabung per vendor, tekan
Kirim chat borongan dan Kirim draf WhatsApp per item.

---

## Tahap 2 — Form Order: pilihan batch (poin 3)

File: `app/pages/stock/ordering/order.vue`, `app/composables/useStock.ts`,
util baru `app/utils/batch-stock.ts`, dan pemakai nama batch di
`app/pages/stock/purchasing/dashboard.vue`.

- **Hanya batch terbuka**: `batchGabung` (order.vue:127) tambah filter `!b.terarsip`.
  API (`StockOrders::batches`) sudah membuang batch yang barangnya sudah datang
  (`jml_datang = 0`) dan mengirim `terarsip`; jadi cukup di frontend.
- **Perbaiki tipe**: `BatchGabung.jumlah` (useStock.ts:348) salah nama; API mengirim
  `jmlItem` (juga `tim`, `pic`). Sesuaikan tipenya.
- **Judul, bukan kode**: util `judulBatch(b)`:
  - nama batch yang diketik orang (bukan pola `^BATCH-\d{6}-\d{6}-`) dipakai apa adanya;
  - nama otomatis diganti `Belanja {tim} · datang Kam, 3 Des · 5 barang`
    (tim/jumlah dibuang kalau kosong); keterangan kecil `dibuat 21 Jul 18.33`.
  - Dipakai di: daftar pilihan (order.vue:568, hapus label "(arsip)"), pesan sukses
    (order.vue:508), dan judul kelompok per PO di Monitor Order (dashboard.vue:212).
- Kalau tidak ada batch terbuka: tombol "Gabung batch" nonaktif dengan keterangan
  "Belum ada batch terbuka", dan pilihan otomatis kembali ke **Batch baru**.
- Kotak "Nama batch" di Batch baru: placeholder `Judul batch, mis. Belanja pasar Kamis`.

Uji: `npm run uji:stock-catat` + tes kecil `judulBatch` di `tools/uji-stock-catat.mjs`.
Browser: Form Order › Kirim › Konfirmasi Pesanan › Gabung batch.

---

## Tahap 3 — Database & Vendor (poin 4)

File: `app/pages/stock/purchasing/database.vue`, komponen baru `app/components/AppAngka.vue`.

- **Komponen `AppAngka`** (pola `AppNominal`, tanpa "Rp"): menampilkan `1.250,5` saat
  mengetik, mengirim angka polos ke parent, boleh desimal (prop `desimal`, default 2).
  Catat di `DESIGN.md` di samping `AppNominal`.
- **Isian**: semua `type="number"` → `AppAngka` (qty/isi pack) atau `AppNominal` (harga).
  Nomor WA dan no. rekening tetap teks, tapi hanya digit.
- **Sheet lebih besar**: "Ubah vendor" dan "Tambah/ubah bahan baku" pakai `lebar="sedang"`
  (bahan baku `lebar="besar"` kalau isiannya banyak); isian dua kolom di desktop
  (`grid gap-4 sm:grid-cols-2`), dikelompokkan dengan `AppSectionTitle`
  (Identitas · Pembayaran · Jadwal untuk vendor; Identitas · Satuan · Vendor · Daily SO
  untuk bahan baku). Tombol Simpan tetap di kaki sheet.
- **Tabel/kartu**: angka di daftar vendor & bahan baku memakai `fmtQty` / `fmtRp`
  (`id-ID`), tidak ada angka mentah `15000` atau `0.5`.
- "Atur distribusi produk" (database.vue ~872): input jumlah → `AppAngka`.

Uji: `npm run uji:stock-catat`. Browser: buka/tambah vendor, buka/tambah bahan baku,
cek 390px (sheet jadi drawer penuh).

---

## Tahap 4 — HPP: Daftar Resep, Bahan & Harga, Barang Floor, Pemakaian & Selisih (poin 5)

File: `app/pages/stock/hpp/{resep,bahan,floor,pakai}.vue` (+ `app/utils/stock-hpp.ts`
bila format dibuat di sana).

Jalankan **hanya kalau asumsi A5 dikonfirmasi**. Perlakuan sama dengan tahap 3:
- Semua `type="number"` → `AppAngka` / `AppNominal` (resep 4, bahan 2, floor 2, pakai 2).
- Tampilan angka lewat `fmtQty`/`fmtRp`; hapus `toFixed`/`String(...)` yang menulis angka
  mentah (resep 1, bahan 5, floor 1, pakai 2 tempat).
- Sheet detail: resep & pakai belum punya `lebar` → `lebar="sedang"` (resep yang punya
  banyak baris bahan: `besar`); bahan & floor sudah `sedang`, cek apakah cukup.
- Jangan ubah rumus HPP (`hpp-mesin.ts`, `stock-hpp.ts`) — hanya tampilan.

Uji: `npm run uji:stock-hpp`. Browser: keempat halaman, buka satu detail di tiap halaman.

---

## Catatan untuk eksekutor

- Jaga perilaku: hanya tampilan & format; jangan ubah payload API (angka tetap dikirim polos).
- Satu tahap = satu commit (atau satu PR untuk seluruh tahap, ikut permintaan user).
- Laporkan di akhir tiap tahap: file yang diubah, hasil lint/typecheck/uji, dan apa yang
  sudah dicek di browser.
