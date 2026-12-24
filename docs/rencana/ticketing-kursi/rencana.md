# Rencana: ticketing event per kursi (versi 2)

Status: disetujui 24 Desember 2026 dengan usulan bawaan untuk ketujuh keputusan. Tahap 1 (API), Tahap 2 (denah dan booking di Office), Tahap 3 (daftar pesanan, rekap uang, menu Tiket Event di Reservasi), Tahap 4 (editor denah dan template), dan Tahap 5 (warna dari scan, pindah kursi, Reservasi ditutup pada malam event) selesai ditulis, belum di-deploy.

Lampiran:
- `simulasi-denah.html`: rancangan yang bisa dicoba (denah, booking, belum bayar, rekap, tambah kursi). Data tamunya contoh dan hilang saat dimuat ulang.
- `denah-acara.json`: data denah longgar Lantai 1 (66 meja, 300 kursi bernomor + 12) dan Lantai 2 (63 meja, 74 kursi bernomor + 100).

Letak: modul Event > Ticketing yang sudah ada. Rekap uangnya juga tampil di Finance > Kas Kecil.
Hosting tetap: API di cPanel, Office di VPS.

## 1. Tampilan denah

- Kursi tidak menempel ke meja (jarak 10) dan jarak antar kursi minimal 56 pada kanvas. Pemeriksaan otomatis: tidak ada kursi atau meja yang bertumpuk.
- Ukuran denah tetap. Di HP denah digeser ke samping dan ke bawah **di dalam kotaknya**; halamannya sendiri tidak ikut bergeser. Tombol perkecil, perbesar, dan Lihat semua tersedia.
- Area sentuh kursi kira-kira 44px pada ukuran awal.
- Status selalu warna + tanda + kata, bukan warna saja.

| Status kursi | Warna | Tanda |
|---|---|---|
| Kosong | krem | - |
| Belum bayar | kuning | ! |
| Lunas | hijau | - |
| Sudah datang | merah | centang |
| Dikunci panitia | abu-abu | x |

Meja: krem kalau kosong, biru "sisa 2/6" kalau terisi sebagian, garis tebal "PENUH" dan terkunci kalau semua kursinya terisi. Terbuka lagi kalau ada batal atau refund.

## 2. Dashboard ketersediaan

Kartu di atas denah, dihitung server:
- VIP: kursi kosong dari total.
- Reguler+: kursi kosong dari total.
- Reguler (standing): sisa kuota tiket, tanpa kursi.
- Belum bayar: jumlah pesanan dan nominalnya.

## 3. Pencarian dan filter

- Cari di semua kolom, atau pilih satu: meja, nomor kursi, nama, nomor HP.
- Filter area (VIP Room, Tengah, BM, Baris R, Balkon, dan seterusnya), kelas, dan status.
- Di denah: kursi yang cocok tetap terang, yang lain memudar, dan layar pindah ke kursi pertama yang cocok, termasuk ke lantai lain.
- Di daftar pesanan: dicari di server, per halaman 20 baris, dan pencarian tersimpan di alamat halaman.

## 4. Pembayaran

Metode: QRIS BRI, QRIS Mandiri, Cash, Transfer UOB, EDC BRI, EDC BCA, Compliment. Ketujuhnya sudah punya kode di Kasir (`qris_bri`, `qris_mandiri`, `cash`, `transfer_uob`, `edc_bri`, `edc_bca`, `compliment`), jadi memakai kode yang sama. Xendit tetap untuk toko online.

- **Belum bayar:** kursi ditahan dengan batas waktu. Ada daftar khusus, pengingat WhatsApp, dan tombol "Terima bayar". Lewat batas: ditandai merah untuk ditindak.
- **Lunas:** wajib memilih metode. E-ticket baru terbit setelah lunas.
- **Compliment:** nominal Rp0, wajib nama pemberi izin dan alasan. Masuk rekap sebagai tiket gratis, bukan uang masuk.
- **Ticket Only:** tanda centang, terpisah dari metode bayar, supaya cara uangnya masuk tetap tercatat (lihat keputusan 1).
- **On The Spot:** klik kursi, harga kelas terisi otomatis, nominal bisa diubah. Harga asli, harga jual, siapa yang mengubah, dan alasannya disimpan.
- Pembayaran yang salah tidak dihapus. Dibatalkan dengan catatan, lalu dicatat ulang.

## 5. Rekap finance

- Per event dan per tanggal bayar: per metode, per kelas, On The Spot, Ticket Only, Compliment, belum bayar, refund. Bisa diekspor CSV.
- **Tidak ditambahkan ke omset.** Uang tiket event sudah termasuk omset kasir di Finance, jadi rekap ini rincian dan pencocokan. Kalau dijumlahkan lagi, omset terhitung dua kali.
- Tanggal yang dipakai adalah tanggal uang diterima, bukan tanggal event.

## 6. Denah: template, ubah, tambah kursi

- Template berisi Lantai 1 dan 2, disalin ke event. Perubahan satu event tidak mengubah template atau event lain.
- Tambah kursi: pilih meja, "+ Tambah kursi". Nomornya lanjut dari nomor terakhir dan jarak kursinya diatur ulang.
- Tambah, geser, dan ganti nama meja; atur area dan kelas. Geser hanya di laptop.
- Kursi yang sudah dipesan tidak bisa dihapus atau ganti nomor.

## 7. Database

**Tidak ada tabel baru dan tidak ada migrasi** (diubah saat Tahap 1: ADR-0006 API melarang tabel baru di luar rancangan ERP v2, dan data tiket masih di database EMS lama).

- Booking = pesanan Event biasa. Pembayaran, Ticket Only, harga asli, harga jual, dan riwayat siapa mengubah apa disimpan di data pesanan itu.
- Satu kursi satu pemilik dijaga kunci `tix` yang sama dengan toko online dan kolom unik kursi pada `seat_holds`.
- Kunci panitia = status `Locked` pada data kursi.

## 8. API

Kontrak mengikuti project (`perPage`, versi `If-Match`, bentuk `{data, meta}`).

| Alamat | Fungsi |
|---|---|
| `GET event/events/{id}/seat-map` | denah, status, dan kartu ketersediaan |
| `PUT event/events/{id}/seat-map` | simpan denah sekaligus; menolak penghapusan kursi yang terpakai |
| `GET event/events/{id}/bookings` | daftar, cari, filter, per halaman |
| `POST event/events/{id}/bookings` | booking kursi atau standing |
| `POST event/bookings/{id}/payments` | terima pembayaran |
| `POST event/bookings/{id}/cancel`, `/move` | batal, pindah kursi |
| `POST event/events/{id}/seat-locks` | kunci atau buka kursi |
| `GET event/ticket-recap` | rekap finance dan CSV |

Booking crew memakai kunci `tix` yang sama dengan toko online. Toko online juga diperbaiki supaya menolak kursi yang dikunci panitia; sekarang kursi itu masih bisa dibeli.

## 9. Hak akses (diperiksa di server)

| | Lihat | Booking dan terima bayar | Ubah nominal, Compliment | Ubah denah | Batalkan pembayaran | Rekap |
|---|---|---|---|---|---|---|
| Manajemen | ya | ya | ya | ya | ya | ya |
| Tim Event | ya | ya | ya | ya | - | ya |
| Kasir / Ticketing | ya | ya | ya, dengan alasan | - | - | event itu |
| Finance | ya | - | - | - | ya | ya |
| Hanya Lihat | ya, nomor HP disamarkan | - | - | - | - | - |

Peran di Office baru saat ini hanya diperiksa di layar, jadi pemeriksaan di server dibuat di Tahap 1.

## 10. Tahap

| Tahap | Isi | Selesai kalau |
|---|---|---|
| 1. Database dan pengaman | tabel, hak akses, booking dengan kunci, perbaikan toko online, template awal | dua booking bersamaan untuk satu kursi: hanya satu berhasil; peran yang salah ditolak |
| 2. Denah dan booking | denah, kartu ketersediaan, cari, filter, On The Spot, standing | alur jalan di 360, 390, 768, 1024, 1366px tanpa halaman meluber |
| 3. Pembayaran dan rekap | belum bayar, terima bayar, Compliment, rekap, CSV | jumlah per metode = jumlah pembayaran; kirim ganda tidak mencatat dua kali |
| 4. Editor denah | template, tambah kursi dan meja, geser | kursi terjual tidak bisa hilang; template tidak ikut berubah |
| 5. Hari H dan Reservasi | scan mengubah warna, pindah kursi, meja event terkunci di Reservasi | satu meja tidak terpakai dua kali |

Setiap tahap: API dulu lalu Office, tes otomatis, bab Panduan, coba di dev, baru production dengan izin. Cadangan database dibuat sebelum migrasi. Tahap 5 harus selesai sebelum tiket dijual untuk malam operasional biasa.

## 11. Keputusan pemilik

1. Ticket Only artinya tiket saja tanpa makanan/minuman? Usulan: centang terpisah, metode bayar tetap dipilih.
2. Pembagian kelas: Lantai 1 = VIP, kursi M Lantai 2 = Reguler+, standing = Reguler? Ini mengikuti sistem lama.
3. Boleh bayar sebagian (DP)? Usulan: belum, harus lunas sekali bayar.
4. Kalau lewat batas bayar, kursi lepas otomatis atau ditandai dulu? Usulan: ditandai dulu, crew yang melepas. Batas 24 jam, paling lambat H-1 pukul 18.00.
5. Saat event bertiket, Reservasi ditutup untuk seluruh lantai yang dipakai? Usulan: ya.
6. VIP 1-3 dan 100 kursi Lantai 2 yang belum bernomor: tidak dijual dulu? Usulan: ya.
7. Koreksi gambar: kursi 56 kedua di EX 12 menjadi 45, BM 5 kedua menjadi BM 7. Setuju?
