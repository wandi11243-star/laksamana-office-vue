# Rencana revisi 3: ticketing event per kursi

Status: **disetujui** (24 Desember 2026). Tahap A dan B dipasang di dev; Tahap C selesai ditulis (tombol Refund di lembar pesanan menyusul di Tahap D). Keputusan 2 dan 3 memakai usulan. Lanjutan dari `rencana.md`.

Hosting tetap: API di cPanel Rumahweb, Office di VPS. Tidak ada tabel baru dan tidak ada migrasi (ADR-0006): pembayaran dan refund disimpan di data pesanan dan `refunds` yang sudah ada.

## Tahap A: denah dan kelas tiket (poin 1, 3, 4, 5)

- Harga kelas memakai `AppNominal` (tampil `250.000`, tersimpan `250000`).
- Kuota kelas berkursi hanya dibaca, isinya jumlah kursi di denah. Server menolak perubahan kuota dari luar denah. Kuota kelas standing tetap diisi manual.
- Dihapus dari denah bawaan: Ruang VIP dengan VIP 1-3 (Lantai 1); SF1-SF5, SK1-SK5, LG1-LG9, BL1-BL7 (Lantai 2). VIP 4 bernomor 191-194 di baris 11-19 tetap ada.
- Mezanin: M1-M10, M11-M27, M31-M40 membentuk huruf U dengan siku pas. Sekarang tepi luar baris bawah (x 408-2736) menonjol dari tepi luar kursi kiri dan kanan (x 490-2650). Baris bawah disejajarkan ke kedua tepi itu dengan jarak antar meja sama.
- Event yang denahnya sudah terpasang: tombol **Perbarui dari denah bawaan**. Meja dan kursi dicocokkan lewat lantai dan nomor, hanya posisinya yang berubah; pesanan tidak tersentuh. Meja tanpa kursi yang sudah tidak ada di denah bawaan dihapus. Ada ringkasan sebelum disimpan.

## Tahap B: DP dan pelunasan (poin 2, 7)

- `payments[]` di pesanan sudah berupa daftar, jadi menampung beberapa pembayaran. `POST /event/bookings/{id}/payments` menerima `amount`; kosong berarti melunasi sisa.
- Server menghitung `paid` dan `remaining`. Nominal harus lebih dari 0 dan tidak melebihi sisa. Kunci kirim ganda tetap berlaku per pembayaran.
- Status kursi baru `partial` (DP): warna, ikon, dan kata sendiri. E-ticket dan QR baru terbit setelah lunas.
- Compliment hanya untuk pesanan yang belum punya pembayaran.
- Pembatalan pembayaran berlaku per baris pembayaran, bukan seluruh pesanan.
- Pesanan yang sudah ada DP tidak bisa langsung dibatalkan: lewat refund, atau DP dinyatakan hangus dengan alasan.
- Rekap: tiap pembayaran masuk pada tanggal uang diterima; ada kolom DP dan sisa tagihan. Rincian per kelas dibagi menurut porsi pembayaran supaya jumlahnya tetap sama dengan uang masuk.
- HP (permintaan pemilik): bayar harus gampang dengan satu tangan. Tombol *Terima bayar* menempel di bawah layar; nominal sudah terisi sisa tagihan dengan pilihan cepat (Lunas, 50%); metode berupa tombol besar, bukan daftar turun; selesai dalam tiga ketukan: metode, simpan, kirim WhatsApp.
- On The Spot: wajib bayar saat itu, tanpa batas bayar. Pesan dulu: boleh belum bayar atau DP, dengan batas bayar.

## Tahap C: lembar pesanan, daftar, pindah lewat denah (poin 6, 8, 9)

- Lembar pesanan: kepala berisi nama, HP, status, sumber. Kartu uang: total, sudah dibayar, sisa. Kursi dikelompokkan per meja ("Meja 32: 72, 73, 74"). Riwayat pembayaran. Satu tombol utama (Terima bayar); Pindah kursi, WhatsApp, Refund, dan Batalkan di baris aksi, masing-masing membuka langkahnya sendiri.
- Daftar pesanan: kursi diringkas per meja ("Lt.1 · Meja 32 (6), U1 (7)"), kolom Dibayar/Sisa, lebar kolom tetap, tombol satu baris. HP berupa kartu.
- Pindah kursi memakai denah seperti Pindah Meja di Reservasi: kursi pesanan disorot, pilih kursi yang dipindah, ketuk kursi tujuan, simpan. Beberapa kursi sekaligus dalam satu transaksi (`moves: [{from, to}]`): semua pindah atau tidak sama sekali. Kelas tetap harus sama.

## Tahap D: refund dan membereskan tab (poin 10, 11)

- Refund diajukan dari lembar pesanan: nominal, metode pengembalian, alasan. Manajemen memutuskan di Approval seperti sekarang.
- Persetujuan dijalankan server dalam satu transaksi (sekarang browser mengirim banyak perubahan satu per satu dan bisa berhenti di tengah): pesanan, tiket, kursi, sisa kelas.
- Rekap menampilkan uang masuk, refund, dan bersih. Sekarang pesanan yang direfund masih ikut terhitung di total.
- Tab **Jual tiket** dihapus. Gantinya tombol **Regular standing** di Denah & booking. Kolom email (opsional, untuk kirim e-ticket) dipindah ke form booking.
- Tab menjadi: Kelas tiket, Denah & booking, Pesanan, Rekap uang. Isi Penjualan & refund dilebur ke Pesanan dan Rekap uang.

## Selesai kalau

- Tes API: DP lalu lunas, bayar melebihi sisa ditolak, kirim ganda, batal satu pembayaran, pindah banyak kursi gagal seluruhnya kalau satu terisi, refund tidak bisa dijalankan dua kali, peran yang salah ditolak, jumlah rekap sama dengan jumlah pembayaran.
- Dicek di 360, 390, 768, 1024, 1366px tanpa halaman meluber. Panduan diperbarui di commit yang sama.
- Dicoba di dev dulu; production menunggu izin.

## Keputusan pemilik

1. Yang dihapus di Lantai 2: semua meja tanpa nomor kursi (SF, SK, LG, BL)? Usulan: ya.
2. Minimal DP? Usulan: tidak ada batas minimal, crew yang mengisi.
3. DP kalau tamu batal: hangus atau dikembalikan? Usulan: Manajemen memilih per kasus.
4. Refund boleh sebagian nominal? Usulan: nominal boleh dikurangi, tetapi untuk seluruh pesanan, belum per kursi.
5. Biaya layanan Rp5.000 per tiket di Jual tiket: ikut hilang untuk penjualan di tempat? Usulan: ya, toko online tetap.
