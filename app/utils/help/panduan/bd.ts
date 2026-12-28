/*
  PANDUAN: Task Management (dulu BD OS)
  ---------------------------------------------------------------------------
  Kuncinya 'bd'. Nama menu disalin dari NAV di deploy/bd/index.html (putaran keempat).
*/
import type { Panduan } from '../tipe'

export default {
  key: 'bd',
  ringkas: 'Ruang kerja tim: task berstatus, project berjangka, '
    + 'promo, dan purchase order.',
  untuk: 'tim BD',

  bagian: [

    {
      id: 'tentang', judul: 'Tentang Task Management',
      isi: [
        { t: 'tabel',
          kepala: ['Kelompok', 'Menu', 'Isinya'],
          baris: [
            ['Workspace', 'Dashboard, My Task, Daily Task, Recurring Task, Projects, Calendar, Undangan & Notifikasi, Tiket Sistem', 'Pekerjaan sehari-hari, task berulang, undangan agenda, dan laporan tentang sistem.'],
            ['Operasi', 'Promotion, Purchasing', 'Yang menyentuh divisi lain.'],
            ['Sistem', 'Kelola Akses', 'Halaman yang boleh dibuka tiap kru, data kru, dan atasannya.'],
          ] },
        { t: 'catatan', nada: 'info', judul: 'Koordinasi & Routine tidak ada di menu',
          isi: 'Keduanya dicabut dari menu, tapi datanya tetap tersimpan dan ikut tersimpan. '
            + 'My Task menggantikan Board & Tasks: task milikmu, dilihat sebagai daftar atau Kanban.' },
      ],
    },

    {
      id: 'kerja', judul: 'Task, sub-task, dan urutan',
      isi: [
        { t: 'tabel',
          kepala: ['Menu', 'Untuk apa', 'Bedanya'],
          baris: [
            ['My Task', 'Pekerjaan yang kamu pegang.', 'Daftar per grup atau Kanban To Do → Done.'],
            ['Projects', 'Pekerjaan besar berjangka.', 'Punya milestone, berlangsung berminggu-minggu.'],
          ] },
        { t: 'catatan', nada: 'info', judul: 'Menyaring project per grup bisnis',
          isi: 'Di halaman *Projects*, pakai saringan *Grup bisnis* untuk menampilkan project dari satu atau beberapa grup saja (mis. El Oasis). '
            + 'Pilihan ini berlaku di tampilan Kartu, Kanban stage, Task, dan Timeline, dan digabung dengan saringan lain. '
            + 'Kosong berarti semua grup; pilih *Tanpa grup bisnis* untuk project yang grupnya belum diisi. Tombol *Reset* mengosongkannya.' },
        { t: 'catatan', nada: 'info', judul: 'Arsip project',
          isi: 'Project yang stage-nya diubah ke *Done* otomatis masuk arsip: hilang dari daftar *Aktif* di halaman *Projects*, tidak dihapus. '
            + 'Kalau semua task sebuah project sudah Done tapi project-nya belum, kartunya menampilkan tombol *Arsipkan*. '
            + 'Untuk melihat isi arsip, ganti saringan *Status* ke *Arsip*. Untuk mengembalikannya, tekan *Pindah stage* lalu pilih stage selain Done; '
            + 'task yang sudah ditutup tetap Done sampai dibuka lagi.' },
        { t: 'catatan', nada: 'info', judul: 'Menyaring berdasarkan tag',
          isi: 'Tag ada di task, bukan di project. Di halaman *Projects*, saringan *Tag task* menampilkan project yang punya task dengan tag itu; '
            + 'di tampilan Task dan Timeline hanya task bertag itu yang muncul. Di dalam satu project, pilih tag di sebelah tab *Kanban* untuk menyaring task-nya. '
            + 'Kalau memilih beberapa tag, task yang punya salah satunya ikut tampil. Persentase project tetap dihitung dari semua task.' },
        { t: 'catatan', nada: 'info', judul: 'Prioritas task',
          isi: 'Setiap kartu dan baris task menampilkan prioritasnya: *Urgent*, *High*, *Medium*, atau *Low*. Ketuk label itu untuk mengganti langsung tanpa membuka form. '
            + 'Saringan *Semua prioritas* ada di *My Task*, *Daily Task*, *Recurring Task*, *Projects*, dan di dalam project; boleh memilih lebih dari satu. '
            + 'Untuk mengurutkan yang paling mendesak di atas, pilih urutan *Prioritas* di *My Task*.' },
        { t: 'catatan', nada: 'info', judul: 'Perubahan task langsung tampil',
          isi: 'Memindah, mencentang, menambah, dan mengedit task langsung terlihat; penyimpanannya berjalan di belakang. '
            + 'Selama menyimpan ada tanda *Menyimpan…* di pojok bawah dan ikon berputar di kartunya, lalu berubah jadi *Tersimpan*. '
            + 'Kalau gagal (mis. internet putus atau task baru saja diubah orang lain), task kembali seperti semula dan muncul pesan. Form edit terbuka lagi dengan isianmu. '
            + 'Tulisan *Task diperbarui* baru muncul setelah benar-benar tersimpan. Menghapus task dan menyetujui review tetap menunggu server.' },
        { t: 'catatan', nada: 'info', judul: 'Perubahan dari orang lain',
          isi: 'Papan memperbarui diri kira-kira tiap 20 detik, dan langsung saat kamu kembali ke tab ini. Task yang baru diubah atau ditambah orang lain diberi label *Baru diubah* beserta namanya selama 1 menit. '
            + 'Kalau task itu kamu pegang atau kamu review, muncul juga pesan di pojok bawah. Papan tidak diperbarui saat kamu sedang mengetik, menyeret kartu, atau membuka form.' },
        { t: 'catatan', nada: 'info', judul: 'Mencari task',
          isi: 'Kotak *Cari* ada di *My Task*, *Projects*, di dalam satu project, *Daily Task*, dan *Recurring Task*. '
            + 'Daftar, Kanban, dan Timeline langsung menampilkan yang cocok saja saat kamu mengetik. '
            + 'Yang dicari: nama task, deskripsi, sub-task, tag, dan nama orang yang mengerjakan. '
            + 'Di *Projects* nama project ikut dicari, dan project muncul kalau salah satu task-nya cocok; buka tampilan *Task* untuk langsung melihat task-nya. '
            + 'Di *My Task*, hasil yang tidak ada di daftarmu (task orang lain, project, PO) dibuka lewat tulisan *hasil lain* di bawah kotak cari. '
            + 'Yang sudah Done ada di *Arsip*: ganti ke *Semua* untuk ikut mencarinya.' },
        { t: 'catatan', nada: 'info', judul: 'Daily Task, Recurring Task, dan agenda berulang',
          isi: '*Daily Task* untuk pekerjaan harian tim yang bisa berulang otomatis (harian, hari kerja, mingguan, 2 mingguan, bulanan). *Recurring Task* menampilkan semua task berulang; tiap task maju sendiri ke jadwal berikutnya, ditandai Done atau tidak. Task berulang hanya ada di sana (tidak muncul di *My Task*), jadi buka Recurring Task untuk menandainya Done. Angka merah di menunya adalah task berulangmu yang lewat deadline. Agenda di Calendar juga bisa berulang dengan pilihan yang sama, dan ada agenda *Reminder*.' },
        { t: 'catatan', nada: 'info', judul: 'Urutan task dan kirim ke WhatsApp',
          isi: 'Urutan task dalam daftar diatur dengan drag, dan kartu Kanban bisa dinaikkan atau diturunkan. Tombol *WhatsApp* membuat rekap per orang dengan pratinjau yang bisa disalin atau dikirim ke grup yang dipilih.' },
        { t: 'catatan', nada: 'info', judul: 'Undangan & Notifikasi',
          isi: 'Undangan agenda, review, dan kabar tentang task-mu ada di *Undangan & Notifikasi*. Notifikasi push juga sampai ke aplikasi terpasang di HP (aktifkan sekali lewat tombol *Aktifkan* di *Beranda*), dan membukanya langsung menuju agenda atau task terkait.' },
        { t: 'catatan', nada: 'info', judul: 'Kru dan divisi',
          isi: 'Daftar kru diambil dari user Office dan divisinya diisi otomatis dari Tim di Office. Kru yang belum terdaftar hanya melihat taskmu sendiri, bukan task semua orang.' },
        { t: 'catatan', nada: 'info', judul: 'Melihat task anggota tim',
          isi: 'Di My Task, admin Task Management bisa memilih task siapa yang ditampilkan: Task saya, Semua task, '
            + 'atau satu orang. Atasan bisa memilih Tim saya atau salah satu bawahannya (atasan diatur di Kelola Akses). '
            + 'Anggota lain hanya melihat task miliknya di halaman ini.' },
        { t: 'catatan', nada: 'info', judul: 'Status: To Do, Doing, Review, Done',
          isi: 'Task lama berstatus Backlog terbaca sebagai To Do, Waiting sebagai Doing. '
            + 'Done mencatat tanggal selesainya; deadline task Done berhenti menghitung dan tampil hijau.' },
        { t: 'catatan', nada: 'info', judul: 'Log task',
          isi: 'Di bawah form task ada *Log*: siapa yang membuat task dan siapa yang mengubahnya, kapan, dan bagian apa yang diubah (status, deadline, PIC…). '
            + 'Log dicatat server, tidak bisa diedit. Perubahan beruntun oleh orang yang sama dalam 2 menit digabung jadi satu baris. '
            + 'Task lama yang dibuat sebelum ada log hanya menunjukkan waktu dibuat dan terakhir diubah. Prioritas Eisenhower (penting × mendesak) sudah tidak dipakai.' },
        { t: 'catatan', nada: 'info', judul: 'Sub-task & urutan',
          isi: 'Tiap task boleh punya sub-task (progres dihitung dari yang dicentang) dan menunggu '
            + 'task lain. Yang ditahan hanya Done: task yang masih menunggu tidak bisa diselesaikan '
            + 'sebelum prasyaratnya Done — mulai mengerjakannya tetap boleh.' },
        { t: 'catatan', nada: 'info', judul: 'Memindahkan task ke project lain',
          isi: 'Di halaman project, tekan Pindahkan Task: centang task-nya (atau Pilih semua), pilih project tujuan, '
            + 'lalu konfirmasi. Sub-task ikut pindah. Urutan antar task hanya berlaku di satu project, jadi urutan ke '
            + 'task yang tidak ikut pindah dilepas — jumlahnya ditampilkan sebelum kamu menekan Pindahkan. '
            + 'Untuk satu task saja, ganti kolom Project di form task.' },
      ],
    },

    {
      id: 'tiket', judul: 'Tiket Sistem',
      isi: [
        { t: 'teks', isi: 'Tempat melaporkan keluhan atau meminta perubahan sistem.' },
        { t: 'langkah', isi: [
          'Buka *Tiket Sistem*, tekan *Buat tiket*.',
          'Isi judul dan deskripsinya: di halaman mana, apa yang terjadi, dan seharusnya bagaimana.',
          'Pilih label kalau perlu: *Bug*, *Revisi*, *Fitur Baru*, *Tampilan*, *Data*, atau *Mendesak*. Boleh lebih dari satu.',
          'Lampirkan tangkapan layar atau berkas kalau ada (maksimal 10 berkas, 8 MB per berkas).',
          'Tekan *Kirim tiket*, lalu pantau statusnya: *Baru*, *Diproses*, *Selesai*, atau *Ditolak*.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Siapa yang bisa melihat dan memindah tiket',
          isi: 'Semua pengguna Task Management melihat semua tiket dan lampirannya. Pakai pilihan *Semua pelapor* untuk menampilkan '
            + 'tiket dari satu orang saja. Hanya admin Task Management yang mengubah statusnya, dengan menyeret kartu di Kanban, atau lewat pilihan *Status* di detail tiket (di HP).' },
        { t: 'catatan', nada: 'info', judul: 'Mengubah atau menghapus tiket',
          isi: 'Pelapor bisa mengubah atau menghapus tiket selama statusnya masih *Baru*. Setelah itu hanya admin.' },
        { t: 'catatan', nada: 'info', judul: 'Mengekspor tiket',
          isi: 'Tekan *Ekspor* untuk semua tiket yang tampil, atau buka satu tiket lalu tekan *Ekspor*. '
            + 'Pilih statusnya, tekan *Ekspor PDF*, lalu pilih Simpan sebagai PDF di jendela cetak. Gambar lampiran ikut termuat, '
            + 'jadi PDF-nya bisa diberikan ke AI untuk dibaca.' },
      ],
    },

    {
      id: 'koordinasi', judul: 'Koordinasi & Promotion',
      isi: [
        { t: 'teks', isi: '*Koordinasi* untuk request dan follow-up ke divisi lain — hal-hal yang '
          + 'kalau cuma disampaikan lisan akan hilang jejaknya.' },
        { t: 'catatan', nada: 'awas', judul: 'Promo yang kamu daftarkan TERBACA SELURUH KRU di Radar',
          isi: 'Halaman *Promotion* bukan catatan internal. Promo yang berlangsung dan akan datang '
            + 'otomatis muncul di modul Radar, yang dibuka kru operasional. Jadi tulislah nama, '
            + 'tanggal, dan ketentuannya seperti yang perlu dibaca orang di lapangan — bukan '
            + 'singkatan yang cuma dimengerti tim BD.' },
        { t: 'catatan', nada: 'info', judul: 'Yang sudah berakhir tidak ikut tampil di Radar',
          isi: 'Hanya yang berlangsung dan akan datang. Jumlah yang tidak ditampilkan disebut di '
            + 'bawah daftarnya di sana, jadi tidak ada yang terbaca sebagai hilang.' },
      ],
    },

    {
      id: 'po', judul: 'Purchase Order',
      isi: [
        { t: 'langkah', isi: [
          'Buka *Purchasing*, buat purchase request.',
          'Isi barang, jumlah, dan perkiraan harganya.',
          'Pilih *vendor*-nya dari daftar yang tersedia.',
          'Simpan, lalu perbarui statusnya saat pembeliannya berjalan.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Daftar vendor dibaca dari modul Stock',
          isi: 'Dari *Purchasing → Database & Vendor* di modul Stock, bukan daftar tersendiri di '
            + 'sini. Nama yang tersimpan tapi tidak ada di master tetap digambar, ditandai '
            + '"(lama)" — penandanya dibuang lagi saat disimpan, jadi ia tidak menular jadi '
            + 'bagian dari namanya.' },
        { t: 'catatan', nada: 'info', judul: 'Kalau daftar vendornya belum terbaca',
          isi: 'Kotaknya tetap bisa diketik, dan layarnya mengatakan daftarnya belum termuat. '
            + 'Modul Stock yang sedang tidak bisa dihubungi tidak mematikan form ini.' },
        { t: 'catatan', nada: 'awas', judul: 'Jangan membuat master vendor kedua di sini',
          isi: 'Itu pernah dicoba dan dicabut di hari yang sama. Dua daftar vendor untuk '
            + 'perusahaan yang sama pasti berbeda ejaan dalam sebulan, dan yang mentransfer tidak '
            + 'punya cara tahu mana yang lebih baru. Kalau butuh kolom baru tentang vendor, '
            + 'tambahkan di modul Stock.' },
      ],
    },

    {
      id: 'masalah', judul: 'Masalah Umum',
      isi: [
        { t: 'tabel',
          kepala: ['Gejala', 'Kemungkinan sebabnya', 'Yang perlu dilakukan'],
          baris: [
            ['Promo saya tidak muncul di Radar',
              'Tanggalnya sudah lewat, atau statusnya dijeda.',
              'Radar hanya menampilkan yang berlangsung dan akan datang.'],
            ['Kolom vendor di form PO kosong',
              'Daftar vendor dari modul Stock belum termuat.',
              'Kotaknya tetap bisa diketik. Coba muat ulang halamannya.'],
            ['Task saya hilang dari daftar',
              'Penyaringnya, atau ia sudah ditandai selesai.',
              'Periksa penyaringnya; yang Done ada di Arsip Kanban.'],
            ['Task tidak bisa di-Done-kan',
              'Masih ada task prasyarat yang belum Done.',
              'Namanya disebut di barisnya ("Menunggu …") — selesaikan itu dulu.'],
          ] },
      ],
    },

  ],
} satisfies Panduan
