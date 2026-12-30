# Denah 3D tiket event — rencana kerja (tahap 1–2)

> Dikerjakan langsung di sesi ini (`superpowers:executing-plans`). Commit hanya kalau user minta.

**Goal:** tampilan 3D di tab Denah & booking dengan alur booking yang sama, saringan status, dan cari kursi kosong.

**Architecture:** hitungan murni (koordinat, jenis perabot, pandangan, kursi kosong) dipisah dari three.js supaya bisa diuji
dengan Node. `Adegan` menggambar dan memilih kursi; `EventDenah3D.vue` hanya tombol, kartu, dan jembatan ke `EventDenahTiket`.

**Tech stack:** Nuxt 4, Vue 3.5, Nuxt UI 4, three 0.188.

**Spec:** `docs/superpowers/specs/2026-12-27-denah-3d-tiket-design.md`

## Global constraints

- Tanpa hex di komponen (warna 3D hanya di `bahan.ts`), ikon Lucide, copy Indonesia, komentar Inggris.
- File yang diuji Node: tanpa enum dan tanpa parameter property.
- three hanya diimpor dari `app/utils/event-3d/*` dan dimuat lewat `<LazyEventDenah3D>`.
- Selesai = `npm run lint`, `npm run typecheck`, semua `uji:*`, dan cek 390px + 1366px di browser.

## Review focus

1. Kursi terpilih diambil orang lain saat denah dimuat ulang: pilihan lepas, kartu kursi tertutup.
2. Semua kursi terisi, atau saringan "Penuh" aktif saat mencari kursi kosong: teks yang benar, bukan kursi yang salah.
3. Denah lama (kursi tanpa meja, skala lain): tombol 3D tidak ditawarkan.
4. Mengetik di kotak cari tidak menggerakkan kamera (WASD).
5. Perangkat tanpa WebGL atau konteks hilang: pesan dan jalan kembali ke 2D.

## Tasks

### 1. Koordinat dan jenis perabot — `app/utils/event-3d/ruang.ts`, `perabot.ts`; uji `tools/uji-denah-3d.mjs`

- `petaTitik(floor, x, y): [X, Z]` dan `titikPeta(floor, X, Z): [x, y]` saling balik; tepi balkon jatuh di 490 / 3015 / 2000.
- `susunDenah(objek): { kursi: KursiRuang[], meja: MejaRuang[] }`; kursi bermeja ikut mejanya tanpa diregangkan.
- `cocokGedung(objek)`: true hanya untuk denah bertata letak bawaan.
- `jenisMeja(meja, isi)`, `jenisKursi(kursi, meja)`; semua 383 kursi menghadap mejanya atau panggung.

### 2. Pandangan dan kursi kosong — `pandangan.ts`

- `pandanganKursi(k)`: jarak, sudut lebar panggung, sisi kiri/kanan.
- `kursiKosong(kursi, lantai, area)`: hanya `free`, lantai aktif dulu, terdekat ke panggung dulu.
- `kosongBerikut(daftar, id)`: berputar; `null` kalau tidak ada.
- Status `penuh` di `SaringDenah` + `cocokKursi`.

### 3. Kamera — `kamera.ts`

- Putar, geser, zoom ke arah kursor, WASD, batas gedung, terbang antar-posisi, mode kursi.
- Klik vs klik dua kali (280 ms), geser tidak pernah dihitung klik.

### 4. Bentuk — `bangun.ts`, `bahan.ts`, `cat.ts`, `dinding.ts`, `gedung.ts`, `panggung.ts`, `bar.ts`, `model-meja.ts`, `model-kursi.ts`; cahaya — `cahaya.ts`, `lampu.ts`

- Gedung digabung per bahan; kursi per jenis lewat instancing. Dicek dengan mata terhadap foto.

### 5. Adegan — `adegan.ts`

- `new Adegan(canvas, opsi)`; `muat(objek)`, `status(objek)`, `lantai(l)`, `sorot(...)`, `pilih(ids)`, `terbangKeKursi(id)`, `dekati(id)`, `semua()`, `buang()`.

### 6. Komponen — `EventDenah3D.vue`, `EventDenahTiket.vue`

- Tombol 2D/3D, saringan status, cari kursi kosong, pengaturan kamera, layar penuh, kartu kursi.

### 7. Meja Reguler lantai 2 — `app/utils/event-reguler.ts`, tombol untuk pengatur denah

- `mejaReguler(objek, kelas)`: 26 meja, 104 kursi, nomor lanjut dari yang ada, tidak menindih benda lain.

### 8. Panduan Help, uji akhir di browser.
