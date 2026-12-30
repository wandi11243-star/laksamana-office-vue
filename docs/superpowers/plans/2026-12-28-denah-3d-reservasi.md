# Denah 3D di Input Reservasi — rencana kerja

> Dikerjakan langsung di sesi ini (`superpowers:executing-plans`).

**Goal:** tombol 3D di Input Reservasi: satu klik memilih satu meja penuh, dengan aturan yang sama dengan denah 2D.

**Architecture:** letak dan perabot dihitung modul murni (tanpa three.js) yang bisa diuji Node. `Adegan` mendapat mode per
meja di samping mode per kursi. `ReservasiDenah3D.vue` hanya kanvas, tombol, dan jembatan ke form; keputusan klik
dipindah dari `DenahPeta.vue` ke modul bersama supaya 2D dan 3D tidak bisa berbeda.

**Tech stack:** Nuxt 4, Vue 3.5, Nuxt UI 4, three 0.188.

**Spec:** `docs/superpowers/specs/2026-12-28-denah-3d-reservasi-design.md`

## Global constraints

- Tanpa hex di komponen, ikon Lucide, copy Indonesia sentence case, komentar Inggris, tanpa `dark:`.
- three hanya diimpor dari `app/utils/event-3d/*` dan dimuat lewat `<LazyReservasiDenah3D>`.
- Modul yang diuji Node: tanpa enum dan tanpa parameter property.
- Tidak ada dependensi baru. Tidak ada perubahan API.
- Selesai = lint, typecheck, build, semua `uji:*`, `help:basi`, dan cek 390px + 1366px di browser, termasuk denah 3D tiket.

## Review focus

1. Koordinat tersimpan sebagai teks (`"553"`), pernah terjadi di denah 2D: meja tetap di tempat yang benar.
2. Kru menggeser, menambah, atau menumpuk meja: semua meja tetap ada, tidak di dalam tiang, stage, atau dinding.
3. Papan meja tidak pernah memuat nama tamu, di status apa pun.
4. Meja terpilih lalu diambil orang lain saat denah disegarkan: tetap terpilih di form, ditolak saat simpan (sama dengan 2D).
5. Ganti tanggal dari Weekday ke Weekend saat 3D terbuka: denah dibangun ulang, View tertutup kalau mejanya hilang.

## Tasks

### 1. Keputusan klik bersama — `app/utils/denah-pilih.ts`; ubah `DenahPeta.vue`; uji `tools/uji-denah.mjs`

- `petaPilih(rows, { tanggal, jam, kecualiId, dineEst }): { occ, later }` — isi cabang 'pilih' dari `peta` di `DenahPeta`.
- `PermintaanTumpang` pindah ke sini (tetap diekspor ulang oleh `DenahPeta.vue`).
- `tanyaPilih(stat, meja, { tanggal, jam }): PermintaanTumpang | null` — `null` = langsung pilih / lepas.
- `rupaMeja(stat, cap, tanggal): RupaMeja & { kelompok: KelompokMeja }`;
  `KelompokMeja = 'kosong' | 'terpilih' | 'pending' | 'confirmed' | 'datang' | 'sharing' | 'dipesan' | 'terkunci'`.
- `KELOMPOK_MEJA`: urutan, label, kelas titik dan kelas aktif untuk bar status.
- Uji: pesan dan `kunci` untuk meja kosong, terpilih, Pending 2 jam lagi, dalam 1 jam, sedang duduk, sharing, dan dipesan
  jauh sesudahnya; teks `rupaMeja` tidak memuat nama tamu di status mana pun.

### 2. Denah Reservasi di gedung — `app/utils/event-3d/denah-reservasi.ts`; uji `tools/uji-denah-3d-reservasi.mjs`

- `letakReservasi(lantai, cx, cy, stage?): [x, y]` dalam satuan gedung.
- `susunReservasi(lt1, lt2): Susunan`; id objek meja `idMeja(lantai, id)` = `"1|R1"`.
- `tapakReservasi(lt1, lt2): string` — berubah hanya kalau gambarnya harus dibangun ulang.
- `kursiView(m: MejaRuang): KursiRuang` — kursi yang paling menghadap stage, terdekat ke tengah meja.
- `perabot.ts`: jenis kursi `kuning`; jenis meja `bar` (meja pagar, sudah bagian gedung) dan `dj`; `Susunan`; ekspor
  `dudukSofa` dan `tandaiUjung`.
- Uji untuk empat denah bawaan dan denah dev (31–35 dan 9 digeser): semua meja ada, kursi = kapasitas, kursi menghadap
  mejanya, tidak ada kursi atau meja di dalam `HALANGAN`, stage, dinding, operator, atau lubang tangga, tidak ada yang
  bertabrakan, urutan kiri–kanan tiap baris sama dengan 2D, VIP di ruang kaca, U1–U3 di sofanya, 1–9 di bangku dinding,
  M1–M40 di pagar. Ditambah review focus 1 dan 2.

### 3. Mode per meja di mesin — `adegan.ts`, `gedung.ts`, `kamera.ts`, `model-kursi.ts`, `model-meja.ts`

- `OpsiAdegan.perMeja`, `OpsiAdegan.ruangKacaKosong`; `Tampilan.meja?: Map<string, RupaMeja>`;
  `RupaMeja = { warna: string, gelap: boolean, teks: string, terpilih: boolean }`.
- `muatSusunan(tapak, susun: () => Susunan)`; `muat(objek)` tetap untuk tiket dan memakai jalan yang sama.
- Kursi menjawab untuk mejanya; klik dua kali di meja yang sama tidak melepasnya lagi; garis biru di lantai dan satu panah
  per meja terpilih; tanpa nomor kursi.
- `KendaliKamera.rodaBebas` (bawaan `true`) dan `saatRodaDitahan`; uji: `false` = scroll biasa tidak dicegah, Ctrl + scroll zoom.

### 4. Layar — `Denah3DAlat.vue`, `Denah3DKeadaan.vue`, `reservasi/ReservasiDenah3D.vue`, `pages/reservasi/input.vue`

- `Denah3DAlat` (tombol kamera + kecepatan) dan `Denah3DKeadaan` (memuat / gagal) diambil dari `EventDenah3D.vue`, dipakai
  keduanya.
- `ReservasiDenah3D`: props `lt1`, `lt2`, `reservasi`, `tanggal`, `jam`, `terpilih`, `dipaksa`, `kecualiId`, `master`,
  `layar` (langsung layar penuh); model `lantai`; emit `pilih`, `tumpang`, `ke2d`, `tutup`.
- Input: `AppSeg` 2D | 3D; desktop di tempat dan diingat (`lm-denah-reservasi`), HP membuka lembar layar penuh.

### 5. Panduan dan penjaga — `panduan/reservasi.ts`, `tools/help-basi.mjs`, `package.json`

- Langkah *Memilih meja di denah 3D* di bab Reservasi; peta kode bab Reservasi memuat `components/reservasi` dan modul baru;
  skrip `uji:denah-3d-reservasi`.

### 6. Cek akhir

- Browser 1366px dan 390px: Weekday, Weekend, Lantai 2, pilih banyak meja, meja terkunci dan yang ditanya, View, ganti
  tanggal, layar penuh; lalu denah 3D tiket sekali lagi. Lint, typecheck, semua `uji:*`, build.
