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
            ['Ruang Komando', 'Dashboard, Antrian Follow Up, Broadcast WhatsApp, Ulang tahun klien (tab Ulang tahun klien dan Lengkapi tanggal lahir), Kalender', 'Apa yang sedang berjalan, siapa yang harus dihubungi, promo dan ucapan ulang tahun ke klien, dan kapan.'],
            ['Event', 'Sales Pipeline & Event, Reservasi VIP, Request Design & Video', 'Dari peluang sampai acaranya siap jalan. Event Brief & Quotation dibuka dari detail sebuah event.'],
            ['Finance & Kontrol', 'Menu Kalkulator, Invoice & Payment, Approval Flow, Purchase Order', 'Uangnya. Purchase Order mengirim kebutuhan pembelian ke papan Purchasing BD OS.'],
            ['Analitik', 'Performa Omset & Bonus, Reporting', 'Hasilnya.'],
            ['Sistem', 'Katalog, Notification Center, Kelola Akses, Pengaturan, Log Activity', 'Materi presentasi, pengingat penting, hak akses, aturan, dan jejak perubahan.'],
          ] },
        { t: 'catatan', nada: 'info', judul: 'Log Activity: siapa mengubah apa',
          isi: 'Satu aksi tercatat satu baris: waktu, *Oleh* (akun yang mengubah), aksinya, dan isi yang berubah, misalnya *Kerja sama: — → Sponsor* (tanda — berarti kosong). Isian yang panjang seperti pembayaran atau penawaran hanya disebut *diubah*. Catatan lama, dari sebelum ini, tidak punya rincian.' },
        { t: 'catatan', nada: 'info', judul: 'Data klien ada di kartu Database Klien',
          isi: 'Sejak 23 Desember 2026 menu *Database Client* tidak ada lagi di Marketing. Daftar semua klien pindah ke kartu *Database Klien* '
            + '(Beranda, kelompok Marketing & Event), lengkap dengan saringan *Perorangan* dan *Perusahaan*. Modul ini tinggal berisi fiturnya: '
            + 'Antrian Follow Up, Broadcast WhatsApp, Ulang tahun klien, serta Sales Pipeline & Event, dan semuanya memakai klien dari kartu itu. '
            + 'Hak *Database Klien* tetap diatur di *Kelola Akses* modul ini.' },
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
          'Isi *Nama Event* dan pilih *client*-nya. Client baru bisa dibuat dari sini juga; kalau nomornya sudah tercatat, tekan *Pakai data ini* supaya klien yang sudah ada yang dipilih.',
          'Pilih *Jenis Event*. Wajib dipilih, awalnya kosong. *+ Tambah jenis baru* hanya kalau tidak ada yang cocok di daftar (misalnya akikah atau arisan), lalu tulis namanya; jenis itu masuk ke daftar. Akun yang tidak boleh membuka Pengaturan melihatnya sebagai *Lainnya*, dan namanya hanya tersimpan di event itu.',
          'Isi *Tanggal acara* kalau klien sudah menentukan. Kalau belum, kosongkan saja dan isi nanti di detail event; jangan diisi tanggal hari ini sebagai pengganti.',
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
      id: 'antrian-fu', judul: 'Antrian Follow Up',
      isi: [
        { t: 'teks', isi: 'Di atas Antrian Follow Up dan Ulang tahun klien ada saringan *Semua*, *Perusahaan*, atau *Perorangan*. Angka dan daftarnya ikut tersaring. Klien perusahaan termasuk ulang tahun PIC-nya.' },
        { t: 'catatan', nada: 'info', judul: 'Tampilan Kanban', isi: 'Di Antrian Follow Up, Ulang tahun klien, dan Broadcast WhatsApp ada pilihan *Daftar* atau *Kanban*. Kanban menyusun isinya per kolom: jarak waktunya (hari ini, 7 dan 30 hari; Acara tahunan juga 60 dan 90) atau status kirimnya. Tombol di kartunya sama dengan di daftar, dan pilihanmu diingat di perangkat itu.' },
        { t: 'teks', isi: 'Menu *Antrian Follow Up* di Ruang Komando mengumpulkan semua klien yang perlu dihubungi dalam satu daftar. '
          + 'Marketing langsung melihat antreannya sendiri (tombol *Marketing PIC* di samping kotak cari berwarna emas dengan namamu); tekan tombol itu lalu pilih *Semua marketing* untuk melihat milik seluruh tim. '
          + 'Yang boleh membuka *Database Klien* bisa membuka menu ini.' },
        { t: 'tabel',
          kepala: ['Tab', 'Isinya'],
          baris: [
            ['Jadwal follow up', 'Jadwal follow up yang terlambat, yang jatuh hari ini, lalu 7 dan 30 hari ke depan. Yang terlambat tetap ada sampai hasilnya dicatat; jadwal yang lebih jauh dari 30 hari muncul begitu waktunya mendekat. Untuk klien tanpa peluang terbuka, judulnya dari event terakhirnya: *Persiapan* kalau sudah deal dan belum lewat, *Sapa lagi* kalau sudah selesai.'],
            ['Lead belum di-follow up', 'Peluang terbuka (Lead sampai Quotation Terkirim) yang belum punya jadwal follow up, biasanya lead baru yang belum pernah dihubungi. Acara terdekat ada di atas.'],
            ['Acara tahunan', 'Klien yang tahun lalu mengadakan acara (Confirmed, Deal, atau Event Done) di sekitar tanggal ini, ditambah HUT perusahaan dan acara rutin yang pengingatnya menyala di profil klien. Muncul 90 hari sebelumnya. Dikelompokkan seperti Jadwal follow up: *Terlambat*, *7 hari ke depan* (mulai hari ini), *30*, *60*, dan *90 hari ke depan*.'],
          ] },
        { t: 'langkah', judul: 'Mengerjakan antrean', isi: [
          'Ketiga tab ada dalam satu daftar. Biarkan tombol kelompok di *Semua*: yang terlambat ada paling atas, lalu *Hari ini*, dan seterusnya, dengan baris kecil seperti *Terlambat · 3* di awal tiap kelompok. Tekan satu kelompok untuk melihat isinya saja; kelompok yang kosong tidak ditampilkan.',
          'Tanda di bawah nama klien (misalnya *Loyal*, *VIP*, *Aktif*, *Klien tidur*) sama seperti di Database Klien; arahkan kursor ke tandanya untuk melihat alasannya.',
          'Tekan tombol hijau *WA* di sebelah *Catat hasil*. Pesan pembukanya sudah terisi dan masih bisa diubah sebelum dikirim.',
          'Setelah menghubungi, tekan *Catat hasil*, pilih hasilnya, lalu isi tanggal follow up berikutnya.',
          'Simpan. Halaman tetap di antrean, dan barisnya pindah ke tanggal barunya. Daftar tampil 10 baris per halaman; nomor halamannya ada di bawah.',
        ] },
        { t: 'teks', isi: 'Yang terjadi setelah *Catat hasil* bergantung pada pilihan *Follow up ini untuk*:' },
        { t: 'tabel',
          kepala: ['Dicatat untuk', 'Hasilnya', 'Jadwal berikutnya'],
          baris: [
            ['Event yang sedang dikejar', 'Tahap event ikut bergerak: Tertarik ke Prospect, Nego harga dan Quotation dikirim ke Quotation Terkirim, Deal ke Deal, Lost ke Lost.', 'Otomatis +3 hari (atur di Pengaturan). Deal dan Lost menutup peluang, jadi tidak ada jadwal lagi.'],
            ['+ Peluang baru', 'Event baru dibuat sebagai Lead, lalu bergerak sesuai hasilnya. Isi *Tanggal acara (perkiraan)* dengan hari acaranya, bukan tanggal follow up.', 'Sama seperti event yang sedang dikejar.'],
            ['Umum / after-sales', 'Hanya masuk riwayat klien. Tidak ada event yang dibuat atau berubah.', 'Kosong. Isi hanya kalau klien memang perlu dihubungi lagi.'],
          ] },
        { t: 'catatan', nada: 'awas', judul: 'Deal dan Lost harus dicatat pada event',
          isi: 'Hasil *Deal* yang dicatat sebagai *Umum / after-sales* tidak membuat event di kolom Deal, omsetnya tidak terhitung, dan invoice tidak bisa terbit. '
            + 'Form memperingatkan hal ini sebelum disimpan. Kalau klien setuju mengadakan acara, tekan *Jadikan peluang baru*, atau pilih event yang sedang dikejar.' },
        { t: 'catatan', nada: 'info', judul: 'Quotation Terkirim tetap butuh penawaran yang disetujui',
          isi: 'Hasil *Nego harga* atau *Quotation dikirim* hanya memindahkan event ke Quotation Terkirim kalau Surat Penawaran-nya sudah *Disetujui* di Approval Flow, sama seperti menggeser kartu di Pipeline. '
            + 'Kalau belum, follow up-nya tetap tercatat dan form menyebut kenapa tahapnya tidak berubah.' },
        { t: 'daftar', isi: [
          'Tekan nama klien untuk membuka event-nya, atau kartu kliennya kalau follow up itu bukan untuk event tertentu.',
          'Kartu *Hari ini* menunjukkan berapa follow up yang sudah dicatat hari ini. Saat satu orang dipilih, angkanya dibandingkan dengan target harian di Pengaturan.',
          'Di *Acara tahunan*, *Catat hasil* langsung menyiapkan peluang baru dengan nama, jenis, dan perkiraan tanggal dari acara tahun lalu, atau dari profil klien (misalnya *HUT PT Maju 2027*). Begitu peluangnya disimpan, klien itu pindah ke Jadwal follow up.',
          'Baris dari profil klien bertuliskan *dari profil klien*. Tanggal Natal dihitung 20 Desember dan gathering akhir tahun 15 Desember; acara tanpa musim (rapat, seminar) dihitung dari tanggal yang dipilih, atau dari tanggal 1 kalau hanya bulannya yang dipilih; barisnya bertuliskan nama bulan dan tetap ada sampai seminggu setelah bulan itu habis. Mana yang diingatkan diatur di form klien, bagian *Pengingat acara tahunan* (lihat Profil Klien & Izin WhatsApp).',
          'Di *Acara tahunan*, kelompok *Terlambat* berisi acara yang tanggalnya sudah lewat, paling lama 7 hari; acara yang hanya diketahui bulannya baru terlambat setelah bulan itu habis. Yang sudah dihubungi tetap di sana dengan tanda *Dihubungi*.',
          'Klien yang sudah punya event lain di sekitar tanggal itu, termasuk yang Lost, tidak ditawarkan lagi. Wedding tidak dihitung sebagai acara tahunan.',
          '*Notification Center* sekarang juga menunjukkan jumlah follow up yang terlambat, bukan hanya yang jatuh hari ini.',
          'Mencatat hasil butuh hak ubah *Database Klien*. Tanpa hak itu, antreannya hanya bisa dilihat.',
          'Begitu event menjadi Deal atau Lost (dari Catat hasil, geser kartu di Pipeline, detail event, atau negosiasi yang ditolak di Approval Flow), tanggal follow up di kartu kliennya yang sudah lewat ikut dikosongkan. Tanggal yang masih di depan dibiarkan, karena itu jadwal menyapa yang sengaja dibuat.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Tanggal bukber adalah perkiraan',
          isi: 'Bukber dan acara Ramadan lain mengikuti kalender Hijriah, jadi tanggalnya maju sekitar 11 hari setiap tahun. '
            + 'Office menghitungnya dari kalender Umm al-Qura; awal Ramadan versi pemerintah bisa berbeda satu hari. Pastikan tanggalnya dengan klien.' },
        { t: 'catatan', nada: 'awas', judul: 'Mengirim WhatsApp saja tidak tercatat',
          isi: 'Office tidak tahu isi percakapan WhatsApp. Selama hasilnya belum dicatat lewat *Catat hasil*, baris itu tetap di antrean dan tetap dihitung terlambat.' },
      ],
    },

    {
      id: 'profil-klien', judul: 'Profil Klien & Izin WhatsApp',
      isi: [
        { t: 'teks', isi: 'Selain nama dan nomor, data klien punya bagian *Profil & izin*: hal-hal yang ditanyakan marketing ke klien. '
          + 'Semuanya boleh kosong. Isi yang sudah ditanyakan saja; yang belum ditanyakan biarkan kosong.' },
        { t: 'tabel',
          kepala: ['Kolom', 'Isinya', 'Dipakai untuk'],
          baris: [
            ['Jabatan', 'Jabatan PIC di sisi klien, misalnya HRD atau Sekretaris. Letaknya di sebelah PIC (sisi client).', 'Tahu siapa yang memutuskan.'],
            ['Izin WhatsApp', '*Boleh dikirimi promo*, *Tidak mau*, atau kosong (belum ditanya). Tekan pilihannya lagi untuk mengosongkan.', 'Broadcast WhatsApp hanya ke yang *Boleh*.'],
            ['Industri', 'Pilih dari daftar, atau *Lainnya* lalu ketik sendiri.', 'Saringan di Database Klien dan pilihan penerima broadcast.'],
            ['HUT perusahaan', 'Tanggal dan bulan berdirinya perusahaan, tanpa tahun.', 'Ucapan di Marketing › Ulang tahun klien pada harinya, dan tawaran acara HUT di Antrian Follow Up 90 hari sebelumnya (kalau pengingatnya menyala).'],
            ['Acara rutin', 'Acara yang diadakan klien setiap tahun. Pilih semua yang berlaku. *Ulang tahun* hanya untuk klien perorangan yang biasa merayakan ulang tahunnya sendiri; *HUT perusahaan* hanya untuk klien perusahaan. Tidak ada di daftar? Tekan *+ Acara lain*.', 'Pilihan penerima broadcast, dan daftar di *Pengingat acara tahunan*.'],
            ['Pengingat acara tahunan', 'Satu baris untuk HUT perusahaan dan setiap acara rutin, masing-masing dengan tombol *Ingatkan*. Acara tanpa musim (rapat, seminar, arisan) minta bulannya, dan bisa diatur *Tiap tahun*, *Tiap 6 bulan*, *Tiap 3 bulan*, atau *Tiap bulan*. Setiap baris yang menyala punya kolom *Catatan*.', 'Yang menyala muncul di Antrian Follow Up › Acara tahunan.'],
            ['Jumlah orang biasanya', 'Perkiraan jumlah orang di acaranya.', 'Saringan jumlah orang.'],
          ] },
        { t: 'langkah', judul: 'Mengisi profil', isi: [
          'Buka kartu *Database Klien* dan tekan nama kliennya.',
          'Di kartu klien, bagian *Profil & izin* menunjukkan berapa yang sudah terisi. Tekan *Lengkapi* (atau *Edit*).',
          'Kalau nomor HP klien pernah memakai promo atau voucher, kartunya juga menampilkan *Promo & voucher dipakai*.',
          'Gulir ke bagian *Profil & izin*, isi yang sudah ditanyakan, lalu simpan.',
        ] },
        { t: 'langkah', judul: 'Mengatur pengingat acara tahunan', isi: [
          'Di form klien, isi *HUT perusahaan* dan pilih *Acara rutin*-nya. Di bawahnya muncul *Pengingat acara tahunan*, satu baris untuk setiap acara.',
          'Tanyakan ke klien apakah acaranya memang diadakan lagi setiap tahun. Nyalakan *Ingatkan* untuk yang diulang; matikan untuk yang tidak, atau kalau kliennya tidak mau dihubungi lagi.',
          'Acara tanpa musim, seperti rapat, seminar, atau arisan, minta bulannya begitu dinyalakan. Pilih bulan biasanya acara itu diadakan. Kalau tanggalnya juga tahu, pilih di kotak *Tgl*; kalau tidak, biarkan kosong dan pengingat dihitung dari awal bulan.',
          'Kalau acaranya lebih sering dari setahun sekali, pilih *Tiap 6 bulan*, *Tiap 3 bulan*, atau *Tiap bulan*. Bulan yang dipilih cukup salah satu gilirannya; yang lain dihitung sendiri. Yang 6 dan 3 bulanan muncul 21 hari sebelumnya, yang bulanan 7 hari sebelumnya.',
          'Isi *Catatan* dengan detail yang perlu diingat (jumlah orang, ruangan, menu). Catatan itu tampil di Antrian Follow Up › Acara tahunan dan di kartu klien.',
          'Di bawah setiap acara tertulis mulai kapan klien itu muncul di Antrian Follow Up › Acara tahunan. Simpan.',
        ] },
        { t: 'daftar', isi: [
          'Di Database Klien ada saringan *Industri* dan *Jumlah orang*. Angka di setiap pilihan adalah jumlah kliennya; *belum diisi* menunjukkan yang perlu dilengkapi.',
          'Pengingat yang belum pernah diatur: Bukber, Halal bihalal, Gathering akhir tahun, Natal, dan HUT perusahaan (yang tanggalnya terisi) menyala; acara lain mati sampai dinyalakan dan dipilih bulannya.',
          'Kartu klien menunjukkan pengingatnya di baris *Pengingat*: menyala atau tidak, dan mulai kapan muncul.',
          'Mematikan pengingat HUT hanya menghentikan tawaran acara di Antrian Follow Up. Ucapan HUT di Ulang tahun klien tetap ada.',
          'Klien perorangan: kosongkan *Perusahaan / Organisasi*. Tulisan seperti "Perorangan" atau "-" di kolom itu dianggap kosong, jadi tidak pernah ikut ke pesan WhatsApp sebagai nama perusahaan.',
          'Klien perorangan hanya ditanya tiga hal: *Izin WhatsApp*, *Acara rutin*, dan *Jumlah orang*. Kartunya menghitung dari tiga itu (misalnya *3 dari 3 terisi*). *Industri* dan *HUT perusahaan* tidak muncul di form sampai *Perusahaan / Organisasi* diisi; *Jabatan* boleh dikosongkan, misalnya kalau kliennya tidak bekerja.',
          'Klien perorangan yang terlanjur punya Industri atau HUT perusahaan tetap menampilkannya, dengan saran untuk mengosongkannya. HUT perusahaan yang terisi tetap memunculkan ucapan dan tawaran acara HUT, jadi kosongkan kalau kliennya tidak punya perusahaan.',
          'Acara yang tidak ada di daftar: tekan *+ Acara lain*, tulis namanya (misalnya *Family day*), lalu *Tambah*. Acara itu langsung dicentang untuk klien ini. Setelah disimpan, acara itu ikut menjadi pilihan di form klien lain dan di Broadcast, selama masih ada klien yang memakainya. Nama yang sudah ada (misalnya *bukber*) tidak dibuat dua kali.',
          'Acara tambahan diingatkan seperti rapat atau seminar: nyalakan pengingatnya, lalu pilih bulannya.',
          'Acara rutin *Ulang tahun* (dulu *Ulang tahun karyawan*) berarti kliennya biasa merayakan ulang tahunnya sendiri, misalnya bersama keluarga atau teman. Tanggalnya diambil dari *Tanggal Lahir*, jadi tidak perlu memilih bulan; tanpa tanggal lahir, pengingatnya belum bisa dinyalakan. Ucapan ulang tahun di tab *Ulang tahun klien* tetap muncul untuk semua klien yang tanggal lahirnya terisi, dicentang atau tidak.',
          'Export Excel memuat kolom Jabatan, Izin WA, Industri, HUT Perusahaan, Acara Rutin, dan Jumlah Orang, jadi bisa diisi di Excel lalu di-Import lagi.',
          'Di Excel, Izin WA diisi *Ya* atau *Tidak*. HUT diisi seperti *14 Maret* atau *14/03* (tanggal dulu, baru bulan). Acara rutin dipisah koma.',
          'Pengingat hanya diatur di form klien. Kolom Acara Rutin di Excel berisi nama acaranya saja, dan Import tidak mengubah pengingat yang sudah diatur.',
          'Isian yang tidak terbaca saat Import (misalnya HUT *31 April*) tidak mengubah datanya; barisnya disebut di laporan Import.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'Izin ditanyakan, bukan ditebak',
          isi: 'Pilih *Boleh dikirimi promo* hanya kalau klien sendiri yang bilang boleh. Klien yang dikirimi promo tanpa izin bisa melaporkan nomor kita, dan WhatsApp bisa memblokirnya.' },
      ],
    },

    {
      id: 'broadcast', judul: 'Broadcast WhatsApp',
      isi: [
        { t: 'teks', isi: 'Menu *Broadcast WhatsApp* di Ruang Komando mengirim satu promo ke sekelompok klien, satu per satu lewat WhatsApp '
          + 'masing-masing. Hanya klien yang Izin WhatsApp-nya *Boleh dikirimi promo* yang masuk daftar. Office tidak mengirim apa pun sendiri.' },
        { t: 'langkah', judul: 'Membuat broadcast', isi: [
          'Tekan *Buat broadcast* di kanan atas.',
          'Isi *Nama broadcast*, misalnya *Promo Bukber 2027*. Namanya hanya terlihat oleh tim.',
          'Pilih penerimanya: Industri, Jumlah orang, Acara rutin, atau Marketing PIC. Biarkan *Semua* untuk semua klien yang setuju.',
          'Sudah punya *segmen tersimpan* dari Database Klien? Pilih di *Segmen tersimpan*; pilihan lain di bawahnya mempersempit lagi. Kalau belum ada segmen, pilihannya tidak bisa ditekan sampai Anda menyimpan satu di Database Klien. Daftar kirimnya tetap setelah dibuat, walaupun isi segmennya kemudian berubah.',
          'Lihat kotak di bawahnya: berapa klien yang akan menerima, dan berapa yang dilewati beserta alasannya.',
          'Tulis pesannya. Ganti tulisan dalam kurung dengan isi promonya, lalu periksa contoh pesan yang diterima klien.',
          'Kalau ada yang dilewati, tekan *Lihat detail* di bawah jumlahnya untuk melihat siapa saja dan alasannya, termasuk kapan bisa dikirimi lagi.',
          'Tekan *Buat daftar kirim*.',
        ] },
        { t: 'langkah', judul: 'Mengirim', isi: [
          'Buka broadcast-nya dari daftar *Semua broadcast* (10 per halaman). Tab *Belum dikirim* adalah antreannya, 10 klien per halaman, dengan tanda tingkat klien (*Loyal*, *VIP*, dan lainnya) di bawah namanya.',
          'Tekan *Kirim*. WhatsApp terbuka dengan pesan untuk klien itu; tekan kirim di WhatsApp.',
          'Kembali ke Office. Klien itu pindah ke tab *Sudah dikirim* untuk semua kru, jadi tidak ada yang mengirim dua kali.',
          'Nomornya salah atau tidak ada di WhatsApp? Tekan *Lewati*.',
        ] },
        { t: 'daftar', isi: [
          '*{sapaan}* di pesan menjadi "Halo Kak Rina" (atau "Halo" saja kalau nama klien berupa nama perusahaan). *{perusahaan}* menjadi nama perusahaannya, atau "Kakak" kalau klien perorangan.',
          'Satu nomor hanya dikirimi sekali, walaupun tercatat di dua data klien. Kalau salah satunya *Tidak mau*, nomor itu tidak dikirimi.',
          'Klien yang baru menerima broadcast kurang dari 7 hari lalu dilewati dulu, supaya tidak merasa diserbu promo. Angka 7 hari dan batas harian bisa diubah di Database Klien › *Pengaturan*.',
          'Batas aman 80 pesan per hari per orang. Setelah itu tombol *Kirim* hilang sampai besok, supaya nomor WhatsApp tidak diblokir.',
          'Klien membalas tertarik? Di tab *Sudah dikirim*, tekan *Catat hasil*: follow up-nya tercatat, dan bisa langsung jadi peluang baru.',
          'Klien minta berhenti? Tekan ⋯ lalu *Klien minta berhenti*. Izin WhatsApp di datanya menjadi *Tidak mau*, dan ia tidak masuk broadcast berikutnya.',
          '*Ubah* hanya mengubah nama dan isi pesan; daftar penerimanya tetap. Untuk kelompok lain, buat broadcast baru.',
          'Membuat broadcast dan mengirim butuh hak ubah *Database Klien*.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'Menekan Kirim belum berarti terkirim',
          isi: 'Office mencatat terkirim saat tombol *Kirim* ditekan, karena Office tidak bisa melihat WhatsApp. Kalau pesannya ternyata tidak jadi dikirim, '
            + 'buka tab *Sudah dikirim*, tekan ⋯, lalu *Tandai belum dikirim*.' },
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
        { t: 'catatan', nada: 'info', judul: 'Omset di Dashboard dan Reporting beda dengan di Database Klien',
          isi: '*Dashboard* dan *Reporting* menghitung event berstatus Confirmed, Deal, dan Event Done menurut tanggal acaranya, '
            + 'jadi acara yang belum terlaksana sudah ikut. Omset di kartu *Database Klien* hanya menghitung *Event Done*. '
            + 'Karena itu angka bulan yang sama bisa berbeda, dan itu bukan salah hitung.' },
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
        { t: 'teks', isi: 'Tab status dan kotak cari ada di atas daftar. Untuk melihat satu jenis saja, tekan tombol *Jenis* di bawahnya '
          + 'lalu pilih *Desain*, *Video*, atau *Editing*; tombolnya berwarna emas selama saringan dipakai.' },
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
      id: 'ulang-tahun', judul: 'Ulang Tahun Klien',
      isi: [
        { t: 'teks', isi: 'Menu *Ulang tahun klien* di kelompok Ruang Komando punya dua tab di atas halamannya: *Ulang tahun klien* dan *Lengkapi tanggal lahir*. '
          + 'Yang boleh membuka Database Klien bisa membuka keduanya. Angka merah di menu dan di tab *Ulang tahun klien* adalah klien '
          + 'yang ulang tahun hari ini dan belum diucapkan.' },
        { t: 'catatan', nada: 'info', judul: 'Dulu kartu Database & Ulang Tahun Klien',
          isi: 'Sejak 23 Desember 2026 kartu *Database & Ulang Tahun Klien* tidak ada lagi di Office. Ulang tahunnya pindah ke menu ini, '
            + 'dan daftar semua kliennya ke kartu *Database Klien*.' },
        { t: 'tabel',
          kepala: ['Dulu', 'Sekarang'],
          baris: [
            ['Kartu Database & Ulang Tahun Klien, panel *Ulang tahun*', 'Marketing › *Ulang tahun klien*'],
            ['Kartu Database & Ulang Tahun Klien, menu *Lengkapi tanggal lahir*', 'Marketing › *Ulang tahun klien*, tab *Lengkapi tanggal lahir*'],
            ['Kartu Database & Ulang Tahun Klien, panel *Database klien*', 'Kartu *Database Klien*: ulang tahun di bawah nama klien dan saringan *Tanggal lahir belum diisi*. Daftar yang ulang tahun dalam 30 hari ada di menu ini'],
            ['Marketing › *Database Client*', 'Kartu *Database Klien*'],
          ] },
        { t: 'langkah', judul: 'Mengirim ucapan', isi: [
          'Buka Marketing › *Ulang tahun klien*. Yang ulang tahun hari ini ada di paling atas, lalu besok, 7 hari, dan 30 hari ke depan.',
          'Sebelum harinya, tombol *WA* membuka WhatsApp dengan pesan tawaran perayaan (bisa diubah) tanpa menandai apa pun. Pada harinya tombolnya menjadi *Ucapkan* dan ucapannya dicatat.',
          '*Lengkapi tanggal lahir* di kanan atas menunjukkan berapa klien yang belum terisi.',
          'Tekan *Ucapkan*. WhatsApp terbuka dengan pesan yang sudah terisi, dan masih bisa diubah sebelum dikirim.',
          'Kirim pesannya di WhatsApp. Di Office, klien itu langsung ditandai *Sudah diucapkan* untuk semua kru.',
          'Tidak jadi dikirim? Tekan tombol panah balik di sebelah tandanya supaya kembali belum diucapkan.',
        ] },
        { t: 'langkah', judul: 'Melengkapi tanggal lahir', isi: [
          'Buka tab *Lengkapi tanggal lahir*. Isinya klien yang tanggal lahirnya kosong atau tidak terbaca, yang paling banyak event-nya di atas. Untuk klien perusahaan, yang ditanyakan tanggal lahir PIC yang namanya tertulis tebal.',
          'Pilih tanggalnya. Tekan judul kalender (bulan dan tahun) untuk melompat ke pilihan bulan, sekali lagi untuk pilihan tahun.',
          'Begitu dipilih langsung tersimpan, dan klien itu masuk ke tab *Ulang tahun klien*.',
          'Satu klien saja? Bisa juga lewat form kliennya: buka kartu *Database Klien*, tekan nama kliennya, *Edit*, lalu isi *Tanggal Lahir*.',
        ] },
        { t: 'teks', isi: 'Di kartu *Database Klien*, baris bertanda kue di bawah nama klien menunjukkan ulang tahun berikutnya, dan saringan '
          + '*Tanggal lahir belum diisi* menunjukkan klien yang tanggal lahirnya perlu ditanyakan. Daftar yang ulang tahun dalam 30 hari hanya ada di menu ini.' },
        { t: 'daftar', isi: [
          'Untuk klien perusahaan, *Tanggal Lahir* adalah tanggal lahir PIC-nya, orang yang dihubungi. Barisnya memakai nama PIC dan ucapannya menyapa PIC itu, misalnya *Pak Budi* dengan nama perusahaan di bawahnya. Kalau PIC-nya belum diisi, tertulis *PIC belum diisi* dan ucapannya menyapa *Kakak*.',
          '*Hadiah* dicatat per klien: Belum disiapkan, Sudah disiapkan, Sudah diberikan. Usulannya mengikuti tingkat klien (VIP, Loyal, Regular, Baru); aturannya ada di bab *Database Klien*, dan teksnya bisa diubah di Database Klien › *Pengaturan*.',
          '*HUT perusahaan* dari profil klien ikut muncul di daftar dan kalender yang sama, atas nama perusahaannya dan bertanda *HUT perusahaan*. Ucapan dan hadiahnya dicatat terpisah dari ulang tahun PIC-nya.',
          '*Pesan ucapan* (tombol di kanan atas tab *Ulang tahun klien*) mengubah isi pesan untuk semua kru; pilih *Ulang tahun klien* atau *HUT perusahaan* di atasnya. Tulisan {panggilan} diganti nama depan klien (PIC untuk klien perusahaan), {nama} nama lengkapnya, dan {perusahaan} nama perusahaannya.',
          'Tanda ucapan dan hadiah berlaku untuk satu tahun, jadi tahun depan mulai kosong lagi.',
          'Mencatat ucapan, hadiah, dan tanggal lahir butuh hak ubah *Database Klien*. Tanpa hak itu, halamannya hanya bisa dilihat.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Ucapan tidak terkirim sendiri',
          isi: 'Office tidak mengirim ucapan secara otomatis. Setiap ucapan tetap ditekan dan dikirim orang lewat WhatsApp.' },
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
            ['Klien yang sudah dihubungi masih ada di Antrian Follow Up',
              'Hasilnya belum dicatat. Pesan WhatsApp tidak tercatat dengan sendirinya.',
              'Tekan Catat hasil di baris itu dan isi tanggal follow up berikutnya.'],
            ['Klien yang dicatat Deal tidak ada di kolom Deal Pipeline',
              'Follow up-nya dicatat sebagai Umum / after-sales, jadi tidak ada event yang dibuat.',
              'Buka Catat hasil lagi, pilih + Peluang baru (atau event yang sedang dikejar), lalu pilih Deal.'],
            ['Klien tidak muncul di Acara tahunan',
              'Pengingatnya mati, bulannya belum dipilih, tanggal HUT belum diisi, atau belum waktunya. Klien yang sudah punya event di sekitar tanggal itu juga tidak dimunculkan.',
              'Buka kartu kliennya dan lihat baris *Pengingat*: di situ tertulis menyala atau tidak, dan mulai kapan muncul. Ubah lewat Edit kalau perlu.'],
            ['Klien tidak masuk daftar broadcast',
              'Izin WhatsApp-nya belum *Boleh*, nomornya kosong atau sama dengan klien lain, atau ia baru menerima broadcast kurang dari 7 hari lalu.',
              'Kotak di Buat broadcast menyebut alasannya. Lengkapi Profil & izin di Database Klien, lalu buat broadcast baru.'],
            ['Tombol Kirim di Broadcast hilang',
              'Batas aman 80 pesan hari ini sudah tercapai, atau tidak punya hak ubah Database Klien.',
              'Lanjutkan besok. Untuk hak ubah, hubungi yang mengatur Kelola Akses.'],
            ['Event lama PIC-nya tertulis jabatan, bukan nama',
              'Data lama dari sebelum kolom PIC dikunci.',
              'Kotaknya masih bisa diketik untuk event lama. Betulkan satu per satu.'],
          ] },
      ],
    },

  ],
} satisfies Panduan
