/*
  PANDUAN: Database Klien
  ---------------------------------------------------------------------------
  Kuncinya 'klien'. Kartu Database Klien: satu halaman berisi semua klien
  Marketing, perorangan dan perusahaan, dalam satu tabel (app/pages/klien).
  Dibuka dengan akses Marketing dan hak Database Klien di Marketing › Kelola
  Akses. Fitur yang memakai kliennya ada di bab Marketing.
*/
import type { Panduan } from '../tipe'

export default {
  key: 'klien',
  ringkas: 'Semua klien dalam satu tabel, perorangan dan perusahaan: mencari, menyaring, menambah, mengubah, '
    + 'serta Export dan Import Excel.',
  untuk: 'tim marketing dan manajemen',

  bagian: [

    {
      id: 'tentang', judul: 'Satu Tempat untuk Data Klien',
      isi: [
        { t: 'teks', isi: 'Kartu *Database Klien* adalah tempat semua data klien di Office. Fitur Marketing memakai klien dari sini: '
          + 'Antrian Follow Up, Broadcast WhatsApp, Ulang tahun klien, serta Sales Pipeline & Event. Klien yang ditambah atau '
          + 'diubah di sini langsung terlihat di sana, dan sebaliknya.' },
        { t: 'catatan', nada: 'info', judul: 'Dulu menu Database Client di Marketing',
          isi: 'Sejak 23 Desember 2026 menu *Database Client* di Marketing pindah ke kartu ini, lengkap dengan isinya. Alamat lamanya '
            + 'otomatis membuka halaman ini. Kartu Database Klien sebelumnya berisi data contoh untuk uji coba; data contoh itu sudah tidak dipakai.' },
        { t: 'tabel',
          kepala: ['Yang ingin dilakukan', 'Tempatnya'],
          baris: [
            ['Mencari, menambah, atau mengubah klien', 'Kartu *Database Klien* (halaman ini)'],
            ['Menghubungi klien yang jadwal follow up-nya tiba', 'Marketing › *Antrian Follow Up*'],
            ['Mengirim promo ke banyak klien', 'Marketing › *Broadcast WhatsApp*'],
            ['Mengucapkan ulang tahun', 'Marketing › *Ulang tahun klien*'],
            ['Mencatat peluang dan event klien', 'Marketing › *Sales Pipeline & Event*'],
          ] },
        { t: 'teks', isi: 'Yang bisa membuka kartu ini: yang punya akses Marketing dan hak *Database Klien* di Marketing › *Kelola Akses*. '
          + 'Menambah, mengubah, dan Import butuh hak ubahnya; tanpa itu, datanya hanya bisa dilihat.' },
      ],
    },

    {
      id: 'perorangan-perusahaan', judul: 'Perorangan dan Perusahaan',
      isi: [
        { t: 'teks', isi: 'Tombol *Semua*, *Perorangan*, dan *Perusahaan* di atas tabel memisahkan kliennya. Angka di setiap tombol '
          + 'adalah jumlah klien yang tampil kalau tombol itu dipilih, mengikuti pencarian dan saringan lainnya.' },
        { t: 'tabel',
          kepala: ['Jenis', 'Artinya', 'Di tabel'],
          baris: [
            ['Perorangan', '*Perusahaan / Organisasi* di data klien kosong. Tulisan seperti "Perorangan" atau "-" dianggap kosong.', 'Nama klien, di bawahnya *Perorangan*.'],
            ['Perusahaan', '*Perusahaan / Organisasi* terisi.', 'Nama perusahaan ditulis tebal, di bawahnya orang yang dihubungi.'],
          ] },
        { t: 'daftar', isi: [
          'Orang yang dihubungi adalah *Nama* klien. Kalau *Nama* hanya mengulang nama perusahaannya (misalnya *CV Melati Jaya*), yang tampil adalah *PIC (sisi client)*.',
          'Kalau PIC-nya juga belum diisi, tertulis *PIC belum diisi*. Tekan nama kliennya, *Edit*, lalu isi *PIC (sisi client)*.',
          'Satu perusahaan bisa punya beberapa klien, satu untuk setiap PIC. Kartu *Total Client* menulis berapa klien perorangan, dan berapa klien dari berapa perusahaan.',
          'Pencarian juga membaca nama PIC, jadi mengetik *Bu Melati* menemukan CV Melati Jaya.',
        ] },
      ],
    },

    {
      id: 'mencari', judul: 'Mencari dan Menyaring',
      isi: [
        { t: 'langkah', judul: 'Mencari klien', isi: [
          'Ketik di kotak *Cari*: nama, perusahaan, PIC, nomor HP, email, atau Instagram.',
          'Persempit dengan saringan di bawahnya: hubungan (misalnya *Pernah deal*), *Source*, *Industri*, *Jumlah orang*, dan *Tanggal lahir*. Angka di setiap pilihan adalah jumlah kliennya; *belum diisi* menunjukkan yang perlu dilengkapi.',
          'Tekan judul kolom untuk mengurutkan.',
          'Tekan nama klien untuk membuka kartunya: riwayat event, follow up, profil, dan tombol *Edit*.',
        ] },
        { t: 'langkah', judul: 'Mencari klien menurut ulang tahunnya', isi: [
          'Baris bertanda kue di bawah nama klien menunjukkan tanggal ulang tahun berikutnya dan berapa hari lagi. Yang tinggal 7 hari atau kurang ditulis tebal.',
          'Tekan *Ultah terdekat* untuk mengurutkan dari yang paling dekat. Klien tanpa tanggal lahir selalu di bawah.',
          'Saringan *Tanggal lahir* (paling kanan) berisi *Ulang tahun 30 hari ke depan* dan *Tanggal lahir belum diisi*.',
        ] },
        { t: 'daftar', isi: [
          '*Top omset* mengurutkan klien menurut belanja dari event yang sudah selesai; *Top jumlah event* menurut jumlah event yang jadi (Confirmed, Deal, atau Event Done).',
          'Peringkat itu dihitung per bulan (*Bulanan*, pilih bulannya). Pilih *Selama buat event* untuk semua waktu. Daftar *Semua client* dan kartu total selalu semua waktu.',
          'Bintang di sebelah nama menandai klien VIP: total belanja dari event yang selesai di atas Rp20 juta.',
          'Di bawah *Next FU* tertulis kapan klien itu terakhir dihubungi.',
        ] },
      ],
    },

    {
      id: 'menambah', judul: 'Menambah dan Mengubah Klien',
      isi: [
        { t: 'langkah', judul: 'Klien baru', isi: [
          'Tekan *Client Baru* di kanan atas.',
          'Isi nama dan nomor WhatsApp. Untuk klien perusahaan, isi *Perusahaan / Organisasi*, lalu nama orang yang dihubungi di *Nama*, atau di *PIC (sisi client)*.',
          'Simpan. Klien baru langsung bisa dipilih di Marketing, misalnya saat membuat event.',
        ] },
        { t: 'daftar', isi: [
          'Klien yang dibuat dari form event lewat *+ Client baru* juga masuk ke sini sebagai Lead.',
          'Profil & izin WhatsApp diisi di form klien. Penjelasannya ada di bab Marketing, bagian *Profil Klien & Izin WhatsApp*.',
          'Mencatat follow up bisa dari kartu klien. Antrean semua follow up ada di Marketing › *Antrian Follow Up*.',
        ] },
      ],
    },

    {
      id: 'excel', judul: 'Export dan Import Excel',
      isi: [
        { t: 'langkah', judul: 'Export', isi: [
          'Atur pencarian, tombol Perorangan / Perusahaan, dan saringannya lebih dulu: yang diekspor hanya klien yang sedang tampil.',
          'Tekan *Export Excel*. Berkasnya bisa dibuka di Excel atau Google Sheets.',
        ] },
        { t: 'langkah', judul: 'Import', isi: [
          'Tekan *Import Excel* lalu pilih berkasnya. Paling aman, mulai dari berkas hasil Export supaya kolomnya sama.',
          'Office menampilkan dulu klien yang akan ditambah dan yang akan diubah. Belum ada yang berubah.',
          'Periksa daftarnya, lalu tekan *Terapkan*. Setelah itu perubahan tidak bisa dibatalkan.',
        ] },
        { t: 'daftar', isi: [
          'Baris di Excel dicocokkan dengan klien yang sudah ada menurut ID, lalu nomor HP, lalu nama. Yang tidak cocok menjadi klien baru.',
          'Isian yang tidak terbaca tidak mengubah datanya; barisnya disebut di laporan Import.',
        ] },
      ],
    },

    {
      id: 'menyusul', judul: 'Yang Menyusul',
      isi: [
        { t: 'teks', isi: 'Rancangan Database Klien punya fitur lain: member & poin, siapa ditawari apa, catat tamu, analitik, '
          + 'kategori & event, tingkat klien, dan form tamu. Fitur-fitur itu akan dipindah ke Marketing satu per satu, dan '
          + 'memakai klien dari kartu ini. Sampai saat itu fitur tersebut belum ada di Office.' },
        { t: 'catatan', nada: 'awas', judul: 'Klien yang tercatat dua kali belum ditandai',
          isi: 'Satu orang bisa saja tercatat sebagai dua klien, misalnya dengan nomor HP yang sama. Pemeriksaannya menyusul. '
            + 'Sebelum menambah klien baru, cari dulu nomor HP-nya.' },
      ],
    },
  ],
} satisfies Panduan
