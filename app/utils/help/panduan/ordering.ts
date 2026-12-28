/*
  PANDUAN: Stock, Ordering
  ---------------------------------------------------------------------------
  Kuncinya 'ordering'. Nama tab disalin dari sidebar deploy/stock/ordering/.
  Panel ini dan Purchasing adalah dua sisi dari pekerjaan yang sama — yang satu
  MEMINTA, yang satu MEMBELI — jadi tiap bagian menyebut sisi mana yang dimaksud.
*/
import type { Panduan } from '../tipe'

export default {
  key: 'ordering',
  ringkas: 'Mengajukan order bahan baku, meminta barang dari Central Kitchen, dan check-in '
    + 'barang yang datang.',
  untuk: 'kitchen, bar, dan floor',

  bagian: [

    {
      id: 'tentang', judul: 'Tentang Panel Ordering',
      isi: [
        { t: 'teks', isi: 'Panel ini sisi PEMINTA. Yang kamu ajukan di sini masuk ke antrian '
          + 'panel Purchasing, tempat pembeliannya benar-benar dikerjakan.' },
        { t: 'tabel',
          kepala: ['Tab', 'Isinya'],
          baris: [
            ['Form Order Belanja', 'Mengajukan barang yang perlu dibeli.'],
            ['Approval Order', 'Order belanja anggota Kitchen/Bar/Floor menunggu persetujuan head divisinya di sini sebelum sampai ke Purchasing.'],
            ['Central Kitchen', 'Meminta barang dari CK, atau mengirim barang ke CK.'],
            ['Gudang Bar', 'Sama seperti Central Kitchen untuk gudang bar. Pengambilan langsung memotong stok, tanpa Check-in.'],
            ['Check-in Penerimaan', 'Mencatat barang yang datang.'],
            ['Kelola Akses', 'Siapa yang boleh mengajukan order.'],
          ] },
        { t: 'gambar', berkas: 'ordering/form-order.png',
          teks: 'Form Order Belanja: satu baris per barang, dengan rekap sebelum dikirim.',
          tandai: [
            'Pemilih tanggal kebutuhan.',
            'Baris barang: nama, jumlah, satuan, catatan.',
            'Tombol kirim, yang memunculkan rekap lebih dulu.',
          ] },
        { t: 'catatan', judul: 'Notifikasi HP untuk head divisi',
          isi: 'Begitu anggota Kitchen/Bar/Floor mengirim order belanja yang perlu ACC, head divisinya mendapat '
            + 'notifikasi di HP. Tekan notifikasinya, *Approval Order* langsung terbuka. Purchasing baru diberi '
            + 'tahu sesudah head menyetujui. Aktifkan sekali lewat tombol *Aktifkan* di *Beranda* '
            + '(di iPhone, buka Office dari ikon di layar utama).' },
      ],
    },

    {
      id: 'order', layar: ['ordering_order'], judul: 'Mengajukan Order Belanja',
      isi: [
        { t: 'langkah', isi: [
          'Buka *Form Order Belanja*.',
          'Pilih tanggal kebutuhannya.',
          'Isi barang satu per satu: nama, jumlah, satuan, dan catatan kalau perlu. Jumlah boleh desimal, misalnya *0,1* atau *2,5*.',
          'Tekan kirim.',
          'Periksa *rekapnya* — daftar itu yang benar-benar akan dikirim.',
          'Konfirmasi.',
        ] },
        { t: 'teks', isi: 'Di langkah konfirmasi kamu bisa memilih *Batch baru* atau *Gabung batch*. Yang bisa digabungi hanya batch yang masih terbuka: belum diproses dan belum diarsip, dan batch yang sudah diarsip tidak muncul. Batch ditampilkan dengan *judul* (misalnya "Belanja Kitchen · datang Kam, 3 Des · 5 barang"), bukan kode. Bila belum ada batch terbuka, pilihannya otomatis *Batch baru* dan kotak *Nama batch* boleh diisi judul sendiri, mis. "Belanja pasar Kamis". Order juga otomatis bergabung ke batch belanja hari ini milik *divisi yang sama*; batch divisi lain tidak ditawarkan, jadi order Bar dan Kitchen tidak tercampur. Order menunggu daftar batch selesai dimuat sebelum tombol *Kirim pesanan* aktif.' },
        { t: 'teks', isi: 'Baris baru bisa ditambah dari tombol *Tambah baris* di pojok kanan atas (di HP berupa ikon +; barisnya muncul paling atas) atau *Tambah baris bahan* di bawah daftar. Di form *Minta* dan *Kirim* gudang caranya sama.' },
        { t: 'catatan', judul: 'Bahan yang muncul mengikuti divisimu',
          isi: 'Form Order Belanja, Gudang Bar, dan Central Kitchen hanya menampilkan bahan yang *Area*-nya '
            + 'sesuai divisimu (Kitchen, Bar, atau Floor), ditambah bahan yang Area-nya kosong (dipakai semua '
            + 'divisi). Admin Ordering dan akun Office melihat semua bahan. Kalau ada bahan yang tidak muncul, '
            + 'minta Purchasing mencentang Area divisimu di *Database & Vendor*.' },
        { t: 'catatan', nada: 'awas', judul: 'Rekap muncul SEBELUM terkirim, bukan sesudah',
          isi: 'Itu satu-satunya kesempatan memeriksa sebelum ordernya berangkat. Bacalah '
            + 'jumlahnya, bukan cuma nama barangnya — salah ketik jumlah baru ketahuan saat '
            + 'barangnya datang.' },
        { t: 'catatan', nada: 'info', judul: 'Muncul catatan "vendor libur"',
          isi: 'Vendor barang itu tutup di tanggal kedatangan yang kamu pilih, dan belum ada vendor lain untuk barang itu. '
            + 'Order tetap bisa dikirim. Kalau tidak buru-buru, pilih tanggal lain.' },
        { t: 'catatan', nada: 'info', judul: 'Kalau muncul peringatan duplikat',
          isi: 'Berarti ada pengajuan serupa yang sudah masuk, mungkin dari rekanmu. Baca dulu '
            + 'isinya sebelum meneruskan — dua order untuk barang yang sama berarti barangnya '
            + 'datang dua kali.' },
        { t: 'catatan', nada: 'info', judul: 'Catatan per baris ikut terbaca di Purchasing',
          isi: 'Justru catatan yang paling sering menentukan (merek tertentu, ukuran tertentu), '
            + 'jadi tulislah di barisnya — bukan di catatan umum yang bisa terlewat.' },
        { t: 'catatan', nada: 'info', judul: 'Draf form belanja tersimpan otomatis',
          isi: 'Setiap perubahan di *Form Order Belanja* langsung tersimpan sebagai draf; tandanya *Draf tersimpan otomatis* dan jamnya di bawah daftar. *Simpan draft* juga bisa ditekan sendiri. Draf terbuka lagi saat kamu kembali dengan akun dan perangkat yang sama, dan hilang setelah order terkirim. Mau mulai dari awal? Tekan *Kosongkan*.' },
        { t: 'catatan', nada: 'info', judul: 'Simpan draft gudang, dan satuan terbesar otomatis',
          isi: 'Di form Minta dan Kirim gudang, tekan *Simpan draft* supaya isinya tersimpan di perangkat ini dan terbuka lagi saat kamu kembali. Begitu barang dipilih, satuannya otomatis yang terbesar (misalnya Botol untuk sirup, bukan ml); ganti kalau perlu.' },
      ],
    },

    {
      id: 'acc', layar: ['ordering_acc'], judul: 'Approval Order (head divisi)',
      isi: [
        { t: 'langkah', isi: [
          'Buka *Approval Order*, tab *Menunggu approval*.',
          'Periksa tiap barang. *Jumlah* dan *satuan* bisa diubah, misalnya 5 Kg menjadi 3 Pack. Isi 0 kalau barangnya tidak jadi dipesan.',
          'Barang yang kamu ubah menampilkan permintaan awalnya, misalnya *Diminta 5 Kg*.',
          'Tekan *Setujui* untuk meneruskan ke Purchasing, atau *Tolak* dengan alasannya.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Mengganti satuan tidak menghitung ulang jumlahnya',
          isi: 'Kalau satuannya diganti, periksa juga angkanya: 5 Kg yang diganti ke Gram menjadi 5 Gram. '
            + 'Perubahannya tercatat di catatan barang dan terlihat di *Riwayat approval* dan *Pengajuan saya*.' },
      ],
    },

    {
      id: 'ck', layar: ['ordering_ck', 'ordering_gb'], judul: 'Central Kitchen: minta & kirim',
      isi: [
        { t: 'teks', isi: 'Tab ini punya dua arah, dan keduanya BERLAWANAN. Perhatikan mana yang '
          + 'sedang kamu buka.' },
        { t: 'tabel',
          kepala: ['Form', 'Arahnya', 'Akibatnya'],
          baris: [
            ['Minta dari CK', 'CK menyiapkan barang untukmu.', 'Stok CK akan berkurang.'],
            ['Kirim ke CK', 'Kamu menyerahkan barang ke CK.', 'Stok CK BERTAMBAH.'],
          ] },
        { t: 'catatan', nada: 'awas', judul: 'Keduanya juga memunculkan rekap sebelum terkirim',
          isi: 'Dan kata kerjanya sengaja dibedakan — kalimat rekapnya menyebut arah yang dimaksud. '
            + 'Kalau yang kamu baca tidak sesuai dengan yang kamu maksud, batalkan: kamu salah '
            + 'membuka form.' },
        { t: 'catatan', nada: 'info', judul: 'Sisa stok & riwayat perubahan',
          isi: 'Tiap baris Minta dan Kirim menampilkan sisa stok gudang itu. Di Riwayat Gudang Bar, pengambilan dan kiriman bisa diubah lewat ikon pensil; baris yang pernah diubah memuat siapa yang mengubah dan kapan. Riwayat kiriman (CK dan Gudang Bar) juga bisa dihapus per baris dengan ikon tong sampah, atau sekaligus lewat Hapus semua; stok gudang dihitung ulang dan penghapusan selalu meminta konfirmasi.' },
        { t: 'catatan', nada: 'info', judul: 'Riwayat per barang',
          isi: 'Di tab Stok, klik sebuah barang untuk membuka seluruh riwayat keluar-masuknya di gudang itu: kiriman, pengambilan, check-in, dan mutasi manual Purchasing, terbaru di atas, lengkap dengan sisa stok setelah tiap baris. Kalau ada yang salah ketik, ubah jumlah, satuan, atau tanggalnya lewat ikon pensil, atau hapus barisnya; stok dihitung ulang. Ini berlaku juga untuk pengambilan, di Central Kitchen maupun Gudang Bar: pesanannya ikut berubah, dan ikut terhapus bila pengambilannya dihapus. Mutasi manual hanya bisa diubah peran Purchasing yang boleh mengubah.' },
        { t: 'catatan', nada: 'awas', judul: 'Hapus seluruh batch di Check-in',
          isi: 'Di lembar sebuah batch ada tombol Hapus semua baris untuk membuang seluruh pesanannya sekaligus. Per baris tetap bisa lewat ikon tong sampah. Keduanya tidak bisa dibatalkan.' },
        { t: 'catatan', nada: 'info', judul: 'Jalur kirim tidak menanyakan tanggal',
          isi: 'Tanggalnya hari ini, dan tidak diketik siapa pun. Kotak tanggal yang kosong di '
            + 'sana memang tidak ada.' },
      ],
    },

    {
      id: 'checkin', layar: ['ordering_checkin'], judul: 'Check-in Penerimaan',
      isi: [
        { t: 'langkah', isi: [
          'Buka *Check-in Penerimaan* saat barangnya datang.',
          'Cari ordernya.',
          'Cocokkan barang yang datang dengan yang diminta: jumlah dan kondisinya.',
          'Tandai yang diterima. Yang kurang atau rusak dicatat apa adanya.',
          'Simpan.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Bar dan Kitchen tampil terpisah',
          isi: 'Kalau satu batch belanja berisi pesanan dari dua divisi, Check-in menampilkannya sebagai dua kartu, '
            + 'misalnya *Belanja Bar* dan *Belanja Kitchen*. Pembagiannya mengikuti siapa yang memesan. Tiap kartu '
            + 'ditandai dan disimpan sendiri-sendiri.' },
        { t: 'catatan', nada: 'awas', judul: 'Jangan menandai lengkap kalau tidak lengkap',
          isi: 'Yang kurang harus tercatat sebagai kurang. Menandainya lengkap supaya layarnya '
            + 'bersih membuat selisihnya muncul di stock opname beberapa hari kemudian, tanpa '
            + 'satu pun petunjuk kapan ia hilang.' },
      ],
    },

    {
      id: 'masalah', judul: 'Masalah Umum',
      isi: [
        { t: 'tabel',
          kepala: ['Gejala', 'Kemungkinan sebabnya', 'Yang perlu dilakukan'],
          baris: [
            ['Tab Form Order tidak muncul',
              'Akunmu tidak diberi hak mengajukan order.',
              'Minta admin membukanya di tab Kelola Akses.'],
            ['Order sudah dikirim tapi tidak muncul di Purchasing',
              'Biasanya tanggal kebutuhannya berbeda dari yang dicari.',
              'Periksa tanggalnya, lalu konfirmasi ke tim purchasing.'],
            ['Barang yang saya minta tidak ada di daftar pilihan',
              'Barangnya belum terdaftar di master.',
              'Minta tim Purchasing menambahkannya di Database & Vendor.'],
            ['Satuan tidak bisa dipilih',
              'Satuannya mengikuti barang yang dipilih.',
              'Pilih barangnya lebih dulu; daftar satuannya menyusul.'],
          ] },
      ],
    },

  ],
} satisfies Panduan
