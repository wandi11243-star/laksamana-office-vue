# Denah 3D di Input Reservasi — design

Status: **disetujui user 28 Des 2026**.
Repo: `laksamana-office-vue` saja. API tidak berubah. Dibangun di atas denah 3D tiket (`2026-12-27-denah-3d-tiket-design.md`).

## Intent & why

Kru memilih meja reservasi harian dari denah 2D yang skematis. Letak sebenarnya (sedekat apa ke stage, sofa atau
bangku, atas atau bawah) tidak kelihatan. Denah tiket event sudah punya versi 3D; reservasi harian ingin yang sama,
tetapi dipilih **satu meja penuh**, bukan per kursi.

## Goals

- Tombol 2D | 3D di *Posisi duduk / meja* pada Input Reservasi. 2D tetap tampilan awal.
- Satu klik = satu meja beserta semua kursinya terpilih; boleh lebih dari satu meja. Jumlah kursi = kapasitas meja.
- Warna, kunci, dan pertanyaan "tetap pakai meja?" sama dengan 2D, dari aturan yang sama.
- Papan meja: nomor, status, jam. **Tanpa nama tamu** (layarnya bisa ditunjukkan ke tamu). Nama pemesan hanya muncul
  di pertanyaan saat kru menekan meja yang sudah dipesan, seperti sekarang.
- *View*: melihat stage dari meja yang dipilih.
- Posisi meja mengikuti denah tanggal itu (Weekday, Weekend, template, atau denah khusus tanggal), juga kalau kru
  menggeser, menambah, atau menghapus meja.
- VIP 1–4 = empat meja berisi 6 kursi di ruang kaca non-smoking.
- Di HP, 3D langsung layar penuh dengan tombol kembali ke form.

## Non-goals

- Dashboard (denah hari itu), halaman tamu WhatsApp, pindah meja, walk-in, booking VIP Marketing.
- Mengatur letak meja dari 3D.

## Anti-goals

- Aturan kunci meja ditulis dua kali: 2D dan 3D tidak boleh menjawab berbeda untuk meja yang sama.
- Denah 3D tiket berubah tampilan atau perilaku.
- Halaman Input jadi berat: three.js hanya dimuat saat 3D dibuka.

## Constraints

- AGENTS.md dan DESIGN.md: tanpa hex di komponen, ikon Lucide, copy Indonesia, komentar Inggris, Panduan ikut diubah.
- Status = warna + kata, tidak pernah warna saja.
- PR baru dibuka sesudah PR denah 3D tiket di-merge.

## Approaches

- **Dipilih: gedung, perabot, dan kamera 3D yang sama, ditambah mode per meja.** Satu mesin untuk dirawat.
- Ditolak: layar 3D tiket dipakai apa adanya. Statusnya (belum bayar, DP, lunas) dan aturannya per kursi.
- Ditolak: 3D baru yang lebih sederhana. Dua versi gedung yang harus dirawat dan tampilannya berbeda.

## Letak meja

Denah Reservasi digambar di kanvas 1600 × 1160 dan tidak berskala, jadi mejanya tidak dicari lewat nama:

1. Titik tengah meja dipetakan ke lantai gedung lewat titik paku per bagian (samping stage, depan stage, baris
   belakang; lantai 2 mengikuti tiga tepi balkon). Tepi stage memakai blok STAGE denah itu sendiri.
2. Perabotnya memakai ukuran asli per jenis meja; meja dengan nama baru memakai bentuk dari zonanya.
3. Yang bersentuhan digeser sedikit sampai lega, tanpa masuk tiang, tangga, bar, stage, atau dinding.

Tetap di tempatnya: sofa U1–U3 (kalau masih di tempat biasanya), baris 1–9 di bangku dinding, M1–M40 di meja pagar.

## Keputusanku (bisa dikoreksi)

- Tamu yang sedang duduk = merah; meja yang jamnya terlalu dekat = abu-abu "Terkunci"; keduanya tidak bisa dipilih.
- Meja terpilih = biru, sama dengan denah tiket.
- Di desktop, scroll biasa tetap menggulir form; zoom denah dengan Ctrl + scroll atau tombol + dan −. Di layar penuh
  scroll langsung zoom.
- Pilihan 2D / 3D diingat per perangkat, terpisah dari denah tiket. Di HP selalu mulai dari 2D.
- MEJA DJ di denah Weekend digambar kalau tidak dimatikan. Blok latar lain (entrance, tangga, FOH, videotron) sudah
  menjadi bagian gedung, jadi tidak digambar lagi.
- EXT digambar 4 kursi mengikuti kapasitas di denah Reservasi, walau di foto meja lipatnya untuk 2 orang.
