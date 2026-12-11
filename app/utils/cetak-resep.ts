// Shapes of the printed recipe sheet (Stock › HPP › Daftar Resep › Cetak resep).

export interface BarisKartuResep { nama: string, qty: string, satuan: string, p1: string, total: string, catatan?: boolean }

/** One recipe card, already formatted for print. */
export interface KartuResep {
  id: string
  nama: string
  yieldQty: string
  yieldUnit: string
  info: string
  baris: BarisKartuResep[]
  modalBahan: string
  spare: string
  spareRp: string
  total: string
  perUnit: string
  kurang: boolean
  catatan: string
}

/** Where a group bar or card sits on a page (px from the page's top-left). */
export interface LetakCetak { jenis: 'kartu' | 'grup', id: string, label?: string, x: number, y: number, w: number }
/** `panjang` = one card taller than A4: flows so the browser may break it. */
export interface HalamanCetak { isi: LetakCetak[], panjang?: boolean }
