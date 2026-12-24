/*
  PANDUAN: Finance
  ---------------------------------------------------------------------------
  Kuncinya 'finance'. Nama menu disalin dari app/utils/layar/finance.ts (sidebar).
  Halaman Pengaturan Target dan Ranking PIC sudah DICABUT dan sengaja tidak
  disebut sebagai langkah di sini.
*/
import type { Panduan } from '../tipe'

export default {
  key: 'finance',
  ringkas: 'Input dan breakdown omset harian, buku kas kecil, rekap penjualan yang mencocokkan POS '
    + 'dengan setoran bank, dana masuk, rencana pembayaran, papan performa, dan brankas.',
  untuk: 'finance',

  bagian: [

    {
      id: 'tentang', judul: 'Tentang Modul Finance',
      isi: [
        { t: 'teks', isi: 'Modul Finance punya tiga panel di sidebar: *Panel Omset*, *Kas Kecil*, dan *Perusahaan* (Brankas, Pengaturan, Kelola Akses). Menu dikelompokkan menurut pekerjaannya.' },
        { t: 'tabel',
          kepala: ['Panel', 'Menu', 'Untuk apa'],
          baris: [
            ['Panel Omset', 'Input Omset Harian, Breakdown Sumber Omset, Report Daily, Piutang / Bon, Compliment', 'Mencatat omset hari itu dan memecahnya per sumber; setoran per metode bayar.'],
            ['Kas Kecil › Buku & Transaksi', 'Buku Kas Kecil, Input Transaksi Kas Kecil', 'Uang keluar-masuk kas kecil.'],
            ['Kas Kecil › Tagihan & Bayar', 'Tagihan Rutin, Planning Pembayaran, Rekap Penjualan', 'Langganan berulang, lembar transfer mingguan per rekening, dan pencocokan POS dengan bank.'],
            ['Kas Kecil › Dana Masuk & QRIS', 'Dana Masuk (DP), Pencocokan QRIS BRI', 'DP reservasi yang sudah masuk dan mutasi BRI yang dicocokkan ke DP.'],
            ['Kas Kecil › Invoice & Void', 'Invoice & Kwitansi, Laporan Void', 'Permintaan kwitansi dan menu yang di-void.'],
            ['Kas Kecil › Dashboard & Performa', 'Dashboard Omset, Dashboard Analytics, Performa Marketing, Performa Event, Performa Kasir', 'Pencapaian target dan siapa diakui berapa, beserta bonusnya.'],
            ['Perusahaan', 'Ringkasan Brankas, Saldo & Rekening, Mutasi & Transfer, Uang Pending / Piutang, Pengembalian Modal, Pengaturan, Kelola Akses', 'Posisi kas perusahaan; pengaturan pos kas kecil, saldo awal, pemetaan metode bayar, dan siapa boleh membuka apa. Lihat bab *Brankas*.'],
          ] },
        { t: 'gambar', berkas: 'finance/rekap-penjualan.png',
          teks: 'Rekap Penjualan: satu baris per hari, POS dibandingkan dengan yang benar-benar masuk.',
          tandai: [
            'Baris per tanggal.',
            'Kolom Dibayar Tamu, yaitu penjualan after tax & service.',
            'Kolom Aktual Masuk per metode pembayaran.',
          ] },
      ],
    },

    {
      id: 'omset', judul: 'Panel Omset: Input & Breakdown Harian',
      isi: [
        { t: 'langkah', judul: 'Rutinitas harian', isi: [
          'Di *Input Omset Harian*, catat pendapatan, diskon, tax & service, dan trafik hari itu.',
          'Di *Breakdown Sumber Omset*, isi omset per kasir, lalu potong bagian untuk event marketing, Reservasi VIP, dan event internal.',
          'Di *Report Daily*, cocokkan setoran per metode pembayaran: POS lawan Actual.',
          '*Piutang / Bon* dan *Compliment* mencatat bill yang belum dibayar dan compliment beserta PIC penanggungnya.',
        ] },
        { t: 'teks', isi: '*Aturan Breakdown Sumber Omset*' },
        { t: 'daftar', isi: [
          'Omset kasir = bruto dikurangi diskon bill yang ia berikan. Self Order tidak pernah milik kasir.',
          'Baris marketing *memotong* omset shift kasir sebesar nominal penuhnya; baris event tidak memotong siapa pun.',
          'Total kasir saja harus sama dengan net hari itu. Baris marketing dan event tidak menambah total.',
          'Simpan hanya bisa bila seimbang dan *setiap baris marketing yang bernominal sudah punya shift*. Tanpa shift, uang yang sama terhitung dua kali (diakui PIC dan sebagai omset kasir).',
          'Baris tanpa PIC tidak menahan simpan tetapi diberi peringatan: uangnya tidak diakui untuk siapa pun.',
          'Event deal, baris VIP Assisted, dan event internal terisi otomatis dari modul Marketing dan Event. Menghapus baris hanya menyembunyikannya; *Munculkan lagi* mengembalikannya.',
          '*Sync ke Performa Kasir* membekukan omset per kasir hari itu ke papan Performa Kasir.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Bila Marketing atau Event sedang tidak bisa dihubungi',
          isi: 'Baris modul yang lain tetap tampil. Kalau keduanya mati, barisnya diisi manual.' },
      ],
    },

    {
      id: 'dana', judul: 'Dana Masuk & Pencocokan QRIS BRI',
      isi: [
        { t: 'teks', isi: '*Dana Masuk (DP)* menampilkan DP reservasi yang sudah masuk; halamannya milik modul Reservasi dan dimuat per halaman. *Pencocokan QRIS BRI* mencocokkan mutasi masuk rekening BRI ke DP reservasi.' },
        { t: 'catatan', nada: 'info', judul: 'Bukti transfer dibaca mesin lebih dulu',
          isi: 'Pembacaan bukti transfer opsional dan bisa diperiksa orang. Isian yang masih berasal dari mesin dan belum pernah dicek orang ditandai begitu.' },
      ],
    },

    {
      id: 'pengaturan', judul: 'Pengaturan & Kelola Akses',
      isi: [
        { t: 'teks', isi: '*Pengaturan* memuat pos & kategori kas kecil, saldo awal, pemetaan metode pembayaran, dan biaya bulanan. *Kelola Akses* mengatur siapa boleh membuka modul Finance dan halaman mana yang boleh mereka ubah.' },
      ],
    },

    {
      id: 'kas', judul: 'Kas Kecil',
      isi: [
        { t: 'langkah', judul: 'Mencatat transaksi', isi: [
          'Buka *Input Transaksi Kas Kecil*.',
          'Satu baris = satu transaksi. Isi tanggal, pos, kategori, keterangan, dan nominalnya.',
          'Tambah baris sebanyak yang perlu.',
          'Simpan SEKALIGUS di akhir, bukan satu per satu.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Kenapa disimpan sekaligus',
          isi: 'Menyimpan per baris berarti puluhan penulisan untuk satu lembar, dan kalau yang '
            + 'kesepuluh gagal, sembilan sudah masuk sementara sisanya belum — tanpa satu pun '
            + 'tempat yang mengatakan sampai mana.' },
        { t: 'teks', isi: '*Buku Kas Kecil* menampilkan seluruh transaksi berikut saldo berjalan '
          + 'tiap pos. *Pos & Kategori* tempat daftar pos dan kategorinya diatur — isinya '
          + 'jarang berubah, jadi jangan dicari tiap hari.' },
        { t: 'langkah', judul: 'Rekap tiket event', isi: [
          'Buka *Rekap Tiket Event*, pilih acara, rentang tanggal uang diterima, atau metode.',
          'Lihat jumlah per metode, kelas, dan sumber, lalu cocokkan dengan mutasi bank atau EDC. *Unduh CSV* bila perlu.',
          'Uang tiket ini *sudah termasuk omset kasir*. Dipakai untuk mencocokkan saja, jangan dijumlahkan lagi.',
          'Pembayaran yang salah dicatat bisa *Batalkan* dengan alasan; pesanannya kembali belum bayar.',
        ] },
      ],
    },

    {
      id: 'rekap', judul: 'Rekap Penjualan & Setoran Cash',
      isi: [
        { t: 'teks', isi: 'Halaman ini mencocokkan dua hal: apa yang tercatat di POS, dan berapa '
          + 'yang benar-benar diterima. Angka penjualannya *after tax & service* — itu yang '
          + 'ditagihkan ke tamu.' },
        { t: 'langkah', judul: 'Mencatat setoran cash', isi: [
          'Buka *Rekap Penjualan*, masuk ke bagian Setoran Cash.',
          'Centang hari yang disetor. Kotak nominalnya terisi *sisa* hari itu.',
          'Kalau yang disetor tidak semuanya, sunting nominalnya.',
          'Pilih *bank tujuan*-nya.',
          'Simpan.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Rincian setoran per hari',
          isi: 'Di *Riwayat setoran*, klik satu baris untuk melihat hari-hari yang dicakup: berapa yang '
            + 'disetor dari tiap hari, berapa cash hari itu, dan apakah hari itu sudah lunas atau masih ada sisa.' },
        { t: 'catatan', nada: 'awas', judul: 'Setoran boleh sebagian, dan hari itu belum lunas',
          isi: 'Hari yang baru disetor sebagian TETAP muncul di daftar "belum disetor" dengan '
            + 'sisanya. Kalau ia hilang begitu disebut satu baris setoran, sisanya lenyap dari '
            + 'layar — uang yang masih di brankas dan tidak disebut di mana pun.' },
        { t: 'catatan', nada: 'awas', judul: 'Nominal yang melampaui sisa DITOLAK, bukan diperingatkan',
          isi: 'Server menjepit nominalnya ke sisa hari itu, jadi layar yang meneruskan angka '
            + 'lebih besar akan menyimpan angka yang berbeda dari yang kamu ketik. Kalau uang '
            + 'yang benar-benar disetor memang lebih besar, yang salah *Cash Actual* hari itu di '
            + 'Report Daily — betulkan di sana.' },
        { t: 'catatan', nada: 'info', judul: '"Rp" di kotak nominal cuma hiasan',
          isi: 'Ia bukan bagian dari nilainya, jadi ia tidak bisa terhapus dan tidak ikut terpilih '
            + 'saat isinya kamu blok untuk diganti. Ketik angkanya saja.' },
        { t: 'catatan', nada: 'info', judul: 'Panel piutang / bon di Input Rekap',
          isi: 'Kalau tanggal yang dipilih punya bon baru atau pelunasan bon lama, muncul panel *Ada piutang / bon di tanggal ini* '
            + 'berisi nama, metode bayar, dan nominalnya, serta berapa *Selisih* sudah dikoreksi karenanya. '
            + 'Bon dan pelunasannya diurus di *Input Omset Harian → Piutang / Bon*.' },
        { t: 'catatan', nada: 'info', judul: 'Bank tujuan yang tidak dikenal dilaporkan, bukan ditebak',
          isi: 'Kalau tujuan yang kamu ketik tidak cocok dengan BRI, Mandiri, BCA, atau UOB, '
            + 'ia disebut di layar — tidak dijatuhkan diam-diam ke bank pertama.' },
      ],
    },

    {
      id: 'bayar', judul: 'Planning Pembayaran',
      isi: [
        { t: 'teks', isi: 'Lembar transfer mingguan, bentuknya meniru lembar Excel yang selama ini '
          + 'dipakai: satu tanggal bayar berisi baris yang dikelompokkan per rekening '
          + 'pembayar, dengan subtotal tiap kelompok.' },
        { t: 'langkah', isi: [
          'Buka *Planning Pembayaran*, pilih tanggal lembarnya.',
          'Isi baris draf di bawah: kategori, rekening pembayar, vendor, keterangan, nominal.',
          'Tekan Enter untuk menambahkannya ke draf.',
          'Ulangi sampai selesai, lalu simpan SEKALI.',
          'Sesudah transfernya dikirim, tandai buktinya per kelompok rekening.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'Draf hidup di peramban saja',
          isi: 'Ia sengaja TIDAK disimpan otomatis. Draf yang bertahan berhari-hari di satu '
            + 'perangkat akan disimpan orang lain di perangkat lain tanpa tahu isinya sudah basi, '
            + 'dan uang keluar dua kali. Halamannya menahanmu kalau mau ditutup sebelum disimpan.' },
        { t: 'catatan', nada: 'info', judul: 'Penerima, bank, dan nomor rekening dibaca dari Purchasing',
          isi: 'Dari *Daftar Kontak Vendor* di panel Purchasing, bukan disalin ke sini. Nomor yang '
            + 'dibetulkan di sana langsung berlaku di lembar ini. Nama vendor yang kamu ketik '
            + 'tidak ditolak kalau tidak ada di master — tapi dikatakan di baris bawahnya, supaya '
            + 'salah ketik satu huruf tidak lolos diam-diam sebagai vendor baru.' },
        { t: 'catatan', nada: 'info', judul: 'Tandai bukti per KELOMPOK rekening',
          isi: 'Orang menekan kirim di m-banking sekali untuk beberapa transfer sekaligus. '
            + 'Menandainya satu per satu membuat sebagian tertinggal tanpa disadari. Tombolnya '
            + 'menyebut saldo sesudahnya.' },
        { t: 'catatan', nada: 'awas', judul: 'Lembar yang sudah diarsipkan tidak langsung menerima baris baru',
          isi: 'Tanggal baru otomatis mengarsipkan yang sebelumnya. Menambah ke lembar arsip masih '
            + 'mungkin tapi harus diminta, dan izinnya berlaku satu lembar saja. Bukti TF dan '
            + 'status bayar di arsip TETAP bisa diubah — pembayaran minggu lalu sering baru '
            + 'dikonfirmasi minggu ini.' },
        { t: 'catatan', nada: 'info', judul: 'Chip arsip menyebut sisa yang belum terbayar',
          isi: 'Itu yang menahan pembayaran terlupakan: lembarnya turun dari layar dan tidak ada '
            + 'satu pun tempat yang menyebut masih ada sisa.' },
      ],
    },

    {
      id: 'tagihan', judul: 'Tagihan Rutin',
      isi: [
        { t: 'teks', isi: 'Langganan dan tagihan berulang — wifi, Claude, ChatGPT, Spotify, YouTube. '
          + 'Halaman ini menjawab dua hal: kapan tiap tagihan jatuh tempo, dan berapa total '
          + 'yang sudah dibayar.' },
        { t: 'langkah', isi: [
          'Buka *Tagihan Rutin*, tekan *Tambah tagihan*.',
          'Isi nama, nominal, dibayar setiap berapa bulan, dan jatuh tempo TERDEKAT.',
          'Saat membayar, tekan *Bayar* di baris tagihannya, periksa jatuh tempo dan nominalnya, lalu simpan.',
          'Salah catat? Buka *Riwayat*, tekan *Batalkan* pada pembayarannya, tulis alasannya.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Total memakai nominal SAAT dibayar',
          isi: 'Harga langganan bisa naik. Total dijumlahkan dari baris pembayaran yang benar-benar '
            + 'dicatat, bukan harga sekarang dikali jumlah bulan — jadi mengubah nominal tagihan '
            + 'tidak mengubah sejarah.' },
        { t: 'catatan', nada: 'awas', judul: 'Jatuh tempo lampau yang belum dicatat terhitung terlambat',
          isi: 'Karena itu isi jatuh tempo pertama dengan yang terdekat, bukan tanggal mulai '
            + 'berlangganan dulu. Tagihan yang lupa dibayar dua bulan berbunyi "terlambat 2 periode".' },
        { t: 'catatan', nada: 'info', judul: 'Tidak ada tombol hapus',
          isi: 'Pembayaran yang salah dibatalkan (tetap terlihat, dicoret, tidak dijumlahkan). '
            + 'Tagihan yang berhenti dinonaktifkan — riwayatnya tetap ada. Satu jatuh tempo hanya '
            + 'bisa dibayar sekali; server menolak yang kedua dan menyebut siapa yang mencatat pertama.' },
        { t: 'catatan', nada: 'info', judul: 'Terpisah dari Buku Kas Kecil',
          isi: 'Langganan ini kebanyakan dibayar lewat kartu atau transfer, bukan dari laci kas kecil, '
            + 'jadi pembayarannya tidak masuk Buku Kas Kecil.' },
      ],
    },

    {
      id: 'kwitansi', judul: 'Invoice & Kwitansi',
      isi: [
        { t: 'langkah', isi: [
          'Buka *Invoice & Kwitansi*. Isinya permintaan yang dikirim kru Reservasi.',
          'Periksa dana masuknya lebih dulu.',
          'Kalau sudah benar, terbitkan kwitansinya.',
          'Kalau ada yang salah, tolak dan tulis alasannya.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Permintaannya sudah disaring di hulu',
          isi: 'Kru Reservasi tidak bisa mengirim permintaan selama masih ada transfer DP yang '
            + 'belum terverifikasi. Jadi yang sampai ke sini sudah lolos pemeriksaan pertama — '
            + 'tapi tetap periksa nominalnya sebelum kertasnya keluar.' },
      ],
    },

    {
      id: 'performa', judul: 'Papan Performa & Bonus',
      isi: [
        { t: 'teks', isi: 'Tiga halaman — *Performa Marketing*, *Performa Event*, dan *Performa '
          + 'Kasir* — bentuknya sama: satu baris tiga kotak posisi sekarang, lalu tangganya '
          + 'sebagai tabel.' },
        { t: 'catatan', nada: 'info', judul: 'Bonus Skema 4 (marketing) dan Skema 3 (event) berdiri sendiri',
          isi: 'Keduanya berbentuk voucher, cuti, dan penghargaan — bukan rupiah. Menjumlahkannya '
            + 'ke angka bonus membuat sesuatu yang TIDAK BISA DICAIRKAN tampak seperti uang yang '
            + 'bisa, dan yang menyiapkan pembayarannya tidak punya cara membedakannya lagi.' },
        { t: 'catatan', nada: 'awas', judul: 'Bonus Leader dibaca dari kolom Tim/Keterangan di Office',
          isi: 'Tulis **Head** di keterangan orangnya, di samping Marketing. Kata *Leader* TIDAK '
            + 'lagi dikenali — yang keterangannya terlanjur begitu terbaca sebagai bukan head, dan '
            + 'kartunya mengatakan itu. Sengaja tidak ada setelan terpisah: setelan kedua untuk '
            + 'fakta yang sudah tercatat di Office pasti menyimpang, dan selisihnya bisa sampai '
            + 'jutaan sebulan untuk satu orang.' },
        { t: 'catatan', nada: 'info', judul: 'Kolom Realisasi di tabel tangga berbeda isinya per baris',
          isi: 'Baris yang sedang berlaku menampilkan angkanya; baris di atasnya menyebut kurang '
            + 'berapa lagi; baris yang sudah terlewati berbunyi "terlampaui". Kolom yang memajang '
            + 'angka sama di semua baris tidak menghapus pekerjaan yang jadi alasan kolom itu ada.' },
        { t: 'catatan', nada: 'info', judul: 'Kartu Realisasi memajang TAGIHAN, bukan net',
          isi: 'Yaitu net + service + pajak — angka yang benar-benar dibayar tamu, sama persis '
            + 'dengan Dibayar Tamu di Rekap Penjualan. Angka net-nya tetap disebut di catatan '
            + 'layarnya, karena ia yang jadi dasar Rasio Komposisi dan ATV.' },
      ],
    },

    {
      id: 'masalah', judul: 'Masalah Umum',
      isi: [
        { t: 'tabel',
          kepala: ['Gejala', 'Kemungkinan sebabnya', 'Yang perlu dilakukan'],
          baris: [
            ['Omset PIC tidak muncul di Performa',
              'Barisnya di Breakdown Sumber belum punya PIC.',
              'Buka panel Input Omset Harian → Breakdown Sumber pada tanggalnya.'],
            ['Pita "belum ditentukan kasir shift-nya"',
              'Ada baris event yang shift-nya belum diisi.',
              'Isi di Breakdown Sumber. Baris yang memang tidak memotong kasir tidak ikut dihitung.'],
            ['Saldo bank di Brankas tidak cocok',
              'Aktual Masuk di Rekap Penjualan belum lengkap.',
              'Saldo di Brankas dihitung dari halaman ini — betulkan sumbernya, bukan saldonya.'],
            ['Ada metode pembayaran baru yang tidak muncul',
              'Metodenya belum ditambah di *Pengaturan Cashier*, atau halaman Finance belum dimuat ulang.',
              'Tambahkan di Pengaturan Cashier. Metode itu lalu muncul sendiri di Report Daily, Rekap Penjualan, dan Brankas. Pilih bank tujuannya sekali di *Brankas › Pengaturan*.'],
            ['Nominal setoran yang tersimpan beda dari yang diketik',
              'Angkanya melampaui sisa hari itu.',
              'Betulkan Cash Actual hari itu di Report Daily lebih dulu.'],
          ] },
      ],
    },

  ],
} satisfies Panduan
