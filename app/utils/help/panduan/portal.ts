/*
  PANDUAN: Office & Cara Masuk
  ---------------------------------------------------------------------------
  Satu-satunya bab yang TIDAK dijaga kunci izin (lihat `izin:null` di
  daftar.js), karena isinya tentang portalnya sendiri, dan setiap orang yang
  bisa membuka Help memang perlu membacanya.

  Kunci yang didaftarkan di bawah HARUS sama dengan nama berkas ini ('portal').
  Kalau berbeda, mesinnya memuat berkas ini dengan selamat lalu mendapati tidak
  ada yang terdaftar, dan babnya berbunyi "Panduan gagal dimuat".
*/
import type { Panduan } from '../tipe'

export default {
  key: 'portal',
  ringkas: 'Office adalah pintu masuk ke semua modul Laksamana Muda. Satu akun, satu PIN, '
    + 'lalu pilih modul yang mau dibuka.',
  untuk: 'semua kru',

  bagian: [

    {
      id: 'tentang', judul: 'Tentang Office',
      isi: [
        { t: 'teks', isi: 'Office bukan aplikasi yang berisi data. Ia halaman pemilih: tempat kamu '
          + 'masuk sekali, lalu membuka modul yang kamu perlukan tanpa login lagi di tiap modul.' },
        { t: 'teks', isi: 'Kartu yang muncul di Office adalah modul yang boleh kamu buka. Kru lain '
          + 'yang membuka Office dengan akunnya sendiri bisa melihat kartu yang berbeda, dan itu '
          + 'memang seharusnya begitu.' },
        { t: 'gambar', berkas: 'portal/beranda.png',
          teks: 'Halaman Office sesudah berhasil masuk, dengan kartu modul dikelompokkan per bidang.',
          tandai: [
            'Nama kamu dan tombol keluar, di bagian atas.',
            'Kelompok kartu: Operasional, Tim & Kru, Marketing & Event, Bisnis & Target.',
            'Satu kartu sama dengan satu modul. Menekannya membuka modul itu.',
          ] },
        { t: 'catatan', nada: 'info', judul: 'Notifikasi di HP',
          isi: 'Di HP, Beranda menampilkan ajakan *Aktifkan notifikasi di HP ini*. Tekan *Aktifkan* sekali, lalu '
            + 'izinkan. Sesudah itu order Stock, approval order, task, dan agenda yang menyangkut kamu muncul '
            + 'sebagai notifikasi. Di iPhone, pasang Office ke layar utama dulu dan buka dari ikon itu.' },
        { t: 'catatan', nada: 'info', judul: 'Mengurutkan tabel',
          isi: 'Di semua modul, judul kolom tabel yang bertanda panah bisa ditekan untuk mengurutkan: tekan sekali '
            + 'untuk naik (A–Z, kecil ke besar, tanggal lama ke baru), sekali lagi untuk turun, dan sekali lagi untuk '
            + 'kembali ke urutan semula. Tabel berhalaman umumnya diurutkan seluruh datanya lalu kembali ke halaman 1; '
            + 'tabel yang datanya dimuat per halaman dari server (mis. Log Purchasing) hanya mengurutkan halaman yang tampil.' },
        { t: 'catatan', nada: 'info', judul: 'Tabel berhalaman',
          isi: 'Di semua modul, tabel yang isinya lebih dari 25 baris ditampilkan per halaman. Di bawah tabel ada bilah '
            + '"Menampilkan 1–25 dari …": tekan nomor halaman atau panah untuk pindah, dan pilih *Per halaman* 25, 50 '
            + 'atau 100 untuk menampilkan lebih banyak baris sekaligus. Mengurutkan kolom kembali ke halaman 1.' },
      ],
    },

    {
      id: 'masuk', judul: 'Cara Masuk',
      isi: [
        { t: 'langkah', isi: [
          'Buka alamat Office di peramban (Chrome atau Safari di HP juga bisa).',
          'Isi kotak pertama dengan *nama panggilan* atau *nama lengkap* kamu, sesuai yang terdaftar di Office.',
          'Isi *PIN* kamu. PIN adalah angka, bukan kata sandi berhuruf.',
          'Tekan *Masuk*. Kalau berhasil, kartu modul langsung muncul.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'PIN awal',
          isi: 'Akun baru, akun yang PIN-nya direset admin, dan akun yang PIN-nya masih *1111* atau '
            + 'terlalu mudah ditebak (angka kembar seperti 0000, berurutan seperti 1234 atau 9876) '
            + 'langsung diminta membuat PIN sendiri begitu masuk, sebelum bisa membuka modul apa pun. '
            + 'PIN seperti itu juga tidak bisa dipilih sebagai PIN baru.' },
        { t: 'catatan', nada: 'awas', judul: 'Ganti dalam 7 hari',
          isi: 'Akun yang masih memakai PIN 1111 atau PIN mudah ditebak 7 hari setelah diminta ganti '
            + 'akan *dikunci*. Datanya tetap aman, tetapi akun tidak bisa dipakai sampai HRD memberi PIN baru. '
            + 'Salah PIN 10 kali dalam 15 menit juga membuat login ditahan sementara.' },
        { t: 'catatan', nada: 'info', judul: 'Berapa lama tidak perlu login lagi',
          isi: 'Sesi bertahan *24 jam* di peramban yang sama. Sesudah itu Office akan meminta nama '
            + 'dan PIN sekali lagi. Menutup tab tidak membuat kamu keluar. Kalau PIN diganti atau '
            + 'direset, perangkat lain yang memakai akun itu langsung diminta masuk lagi.' },
      ],
    },

    {
      id: 'buka-modul', judul: 'Membuka Modul',
      isi: [
        { t: 'langkah', isi: [
          'Cari kartu modul yang kamu perlukan. Kartunya dikelompokkan per bidang kerja.',
          'Tekan kartunya. Modul terbuka di halaman yang sama.',
          'Untuk kembali, pakai tombol *Keluar* atau *Kembali ke Office* di dalam modul itu.',
        ] },
        { t: 'catatan', nada: 'info', judul: '"Keluar" di dalam modul bukan logout',
          isi: 'Di kebanyakan modul, tombol keluar berarti *kembali ke Office*, bukan mengakhiri '
            + 'sesimu. Untuk benar-benar keluar, pakai tombol keluar yang ada di halaman Office.' },
        { t: 'teks', isi: 'Beberapa modul berisi lebih dari satu panel, misalnya Stock dan Finance. '
          + 'Kartunya membuka halaman pemilih panel dulu, baru panelnya. Panel yang tidak boleh '
          + 'kamu buka tidak ditampilkan di pemilih itu.' },
      ],
    },

    {
      id: 'akses', judul: 'Kalau Sebuah Modul Tidak Muncul',
      isi: [
        { t: 'teks', isi: 'Kartu modul yang tidak muncul hampir selalu berarti satu hal: akun kamu '
          + 'belum diberi akses ke modul itu. Ini bukan kerusakan, dan memuat ulang halaman '
          + 'tidak akan memunculkannya.' },
        { t: 'tabel',
          kepala: ['Yang kamu lihat', 'Artinya', 'Yang perlu dilakukan'],
          baris: [
            ['Kartunya tidak ada sama sekali',
              'Akun kamu belum dicentang untuk modul itu.',
              'Minta admin Office mencentangkannya di *Kelola Akses*.'],
            ['Kartunya ada, tapi begitu ditekan kembali lagi ke Office',
              'Kamu punya kartu modulnya, tapi tidak punya kunci panel di dalamnya.',
              'Sebutkan panel mana yang kamu perlukan saat meminta akses.'],
            ['Diminta login lagi padahal tadi sudah masuk',
              'Sesi 24 jam kamu sudah habis, PIN akunmu baru diganti, atau kamu membukanya dari peramban lain.',
              'Masuk sekali lagi dengan nama dan PIN yang sama.'],
            ['"Akun kamu dikunci karena PIN tidak diganti dalam 7 hari"',
              'PIN lamamu 1111 atau mudah ditebak dan tidak diganti dalam 7 hari.',
              'Minta PIN baru ke HRD, masuk dengan PIN itu, lalu buat PIN sendiri.'],
            ['"Terlalu banyak percobaan yang salah"',
              'PIN salah 10 kali dalam 15 menit, jadi login ditahan sementara.',
              'Tunggu 15 menit, lalu masuk dengan PIN yang benar.'],
            ['"Nama pengguna atau PIN salah" padahal yakin benar',
              'Bisa berarti nama yang diketik bukan nama yang terdaftar.',
              'Coba nama lengkap, lalu nama panggilan. Kalau tetap, hubungi admin.'],
          ] },
        { t: 'catatan', nada: 'info', judul: 'Database Klien: satu tempat untuk data klien',
          isi: 'Kartu *Database Klien* di Marketing & Event berisi semua klien, perorangan dan perusahaan, dalam satu tabel. '
            + 'Kartu ini terbuka untuk yang punya akses Marketing dan hak Database Klien di Marketing › Kelola Akses. '
            + 'Menu *Database Client* di Marketing dan kartu *Database & Ulang Tahun Klien* sudah pindah ke sini; '
            + 'ulang tahun klien ada di Marketing › *Ulang tahun klien*.' },
        { t: 'catatan', nada: 'awas', judul: 'Akses di Office dan akses di dalam modul itu dua hal',
          isi: 'Akses Office menentukan modul mana yang bisa kamu buka. Di dalam modulnya sendiri '
            + 'masih ada pengaturan siapa boleh melihat dan siapa boleh mengubah halaman tertentu. '
            + 'Jadi bisa saja kamu bisa membuka sebuah modul tapi tombol simpannya tidak muncul. '
            + 'Itu diatur admin modul yang bersangkutan, bukan admin Office.' },
      ],
    },

    {
      id: 'help', judul: 'Tentang Panduan Sistem Ini',
      isi: [
        { t: 'teks', isi: 'Halaman yang sedang kamu baca hanya berisi panduan. Ia tidak menyimpan '
          + 'dan tidak mengubah apa pun: gambar di dalamnya adalah tangkapan layar, bukan '
          + 'tombol. Semua pekerjaan tetap dilakukan di modul aslinya.' },
        { t: 'daftar', isi: [
          'Daftar panduan di kiri mengikuti hak akses kamu, sama persis dengan kartu di Office.',
          'Kotak *Cari panduan* menyisir seluruh panduan yang boleh kamu baca, termasuk isi tiap bagiannya.',
          'Bab bertanda *Segera* berarti modulnya sudah jalan, panduannya yang belum ditulis.',
        ] },
        { t: 'tanya', isi: [
          { t: 'Kenapa daftar panduan saya lebih pendek daripada punya rekan kerja?',
            j: 'Karena Help hanya menampilkan modul yang boleh kamu buka. Daftar yang lebih panjang '
              + 'berarti orang itu memegang kunci modul yang lebih banyak, bukan berarti Help kamu rusak.' },
          { t: 'Saya menemukan langkah di panduan yang tidak cocok dengan layar saya.',
            j: 'Modulnya mungkin sudah berubah sesudah panduannya ditulis. Laporkan ke admin Office '
              + 'supaya panduannya diperbarui, dan sementara itu ikuti layar yang sebenarnya, bukan panduannya.' },
          { t: 'Bisakah saya membuka modul lewat gambar di panduan?',
            j: 'Tidak. Gambar di sini sengaja hanya gambar. Bukalah modulnya lewat kartu di Office.' },
        ] },
      ],
    },

  ],
} satisfies Panduan
