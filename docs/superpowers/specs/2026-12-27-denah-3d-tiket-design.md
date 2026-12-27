# Denah 3D tiket event — design

Status: **disetujui user 27 Des 2026** (dengan tambahan: Reguler lantai 2 bisa diklik, filter status, cari kursi kosong).
Repo: `laksamana-office-vue` (tahap 1–2), `laksamana-api` (tahap 3, kecil).

## Intent & why

Tim marketing dan kasir memilih kursi tamu dari denah 2D. Posisi, jarak, dan pandangan kursi ke panggung
tidak kelihatan, dan kursi kosong yang tinggal sedikit sulit dicari di antara 300+ kursi. Denah 3D memakai
tata letak yang sama dengan 2D, dengan gedung, meja, dan kursi semirip foto, lalu booking langsung dari situ.

## Goals

- Semua kursi dan meja di 2D ada di 3D, di tempat yang sama, dengan status yang sama.
- Klik kursi: kamera terbang ke kursi itu (acuan: video "Meridian"), tampil pandangan ke panggung dan kartu
  harga, status, jarak, sudut. Terbang otomatis bisa dimatikan.
- Klik dua kali meja = semua kursi kosongnya terpilih. Klik dua kali kursi = kamera mendekat.
- Kamera: 1 jari/klik kiri memutar, 2 jari/klik kanan/WASD menggeser, cubit/scroll mendekat. Sensitivitas diatur di tampilan 3D.
- **Tombol saring status:** Kosong (hijau), Penuh (merah), Belum bayar, DP, Lunas, Sudah datang, Dikunci.
  Kursi yang cocok menyala, sisanya diredupkan.
- **Cari kursi kosong:** kamera pindah ke satu kursi kosong; tekan lagi = kursi kosong berikutnya; kalau habis
  muncul teks. Mengikuti saringan yang aktif.
- **Reguler lantai 2** = meja 51–55, 61–69, 71–75, 81–87 seperti Reservasi › Input, 4 kursi per meja, kursi
  bernomor yang dipesan lewat alur yang sama. Total Regular tetap 200 (104 bernomor + 96 tanpa nomor).
- Ruang kaca non-smoking di kanan meja 42–45: digambar, belum dijual.

## Non-goals (sekarang)

- Alat atur layout 3D (tahap 3, setelah user menilai kemiripan tahap 1).
- 3D di situs tiket publik. 3D untuk event yang masih memakai denah lama.

## Anti-goals

- Data ganda: 3D tidak menyimpan apa pun sendiri; status dan aturan tetap dari server.
- Halaman lain jadi berat: three.js hanya dimuat saat 3D dibuka.
- Melabeli arah toilet (permintaan user).

## Constraints

- AGENTS.md: tanpa hex di komponen, tanpa `dark:`, ikon Lucide, copy Indonesia, komentar Inggris, panduan Help ikut diperbarui.
- Status selalu warna + tanda + kata, tidak pernah warna saja (DESIGN.md §2).
- Dipakai di laptop kantor, tablet kasir, dan HP: gambar hanya saat ada perubahan, kursi digambar dengan instancing.
- Kalau foto dan denah 2D berbeda, denah 2D yang benar (foto = layout weekend).

## Approaches

- **Dipilih: three.js langsung**, dibungkus satu komponen Vue. Satu library (MIT), kendali penuh atas instancing dan kamera.
- Ditolak: TresJS (menambah dua library untuk hal yang sama), Unity/Babylon (berat di HP, tidak menyatu dengan form Vue),
  isometrik SVG/CSS (tidak bisa diputar atau dilihat dari kursi).

## Koordinat

1 unit denah ≈ 1 cm. Panggung di atas (Z kecil), sama seperti 2D. Denah lantai 2 digambar dengan skala lain, jadi
dipetakan per bagian supaya tepi balkonnya jatuh di tempat yang benar menurut foto:

| Tepi | Lantai 2 | Lantai 1 |
|---|---|---|
| Balkon kiri (di belakang U1–U3) | x 574 | x 490 |
| Balkon kanan (dinding kaca) | x 2616 | x 3015 |
| Balkon belakang (antara deret 11–19 dan 1–9) | y 1333 | y 2000 |

Kursi yang punya meja ikut mejanya tanpa diregangkan.

## Perabot (dari foto berlabel)

| Meja | Bentuk |
|---|---|
| U1–U3 | sofa U kulit hitam, rangka kayu, meja abu tua kaki satu, pot tanaman |
| R1/3/5, 1–9, 11–19 | meja jati, kursi jati bersandaran lengkung; sisi dinding 1–9 = bangku panjang |
| R2/4/6, 21–24, 41, KC | meja jati bundar |
| 31–35 | meja jati + dua bangku panjang ungu |
| 42–45 | meja jati kotak + kursi kayu sandaran oval |
| BM | bundar bertaplak hitam + kursi besi hitam dudukan kayu |
| EX 2 kursi | meja lipat putih + kursi bulat berlubang |
| EX 5–6 kursi | meja panjang gelap + bangku besi (dugaan, belum ada foto) |
| Regular+ | meja bar sepanjang pagar + kursi besi hitam |
| 51–55 / 61–69 / 71–75 / 81–87 | bangku ungu 2 dudukan / kursi santai biru / jati + kursi bulat / cokelat rangka hitam + bangku besi |

## Koreksi user, 27 Des 2026 (sore)

- Panggung 0,9 m, sedikit di atas meja. Tangganya di sisi kanan, dekat dinding.
- Speaker gantung 5 kotak (tadinya 7), lengkung akhirnya sama.
- Operator = petak: dua sisi papan hitam setinggi orang, depan rendah dengan kaca, belakang dinding.
- Bar mengikuti foto: etalase kue dan minuman, kulkas dua pintu, kasir, freezer es krim, rak roti, mesin capit, photobooth.
- Kotak tisu berisi tisu putih. Meja EX berkaki silang.
- Lampu beam di panggung. Dari atas diam supaya denah tetap tenang dibaca dan tidak menutupi kursi; dari kursi bergerak pelan.
- Cahaya hangat, tidak datar: kolam cahaya dan bayangan lembut dilukis ke dua tekstur, bukan puluhan lampu, supaya ringan di HP.

- Klik kursi hanya memilih, kamera diam, supaya kasir cepat saat ramai. Pandangan dari kursi lewat tombol **View**, dengan panah antar kursi pilihan. Menggantikan "klik kursi: kamera terbang" di atas.
- Kursi kosong putih seperti 2D (hijau terlalu mirip Lunas). Semua status selalu tampil di bar atas, juga yang jumlahnya 0.
- U1–U3 sama ukuran, tanpa tanaman; BM 1–3 di tengah antara bar dan sofa. Hanya posisi di 3D (`RAPI` di `ruang.ts`), data denah 2D tidak diubah.
- **View juga dari 2D** (28 Des): 2D tetap tempat memesan. View membuka pandangan kursi pilihan memenuhi layar di atas denah, Kembali menutupnya tanpa mengubah posisi atau pilihan. Perpindahannya beranimasi: 2D memudar sementara kamera menukik dari titik kursi itu di layar, lalu menengadah ke stage; Kembali kebalikannya. 3D dimuat di belakang layar 1,2 detik sesudah klik terakhir.

## Tahap

1. Gedung, panggung, tangga, ruang kaca, semua meja dan kursi, kamera.
2. Status, klik, pandangan dari kursi, booking, saringan, cari kursi kosong, meja Reguler lantai 2.
3. Setelah dinilai user: atur layout 3D (taruh, geser, putar, gandakan, hapus), arah dan jenis meja disimpan server,
   denah bawaan di `laksamana-api` memuat meja Reguler.

## Keputusanku (bisa dikoreksi)

- "Penuh" = semua kursi yang tidak kosong (belum bayar, DP, lunas, datang, dikunci, dipesan online).
- 2D tetap jadi tampilan awal; pilihan 2D/3D diingat per perangkat.
- Klik meja sekali = info meja atau siapa yang duduk di situ, sama seperti 2D.
- Foto berjudul "81–86" di labelnya tertulis meja 74, jadi dipakai untuk 71–75; foto bulan untuk 81–87.

## Versi B denah 2D (28 Des 2026)

Diminta pemilik supaya bisa dibandingkan di depan atasan: tombol *Versi A* (tampilan lama, tidak diubah, bawaan) dan *Versi B* di atas denah, diingat per perangkat (`lm-denah-versi`).

- Kartu angka jadi satu baris, saringan dan tombol jadi satu baris, yang jarang dipakai pindah ke menu titik tiga.
- Denah menyesuaikan tinggi layar, tepi kosongnya dipotong, dan ada tombol layar penuh.
- Bar status yang sama dengan 3D (`EventDenahStatus`), kursi pilihan biru penuh.
- *Butuh berapa kursi*: `event-rombongan.ts`, meja atau deret kursi yang muat, terdekat ke stage dulu. Diuji di `uji-denah-3d`.
- Layar Pindah kursi, Tambah meja, dan Upgrade tetap memakai gambar versi A.
