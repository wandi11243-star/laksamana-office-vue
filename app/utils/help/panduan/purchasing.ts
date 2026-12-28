/*
  PANDUAN: Stock, Purchasing
  ---------------------------------------------------------------------------
  Kuncinya 'purchasing'. Nama tab disalin dari sidebar deploy/stock/purchasing/.
  Daftar Kontak Vendor di panel ini adalah SUMBER TUNGGAL data vendor untuk
  seluruh Office — panel Brankas dan modul BD OS membacanya, tidak menyalinnya.
*/
import type { Panduan } from '../tipe'

export default {
  key: 'purchasing',
  ringkas: 'Antrian order yang masuk, jadwal jemput, belanja online, dan daftar kontak vendor '
    + 'berikut nomor rekeningnya.',
  untuk: 'tim purchasing',

  bagian: [

    {
      id: 'tentang', judul: 'Tentang Panel Purchasing',
      isi: [
        { t: 'teks', isi: 'Panel ini sisi PEMBELI. Yang masuk ke sini adalah order yang diajukan '
          + 'kru lewat panel Ordering.' },
        { t: 'tabel',
          kepala: ['Tab', 'Isinya'],
          baris: [
            ['Monitor Order', 'Antrian order yang masuk dan statusnya.'],
            ['Jemput Hari Ini', 'Barang yang perlu dijemput hari itu, dikelompokkan per vendor.'],
            ['Barang Online', 'Belanja yang dipesan lewat aplikasi atau marketplace.'],
            ['Central Kitchen', 'Permintaan dari dan ke CK.'],
            ['Rekap Per Bulan', 'Ringkasan pembelian sebulan.'],
            ['Database & Vendor', 'Master barang dan daftar kontak vendor.'],
          ] },
        { t: 'catatan', judul: 'Notifikasi HP order baru',
          isi: 'Setiap order baru (Order belanja, Gudang Bar, Central Kitchen) dikirim sebagai notifikasi ke semua '
            + 'pemegang akses Purchasing. Order yang perlu ACC head baru dikirim sesudah head menyetujuinya. '
            + 'Aktifkan sekali lewat tombol *Aktifkan* di *Beranda* (di iPhone, buka Office dari ikon di layar utama).' },
      ],
    },

    {
      id: 'database', layar: ['purchasing_database'], judul: 'Mengisi Database & Vendor',
      isi: [
        { t: 'teks', isi: 'Form *Ubah vendor* dan *Tambah/ubah bahan baku* kini lebih lebar dan isiannya dikelompokkan (vendor: Identitas, Pembayaran, Jadwal; bahan baku: Identitas, Satuan, Vendor, Daily SO). Di HP formnya terbuka layar penuh.' },
        { t: 'daftar', isi: [
          'Angka memakai pemisah titik gaya Indonesia: *15.000*, *1.250,5*. Ketik angka biasa; titiknya muncul sendiri.',
          'Nomor WA dan nomor rekening hanya menerima angka.',
          'Daftar bahan (per sumber) dan daftar vendor tampil 25 baris per halaman; pindah halaman atau ganti jadi 50/100 baris di bawah tabel. Mengurutkan kolom tetap mengurutkan seluruh daftar.',
          'Bahan yang tidak dipakai lagi cukup dimatikan lewat tombol *Aktif* langsung di daftar, tanpa membuka form. Bahan nonaktif tidak muncul lagi di form order.',
          '*Area* (Kitchen, Bar, Floor) menentukan divisi mana yang melihat bahan itu di form order. Kosongkan Area kalau bahan dipakai semua divisi.',
          'Barang yang disimpan di gudang (Central Kitchen atau Gudang Bar) punya isian *Satuan simpan stok gudang* dan pilihan *Dipack* atau *Curah*. Barang *Dipack* wajib diisi jumlah per pack, dan satuan "Pack" tidak boleh dipilih sebagai isi pack.',
          'Tombol tambah dan ubah bahan membuka form *Bahan baku* — form yang sama dengan HPP › Bahan & Harga. Pemegang akses HPP juga melihat bagian *Harga (HPP)* (satuan HPP, beli per, harga beli, sisi harga) di form itu, jadi data bahan dan harganya diubah sekaligus dari halaman mana saja.',
          'Bila satu barang punya lebih dari dua satuan (mis. ML, Botol, Dus), pilih satuan terkecilnya di *Satuan terkecil*, centang semua satuan yang dipakai, lalu isi *Ukuran satuan besar*: isinya dalam satu Botol atau Dus. Satuan isinya boleh dipilih: 1 Botol = 1000 ML, lalu 1 Dus = 24 Botol (sistem menghitung sendiri 1 Dus = 24.000 ML; kalau isi Botol diubah, Dus ikut menyesuaikan). Kg-Gram dan Liter-ML dihitung otomatis. Satuan *Pack* juga diisi di sini (mis. 1 Pack = 500 Gram), kecuali untuk barang gudang yang *Dipack* — isinya sudah diatur di bagian gudang. Dengan itu order dan stok bisa memakai satuan besar tanpa salah hitung.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'Cek isi pack sesudah mengubahnya',
          isi: 'Isi pack menentukan stok gudang. Setelah mengubahnya, buka lagi bahannya dan pastikan angkanya tetap. Perubahan "1 pack" yang dulu dibuat lewat Office versi baru sebelum Desember 2026 tidak tersimpan, jadi periksa ulang barang gudang yang pernah diubah.' },
      ],
    },

    {
      id: 'vendor', layar: ['purchasing_database'], judul: 'Daftar Kontak Vendor — dibaca modul lain',
      isi: [
        { t: 'catatan', nada: 'awas', judul: 'Daftar ini SUMBER TUNGGAL untuk seluruh Office',
          isi: 'Panel Brankas membacanya untuk mengisi kolom penerima di lembar pembayaran, dan '
            + 'modul BD OS membacanya di form Purchase Order. Nomor rekening yang kamu betulkan '
            + 'di sini langsung berlaku di sana. Jangan pernah membuat daftar vendor kedua di '
            + 'modul lain — dua daftar untuk perusahaan yang sama pasti berbeda ejaan dalam '
            + 'sebulan, dan yang mentransfer tidak punya cara tahu mana yang lebih baru.' },
        { t: 'tabel',
          kepala: ['Kolom', 'Isinya'],
          baris: [
            ['Nama vendor', 'Nama pendek yang diketik sehari-hari, misalnya "Toffin".'],
            ['Penerima', 'Nama SESUAI BUKU REKENING, misalnya "CV. Toffin Riau Jaya". Kosongkan kalau sama dengan nama vendor.'],
            ['Bank', 'Bank rekeningnya.'],
            ['No. rekening', 'Ditulis apa adanya, boleh bertanda hubung.'],
            ['WhatsApp, jadwal jemput, hari tutup', 'Untuk koordinasi harian.'],
          ] },
        { t: 'catatan', nada: 'awas', judul: 'Nama pendek ≠ nama penerima',
          isi: 'Beda satu huruf dari buku rekening membuat transfernya DITOLAK bank — dan itu baru '
            + 'ketahuan sesudah uangnya dikirim. Isi kolom Penerima kalau nama resminya berbeda.' },
        { t: 'catatan', nada: 'info', judul: 'Nomor rekening boleh bertanda hubung',
          isi: 'Begitulah tertulis di buku rekening, dan begitu pula yang dicocokkan mata. '
            + 'Perbandingan di sistem mengabaikan tanda hubungnya, jadi dua penulisan yang sama '
            + 'isinya tetap dikenali sama.' },
        { t: 'catatan', nada: 'info', judul: 'Rekening kembar cuma DIPERINGATKAN, tidak ditolak',
          isi: 'Satu perusahaan wajar punya beberapa nama dagang yang setor ke rekening yang sama. '
            + 'Yang tidak wajar adalah tidak menyadarinya.' },
        { t: 'catatan', nada: 'awas', judul: 'Impor Excel: ketiga kolom rekening ikut ekspor–impor',
          isi: 'Kalau kamu mengekspor, menyunting, lalu mengimpor ulang, pastikan kolom penerima, '
            + 'bank, dan nomor rekening ikut di berkasnya. Berkas yang kehilangan ketiganya akan '
            + 'mengembalikan seluruh vendor tanpa rekening — dan yang menyadarinya adalah orang '
            + 'yang mentransfer minggu depan.' },
      ],
    },

    {
      id: 'harian', layar: ['purchasing_dashboard', 'purchasing_jemput', 'purchasing_ck', 'purchasing_online'], judul: 'Pekerjaan Harian',
      isi: [
        { t: 'langkah', judul: 'Memproses antrian', isi: [
          'Buka *Monitor Order*, lihat yang masuk.',
          'Tentukan cara belinya: dijemput ke vendor, atau dipesan online.',
          'Kerjakan, lalu perbarui statusnya.',
        ] },
        { t: 'langkah', judul: 'Tab Event: snack event yang dibeli dari vendor', isi: [
          'Di *Monitor Order*, buka tab *Event*. Isinya menu Prasmanan yang di HPP ditandai *Dibeli dari vendor* (Bolu, Kue Sus, Nona Manis…) dari event Deal 45 hari ke depan.',
          'Angka merah di tab Event = menu yang sudah H-2 atau lebih dekat dan belum diorder. Kartu eventnya diberi tanda *Saatnya order*.',
          'Tiap menu menunjukkan jumlah dari Menu Final, kelompok dan jamnya, jam vendor harus datang (1 jam sebelum menu dipakai), serta status *Confirmed* dari marketing. Mulai H-2 menu yang belum di-confirm tertulis *Confirmed otomatis*.',
          'Pilih vendornya (terisi dari vendor yang dipilih di HPP › Resep, kalau kosong dari vendor terakhir untuk menu yang sama) dan periksa jumlahnya.',
          'Di bawah kartu event, tiap vendor punya kotak dengan dua tombol: *Order via WhatsApp* dan *Arsipkan item ini* / *Arsipkan semua*. Menu yang belum ada vendornya dikumpulkan di kotak *Belum ada vendor*.',
          '*Order via WhatsApp* mencatat menunya di antrean Monitor Order (nama "Event · nama event", tanggal datang = hari event, vendor yang dipilih), lalu membuka draf chat. Drafnya berisi tanggal event, jam kedatangan (1 jam sebelum menu paling awal dipakai; jam pemakaiannya tidak ditulis) dan rincian tiap menu; periksa lalu tekan *Buka WhatsApp*.',
          '*Arsipkan* juga mencatat menunya dulu kalau belum, lalu memindahkannya ke Arsip selesai.',
          'Kalau marketing mengubah jumlah sesudah diorder, barisnya menulis *Menu sekarang …: kirim ulang WhatsApp*. Tekan *Order via WhatsApp* lagi; ordernya ikut diperbarui.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'Belum dikonfirmasi marketing',
          isi: 'Sebelum H-2, menu yang belum di-confirm marketing ditandai merah, tapi tetap bisa diorder lewat WhatsApp (tercatat diorder tanpa konfirmasi). '
            + 'Lebih baik tanyakan dulu ke PIC marketing event itu. Barang yang sudah diberi status kedatangan tidak bisa diubah dari tab ini.' },
        { t: 'teks', isi: '*Jemput Hari Ini* mengelompokkan barang per vendor, jadi satu perjalanan '
          + 'bisa mengambil beberapa order sekaligus. *Barang Online* untuk yang dipesan lewat '
          + 'aplikasi — statusnya diperbarui saat barangnya datang.' },
        { t: 'tabel', kepala: ['Tombol di "Ambil dari Central Kitchen"', 'Yang terjadi'], baris: [
          ['Tandai diambil', 'Permintaan selesai dan stok CK langsung terpotong. Check-in Penerimaan ikut tercentang.'],
          ['Tutup tanpa potong stok', 'Permintaan hilang dari daftar (diarsipkan), stok CK tidak berubah. Untuk permintaan lama yang sudah diselesaikan dengan cara lain.'],
        ] },
        { t: 'langkah', judul: 'Order ke semua vendor sekaligus (tombol Order)', isi: [
          'Di *Monitor Order*, tekan *Order* di kanan atas. Terbuka daftar *vendor* per tanggal datang, dengan ringkasan barangnya.',
          'Atur sekaligus per vendor: *Pindahkan semua ke…* memindahkan semua barang vendor itu, *×* membuat semuanya tidak ikut dikirim. Permintaannya tetap ada di Monitor Order.',
          'Atur per barang: tekan nama vendornya untuk membuka barangnya, lalu ganti *jumlah* atau *vendor*, atau tekan *×* pada barang itu. Barang yang vendornya diganti pindah ke kotak vendor barunya.',
          'Pilihan vendor hanya *vendor utama dan alternatif* barang itu. Perlu yang lain? Pilih *Vendor lain…*. Barang yang belum punya vendor di Database & Vendor boleh memilih semua vendor.',
          'Tekan *Lanjut*. Barang menjadi satu pesan per vendor per tanggal datang. *Lihat pesan* menunjukkan isi chatnya. Vendor yang wajib jadwal jemput harus diisi tanggalnya dulu.',
          'Tekan *Kirim*. Pesan langsung terkirim dari nomor WhatsApp Purchasing, satu per satu. Yang berhasil otomatis masuk *Arsip selesai* dan tetap muncul di Check-in Penerimaan.',
          'Antar pesan ada jeda 4–8 detik supaya nomornya aman, jadi jangan tutup halaman sampai selesai.',
          'Setelah semua terkirim, *grup WhatsApp Purchasing* menerima satu rekap: siapa yang mengirim order, ke vendor mana, dan barangnya apa.',
          'Balasan vendor dibaca Admin Purchasing seperti biasa.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'Kalau tertulis "Tidak pasti terkirim"',
          isi: 'WhatsApp tidak memberi jawaban, jadi pesannya bisa sudah masuk bisa belum. Cek chat vendor itu di HP Purchasing, lalu pilih *Sudah masuk* atau *Kirim ulang*. '
            + 'Sistem sengaja tidak mengirim ulang sendiri supaya vendor tidak menerima order dobel.' },
        { t: 'teks', isi: 'Kalau dapur menambah jumlah barang yang sudah diorder, barang itu muncul lagi di *Order* dan hanya *tambahannya* yang dikirim. Barang yang tanggal datangnya sudah lewat awalnya tidak ikut; tekan *Ikutkan* kalau tetap mau diorder.' },
        { t: 'langkah', judul: 'Mengirim pesan ke vendor lewat WhatsApp', isi: [
          'Di *Monitor Order*, tekan kirim chat pada satu barang, atau *Kirim chat borongan* di kelompok *Gabung per vendor*.',
          'Terbuka *Draf chat vendor*: nama vendor dan nomor WA di kepala, ringkasan (tanggal datang, PIC, jumlah barang), tabel barang, dan pratinjau pesan dalam gelembung chat yang bisa dilipat.',
          'Pesannya sudah rapi: tanggal ditulis lengkap (Rabu, 2 Des 2026) dan barang bernomor lengkap dengan catatannya.',
          'Tekan *Salin teks*, atau *Buka WhatsApp* untuk langsung mengirim.',
        ] },
        { t: 'teks', isi: 'Di *Gabung per vendor*, tiap barang menampilkan *kapan diinput* (waktu order dikirim) di samping PIC-nya, dan judul kelompok menunjukkan rentang waktunya.' },
        { t: 'catatan', nada: 'info', judul: 'Batch punya judul, bukan kode',
          isi: 'Kelompok belanja ditampilkan dengan judul yang mudah dibaca, misalnya "Belanja Kitchen · datang Kam, 3 Des · 5 barang", bukan kode BATCH-… Batch yang namanya diketik orang dipakai apa adanya.' },
        { t: 'catatan', nada: 'info', judul: 'Arsip terkunci sampai tanggal jemput diisi',
          isi: 'Berlaku untuk vendor yang barangnya tidak bisa dijemput di hari yang sama. Pilih tanggalnya di kotak '
            + '*Isi tanggal jemput*: langsung tersimpan, kotaknya berubah biru, dan tombol arsip terbuka. Barangnya '
            + 'muncul di *Jemput Hari Ini* pada tanggal itu. Kalau gagal tersimpan, kotaknya kosong lagi.' },
        { t: 'catatan', nada: 'info', judul: 'Jadwal jemput & hari tutup vendor ada di masternya',
          isi: 'Isilah kolom itu di Database & Vendor. Itu yang menahan orang datang ke vendor '
            + 'pada hari ia tutup.' },
        { t: 'catatan', nada: 'info', judul: 'Vendor utama tutup di hari kedatangan',
          isi: 'Di *Order*, barangnya diberi catatan dan disarankan ke vendor alternatif yang buka. Tekan *Tetap …* kalau tetap mau '
            + 'ke vendor utama. Vendor yang tutup tetap bisa dipilih dan dikirimi order. Kalau belum ada penggantinya, isi '
            + '*vendor alternatif* barang itu di Database & Vendor.' },
      ],
    },

    {
      id: 'masalah', judul: 'Masalah Umum',
      isi: [
        { t: 'tabel',
          kepala: ['Gejala', 'Kemungkinan sebabnya', 'Yang perlu dilakukan'],
          baris: [
            ['Kolom penerima di lembar pembayaran Brankas kosong',
              'Vendor itu belum punya data rekening di sini.',
              'Lengkapi di Database & Vendor. Nominalnya tetap terbaca, cuma penerimanya kosong.'],
            ['Nama vendor di lembar pembayaran ditandai "tak ada di master"',
              'Vendor itu sudah dihapus dari daftar, atau namanya berbeda ejaan.',
              'Periksa ejaannya. Nama lama sengaja tetap terlihat, bukan dihapus dari lembar lama.'],
            ['Sesudah impor Excel, nomor rekening vendor hilang',
              'Berkas impornya tidak memuat kolom itu.',
              'Ekspor ulang dari sini, sunting berkas itu, lalu impor kembali.'],
            ['Order yang diajukan kru tidak muncul',
              'Tanggal kebutuhannya berbeda dari yang sedang dilihat.',
              'Periksa penyaring tanggalnya.'],
          ] },
      ],
    },

  ],
} satisfies Panduan
