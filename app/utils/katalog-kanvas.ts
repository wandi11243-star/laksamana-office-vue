/**
 * Katalog "desain bebas" slides (owner request, Dec 2026): a Canva-like 16:9
 * canvas of text boxes, pictures and shapes the marketing team places freely.
 *
 * Geometry is stored in percent of the canvas (x, y, w, h: 0–100) and text
 * size in thousandths of the canvas width, so one slide renders the same on a
 * thumbnail, the editor and a full-screen projector. Pictures are ordinary
 * marketing files (`key`); the API keeps every `key` found in the katalog
 * document alive, so nothing extra is needed server-side.
 */

export type TipeElemen = 'teks' | 'gambar' | 'kotak' | 'lingkaran' | 'garis'
export type FontKanvas = 'display' | 'sans' | 'serif'
export type RataKanvas = 'left' | 'center' | 'right'

export interface ElemenKanvas {
  id: string
  tipe: TipeElemen
  x: number
  y: number
  w: number
  h: number
  /** Degrees, clockwise. */
  rot?: number
  /** 0–1. */
  opa?: number
  // ---- teks
  teks?: string
  /** Font size in thousandths of the canvas width (40 = 4% of the width). */
  ukuran?: number
  warna?: string
  tebal?: boolean
  miring?: boolean
  garisBawah?: boolean
  rata?: RataKanvas
  font?: FontKanvas
  /** Line height multiplier. */
  spasi?: number
  /** Letter spacing in em. */
  jarak?: number
  kapital?: boolean
  /** Text box background (empty = transparent). */
  latar?: string
  // ---- gambar
  key?: string
  name?: string
  pas?: 'cover' | 'contain'
  // ---- kotak / lingkaran / garis + gambar corners
  isi?: string
  /** Corner radius in thousandths of the canvas width. */
  sudut?: number
  /** Border width in thousandths of the canvas width, colour in `tepi`. */
  tebalTepi?: number
  tepi?: string
}

export interface KanvasKatalog {
  latar: string
  /** Optional background picture, cover-fitted under every element. */
  latarKey?: string
  elemen: ElemenKanvas[]
}

/** Swatches offered in the editor: the Laksamana gold family plus neutrals. Any hex is still accepted. */
export const PALET_KANVAS = [
  '#ffffff', '#f5f1e8', '#e7dcc3', '#c9a961', '#85600f', '#5a3f08',
  '#1c1917', '#44403c', '#78716c', '#d6d3d1', '#0f172a', '#1e3a5f',
  '#14532d', '#7f1d1d', '#be123c', '#ea580c', '#0e7490', '#6d28d9',
]

export const FONT_KANVAS: { value: FontKanvas, label: string, css: string }[] = [
  { value: 'display', label: 'Plus Jakarta Sans', css: 'var(--font-display, "Plus Jakarta Sans"), sans-serif' },
  { value: 'sans', label: 'Sans', css: 'var(--font-sans, ui-sans-serif), system-ui, sans-serif' },
  { value: 'serif', label: 'Serif elegan', css: 'Georgia, "Times New Roman", serif' },
]
export const cssFontKanvas = (f?: FontKanvas) => (FONT_KANVAS.find(x => x.value === f) ?? FONT_KANVAS[0]!).css

export const idElemen = () => `el${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

const teks = (isi: Partial<ElemenKanvas>): ElemenKanvas => ({
  id: idElemen(), tipe: 'teks', x: 10, y: 40, w: 80, h: 14, teks: 'Teks', ukuran: 40, warna: '#1c1917', rata: 'center', font: 'display', ...isi,
})
const gambar = (isi: Partial<ElemenKanvas>): ElemenKanvas => ({ id: idElemen(), tipe: 'gambar', x: 0, y: 0, w: 50, h: 100, pas: 'cover', ...isi })
const kotak = (isi: Partial<ElemenKanvas>): ElemenKanvas => ({ id: idElemen(), tipe: 'kotak', x: 0, y: 0, w: 20, h: 20, isi: '#c9a961', ...isi })

/** New elements dropped from the toolbar, centred-ish so they are easy to find. */
export const elemenBaru = {
  judul: () => teks({ teks: 'Tambahkan judul', ukuran: 56, tebal: true, y: 36, h: 16 }),
  subjudul: () => teks({ teks: 'Tambahkan subjudul', ukuran: 30, warna: '#85600f', y: 50, h: 10 }),
  isi: () => teks({ teks: 'Tambahkan isi teks di sini', ukuran: 20, font: 'sans', y: 60, h: 14, rata: 'left', x: 20, w: 60, spasi: 1.4 }),
  gambar: (key?: string, name?: string) => gambar({ key, name, x: 30, y: 22, w: 40, h: 56 }),
  kotak: () => kotak({ x: 40, y: 35, w: 20, h: 30, sudut: 0 }),
  kotakBulat: () => kotak({ x: 40, y: 35, w: 20, h: 30, sudut: 30 }),
  lingkaran: (): ElemenKanvas => ({ id: idElemen(), tipe: 'lingkaran', x: 42, y: 32, w: 16, h: 28.4, isi: '#c9a961' }),
  garis: (): ElemenKanvas => ({ id: idElemen(), tipe: 'garis', x: 30, y: 49.5, w: 40, h: 1, isi: '#85600f' }),
}

export interface TemplateKanvas { id: string, label: string, buat: () => KanvasKatalog }

/** Starting layouts for a new design slide; picture boxes start empty ("klik untuk pilih gambar"). */
export const TEMPLATE_KANVAS: TemplateKanvas[] = [
  { id: 'kosong', label: 'Kosong', buat: () => ({ latar: '#ffffff', elemen: [] }) },
  {
    id: 'sampul', label: 'Sampul', buat: () => ({ latar: '#1c1917', elemen: [
      gambar({ x: 0, y: 0, w: 100, h: 100, opa: 0.55 }),
      teks({ teks: 'LAKSAMANA MUDA', ukuran: 22, warna: '#c9a961', jarak: 0.3, y: 30, h: 8 }),
      teks({ teks: 'Judul Presentasi', ukuran: 72, tebal: true, warna: '#ffffff', y: 40, h: 18 }),
      kotak({ x: 45, y: 60, w: 10, h: 0.8, isi: '#c9a961' }),
      teks({ teks: 'Subjudul atau tagline singkat', ukuran: 26, warna: '#f5f1e8', font: 'serif', miring: true, y: 64, h: 9 }),
    ] }),
  },
  {
    id: 'kiri', label: 'Gambar kiri, teks kanan', buat: () => ({ latar: '#f5f1e8', elemen: [
      gambar({ x: 0, y: 0, w: 50, h: 100 }),
      teks({ teks: 'Judul Ruangan', ukuran: 50, tebal: true, rata: 'left', x: 56, y: 22, w: 38, h: 14 }),
      kotak({ x: 56, y: 38, w: 8, h: 0.8, isi: '#85600f' }),
      teks({ teks: 'Kapasitas hingga 150 tamu\nFull AC · Sound system · Proyektor', ukuran: 20, font: 'sans', rata: 'left', x: 56, y: 43, w: 38, h: 30, spasi: 1.5, warna: '#44403c' }),
    ] }),
  },
  {
    id: 'kanan', label: 'Teks kiri, gambar kanan', buat: () => ({ latar: '#ffffff', elemen: [
      gambar({ x: 50, y: 0, w: 50, h: 100 }),
      teks({ teks: 'Judul Paket', ukuran: 50, tebal: true, rata: 'left', x: 6, y: 22, w: 38, h: 14 }),
      teks({ teks: 'Mulai Rp 150.000 / pax', ukuran: 28, warna: '#85600f', rata: 'left', x: 6, y: 37, w: 38, h: 9 }),
      teks({ teks: 'Tulis keterangan paket di sini.', ukuran: 20, font: 'sans', rata: 'left', x: 6, y: 50, w: 38, h: 30, spasi: 1.5, warna: '#44403c' }),
    ] }),
  },
  {
    id: 'penuh', label: 'Gambar penuh + judul', buat: () => ({ latar: '#000000', elemen: [
      gambar({ x: 0, y: 0, w: 100, h: 100 }),
      kotak({ x: 0, y: 70, w: 100, h: 30, isi: '#000000', opa: 0.55 }),
      teks({ teks: 'Judul di atas foto', ukuran: 52, tebal: true, warna: '#ffffff', rata: 'left', x: 5, y: 74, w: 90, h: 12 }),
      teks({ teks: 'Keterangan singkat', ukuran: 24, warna: '#e7dcc3', rata: 'left', x: 5, y: 86, w: 90, h: 8 }),
    ] }),
  },
  {
    id: 'tiga', label: 'Tiga foto', buat: () => ({ latar: '#ffffff', elemen: [
      teks({ teks: 'Galeri Venue', ukuran: 46, tebal: true, y: 6, h: 12 }),
      gambar({ x: 4, y: 24, w: 29.3, h: 60, sudut: 12 }),
      gambar({ x: 35.35, y: 24, w: 29.3, h: 60, sudut: 12 }),
      gambar({ x: 66.7, y: 24, w: 29.3, h: 60, sudut: 12 }),
      teks({ teks: 'Indoor · Rooftop · Lounge', ukuran: 20, font: 'sans', warna: '#78716c', y: 87, h: 8 }),
    ] }),
  },
  {
    id: 'harga', label: 'Daftar harga', buat: () => ({ latar: '#1c1917', elemen: [
      teks({ teks: 'Pilihan Paket', ukuran: 50, tebal: true, warna: '#ffffff', y: 8, h: 13 }),
      ...[0, 1, 2].flatMap(i => [
        kotak({ x: 6 + i * 30, y: 28, w: 28, h: 62, isi: '#ffffff', sudut: 16, opa: i === 1 ? 1 : 0.92 }),
        teks({ teks: ['Silver', 'Gold', 'Platinum'][i], ukuran: 30, tebal: true, warna: '#85600f', x: 6 + i * 30, y: 33, w: 28, h: 9 }),
        teks({ teks: 'Rp 000.000', ukuran: 34, tebal: true, x: 6 + i * 30, y: 44, w: 28, h: 10 }),
        teks({ teks: '• Isi paket\n• Isi paket\n• Isi paket', ukuran: 17, font: 'sans', rata: 'left', warna: '#44403c', x: 9 + i * 30, y: 58, w: 22, h: 28, spasi: 1.5 }),
      ]),
    ] }),
  },
]

export const salinKanvas = (k: KanvasKatalog): KanvasKatalog => JSON.parse(JSON.stringify(k))

/** A design slide's canvas, tolerant of an old/blank value. */
export function kanvasDari(v: unknown): KanvasKatalog {
  const k = (v && typeof v === 'object' ? v : {}) as Partial<KanvasKatalog>
  return { latar: typeof k.latar === 'string' ? k.latar : '#ffffff', latarKey: k.latarKey || undefined, elemen: Array.isArray(k.elemen) ? k.elemen.filter(e => e && e.id) : [] }
}

/** First picture of a canvas (background or the first picture box), for the presentation card. */
export const sampulKanvas = (k?: KanvasKatalog) => k?.latarKey || k?.elemen.find(e => e.tipe === 'gambar' && e.key)?.key

/** A title for the slide list: the biggest text on the canvas. */
export function judulKanvas(k: KanvasKatalog): string {
  const t = k.elemen.filter(e => e.tipe === 'teks' && e.teks?.trim()).sort((a, b) => (b.ukuran ?? 0) - (a.ukuran ?? 0))[0]
  return t?.teks?.split('\n')[0]?.trim().slice(0, 80) ?? ''
}

/** Thousandths of the canvas width as a CSS length (the canvas is an inline-size container). */
export const cqw = (n: number) => `${(n / 10).toFixed(3)}cqw`

/** Box style of one element: position, size, rotation, opacity. Text boxes grow with their text. */
export function kotakElemen(e: ElemenKanvas): Record<string, string> {
  return {
    left: `${e.x}%`,
    top: `${e.y}%`,
    width: `${e.w}%`,
    ...(e.tipe === 'teks' ? {} : { height: `${e.h}%` }),
    ...(e.rot ? { transform: `rotate(${e.rot}deg)` } : {}),
    ...(e.opa != null && e.opa < 1 ? { opacity: String(e.opa) } : {}),
  }
}

/** Look of one element's content (text, fill, corners, border). */
export function isiElemen(e: ElemenKanvas): Record<string, string> {
  const tepi: Record<string, string> = e.tebalTepi && e.tepi ? { border: `${cqw(e.tebalTepi)} solid ${e.tepi}` } : {}
  if (e.tipe === 'teks') {
    return {
      fontSize: cqw(e.ukuran ?? 40),
      color: e.warna ?? '#1c1917',
      fontFamily: cssFontKanvas(e.font),
      fontWeight: e.tebal ? '700' : '400',
      fontStyle: e.miring ? 'italic' : 'normal',
      textDecoration: e.garisBawah ? 'underline' : 'none',
      textAlign: e.rata ?? 'center',
      lineHeight: String(e.spasi ?? 1.2),
      letterSpacing: `${e.jarak ?? 0}em`,
      textTransform: e.kapital ? 'uppercase' : 'none',
      whiteSpace: 'pre-wrap',
      overflowWrap: 'break-word',
      ...(e.latar ? { background: e.latar, padding: `${cqw(8)} ${cqw(14)}`, borderRadius: cqw(e.sudut ?? 0) } : {}),
      ...tepi,
    }
  }
  const sudut = e.tipe === 'lingkaran' ? '50%' : cqw(e.sudut ?? 0)
  if (e.tipe === 'gambar') return { borderRadius: sudut, overflow: 'hidden', ...tepi }
  return { background: e.isi ?? '#c9a961', borderRadius: e.tipe === 'garis' ? cqw(4) : sudut, ...tepi }
}

/** An existing picture/text slide as a design, so it can be reworked in the editor. */
export function kanvasDariSlide(s: { judul?: string, sub?: string, desc?: string, key?: string, name?: string }): KanvasKatalog {
  if (s.key) {
    return { latar: '#000000', elemen: [
      gambar({ key: s.key, name: s.name, x: 0, y: 0, w: 100, h: 100 }),
      ...(s.judul || s.sub ? [kotak({ x: 0, y: 72, w: 100, h: 28, isi: '#000000', opa: 0.55 })] : []),
      ...(s.judul ? [teks({ teks: s.judul, ukuran: 46, tebal: true, warna: '#ffffff', rata: 'left', x: 5, y: 75, w: 90, h: 11 })] : []),
      ...(s.sub ? [teks({ teks: s.sub, ukuran: 24, warna: '#e7dcc3', rata: 'left', x: 5, y: 87, w: 90, h: 8 })] : []),
    ] }
  }
  return { latar: '#ffffff', elemen: [
    teks({ teks: s.judul || 'Judul', ukuran: 64, tebal: true, y: 30, h: 16 }),
    ...(s.sub ? [teks({ teks: s.sub, ukuran: 30, warna: '#85600f', y: 48, h: 9 })] : []),
    ...(s.desc ? [teks({ teks: s.desc, ukuran: 20, font: 'sans', warna: '#44403c', x: 20, w: 60, y: 60, h: 20, spasi: 1.5 })] : []),
  ] }
}
