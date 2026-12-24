// The ticketed event's seat map: types of GET /event/events/{id}/seat-map and
// the rules the screen derives from it (a table's state, what a search matches).

export type StatusKursi = 'free' | 'unpaid' | 'paid' | 'checked_in' | 'locked' | 'online'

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
export interface BookingDenah {
  id: string
  name: string
  phone: string
  status: string
  total: number
  channel: string
  ticket_only: boolean
  due_at: string | null
  method: string
  standing: number
}
export interface KelasDenah { id: string, name: string, price: number, seated: boolean, total: number, free: number }
export interface TemplatDenah { id: string, name: string, created: string | null, by: string, seats: number, tables: number, floors: string[], builtin: boolean }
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
export interface OrderLoket { id: string, total: number, payment_status: string }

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
  free: { label: 'Kosong', tanda: '', isi: 'fill-meja-kosong stroke-meja-kosong-line', tulis: 'fill-meja-kosong-ink' },
  unpaid: { label: 'Belum bayar', tanda: '!', isi: 'fill-meja-pending stroke-meja-pending', tulis: 'fill-meja-pending-ink' },
  paid: { label: 'Lunas', tanda: '', isi: 'fill-meja-confirmed stroke-meja-confirmed-line', tulis: 'fill-white' },
  checked_in: { label: 'Sudah datang', tanda: '✓', isi: 'fill-meja-datang stroke-meja-datang', tulis: 'fill-white' },
  locked: { label: 'Dikunci panitia', tanda: '×', isi: 'fill-meja-lain stroke-meja-lain', tulis: 'fill-white' },
  online: { label: 'Dipesan online', tanda: '…', isi: 'fill-meja-sharing stroke-meja-sharing', tulis: 'fill-white' },
}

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
  status: string
  total: number
  channel: string
  method: string
  ticket_only: boolean
  due_at: string | null
  standing: number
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
    refunded: JumlahRekap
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
