// Event › event detail briefing (owner request, Dec 2026): the "DETAIL EVENT -
// BRIEFING DOCUMENT" papers Hengky writes by hand (DJ IBOT, Riau Barber Fest)
// become sections E.1–E.10 saved in the event's detail document under
// `briefing`. Deliberately lighter than Marketing's D.1–D.11.
//
// Pure functions + types only, so pages and the Overview share one count.

/** Free / Berbayar, picked when the event is created (required, empty by default). */
export const BAYAR_EVENT = [
  { v: 'free', t: 'Free', d: 'Tamu masuk tanpa tiket. Modul Ticketing tidak dipakai; paket atau voucher F&B tetap bisa dicatat di briefing.' },
  { v: 'berbayar', t: 'Berbayar', d: 'Tamu membeli tiket. Modul Ticketing otomatis aktif untuk mengatur kelas tiket, penjualan, dan check-in.' },
] as const
export type BayarEvent = '' | 'free' | 'berbayar'
export const BAYAR_KOSONG = 'Selama belum dipilih, tidak jelas apakah acara ini menjual tiket, dan Finance tidak bisa membedakannya.'

/** Free/Berbayar of a saved event. Rows made before the choice existed read from `is_ticketed`. */
export function bayarEvent(e?: Record<string, unknown> | null): 'free' | 'berbayar' {
  const v = String(e?.bayar ?? '')
  if (v === 'free' || v === 'berbayar') return v
  return e?.is_ticketed ? 'berbayar' : 'free'
}

export const BENTUK_KERJASAMA = [
  { v: 'bagihasil', t: 'Bagi hasil (%)' },
  { v: 'sewa', t: 'Sewa tempat' },
  { v: 'minspend', t: 'Minimum spend F&B' },
  { v: 'lainnya', t: 'Lainnya' },
] as const

export interface KategoriBrief { nama: string, area: string, paket: string, harga: number, free: boolean, kuota: string }
export interface MakananBrief { kategori: string, menu: string }
export interface PaketBrief { nama: string, pax: string, jam: string, lokasi: string, makanan: MakananBrief[], minuman: string, catatan: string }
export interface BoothBrief { area: string, booth: string, pic: string, manPower: string, posisi: string, kebutuhan: string }
export interface BerkasBrief { key: string, name: string, ket: string }
export interface FlowBrief { jalur: string, langkah: string }
export interface KontakBrief { peran: string, nama: string, wa: string }

export interface BriefingEvent {
  penyelenggara: '' | 'internal' | 'kerjasama'
  pax: string
  mitra: { nama: string, pic: string, wa: string, pegang: string, bentuk: string, persen: number, nominal: number, catatan: string }
  kategori: KategoriBrief[]
  catatanKategori: string
  /** Poin penting (Marketing's highlight): the few things everyone must know. */
  poinPenting: string
  paket: PaketBrief[]
  posterMenu: BerkasBrief[]
  booth: BoothBrief[]
  ruangArtis: string
  /** Layout pictures, uploaded instead of typed (owner request, Dec 2026). */
  layoutImgs: BerkasBrief[]
  catatanLayout: string
  flow: FlowBrief[]
  flowRingkas: string
  kontak: KontakBrief[]
  warnaGelang: string
  /** Wristband pictures, each captioned with its category. */
  gelangImgs: BerkasBrief[]
  aturan: string
}

/** The entry rules from the DJ IBOT paper — the starting text of E.10, editable. */
export const ATURAN_BAWAAN = [
  'Wajib punya tiket atau gelang resmi. Tanpa tiket tidak boleh masuk; tiket hilang wajib membeli kembali.',
  'Satu tiket hanya berlaku untuk satu orang.',
  'Tiket harus ditunjukkan di pintu masuk dan saat registrasi.',
  'Tiket tidak boleh dipindahtangankan tanpa izin panitia.',
  'Tidak boleh membawa makanan/minuman dari luar.',
  'Dilarang membawa minuman beralkohol ke dalam venue.',
  'Dilarang membawa senjata tajam atau barang berbahaya.',
  'Ikuti jalur masuk sesuai kategori tiket.',
  'Snack/makanan hanya diberikan sesuai hak kategori tiket.',
  'Duduk sesuai nomor kursi di tiket, dilarang pindah kursi.',
  'Hormati tamu lain dan patuhi arahan panitia.',
  'Tidak boleh membuat keributan atau merusak properti venue.',
  'Anak di bawah umur wajib didampingi orang dewasa.',
  'Panitia berhak menolak tamu yang tidak mengikuti aturan.',
].join('\n')

export const kategoriKosong = (): KategoriBrief => ({ nama: '', area: '', paket: '', harga: 0, free: false, kuota: '' })
export const paketKosong = (): PaketBrief => ({ nama: '', pax: '', jam: '', lokasi: '', makanan: [{ kategori: '', menu: '' }], minuman: '', catatan: '' })
export const boothKosong = (): BoothBrief => ({ area: '', booth: '', pic: '', manPower: '', posisi: '', kebutuhan: '' })
export const flowKosong = (): FlowBrief => ({ jalur: '', langkah: '' })
export const kontakKosong = (): KontakBrief => ({ peran: '', nama: '', wa: '' })

const s = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v))
const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0)
const daftar = <T>(v: unknown, f: (x: Record<string, unknown>) => T): T[] =>
  Array.isArray(v) ? v.filter(x => x && typeof x === 'object').map(x => f(x as Record<string, unknown>)) : []

const berkas = (v: unknown): BerkasBrief[] =>
  daftar(v, x => ({ key: s(x.key), name: s(x.name), ket: s(x.ket) })).filter(x => x.key)

/** Read a stored briefing defensively: missing keys get their empty value. */
export function bacaBriefing(raw: unknown): BriefingEvent {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const m = (b.mitra && typeof b.mitra === 'object' ? b.mitra : {}) as Record<string, unknown>
  const p = s(b.penyelenggara)
  return {
    penyelenggara: p === 'internal' || p === 'kerjasama' ? p : '',
    pax: s(b.pax),
    mitra: { nama: s(m.nama), pic: s(m.pic), wa: s(m.wa), pegang: s(m.pegang), bentuk: s(m.bentuk), persen: n(m.persen), nominal: n(m.nominal), catatan: s(m.catatan) },
    kategori: daftar(b.kategori, x => ({ nama: s(x.nama), area: s(x.area), paket: s(x.paket), harga: n(x.harga), free: !!x.free, kuota: s(x.kuota) })),
    catatanKategori: s(b.catatanKategori),
    poinPenting: s(b.poinPenting),
    paket: daftar(b.paket, x => ({
      nama: s(x.nama), pax: s(x.pax), jam: s(x.jam), lokasi: s(x.lokasi),
      makanan: daftar(x.makanan, y => ({ kategori: s(y.kategori), menu: s(y.menu) })),
      minuman: s(x.minuman), catatan: s(x.catatan),
    })),
    posterMenu: berkas(b.posterMenu),
    booth: daftar(b.booth, x => ({ area: s(x.area), booth: s(x.booth), pic: s(x.pic), manPower: s(x.manPower), posisi: s(x.posisi), kebutuhan: s(x.kebutuhan) })),
    ruangArtis: s(b.ruangArtis),
    layoutImgs: berkas(b.layoutImgs),
    catatanLayout: s(b.catatanLayout),
    flow: daftar(b.flow, x => ({ jalur: s(x.jalur), langkah: s(x.langkah) })),
    flowRingkas: s(b.flowRingkas),
    kontak: daftar(b.kontak, x => ({ peran: s(x.peran), nama: s(x.nama), wa: s(x.wa) })),
    warnaGelang: s(b.warnaGelang),
    gelangImgs: berkas(b.gelangImgs),
    aturan: b.aturan == null ? ATURAN_BAWAAN : s(b.aturan),
  }
}

/** Multi-line text → trimmed non-empty lines (steps, drinks, rules). */
export const baris = (t: string) => t.split('\n').map(x => x.trim()).filter(Boolean)

export type TabBrief = 'briefing' | 'harih'
export interface SeksiBrief { id: string, n: string, title: string, tab: TabBrief, ikon: string }

/**
 * E.2 only shows for a partnership event. Tickets, F&B packages and the entry
 * flow are one section (owner request, Dec 2026: "biar ga boros").
 */
export function seksiBriefing(b: BriefingEvent): SeksiBrief[] {
  return [
    { id: 'dasar', n: 'E.1', title: 'Informasi Dasar & Poin Penting', tab: 'briefing', ikon: 'i-lucide-info' },
    ...(b.penyelenggara === 'kerjasama' ? [{ id: 'mitra', n: 'E.2', title: 'Mitra Kerjasama', tab: 'briefing' as const, ikon: 'i-lucide-handshake' }] : []),
    { id: 'tiket', n: 'E.3', title: 'Kategori, Paket F&B & Flow Masuk', tab: 'briefing', ikon: 'i-lucide-tags' },
    { id: 'booth', n: 'E.4', title: 'Persiapan Area & Booth', tab: 'harih', ikon: 'i-lucide-store' },
    { id: 'layout', n: 'E.5', title: 'Layout & Seating Plan', tab: 'harih', ikon: 'i-lucide-layout-grid' },
    { id: 'rundown', n: 'E.6', title: 'Rundown', tab: 'harih', ikon: 'i-lucide-list-ordered' },
    { id: 'kontak', n: 'E.7', title: 'Kontak Penting', tab: 'harih', ikon: 'i-lucide-phone' },
    { id: 'aturan', n: 'E.8', title: 'Gelang & Aturan Masuk', tab: 'harih', ikon: 'i-lucide-shield-check' },
  ]
}

const ada = (v: unknown) => (typeof v === 'number' ? v > 0 : String(v ?? '').trim() !== '')

/** Count filled boxes per row; an empty list still counts as one row to fill. */
function hitungBaris<T>(rows: T[], cek: ((r: T) => boolean)[]): { isi: number, total: number } {
  if (!rows.length) return { isi: 0, total: cek.length }
  let isi = 0
  for (const r of rows) for (const c of cek) if (c(r)) isi++
  return { isi, total: rows.length * cek.length }
}

/**
 * Filled / total per section (the Ringkasan Pengisian chips). E.1 reads the
 * event row (date, time, venue, PIC) plus the briefing's pax and organizer.
 */
export function progresBriefing(id: string, b: BriefingEvent, acara: Record<string, unknown>, rundown: { time?: string, activity?: string }[]): { isi: number, total: number } {
  switch (id) {
    case 'dasar': {
      const cek = [acara.start_datetime, acara.end_datetime, acara.venue, acara.pic, b.pax, b.penyelenggara, b.poinPenting]
      return { isi: cek.filter(ada).length, total: cek.length }
    }
    case 'mitra': {
      const m = b.mitra
      const cek = [m.nama, m.pic, m.wa, m.pegang, m.bentuk]
      if (m.bentuk === 'bagihasil') cek.push(m.persen)
      else if (m.bentuk === 'sewa' || m.bentuk === 'minspend') cek.push(m.nominal)
      return { isi: cek.filter(ada).length, total: cek.length }
    }
    case 'tiket': {
      const k = hitungBaris(b.kategori, [r => ada(r.nama), r => ada(r.area), r => ada(r.paket), r => r.free || r.harga > 0, r => ada(r.kuota)])
      // Packages are optional (a free event may serve none); counted only when added.
      const p = b.paket.length
        ? hitungBaris(b.paket, [r => ada(r.nama), r => ada(r.pax), r => ada(r.jam), r => ada(r.lokasi), r => r.makanan.some(x => ada(x.menu)) || ada(r.minuman)])
        : { isi: 0, total: 0 }
      const f = hitungBaris(b.flow, [r => ada(r.jalur), r => ada(r.langkah)])
      return { isi: k.isi + p.isi + f.isi, total: k.total + p.total + f.total }
    }
    case 'booth':
      return hitungBaris(b.booth, [r => ada(r.area), r => ada(r.booth), r => ada(r.pic), r => ada(r.manPower), r => ada(r.posisi), r => ada(r.kebutuhan)])
    case 'layout': {
      const cek = [b.layoutImgs.length, b.catatanLayout]
      return { isi: cek.filter(ada).length, total: cek.length }
    }
    case 'rundown':
      return hitungBaris(rundown, [r => ada(r.time), r => ada(r.activity)])
    case 'kontak':
      return hitungBaris(b.kontak, [r => ada(r.peran), r => ada(r.nama)])
    case 'aturan': {
      const cek = [b.warnaGelang || b.gelangImgs.length, b.aturan]
      return { isi: cek.filter(ada).length, total: cek.length }
    }
    default:
      return { isi: 0, total: 0 }
  }
}
