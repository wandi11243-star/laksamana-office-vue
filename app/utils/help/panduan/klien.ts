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
    + 'melihat tingkat klien dan klien tidur, riwayat reservasi, menyimpan segmen, menggabungkan data dobel, serta Export dan Import Excel.',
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
          + 'Menambah, mengubah, Import, menghapus, menggabungkan klien, serta menyimpan segmen butuh hak ubahnya; tanpa itu, datanya hanya bisa dilihat.' },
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
          'Ketik di kotak *Cari*: nama, perusahaan, PIC, nomor HP, email, atau Instagram. Nomor HP ketemu apa pun cara menulisnya: 0812…, 62812…, atau +62 812….',
          'Persempit dengan saringan di bawahnya: hubungan (misalnya *Pernah deal*), *Source*, *Industri*, *Jumlah orang*, *Acara rutin*, *Tanggal lahir*, *Tingkat*, dan *Keaktifan*. Angka di setiap pilihan adalah jumlah kliennya; *belum diisi* menunjukkan yang perlu dilengkapi.',
          'Ingin tahu siapa saja yang biasa mengadakan acara tertentu (misalnya *Boxing* atau *Bukber*)? Pilih di saringan *Acara rutin*. Klien dengan beberapa acara muncul di setiap acaranya.',
          'Tekan judul kolom untuk mengurutkan.',
          'Tekan nama klien untuk membuka kartunya. Di atas ada nama, tandanya, dan tombol *WhatsApp*, *Follow Up*, *Edit*, serta hapus. '
          + 'Di bawahnya angka penting (total belanja, jumlah event, event terakhir), lalu riwayat event, riwayat reservasi, data diri, profil & izin, dan riwayat follow up. '
          + 'Akun yang punya akses *Reservasi* juga melihat berapa kali klien datang lewat reservasi dan rombongan terbesarnya.',
        ] },
        { t: 'langkah', judul: 'Mencari klien menurut ulang tahunnya', isi: [
          'Baris bertanda kue di bawah nama klien menunjukkan tanggal ulang tahun berikutnya dan berapa hari lagi. Yang tinggal 7 hari atau kurang ditulis tebal.',
          'Siapa saja yang ulang tahun dalam 60 hari ke depan ada di Marketing › *Ulang tahun klien*, lengkap dengan ucapan dan hadiahnya.',
          'Saringan *Tanggal lahir* berisi *Tanggal lahir belum diisi*: klien yang tanggal lahirnya perlu ditanyakan.',
        ] },
        { t: 'daftar', isi: [
          '*Top omset* mengurutkan klien menurut belanja dari event yang sudah selesai; *Top jumlah event* menurut jumlah event yang jadi (Confirmed, Deal, atau Event Done).',
          'Peringkat itu dihitung per bulan (*Bulanan*, pilih bulannya). Pilih *Selama buat event* untuk semua waktu. Daftar *Semua client* dan kartu total selalu semua waktu.',
          'Tanda di bawah nama klien menunjukkan tingkatnya (VIP, Loyal, Regular) dan keaktifannya (*Aktif*, *Mulai jarang*, atau *Klien tidur*). Klien yang belum pernah event tidak diberi tanda keaktifan. Lihat bagian *Tingkat Klien dan Klien Tidur*.',
          'Di bawah *Next FU* tertulis kapan klien itu terakhir dihubungi.',
        ] },
      ],
    },

    {
      id: 'reservasi', judul: 'Riwayat Reservasi di Kartu Klien',
      isi: [
        { t: 'teks', isi: 'Di kartu klien, bagian *Riwayat Reservasi* menunjukkan berapa kali klien itu *datang*, kapan terakhir, '
          + 'berapa yang akan datang, berapa kali tidak datang, dan daftar reservasinya. Datanya dibaca dari menu Reservasi, '
          + 'tidak perlu diisi ulang.' },
        { t: 'daftar', isi: [
          'Hanya tampil untuk akun yang punya akses *Reservasi*.',
          'Reservasi dicocokkan lewat *nomor HP* klien, apa pun cara menulisnya. Isi satu nomor saja. Klien tanpa nomor atau dengan nomor kurang dari 8 angka, dan reservasi dengan nomor lain, tidak ikut.',
          '*Datang* hanya dihitung dari reservasi berstatus *Datang*. Dua meja pada hari yang sama dihitung satu kali datang.',
          'Kalau ada reservasi yang sudah lewat tetapi masih *Confirmed*, kartunya menyebut jumlahnya. Tandai di menu Reservasi supaya hitungannya benar.',
          'Kalau satu nomor dipakai beberapa klien, muncul peringatan karena riwayatnya bisa tercampur.',
          'Angka ini *tidak ikut* hitungan tingkat dan keaktifan, yang tetap dari event, supaya sama di semua akun.',
        ] },
      ],
    },

    {
      id: 'segmen', judul: 'Segmen Tersimpan',
      isi: [
        { t: 'teks', isi: '*Segmen* adalah gabungan saringan yang disimpan dengan nama, misalnya *VIP yang mulai jarang*, supaya tidak '
          + 'perlu dipilih ulang. Tombol segmen ada di atas saringan Database Klien, dan *dipakai bersama semua kru*.' },
        { t: 'langkah', judul: 'Menyimpan segmen', isi: [
          'Pilih saringannya (termasuk pencarian dan tombol Perorangan / Perusahaan, kalau perlu).',
          'Tekan *Simpan segmen*, beri nama, periksa daftar saringannya, lalu *Simpan*.',
        ] },
        { t: 'langkah', judul: 'Memakai dan menghapus', isi: [
          'Tekan nama segmen: tabelnya langsung tersaring. Tekan sekali lagi, atau *Hapus filter*, untuk menampilkan semua klien.',
          'Untuk menghapus segmen, tekan dulu namanya, lalu *Hapus segmen* dan setujui konfirmasinya. Data kliennya tidak ikut terhapus.',
        ] },
        { t: 'daftar', isi: [
          'Yang disimpan saringannya, bukan daftar nama. Klien yang kemudian cocok ikut masuk, yang tidak cocok lagi keluar.',
          'Begitu salah satu saringan diubah, segmennya tidak lagi aktif. Segmennya sendiri tidak berubah; untuk mengganti isinya, hapus lalu simpan lagi.',
          'Peringkat *Top omset* dan bulannya tidak ikut disimpan.',
          'Di Marketing › *Broadcast WhatsApp*, segmen bisa dipilih sebagai penerima.',
        ] },
      ],
    },

    {
      id: 'tingkat', judul: 'Tingkat Klien dan Klien Tidur',
      isi: [
        { t: 'teks', isi: 'Setiap klien punya dua tanda yang dihitung sendiri dari event-nya, jadi tidak ada yang perlu diisi. '
          + '*Tingkat* menunjukkan seberapa sering dan seberapa banyak ia belanja setahun terakhir. *Keaktifan* menunjukkan '
          + 'sudah berapa lama ia tidak datang.' },
        { t: 'tabel',
          kepala: ['Tingkat', 'Syarat bawaan, dalam 12 bulan terakhir', 'Usulan hadiah ulang tahun'],
          baris: [
            ['VIP', '10 event, atau belanja Rp50 juta', 'Kue ulang tahun + kartu ucapan'],
            ['Loyal', '5 event, atau belanja Rp3 juta', 'Dessert gratis saat datang'],
            ['Regular', '2 event', 'Voucher minuman'],
            ['Baru', 'Belum memenuhi syarat di atas', 'Ucapan WhatsApp'],
          ] },
        { t: 'tabel',
          kepala: ['Keaktifan', 'Artinya (angka bawaan)'],
          baris: [
            ['Aktif', 'Terakhir datang 180 hari lalu atau kurang, atau sudah punya event berikutnya'],
            ['Mulai jarang', 'Terakhir datang 181 sampai 365 hari lalu'],
            ['Klien tidur', 'Terakhir datang lebih dari setahun (365 hari) lalu. Ini yang perlu dihubungi lagi'],
            ['Belum pernah event', 'Belum ada event yang jadi'],
          ] },
        { t: 'daftar', isi: [
          'Jumlah event dan belanja untuk tingkat hanya dari event berstatus *Event Done*. Event yang sudah lewat tapi belum ditandai *Event Done* belum menambah tingkat.',
          'Untuk keaktifan, event *Confirmed* atau *Deal* yang tanggalnya sudah lewat tetap dihitung sebagai datang.',
          '*Lead*, *Follow Up*, *Quotation*, dan *Lost* tidak dihitung.',
          'Di kartu klien, tulisan *Alasan tingkat* menyebut berapa event dan berapa rupiah; kapan terakhir datang tertulis di kotak *Event terakhir*.',
          'Pakai saringan *Tingkat* dan *Keaktifan* untuk mencari, misalnya *Klien tidur* yang tingkatnya masih *VIP* atau *Loyal*. *Export Excel* menyertakan kedua kolomnya.',
        ] },
        { t: 'langkah', judul: 'Mengubah angkanya', isi: [
          'Buka menu *Pengaturan* di Database Klien, lalu tekan *Ubah aturan*.',
          'Ubah jumlah event, total belanja, atau batas harinya. Isi 0 untuk tidak memakai sebuah syarat.',
          'Di bawah form terlihat berapa klien yang akan masuk tiap tingkat dengan angka itu.',
          'Tekan *Simpan aturan*. Berlaku untuk semua kru, dan tercatat di Log Activity.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Sesuaikan angkanya sesuai keadaan',
          isi: 'Angka bawaan dibuat untuk bisnis event: nilai satu acara bisa puluhan juta, dan banyak klien hanya mengadakan '
            + 'acara setahun sekali. Kalau terlalu banyak atau terlalu sedikit klien yang masuk suatu tingkat, ubah di *Pengaturan* › *Aturan tingkat klien*; '
            + 'jumlahnya terlihat sebelum disimpan.' },
      ],
    },

    {
      id: 'pengaturan', judul: 'Halaman Pengaturan',
      isi: [
        { t: 'teks', isi: 'Menu *Pengaturan* di Database Klien berisi aturan yang dipakai bersama semua kru. Menu ini tampil untuk yang boleh membuka Marketing › *Pengaturan*.' },
        { t: 'tabel',
          kepala: ['Bagian', 'Yang bisa diubah'],
          baris: [
            ['Aturan tingkat klien', 'Syarat VIP, Loyal, Regular, serta batas hari keaktifan.'],
            ['Segmen tersimpan', 'Ganti nama atau hapus segmen (butuh hak ubah Database Klien). Membuat segmen tetap dari halaman Database Klien.'],
            ['Broadcast WhatsApp', 'Jeda per klien (bawaan 7 hari, 1 sampai 90) dan batas pesan per orang per hari (bawaan 80, 1 sampai 200).'],
            ['Usulan hadiah ulang tahun', 'Teks usulan tiap tingkat dan HUT perusahaan. Yang dikosongkan kembali ke bawaan.'],
          ] },
        { t: 'catatan', nada: 'awas', judul: 'Batas broadcast',
          isi: 'Angka bawaan dibuat supaya nomor WhatsApp tidak diblokir. Menaikkan batas harian atau memperpendek jeda menambah risikonya.' },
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
        { t: 'catatan', nada: 'info', judul: 'Tanggal lahir klien perusahaan',
          isi: 'Begitu *Perusahaan / Organisasi* diisi, kolom tanggal lahir berubah menjadi *Tanggal Lahir PIC*: tanggal lahir orang yang dihubungi, bukan perusahaan. '
            + 'Ulang tahun perusahaannya diisi di *HUT perusahaan* (bagian Profil & izin). Keduanya muncul di Marketing › *Ulang tahun klien* dengan ucapan masing-masing.' },
        { t: 'langkah', judul: 'Kalau muncul "Nomor ini sudah tercatat"', isi: [
          'Kotak kuning di bawah *No. HP / WhatsApp* berarti nomor itu sudah dipakai klien lain. Cara menulisnya tidak berpengaruh: 0812…, 62812…, dan +62 812… dianggap satu nomor.',
          'Kalau orangnya sama, tekan *Pakai data ini*. Form berubah menjadi *Edit Client* untuk klien yang sudah ada. Datanya tidak diganti; yang tadi kamu ketik hanya mengisi kolom yang masih kosong. Periksa, lalu tekan *Simpan Perubahan*.',
          'Kalau nomornya memang dipakai bersama, misalnya nomor kantor, centang *Tetap simpan sebagai klien baru*, lalu simpan. Catatannya masuk Log Activity.',
          'Tanpa salah satu dari dua pilihan itu, klien baru tidak bisa disimpan.',
        ] },
        { t: 'daftar', isi: [
          'Klien yang dibuat dari form event lewat *+ Client baru* juga masuk ke sini sebagai Lead. Nomornya diperiksa dengan cara yang sama; di sana *Pakai data ini* memilih klien yang sudah ada.',
          'Saat mengubah klien, pemeriksaan hanya muncul kalau nomornya diganti menjadi nomor klien lain.',
          'Profil & izin WhatsApp diisi di form klien. Penjelasannya ada di bab Marketing, bagian *Profil Klien & Izin WhatsApp*.',
          'Mencatat follow up bisa dari kartu klien. Antrean semua follow up ada di Marketing › *Antrian Follow Up*.',
        ] },
      ],
    },

    {
      id: 'dobel', judul: 'Menggabungkan Data Dobel',
      isi: [
        { t: 'teks', isi: 'Klien yang tercatat dua kali membuat riwayat, omset, dan tingkatnya terbagi dua. Tombol *Data dobel* di kanan atas '
          + 'menunjukkan berapa pasangan yang perlu diperiksa. Tombol ini tampil untuk yang boleh menghapus klien, karena '
          + 'menggabungkan berarti menghapus salah satu datanya.' },
        { t: 'tabel',
          kepala: ['Pasangan muncul karena', 'Keterangan'],
          baris: [
            ['Nomor HP sama', '0812…, 62812…, dan +62 812… dianggap satu nomor.'],
            ['Email sama', 'Huruf besar dan kecil dianggap sama.'],
            ['Nama sama', 'Nama orang yang dihubungi, tanpa sapaan seperti Pak atau Bu. Perusahaan yang sama dengan PIC berbeda tidak dianggap dobel.'],
          ] },
        { t: 'langkah', judul: 'Menggabungkan', isi: [
          'Tekan *Data dobel*, baca kedua datanya, lalu tekan *Gabungkan*.',
          'Pilih data yang dipakai. Office sudah memilihkan yang event dan isiannya paling banyak; bisa ditukar.',
          'Periksa *Hasil setelah digabung* dan baris *Ikut dipindahkan*. Isian bertanda *dari data kedua* diambil dari data yang akan dihapus.',
          'Tekan *Gabungkan*. Muncul konfirmasi berisi data yang dipakai, yang dihapus, dan yang ikut dipindahkan. Tekan *Ya, gabungkan*.',
        ] },
        { t: 'daftar', isi: [
          'Kalau kedua data punya isian berbeda, data yang dipakai menang. Nama, nomor HP, email, dan isian lain dari data kedua ditulis di *Catatan*.',
          'Kolom yang kosong diisi dari data kedua.',
          'Kalau salah satunya *Tidak mau dikirimi promo*, hasilnya tetap *Tidak mau*.',
          'Event, follow up, reservasi VIP, riwayat dan daftar penerima broadcast ikut pindah. Acara rutin disatukan; jadwal follow up yang dipakai yang lebih dulu.',
          'Data kedua dihapus paling akhir. Kalau prosesnya terputus di tengah (misalnya internet mati), kedua data masih ada: ulangi *Gabungkan*.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'Penggabungan tidak bisa dibatalkan',
          isi: 'Tidak ada tombol untuk memisahkan lagi. Kalau belum yakin keduanya orang yang sama, jangan digabung dulu; tanyakan ke kliennya.' },
        { t: 'langkah', judul: 'Kalau ternyata dua orang berbeda', isi: [
          'Tekan *Bukan orang yang sama*, lalu *Ya, berbeda* pada konfirmasinya. Pasangan itu tidak muncul lagi di daftar siapa pun.',
          'Salah tekan? Di bagian bawah daftar, tekan *Lihat … pasangan yang ditandai beda*, lalu *Periksa lagi*.',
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
          'Baris di Excel dicocokkan dengan klien yang sudah ada menurut ID, lalu nomor HP (apa pun cara menulisnya), lalu nama. Yang tidak cocok menjadi klien baru.',
          'Dua baris baru dengan nomor HP yang sama tidak menjadi dua klien: baris kedua dilewati dan disebut di laporan Import. Satukan dulu di berkasnya.',
          'Isian yang tidak terbaca tidak mengubah datanya; barisnya disebut di laporan Import.',
        ] },
      ],
    },

    {
      id: 'menyusul', judul: 'Yang Menyusul',
      isi: [
        { t: 'teks', isi: 'Rancangan Database Klien punya fitur lain: member & poin, siapa ditawari apa, catat tamu, analitik, '
          + 'kategori & event, dan form tamu. Fitur-fitur itu akan dipindah ke Marketing satu per satu, dan '
          + 'memakai klien dari kartu ini. Sampai saat itu fitur tersebut belum ada di Office.' },
      ],
    },
  ],
} satisfies Panduan
