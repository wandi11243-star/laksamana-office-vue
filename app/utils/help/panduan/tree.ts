/*
  PANDUAN: Stock, Resep
  ---------------------------------------------------------------------------
  Kuncinya 'tree' (dulu panel Pohon Resep). Layar baca-saja untuk tim
  kitchen dan bar: bahan dan takaran tiap menu, TANPA harga (owner, Des 2026).
*/
import type { Panduan } from '../tipe'

export default {
  key: 'tree',
  ringkas: 'Bahan dan takaran tiap menu makanan dan minuman, tanpa harga.',
  untuk: 'tim kitchen (resep makanan) dan bar (resep minuman)',

  bagian: [
    {
      id: 'tentang', judul: 'Tentang layar Resep',
      isi: [
        { t: 'teks', isi: 'Layar *Resep* di modul Stock berisi resep semua menu yang aktif: bahan apa saja dan berapa takarannya. '
          + 'Isinya sama dengan *Daftar Resep* di HPP, hanya tanpa harga, modal, dan COGS. Harga memang tidak dikirim '
          + 'ke layar ini sama sekali, jadi aman dibuka siapa pun yang diberi akses.' },
        { t: 'langkah', judul: 'Mencari resep', isi: [
          'Buka *Stock*, lalu *Resep*.',
          'Pilih *Menu jadi* atau *Base & prep* (yang memegang HPP juga bisa memilih *Makanan* atau *Minuman*).',
          'Ketik nama menu di kotak cari. Bisa juga nama bahan, misalnya "susu", untuk melihat menu mana saja yang memakainya.',
          'Tekan menunya untuk melihat bahan dan takarannya.',
        ] },
        { t: 'catatan', nada: 'info', judul: 'Bahan yang berupa base',
          isi: 'Baris bertanda *base* adalah olahan setengah jadi yang punya resep sendiri. Tekan barisnya untuk membuka '
            + 'resep base itu; tombol *Kembali* membawa ke menu sebelumnya.' },
        { t: 'catatan', nada: 'info', judul: 'Siapa melihat resep apa',
          isi: 'Akses *Resep* diberikan di Kelola Akses Office (centang modul *Resep*). Yang tampil mengikuti kolom *Tim*: '
            + 'Tim *Bar* hanya melihat resep minuman, Tim *Kitchen* hanya resep makanan, yang timnya dua-duanya melihat keduanya. '
            + 'Tim lain tidak melihat resep apa pun. Yang memegang HPP melihat semuanya. '
            + 'Resepnya diubah di HPP › Daftar Resep, bukan di sini.' },
      ],
    },
  ],
} satisfies Panduan
