// The ticketed event's seat map: types of GET /event/events/{id}/seat-map and
// the rules the screen derives from it (a table's state, what a search matches).

export type StatusKursi = 'free' | 'unpaid' | 'partial' | 'paid' | 'checked_in' | 'locked' | 'online'

export interface ObjekDenah {
  id: string
  kind: 'seat' | 'table' | 'area'
  shape: string
  label: string
  /** table of a seat; '' for plans drawn before this feature */
  meja: string
  area: string
  floor: string
  x: number
  y: number
  w: number
  h: number
  class_id?: string
  status?: StatusKursi
  order_id?: string
  lock_reason?: string
}
/** A refund asked for, or done (`Approved` on a refunded order). */
export interface RefundTiket { status: string, amount: number, method: string, reason: string }
/** One live ticket of an order, for the e-ticket screen. */
export interface TiketPesanan { id: string, number: string, qr: string, status: string, class: string, seat: string, table: string, floor: string }
export interface BookingDenah {
  id: string
  name: string
  phone: string
  email?: string
  refund?: RefundTiket | null
  status: string
  total: number
  channel: string
  ticket_only: boolean
  due_at: string | null
  method: string
  standing: number
  paid: number
  remaining: number
  payments: PembayaranTiket[]
}
/** One payment received; `void` = recorded wrongly, no longer counted. */
export interface PembayaranTiket { key: string, method: string, amount: number, at: string | null, by: string, void: boolean }
/** What the "money received" sheet shows and sends on WhatsApp. */
export interface BuktiBayar { nama: string, hp: string, dibayar: number, sisa: number }
/** wa.me link to an Indonesian number; '' when there is no usable number. */
export function tautanWa(hp: string, baris: string[]) {
  const nomor = hp.replace(/\D/g, '').replace(/^0/, '62')
  return nomor.length < 9 ? '' : `https://wa.me/${nomor}?text=${encodeURIComponent(baris.join('\n'))}`
}
export interface KelasDenah { id: string, name: string, price: number, seated: boolean, total: number, free: number }
export interface TemplatDenah { id: string, name: string, created: string | null, by: string, seats: number, tables: number, floors: string[], builtin: boolean }
/** What bringing a plan up to the house plan changes; `applied` once it was done. */
export interface PerbaruanDenah { moved: number, added: number, removed: number, removed_tables: string[], version: string, applied: boolean }
export interface DenahTiket {
  /** of the drawing; sent back when the plan is saved */
  version: string
  objects: ObjekDenah[]
  bookings: BookingDenah[]
  classes: KelasDenah[]
  categories: { key: string, name: string, total: number, free: number, price_min: number, price_max: number }[]
  unpaid: { count: number, amount: number }
  /** table reservations sitting on a floor this event sells */
  reservations: { name: string, time: string, table: string, pax: number }[]
}
export interface OrderLoket { id: string, total: number, payment_status: string, payments?: { amount: number, void?: unknown }[] }
/** Rupiah received on an order the server just answered with. */
export const sudahDibayar = (o: OrderLoket) => (o.payments ?? []).reduce((a, p) => a + (p.void ? 0 : p.amount), 0)

/** The API's method keys, the same as Cashier's. */
export const METODE_TIKET = [
  { value: 'qris_bri', label: 'QRIS BRI' },
  { value: 'qris_mandiri', label: 'QRIS Mandiri' },
  { value: 'cash', label: 'Cash' },
  { value: 'transfer_uob', label: 'Transfer UOB' },
  { value: 'edc_bri', label: 'EDC BRI' },
  { value: 'edc_bca', label: 'EDC BCA' },
  { value: 'compliment', label: 'Compliment' },
]

export const STATUS_KURSI: Record<StatusKursi, { label: string, tanda: string, isi: string, tulis: string }> = {
  free: { label: 'Kursi kosong', tanda: '', isi: 'fill-white stroke-meja-kosong-ink', tulis: 'fill-meja-kosong-ink' },
  unpaid: { label: 'Belum bayar', tanda: '!', isi: 'fill-meja-pending stroke-meja-pending', tulis: 'fill-meja-pending-ink' },
  partial: { label: 'DP', tanda: '½', isi: 'fill-brand-teal stroke-moss-dark', tulis: 'fill-white' },
  paid: { label: 'Lunas', tanda: '', isi: 'fill-meja-confirmed stroke-meja-confirmed-line', tulis: 'fill-white' },
  checked_in: { label: 'Sudah datang', tanda: '✓', isi: 'fill-meja-datang stroke-meja-datang', tulis: 'fill-white' },
  locked: { label: 'Dikunci panitia', tanda: '×', isi: 'fill-meja-lain stroke-meja-lain', tulis: 'fill-white' },
  online: { label: 'Dipesan online', tanda: '…', isi: 'fill-meja-sharing stroke-meja-sharing', tulis: 'fill-white' },
}

/** Stage, stairs and the other signs, each in its own colour: fill and text. Tables are wood, chairs white. */
const WARNA_AREA: [RegExp, string, string][] = [
  [/STAGE|PANGGUNG/, 'fill-table-head', 'fill-white'],
  [/VIDEOTRON|LAYAR/, 'fill-lilac-light', 'fill-meja-kosong-ink'],
  [/VOID/, 'fill-steel-light', 'fill-meja-kosong-ink'],
  [/REGULER\s*\+|REGULAR\s*\+/, 'fill-seat-blue', 'fill-meja-kosong-ink'],
  [/REGUL/, 'fill-seat-diamond', 'fill-meja-kosong-ink'],
  [/KURSI/, 'fill-meja-lain', 'fill-white'],
  [/OPERATOR/, 'fill-table-head', 'fill-white'],
  [/PINTU/, 'fill-mint-light', 'fill-meja-kosong-ink'],
  [/TANGGA/, 'fill-brand-orange-light', 'fill-meja-kosong-ink'],
  [/FOH/, 'fill-rose-light', 'fill-meja-kosong-ink'],
]
export function warnaArea(label: string): { isi: string, tulis: string } {
  const [, isi, tulis] = WARNA_AREA.find(([pola]) => pola.test(label.toUpperCase())) ?? [/./, 'fill-sky-light', 'fill-meja-kosong-ink']
  return { isi, tulis }
}

/** Signs as they are painted: the biggest first, so a name or a chair is not hidden under its room. */
export const urutArea = <T extends { w: number, h: number }>(area: T[]) => [...area].sort((a, b) => b.w * b.h - a.w * a.h)
/** `plain` is a background and `chair` a drawn, unnumbered chair: neither carries its name. */
export const bernama = (o: { shape?: string }) => o.shape !== 'plain' && o.shape !== 'chair'

export const kunciMeja = (o: Pick<ObjekDenah, 'floor' | 'meja'>) => `${o.floor}|${o.meja}`

/** A table's colour and caption from its seats: free, partly filled, or full in the colour of its one status. */
export function ringkasMeja(kursi: ObjekDenah[]) {
  const total = kursi.length
  const kosong = kursi.filter(k => k.status === 'free').length
  if (!total) return { total, kosong, keadaan: 'tanpa' as const, teks: '' }
  if (kosong === total) return { total, kosong, keadaan: 'kosong' as const, teks: `${total} kursi` }
  if (kosong) return { total, kosong, keadaan: 'sisa' as const, teks: `sisa ${kosong}/${total}` }
  const satu = kursi.every(k => k.status === kursi[0]!.status) ? kursi[0]!.status! : 'penuh'
  return { total, kosong, keadaan: satu as Exclude<StatusKursi, 'free'> | 'penuh', teks: 'PENUH' }
}

export interface SaringDenah { q: string, kolom: 'semua' | 'meja' | 'kursi' | 'nama' | 'hp', area: string, status: StatusKursi | '' }
export const denahDisaring = (s: SaringDenah) => Boolean(s.q.trim() || s.area || s.status)

const digit = (v: string) => v.replace(/\D/g, '').replace(/^(62|0)/, '')

/** Does this seat match the search and filters? Numbers and tables match whole, names and phones in part. */
export function cocokKursi(k: ObjekDenah, s: SaringDenah, b?: BookingDenah): boolean {
  if (s.area && k.area !== s.area) return false
  if (s.status && k.status !== s.status) return false
  const q = s.q.trim().toLowerCase()
  if (!q) return true
  const uji = {
    meja: () => k.meja.toLowerCase() === q,
    kursi: () => k.label.toLowerCase() === q,
    nama: () => Boolean(b?.name.toLowerCase().includes(q)),
    hp: () => digit(q).length > 2 && digit(b?.phone ?? '').includes(digit(q)),
  }
  return s.kolom === 'semua' ? Object.values(uji).some(f => f()) : uji[s.kolom]()
}

const CELAH = 36

/** A map of one axis that shrinks every stretch with no table or chair in it to at most CELAH. */
function petaSumbu(rentang: [number, number][]) {
  const isi: [number, number][] = []
  for (const [a, b] of [...rentang].sort((x, y) => x[0] - y[0])) {
    const akhir = isi.at(-1)
    if (akhir && a <= akhir[1]) akhir[1] = Math.max(akhir[1], b)
    else isi.push([a, b])
  }
  return (v: number) => {
    let buang = 0
    let ujung = 0
    for (const [a, b] of isi) {
      const celah = a - ujung
      const lebih = Math.max(0, celah - CELAH)
      // inside the gap before this stretch: squeeze in proportion
      if (v < a) return v - buang - (celah > 0 ? lebih * (v - ujung) / celah : 0)
      buang += lebih
      if (v <= b) return v - buang
      ujung = b
    }
    return v - buang - Math.max(0, v - ujung - CELAH)
  }
}

/**
 * One floor as it is shown: a small stage and no wide empty aisles, so the
 * tables come out bigger on screen. Only the drawing; saved positions stay.
 */
export function rapatkanDenah(objek: ObjekDenah[]): ObjekDenah[] {
  // a floor traced with its chairs from the owner's drawing is shown exactly as drawn
  if (objek.some(o => o.shape === 'chair')) return objek
  // small signs (stairs, FOH, the door) keep their size; only rooms and the stage may shrink
  const benda = objek.filter(o => o.kind !== 'area' || o.shape === 'circle' || (o.w <= 320 && o.h <= 340))
  if (!benda.length) return objek
  const x = petaSumbu(benda.map(o => [o.x, o.x + o.w]))
  const y = petaSumbu(benda.map(o => [o.y, o.y + o.h]))
  return objek.map((o) => {
    const b = { ...o, x: x(o.x), y: y(o.y), w: x(o.x + o.w) - x(o.x), h: y(o.y + o.h) - y(o.y) }
    return o.kind === 'area' && o.label.toUpperCase() === 'STAGE'
      ? { ...b, x: b.x + b.w * 0.2, w: b.w * 0.6, h: b.h * 0.45 }
      : b
  })
}

/** Canvas size of one floor, with a margin. */
export function ukuranDenah(objek: ObjekDenah[]) {
  return {
    w: Math.max(320, ...objek.map(o => o.x + o.w + 40)),
    h: Math.max(240, ...objek.map(o => o.y + o.h + 40)),
  }
}

/** One order as the booking sheet and the order list show it. */
export interface PesananTiket {
  id: string
  name: string
  phone: string
  email?: string
  refund?: RefundTiket | null
  status: string
  total: number
  channel: string
  method: string
  ticket_only: boolean
  due_at: string | null
  standing: number
  paid: number
  remaining: number
  payments: PembayaranTiket[]
  seats: { id: string, label: string, floor: string, meja?: string }[]
  /** false = online shop or the old sales form: read only here */
  box_office: boolean
  ref?: string
  created?: string | null
  by?: string
}

export interface BarisRekap {
  order_id: string
  event_id: string
  event: string
  date: string
  at: string
  name: string
  phone: string
  method: string
  amount: number
  tickets: number
  channel: string
  ticket_only: boolean
  by: string
  approver: string
  reason: string
  refunded: boolean
  box_office: boolean
  /** money going back to the guest */
  out: boolean
  key: string
  /** DP, Pelunasan, Lunas or DP hangus */
  kind: string
  cancelled: boolean
  remaining: number
}
export interface JumlahRekap { count: number, tickets: number, amount: number }
export interface RekapTiket {
  summary: {
    total: JumlahRekap
    methods: (JumlahRekap & { key: string })[]
    classes: (JumlahRekap & { key: string })[]
    channels: (JumlahRekap & { key: string })[]
    ticket_only: JumlahRekap
    compliment: JumlahRekap
    refund: JumlahRekap
    net: number
    unpaid: { count: number, amount: number }
    voided: { count: number, amount: number }
  }
  events: { id: string, title: string }[]
  rows: BarisRekap[]
}

export const labelMetode = (m: string) =>
  METODE_TIKET.find(x => x.value === m)?.label ?? (m === 'xendit' ? 'Online (Xendit)' : m || 'Tanpa metode')
export const labelSumber = (c: string) => (c === 'on_the_spot' ? 'On The Spot' : c === 'pesan_dulu' ? 'Pesan dulu' : 'Online / form lama')
export const waktuWib = (s: string) =>
  new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })

/** Points of a diamond table drawn inside its box; its chairs sit at the box corners. */
export const titikWajik = (o: Pick<ObjekDenah, 'x' | 'y' | 'w' | 'h'>) =>
  `${o.x + o.w / 2},${o.y} ${o.x + o.w},${o.y + o.h / 2} ${o.x + o.w / 2},${o.y + o.h} ${o.x},${o.y + o.h / 2}`

type KursiPesanan = PesananTiket['seats'][number]
const namaMeja = (m: string) => (/^\d+$/.test(m) ? `Meja ${m}` : m)
const urutAngka = (a: string, b: string) => a.localeCompare(b, 'id', { numeric: true })

/** An order's seats by floor and table; `meja` is '' for chairs without one. */
export function kelompokKursi(kursi: KursiPesanan[]) {
  const peta = new Map<string, { floor: string, meja: string, nomor: string[] }>()
  for (const k of kursi) {
    const kunci = `${k.floor}|${k.meja ?? ''}`
    const g = peta.get(kunci) ?? { floor: k.floor, meja: k.meja ?? '', nomor: [] }
    g.nomor.push(k.label)
    peta.set(kunci, g)
  }
  return [...peta.values()]
    .map(g => ({ ...g, nama: g.meja ? namaMeja(g.meja) : 'Kursi', nomor: g.nomor.sort(urutAngka) }))
    .sort((a, b) => urutAngka(a.floor, b.floor) || urutAngka(a.meja, b.meja))
}

/** One line for the order list: "Lt.1 · Meja 32 (6), U1 (7) · Lt.2 · Kursi 4, 5". */
export function ringkasKursi(kursi: KursiPesanan[]) {
  const lantai = new Map<string, string[]>()
  for (const g of kelompokKursi(kursi)) {
    const teks = g.meja
      ? `${g.nama} (${g.nomor.length})`
      : g.nomor.length > 4 ? `${g.nomor.length} kursi` : `Kursi ${g.nomor.join(', ')}`
    lantai.set(g.floor, [...(lantai.get(g.floor) ?? []), teks])
  }
  return [...lantai].map(([f, isi]) => `Lt.${f} · ${isi.join(', ')}`).join(' · ')
}
