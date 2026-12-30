/*
  PANDUAN: Database Klien
  ---------------------------------------------------------------------------
  Kuncinya 'klien'. Kartu Database Klien: semua klien Marketing, perorangan dan
  perusahaan, dalam satu tabel, ditambah ringkasan, analitik, analisa klien,
  kelompok, tawaran, dan pengaturan (app/pages/klien). Tiap klien punya kode LM-00001. Dibuka dengan akses Marketing dan hak Database Klien di Marketing › Kelola
  Akses. Fitur yang memakai kliennya ada di bab Marketing.
*/
import type { Panduan } from '../tipe'

export default {
  key: 'klien',
  ringkas: 'Semua klien, perorangan dan perusahaan: mencari, menambah, mengubah, kode klien, tingkat klien dan klien tidur, '
    + 'riwayat reservasi, segmen, ringkasan, analitik, analisa klien, perusahaan, kategori acara, tawaran paket, pengaturan, data dobel, serta Export dan Import Excel.',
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
            ['Mencari, menambah, atau mengubah klien', 'Menu *Klien*'],
            ['Melihat keadaan klien dan yang perlu dikerjakan', 'Menu *Ringkasan*'],
            ['Omset per bulan, asal klien, dan potensi', 'Menu *Ringkasan* › tab *Analitik*'],
            ['Berapa kali tiap klien buat acara, omsetnya, dan kapan terakhir', 'Menu *Analisa klien*'],
            ['Riwayat satu perusahaan, atau siapa yang pernah event apa', 'Menu *Kelompok* › tab *Perusahaan* atau *Kategori & event*'],
            ['Mencari klien yang cocok untuk sebuah paket', 'Menu *Tawaran*'],
            ['Mengubah aturan, paket, dan batas', 'Menu *Pengaturan*'],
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
      id: 'kode', judul: 'Kode Klien',
      isi: [
        { t: 'teks', isi: 'Setiap klien punya kode sendiri, misalnya *LM-00012*. Kodenya tertulis di bawah nama klien di tabel, di kartu klien, '
          + 'dan ikut di Export Excel. Pakai kode ini kalau perlu menyebut klien tanpa salah orang, misalnya dua klien yang namanya sama.' },
        { t: 'daftar', isi: [
          'Klien baru otomatis dapat kode saat disimpan, baik dari *Client Baru*, dari form event, maupun dari Import Excel. Nomornya melanjutkan kode terakhir.',
          'Kode tidak bisa diubah. Saat dua klien digabung, klien yang dipertahankan memakai kodenya sendiri; '
          + 'kalau belum punya, ia memakai kode klien yang digabung.',
          'Kolom *Kode Klien* di Export Excel hanya untuk dibaca. Mengisinya di Excel lalu Import tidak mengubah kode.',
        ] },
        { t: 'langkah', judul: 'Memberi kode ke klien lama', isi: [
          'Klien yang diinput sebelum 28 Desember 2026 belum punya kode. Buka *Pengaturan* › tab *Klien* › bagian *Kode klien*.',
          'Tekan *Beri kode ke … klien*. Office menunjukkan dulu kode yang akan diberikan, mulai dari klien yang paling lama. Tekan *Ya, beri kode*.',
          'Cukup sekali. Tombolnya hilang setelah semua klien punya kode. Yang bisa menekannya: yang punya hak ubah Database Klien.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Kalau satu kode dipakai dua klien',
          isi: 'Ini hanya bisa terjadi kalau dua orang menambah klien pada detik yang sama. Bagian *Kode klien* di Pengaturan akan menyebutnya, '
            + 'dan tombol yang sama memberi kode baru ke klien yang lebih baru. Klien yang lebih lama tetap memakai kodenya.' },
      ],
    },

    {
      id: 'mencari', judul: 'Mencari dan Menyaring',
      isi: [
        { t: 'langkah', judul: 'Mencari klien', isi: [
          'Ketik di kotak *Cari*: nama, kode klien (misalnya *LM-00012*), perusahaan, PIC, nomor HP, email, atau Instagram. Nomor HP ketemu apa pun cara menulisnya: 0812…, 62812…, atau +62 812….',
          'Persempit dengan tombol *Filter* di samping kotak cari. Panelnya berisi *Relasi* (misalnya *Pernah deal*), *Source*, *Kerja sama* (sponsor atau branding), *Industri*, *Jumlah orang*, *Acara rutin*, *Tanggal lahir*, *Tingkat*, dan *Keaktifan*. Pilih yang diperlukan, lalu tekan *Tampilkan … klien*. Saringan yang dipakai muncul sebagai tanda emas di samping tombol; tekan tandanya untuk menghapus. Angka di setiap pilihan adalah jumlah kliennya; *belum diisi* menunjukkan yang perlu dilengkapi.',
          'Klien yang menjadi *sponsor* atau pasang *branding* di event kita ditandai di form klien, bagian *Kerja sama* (boleh keduanya). Kodenya tetap kode klien yang sama. Tandanya muncul di bawah nama klien, bisa disaring di daftar klien dan Analisa Klien (dari situ bisa Export Excel atau Broadcast), dan ikut kolom *Kerja Sama* saat Export dan Import.',
          'Klien yang nomor HP-nya juga terdaftar sebagai *member reservasi* bertanda *Member MB-…* di bawah namanya, dan nomornya tertulis di kartu klien. Kode klien (*LM*) tetap; member didaftarkan dari Input Reservasi.',
          'Ingin tahu siapa saja yang biasa mengadakan acara tertentu (misalnya *Boxing* atau *Bukber*)? Pilih di saringan *Acara rutin*. Klien dengan beberapa acara muncul di setiap acaranya.',
          'Tekan judul kolom untuk mengurutkan.',
          'Tekan nama klien untuk membuka kartunya. Di atas ada nama, tandanya, dan tombol *WhatsApp*, *Follow Up*, *Edit*, serta hapus. '
          + 'Di bawahnya angka penting (total belanja, jumlah event, event terakhir), lalu riwayat event, riwayat reservasi, data diri, profil & izin, dan riwayat follow up. '
          + 'Kalau nomor HP-nya pernah memakai promo atau voucher, ada juga daftar *Promo & voucher dipakai* dari modul Promo & Voucher. '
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
          + 'perlu dipilih ulang. Tombol segmen ada di atas saringan Database Klien, dan *dipakai bersama semua kru*. Kalau belum ada segmen, barisnya baru muncul setelah sebuah saringan dipilih.' },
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
          'Tanda tingkat dan keaktifan yang sama juga tampil di bawah nama klien di *Analisa klien*, *Tawaran*, *Kategori & event*, dan di Marketing (*Antrian Follow Up*, daftar kirim *Broadcast WhatsApp*, *Ulang tahun klien*).',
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
      id: 'ringkasan', judul: 'Ringkasan',
      isi: [
        { t: 'teks', isi: 'Menu *Ringkasan* menunjukkan keadaan database klien dalam satu layar. Semua angkanya dihitung dari data klien dan event, tidak ada yang diisi.' },
        { t: 'tabel',
          kepala: ['Bagian', 'Isinya'],
          baris: [
            ['Kartu di atas', 'Total klien, klien aktif, klien tidur, dan klien baru bulan ini (menurut tanggal diinput).'],
            ['Perlu dikerjakan', 'Follow up terlambat dan hari ini, ulang tahun dan HUT 7 hari ke depan, serta tiap paket yang ada calonnya.'],
            ['Keaktifan dan Tingkat', 'Jumlah klien di tiap tanda. Tekan barisnya untuk membuka tabel klien yang sudah disaring.'],
            ['Data yang perlu dilengkapi', 'Klien tanpa nomor WhatsApp, belum ditanya izin promo, tanpa tanggal lahir, atau tanpa nama PIC. Tekan untuk melihat orangnya, lalu isi lewat *Edit*.'],
          ] },
      ],
    },

    {
      id: 'analitik', judul: 'Analitik',
      isi: [
        { t: 'teks', isi: 'Menu *Ringkasan* › tab *Analitik*. Pilih periodenya: *Bulan terakhir* lalu pilih jumlahnya (*12 bulan* sampai *1 bulan*, dihitung mundur dari hari ini), *Per tahun* lalu pilih tahunnya (misalnya *Tahun 2025*), atau *Semua waktu*. Omset dan jenis event hanya dari event berstatus *Event Done*.' },
        { t: 'daftar', isi: [
          'Persen di kartu angka (hijau naik, merah turun) membandingkan dengan periode sebelumnya yang sama panjang: misalnya 3 bulan terakhir dengan 3 bulan sebelumnya, atau sebuah tahun dengan tahun sebelumnya. Untuk tahun yang masih berjalan, pembandingnya tahun lalu sampai tanggal yang sama, supaya adil. *Semua waktu* tidak punya pembanding.',
        ] },
        { t: 'daftar', isi: [
          '*Per bulan* adalah grafik omset 12 bulan terakhir, atau Januari sampai Desember kalau sebuah tahun dipilih. Kalau memilih kurang dari 12 bulan, bulan yang masuk periode berwarna emas dan sisanya abu-abu. Arahkan kursor atau ketuk batangnya untuk melihat omset, jumlah event, dan klien baru bulan itu. *Lihat angka* menampilkannya sebagai tabel.',
          '*Potensi klien* membagi klien ke empat kelompok (lihat tabel di bawah). Tekan kelompoknya untuk membuka *Analisa klien* yang sudah disaring ke kelompok itu, lengkap dengan alasan tiap klien dan tombol broadcast.',
          '*Jenis event* dan *Asal klien* menampilkan 5 teratas; tekan *Tampilkan semua* untuk sisanya. Asal klien diambil dari *Source* klien yang diinput pada periode itu, beserta berapa yang sampai mengadakan event.',
          '*Klien kembali* adalah klien yang sudah lebih dari sekali event, dari semua klien yang pernah event, sepanjang waktu.',
          '*Belanja terbesar* berisi 5 klien teratas pada periode itu; *Lihat semua* membuka *Analisa klien* yang diurutkan menurut omset. *Yang tidak jadi* berisi 5 peluang *Lost* terbaru beserta catatan follow up-nya.',
        ] },
        { t: 'tabel',
          kepala: ['Kelompok', 'Artinya'],
          baris: [
            ['Kembangkan', 'Belanjanya belum tinggi, tetapi tandanya kuat. Ini yang paling layak didekati.'],
            ['Jaga', 'Belanja tinggi dan potensi tinggi.'],
            ['Hargai', 'Belanja tinggi, potensi biasa.'],
            ['Rawat', 'Cukup lewat promo dan broadcast.'],
          ] },
        { t: 'teks', isi: '*Skor potensi* dijumlahkan dari tanda yang ada, dan tiap tanda ditulis di bawah nama klien. Bawaannya: punya perusahaan 30, '
          + 'rombongan 10 orang ke atas 25 (6 sampai 9 orang dapat 10), makin sering event 20 (minimal 2 event dalam 90 hari, lebih banyak dari 90 hari '
          + 'sebelumnya), dua jenis event atau lebih 15, dan boleh dikirimi promo 10. Skor 45 ke atas dihitung *potensi tinggi*. *Belanja tinggi* adalah 10% '
          + 'teratas dalam 12 bulan. Semua angka ini bisa diubah di *Pengaturan*.' },
      ],
    },

    {
      id: 'analisa', judul: 'Analisa Klien',
      isi: [
        { t: 'teks', isi: 'Menu *Analisa klien* (di bawah *Klien*) berisi satu baris per klien: berapa kali ia membuat acara di Laksamana Muda, '
          + 'omset dan rata-ratanya, Marketing PIC-nya, acara terakhirnya, dan seberapa sering ia membuat acara.' },
        { t: 'tabel',
          kepala: ['Kolom', 'Artinya'],
          baris: [
            ['Acara selesai', 'Jumlah event berstatus *Event Done* pada periode yang dipilih, beserta jenis acaranya (yang paling sering dulu). *Akan datang* = event Confirmed atau Deal mulai hari ini.'],
            ['Omset dan Rata-rata', 'Jumlah tagihan event selesai pada periode itu, dan omset dibagi jumlah acaranya. Angkanya sama dengan *Total Spending* di menu *Klien*.'],
            ['Terakhir', 'Tanggal dan jenis acara selesai terakhir, dihitung dari semua waktu.'],
            ['Frekuensi', 'Berapa kali setahun klien membuat acara sejak acara pertamanya. Muncul setelah klien punya dua acara selesai; yang baru sekali ditulis *Baru sekali*.'],
          ] },
        { t: 'langkah', judul: 'Menyaring', isi: [
          'Pilih periodenya di atas: *Bulan terakhir* (12 sampai 1 bulan), *Per tahun* (lalu pilih tahunnya), atau *Semua waktu*, sama seperti di Analitik. Kartu angka di atas mengikuti saringannya.',
          'Saring menurut *Perorangan / Perusahaan*, lalu tombol *Filter* yang berisi: *Jumlah acara*, *Omset*, *Jenis acara*, *Acara terakhir*, *Frekuensi*, *Marketing PIC*, atau *Potensi*. Tekan *Tampilkan … klien* untuk menerapkan; saringan yang dipakai muncul sebagai tanda emas. '
          + 'Bawaannya hanya klien yang pernah punya acara selesai (tombol *Minimal 1 acara*); pilih *Semua klien* di tombol itu untuk melihat semuanya.',
          'Saat saringan *Kelompok potensi* dipakai, di bawah nama klien tertulis skor dan alasannya, misalnya *Rombongan sampai 90 orang*.',
          'Tekan judul kolom untuk mengurutkan, misalnya omset terbesar atau acara terakhir yang paling lama.',
          'Tekan barisnya untuk membuka kartu klien.',
        ] },
        { t: 'daftar', isi: [
          '*Export Excel* mengunduh daftar yang sedang tampil, urut seperti di layar.',
          '*Broadcast ke daftar ini* membuka form broadcast dengan klien yang sedang tampil (butuh hak ubah). Izin, jeda, dan batas harian broadcast tetap berlaku.',
          'Contoh: klien yang pernah gathering tetapi acara terakhirnya lebih dari 12 bulan lalu, untuk diajak lagi.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Beda dengan omset di Dashboard Marketing',
          isi: 'Analisa klien hanya menghitung event yang sudah terlaksana. Dashboard Marketing juga menghitung event yang baru Confirmed atau Deal, jadi angkanya bisa lebih besar.' },
      ],
    },

    {
      id: 'kelompok', judul: 'Perusahaan dan Kategori & Event',
      isi: [
        { t: 'teks', isi: 'Menu *Kelompok* › tab *Perusahaan* mengumpulkan semua kontak satu perusahaan, dengan event dan belanjanya dijumlahkan. '
          + '"PT Maju" dan "Maju" dianggap satu; ejaan lainnya disebut supaya bisa disamakan lewat *Edit*.' },
        { t: 'daftar', isi: [
          'Cari menurut nama perusahaan atau nama kontak, atau tekan tombol *Industri* di samping kotak cari untuk menyaring.',
          'Tekan perusahaannya untuk melihat kontak dan riwayat event. Tekan kontaknya untuk membuka kartu klien.',
          '*Broadcast ke kontak* mengirim ke semua kontak perusahaan itu (butuh hak ubah).',
        ] },
        { t: 'teks', isi: 'Tab *Kategori & event* menjawab "siapa saja yang pernah event apa".' },
        { t: 'langkah', judul: 'Mencari, misalnya siapa saja yang ikut Boxing', isi: [
          'Ketik di kotak cari. Yang dibaca nama event, jenis event, dan *Acara rutin* di profil klien.',
          'Atau tekan salah satu *Jenis event*, atau salah satu *Acara rutin*.',
          'Secara bawaan hanya event *Deal*, *Confirmed*, dan *Event Done* yang dihitung. Centang *Termasuk yang masih penawaran atau batal* untuk ikut menghitung sisanya.',
          'Kalau mau dikirimi promo, tekan *Broadcast ke daftar ini*.',
        ] },
      ],
    },

    {
      id: 'tawaran', judul: 'Tawaran: Siapa Cocok Ditawari Apa',
      isi: [
        { t: 'teks', isi: 'Menu *Tawaran* (judul halamannya *Cocok ditawari*) menunjukkan klien yang cocok untuk tiap paket, beserta alasannya, urut dari yang paling cocok.' },
        { t: 'tabel',
          kepala: ['Paket bawaan', 'Siapa yang muncul'],
          baris: [
            ['Buka puasa bersama', 'Pernah bukber atau gathering, atau bukber tercatat sebagai acara rutin. Tidak muncul kalau Ramadan ini sudah dibuatkan.'],
            ['Gathering perusahaan', 'Perusahaan yang gathering terakhirnya sudah lewat 150 hari, HUT-nya dalam 90 hari, atau gathering jadi acara rutinnya.'],
            ['Pesta ulang tahun', 'Berulang tahun 1 sampai 45 hari lagi.'],
            ['Ajak datang lagi', 'Pernah event di sini, lalu *Mulai jarang* atau *Klien tidur*.'],
          ] },
        { t: 'daftar', isi: [
          'Buka puasa dan gathering ditampilkan satu baris per perusahaan.',
          'Yang tidak ditampilkan: sedang diurus atau sudah dipesan untuk acara sejenis, baru menolak (*Lost*) dalam 60 hari, dan yang tidak mau dikirimi promo. Jumlahnya disebut di bawah daftar.',
          'Tanggal Ramadan dihitung dari kalender Hijriah, jadi bisa beda sehari dari penetapan resmi.',
          'Di kartu klien, bagian *Cocok ditawari* muncul kalau ada paket yang cocok untuknya.',
        ] },
        { t: 'langkah', judul: 'Menindaklanjuti', isi: [
          'Centang klien yang mau dikirimi, atau *Pilih semua*, lalu tekan *Broadcast*. Form broadcast terbuka dengan pesan paketnya. Izin, nomor, jeda, dan batas harian broadcast tetap berlaku.',
          'Di atas daftar tertulis berapa yang bisa dikirimi sekarang. Klien yang masih dalam jeda ditandai *baru dikirimi, bisa lagi* beserta tanggalnya.',
          'Untuk satu klien, tekan *Catat peluang*. Form event terbuka dengan klien dan nama paketnya sudah terisi (di *Ajak datang lagi* namanya diketik sendiri, dan jenis eventnya mengikuti event terakhir klien itu). Setelah disimpan, klien itu keluar dari daftar paket tersebut.',
        ] },
      ],
    },

    {
      id: 'pengaturan', judul: 'Halaman Pengaturan',
      isi: [
        { t: 'teks', isi: 'Menu *Pengaturan* berisi aturan yang dipakai bersama semua kru, dibagi dalam tab. Menu ini tampil untuk yang boleh membuka Marketing › *Pengaturan*.' },
        { t: 'tabel',
          kepala: ['Tab', 'Yang bisa diubah'],
          baris: [
            ['Klien', 'Memberi kode ke klien lama (sekali saja), syarat VIP, Loyal, Regular, batas hari keaktifan, serta poin *Skor potensi*.'],
            ['Jenis event', 'Menambah atau menghapus jenis acara sendiri (mis. *Arisan*) untuk pilihan *Jenis Event* di form event dan follow up. Jenis bawaan tidak bisa dihapus. Jenis yang sudah dipakai di event tapi belum ada di daftar (mis. diketik lewat *Lainnya*) bisa ditambahkan sekali tekan. Menghapus jenis tidak mengubah event lama. Jenis baru juga bisa ditambah langsung dari form event lewat *+ Tambah jenis baru*.'],
            ['Industri', 'Menambah atau menghapus industri sendiri (mis. *Kepolisian*, *Brand*) untuk pilihan *Industri* di form klien. Yang bawaan tidak bisa dihapus. Menghapus tidak mengubah data klien. Industri baru juga bisa ditambah langsung dari form klien lewat *+ Tambah industri baru*.'],
            ['Paket', 'Menyalakan atau mematikan paket, mengubah nama dan pesannya, dan menambah paket sendiri (paling banyak 20).'],
            ['Segmen', 'Ganti nama atau hapus segmen (butuh hak ubah Database Klien). Membuat segmen tetap dari menu *Klien*.'],
            ['Broadcast', 'Jeda per klien (bawaan 7 hari, 1 sampai 90) dan batas pesan per orang per hari (bawaan 80, 1 sampai 200).'],
            ['Ulang tahun', 'Teks usulan hadiah tiap tingkat dan HUT perusahaan. Yang dikosongkan kembali ke bawaan.'],
            ['Riwayat', '50 catatan terakhir: siapa mengubah data klien atau pengaturan, dan kapan.'],
          ] },
        { t: 'langkah', judul: 'Menambah paket', isi: [
          'Tab *Paket*, tekan *Paket baru*, beri nama.',
          'Pilih minimal satu syarat: jenis klien, pernah event tertentu, atau acara rutin. Klien harus memenuhi semuanya.',
          'Tulis pesan WhatsApp-nya. *{sapaan}* dan *{perusahaan}* diisi sendiri untuk tiap klien. Lalu *Simpan paket*.',
        ] },
        { t: 'daftar', isi: [
          'Empat paket bawaan bisa diubah pesan dan namanya atau dimatikan, tetapi aturannya tetap dan tidak bisa dihapus.',
          'Pesan bawaan paket belum memuat harga atau isi paket. Sesuaikan sebelum dipakai.',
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
          'Tekan *Export Excel*. Berkasnya bisa dibuka di Excel atau Google Sheets. Kolom *Kode Klien* ikut diekspor.',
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
        { t: 'teks', isi: 'Rancangan Database Klien masih punya fitur yang belum ada di Office: member & poin, catat tamu, dan form tamu. '
          + 'Sampai dibuat, fitur itu belum bisa dipakai.' },
      ],
    },
  ],
} satisfies Panduan
