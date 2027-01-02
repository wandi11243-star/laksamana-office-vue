/*
  PANDUAN: Event
  ---------------------------------------------------------------------------
  Kuncinya 'event'. Nama menu yang disebut di sini disalin dari app/utils/layar/event.ts
  (sidebar); kalau menu di sana diganti namanya, panduan ini ikut harus diganti,
  kalau tidak orang mencari menu yang sudah tidak ada.
*/
import type { Panduan } from '../tipe'

export default {
  key: 'event',
  ringkas: 'Merencanakan acara dari wacana sampai selesai: jadwal talent, tiket, check-in hari H, '
    + 'dan laporan hasilnya.',
  untuk: 'tim event dan manajemen',

  bagian: [

    {
      id: 'tentang', judul: 'Tentang Modul Event',
      isi: [
        { t: 'teks', isi: 'Modul Event mengurus acara yang diselenggarakan sendiri: musik, pertunjukan, '
          + 'dan acara berjadwal talent. Acara pesanan klien yang dijual tim Marketing diurus di '
          + 'modul Marketing, bukan di sini.' },
        { t: 'teks', isi: 'Menu di kiri dikelompokkan mengikuti urutan kerja: merencanakan, menjalankan, '
          + 'lalu menilai hasilnya.' },
        { t: 'tabel',
          kepala: ['Kelompok', 'Menu', 'Untuk apa'],
          baris: [
            ['Ruang Komando', 'Dashboard, Kalender', 'Apa yang perlu perhatian hari ini, jadwal talent yang belum diisi, dan kapan acaranya.'],
            ['Event & Talent', 'Event Management, Request Design & Content, Database Mitra, Talent Management, Talent Schedule', 'Acaranya, permintaan desain/video, data mitra kerjasama, data penampil, dan jadwal tampil (termasuk jadwal off).'],
            ['Finance & Kontrol', 'Approval Flow, Fee & Pembayaran', 'Putusan manajemen dan bayaran talent.'],
            ['Operasional', 'Ticketing, Check-in', 'Penjualan tiket sampai tamu masuk pintu.'],
            ['Analitik', 'Report & Analytics, Performa Omset & Bonus', 'Ringkasan, laporan, performa acara, dan omset yang diakui.'],
            ['Sistem', 'Jam Talent, Kelola Akses', 'Jam bawaan talent, dan siapa boleh apa.'],
          ] },
        { t: 'gambar', berkas: 'event/dashboard.png',
          teks: 'Dashboard modul Event: ringkasan hari ini, status event, dan jadwal talent yang belum diisi.',
          tandai: [
            'Sidebar menu, dikelompokkan Ruang Komando, Event & Talent, Finance & Kontrol, Operasional, Analitik, dan Sistem.',
            'Kartu ringkasan: event hari ini, talent tampil, pendapatan bulan ini, dan slot jadwal talent yang kosong.',
            'Status Event: jumlah event per status, dan daftar Jadwal Talent Belum Diisi dengan tombol Isi Jadwal dan Set Off.',
          ] },
        { t: 'catatan', nada: 'info', judul: 'Dua menu bernama mirip, isinya berbeda',
          isi: 'Tab *Performa* di *Report & Analytics* menilai jalannya acara: talent, tiket, dan kehadiran. '
            + '*Performa Omset & Bonus* menilai uangnya: omset yang diakui dan bonus yang dihitung '
            + 'dari situ. Keduanya sengaja dipertahankan karena menjawab pertanyaan yang berbeda.' },
        { t: 'catatan', nada: 'info', judul: 'Kalender menampilkan Marketing dan Reservasi, tapi tidak membukakan aksesnya',
          isi: 'Akun yang hanya punya akses Event tetap melihat acara Marketing dan reservasi di *Kalender*. '
            + 'Acara Marketing tampil hanya yang berstatus Deal atau Event Done, tanpa nama klien, dan kartunya tidak bisa dibuka. '
            + 'Reservasi tampil sebagai jumlah dan pax per hari, tanpa daftar tamu. '
            + 'Daftar tamu dan rincian acara Marketing hanya terbuka bagi akun yang punya akses Reservasi atau Marketing.' },
      ],
    },

    {
      id: 'buat', judul: 'Membuat Event Baru',
      isi: [
        { t: 'langkah', isi: [
          'Buka *Event Management* lalu tekan *Tambah Event*. Atau buka *Kalender* dan klik tanggal yang masih kosong: tanggalnya sudah terisi (jam 19:00).',
          'Isi *nama acara*, *tanggal*, dan *jamnya*.',
          'Pilih *Free* atau *Berbayar*. Pilihan ini wajib; hanya dicatat dan ditampilkan (badge *Free* di daftar), tidak mengubah rumus omset atau bonus di Finance.',
          'Pilih *jenis acara*. Jenis inilah yang dipakai laporan untuk mengelompokkan omset, jadi jangan dilewati.',
          'Isi *tempat* dan perkiraan *kapasitas* tamunya.',
          'Simpan. Acaranya langsung muncul di Kalender.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Kolom PIC terisi sendiri',
          isi: 'Kolom PIC event baru dikunci ke akun yang sedang login, dan itu disengaja: kolom itu '
            + 'yang menentukan omset acaranya diakui ke siapa di Finance. Untuk event lama yang '
            + 'PIC-nya masih berisi jabatan seperti "Event Manager", kolomnya masih bisa diketik '
            + 'supaya bisa dibetulkan.' },
        { t: 'langkah', judul: 'Kalau acaranya belum pasti', isi: [
          'Tambahkan seperti biasa dengan status *Planning* atau *Prospect*. Tab *Perencanaan* dan *Riwayat* sudah tidak ada: semua acara kini ada di satu daftar.',
          'Di *Event Management* ada dua tampilan: *Tabel* (klik di mana saja pada satu baris untuk membuka detail acaranya) dan *Kanban* (geser kartu antar tahap).',
          'Rencana hanya naik ke *Upcoming* lewat persetujuan manajemen di *Approval Flow*.',
        ] },
      ],
    },

    {
      id: 'briefing', judul: 'Briefing di Detail Event',
      isi: [
        { t: 'teks', isi: 'Buka sebuah acara dari *Event Management* untuk menyusun briefingnya. Detail acara punya empat tab: *Briefing*, *Hari-H*, *Finance*, dan *Overview*. Di bagian atas ada *Ringkasan Pengisian*: chip per bagian yang menunjukkan mana yang sudah terisi.' },
        { t: 'tabel',
          kepala: ['Bagian', 'Isinya'],
          baris: [
            ['E.1 Dasar', 'Penyelenggara, jenis kegiatan (dropdown), perkiraan pax, dan *Poin penting* acara. Di sini juga ada saklar *Butuh design & marketing content* (mati bawaannya).'],
            ['E.2 Mitra', 'Hanya muncul bila penyelenggaranya kerjasama: nama mitra, PIC, WA, siapa yang memegang, dan bentuk kerjasamanya.'],
            ['E.3 Kategori, Paket F&B & Flow Masuk', 'Kategori tiket, unggah poster/menu paket F&B beserta catatannya, dan unggah gambar flow masuk.'],
            ['E.4 Design & Marketing Content', 'Hanya muncul bila saklar di E.1 dinyalakan. Lihat bagian *Request Design dari E.4* di bawah.'],
            ['E.5 Layout', 'Unggah gambar layout / seating plan beserta catatannya.'],
            ['E.6 Security, Safety & Akses Parkir', 'Keamanan tambahan, jalur darurat, medis, pemeriksaan badan, bongkar muat, valet, parkir VIP, dan area parkir.'],
            ['E.7 Rundown', 'Unggah gambar rundown.'],
            ['E.8 Kontak', 'Kontak penting hari H.'],
            ['E.9 Gelang & Aturan Masuk', 'Unggah gambar gelang per kategori dan aturan masuk.'],
          ] },
        { t: 'langkah', judul: 'Menyimpan briefing', isi: [
          'Isi bagian-bagian yang perlu. Isian bersifat *draf* sampai kamu menekan *Simpan briefing*.',
          'Bila kamu pindah halaman padahal masih ada perubahan yang belum disimpan, muncul pop-up *Briefing belum disimpan* dengan pilihan *Simpan & lanjut*, *Buang perubahan*, atau *Tetap di sini*.',
          'Gambar (layout, poster menu, gelang, flow masuk, rundown) diunggah langsung, tanpa perlu mengetik ulang. Tiap gambar boleh diberi keterangan.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Overview siap cetak',
          isi: 'Tab *Overview* menyusun semua isian briefing seperti *Rangkuman Event* di Marketing, lengkap dengan gambar, dan bisa dicetak untuk dibagikan ke tim.' },
      ],
    },

    {
      id: 'mitra', judul: 'Database Mitra',
      isi: [
        { t: 'teks', isi: 'Menu *Database Mitra* menyimpan mitra kerjasama event: nama, PIC, WA, email, bidang, alamat, dan catatan.' },
        { t: 'langkah', isi: [
          'Buka *Database Mitra*, cari mitra lewat kotak pencarian, atau tekan tambah untuk mitra baru.',
          'Di E.2 detail acara, kolom nama mitra adalah dropdown yang juga bisa diketik. Memilih mitra yang sudah ada mengisi PIC dan WA yang masih kosong.',
          'Bila yang diketik belum ada, mitranya otomatis masuk Database Mitra saat briefing disimpan.',
        ] },
      ],
    },

    {
      id: 'desain', judul: 'Request Design dari E.4',
      isi: [
        { t: 'langkah', isi: [
          'Di E.1, nyalakan *Butuh design & marketing content*. Bagian *E.4* muncul.',
          'Pilih *Jenis*: *Desain* atau *Video / Editing*. Pilihan *Materi* di bawahnya mengikuti jenis (poster, TV slide, LED, menu, dan seterusnya untuk desain; teaser, aftermovie, reels, dan seterusnya untuk video). Minimal satu materi.',
          'Pilih *Prioritas*, isi *Judul request* (diisi sendiri), *Deadline*, dan *Brief*. Brief wajib: tulis nama resmi & tagline, konsep, ukuran, isi teks, izin posting & tag akun, hashtag, dan referensi.',
          'Tambahkan *Lampiran* (gambar atau PDF, maksimal 8 MB per file). Tiap file menampilkan persentase unggahnya; tombol kirim menunggu sampai selesai.',
          'Tekan *Kirim ke Konten*. Request masuk ke *Design Queue* atau *Editing Queue* modul Konten, berlabel *dari Event*. Setelah terkirim, formulirnya kosong lagi sehingga request berikutnya tidak membawa isian sebelumnya.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Terpisah dari Marketing',
          isi: 'Request dari Event hanya tampil di *Request Design & Content* modul Event, dan request dari Marketing hanya tampil di modul Marketing. Keduanya bertemu hanya di antrian modul Konten, dibedakan labelnya. Status pengerjaan (menunggu, selesai) ikut terlihat di daftar *Request event ini* di bawah formulir.' },
      ],
    },

    {
      id: 'status', judul: 'Arti Status Event',
      isi: [
        { t: 'tabel',
          kepala: ['Status', 'Artinya'],
          baris: [
            ['Planning', 'Masih disusun. Belum tentu berjalan.'],
            ['Upcoming', 'Sudah pasti dan akan berjalan.'],
            ['Event Done', 'Acaranya sudah selesai dijalankan.'],
            ['Cancelled', 'Dibatalkan. Bukan "selesai".'],
          ] },
        { t: 'catatan', nada: 'awas', judul: '"Event Done" bukan sekadar penanda rapi',
          isi: 'Halaman analisa Pengaruh Event di modul Analytics hanya menghitung acara berstatus '
            + '*Event Done*. Acara yang sudah benar-benar berjalan tapi lupa ditandai tidak akan '
            + 'ikut dihitung pengaruhnya terhadap omset, dan tidak ada satu pun layar yang '
            + 'memberitahu bahwa ia terlewat. Biasakan menutup acara begitu selesai.' },
        { t: 'catatan', nada: 'info', judul: 'Cancelled tidak dipetakan ke Event Done',
          isi: '"Selesai" berarti acaranya berjalan sampai habis. Acara yang batal tidak pernah '
            + 'berjalan, jadi ia tetap Cancelled.' },
      ],
    },

    {
      id: 'talent', judul: 'Talent & Jadwalnya',
      isi: [
        { t: 'langkah', judul: 'Mendaftarkan talent', isi: [
          'Buka *Talent Management*.',
          'Tambahkan talent baru: nama, kategori (Band, DJ, MC, dan seterusnya), dan kontaknya.',
          'Simpan. Talent itu kini bisa dipilih saat menyusun jadwal.',
        ] },
        { t: 'langkah', judul: 'Mengatur jam bawaan (sekali saja)', isi: [
          'Buka *Jam talent* di grup Pengaturan (Manajemen dan Tim Event).',
          'Untuk tiap kategori, isi slot jamnya: nama, jam mulai dan selesai, hari berlakunya, dan tandai satu sebagai *Bawaan*. Slot tanpa hari dipilih berlaku di semua hari.',
          'Talent tertentu boleh diberi *jam khusus* yang menimpa jam kategorinya.',
          'Selama belum ada yang tersimpan, layar menampilkan *usulan* (Band 19:45–22:30, DJ dan MC DJ 22:30–23:59). Usulan itu baru dipakai setelah Anda menekan *Simpan*.',
        ] },
        { t: 'langkah', judul: 'Menjadwalkan talent tampil', isi: [
          'Buka *Talent Schedule*. Pilih tampilan *Kalender* (satu bulan, kartu berwarna per kategori) atau *Tabel*.',
          'Di *Tabel › Minggu*, tiap baris adalah talent dan tiap kolom adalah hari Senin sampai Minggu. Klik sel kosong: sel langsung terisi jam bawaan talent itu. Klik sel yang sudah terisi untuk mengubah jam, fee, tipe, event terkait, status, atau catatannya, atau untuk menghapusnya. Tanda *+* menambah show kedua di hari yang sama.',
          'Di *Kalender*, klik tanggal untuk membuka *Jadwal hari itu*: tekan nama talent untuk menambahkannya, ubah jamnya per baris. Klik kartu untuk mengubah satu jadwal; geser kartu ke tanggal lain untuk memindahkannya (jadwal Done dan Cancelled terkunci).',
          '*Salin minggu lalu* dan *Isi otomatis* (talent, hari, dari dan sampai tanggal) membuat draf dari jam bawaan. Sel yang sudah punya jadwal dilewati dan jumlahnya disebutkan.',
          'Semua yang Anda kerjakan adalah *draf* (garis putus-putus) sampai Anda menekan *Simpan jadwal* di bar bawah. Draf tetap ada saat pindah minggu, bulan, atau tampilan; meninggalkan halaman dengan draf akan ditanya dulu. *Buang* membatalkan semua draf.',
          'Jadwal yang bentrok (talent sama, tanggal sama, jam bertumpuk) ditandai merah dan menahan penyimpanan. Titik kuning kecil berarti jamnya berbeda dari jam bawaan.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'Jam tampil menentukan angka analisa',
          isi: 'Halaman Performa Talent di modul Analytics menghitung omset yang masuk selama jam '
            + 'tampil tiap penampil. Jam yang kosong atau salah membuat penampil itu tidak bisa '
            + 'dinilai sama sekali, dan yang tercatat salah akan menagihkan omset malam itu ke '
            + 'penampil yang keliru.' },
        { t: 'daftar', isi: [
          'Jam selesai paling akhir 23:59 dan harus lebih besar dari jam mulai; jadwal tidak bisa melewati tengah malam.',
          'Simpan jadwal bersifat semua-atau-tidak-sama-sekali: bila satu baris ditolak (bentrok, atau sudah diubah orang lain), tidak ada yang tersimpan dan draf Anda tetap ada. Paling banyak 300 perubahan sekali simpan.',
          'Mengubah *Jam talent* tidak mengubah jadwal yang sudah tersimpan.',
          'Jadwal berstatus *Cancelled* tidak ikut dihitung. Status lain ikut, termasuk yang lupa ditandai selesai.',
          'Bayaran talent dicatat di *Fee & Pembayaran*, terpisah dari jadwalnya.',
        ] },
      ],
    },

    {
      id: 'tiket', judul: 'Ticketing & Check-In',
      isi: [
        { t: 'langkah', judul: 'Menyiapkan tiket', isi: [
          'Buka acaranya di *Event Management*, lalu pastikan acaranya bertanda *Berbayar* (pilihan Free/Berbayar saat membuat acara).',
          'Buka menu *Ticketing*, pilih acaranya.',
          'Di tab *Denah & Booking*, tekan *Pasang denah bawaan* kalau acaranya memakai tempat duduk (Lantai 1 VIP, Lantai 2 kursi satuan 1–83 Regular+, Regular tanpa nomor kursi: kursi abu-abu di denah hanya gambar). Supaya denahnya menampilkan meja Regular, tekan titik tiga lalu *Pasang meja Reguler*: 26 meja yang sama dengan Reservasi (51–55, 61–69, 71–75, 81–87) muncul di Lantai 2, dan *Kuota Regular* diisi di situ. Meja itu hanya gambar: tiket Regular dijual menurut kuotanya, tanpa nomor kursi. Event yang masih memakai denah lama diberi peringatan dengan tombol *Ganti denah*, selama belum ada kursi yang terpakai.',
          'Di tab *Kelas Tiket*, isi harga tiap kelas. Kursi dengan harga Rp0 tidak bisa dijual, kecuali sebagai Compliment.',
          'Kuota kelas berkursi mengikuti jumlah kursinya di denah, jadi diubah lewat denah. Hanya kelas tanpa kursi yang kuotanya diketik.',
          'Kalau di *Kelas Tiket* ada *Regular (meja)* selain *Regular*, satukan lewat titik tiga di atas denah, lalu *Gabungkan Regular*, dan isi kuotanya. Tombol ini hanya muncul selama kursi Regular bernomor belum ada yang dipesan atau dikunci.',
        ] },
        { t: 'langkah', judul: 'Menjual atau memesankan kursi', isi: [
          'Di tab *Denah & Booking* seluruh lantai langsung terlihat (di HP denahnya digeser; di laptop bisa diperbesar). Ketuk kursi kosong. Ketuk meja yang masih kosong untuk memilih semua kursinya. Ketuk meja yang sudah terisi untuk melihat siapa saja yang duduk di situ: tiap rombongan dalam kotak sendiri berisi nama, nomor kursi, status, sisa tagihan, dan tanda *Menu Paket*, *Ticket Only*, atau *Open Bill*; ketuk namanya untuk membuka pesanan, atau *Pilih kursi kosong*.',
          'Meja berwarna cokelat kayu dan kursi kosong putih. Warna kursi menunjukkan statusnya: *hijau* lunas, *biru* baru DP, *kuning* belum bayar, *merah* sudah datang (lengkapnya lihat keterangan di bawah denah); meja yang penuh ikut diberi warna tipis.',
          'Tekan *Booking*, lalu isi nama dan nomor HP.',
          'Harga kursi boleh diubah, dengan alasan. Di *Menu tamu* pilih *Menu Paket*, *Ticket Only* (tanpa makanan/minuman), atau *Open Bill* (pesan sendiri, dibayar di tempat).',
          'Promo event diisi lewat tombol *Promo* di atas denah: *Harga per jumlah* (mis. mulai 3 tiket Rp 210.000 per tiket) atau *Beli X gratis Y*, lalu pilih kategori yang dapat promo. Saat memesan, pilih promonya di kolom *Promo*; harganya terisi sendiri tanpa perlu alasan. Untuk beli 10 gratis 1, pilih 11 kursi. Promo hanya berlaku untuk pesanan baru; pesanan lama diubah lewat *Ubah harga*.',
          'Kalau tamu bayar penuh sekarang, biarkan *Booking, belum bayar* tidak dicentang (tercatat *On The Spot*). Centang kalau bayarnya nanti atau baru DP (tercatat *Pesan dulu*, ada batas bayar).',
          'Ketuk metodenya, lalu tombol *Terima* di bawah. Sesudah itu muncul tombol *Kirim WhatsApp* ke tamu. *Compliment* wajib mencantumkan pemberi izin dan alasan.',
          '*Bukti bayar* (foto atau PDF transfer/QRIS) bisa dilampirkan saat menerima uang, atau belakangan lewat *Upload bukti bayar* di rincian pesanan. Ketuk gambarnya untuk memperbesar. Menghapus bukti yang salah hanya oleh Manajemen atau Finance.',
          'Untuk tiket Regular, tekan tombol *Jual tiket Regular* di atas denah atau salah satu meja 51–87 di denah (tombolnya bernama *Jual tiket tanpa kursi* kalau kelas tanpa kursi lebih dari satu). Email opsional: kalau diisi, pembeli bisa membuka tiketnya di situs tiket.',
        ] },
        { t: 'langkah', judul: 'Tampilan denah', isi: [
          'Satu lantai langsung terlihat utuh. Kursi yang dipilih berwarna *magenta* (biru berarti baru DP). Tombol *Layar penuh* membuka denah memenuhi layar; tekan lagi atau Esc untuk keluar.',
          'Bar status di atas denah menjelaskan arti tiap warna beserta jumlahnya. Tekan satu status untuk menyorot kursinya, tekan lagi untuk kembali.',
          '*Butuh … kursi*: isi jumlah orangnya. Meja yang masih muat menyala, dan empat yang terdekat ke stage disebut namanya. Tekan salah satu, atau mejanya di denah, untuk memilih kursinya sekaligus. Isi 0 untuk mematikannya.',
          '*Kursi ekstra*, *Promo*, *Ubah denah*, dan *Template* ada di tombol titik tiga di atas denah.',
        ] },
        { t: 'langkah', judul: 'Memakai denah 3D', isi: [
          'Tekan *3D* di samping pilihan lantai. Kursi, status, dan cara memesannya sama dengan *2D*, hanya digambar seperti ruangan aslinya. Pilihan terakhir diingat di perangkat itu. Tombolnya hanya ada kalau acaranya memakai denah bawaan. Kalau tombol *3D* tidak muncul di acara yang dibuat sebelum aula diukur ulang (31 Desember 2026), buka *Template* lalu *Perbarui dari denah bawaan*.',
          'Klik kursi kosong untuk memilihnya (jadi magenta), klik lagi untuk melepas. Kamera tetap diam, jadi banyak kursi bisa dipilih berurutan, lalu tekan *Booking*.',
          '*View* juga ada di denah *2D*: pilih kursinya, tekan *View*, dan pandangan ke stage terbuka memenuhi layar. *Kembali* menutupnya, denah dan pilihannya tetap seperti tadi. Tidak perlu pindah ke *3D*.',
          '*View* memperlihatkan stage dari kursi yang terakhir dipilih, lengkap dengan harga dan jaraknya. Kalau kursinya lebih dari satu, tombol panah pindah ke kursi pilihan lain. *Lepas kursi* membatalkan satu kursi itu, *Kembali* membuka denahnya lagi tanpa menghapus pilihan. *Batal* di bawah menghapus semua pilihan dan langsung kembali ke denah.',
          'Kursi yang sudah terisi juga bisa dilihat, misalnya untuk tamu yang sudah bayar dan ingin melihat lagi pandangan dari kursinya: buka pesanannya lalu tekan *View dari kursi*. *View* juga ada di keterangan kursi yang dikunci dan di lembar meja. Tombol panah pindah ke kursi lain di pesanan atau meja itu. Di sini tidak ada tombol booking, jadi pesanannya tidak berubah.',
          'Dari kursi satuan *Regular+* di Lantai 2, *View* setinggi mata orang berdiri, jadi stage terlihat dari atas pagar. Dari kursi bar belakang (yang menghadap stage) kameranya lebih tinggi lagi supaya meja bar dan pagarnya tidak menghalangi. Begitu juga kursi bernomor di meja Regular 51–87 pada acara lama yang belum digabungkan.',
          'Klik dua kali di meja untuk memilih semua kursi kosongnya, klik dua kali di kursi untuk mendekatkan kamera. Kursi yang sudah terisi: klik sekali untuk membuka pesanannya.',
          'Menggerakkan kamera: 1 jari atau klik kiri memutar; 2 jari, klik kanan, atau tombol W A S D menggeser; cubit atau scroll untuk mendekat dan menjauh.',
          'Bar status di atas denah menjelaskan arti tiap warna beserta jumlah kursinya di lantai itu: kosong (putih), penuh, belum bayar, DP, lunas, sudah datang, dikunci panitia, dan dipesan online. Tekan salah satu untuk menyorot kursinya, sisanya jadi abu-abu. Tekan lagi untuk mematikannya.',
          '*Cari kursi kosong* membawa kamera langsung ke kursi yang masih kosong, mulai dari yang terdekat ke stage, juga kalau tinggal satu di lantai lain. *Kursi kosong berikutnya* pindah ke kursi berikutnya. Kalau area di atas denah dipilih, yang dicari hanya kursi di area itu. Kalau habis, muncul tulisan bahwa semua kursi sudah terisi penuh.',
          'Tombol di kanan: layar penuh, *Atur kamera* (kecepatan putar, geser, serta dekat dan jauh), dan melihat seluruh lantai.',
        ] },
        { t: 'langkah', judul: 'Menerima pembayaran atau membatalkan', isi: [
          'Ketuk kursi bertanda *!* (belum bayar) atau *½* (DP). Pesanan tanpa kursi (standing) dibuka dari tab *Pesanan*.',
          'Lembar pesanan menampilkan total, sudah dibayar, sisa, kursi per meja, dan riwayat pembayaran. Tekan *Terima bayar*; nominal sudah terisi sisa tagihan (atau *DP 50%*). Pilih metode lalu *Terima lunas* atau *Terima DP*. E-ticket dan QR terbit setelah lunas.',
          'Untuk membatalkan, tekan *Batalkan*, isi alasannya, lalu *Batalkan pesanan*. Kursinya kosong lagi. Kursi yang lewat batas bayar tidak lepas sendiri.',
          'Pesanan yang sudah DP: Manajemen mencentang *DP hangus* sebelum membatalkan. Kalau DP dikembalikan ke tamu, pakai *Refund*.',
        ] },
        { t: 'langkah', judul: 'Daftar pesanan dan rekap uang', isi: [
          'Tab *Pesanan*: cari menurut meja, kursi, nama, atau HP, dan saring status, kategori tiket (VIP, Regular+, Regular), atau metode. Daftar menampilkan pesanan aktif saja; yang batal atau direfund dilihat lewat saringan status *Dibatalkan* atau *Direfund*. Di atas daftar ada jumlah tiket per kategori dan berapa yang sudah masuk; tiap pesanan menampilkan nomor kursi (atau jumlah orang tanpa kursi), jumlah tiket, total, yang dibayar, dan sisanya, serta tanda *Menu Paket*, *Ticket Only*, atau *Open Bill* (juga ada di rincian pesanan). Tamu yang datang dicatat dengan tombol *Tandai masuk*, ada di daftar ini, di rincian pesanan, dan di daftar tamu saat meja di denah diklik (isi berapa orang kalau rombongannya belum lengkap), atau scan QR lewat *Check-in tamu*. Sesudah ditandai, lembarnya tertutup dan kembali ke denah. Salah tandai dibatalkan di halaman Check-In. Tekan baris pesanan untuk rinciannya. Salah catat: tim Reservasi, Manajemen, dan Finance bisa *ubah* (ikon pensil) atau *hapus* (ikon tempat sampah) satu pembayaran, *Ubah harga*, atau *Hapus pesanan* di rincian; alasannya tercatat. Nama, nomor HP, atau menu tamu yang salah diperbaiki lewat *Ubah data pesanan*. Siapa melakukan apa dan kapan terlihat di *Riwayat aktivitas* di bagian bawah rincian. Yang sudah ada tamunya masuk tidak bisa dibuat kurang bayar atau dihapus sebelum check-in-nya dibatalkan. Hanya pesanan yang sudah lunas bisa ditandai masuk. Yang lewat batas bayar ditandai merah.',
          'Ketuk baris pesanan untuk membuka rinciannya. Kursi diringkas per meja, misalnya *Lt.1 · Meja 32 (6)*. Tombol *Terima bayar* langsung membuka pembayaran; *Rincian* untuk melihat kursi, *E-ticket* (QR, unduh, kirim WhatsApp), pindah kursi, refund, atau membatalkan.',
          'Tab *Rekap Uang*: uang masuk, refund, dan bersih; rincian per metode, kelas, dan sumber menurut tanggal uang diterima atau dikembalikan, bisa diunduh CSV. Ini pencatatan khusus event: uang tiket tidak digabung dengan omset kasir harian.',
          'Masih di *Rekap Uang*: *Voucher snack dibagikan* menghitung nomor voucher yang diisi di pesanan aktif (001, 002 = 2; 001-010 = 10), dengan daftar nama dan nomornya. *Voucher Makan* menghitung tiket dengan menu tamu itu. Nomor yang lupa diisi menyusul lewat *Ubah data pesanan*.',
          'Pembayaran yang salah dicatat bisa *Batalkan* per baris oleh Manajemen atau Finance. DP dan pelunasan tercatat sendiri-sendiri pada tanggal uangnya diterima.',
        ] },
        { t: 'langkah', judul: 'Refund', isi: [
          'Buka pesanannya lalu *Refund*: isi nominal (boleh dikurangi, tetapi untuk seluruh pesanan), lewat apa dikembalikan, dan alasannya. Bisa untuk pesanan lunas atau yang baru DP.',
          'Manajemen memutuskan di *Event* › *Approval*. Selama menunggu, pesanan tidak bisa dibayar atau dibatalkan.',
          'Sesudah disetujui semuanya langsung berubah: pesanan *Direfund*, tiket tidak berlaku, kursi kosong lagi. Tidak bisa dibatalkan. Tiket yang sudah dipakai masuk tidak bisa direfund.',
          'DP tamu yang batal: ajukan *Refund* kalau dikembalikan, atau *Batalkan* dengan *DP hangus* kalau tidak.',
        ] },
        { t: 'langkah', judul: 'Mengubah denah dan menambah kursi', isi: [
          'Di tab *Denah & Booking* tekan *Ubah denah*. Perubahan hanya berlaku untuk event itu, setelah *Simpan denah*.',
          'Pilih sebuah meja untuk *Tambah kursi* (nomornya lanjut dari nomor terakhir dan kursinya diatur ulang), mengurangi kursi, mengganti nama, area, atau kelas tiketnya. *Tambah meja* menaruh meja baru berisi 4 kursi.',
          'Geser dengan menyeret di laptop, atau dengan tombol panah di HP. Garis merah berarti ada yang bertumpuk. *Urungkan* membatalkan langkah terakhir.',
          'Beberapa meja sekaligus: klik meja pertama, lalu tahan *Shift* (atau Ctrl/⌘) sambil klik meja berikutnya. Seret salah satunya atau pakai tombol panah, semuanya ikut pindah bersama kursinya. *Shift* + klik sekali lagi melepas satu meja, *Pilih satu saja* melepas semuanya.',
          'Kursi yang sudah dipesan, terjual, atau dikunci boleh digeser, tetapi nomor dan kelasnya tetap dan tidak bisa dihapus.',
          'Meja yang tidak dijual untuk sementara: klik mejanya di *Ubah denah*, nyalakan *Nonaktifkan meja*, lalu *Simpan denah*. Kursinya tidak tampil dan tidak dijual, nomornya tetap. Meja yang masih ada pesanannya tidak bisa dinonaktifkan.',
          '*VIP 1–3* di ruang kaca nonaktif sejak denah bawaan dipasang. Kalau mau dijual, klik mejanya satu per satu di *Ubah denah*, matikan *Nonaktifkan meja*, lalu *Simpan denah*.',
          'Meja yang tidak dipakai di event ini: klik mejanya di *Ubah denah*, lalu *Hapus meja & kursinya*, lalu *Simpan denah*. Event lain dan denah bawaan tidak berubah. Meja yang masih punya kursi ekstra: ganti dulu mejanya di pesanan itu.',
          'Tampilan meja di 3D: klik mejanya di *Ubah denah*, pilih *Jenis meja (3D)* dan *Jenis kursi (3D)*, lalu *Simpan denah*. Nama meja tidak berubah. Pilihan itu selalu menunjukkan jenis yang dipakai meja sekarang. Jenis yang berasal dari nama meja ditandai *(bawaan)*. Supaya satu meja sama dengan meja sebelahnya, klik meja sebelah, lihat jenisnya, lalu pilih jenis yang sama. Salah pilih: klik mejanya lalu *Kembalikan ke default*, kemudian *Simpan denah*.',
          'Lewat *Template*, denah event ini bisa disimpan untuk dipakai event lain. Mengganti denah dengan template hanya bisa selama belum ada kursi yang dipesan atau dikunci. Harga tidak ikut: isi di tab *Kelas Tiket*.',
          'Kalau denah bawaan berubah, buka *Template* lalu *Perbarui dari denah bawaan*: tampil dulu apa yang digeser, ditambah, dan dihapus. Nomor kursi dan pesanan tidak berubah, dan kursi yang ditambah sendiri ikut mejanya. Di event lama, kursi 209, 210 (*KC 1*) dan 257, 258 (*KC 2*) dihapus kalau masih kosong, karena meja itu sekarang berisi 2 kursi.',
        ] },
        { t: 'langkah', judul: 'Hari acara: scan, pindah kursi, dan Reservasi', isi: [
          'Tiket yang di-scan di *Check-In* membuat kursinya merah di denah. Denah membaca ulang sendiri tiap 20 detik.',
          'Tamu minta pindah: buka pesanannya lalu *Pindah kursi*. Di denah, ketuk kursi tamu lalu kursi kosong tujuannya; mengetuk meja kosong memindahkan sebanyak kursinya. Tekan *Simpan*.',
          'Rombongan bertambah: buka pesanannya lalu *Tambah meja* (ada juga di *Ubah data pesanan*). Ketuk meja atau kursi kosong, atau isi jumlah tiket tanpa kursi, cek harga per tiket, lalu simpan. Pesanan yang sudah lunas: tambahannya dibayar saat itu juga, dan QR tiket yang lama tetap berlaku.',
          'Meja penuh tapi masih ditambah orang: isi *Kursi ekstra* di form saat membuat pesanan, atau di *Tambah meja* untuk pesanan yang sudah ada. Pesanan yang isinya kursi ekstra saja dibuat lewat tombol *Kursi ekstra* di atas denah. Dari denah lebih cepat: tekan mejanya, lalu *Kursi ekstra* di nama grupnya, atau *Ekstra tamu baru* untuk tamu lain. Isiannya: jumlah, meja, catatan (misalnya nomor 88A), kelas, dan harga per tiket (0 = free). Kursinya tidak digambar satu per satu: mejanya diberi tanda *+2* dan tamunya tampil saat meja ditekan. Meja yang salah diganti lewat *Ganti meja* di rincian pesanan.',
          'Jual dengan harga spesial: pilih menu tamu *Voucher Makan*, lalu isi *Harga spesial per tiket* (bebas). Dibayar seperti biasa dan masuk Rekap Uang.',
          'Tamu mau naik atau turun kategori: buka pesanannya lalu *Upgrade / downgrade*. Tandai tiket lama, pilih penggantinya (jumlahnya harus sama), lalu tentukan harganya. Upgrade: tamu membayar selisih (nominalnya boleh diubah, atau *Harga tetap*). Downgrade: bawaannya *Harga tetap*; *Refund selisih* mengembalikan uang dan hanya bisa oleh Manajemen. Tiket lama yang ditukar tidak berlaku lagi, tiket baru terbit. Yang tamunya sudah masuk tidak bisa ditukar.',
          '*Nomor voucher snack* (boleh dikosongkan) diisi sebagai teks saat memesan atau lewat *Ubah data pesanan*, misalnya 001, 002. Ini bonus yang hanya dicatat, tidak menambah tagihan; tampil di daftar, rincian, dan daftar tamu meja.',
          'Pesanan *Compliment* menampilkan harga normalnya dengan tanda Compliment; uang yang diterima tetap Rp 0. Di *Rekap Uang*, baris Compliment menampilkan nilai tiketnya (bukan uang masuk, tidak ikut total).',
          'Tujuan harus kelas yang sama. Beberapa kursi pindah sekaligus: semua berhasil atau tidak sama sekali. Uang dan QR tiket tidak berubah.',
          'Selama event bertiket punya denah, Reservasi menolak booking meja di lantai yang dipakai pada tanggal itu, mulai 3 jam sebelum acara.',
          'Reservasi yang dibuat sebelum denah dipasang tidak dibatalkan otomatis: daftarnya muncul di atas denah supaya dipindahkan.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Mencari dan mengunci',
          isi: 'Cari menurut meja, nomor kursi, nama, atau nomor HP, dan saring menurut area atau status (*Kursi penuh* = semua yang tidak kosong). '
            + 'Kursi yang tidak dijual (sponsor, undangan) bisa *dikunci* dari form booking. Untuk menjualnya lagi, tekan mejanya di denah lalu *Buka kunci*, atau tekan satu nomor kursinya kalau hanya kursi itu yang dibuka. Tim Reservasi bisa melakukannya dari *Tiket event* tanpa akses modul Event; peran Kasir tidak bisa.' },
        { t: 'langkah', judul: 'Tamu pulang, kursinya dibuka lagi', isi: [
          'Tekan mejanya di denah atau buka pesanannya, lalu *Tamu pulang*. Hanya untuk tamu yang sudah ditandai masuk.',
          'Semua kursinya sudah terpilih. Kalau yang pulang sebagian, matikan nomor kursi yang masih dipakai. Untuk tiket tanpa kursi, isi jumlah orangnya.',
          'Kursinya kosong lagi dan bisa dijual ke tamu berikutnya, di loket maupun online. Tiket, uang, dan catatan masuk tamu lama tidak berubah; di tab *Pesanan* ada tanda *Pulang*.',
          'Tamu yang sama balik: buka pesanannya di tab *Pesanan*, lalu *Masuk lagi*. Bisa selama kursinya belum diambil tamu lain.',
          'Selama tamunya tercatat pulang, pesanan itu tidak bisa direfund dan kursinya tidak bisa dipindah atau ditukar.',
        ] },
        { t: 'langkah', judul: 'Salah tekan? Bisa dibatalkan', isi: [
          'Salah tandai masuk: tekan mejanya atau buka pesanannya, lalu *Batalkan masuk*. Untuk rombongan, isi berapa orang yang dibatalkan.',
          'Pesanan terlanjur dibatalkan atau dihapus: di tab *Pesanan* saring status *Dibatalkan*, buka pesanannya, lalu *Pulihkan pesanan*. Bisa selama kursinya belum diambil orang lain. Yang sudah lunas mendapat e-ticket baru.',
          'Salah tambah kursi: buka pesanannya, di bagian *Tambahan* tekan *Batalkan*. Kursinya kosong lagi dan pembayaran tambahannya dicoret.',
          'Salah input kursi atau meja: buka pesanannya lalu *Hapus kursi*. Ketuk nomor kursinya, *Pilih semua* untuk satu meja, atau isi berapa kursi ekstra yang dihapus. Pesanannya tetap ada dan kursinya kosong lagi. Kalau sudah dibayar: *Salah catat* mengurangi pembayaran yang tercatat, *Dikembalikan* mencatat uang kembali ke tamu (hanya Manajemen). Tamu yang sudah masuk: *Batalkan masuk* dulu.',
          'Salah catat uang: *Hapus pembayaran* lalu catat lagi. Kursi terkunci: *Buka kunci*. Pindah atau tukar tiket: ulangi ke kursi semula.',
          'Refund yang sudah disetujui Manajemen tidak bisa dibatalkan, karena uangnya sudah dikembalikan.',
        ] },
        { t: 'langkah', judul: 'Check-in di hari H', isi: [
          'Buka menu *Check-In*.',
          'Pilih acaranya.',
          'Pindai QR di tiket tamu, atau cari namanya kalau QR-nya tidak bisa dipindai.',
          'Tandai masuk. Tiket yang sudah dipakai akan ditolak kalau dipindai lagi.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Kalau QR tidak mau terbaca',
          isi: 'Cari tamunya berdasarkan nama atau nomor pesanan, lalu tandai masuk secara manual. '
            + 'Jangan menerbitkan tiket pengganti, karena tiket yang sama jadi terhitung dua kali.' },
        { t: 'tabel',
          kepala: ['Status tiket', 'Artinya'],
          baris: [
            ['Valid', 'Tiket sah dan belum dipakai masuk.'],
            ['Checked-In', 'Sudah dipakai masuk malam itu.'],
            ['Expired', 'Sudah lewat masa berlakunya.'],
            ['Refunded', 'Sudah dikembalikan uangnya.'],
          ] },
      ],
    },

    {
      id: 'masalah', judul: 'Masalah Umum',
      isi: [
        { t: 'tabel',
          kepala: ['Gejala', 'Kemungkinan sebabnya', 'Yang perlu dilakukan'],
          baris: [
            ['Menu tertentu tidak ada di sidebar',
              'Peran akunmu tidak diberi hak melihat halaman itu.',
              'Minta admin modul Event membukanya lewat menu Kelola Akses.'],
            ['Acara tidak muncul di analisa Analytics',
              'Statusnya belum *Event Done*.',
              'Tutup acaranya di Event Management.'],
            ['Omset acara tidak muncul di Performa Omset & Bonus',
              'Barisnya belum diisi finance di Breakdown Sumber, atau PIC-nya belum cocok.',
              'Periksa kolom PIC acaranya, lalu koordinasi dengan finance.'],
            ['Penampil terlihat tidak menyumbang omset apa pun',
              'Jam tampilnya kosong atau tidak terbaca.',
              'Lengkapi jam mulai dan durasinya di Talent Schedule.'],
            ['Kursi tidak bisa dipilih di denah',
              'Kursinya sudah dipesan, sedang dibeli online, atau dikunci panitia.',
              'Ketuk kursinya untuk melihat siapa pemesannya.'],
            ['Tamu sudah bayar tapi tiketnya ditolak saat check-in',
              'Tiketnya sudah pernah dipakai masuk.',
              'Cek riwayat check-in tiket itu sebelum menerbitkan yang baru.'],
          ] },
        { t: 'tanya', isi: [
          { t: 'Acara klien yang memesan tempat dicatat di mana?',
            j: 'Di modul Marketing, bukan di sini. Modul Event untuk acara yang diselenggarakan sendiri.' },
          { t: 'Saya salah menandai acara sebagai Event Done. Bisa dibalik?',
            j: 'Bisa, ubah lagi statusnya. Tapi perlu diingat angka analisa ikut berubah, jadi '
              + 'beritahukan ke yang memakai laporannya.' },
          { t: 'Kenapa PIC event tidak bisa saya ketik?',
            j: 'Untuk event baru, PIC dikunci ke akun pembuatnya karena kolom itu menentukan '
              + 'pengakuan omset. Yang masih bisa diketik hanya event lama yang belum punya jejak pembuat.' },
        ] },
      ],
    },

  ],
} satisfies Panduan
