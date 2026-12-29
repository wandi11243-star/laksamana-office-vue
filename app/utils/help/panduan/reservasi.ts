/*
  PANDUAN: Reservasi
  ---------------------------------------------------------------------------
  Kuncinya 'reservasi', sama dengan nama berkas ini dan sama dengan kunci izin
  di daftar.js. Isinya menjelaskan CARA MEMAKAI modul, bukan cara kerja
  kodenya: yang membacanya host dan kru operasional, bukan yang menyuntingnya.
*/
import type { Panduan } from '../tipe'

export default {
  key: 'reservasi',
  ringkas: 'Mencatat booking meja tamu, menagih dan memverifikasi DP, mengatur denah meja '
    + 'malam itu, dan menandai siapa yang benar-benar datang.',
  untuk: 'host, kasir, marketing, dan manajemen',

  bagian: [

    {
      id: 'tentang', judul: 'Tentang Modul Reservasi',
      isi: [
        { t: 'teks', isi: 'Modul Reservasi adalah catatan resmi semua booking meja. Selama satu '
          + 'booking belum ada di sini, mejanya tidak terkunci untuk siapa pun, dan bisa saja '
          + 'dijanjikan ke dua tamu yang berbeda.' },
        { t: 'teks', isi: 'Reservasi yang dibuat lewat modul Marketing (Reservasi VIP) juga mendarat '
          + 'di sini dan ikut mengunci mejanya. Jadi daftar di modul ini adalah gambaran lengkap '
          + 'satu malam, bukan cuma booking yang diketik host.' },
        { t: 'daftar', isi: [
          '*Dashboard & Recap*, papan utama: daftar booking, kalender, dan denah meja.',
          '*Input Reservasi*, tempat mencatat booking baru.',
          '*Dana Masuk (DP)*, tempat memeriksa dan memverifikasi bukti transfer DP.',
          '*Riwayat*, booking yang sudah lewat.',
          '*Analitik*, ringkasan jumlah tamu dan pemakaian meja.',
          '*Kelola Akses*, pilihan dropdown, role kru, dan hak akses.',
          '*Log Activity*, catatan siapa mengubah apa.',
        ] },
        { t: 'gambar', berkas: 'reservasi/dashboard.png',
          teks: 'Dashboard & Recap: kartu ringkasan di atas, baris penyaring, lalu tab isinya.',
          tandai: [
            'Kartu ringkasan: jumlah booking, tamu, DP, dan yang perlu di-follow up hari itu.',
            'Baris penyaring: tanggal, status, dan kata kunci. Satu baris ini dipakai semua tab.',
            'Tab Tabel, Kalender, dan Denah Meja.',
          ] },
        { t: 'catatan', nada: 'info', judul: 'Penyaringnya satu untuk semua tab',
          isi: 'Tab *Denah Meja* hanya bisa menggambarkan SATU tanggal, jadi '
            + 'denahnya mengikuti tanggal yang sedang dipilih di baris penyaring. Kalau denahnya '
            + 'terlihat kosong, periksa dulu tanggal di penyaring sebelum menyimpulkan datanya hilang.' },
      ],
    },

    {
      id: 'buat', judul: 'Membuat Reservasi Baru',
      isi: [
        { t: 'langkah', isi: [
          'Buka menu *Input Reservasi* di kiri.',
          'Isi *nama tamu* dan *nomor HP*. Nomor HP yang benar penting, karena dari situ tamu dihubungi kalau ada perubahan. Tamu yang pernah datang muncul di bawah kolom saat kamu mengetik; tekan namanya supaya nama dan nomornya terisi.',
          'Isi *tanggal* dan *jam kedatangan*. Jam menentukan meja mana yang masih bebas, jadi jangan dikosongkan.',
          'Kalau tamu hanya boleh duduk sampai jam tertentu, nyalakan *Jam selesai duduk* lalu pilih jamnya. Mejanya dipegang sampai jam itu, bukan sesuai estimasi lama duduk, jadi bisa dipesan tamu lain sesudahnya.',
          'Isi *jumlah tamu (pax)*.',
          'Pilih *meja* dari denah. Meja yang sudah dipesan tamu lain pada jam itu tampil pudar dan tidak bisa dipilih. Meja yang dipesan lebih dari 3 jam sesudahnya pada tanggal yang sama bertanda gembok terbuka dengan jam pesanannya, sama seperti di dashboard, dan baru bisa dipakai sesudah kamu mengonfirmasinya.',
          'Kalau tamu membayar DP, isi nominalnya *dan unggah foto bukti transfernya*.',
          'Tulis *catatan* bila ada permintaan khusus: dekorasi, alergi, susunan meja.',
          'Tekan *Simpan*.',
        ] },
        { t: 'langkah', judul: 'Memilih meja di denah 3D', isi: [
          'Di *Posisi duduk / meja*, tekan *3D* di samping pilihan lantai. Meja, status, dan aturannya sama dengan *2D*, hanya digambar seperti ruangan aslinya. Di laptop pilihan terakhir diingat di perangkat itu. Di HP dan tablet denahnya terbuka memenuhi layar; tekan *Selesai* atau tombol kembali di HP untuk kembali ke form, isiannya tidak hilang.',
          'Klik satu meja untuk memilihnya beserta semua kursinya (jadi biru). Klik lagi, atau tekan nomornya di bawah denah, untuk melepas. Boleh lebih dari satu meja, juga di lantai lain.',
          'Papan meja berisi nomor, status, dan jam. Nama tamu sengaja tidak ditulis, jadi layarnya bisa ditunjukkan ke tamu yang sedang memilih. Nama pemesan baru muncul kalau kamu menekan meja yang sudah dipesan, jadi jangan menekannya di depan tamu lain.',
          'Bar di atas denah menjelaskan arti tiap warna beserta jumlah mejanya di lantai itu. *Terkunci* berarti jamnya terlalu dekat dengan pesanan lain; *Dipesan nanti* masih bisa dipakai sesudah kamu mengonfirmasinya. Tekan salah satu untuk menyorot mejanya, tekan lagi untuk kembali.',
          '*View* memperlihatkan stage dari meja yang terakhir dipilih, lengkap dengan jaraknya. Kalau mejanya lebih dari satu, tombol panah (atau panah kiri dan kanan di keyboard) pindah ke meja pilihan lain. *Kembali* membuka denahnya lagi.',
          '*View* juga ada di denah *2D*: pilih mejanya, tekan *View* di bawah denah, dan pandangan ke stage terbuka memenuhi layar. *Kembali* menutupnya, denah dan pilihannya tetap seperti tadi. Tidak perlu pindah ke *3D*.',
          'Menggerakkan kamera: 1 jari atau klik kiri memutar; 2 jari, klik kanan, atau tombol W A S D menggeser; cubit untuk mendekat dan menjauh. Di laptop, scroll biasa tetap menggulir form: tahan Ctrl sambil scroll untuk zoom, atau pakai tombol *+* dan *−*.',
          'Letak mejanya mengikuti denah tanggal itu di *Atur Denah & Meja*. Meja yang digeser di sana ikut bergeser di 3D.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'DP wajib disertai foto buktinya',
          isi: 'Sejak aturan ini berlaku, reservasi yang mencantumkan DP tidak bisa disimpan tanpa '
            + 'lampiran bukti transfer. Bukan untuk mempersulit: DP tanpa lampiran adalah uang yang '
            + 'tidak bisa dicocokkan dengan mutasi bank oleh siapa pun, dan baru ketahuan berhari-hari '
            + 'kemudian. Kalau buktinya belum ada, simpan dulu reservasinya tanpa DP, lalu tambahkan '
            + 'DP-nya begitu foto buktinya masuk.' },
        { t: 'catatan', nada: 'info', judul: 'Batas jam dan hari wajib DP',
          isi: 'Admin mengaturnya di *Dashboard & Recap* › *Aturan reservasi*, per hari dalam seminggu atau per tanggal. '
            + '*Batas jam*: reservasi dengan jam datang mulai jam itu ditolak; jam 00.00 sampai sebelum 05.00 dihitung malam hari sebelumnya. '
            + '*Wajib DP*: reservasi tidak bisa disimpan sebelum nominal dan bukti DP diisi. Upload foto bukti yang benar: nama pengirim, nominal, dan tanggalnya terbaca. Admin bisa melewati dengan menulis alasan, dan tercatat di Log Activity. '
            + 'Tamu walk-in yang langsung duduk dan reservasi yang sudah ada tidak terkena aturan ini.' },
        { t: 'catatan', nada: 'info', judul: 'Reservasi lama yang DP-nya terlanjur tanpa bukti',
          isi: 'Reservasi yang dibuat sebelum aturan ini tidak dikunci. Kamu masih bisa membetulkan '
            + 'nama atau jamnya; sistem cuma bertanya sekali untuk mengingatkan.' },
      ],
    },

    {
      id: 'member', judul: 'Member Reservasi',
      isi: [
        { t: 'langkah', judul: 'Mendaftarkan tamu jadi member', isi: [
          'Di *Input Reservasi*, isi *nama* dan *nomor HP* tamu.',
          'Tekan *Jadikan member* di bawah kolom nomor HP. Sistem memberi nomor berurutan, misalnya *MB-00001*.',
          'Di reservasi berikutnya dengan nomor HP yang sama, tanda *Member* dan nomornya muncul sendiri.',
        ] },
        { t: 'teks', isi: 'Menu *Member* berisi semua member: nomor, nama, HP, sejak kapan, berapa kali datang, dan terakhir datang. Bisa dicari dan di-*Export Excel*. Hanya admin Reservasi yang bisa *Cabut* member, dan nomornya tidak dipakai ulang.' },
        { t: 'catatan', nada: 'info', judul: 'Beda dengan kode klien', isi: '*MB* untuk tamu reservasi yang jadi member. *LM* untuk klien acara di Database Klien. Orang yang sama dikenali lewat nomor HP.' },
      ],
    },

    {
      id: 'ubah', judul: 'Mengubah & Membatalkan',
      isi: [
        { t: 'langkah', judul: 'Mengubah reservasi', isi: [
          'Cari barisnya di tab *Tabel* pada Dashboard & Recap.',
          'Buka barisnya, ubah yang perlu, lalu simpan.',
          'Kalau tanggal atau jamnya berubah, periksa lagi mejanya: meja yang tadinya bebas pada jam lama belum tentu bebas pada jam baru.',
        ] },
        { t: 'langkah', judul: 'Membatalkan reservasi', isi: [
          'Buka reservasinya.',
          'Ubah statusnya menjadi *Cancelled*.',
          'Mejanya langsung bebas dan bisa dipesan tamu lain pada jam itu.',
        ] },
        { t: 'langkah', judul: 'Memindah atau menambah meja', isi: [
          'Buka detail reservasinya lalu tekan *Atur meja*. Tombol Pindah dan Tambah meja sudah digabung jadi satu.',
          'Meja yang sedang dipakai tampil terpilih. Lepas satu meja dengan mengkliknya lagi, atau pilih meja lain di denah (Lantai 1 maupun Lantai 2, termasuk untuk walk-in).',
          'Simpan. Nomor meja tampil besar di judul detail reservasi.',
        ] },
        { t: 'langkah', judul: 'Menyelesaikan 1 meja dari rombongan banyak meja', isi: [
          'Klik meja yang tamunya sudah pulang di denah. Ini untuk tamu yang sudah datang dan memakai lebih dari 1 meja, misalnya event.',
          'Di detail reservasi, bagian *Selesaikan 1 meja saja*, tekan tombol meja itu. Tombol meja yang tadi diklik ada paling depan.',
          'Meja itu langsung kosong dan bisa dipakai tamu lain. Rombongannya tetap duduk di meja sisanya. Kalau semuanya sudah pulang, pakai *Selesai semua meja*.',
        ] },
        { t: 'teks', isi: 'Di akhir malam, *Tandai semua pulang* menandai sekaligus tamu yang sudah selesai. Dashboard juga menampilkan jadwal penutupan, dan reservasi VIP dari Marketing mengunci mejanya di modul ini. Yang dikunci hanya meja VIP-nya, bukan jamnya: meja lain tetap bisa dipesan tamu lain di jam yang sama.' },
        { t: 'catatan', nada: 'info', judul: 'Membatalkan bukan menghapus',
          isi: 'Reservasi yang dibatalkan tetap tersimpan dan tetap terlihat di riwayat. Itu '
            + 'disengaja: DP yang terlanjur masuk dan catatan tamunya masih perlu bisa ditelusuri.' },
        { t: 'catatan', nada: 'awas', judul: 'Meja yang dibatalkan langsung bebas',
          isi: 'Kalau tamu berubah pikiran lagi dan ingin reservasinya dihidupkan kembali, mejanya '
            + 'belum tentu masih kosong, karena bisa saja sudah diambil tamu lain. Periksa denah '
            + 'sebelum menjanjikan meja yang sama.' },
      ],
    },

    {
      id: 'status', judul: 'Arti Setiap Status',
      isi: [
        { t: 'teks', isi: 'Status menjawab satu pertanyaan: sejauh mana booking ini sudah pasti, dan '
          + 'apakah tamunya jadi datang.' },
        { t: 'tabel',
          kepala: ['Status', 'Artinya', 'Kapan dipakai'],
          baris: [
            ['Pending', 'Booking dicatat, belum dipastikan.', 'Tamu baru menanyakan dan belum konfirmasi ulang.'],
            ['Confirmed', 'Booking sudah pasti.', 'Tamu sudah memastikan datang, atau DP-nya sudah masuk.'],
            ['Datang', 'Tamunya benar-benar hadir malam itu.', 'Ditandai host saat tamu tiba di tempat.'],
            ['Cancelled', 'Booking dibatalkan.', 'Tamu membatalkan. Mejanya dibebaskan.'],
            ['No-show', 'Tamu tidak datang dan tidak membatalkan.', 'Ditandai sesudah jamnya lewat dan mejanya tidak dipakai.'],
          ] },
        { t: 'catatan', nada: 'info', judul: 'Bedakan Cancelled dan No-show',
          isi: 'Keduanya sama-sama berarti tamunya tidak datang, tapi artinya berbeda untuk rekap: '
            + '*Cancelled* berarti tamu memberi kabar, *No-show* berarti tidak. Menandai semuanya '
            + 'Cancelled membuat angka tamu yang menghilang tanpa kabar terlihat nol.' },
      ],
    },

    {
      id: 'dp', judul: 'DP & Verifikasi Transfer',
      isi: [
        { t: 'teks', isi: 'Halaman *Dana Masuk (DP)* adalah tempat DP yang sudah diketik host '
          + 'diperiksa bukti transfernya, lalu dinyatakan benar-benar masuk.' },
        { t: 'langkah', judul: 'Memverifikasi satu DP', isi: [
          'Buka menu *Dana Masuk (DP)*.',
          'Cari barisnya, lalu buka foto bukti transfernya.',
          'Cocokkan nominal dan tanggalnya dengan mutasi rekening.',
          'Kalau cocok, tekan *Verifikasi* pada baris transfer itu.',
          'Kalau tidak cocok, tolak dan tulis alasannya supaya yang mencatatnya tahu apa yang perlu dibetulkan.',
        ] },
        { t: 'tabel',
          kepala: ['Keadaan transfer', 'Artinya'],
          baris: [
            ['(belum ditandai)', 'Buktinya sudah ada, tapi belum ada yang mencocokkannya dengan rekening.'],
            ['Terverifikasi', 'Sudah dicocokkan, uangnya benar masuk.'],
            ['Ditolak', 'Sudah diperiksa dan dinyatakan tidak ada. Bukan sekadar "belum".'],
          ] },
        { t: 'catatan', nada: 'awas', judul: 'Kwitansi baru bisa diminta setelah semua DP terverifikasi',
          isi: 'Tombol *Request Kwitansi* tidak muncul selama masih ada transfer yang belum '
            + 'terverifikasi atau yang ditolak. Alasannya: lembar kwitansi mengakui SELURUH DP, dan '
            + 'kertas itu dipegang tamu. Yang tampil sebagai gantinya adalah keterangan berapa '
            + 'transfer yang masih menggantung dan di mana membetulkannya.' },
        { t: 'catatan', nada: 'info', judul: 'Kwitansi yang sudah terbit tetap bisa diunduh',
          isi: 'Aturan di atas hanya menahan permintaan kwitansi BARU. Kwitansi yang sudah terlanjur '
            + 'terbit tetap bisa diunduh, supaya kru yang sedang berhadapan dengan tamunya tidak buntu.' },
      ],
    },

    {
      id: 'denah', judul: 'Denah Meja',
      isi: [
        { t: 'teks', isi: 'Tab *Denah Meja* menggambar susunan meja untuk satu tanggal. Meja yang '
          + 'sudah dipesan ditandai, dan yang masih bebas bisa langsung dipilih. Saat kamu mencari nama tamu, mejanya menyala dan meja lain meredup, tetapi semua meja tetap bisa ditekan.' },
        { t: 'gambar', berkas: 'reservasi/denah.png',
          teks: 'Denah meja untuk satu tanggal. Warna meja mengikuti zonanya.',
          tandai: [
            'Pemilih tanggal. Denah hanya bisa menampilkan satu tanggal.',
            'Meja pudar bertanda silang berarti sudah terpakai pada jam itu.',
            'Meja diwarnai per zona, bukan per status.',
          ] },
        { t: 'daftar', isi: [
          'Denah bisa berbeda antara hari kerja dan akhir pekan, karena susunan mejanya memang berbeda.',
          'Denah khusus satu tanggal bisa dibuat kalau malam itu susunannya diubah untuk sebuah acara.',
          'Tamu yang masih duduk padahal *jam selesai duduk*-nya sudah lewat ditandai garis gelap yang berkedip dan label *lewat …* di mejanya. Ingatkan tamunya, atau tandai *Selesai* kalau sudah pulang.',
          'Meja yang masih terisi padahal tamu berikutnya di meja itu (hari yang sama) tinggal 10 menit lagi atau sudah telat kurang dari 1 jam diberi *cincin oranye berdenyut* dan label oranye *… lagi* / *telat …* (waktu tamu berikutnya, bukan tamu yang sedang duduk). Siapkan meja lain atau alihkan sementara.',
          'Kalau tamu berikutnya sudah telat 1 jam atau lebih, tandanya berubah jadi cincin abu-abu dengan label *cek no-show*. Telepon tamunya, atau tandai *No-show* / *Cancelled* kalau tidak jadi datang.',
          'Arahkan kursor ke sebuah meja untuk melihat kartu info: siapa yang duduk, siapa berikutnya, dan apa yang perlu dilakukan (baris berwarna). Tombol *follow up* menandai tamu yang perlu dihubungi.',
          'Di *Atur Denah & Meja*, salah geser bisa dibatalkan dengan *Urungkan* (Ctrl + Z), juga sesudah tombol Simpan ditekan, selama halamannya belum ditutup atau pindah tanggal/template. Setelah diurungkan, tekan Simpan lagi supaya denah lama tersimpan kembali.',
          'Denah diatur di menu *Atur Denah & Meja*, bukan di halaman ini. Hak aksesnya baris tersendiri di *Kelola Akses*, jadi role lain bisa diberi akses tanpa ikut mengelola hak akses.',
        ] },
        { t: 'tanya', isi: [
          { t: 'Kenapa meja yang sudah dibatalkan masih terlihat terkunci?',
            j: 'Periksa jam yang sedang dipakai penyaring. Kuncian meja mengikuti jendela jam '
              + 'reservasinya, bukan satu hari penuh, jadi sebuah meja bisa bebas pada jam siang '
              + 'dan terkunci pada jam malam di hari yang sama.' },
          { t: 'Denahnya kosong, apakah datanya hilang?',
            j: 'Hampir selalu tidak. Denah hanya menampilkan satu tanggal; pastikan tanggal di baris '
              + 'penyaring adalah tanggal yang kamu maksud.' },
          { t: 'Saya mengubah denah, tapi reservasi lama jadi aneh letaknya.',
            j: 'Reservasi lama menunjuk meja menurut denah yang berlaku saat ia dibuat. Kalau '
              + 'susunannya diubah, cocokkan ulang mejanya lewat reservasi itu sendiri.' },
        ] },
      ],
    },

    {
      id: 'tiket', judul: 'Tiket Event',
      isi: [
        { t: 'teks', isi: 'Menu *Tiket event* berisi denah kursi dan pesanan yang sama dengan Event › Ticketing. '
          + 'Kursi yang dijual di sini langsung terlihat terjual di sana, begitu juga sebaliknya.' },
        { t: 'langkah', judul: 'Booking kursi dan terima bayar', isi: [
          'Pilih acaranya, lalu di *Denah & booking* ketuk kursi yang diminta tamu.',
          'Isi nama dan nomor HP. Bisa simpan belum bayar, atau langsung terima pembayaran.',
          'Di tab *Pesanan* cari menurut meja, kursi, nama, atau HP untuk menerima bayar atau membatalkan yang belum bayar.',
          'Tamu datang: tekan *Tandai masuk* di pesanan atau di mejanya. Salah tekan: *Batalkan masuk* di tempat yang sama.',
          'Kursi yang tidak dijual bisa dikunci dari form booking; membukanya lagi: tekan mejanya, lalu *Buka kunci*.',
        ] },
        { t: 'langkah', judul: 'Tampilan denah', isi: [
          'Satu lantai langsung terlihat utuh. Kursi yang dipilih berwarna biru. Tombol *Layar penuh* membuka denah memenuhi layar; tekan lagi atau Esc untuk keluar.',
          'Bar status di atas denah menjelaskan arti tiap warna beserta jumlahnya. Tekan satu status untuk menyorot kursinya, tekan lagi untuk kembali.',
          '*Butuh … kursi*: isi jumlah orangnya. Meja yang masih muat menyala, dan empat yang terdekat ke stage disebut namanya. Tekan salah satu, atau mejanya di denah, untuk memilih kursinya sekaligus. Isi 0 untuk mematikannya.',
          '*Tiket standing*, *Kursi ekstra*, *Promo*, *Ubah denah*, dan *Template* ada di tombol titik tiga di atas denah.',
        ] },
        { t: 'langkah', judul: 'Memakai denah 3D', isi: [
          'Tekan *3D* di samping pilihan lantai. Kursi, status, dan cara memesannya sama dengan *2D*, hanya digambar seperti ruangan aslinya. Pilihan terakhir diingat di perangkat itu. Tombolnya hanya ada kalau acaranya memakai denah bawaan.',
          'Klik kursi kosong untuk memilihnya (jadi biru), klik lagi untuk melepas. Kamera tetap diam, jadi banyak kursi bisa dipilih berurutan, lalu tekan *Booking*.',
          '*View* juga ada di denah *2D*: pilih kursinya, tekan *View*, dan pandangan ke stage terbuka memenuhi layar. *Kembali* menutupnya, denah dan pilihannya tetap seperti tadi. Tidak perlu pindah ke *3D*.',
          '*View* memperlihatkan stage dari kursi yang terakhir dipilih, lengkap dengan harga dan jaraknya. Kalau kursinya lebih dari satu, tombol panah (atau panah kiri dan kanan di keyboard) pindah ke kursi pilihan lain. *Lepas kursi* membatalkan satu kursi itu, *Kembali* membuka denahnya lagi tanpa menghapus pilihan.',
          'Klik dua kali di meja untuk memilih semua kursi kosongnya, klik dua kali di kursi untuk mendekatkan kamera. Kursi yang sudah terisi: klik sekali untuk membuka pesanannya.',
          'Menggerakkan kamera: 1 jari atau klik kiri memutar; 2 jari, klik kanan, atau tombol W A S D menggeser; cubit atau scroll untuk mendekat dan menjauh.',
          'Bar status di atas denah menjelaskan arti tiap warna beserta jumlah kursinya di lantai itu: kosong (putih), penuh, belum bayar, DP, lunas, sudah datang, dikunci panitia, dan dipesan online. Tekan salah satu untuk menyorot kursinya, sisanya jadi abu-abu. Tekan lagi untuk mematikannya.',
          '*Cari kursi kosong* membawa kamera langsung ke kursi yang masih kosong, mulai dari yang terdekat ke stage, juga kalau tinggal satu di lantai lain. *Kursi kosong berikutnya* pindah ke kursi berikutnya. Kalau area di atas denah dipilih, yang dicari hanya kursi di area itu. Kalau habis, muncul tulisan bahwa semua kursi sudah terisi penuh.',
          'Tombol di kanan: layar penuh, *Atur kamera* (kecepatan putar, geser, serta dekat dan jauh), dan melihat seluruh lantai.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Hak akses',
          isi: 'Tidak perlu akses modul Event. Yang boleh mengubah adalah peran dengan *Input Reservasi* tingkat Ubah di *Kelola Akses*; peran lain hanya bisa melihat.' },
        { t: 'catatan', nada: 'info', judul: 'Yang tidak bisa dari Reservasi',
          isi: 'Harga kelas tiket, promo, pasang denah, dan rekap uang diurus Event dan Finance. Pengembalian uang diputuskan Manajemen.' },
      ],
    },

    {
      id: 'malam-event', judul: 'Tanggal Event Bertiket',
      isi: [
        { t: 'teks', isi: 'Saat ada event bertiket, lantai yang kursinya dijual ditutup untuk reservasi meja mulai 3 jam sebelum acara sampai '
          + 'hari itu selesai, supaya satu meja tidak terpakai dua kali. Form input menampilkan peringatannya, dan penyimpanan ditolak.' },
        { t: 'daftar', isi: [
          'Jam yang lebih awal, tanggal lain, dan lantai yang tidak dipakai event tetap bisa dipesan.',
          'Tamu yang mau duduk di acara itu dibookingkan lewat menu *Tiket event*.',
          'Reservasi yang sudah ada sebelum event dipasang tetap tersimpan dan bisa ditandai datang; pindahkan mejanya atau jadwalnya.',
        ] },
      ],
    },

    {
      id: 'masalah', judul: 'Masalah Umum',
      isi: [
        { t: 'tabel',
          kepala: ['Gejala', 'Kemungkinan sebabnya', 'Yang perlu dilakukan'],
          baris: [
            ['Tidak bisa menyimpan reservasi ber-DP',
              'Bukti transfernya belum diunggah.',
              'Unggah fotonya, atau simpan dulu tanpa DP lalu tambahkan DP-nya belakangan.'],
            ['Meja yang diinginkan tidak bisa dipilih',
              'Meja itu sudah dipesan pada jam yang beririsan.',
              'Pilih meja lain, atau geser jamnya. Jangan menimpa lewat cara lain.'],
            ['Tombol Request Kwitansi tidak ada',
              'Masih ada transfer DP yang belum terverifikasi atau ditolak.',
              'Selesaikan verifikasinya di halaman Dana Masuk (DP).'],
            ['Booking dari Marketing tidak terlihat',
              'Biasanya tanggal penyaring belum diarahkan ke tanggal acaranya.',
              'Setel tanggalnya. Kalau tetap tidak ada, laporkan ke tim Marketing.'],
            ['Tombol simpan tidak muncul sama sekali',
              'Peran akun kamu hanya diberi hak melihat halaman itu.',
              'Minta admin modul Reservasi menaikkan hakmu jadi Ubah untuk halaman itu.'],
          ] },
        { t: 'catatan', nada: 'info', judul: 'Semua perubahan tercatat',
          isi: 'Menu *Log Activity* menyimpan siapa mengubah apa dan kapan. Kalau sebuah reservasi '
            + 'terlihat berbeda dari yang kamu ingat, cek di sana dulu sebelum menyimpulkan datanya '
            + 'hilang sendiri.' },
      ],
    },

  ],
} satisfies Panduan
