/*
  PANDUAN: POS
  ---------------------------------------------------------------------------
  Kuncinya 'pos'. Nama menu disalin dari app/utils/layar/pos.ts (sidebar).
  Modul ini bekerja OFFLINE-FIRST: kasir tetap bisa mencatat saat wifi mati,
  dan catatannya naik ke server sendiri. Itu fakta yang paling sering
  membingungkan orang, jadi ditulis tegas di bagian pertama.
*/
import type { Panduan } from '../tipe'

export default {
  key: 'pos',
  ringkas: 'Kasir: membuat order, memilih meja, menerima pembayaran, mencetak struk, dan melihat '
    + 'laporan omset serta PB1 harian.',
  untuk: 'kasir dan admin POS',

  bagian: [

    {
      id: 'tentang', judul: 'Tentang Modul POS',
      isi: [
        { t: 'tabel',
          kepala: ['Menu', 'Isinya'],
          baris: [
            ['Kasir', 'Membuat order baru: grid menu, meja, bayar, dan struk. Menu pertama yang terbuka.'],
            ['Open Order', 'Order yang masih terbuka di semua perangkat, untuk dilanjutkan di kasir.'],
            ['Riwayat', 'Transaksi yang sudah dibayar atau dibatalkan, per tanggal. Struk bisa dicetak ulang.'],
            ['Laporan', 'Omset dan PB1 harian dalam satu bulan; klik tanggal untuk rinciannya.'],
            ['Pengaturan', 'Menu, pengguna & PIN, pajak, printer, dan cadangan. Hanya untuk admin POS.'],
          ] },
        { t: 'catatan', nada: 'info', judul: 'Tetap jalan saat wifi mati',
          isi: 'Setiap order yang kamu simpan masuk antrian di perangkat ini, lalu naik ke server otomatis (dicek tiap 15 detik). Bila wifi mati, kasir jalan terus dan catatannya menyusul saat koneksi kembali. Jangan menghapus data peramban sebelum antriannya terkirim.' },
        { t: 'catatan', nada: 'info', judul: 'Masuk dengan PIN',
          isi: 'Kasir dibuka dengan PIN pribadi (6 angka). Admin POS juga membuka Laporan dan Pengaturan.' },
      ],
    },

    {
      id: 'order', judul: 'Membuat Order & Menerima Bayar',
      isi: [
        { t: 'langkah', isi: [
          'Di menu *Kasir*, masukkan PIN.',
          'Pilih kelompok menu (*FOOD*, *BEVERAGES*, atau *OTHERS*), lalu kategorinya, lalu ketuk menu di grid untuk memasukkannya ke keranjang.',
          'Isi *meja*. Bawaannya *Quick Service*; untuk meja sungguhan buka *Denah meja* (Lantai 1 Weekday/Weekend dan Lantai 2, sama seperti Reservasi). Meja yang sedang dipakai order lain ditandai terisi.',
          'Tekan *Bayar*. Pada lembar pembayaran, tambahkan pembayaran satu per satu (boleh lebih dari satu cara), lihat angka *Sudah dibayar*, lalu tekan *Terapkan pembayaran*.',
          'Struk tampil dan bisa dicetak. Bila *Cetak otomatis sesudah pembayaran diterapkan* aktif di Pengaturan, struk langsung tercetak.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Belum jadi dibayar? Simpan saja',
          isi: 'Order yang belum dibayar tetap terbuka dan bisa dilanjutkan dari *Open Order*, termasuk dari perangkat lain.' },
        { t: 'catatan', nada: 'info', judul: 'Daftar menu dan harga datang dari HPP',
          isi: 'Kelompok menu mengikuti kolom jenis di HPP & Resep. Menu tambahan khusus POS diatur di Pengaturan › Menu, dan HPP & Resep tidak pernah diubah dari POS.' },
      ],
    },

    {
      id: 'riwayat', judul: 'Riwayat, Cetak Ulang, dan Void',
      isi: [
        { t: 'langkah', isi: [
          'Buka *Riwayat*, pilih tanggalnya.',
          'Ketuk satu transaksi untuk melihat rinciannya, lalu *Cetak ulang* bila perlu.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'Void hanya untuk admin, dan butuh alasan',
          isi: 'Admin POS dapat me-void transaksi yang sudah dibayar dan sudah tersinkron ke server. Alasannya wajib diisi (3 sampai 160 karakter). Transaksi yang masih di antrian perangkat belum bisa di-void; tunggu sampai terkirim. Bila muncul pesan "Order berubah, periksa kembali", buka lagi transaksinya dan ulangi.' },
      ],
    },

    {
      id: 'laporan', judul: 'Laporan Harian',
      isi: [
        { t: 'teks', isi: 'Laporan menghitung omset dan *PB1* dari order yang sudah dibayar di server, per bulan, dengan grafiknya. Klik sebuah tanggal untuk melihat rincian billnya. Karena bersumber dari server, order yang masih di antrian perangkat baru ikut terhitung setelah terkirim.' },
      ],
    },

    {
      id: 'pengaturan', judul: 'Pengaturan (admin)',
      isi: [
        { t: 'tabel',
          kepala: ['Tab', 'Isinya'],
          baris: [
            ['Menu', 'Tambah dan ubah menu POS: nama, kategori, harga.'],
            ['Pengguna', 'Daftar kasir dan admin beserta PIN-nya.'],
            ['Pajak & Service', 'Service charge (%) dan PB1 (%).'],
            ['Printer', 'Lebar kertas (80 atau 58 mm), mode cetak (teks atau grafis dengan logo), karakter per baris, jumlah salinan, dan cetak otomatis.'],
            ['Cadangan & Pindah', 'Unduh cadangan order dan setelan, atau pulihkan dari berkas cadangan.'],
          ] },
        { t: 'catatan', nada: 'info', judul: 'Mana yang berlaku di semua komputer',
          isi: 'Menu, pengguna, dan pajak tersimpan di server sehingga berlaku di semua komputer kasir. Pengaturan *Printer* hanya berlaku di komputer yang sedang dipakai.' },
        { t: 'catatan', nada: 'awas', judul: 'Pulihkan cadangan hanya menambah yang belum ada',
          isi: 'Hasilnya dilaporkan: berapa yang masuk, yang sudah ada, dan yang ditolak. Pastikan berkasnya benar sebelum memulihkan.' },
      ],
    },

    {
      id: 'masalah', judul: 'Masalah Umum',
      isi: [
        { t: 'tabel',
          kepala: ['Gejala', 'Kemungkinan sebabnya', 'Yang perlu dilakukan'],
          baris: [
            ['Order yang baru dibuat belum ada di perangkat lain',
              'Masih di antrian perangkat ini dan belum terkirim.',
              'Pastikan wifi menyala dan tunggu sinkron (sekitar 15 detik).'],
            ['Tombol Void tidak ada',
              'Kamu bukan admin POS, transaksinya belum dibayar, atau belum tersinkron.',
              'Minta admin POS, atau tunggu sampai transaksinya terkirim ke server.'],
            ['Struk tidak tercetak',
              'Pengaturan printer di komputer ini belum sesuai.',
              'Cek Pengaturan › Printer (lebar kertas dan mode cetak). Mode Teks cocok untuk semua driver.'],
            ['Laporan lebih kecil dari yang diharapkan',
              'Sebagian order belum terkirim ke server.',
              'Tunggu sinkron, lalu muat ulang Laporan.'],
            ['Menu tidak ada di sidebar',
              'Akunmu tidak memegang kunci modul POS, atau Pengaturan hanya untuk admin.',
              'Minta admin modul membukanya di Kelola Akses.'],
          ] },
      ],
    },

  ],
} satisfies Panduan
