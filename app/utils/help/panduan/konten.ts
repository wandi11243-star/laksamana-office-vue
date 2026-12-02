/*
  PANDUAN: Konten
  ---------------------------------------------------------------------------
  Kuncinya 'konten'. Nama menu disalin dari app/utils/layar/konten.ts (sidebar).
  Halaman Workload dan Reports sudah DICABUT, begitu juga Input Performa,
  Performa Konten, Ads Management, dan Report Percakapan (diganti panel
  Insight & Riset); semuanya sengaja tidak disebut di sini — panduan yang menyuruh membuka menu yang
  tidak ada membuat orang mencarinya sampai menyerah.
*/
import type { Panduan } from '../tipe'

export default {
  key: 'konten',
  ringkas: 'Merencanakan konten, mengerjakan produksinya, menayangkannya, mengukur hasilnya '
    + 'per platform, dan menangani ulasan Google.',
  untuk: 'tim konten dan content director',

  bagian: [

    {
      id: 'tentang', judul: 'Alur Kerja di Modul Ini',
      isi: [
        { t: 'tabel',
          kepala: ['Kelompok', 'Menu', 'Untuk apa'],
          baris: [
            ['(tanpa kelompok)', 'Dashboard, KOL & Medpar Management, Brand Management, Google Review, Log Activity', 'Ringkasan, database KOL dan media partner, data induk brand, ulasan Google, dan riwayat.'],
            ['Perencanaan', 'Content Planning, Pipeline, Kalender', 'Merencanakan dan melihat apa yang sedang berjalan. Kalender juga memuat jadwal posting.'],
            ['Produksi', 'Shooting Schedule, Design Queue, Editing Queue, Asset Management', 'Antrian pekerjaan per tahap.'],
            ['Publikasi', 'Approval, Publishing', 'Menyetujui dan mencatat publikasi aktual.'],
            ['Insight & Riset', 'Insight Konten, Riset Tren, Bank Konten, Pertumbuhan Akun, Performa Iklan, Performa Desain', 'Mengukur hasil dan mencari ide.'],
            ['Pengaturan', 'Pengaturan Sosmed, Kelola Akses', 'Profil brand dan akun sosial; kru dan hak akses.'],
          ] },
        { t: 'catatan', nada: 'info', judul: 'Yang sudah selesai diarsipkan sendiri',
          isi: 'Content Planning dan ketiga antrian produksi terbuka di *Aktif* — yang sudah '
            + 'tayang atau selesai tidak lagi ditampilkan. Jumlah yang disembunyikan disebut '
            + 'angkanya di kepala halaman, jadi daftar yang menyusut bukan data yang hilang. '
            + 'Untuk melihatnya, ganti saringannya ke *Arsip* atau *Semua*.' },
        { t: 'catatan', nada: 'info', judul: 'Kalau menekan Reset, saringannya kembali ke Aktif',
          isi: 'Bukan ke Semua. Reset yang justru memunculkan seluruh arsip adalah kebalikan dari '
            + 'yang diharapkan orang yang menekannya.' },
      ],
    },

    {
      id: 'rencana', judul: 'Merencanakan Konten',
      isi: [
        { t: 'langkah', isi: [
          'Buka *Content Planning*, buat konten baru.',
          'Isi judul, *brand*, dan *pillar*-nya.',
          'Pilih *platform* tempat ia akan tayang. Boleh lebih dari satu.',
          'Tentukan *PIC* dan *tanggal tayang* yang direncanakan.',
          'Simpan.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'Isi platformnya sejak awal',
          isi: 'Platform menentukan ke mana konten dijadwalkan dan angka mana yang dibaca '
            + 'dari akunnya sesudah tayang. Konten tanpa platform tidak ikut terukur, dan '
            + 'jauh lebih murah mengisinya sekarang.' },
        { t: 'catatan', nada: 'info', judul: 'Menyaring per PIC',
          isi: 'Baris penyaring di Pipeline dan Content Planning menyebut jumlah konten tiap '
            + 'orang di pilihannya — itu yang dicari kalau kamu ingin tahu siapa yang sedang '
            + 'menumpuk pekerjaan. Ada juga pilihan *Belum ada PIC*.' },
        { t: 'catatan', nada: 'info', judul: 'Kartu Tugas Saya membaca DEADLINE',
          isi: 'Di Dashboard, kartu itu mengumpulkan dari tiga sumber sekaligus: konten yang '
            + 'PIC-nya kamu, sub-tugas produksi di dalamnya, dan tugas produksi mandiri. Yang '
            + 'paling lewat tenggat berdiri paling atas.' },
      ],
    },

    {
      id: 'produksi', judul: 'Antrian Produksi',
      isi: [
        { t: 'teks', isi: 'Tiga halaman — *Shooting Schedule*, *Design Queue*, dan *Editing '
          + 'Queue* — bentuknya sama: daftar pekerjaan yang belum selesai di tahap itu, '
          + 'dengan kotak cari dan penyaring di atasnya.' },
        { t: 'langkah', isi: [
          'Buka antrian tahapmu.',
          'Cari pekerjaanmu, atau saring per PIC.',
          'Kerjakan, lalu centang selesai.',
          'Begitu dicentang, ia pindah ke arsip dan tahap berikutnya bisa mulai.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Dari mana pekerjaan datang',
          isi: 'Selain tugas yang dibuat sendiri (berlabel *mandiri*), Design Queue dan Editing Queue menerima request dari modul lain: berlabel *dari Marketing* atau *dari Event*. Request dari Event bisa memuat lampiran file yang dibuka lewat tombolnya.' },
        { t: 'catatan', nada: 'info', judul: 'Mengetik di kotak cari tidak lagi melempar fokus',
          isi: 'Dulu hanya huruf pertama yang masuk karena seluruh halaman digambar ulang tiap '
            + 'ketukan. Sekarang yang digambar ulang cuma tabelnya. Kalau suatu hari gejala itu '
            + 'kembali, laporkan — jangan diakali dengan mengetik lambat-lambat.' },
        { t: 'catatan', nada: 'info', judul: 'Satu pekerjaan bisa punya lebih dari satu jenis',
          isi: 'Satu materi bisa dipakai sebagai Reel sekaligus Story; satu desain bisa dicetak '
            + 'A4 sekaligus X Banner. Itu sebabnya kolom jenis di Performa Desain tidak bisa '
            + 'dijumlahkan — angkanya disebut di kartunya.' },
      ],
    },

    {
      id: 'insight', judul: 'Insight & Riset',
      isi: [
        { t: 'tabel',
          kepala: ['Menu', 'Isinya'],
          baris: [
            ['Insight Konten', 'Akun terhubung (TikTok, Instagram), postingan terpopuler dengan detail angkanya, dan insight otomatis AI.'],
            ['Riset Tren', 'AI membaca postingan brand yang paling jalan. AI tidak punya akses internet, jadi tren adalah perkiraan, bukan data pasar langsung.'],
            ['Bank Konten', 'Ide konten tersimpan dan content planning AI. Ide yang tidak dipakai diarsipkan; hapus permanen hanya di tab Arsip.'],
            ['Pertumbuhan Akun', 'Kenaikan follower, views, dan interaksi dibanding periode sebelumnya, plus umur, gender, dan kota follower Instagram.'],
            ['Performa Iklan', 'Iklan Facebook dan Instagram: biaya, hasil, dan biaya per hasil, dinilai works atau boros, dengan penilaian AI.'],
            ['Performa Desain', 'Virality konten berdesain dan jumlah desain selesai per kategori.'],
          ] },
        { t: 'catatan', nada: 'info', judul: 'Angkanya datang dari sinkronisasi akun',
          isi: 'Angka Insight, Pertumbuhan Akun, dan Performa Iklan dibaca dari akun yang disambungkan di *Pengaturan Sosmed* (profil brand, TikTok, Instagram, Meta Ads), bukan diketik tiap postingan. Akun belum tersambung berarti halamannya kosong; sambungkan dulu.' },
        { t: 'catatan', nada: 'awas', judul: 'Iklan dinilai hanya dengan iklan sejenis',
          isi: 'Works atau boros dibandingkan hanya dengan iklan yang hasilnya sejenis (chat, klik, jangkauan tidak bisa dibandingkan). Iklan yang dana keluarnya belum diisi dikeluarkan dari peringkat termurah, karena akan selalu menang dengan Rp0.' },
        { t: 'catatan', nada: 'info', judul: 'Grafik dan periode',
          isi: 'Grafik Insight dan Pertumbuhan Akun memakai tampilan yang sama dan filter periode yang fleksibel.' },
      ],
    },

    {
      id: 'greview', judul: 'Google Review',
      isi: [
        { t: 'teks', isi: 'Halaman ini menampilkan ulasan Google tamu: mana yang perlu ditangani, balasan, dan analisa AI. Daftarnya per halaman, dan kartu ulasan berwarna sesuai rating.' },
        { t: 'langkah', isi: [
          'Lihat banner merah di atas: isinya ulasan 1–3 bintang dalam 30 hari terakhir yang belum ditandai *sudah ditangani*.',
          'Buka *Detail* sebuah ulasan, tulis atau pilih balasan, lalu tandai sudah ditangani bila selesai. Pengirim balasan tercatat.',
          'Pakai *Analisa AI* untuk melihat pola keluhan dan pujian.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Ulasan 4–5 bintang dibalas otomatis',
          isi: 'Ulasan yang sama juga dikirim ke grup WhatsApp Koordinasi, dan ulasan 4–5 bintang dibalas sendiri oleh AI. Yang perlu perhatian manusia adalah yang 1–3 bintang.' },
      ],
    },

    {
      id: 'masalah', judul: 'Masalah Umum',
      isi: [
        { t: 'tabel',
          kepala: ['Gejala', 'Kemungkinan sebabnya', 'Yang perlu dilakukan'],
          baris: [
            ['Konten yang saya cari tidak ada di daftar',
              'Ia sudah tayang atau selesai, jadi masuk arsip.',
              'Ganti saringannya ke Arsip atau Semua.'],
            ['Insight atau Pertumbuhan Akun kosong',
              'Akun TikTok/Instagram brand itu belum tersambung.',
              'Sambungkan di Pengaturan Sosmed, lalu muat ulang halamannya.'],
            ['Ada ulasan jelek yang tidak ada di banner Google Review',
              'Banner hanya memuat ulasan 1–3 bintang dalam 30 hari terakhir yang belum ditandai sudah ditangani.',
              'Buka daftar Google Review dan saring per rating.'],
            ['Performa Desain tidak menghitung request dari Marketing',
              'Memang tidak ikut, dan itu disebut di kartunya.',
              'Request yang sudah dikerjakan tidak pernah sampai ke modul ini. Bukan kerusakan.'],
            ['Saya tidak bisa membuka daftar kru',
              'Daftar kru pindah ke halaman Pengaturan.',
              'Buka Pengaturan. Content Director tetap bisa melihatnya walau kartu pengaturan lain tertutup.'],
            ['Menu Workload / Reports / Input Performa hilang',
              'Memang dicabut dan digantikan panel Insight & Riset.',
              'Angka performa kini ada di Insight & Riset (Insight Konten, Pertumbuhan Akun, Performa Iklan, Performa Desain).'],
          ] },
      ],
    },

  ],
} satisfies Panduan
