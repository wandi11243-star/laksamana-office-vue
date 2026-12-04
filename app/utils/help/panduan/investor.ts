/*
  PANDUAN: Management Compass
  ---------------------------------------------------------------------------
  Kuncinya 'investor'. SATU-SATUNYA halaman Office yang dibuka orang di LUAR
  perusahaan, jadi bagian tentang apa yang boleh diunggah ke sana ditaruh
  paling akhir dan ditulis tegas. Nama menu disalin dari app/utils/layar/investor.ts.
*/
import type { Panduan } from '../tipe'

export default {
  key: 'investor',
  ringkas: 'Halaman khusus investor: laba rugi, riwayat dividen, management fee, agenda acara, '
    + 'dan promo. Investor hanya membaca.',
  untuk: 'investor, manajemen, dan admin modul investor',

  bagian: [

    {
      id: 'tentang', judul: 'Tentang Management Compass',
      isi: [
        { t: 'catatan', nada: 'awas', judul: 'Halaman ini dibuka orang DI LUAR perusahaan',
          isi: 'Ia berdiri di subdomainnya sendiri, terpisah dari Office. Apa pun yang tampil di '
            + 'sana dibaca investor — jadi periksa dua kali sebelum mengunggah apa pun.' },
        { t: 'tabel',
          kepala: ['Menu', 'Kelompok', 'Isinya'],
          baris: [
            ['Laba Rugi', 'Kinerja', 'Omset, biaya, dan laba dari laporan Laba Rugi ESB, sama persis dengan Analytics › Laba Rugi.'],
            ['Dividen', 'Investasi', 'Riwayat dividen / pengembalian modal yang sudah dibagikan.'],
            ['Management', 'Investasi', 'Management fee, pembagian 2 slot PT. LIN, dan bagian tiap penerima.'],
            ['Upcoming event', 'Agenda', 'Acara yang akan datang (tabel dan kalender) dari modul Marketing, Event, dan BD. Tekan acaranya untuk melihat detail, kalau peranmu punya akses Detail event.'],
            ['Entertainment', 'Agenda', 'Jadwal MC, DJ & Band harian dari Event › Talent Schedule.'],
            ['Promo', 'Agenda', 'Promo yang sedang berjalan dan yang akan datang, dari BD OS.'],
            ['Kelola Akses', 'Sistem', 'Peran tiap orang, akses per halaman, dan komposisi management fee (admin).'],
          ] },
        { t: 'catatan', nada: 'info', judul: 'Alamatnya sendiri',
          isi: 'Management Compass dibuka lewat management.laksamanamuda.id. Akun yang hanya dicentang modul *Investor* masuk lewat alamat itu saja; ia tidak bisa membuka Team. Sebaliknya, akun Team tanpa modul Investor ditolak di halaman login Management Compass. Detail event dan Entertainment di Management Compass cukup dengan modul Investor, tanpa akses Radar.' },
        { t: 'catatan', nada: 'info', judul: 'Loginnya akun Office yang sama',
          isi: 'Nama dan PIN yang sama dengan Office, tapi hanya pemegang kunci modul *investor* '
            + 'yang lolos. Tidak ada kata sandi bersama, dan di login pertama PIN wajib diganti.' },
      ],
    },

    {
      id: 'peran', judul: 'Peran & Akses',
      isi: [
        { t: 'tabel',
          kepala: ['Peran', 'Boleh melihat'],
          baris: [
            ['Investor', 'Semua halaman kecuali Management dan Detail event. Dividen yang tampil hanya milik sendiri.'],
            ['Management', 'Semua halaman, termasuk Dividen semua investor, halaman Management (semua penerima), dan Detail event penuh.'],
            ['Admin', 'Semua halaman ditambah Kelola Akses. Detail event penuh.'],
          ] },
        { t: 'langkah', judul: 'Mengatur peran (admin)', isi: [
          'Buka *Kelola Akses*. Daftar orangnya adalah mereka yang memegang kunci modul investor di Office › Kelola Akses (dimuat ulang tiap dibuka).',
          'Beri tiap orang satu peran. Akses per halaman tiap peran bisa disesuaikan di matriks; hanya selisih dari bawaan yang disimpan.',
          'Atur juga *komposisi management fee*: persen bagian tiap penerima, jumlahnya harus 100%.',
          'Di panel *Pembagian 2 slot PT. Laksamana Indonesia Nusantara*, atur siapa saja pemilik 2 slot itu dan persen kepemilikannya (jumlah 100%). Catatan investornya dipilih otomatis; ganti hanya kalau nama catatannya di Brankas berbeda.',
          'Simpan. Hanya admin (atau admin modul investor) yang bisa menyimpan.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'Halaman ini dibuka orang DI LUAR perusahaan',
          isi: 'Periksa peran dan akses sebelum menyimpan. Apa pun yang diizinkan akan terbaca investor.' },
      ],
    },

    {
      id: 'labarugi', judul: 'Membaca Laba Rugi',
      isi: [
        { t: 'teks', isi: 'Halaman utama menampilkan laporan Laba Rugi yang sama dengan Analytics, tanpa tambahan apa pun. Tidak ada tombol Refresh di sini: laporannya disegarkan dari Analytics. Depresiasi dan EBIT sengaja tidak ditonjolkan.' },
        { t: 'catatan', nada: 'info', judul: 'Laporan PDF bulanan sudah dihapus',
          isi: 'Unggahan Balance Report dan General Ledger per bulan tidak ada lagi. Alamat lama /investor/laporan otomatis mengarah ke Laba Rugi.' },
        { t: 'catatan', nada: 'awas', judul: 'Angkanya bisa berbeda dari layar Office lain',
          isi: 'Dashboard Omset memakai *net*, Rekap Penjualan memakai *tagihan*, dan laporan ini mengikuti Laba Rugi ESB. Ketiganya sah; keterangan kecil di bawah kartu menjelaskan jembatannya.' },
        { t: 'catatan', nada: 'info', judul: 'Angka uang ditulis penuh',
          isi: 'Tidak dibulatkan ke jutaan, karena selisih sampai Rp999.999 adalah selisih yang ditanyakan investor.' },
      ],
    },

    {
      id: 'dividen', judul: 'Dividen',
      isi: [
        { t: 'teks', isi: 'Isinya pengembalian modal yang dicatat CFO di Finance › Brankas › Pengembalian Modal. Server hanya mengirim catatan milik pembaca; admin dan management bisa memilih *Milik sendiri* atau *Semua investor*, dan melihat tabel *Per Investor*.' },
        { t: 'daftar', isi: [
          'Ada kartu *Sudah dikembalikan* (tanpa jumlah pembagian) dan persen dari modal.',
          'Management fee tampil sebagai total, dan total dividen memakai bagian rata.',
          'Akun yang belum ditautkan ke catatan investor mana pun diberi tahu, bukan ditampilkan kosong seolah belum pernah menerima.',
        ] },
        { t: 'langkah', judul: 'Mengatur setoran management fee yang dilihat investor (admin & management)', isi: [
          'Buka *Dividen*, lalu di panel *Management fee* tekan *Lihat riwayat*.',
          'Tiap setoran punya saklar *Tampil di investor*. Matikan untuk setoran yang tidak boleh dilihat investor.',
          'Perubahan langsung tersimpan. Investor hanya melihat setoran yang aktif, dan total management fee mereka hanya menjumlah setoran itu.',
        ] },
        { t: 'catatan', nada: 'info', isi: 'Admin dan management selalu melihat semua setoran dan total penuh. Setoran yang disembunyikan tampil dicoret. Kalau Finance mengubah tanggal atau nominal setoran yang disembunyikan, setoran itu dianggap baru dan tampil lagi, jadi perlu disembunyikan ulang.' },
      ],
    },

    {
      id: 'fee', judul: 'Management (Fee & 2 Slot)',
      isi: [
        { t: 'teks', isi: 'Setoran management fee dicatat di Finance › Brankas › Pengembalian Modal, lalu dibagi per bulan menurut komposisi yang diatur di Kelola Akses. Tiap penerima melihat total yang dibayarkan dan *bagiannya sendiri*, per bulan dan per setoran. Admin dan management melihat semua penerima.' },
        { t: 'tabel', kepala: ['Tab', 'Isinya'], baris: [
          ['Management fee', 'Setoran management fee, dibagi menurut komposisi management fee.'],
          ['2 Slot PT. LIN', 'Dividen yang diterima PT. Laksamana Indonesia Nusantara (2 slot), dibagi menurut komposisi 2 slot di Kelola Akses.'],
          ['Gabungan', 'Keduanya dijumlah. Bagian tiap orang = bagiannya dari management fee + bagiannya dari 2 slot; riwayat diberi label Fee atau 2 slot.'],
        ] },
        { t: 'catatan', nada: 'info', judul: 'Investor yang juga penerima fee',
          isi: 'Ia melihat pengembalian modalnya (dividen sendiri ditambah fee sendiri) dalam satu tempat.' },
      ],
    },

    {
      id: 'agenda', judul: 'Upcoming Event & Promo',
      isi: [
        { t: 'teks', isi: '*Upcoming event* menampilkan acara berurutan waktu (tabel) dan tanggal yang ramai (kalender, termasuk event lampau dan reservasi). Tabelnya bisa *Semua* (acara mendatang, yang terdekat dulu) atau *Per bulan* (termasuk tanggal yang sudah lewat). Menekan sebuah acara membuka *detail event*, sama seperti di Radar, bagi peran yang punya akses Detail event: *Penuh* menampilkan harga, DP, dan pelunasan seperti admin Radar; *Tanpa nominal* menyembunyikannya. Bawaannya Management dan Admin penuh, Investor tidak. *Entertainment* menampilkan jadwal MC, DJ & Band harian untuk semua peran. *Promo* menampilkan nama, manfaat, dan outlet, tanpa harga dan tanpa klien.' },
        { t: 'catatan', nada: 'info', judul: 'Modul yang tidak menjawab disebut namanya',
          isi: 'Bila Marketing, Event, atau BD tidak bisa dihubungi, pita peringatan menyebut modulnya. Daftar kosong tanpa pita berarti memang tidak ada acara.' },
      ],
    },

    {
      id: 'masalah', judul: 'Masalah Umum',
      isi: [
        { t: 'tabel',
          kepala: ['Gejala', 'Kemungkinan sebabnya', 'Yang perlu dilakukan'],
          baris: [
            ['Investor tidak bisa masuk',
              'Akunnya belum diberi kunci modul investor.',
              'Centangkan di Office › Kelola Akses, lalu beri perannya di Management Compass › Kelola Akses.'],
            ['Tab Dividen kosong',
              'Belum ada pengembalian modal yang dicatat.',
              'Dicatat di panel Brankas → Pengembalian Modal.'],
            ['Halaman Management tidak ada di menu',
              'Perannya Investor; halaman itu hanya untuk Management dan Admin.',
              'Admin bisa mengubah peran atau akses halamannya di Kelola Akses.'],
            ['Dividen terlihat kosong padahal ada pembayaran',
              'Akunnya belum ditautkan ke catatan investor.',
              'Minta CFO menautkannya; pesan di halaman menyebut kasus ini.'],
            ['Agenda acara kosong',
              'Modul sumbernya mungkin sedang tidak bisa dihubungi.',
              'Pita peringatannya menyebut modul mana. Daftar kosong tanpa pita berarti memang tidak ada acara.'],
            ['Tidak bisa menyimpan di Kelola Akses',
              'Penyimpanan butuh peran Admin atau admin modul investor.',
              'Minta admin menyimpannya.'],
          ] },
      ],
    },

  ],
} satisfies Panduan
