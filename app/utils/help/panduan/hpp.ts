/*
  PANDUAN: Stock, HPP & Resep
  ---------------------------------------------------------------------------
  Kuncinya 'hpp' — SENDIRI, bukan menumpang 'stock'. Isinya harga beli tiap
  bahan dan seluruh resep dapur, dua hal yang tidak otomatis boleh dilihat
  siapa pun yang berhak memesan barang. Nama menu disalin dari sidebar
  deploy/stock/hpp/.
*/
import type { Panduan } from '../tipe'

export default {
  key: 'hpp',
  ringkas: 'Resep dapur, harga bahan, modal per menu, dan COGS. Angkanya dipakai memutuskan '
    + 'harga jual.',
  untuk: 'kitchen lead, bar lead, dan manajemen',

  bagian: [

    {
      id: 'tentang', judul: 'Tentang Panel HPP & Resep',
      isi: [
        { t: 'tabel',
          kepala: ['Menu', 'Isinya'],
          baris: [
            ['Dashboard HPP', 'COGS dan ringkasan modal. Halaman pertama saat panel ini dibuka.'],
            ['Daftar Resep', 'Seluruh resep: menu jadi dan base.'],
            ['Bahan & Harga', 'Master bahan berikut harga belinya.'],
            ['Barang Floor', 'Tisu, sedotan, cutlery, lilin meja. Dibeli dan berharga, tapi tidak pernah masuk resep.'],
            ['Pemakaian & Selisih', 'Perbandingan bulanan.'],
            ['Kalkulator HPP', 'Menimbang menu yang AKAN dijual sebelum resepnya dibuat.'],
            ['Pengaturan', 'Persen spare modal dan setelan lain.'],
          ] },
        { t: 'catatan', nada: 'info', judul: 'Kenapa Barang Floor dipisah',
          isi: 'Kalau ia dicampur di Bahan & Harga, ia menumpuk di daftar yang justru dibaca untuk '
            + 'menjawab "modal menu ini dari mana". Yang menentukan sebuah barang Floor atau bukan '
            + 'tetap panel Purchasing lewat kolom Area; di sini cuma dibaca.' },
      ],
    },

    {
      id: 'resep', judul: 'Menyusun Resep',
      isi: [
        { t: 'teks', isi: 'Ada dua jenis resep, dan bedanya menentukan cara modalnya dihitung: '
          + '*Menu Jadi* adalah yang dijual ke tamu; *Base* adalah bahan olahan yang dipakai '
          + 'resep lain (saus, sirup, kaldu).' },
        { t: 'langkah', isi: [
          'Buka *Daftar Resep*, pilih tab Menu Jadi atau Base.',
          'Buat resep baru: isi nama, jenis (makanan/minuman), dan *yield*-nya.',
          'Tambahkan bahannya satu per satu berikut takarannya.',
          'Bahan boleh berupa resep lain — itu yang membuat resep bertingkat.',
          'Isi harga jualnya kalau menu jadi.',
          'Simpan.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'YIELD ADALAH PEMBAGI, bukan keterangan',
          isi: 'Modal per satuan = modal resep ÷ yield, dan angka itulah yang dipakai resep lain '
            + 'yang memakainya sebagai bahan. Resep yang ditulis untuk SATU BATCH — misalnya '
            + 'Chicken Skin yang menghasilkan 400 Gr — harus tetap ditulis 400 Gr. Menuliskannya '
            + '"1 Porsi" tanpa ikut membagi takaran bahannya membuat modalnya melonjak ratusan '
            + 'kali lipat, TANPA satu pun galat: yang berubah cuma angka modal, dan angka modal '
            + 'yang salah terlihat persis seperti yang benar.' },
        { t: 'catatan', nada: 'info', judul: 'Menu jadi biasa = 1 Porsi',
          isi: 'Itu bawaan form-nya. Yang perlu diperhatikan hanya resep sebatch di atas.' },
        { t: 'catatan', nada: 'info', judul: 'Baris catatan untuk tahap memasak',
          isi: 'Baris tanpa nama bahan bisa dipakai memisahkan tahap ("bumbu blender saring"). Ia '
            + 'ikut di ekspor Excel ditandai sebagai Catatan, jadi satu putaran ekspor–sunting–'
            + 'impor tidak menghapusnya.' },
        { t: 'catatan', nada: 'info', judul: 'Menu Prasmanan yang dibeli dari vendor',
          isi: 'Di tab *Prasmanan*, tiap menu punya sakelar *Dibeli dari vendor* di bawah namanya. Nyalakan '
            + 'untuk menu yang tidak dimasak sendiri, mis. Bolu, Kue Sus, Nona Manis. Saat menu itu dipakai '
            + 'di Menu Final sebuah event, barisnya mendapat tombol *Confirm* untuk Marketing, dan Purchasing '
            + 'memesannya dari *Monitor Order › Event*. '
            + 'Sesudah sakelarnya menyala, pilih *vendor*-nya dari database vendor Purchasing di kolom di bawahnya; '
            + 'vendor itu otomatis terisi saat Purchasing memesan (masih bisa diganti per order). '
            + 'Sakelar dan vendornya langsung tersimpan; matikan sakelar kalau menu itu kembali dibuat sendiri (vendornya ikut terhapus).' },
      ],
    },

    {
      id: 'spare', judul: 'Spare Modal',
      isi: [
        { t: 'teks', isi: 'Modal tiap *menu jadi* ditambah cadangan sekian persen — penutup susut, '
          + 'ceceran, dan porsi yang meleset. Persennya diatur di *Pengaturan*, bawaannya 5%.' },
        { t: 'catatan', nada: 'info', judul: 'Dikenakan SEKALI, dan hanya di menu jadi',
          isi: 'Base tidak ikut dipadding. Kalau ikut, menu yang memakai base kena 5% di atas 5%, '
            + 'dan resep bertingkat tiga kena tiga kali.' },
        { t: 'catatan', nada: 'awas', judul: 'Nol sah, negatif diabaikan',
          isi: 'Mengisi nol adalah satu-satunya cara mematikan spare tanpa menyunting kode. Negatif '
            + 'akan MENGURANGI modal — dan modal yang lebih murah daripada bahannya adalah angka '
            + 'menyesatkan yang tidak akan dipertanyakan siapa pun.' },
        { t: 'catatan', nada: 'info', judul: 'Spare selalu ditulis sebagai barisnya sendiri',
          isi: 'Di penyunting resep, di lembar PDF, dan di kartu kalkulator. Total yang 5% lebih '
            + 'besar daripada jumlah subtotal di atasnya akan dikira salah hitung.' },
        { t: 'catatan', nada: 'info', judul: 'Kalkulator HPP ikut menghitungnya',
          isi: 'Ia menimbang menu yang AKAN dijual, jadi harga yang kamu putuskan di sana harus '
            + 'sama dengan yang keluar di Daftar Resep begitu menunya benar-benar dibuat.' },
      ],
    },

    {
      id: 'angka', judul: 'Mengisi Angka di Halaman HPP',
      isi: [
        { t: 'daftar', isi: [
          'Di *Daftar Resep*, *Bahan & Harga*, *Barang Floor*, dan *Pemakaian & Selisih*, kotak angka memakai titik ribuan (*15.000*, *1.250,5*) dan kolom uang diawali *Rp*. Cukup ketik angkanya.',
          'Form detail (resep, bahan, floor, pemakaian) dibuat lebih lebar; di layar lebar tiap bahan dalam resep menjadi satu baris.',
          'Di *Pemakaian & Selisih*, angka desimal ditampilkan apa adanya (tidak dibulatkan) dan selisih boleh minus.',
          'Di *Bahan & Harga*, kolom *Dipakai* menunjukkan berapa resep memakai bahan itu. Tekan angkanya untuk melihat resep mana saja, takarannya, nilainya di resep, dan porsi modalnya (urut dari yang paling besar). Dari sana bisa langsung *Ubah resep* atau *Ubah harga bahan ini*.',
          'Saat mengisi baris bahan resep, *Nama* dipilih dari Bahan & Harga (atau daftar resep untuk baris *Dari resep*), dan *Satuan* dipilih dari satuan bahan itu di Database & Vendor. Satuan seperti Pcs atau Dus dihitung ke satuan HPP memakai ukuran satuan di Database & Vendor.',
          'Di penyunting resep, tiap baris bahan menampilkan *Subtotal*-nya, dan di bawah daftar tampil modal bahan + spare (menu jadi saja), modal per porsi, dan COGS terhadap harga jual. Nama resep bisa diganti; bila resep itu dipakai resep lain lewat *Dari resep*, baris di resep-resep itu ikut diganti namanya.',
          'Tambah atau ubah bahan di HPP membuka form *Bahan baku* yang sama dengan Purchasing › Database & Vendor: identitas, satuan & ukuran satuan, vendor, Daily SO dan harga diisi di satu form, jadi tidak perlu bolak-balik halaman. Mengganti nama ikut mengganti nama bahan di HPP dan resep. Bahan yang hanya ada di HPP bisa dicentang *Daftarkan juga di Database Bahan Baku*; tanpa centang, bahan itu tetap khusus HPP. Di bagian *Harga (HPP)* pilih *Satuan HPP* (satuan yang dipakai resep) dan *Beli per* (mis. Botol atau Dus) — qty beli terhitung sendiri dari ukuran satuan di Database & Vendor, dan rantainya ditampilkan sampai satuan terkecil di Database & Vendor (1 Dus = 24 Botol = 24.000 ML, 1 Botol = 500 ML, 1 Liter = 1.000 ML). Qty beli di bawahnya tetap ditulis dalam satuan HPP bahan itu. Lalu isi *Harga beli* untuk jumlah itu dan *Sisi harga*. Bahan khusus HPP: satuan & qty beli diketik langsung. Bahan yang belum berharga diberi label *Harga belum diisi*; tekan tombol dengan nama yang sama di atas tabel untuk menampilkan hanya bahan itu.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Harga berkoma jadi rupiah bulat bila diketik ulang',
          isi: 'Harga yang tidak kamu sentuh tidak berubah. Tetapi bila harga berkoma diketik ulang, hasilnya dibulatkan ke rupiah. Rumus HPP-nya sendiri tidak berubah.' },
      ],
    },

    {
      id: 'kode', judul: 'Kode Menu di POS',
      isi: [
        { t: 'teks', isi: 'Tiap resep Menu Jadi punya kotak *Kode menu di POS*. Mengisinya membuat '
          + 'baris paket di laporan POS — yang cuma berbunyi "LARGE (PACKAGE)" — dikenali '
          + 'sebagai menu yang benar di modul Analytics, berikut bahan bakunya.' },
        { t: 'langkah', isi: [
          'Buka resepnya di *Daftar Resep*.',
          'Isi *Kode menu di POS* sesuai kode di mesin kasir.',
          'Simpan. Kodenya dibakukan huruf besar sendiri.',
        ] },
        { t: 'catatan', nada: 'awas', judul: 'Satu kode tidak boleh dipakai dua resep',
          isi: 'Kalau itu terjadi, kodenya TIDAK dipasangkan ke mana pun dan dilaporkan berikut '
            + 'nama kedua resepnya. Memilih salah satunya berarti menebak resep mana yang dapat '
            + 'porsinya berikut bahan bakunya — dan kedua jawabannya sama-sama terlihat wajar.' },
        { t: 'catatan', nada: 'info', judul: 'Resep Base tidak bisa jadi tujuan kode',
          isi: 'Ia tidak dijual, jadi porsinya akan pindah ke sesuatu yang tidak pernah muncul di '
            + 'daftar menu mana pun.' },
        { t: 'catatan', nada: 'info', judul: 'Resep berukuran punya kodenya sendiri',
          isi: 'Resep "large" memegang kode large-nya, resep biasa memegang kode regular. Itu yang '
            + 'membuat takaran bahannya dihitung benar — bukan dianggap regular semua.' },
      ],
    },

    {
      id: 'cetak', judul: 'Cetak Resep (PDF)',
      isi: [
        { t: 'teks', isi: 'Resep bisa dicetak atau disimpan sebagai PDF untuk dipegang dapur dan bar: '
          + 'kartu-kartu resep di kertas A4 dengan huruf 11pt.' },
        { t: 'langkah', isi: [
          'Buka *Daftar Resep*, tekan *Cetak resep* di atas. Untuk satu resep saja, tekan ikon printer di barisnya.',
          'Centang resep yang mau dicetak. Bisa dicari, disaring per kelompok (Base & olahan, Menu jadi, Prasmanan), atau *Pilih semua yang tampil*.',
          'Atur *Judul lembar*, pilih kertas *Portrait* (tegak) atau *Landscape* (mendatar), pilih *2 kolom* atau *1 kolom*, dan pilih soal harga: biasanya resep tercetak *tanpa harga* (hanya bahan, qty, satuan). Nyalakan *Tampilkan harga & modal* kalau perlu P/1, Total, TOTAL dan modal per satuan ikut tercetak.',
          'Lihat pratinjaunya: di atasnya tertulis berapa halaman A4 yang akan keluar.',
          'Tekan *Cetak / simpan PDF*, lalu pilih printer atau *Simpan sebagai PDF* di jendela cetak.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Satu halaman kalau muat, kartu tidak pernah terpotong',
          isi: 'Kartu disusun sepadat mungkin di halaman pertama. Kartu yang tidak muat dipindah UTUH '
            + 'ke halaman berikutnya — tidak ada resep yang terbelah di dua lembar. Kalau ingin satu '
            + 'halaman, kurangi resepnya atau cetak tanpa harga.' },
        { t: 'catatan', nada: 'info', judul: 'Tanda ? di kolom harga',
          isi: 'Hanya muncul kalau harga ikut dicetak. Bahannya belum punya harga di Bahan & Harga, jadi modal resep itu belum lengkap. '
            + 'Kartunya diberi keterangan merah di bawahnya.' },
      ],
    },

    {
      id: 'excel', judul: 'Ekspor & Impor Excel',
      isi: [
        { t: 'teks', isi: 'Bahan & Harga, Barang Floor, dan Daftar Resep semuanya bisa diekspor ke '
          + 'Excel lalu diimpor kembali sesudah disunting.' },
        { t: 'catatan', nada: 'awas', judul: 'Untuk resep: SATU BARIS = SATU BARIS BAHAN',
          isi: 'Kolom resepnya (jenis, tipe, yield, harga jual, kode POS) ditulis di baris PERTAMA '
            + 'tiap resep saja. Diulang di tiap baris, yang menyuntingnya harus menebak baris mana '
            + 'yang menentukan.' },
        { t: 'catatan', nada: 'awas', judul: 'Bahan resep yang IKUT di berkas diganti UTUH',
          isi: 'Tidak bisa lain: menghapus baris di Excel adalah satu-satunya cara menyatakan '
            + '"bahan ini sudah tidak dipakai". Yang tetap aman: resep yang TIDAK ada di berkas '
            + 'sama sekali tidak disentuh. Aturan ini dikatakan lagi di pratinjau sebelum menulis.' },
        { t: 'catatan', nada: 'info', judul: 'Saringan di layar TIDAK ikut ekspor',
          isi: 'Berkas berisi 40 resep yang namanya sama persis dengan ekspor lengkap akan diunggah '
            + 'balik orang lain sebagai "seluruh daftar".' },
        { t: 'catatan', nada: 'info', judul: 'Resep non-aktif tetap ikut diekspor',
          isi: 'Berkas yang cuma memuat yang aktif, diunggah balik, tidak akan pernah bisa '
            + 'menghidupkan yang dimatikan.' },
      ],
    },

    {
      id: 'masalah', judul: 'Masalah Umum',
      isi: [
        { t: 'tabel',
          kepala: ['Gejala', 'Kemungkinan sebabnya', 'Yang perlu dilakukan'],
          baris: [
            ['Modal sebuah menu jauh lebih besar dari yang wajar',
              'Yield resep batch yang dipakainya ditulis 1 Porsi.',
              'Betulkan yield-nya ke hasil batch sebenarnya.'],
            ['Bahan tidak ikut terhitung di modal',
              'Namanya tidak sama persis dengan master bahan.',
              'Nama bahan di sini WAJIB sama persis dengan di basis purchasing.'],
            ['Analytics bilang "resep menunjuk dirinya sendiri"',
              'Ada bahan yang namanya sama persis dengan nama resepnya.',
              'Pitanya menyebut nama resepnya. Biasanya barang jadi yang dibeli — betulkan namanya.'],
            ['Kode POS diisi tapi Analytics tetap tidak mengenalinya',
              'Kodenya mungkin dipakai dua resep, atau ada pasangan lama yang menang.',
              'Halaman Pengaturan Analytics menyebut selisihnya berikut kedua nilainya.'],
            ['Sesudah impor Excel, kode POS seluruh resep kosong',
              'Berkas impornya tidak memuat kolom Kode POS.',
              'Ekspor ulang dari sini, sunting berkas itu, lalu impor kembali.'],
            ['Mengubah persen spare tidak menggeser angka apa pun',
              'Dulu memang begitu — sekarang tidak lagi.',
              'Kalau masih terjadi, laporkan berikut nilai yang kamu isi.'],
          ] },
      ],
    },

  ],
} satisfies Panduan
