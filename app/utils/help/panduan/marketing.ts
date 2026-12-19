/*
  PANDUAN: Marketing
  ---------------------------------------------------------------------------
  Kuncinya 'marketing'. Modul terbesar di Office (22 halaman), jadi panduan ini
  TIDAK mencoba menjelaskan semuanya — ia menjelaskan alur kerja hariannya dan
  hal-hal yang kalau salah menggeser uang. Nama menu disalin dari
  app/utils/layar/marketing.ts (sidebar).
*/
import type { Panduan } from '../tipe'

export default {
  key: 'marketing',
  ringkas: 'Dari peluang masuk sampai acaranya berjalan: pipeline, brief & penawaran, '
    + 'reservasi VIP, invoice, dan pengakuan omsetnya.',
  untuk: 'tim marketing dan manajemen',

  bagian: [

    {
      id: 'tentang', judul: 'Alur Kerja di Modul Ini',
      isi: [
        { t: 'teks', isi: 'Urutan menu di sidebar mengikuti alur kerja sehari-hari, bukan urutan '
          + 'abjad. Kalau kamu baru di modul ini, bacalah dari atas ke bawah.' },
        { t: 'tabel',
          kepala: ['Kelompok', 'Menu', 'Untuk apa'],
          baris: [
            ['Ruang Komando', 'Dashboard, Kalender', 'Apa yang sedang berjalan dan kapan.'],
            ['Event', 'Sales Pipeline & Event, Reservasi VIP, Request Design & Video', 'Dari peluang sampai acaranya siap jalan. Event Brief & Quotation dibuka dari detail sebuah event.'],
            ['Finance & Kontrol', 'Menu Kalkulator, Invoice & Payment, Approval Flow, Purchase Order', 'Uangnya. Purchase Order mengirim kebutuhan pembelian ke papan Purchasing BD OS.'],
            ['Analitik', 'Performa Omset & Bonus, Reporting', 'Hasilnya.'],
            ['Sistem', 'Database Client, Katalog, Notification Center, Kelola Akses, Pengaturan, Log Activity', 'Data induk yang jarang diubah, pengingat penting, dan jejak perubahan.'],
          ] },
        { t: 'gambar', berkas: 'marketing/pipeline.png',
          teks: 'Sales Pipeline & Event: papan Kanban dan Daftar Event dalam satu halaman, satu baris penyaring PIC di atasnya.',
          tandai: [
            'Tombol Kanban dan Daftar Event, serta Event Baru.',
            'Baris penyaring PIC, berlaku untuk kedua tampilan.',
            'Kartu peluang per tahap (Lead, Prospect, Approval, dan seterusnya), bisa digeser antar kolom.',
          ] },
      ],
    },

    {
      id: 'event-baru', judul: 'Membuat Event Baru',
      isi: [
        { t: 'langkah', isi: [
          'Buka *Sales Pipeline & Event*, tekan tombol event baru.',
          'Isi *Nama Event* dan pilih *client*-nya. Client baru bisa dibuat dari sini juga.',
          'Isi *tanggal* dan *jam*-nya.',
          'Jawab *Pengakuan Omset*. Ini WAJIB, dan pilihannya cuma dua.',
          'Simpan.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'Pengakuan Omset: pilihannya dua, bukan tiga',
          isi: '*Menu sudah ditetapkan* berarti tamunya bayar sebagai satu grup — omsetnya diakui '
            + 'untuk marketing, dan kasir shift malam itu dipotong. *Menu dipilih di tempat* '
            + 'berarti tamunya bayar sendiri-sendiri di meja — omsetnya tetap milik kasir. '
            + 'Kalau ada event lama yang berbunyi "belum ditentukan", itu bukan pilihan ketiga: '
            + 'itu pertanyaan yang belum pernah dijawab.' },
        { t: 'catatan', nada: 'awas', judul: 'Jangan menebak untuk event lama',
          isi: 'Menjawabnya asal adalah keputusan tentang uang orang. *Menu ditetapkan* memotong '
            + 'kasir untuk acara yang mungkin tidak seharusnya; *dipilih di tempat* menghilangkan '
            + 'omset marketing dari pengakuan. Dua-duanya salah tanpa menimbulkan galat apa pun. '
            + 'Tanyakan ke PIC-nya, jangan ditebak.' },
        { t: 'catatan', nada: 'info', judul: 'Event yang belum menjawab ditandai di daftarnya',
          isi: 'Cari chip penandanya di Daftar Event, lalu buka kartu Pengakuan Omset di halaman '
            + 'detail acaranya. Hanya yang belum menjawab yang ditandai.' },
      ],
    },

    {
      id: 'info-security', judul: 'Kirim Info Event ke Grup Security',
      isi: [
        { t: 'langkah', isi: [
          'Buka *Sales Pipeline & Event*, tekan *Info Security*.',
          'Semua event yang akan datang tampil, dikelompokkan per tanggal. Centang event mana saja yang mau dikabarkan — boleh dari tanggal berbeda. Event *Deal* untuk besok sudah tercentang.',
          'Periksa *Pratinjau pesan*: event dikelompokkan per tanggal, loading masuk di tanggal loading-nya. Teksnya boleh diubah dulu.',
          'Tekan *Buka WhatsApp*, lalu pilih grup Security. Atau *Salin teks* dan tempel di grup.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Isinya dari data event',
          isi: 'Jam setup, jam event, pax, area, parkir VIP, *Security Note*, dan jadwal loading (dekor, in, out) '
            + 'diambil dari data event. Kalau ada yang kosong atau salah, perbaiki di detail event-nya, bukan di teks WhatsApp, '
            + 'supaya kiriman otomatis jam 16.00 juga ikut benar.' },
      ],
    },

    {
      id: 'brief', judul: 'Detail Event & Event Brief',
      isi: [
        { t: 'daftar', isi: [
          'Status event bisa dipindah langsung dari detail event, tanpa kembali ke pipeline.',
          'Di *Informasi Dasar* client event bisa diganti. Nama event dan pax boleh dikosongkan saat diedit.',
          'Saran *Jenis* dan *Menu* untuk paket prasmanan diambil dari Prasmanan di HPP.',
          'Tabel menu Kitchen dan Bar memakai susunan seperti Office lama, dengan *Catatan Booth*. Kotak teks panjang bisa ditarik ukurannya.',
          'Unggah berkas diperkecil otomatis dan menampilkan tahap serta persentasenya; *Lampiran Rundown* tampil sebagai gambar.',
          'Rundown tanpa jam cukup ditulis di *Catatan Rundown*; isian ini sudah memenuhi Rundown Acara yang wajib.',
          'Jawaban *Ya* / *Tidak* bisa dibatalkan: klik lagi jawaban yang terpilih.',
          'Tabel *Daftar Menu Bar* muncul per komponen bar yang dicentang (Beverage, Dessert, Fruit). Di sebelah kolom *Jam* ada kolom *Catatan* untuk keterangan jam keluar makanan, mis. "ikut CO kasir" atau "tunggu MC". Catatan ini ikut tampil di Overview dan Radar.',
          'Di tab Finance, *Kasir* hanya berisi tabel *Ketentuan Bill* (Open Bill / Close Bill beserta keterangannya), gambar voucher, *Catatan untuk Kasir*, dan *Catatan Invoice*. Harga, pax, dan sistem pembayaran cukup ditulis di *Rincian Tagihan* dan Ketentuan.',
          'Baris di Rundown, tabel menu, item, barang, dan *Rincian Tagihan* bisa dipindah naik atau turun: seret pegangan di sebelah kiri baris, dengan mouse maupun jari. Urutannya tersimpan saat event disimpan. Di *Menu Kalkulator* caranya sama.',
          'Mencetak *Event Brief* hanya mencetak dokumennya (tanpa judul halaman, tombol, atau label mode uji), dan bagian boleh bersambung antarhalaman.',
        ] },
        { t: 'langkah', judul: 'Confirm menu yang dibeli dari vendor', isi: [
          'Di HPP › Resep › Prasmanan, menu yang dibeli dari vendor (mis. Bolu, Kue Sus, Nona Manis) ditandai *Dibeli dari vendor*.',
          'Di tabel menu event (Menu Final atau Daftar Menu Bar), menu itu ditandai "dibeli dari vendor" di daftar saran. Begitu dipilih atau diketik, barisnya langsung mendapat tombol *Confirm* di sebelah Catatan.',
          'Tekan *Confirm* kalau menu dan jumlahnya sudah pasti. Tombolnya berubah hijau *Confirmed*; klik lagi untuk membatalkan.',
          'Kalau menu atau jumlahnya diubah sesudah confirm, tombolnya jadi *Confirm ulang*. Tekan lagi supaya purchasing memesan angka yang benar.',
          'Purchasing memesannya mulai H-2 dari Monitor Order › Event, memilih vendornya, dan barang datang di hari event.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Kotak "Menu dibeli dari vendor" di tab Operasional',
          isi: 'Kotak ini meringkas tiap menu yang dibeli: sudah di-confirm atau belum, dan sudah diorder purchasing '
            + 'atau belum (berikut jumlah dan vendornya). Kalau jumlah di order beda dengan menu, atau menu yang sudah '
            + 'diorder dihapus dari tabel, kotaknya memberi tanda: kabari purchasing.' },
        { t: 'catatan', nada: 'awas', judul: 'Lupa confirm: otomatis confirmed di H-2',
          isi: 'Mulai H-2, menu yang belum di-confirm otomatis dianggap confirmed: tombolnya jadi *Otomatis* (hijau garis) '
            + 'dan purchasing memesan jumlah yang tertulis di menu saat itu. Sebelum H-2 purchasing pun tetap bisa memesan, '
            + 'tercatat "diorder tanpa konfirmasi". Confirm sedini mungkin supaya jumlahnya pasti.' },
        { t: 'catatan', nada: 'info', judul: 'Versi Client memakai daftar izin',
          isi: 'Versi yang dibagikan ke client hanya memuat bagian yang diizinkan di daftar izin, bukan seluruh isi internal.' },
      ],
    },

    {
      id: 'vip', judul: 'Reservasi VIP',
      isi: [
        { t: 'teks', isi: 'Reservasi VIP dicatat di sini, tapi mejanya dikunci di database modul '
          + 'Reservasi — satu ruangan, satu daftar meja. Yang kamu kunci di sini benar-benar '
          + 'tidak bisa dipesan lagi oleh kru Reservasi.' },
        { t: 'langkah', isi: [
          'Buka *Reservasi VIP*, buat baru.',
          'Isi nama tamu, tanggal, dan *JAM*-nya.',
          'Pilih mejanya di denah. Meja yang sudah terpakai tampil pudar.',
          'Isi nominal dan DP kalau ada. Tiap DP lahir dari satu berkas bukti.',
          'Simpan.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'PIC Marketing menentukan omsetnya masuk ke siapa',
          isi: 'Omset reservasi *Assisted* masuk ke Performa Omset & Bonus milik *PIC Marketing*-nya. Reservasi baru otomatis '
            + 'memakai namamu kalau kamu kru Marketing, dan bisa diganti di form. Tanpa PIC, reservasinya hanya terlihat di *Semua*.' },
        { t: 'catatan', nada: 'info', judul: 'Dokumen pendukung',
          isi: 'Di form reservasi ada *Dokumen pendukung* untuk PDF, gambar, Word, atau Excel. Bisa beberapa berkas, maksimal 40 MB '
            + 'per berkas. Dokumennya tersimpan setelah kamu menekan *Simpan*, dan bisa dibuka dari detail reservasi.' },
        { t: 'catatan', nada: 'awas', judul: 'Isi jamnya sebelum memilih meja',
          isi: 'Kuncian meja berlaku 3 jam sebelum sampai selesai, bukan sehari penuh. Selama '
            + 'jamnya masih kosong, denahnya dihitung dari jam 00:00 — jadi meja yang sebenarnya '
            + 'sudah dipesan tamu jam 20:00 akan tampil BEBAS. Pita peringatannya muncul selama '
            + 'jamnya belum diisi; jangan diabaikan.' },
        { t: 'catatan', nada: 'info', judul: 'Dua VIP boleh di jam yang sama',
          isi: 'Yang dikunci adalah mejanya, bukan jamnya. Dua reservasi VIP, atau VIP dan tamu biasa, '
            + 'boleh di tanggal dan jam yang sama selama mejanya berbeda. Yang ditolak hanya meja '
            + 'yang sudah dipesan tamu lain di jam itu.' },
        { t: 'catatan', nada: 'info', judul: 'Denah bawaan yang ditawarkan mengikuti harinya',
          isi: 'Susunan meja hari kerja dan akhir pekan memang berbeda, jadi yang ditawarkan cuma '
            + 'yang berlaku pada tanggal itu. Denah khusus satu tanggal yang dibuat kru Reservasi '
            + 'menang atas segalanya.' },
        { t: 'catatan', nada: 'awas', judul: 'Kalau ada pita "reservasi VIP tidak ada di daftar ini"',
          isi: 'Itu berarti booking-nya masih hidup di modul Reservasi tapi barisnya hilang dari '
            + 'sini. Pitanya menyebut mana saja, berikut tombol *Pulihkan*. Yang sudah dibatalkan '
            + 'dilipat terpisah dan tidak menuntut apa pun — yang perlu dipulihkan yang masih hidup.' },
        { t: 'catatan', nada: 'info', judul: 'Nominal & Pengakuan Omset TIDAK ikut dipulihkan',
          isi: 'Keduanya memang tidak pernah ada di modul Reservasi, jadi menebaknya berarti '
            + 'mengarang omzet orang. Setelah dipulihkan, isilah nominalnya dan jawab Pengakuan '
            + 'Omsetnya seperti biasa.' },
        { t: 'catatan', nada: 'info', judul: 'Yang dibatalkan bisa dibuka kembali',
          isi: 'Tombolnya ada di daftar dan di layar detailnya. Mejanya diperiksa ulang lebih dulu '
            + '— begitu dibatalkan, mejanya bebas, jadi tamu lain bisa saja sudah memesannya.' },
      ],
    },

    {
      id: 'uang', judul: 'Penawaran, Invoice, dan Omset yang Diakui',
      isi: [
        { t: 'teks', isi: 'Angka yang tercetak di Surat Penawaran, di Invoice, dan yang dipakai '
          + 'menghitung bonus semuanya diturunkan dari rincian yang sama di tab Finance '
          + 'sebuah event. Mengetiknya di satu tempat sudah cukup.' },
        { t: 'langkah', isi: [
          'Buka event-nya, masuk ke tab Finance.',
          'Isi rinciannya: F&B, sewa venue, biaya teknis, dan lain-lain.',
          'Buka *Event Brief & Quotation* untuk mencetak penawarannya.',
          'Kalau sudah deal, terbitkan invoice-nya di *Invoice & Payment*.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Status invoice mengikuti status event',
          isi: 'Event berstatus *Deal* atau *Event Done* yang nilainya sudah terisi selalu tampil di *Invoice & Payment*. Belum dibayar: '
            + '*Unpaid*, lalu *Overdue* mulai H-7 dan sesudah acaranya. Sudah dibayar sebagian: *Pending*. Lunas: *Paid*. Event yang '
            + 'sudah lewat dan belum lunas ada di tab *Lewat, belum lunas*. Yang tidak tampil hanya event yang Rincian Tagihan-nya masih kosong.' },
        { t: 'catatan', nada: 'info', judul: 'Mencari invoice',
          isi: 'Ketik nama event, client, perusahaan, atau nomor invoice di kotak cari *Invoice & Payment*. Angka di tiap tab ikut '
            + 'menyesuaikan, jadi kelihatan event-nya ada di tab mana.' },
        { t: 'catatan', nada: 'info', judul: 'Menyimpan invoice atau lembar tagihan sebagai PDF',
          isi: 'Tombol *Cetak* di *Invoice Resmi* dan *Pratinjau Lembar Tagihan* membuka lembarnya di jendela baru, lalu dialog '
            + 'cetak muncul: pilih *Simpan sebagai PDF*. Kalau tidak ada yang terbuka, izinkan popup untuk Office di browser. '
            + 'Lembar tagihan memuat diskon, service charge, PB1, dan tambahan hari-H (open bill) kalau ada.' },
        { t: 'catatan', nada: 'info', judul: 'MoU dan arsip di Surat Penawaran',
          isi: 'Kartu *Surat Penawaran* di detail event punya *Dokumen lain (MoU, arsip)*: boleh lebih dari satu berkas (PDF, gambar, Word, '
            + 'Excel, maksimal 40 MB per berkas) dan langsung tersimpan. Surat penawarannya sendiri tetap satu PDF, yang itu yang '
            + 'disetujui dan dikirim ke client.' },
        { t: 'catatan', nada: 'info', judul: 'Performa Omset & Bonus: angka finance yang menentukan',
          isi: 'Halaman itu menampilkan omset yang BENAR-BENAR diakui — angkanya datang dari '
            + 'Breakdown Sumber yang diisi finance, bukan dari nominal yang kamu ketik di sini. '
            + 'Kolom nominal di sana ada sebagai pembanding: kalau keduanya berselisih, itu yang '
            + 'perlu dibicarakan dengan finance.' },
        { t: 'catatan', nada: 'info', judul: 'Riwayat pembayaran di Performa',
          isi: 'Tekan *Riwayat* di baris event pada Performa Omset & Bonus untuk melihat semua pembayarannya beserta bukti transfernya, '
            + 'sama dengan yang ada di Invoice & Payment. Untuk Reservasi VIP yang tampil adalah DP-nya. Baris yang diketik finance '
            + 'sendiri di Breakdown Sumber tidak punya tombol ini.' },
        { t: 'catatan', nada: 'info', judul: 'Open bill hari-H',
          isi: 'Kolom *Open Bill* menampilkan open bill yang ikut diakui. Tekan *+ Open bill* di baris event untuk '
            + 'mencatat pesanan tambahan hari-H (sama dengan Tambahan Open Bill di Invoice & Payment). Open bill '
            + 'dari Marketing langsung ikut Diakui dan bonus PIC begitu event-nya sudah diinput finance di '
            + 'Breakdown Sumber, dan ditandai "dari Marketing". Kalau finance sudah mencentang open bill sendiri '
            + 'untuk event itu, angka finance yang dipakai supaya tidak terhitung dua kali.' },
        { t: 'catatan', nada: 'awas', judul: 'Yang berbunyi "belum diinput finance" bukan berarti nol',
          isi: 'Itu berarti barisnya belum dibuat di Breakdown Sumber, bukan bahwa acaranya tidak '
            + 'membawa omset. Dua hal itu sengaja dibedakan supaya tidak ada yang menyimpulkan '
            + 'acaranya gagal padahal angkanya belum pernah diketik.' },
        { t: 'catatan', nada: 'info', judul: 'Siapa yang bisa melihat capaian siapa',
          isi: 'Yang keterangannya di Office memuat kata *Head* bisa membuka tiap anggota tim. '
            + 'Yang lain melihat capaiannya sendiri dan tab *Semua* — yang sengaja tetap terbuka, '
            + 'karena ia angka gabungan dan justru itu pembandingmu terhadap tim.' },
      ],
    },

    {
      id: 'desain', judul: 'Request Design & Video',
      isi: [
        { t: 'langkah', isi: [
          'Buka *Request Design & Video*, buat permintaan baru.',
          'Tulis apa yang diminta, jenisnya, dan kapan dibutuhkan.',
          'Lampirkan referensi kalau ada.',
          'Kirim. Tim Konten membacanya dari modul mereka.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Halaman ini terbuka di tab "Belum Selesai"',
          isi: 'Itu yang paling sering dicari. Yang sudah dikerjakan pindah sendiri ke tab '
            + '*Sudah Selesai*; angka di tiap tab memberitahu berapa isinya sebelum kamu menekannya.' },
        { t: 'catatan', nada: 'info', judul: 'Request dari Event tidak tampil di sini',
          isi: 'Request yang dibuat dari modul Event hanya terlihat di modul Event, dan request Marketing hanya di sini. Keduanya bertemu di antrian modul Konten, ditandai *dari Marketing* atau *dari Event*.' },
        { t: 'catatan', nada: 'awas', judul: 'Lampiran foto besar bisa memenuhi penyimpanan peramban',
          isi: 'Kalau muncul peringatan tentang salinan lokal yang gagal disimpan, datamu TETAP '
            + 'terkirim ke server — yang gagal cuma cadangan di perangkatmu. Tapi jangan menutup '
            + 'tab di tengah pengiriman sesudah peringatan itu muncul. Kecilkan ukuran fotonya '
            + 'sebelum diunggah.' },
      ],
    },

    {
      id: 'katalog', judul: 'Katalog: Presentasi Venue',
      isi: [
        { t: 'teks', isi: 'Katalog berisi beberapa *presentasi*, misalnya Katalog Venue, Layout & Posisi Meja, '
          + 'dan Kapasitas & Spesifikasi. Klik kartu presentasi untuk membuka dan mengedit slide-nya.' },
        { t: 'langkah', judul: 'Membuat presentasi', isi: [
          'Tekan *Presentasi Baru*, isi judulnya.',
          'Pilih *Kosong*, atau *Template Layout & Posisi Meja* (sampul, Clear Area, U Shape, Teater Seating, Table Setting).',
          'Simpan. Presentasinya langsung terbuka untuk diisi.',
        ] },
        { t: 'tabel', kepala: ['Jenis slide', 'Isi', 'Cara menambah'], baris: [
          ['Gambar', 'Satu gambar penuh, cocok untuk halaman dari Canva', '*Tambah Gambar* (boleh pilih banyak file sekaligus)'],
          ['Galeri foto', 'Sampai 6 foto berdampingan dalam satu slide', '*Slide Lain* → Galeri foto, lalu Edit → Tambah foto'],
          ['Tabel', 'Tabel kapasitas meja, ukuran, atau spesifikasi sound', '*Slide Lain* → Tabel, lalu Edit → tempel sel dari spreadsheet'],
          ['Teks', 'Slide judul atau pembatas bagian', '*Slide Lain* → Slide judul / teks'],
          ['Desain bebas', 'Teks, gambar, dan bentuk yang diatur sendiri seperti di Canva', '*Desain Slide*'],
        ] },
        { t: 'langkah', judul: 'Mendesain slide sendiri (seperti Canva)', isi: [
          'Buka presentasinya, tekan *Desain Slide*. Pilih *Template* sebagai awal, atau mulai dari *Kosong*.',
          'Tab *Tambah*: tambahkan judul, subjudul, isi teks, gambar (boleh beberapa), atau bentuk (kotak, lingkaran, garis).',
          'Seret elemen untuk memindahkan. Tarik titik di sudut untuk mengubah ukuran, tombol bulat di bawahnya untuk memutar. Garis merah muncul saat elemen pas di tengah atau sejajar elemen lain.',
          'Klik 2× teks untuk mengetik langsung; klik 2× kotak gambar untuk memilih/mengganti gambarnya.',
          'Atur huruf, ukuran, warna, tebal/miring, rata, transparansi, dan lapisan di panel kanan (di HP: tab *Atur*). Tab *Latar* untuk warna atau gambar latar.',
          'Tekan *Simpan*. Slide desain bisa dibuka lagi lewat *Edit*.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Slide gambar lama bisa diubah jadi desain',
          isi: 'Di *Edit* slide gambar atau teks ada tombol *Buka Editor Desain*: gambarnya jadi latar penuh, judulnya jadi teks yang bisa diatur. '
            + 'Pintasan di komputer: Del hapus, Ctrl+D duplikat, Ctrl+Z / Ctrl+Y urungkan/ulangi, panah untuk geser sedikit, Ctrl+S simpan.' },
        { t: 'langkah', judul: 'Memindahkan desain Canva ke Katalog', isi: [
          'Di Canva: *Bagikan → Unduh*, pilih PNG atau JPG, centang semua halaman, lalu unduh dan ekstrak zip-nya.',
          'Buka presentasinya di Katalog, tekan *Tambah Gambar*, pilih semua file sekaligus.',
          'Urutan slide mengikuti nomor file (1, 2, 3, … 10), jadi sama dengan urutan di Canva.',
        ] },
        { t: 'teks', isi: 'Untuk mengubah urutan, *seret kartu slide* lalu lepas di posisi tujuan (di komputer). '
          + 'Di HP, pakai tombol panah naik/turun di bawah kartu.' },
        { t: 'catatan', nada: 'info', judul: 'Menu tiap presentasi',
          isi: 'Tombol titik tiga di kartu presentasi berisi *Ganti nama*, *Duplikat*, dan *Hapus presentasi*. '
            + 'Menghapus slide terakhir ikut menghapus presentasinya.' },
      ],
    },

    {
      id: 'masalah', judul: 'Masalah Umum',
      isi: [
        { t: 'tabel',
          kepala: ['Gejala', 'Kemungkinan sebabnya', 'Yang perlu dilakukan'],
          baris: [
            ['Meja yang saya mau tidak bisa dipilih',
              'Sudah dipesan pada jam yang beririsan.',
              'Periksa jamnya. Kuncian berlaku 3 jam sebelum acara.'],
            ['Omset event tidak muncul di Performa',
              'Barisnya belum diisi finance, atau PIC-nya belum cocok.',
              'Periksa kolom Diakui di Daftar Event, lalu koordinasi dengan finance.'],
            ['Panel kanan bawah berbunyi belum tersimpan',
              'Kiriman ke server gagal.',
              'Datanya masih aman di perangkat dan kirim ulang masih berjalan. Jangan tutup tabnya; tekan Coba lagi.'],
            ['Muncul "Sebagian Perubahan Tidak Tersimpan"',
              'Sebab tersering: modul ini terbuka di lebih dari satu tab.',
              'Tutup tab yang lain, lalu tekan Muat ulang di modal itu.'],
            ['Foto di Request Design gagal diunggah',
              'Penyimpanan peramban penuh oleh foto-foto sebelumnya.',
              'Kecilkan fotonya. Datanya tetap dikirim ke server.'],
            ['Event lama PIC-nya tertulis jabatan, bukan nama',
              'Data lama dari sebelum kolom PIC dikunci.',
              'Kotaknya masih bisa diketik untuk event lama. Betulkan satu per satu.'],
          ] },
      ],
    },

  ],
} satisfies Panduan
