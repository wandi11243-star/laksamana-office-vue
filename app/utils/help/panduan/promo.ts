/*
  PANDUAN: Promo & Voucher
  ---------------------------------------------------------------------------
  Kuncinya 'promo'. Yang membacanya kasir, host, marketing, dan manajemen:
  cara memakai, bukan cara kerja kodenya.
*/
import type { Panduan } from '../tipe'

export default {
  key: 'promo',
  ringkas: 'Semua promo, voucher, sponsor, partner, dan loyalty: membuat program, meminta persetujuan, '
    + 'mengecek dan mencatat pemakaian di kasir, voucher kode unik, mitra, dan laporan.',
  untuk: 'kasir, host, marketing, supervisor, finance, dan manajemen',

  bagian: [
    {
      id: 'tentang', judul: 'Tentang Promo & Voucher',
      isi: [
        { t: 'teks', isi: 'Modul ini satu-satunya daftar promo yang berlaku. *Kalau tidak ada di sini, promonya tidak berlaku.* '
          + 'Kuota dan voucher dihitung di server, jadi sama di semua perangkat.' },
        { t: 'tabel', kepala: ['Peran', 'Yang bisa dilakukan'], baris: [
          ['Manajemen', 'Semuanya, termasuk menyetujui dan mengatur tim.'],
          ['Marketing', 'Membuat dan mengubah program dan mitra, membagikan voucher, laporan.'],
          ['Supervisor', 'Mengecek, mencatat, dan membatalkan pemakaian, laporan.'],
          ['Kasir', 'Mengecek kode dan mencatat pemakaian.'],
          ['Host', 'Mengecek kode dan membagikan voucher.'],
          ['Finance', 'Membatalkan pemakaian, laporan, dan biaya promo.'],
          ['Kru', 'Membaca program untuk divisinya.'],
        ] },
        { t: 'catatan', nada: 'info', judul: 'Mengatur peran',
          isi: 'Peran dan divisi tiap orang diatur di *Pengaturan* › *Anggota tim*. Akun yang belum diatur dianggap Kru tanpa divisi. '
            + 'Admin modul selalu Manajemen.' },
      ],
    },
    {
      id: 'kasir', judul: 'Memakai Promo di Kasir',
      isi: [
        { t: 'langkah', judul: 'Cek & pakai', isi: [
          'Buka *Cek & pakai*.',
          'Ketik atau scan kode voucher tamu lalu tekan *Cek*. Untuk program tanpa kode, pilih nama programnya.',
          'Isi *Subtotal bill*, *Nomor bill*, dan *Jenis pesanan*. Isi nomor HP kalau diminta.',
          'Cek bukti yang diminta (KTP, kartu member) lalu centang *Sudah dicek*.',
          'Kalau tertulis *Boleh dipakai*, masukkan potongannya di POS, lalu tekan *Catat pemakaian*.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'POS tetap diisi sendiri',
          isi: 'Modul ini tidak mengubah bill di POS. Potongan atau item gratisnya tetap kamu masukkan di POS, sesuai angka yang muncul.' },
        { t: 'daftar', isi: [
          'Satu bill satu promo. Dua promo bisa digabung hanya kalau keduanya boleh digabung.',
          'Voucher kode unik hanya bisa dipakai sekali.',
          'Kalau nomor HP ada di *Database Klien*, nama dan tanggal lahirnya terisi sendiri. Identitas tetap diperiksa.',
          'Salah catat? Supervisor, Finance, atau Manajemen bisa *Batalkan* di daftar pemakaian dengan alasan. Kuota kembali.',
        ] },
      ],
    },
    {
      id: 'briefing', judul: 'Briefing Kru',
      isi: [
        { t: 'teks', isi: 'Program baru atau yang syaratnya berubah muncul di *Briefing saya* untuk divisi yang terkait. '
          + 'Baca tugasnya, lalu tekan *Saya sudah paham*.' },
        { t: 'teks', isi: 'Di *Hari ini*, tombol *Salin briefing* menyalin daftar promo hari ini untuk grup WhatsApp.' },
      ],
    },
    {
      id: 'program', judul: 'Membuat Program',
      isi: [
        { t: 'langkah', judul: 'Program baru', isi: [
          'Tekan *Program baru*, pilih jenisnya.',
          'Isi per langkah: *Nama*, *Manfaat*, *Waktu*, *Syarat*, *Kuota & kode*, dan *Tim* (sponsor dan partner ada langkah *Mitra*). Pindah dengan *Lanjut* dan *Kembali*, atau tekan nama langkahnya. Di langkah *Waktu*, *Libur promo* untuk tanggal di dalam masa promo yang tidak boleh dipakai: pilih, lalu tekan *Tambah tanggal*. Tombol *Terbitkan* selalu ada; kalau ada yang kurang, layar pindah ke langkahnya.',
          'Untuk promo yang hanya boleh dipakai member, centang *Khusus member reservasi* di bagian Syarat. Saat mengecek, kasir mengisi nomor HP tamu; nomor yang belum terdaftar ditolak.',
          'Layar program baru punya dua bagian: *Contoh siap pakai* (angkanya sudah terisi) dan *Buat sendiri* (pilih jenisnya, angkanya kamu isi). Contoh *Diskon member* mengisi diskon 10% (maksimal Rp25.000), khusus member, dine-in, kuota 100. Semua angkanya bisa diubah; tanggalnya diisi sendiri.',
          'Lihat contoh kartu, syarat untuk tamu, dan *Biaya kalau semua kuota terpakai* di samping.',
          'Tekan *Terbitkan*, atau *Simpan draft* kalau belum selesai.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Kapan butuh persetujuan',
          isi: 'Diskon besar, biaya maksimal di atas batas, program tanpa kuota, dan sponsor harus disetujui Manajemen. '
            + 'Revisi program yang sedang terbit juga menunggu persetujuan; versi lama tetap berlaku sampai disetujui.' },
        { t: 'daftar', isi: [
          '*Jeda* menahan pemakaian sementara, *Lanjutkan* menjalankannya lagi.',
          '*Hentikan* tidak bisa dibatalkan. Riwayat pemakaian tetap ada.',
          '*Duplikat* menyalin program untuk dibuat ulang.',
        ] },
      ],
    },
    {
      id: 'voucher', judul: 'Voucher Kode Unik',
      isi: [
        { t: 'teks', isi: 'Program dengan *Kode unik per voucher* membuat kode sebanyak kuota saat terbit. Buka programnya, tab *Voucher*.' },
        { t: 'daftar', isi: [
          '*Tandai dibagikan* mencatat berapa voucher diberikan dan kepada siapa.',
          '*Lembar cetak + QR* mengunduh halaman siap cetak. Buka berkasnya lalu cetak di kertas A4.',
          '*Kelola* menampilkan QR satu kode, atau membatalkannya. Kode pengganti dibuat otomatis.',
        ] },
      ],
    },
    {
      id: 'mitra', judul: 'Mitra & Sponsor',
      isi: [
        { t: 'teks', isi: 'Catat mitra dan *yang kita dapat sebagai imbalan*. Centang imbalan yang sudah diterima. '
          + 'Halaman mitra menunjukkan voucher yang kembali dan nilai yang kita beri.' },
      ],
    },
    {
      id: 'laporan', judul: 'Laporan',
      isi: [
        { t: 'teks', isi: 'Pilih rentang waktu untuk melihat pemakaian, potongan, HPP item gratis, dan omzet bill. Tombol *CSV* mengunduh barisnya.' },
        { t: 'catatan', nada: 'info', isi: 'Omzet bill adalah total bill yang memakai promo, bukan tambahan omzet karena promo.' },
      ],
    },
    {
      id: 'tamu', judul: 'Tampilan Tamu',
      isi: [
        { t: 'teks', isi: '*Tampilan tamu* memperlihatkan promo yang dicentang *Tampilkan di halaman tamu*. Untuk sekarang hanya bisa dibuka dari Office. '
          + '*Data untuk website* menyalin datanya.' },
      ],
    },
  ],
} satisfies Panduan
