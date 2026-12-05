// Marketing › Purchase Order + Katalog (issue #62): pure rules.
// No API, no Vue. Tested by tools/uji-marketing-tugas.mjs.
//
// Source: laksamana-office deploy/marketing/index.html
//   PO: poAkhirMinggu :13932 · poKirimKeBD :14127 · poChipStatus :14076
//       poGambarDaftar :14086 (only rows sent from Marketing, newest first)
//   Katalog: katUpload :8893 (fotoKah, 8 MB, title from the file name)
//            katGeser :8986 · katKe :9038 (wraps around)

import type { KanvasKatalog } from '~/utils/katalog-kanvas'
import { sampulKanvas } from '~/utils/katalog-kanvas'

// ---------------------------------------------------------------- purchase order

export const DIVISI_PO_MKT = ['Business Development', 'Marketing', 'Project', 'Purchasing'] as const

/** One form row (poBarisMkt): name, qty, unit, reason, estimated price. */
export interface BarisPoMkt { item: string, qty: string, unit: string, note: string, amount: string }
export const barisPoKosongMkt = (): BarisPoMkt => ({ item: '', qty: '1', unit: 'Unit', note: '', amount: '' })

/** A purchase-order row as BD keeps it (only the fields this page reads). */
export interface PoBdMkt {
  id?: string
  item?: string
  qty?: number | string
  unit?: string
  note?: string
  amount?: number | string
  needBy?: string
  status?: string
  vendor?: string
  prId?: string | null
  byName?: string
  input?: string
  sumber?: string
  createdAt?: number | string
}

/** Sunday of this week, Monday-based (poAkhirMinggu, :13932). */
export function akhirMingguMkt(hari: string): string {
  const d = new Date(`${hari}T00:00:00`)
  d.setDate(d.getDate() + (7 - ((d.getDay() + 6) % 7) - 1))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Digits of a typed price, "1.250.000" → 1250000 (poBacaRp). */
export const angkaRpMkt = (s: string) => Number.parseInt(String(s ?? '').replace(/\D/g, ''), 10) || 0

/** Re-format while typing: thousands with dots, at most 15 digits (poFmtRp). */
export function formatRpKetikMkt(s: string): string {
  const d = String(s ?? '').replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 15)
  return d ? (+d).toLocaleString('id-ID') : ''
}

/**
 * Rows → the batch body (poKirimKeBD, :14127). Rows without a name are
 * skipped; the event name rides in the note so purchasing knows the event.
 * `by` stays empty: it is a BD `people` id Marketing does not know — the
 * name goes as text in byName/input.
 */
export function itemPoMkt(baris: BarisPoMkt[], f: { needBy: string, div: string, event: string, nama: string }) {
  const out: Record<string, unknown>[] = []
  for (const b of baris) {
    const nama = b.item.trim()
    if (!nama) continue
    const alasan = b.note.trim()
    out.push({
      item: nama,
      qty: +b.qty || 1,
      unit: b.unit.trim() || 'Unit',
      amount: angkaRpMkt(b.amount),
      needBy: f.needBy, div: f.div, status: 'Diajukan', vendor: '', prId: null,
      by: '', byName: f.nama || 'Marketing', input: f.nama || 'Marketing', sumber: 'Marketing',
      note: alasan + (f.event ? `${alasan ? ' · ' : ''}Event: ${f.event}` : ''),
    })
  }
  return out
}

/** Only what Marketing sent, newest first (poGambarDaftar, :14086). */
export const poMarketingMkt = (po: PoBdMkt[]) =>
  po.filter(p => p && String(p.sumber ?? '') === 'Marketing').slice().sort((a, b) => (+(b.createdAt ?? 0) || 0) - (+(a.createdAt ?? 0) || 0))

/**
 * Status colour by meaning (poChipStatus, :14076): refused red, done green,
 * still waiting amber; an UNKNOWN status is still drawn, never dropped.
 */
export function warnaStatusPoMkt(s?: string): 'error' | 'success' | 'warning' | 'neutral' {
  const l = String(s ?? '').trim().toLowerCase()
  if (/tolak|reject|batal|cancel/.test(l)) return 'error'
  if (/setuju|approve|terima|selesai|done|beli|terbeli/.test(l)) return 'success'
  if (/ajukan|menunggu|pending|proses/.test(l)) return 'warning'
  return 'neutral'
}

// ---------------------------------------------------------------- katalog

export interface SlideKatalogMkt {
  id: string
  judul?: string
  sub?: string
  desc?: string
  key?: string
  name?: string
  at?: string
  by?: string
  /** Presentation this slide belongs to (absent = the first one, "Katalog Venue"). */
  pres?: string
  /** That presentation's title, repeated on each of its slides. */
  presJudul?: string
  /** Absent = 'gambar' when there is a picture, else 'teks'. */
  jenis?: JenisSlideMkt
  /** Pictures of a galeri slide. */
  foto?: FotoKatalogMkt[]
  /** Table of a tabel slide. */
  tabel?: TabelKatalogMkt
  /** Free design of a kanvas slide (katalog-kanvas.ts). */
  kanvas?: KanvasKatalog
}

export const MAKS_GAMBAR_KATALOG_MKT = 8 * 1024 * 1024

/** An image by its file name — the server keeps no mime type (fotoKah, :8804). */
export const fotoKahMkt = (nama: string) => /\.(png|jpe?g|gif|webp|bmp|avif)$/i.test(String(nama ?? ''))

/** Upload gate (katUpload, :8898): images only, 8 MB. null = fine. */
export function cekGambarKatalogMkt(nama: string, ukuran: number): { judul: string, isi: string } | null {
  if (!fotoKahMkt(nama)) return { judul: 'Harus gambar', isi: `${nama} bukan file gambar.` }
  if (ukuran > MAKS_GAMBAR_KATALOG_MKT) return { judul: 'File terlalu besar', isi: `${nama} lebih dari 8MB.` }
  return null
}

/** Title guessed from the file name, so 20 uploads are not 20 "Belum ada judul" (:8909). */
export const tebakJudulMkt = (nama: string) => String(nama ?? '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()

/** Swap with the neighbour; out of range = unchanged (katGeser, :8986). */
export function geserSlideMkt<T>(arr: T[], i: number, arah: -1 | 1): T[] {
  const j = i + arah
  if (i < 0 || i >= arr.length || j < 0 || j >= arr.length) return arr
  const out = arr.slice()
  const t = out[i]!
  out[i] = out[j]!
  out[j] = t
  return out
}

/** Slide index that wraps both ways (katKe, :9038). */
export const indeksSlideMkt = (i: number, n: number) => (n ? ((i % n) + n) % n : 0)

// ----------------------------------------------- katalog: several presentations
// The `katalog` document stays ONE flat list of slides (the old Office still
// reads it as such). A slide names its presentation with `pres` + `presJudul`;
// slides without one belong to the first presentation, "Katalog Venue". The
// order of the list is the order of the slides inside each presentation, and a
// presentation sits where its first slide sits.

export const PRES_UTAMA_MKT = 'utama'
export const JUDUL_PRES_UTAMA_MKT = 'Katalog Venue'

export type JenisSlideMkt = 'gambar' | 'galeri' | 'tabel' | 'teks' | 'kanvas'

/** A slide's own picture list (galeri) or the single picture of an image slide. */
export interface FotoKatalogMkt { key: string, name?: string }

/** A table slide: head row and body rows, as pasted from a spreadsheet. */
export interface TabelKatalogMkt { kepala: string[], baris: string[][] }

export interface PresentasiMkt {
  id: string
  judul: string
  slides: SlideKatalogMkt[]
  /** The first picture of the presentation, for its card. */
  sampul?: string
}

export const presDariSlideMkt = (s: SlideKatalogMkt) => s.pres || PRES_UTAMA_MKT

export function jenisSlideMkt(s: SlideKatalogMkt): JenisSlideMkt {
  if (s.jenis) return s.jenis
  return s.key ? 'gambar' : 'teks'
}

/** Every picture a slide shows, in order (image slide: its one picture). */
export function fotoSlideMkt(s: SlideKatalogMkt): FotoKatalogMkt[] {
  const j = jenisSlideMkt(s)
  if (j === 'galeri') return (s.foto ?? []).filter(f => f?.key)
  if (j === 'gambar' && s.key) return [{ key: s.key, name: s.name }]
  if (j === 'kanvas') {
    const k = sampulKanvas(s.kanvas)
    return k ? [{ key: k }] : []
  }
  return []
}

/** The presentations of the flat list, in order of first appearance. */
export function kelompokPresentasiMkt(slides: SlideKatalogMkt[]): PresentasiMkt[] {
  const peta = new Map<string, PresentasiMkt>()
  for (const s of slides) {
    const id = presDariSlideMkt(s)
    let p = peta.get(id)
    if (!p) {
      p = { id, judul: s.presJudul || (id === PRES_UTAMA_MKT ? JUDUL_PRES_UTAMA_MKT : 'Presentasi'), slides: [] }
      peta.set(id, p)
    }
    p.slides.push(s)
    if (!p.sampul) p.sampul = fotoSlideMkt(s)[0]?.key
  }
  return [...peta.values()]
}

/**
 * Move one slide up/down among the slides of ITS presentation (the neighbour
 * of the same `pres`, wherever it sits in the flat list). Unknown id or no
 * neighbour = unchanged.
 */
export function geserDalamPresMkt(arr: SlideKatalogMkt[], id: string, arah: -1 | 1): SlideKatalogMkt[] {
  const i = arr.findIndex(s => s.id === id)
  if (i < 0) return arr
  const pres = presDariSlideMkt(arr[i]!)
  let j = i + arah
  while (j >= 0 && j < arr.length && presDariSlideMkt(arr[j]!) !== pres) j += arah
  if (j < 0 || j >= arr.length) return arr
  const out = arr.slice()
  out[i] = arr[j]!
  out[j] = arr[i]!
  return out
}

/**
 * Drag & drop: move slide `id` to where slide `keId` sits, inside the same
 * presentation. Slides of other presentations keep their slots in the flat
 * array; only this presentation's slots are refilled in the new order.
 */
export function pindahDalamPresMkt(arr: SlideKatalogMkt[], id: string, keId: string): SlideKatalogMkt[] {
  const s = arr.find(x => x.id === id)
  const t = arr.find(x => x.id === keId)
  if (!s || !t || id === keId) return arr
  const pres = presDariSlideMkt(s)
  if (presDariSlideMkt(t) !== pres) return arr
  const urut = arr.filter(x => presDariSlideMkt(x) === pres)
  const dari = urut.findIndex(x => x.id === id)
  const ke = urut.findIndex(x => x.id === keId)
  urut.splice(ke, 0, ...urut.splice(dari, 1))
  let n = 0
  return arr.map(x => (presDariSlideMkt(x) === pres ? urut[n++]! : x))
}

/**
 * Cells copied from Google Sheets / Excel arrive as tab-separated lines; a CSV
 * line is accepted too. The first non-empty line is the head row. Empty rows
 * are dropped and every row is padded to the widest one.
 */
export function bacaTabelTempelMkt(teks: string): TabelKatalogMkt {
  const baris = String(teks ?? '').replace(/\r\n?/g, '\n').split('\n')
    .map(l => (l.includes('\t') ? l.split('\t') : l.split(/[,;]/)).map(c => c.trim()))
    .filter(r => r.some(c => c !== ''))
  const lebar = Math.max(0, ...baris.map(r => r.length))
  const rata = baris.map(r => [...r, ...Array.from({ length: lebar - r.length }, () => '')])
  return { kepala: rata[0] ?? [], baris: rata.slice(1) }
}

/** The table back as tab-separated text, for editing in a text box. */
export const tabelKeTeksMkt = (t?: TabelKatalogMkt | null) =>
  t ? [t.kepala, ...t.baris].map(r => r.join('\t')).join('\n') : ''

/** The "Layout & Posisi Meja" template: a cover and one photo slide per layout. */
export function templateLayoutMejaMkt(pres: string, buat: (isi: Partial<SlideKatalogMkt>) => SlideKatalogMkt): SlideKatalogMkt[] {
  const presJudul = 'Layout & Posisi Meja'
  return [
    buat({ pres, presJudul, jenis: 'teks', judul: 'Layout & Posisi Meja', sub: 'Pilihan susunan meja untuk acara Anda', desc: '' }),
    buat({ pres, presJudul, jenis: 'galeri', judul: 'Clear Area', sub: 'Area kosong tanpa meja', desc: 'Kapasitas berdiri: …', foto: [] }),
    buat({ pres, presJudul, jenis: 'galeri', judul: 'U Shape', sub: 'Meja berbentuk huruf U', desc: 'Kapasitas: … pax', foto: [] }),
    buat({ pres, presJudul, jenis: 'galeri', judul: 'Teater Seating', sub: 'Kursi berbaris menghadap panggung', desc: 'Kapasitas: … pax', foto: [] }),
    buat({ pres, presJudul, jenis: 'galeri', judul: 'Table Setting', sub: 'Meja lengkap dengan taplak & perlengkapan', desc: 'Perlengkapan: taplak, …', foto: [] }),
  ]
}
