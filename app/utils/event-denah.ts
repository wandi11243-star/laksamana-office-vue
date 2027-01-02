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
  /** tables only: furniture the crew picked for the 3D view; '' = from the name */
  jenis_meja?: string
  jenis_kursi?: string
  /**
   * A table taken out of use for a while (Ubah denah). Its seats come too, marked
   * the same: they keep their numbers but are not shown, counted or sold.
   * Undefined = an API that does not know the switch.
   */
  nonaktif?: boolean
}
/** The plan as the crew works with it: the seats of a table switched off are left out. */
export const tanpaKursiNonaktif = (objek: ObjekDenah[]) => objek.filter(o => !(o.kind === 'seat' && o.nonaktif))
/** … and for guests and the 3D view, the table itself too. */
export const tanpaNonaktif = (objek: ObjekDenah[]) => objek.filter(o => !o.nonaktif)
/** What comes with a ticket; stored as the two flags `ticket_only` and `open_bill`. */
export const JENIS_PESANAN = [
  { value: 'paket', label: 'Menu Paket', color: 'neutral' as const, icon: 'i-lucide-utensils' },
  { value: 'tiket_saja', label: 'Ticket Only', color: 'warning' as const, icon: 'i-lucide-ticket' },
  { value: 'open_bill', label: 'Open Bill', color: 'info' as const, icon: 'i-lucide-receipt-text' },
  { value: 'voucher_makan', label: 'Voucher Makan', color: 'success' as const, icon: 'i-lucide-utensils-crossed' },
]
export type JenisPesanan = 'paket' | 'tiket_saja' | 'open_bill' | 'voucher_makan'
export const jenisPesanan = (o: { ticket_only?: boolean, open_bill?: boolean, voucher_makan?: boolean }): JenisPesanan =>
  (o.voucher_makan ? 'voucher_makan' : o.open_bill ? 'open_bill' : o.ticket_only ? 'tiket_saja' : 'paket')

/** One line of an order's activity trail, oldest first as the server sends it. */
export interface CatatanPesanan { at: string | null, by: string, action: string, note: string }
const AKSI: Record<string, string> = {
  booked: 'Pesanan dibuat', dp: 'Terima DP', paid: 'Lunas', arrived: 'Tamu masuk', moved: 'Pindah kursi',
  seats_added: 'Kursi ditambah', exchanged: 'Tiket ditukar', contact_corrected: 'Data pesanan diubah', price_corrected: 'Harga diubah', payment_corrected: 'Pembayaran diubah',
  payment_voided: 'Pembayaran dihapus', removed: 'Pesanan dihapus', cancelled: 'Dibatalkan', dp_forfeited: 'Dibatalkan, DP hangus',
  arrival_undone: 'Tamu masuk dibatalkan', left: 'Tamu pulang', came_back: 'Tamu masuk lagi', restored: 'Pesanan dipulihkan', seats_removed: 'Tambahan dibatalkan', places_removed: 'Kursi dihapus',
  refunded: 'Direfund', proof_added: 'Bukti bayar diunggah', proof_removed: 'Bukti bayar dihapus',
}
export const labelAksi = (a: string) => AKSI[a] ?? a
/** The note with method keys (`qris_bri`) written as their names. */
export const isiCatatan = (note: string) => METODE_TIKET.reduce((t, m) => t.replace(new RegExp(`\\b${m.value}\\b`, 'g'), m.label), note)

/** A refund asked for, or done (`Approved` on a refunded order). */
export interface RefundTiket { status: string, amount: number, method: string, reason: string }
/** One live ticket of an order, for the e-ticket screen. */
export interface TiketPesanan { id: string, number: string, qr: string, status: string, class: string, seat: string, table: string, floor: string }
export interface BookingDenah {
  extras?: KursiEkstra[]
  voucher_makan?: boolean
  /** snack voucher numbers given as a bonus, free text */
  voucher?: string
  proofs?: BuktiFile[]
  log?: CatatanPesanan[]
  additions?: TambahanTiket[]
  tickets?: number
  arrived?: number
  left?: number
  id: string
  name: string
  phone: string
  email?: string
  refund?: RefundTiket | null
  status: string
  total: number
  channel: string
  ticket_only: boolean
  open_bill?: boolean
  due_at: string | null
  method: string
  standing: number
  paid: number
  remaining: number
  payments: PembayaranTiket[]
}
/** Seats added to an order later that can still be taken back. */
export interface TambahanTiket { key: string, note: string, amount: number, at: string, by: string }
/** A photo or PDF of a transfer / QRIS slip filed with an order. */
export interface BuktiFile { key: string, name: string, at: string, by: string }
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
/** A promo of one event: cheaper per ticket from a quantity on, or buy `buy` get `free`. */
export interface PromoTiket { id: string, name: string, type: 'bertingkat' | 'gratis', class_ids: string[], active: boolean, tiers: { min: number, price: number }[], buy: number, free: number }
export interface TemplatDenah { id: string, name: string, created: string | null, by: string, seats: number, tables: number, floors: string[], builtin: boolean }
/** What bringing a plan up to the house plan changes; `applied` once it was done. */
export interface PerbaruanDenah { moved: number, added: number, removed: number, removed_tables: string[], version: string, applied: boolean }
export interface DenahTiket {
  /** of the drawing; sent back when the plan is saved */
  version: string
  objects: ObjekDenah[]
  bookings: BookingDenah[]
  classes: KelasDenah[]
  promos?: PromoTiket[]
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
  { value: 'qris_bca', label: 'QRIS BCA' },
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
  partial: { label: 'DP', tanda: '½', isi: 'fill-meja-dp stroke-meja-dp-line', tulis: 'fill-white' },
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

/**
 * A table's name as it fits on the table: on one line at the usual size, or else ("EX 10" on a table of 50 cm) a word a
 * line and smaller. A letter is about half as wide as it is high, two thirds for a short word in capitals.
 */
export function namaDiMeja(o: Pick<ObjekDenah, 'label' | 'w' | 'h'>, huruf: number): { baris: string[], huruf: number } {
  if (o.label.length * huruf * 0.52 <= o.w) return { baris: [o.label], huruf }
  const baris = o.h > o.w ? o.label.split(' ') : [o.label]
  const panjang = Math.max(...baris.map(b => b.length))
  return { baris, huruf: Math.min(huruf, o.w * 0.8 / (panjang * (baris.length > 1 ? 0.66 : 0.52)), o.h * 0.8 / baris.length) }
}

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

/** `penuh` = every seat that is not free, whatever the reason. */
export type SaringStatus = StatusKursi | 'penuh' | ''
export interface SaringDenah { q: string, kolom: 'semua' | 'meja' | 'kursi' | 'nama' | 'hp', area: string, status: SaringStatus }
/** The status bar above the plan: every status, always, because it explains the colours too. */
export const SARING_STATUS: { nilai: SaringStatus, label: string, pendek?: string, warna: string, titik: string, isi: string }[] = [
  { nilai: 'free', label: 'Kosong', warna: 'denah-kosong', titik: 'bg-denah-kosong ring-1 ring-meja-kosong-ink', isi: 'bg-meja-kosong-ink text-white' },
  { nilai: 'penuh', label: 'Penuh', warna: 'denah-penuh', titik: 'bg-denah-penuh', isi: 'bg-denah-penuh text-white' },
  { nilai: 'unpaid', label: STATUS_KURSI.unpaid.label, warna: 'meja-pending', titik: 'bg-meja-pending text-meja-pending-ink', isi: 'bg-meja-pending text-meja-pending-ink' },
  { nilai: 'partial', label: STATUS_KURSI.partial.label, warna: 'meja-dp', titik: 'bg-meja-dp text-white', isi: 'bg-meja-dp text-white' },
  { nilai: 'paid', label: STATUS_KURSI.paid.label, warna: 'meja-confirmed', titik: 'bg-meja-confirmed', isi: 'bg-meja-confirmed-line text-white' },
  { nilai: 'checked_in', label: STATUS_KURSI.checked_in.label, warna: 'meja-datang', titik: 'bg-meja-datang text-white', isi: 'bg-meja-datang text-white' },
  { nilai: 'locked', label: STATUS_KURSI.locked.label, pendek: 'Dikunci', warna: 'meja-lain', titik: 'bg-meja-lain text-white', isi: 'bg-meja-lain text-white' },
  { nilai: 'online', label: STATUS_KURSI.online.label, pendek: 'Online', warna: 'meja-sharing', titik: 'bg-meja-sharing text-white', isi: 'bg-meja-sharing text-white' },
]
export const denahDisaring = (s: SaringDenah) => Boolean(s.q.trim() || s.area || s.status)

const digit = (v: string) => v.replace(/\D/g, '').replace(/^(62|0)/, '')

/** Does this seat match the search and filters? Numbers and tables match whole, names and phones in part. */
export function cocokKursi(k: ObjekDenah, s: SaringDenah, b?: BookingDenah): boolean {
  if (s.area && k.area !== s.area) return false
  if (s.status === 'penuh' ? (k.status ?? 'free') === 'free' : s.status && k.status !== s.status) return false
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

/** empty space left between two neighbouring groups */
const CELAH = 44

/** A table with its chairs moves as one piece; anything else moves alone. */
interface Blok { isi: ObjekDenah[], cx: number, cy: number, w: number, h: number }

function susunBlok(objek: ObjekDenah[]): Blok[] {
  const kelompok = new Map<string, ObjekDenah[]>()
  for (const o of objek) {
    const meja = o.kind === 'table' ? o.label : o.kind === 'seat' ? o.meja : ''
    const kunci = meja ? `meja ${meja}` : o.id
    kelompok.set(kunci, [...(kelompok.get(kunci) ?? []), o])
  }
  return [...kelompok.values()].map((isi) => {
    const x = Math.min(...isi.map(o => o.x))
    const y = Math.min(...isi.map(o => o.y))
    const w = Math.max(...isi.map(o => o.x + o.w)) - x
    const h = Math.max(...isi.map(o => o.y + o.h)) - y
    return { isi, cx: x + w / 2, cy: y + h / 2, w, h }
  })
}

/**
 * Pull the groups together along one axis. Order is kept, groups that were in
 * line stay in line, two that stand side by side never overlap, and nothing
 * moves further apart than it was.
 */
function rapatkanSumbu(blok: Blok[], pusat: 'cx' | 'cy', lebar: 'w' | 'h', lain: 'cx' | 'cy', tinggi: 'w' | 'h') {
  const baris: { asal: number, isi: Blok[] }[] = []
  for (const b of [...blok].sort((p, q) => p[pusat] - q[pusat])) {
    const akhir = baris.at(-1)
    if (akhir && b[pusat] - akhir.asal <= 12) akhir.isi.push(b)
    else baris.push({ asal: b[pusat], isi: [b] })
  }
  const bersisian = (a: Blok, b: Blok) => Math.abs(a[lain] - b[lain]) < (a[tinggi] + b[tinggi]) / 2
  const baru: number[] = []
  baris.forEach((r, i) => {
    let p = i ? baru[i - 1]! + Math.min(r.asal - baris[i - 1]!.asal, CELAH) : Math.max(...r.isi.map(b => b[lebar] / 2)) + CELAH
    for (let j = 0; j < i; j++) {
      for (const a of baris[j]!.isi) {
        for (const b of r.isi) {
          if (bersisian(a, b)) p = Math.max(p, baru[j]! + Math.min(b[pusat] - a[pusat], (a[lebar] + b[lebar]) / 2 + CELAH))
        }
      }
    }
    baru.push(p)
  })
  // applied afterwards: the constraints above read the original positions
  baris.forEach((r, i) => {
    for (const b of r.isi) b[pusat] = baru[i]!
  })
}

/**
 * One floor as it is shown: a small stage and the tables pulled together, so
 * they come out bigger on screen. Only the drawing; saved positions stay.
 */
export function rapatkanDenah(objek: ObjekDenah[]): ObjekDenah[] {
  // a floor traced from the owner's drawing (its chairs or their coloured grounds) is shown exactly as drawn
  if (objek.some(o => o.shape === 'chair' || o.shape === 'plain')) return objek
  const kecil = objek.map(o => (o.kind === 'area' && o.label.toUpperCase() === 'STAGE'
    ? { ...o, x: o.x + o.w * 0.2, w: o.w * 0.6, h: o.h * 0.45 }
    : o))
  // a room drawn around tables would be torn from them: such a plan stays as it is
  const ruang = kecil.filter(o => o.kind === 'area' && kecil.some(t => t.kind === 'table' && t.x > o.x && t.x < o.x + o.w && t.y > o.y && t.y < o.y + o.h))
  if (ruang.length) return kecil
  const blok = susunBlok(kecil)
  const asal = blok.map(b => ({ cx: b.cx, cy: b.cy }))
  rapatkanSumbu(blok, 'cx', 'w', 'cy', 'h')
  rapatkanSumbu(blok, 'cy', 'h', 'cx', 'w')
  const geser = new Map<string, [number, number]>()
  blok.forEach((b, i) => {
    for (const o of b.isi) geser.set(o.id, [b.cx - asal[i]!.cx, b.cy - asal[i]!.cy])
  })
  return kecil.map((o) => {
    const [dx, dy] = geser.get(o.id)!
    return { ...o, x: o.x + dx, y: o.y + dy }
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
/** Places not drawn on the plan: `price` is for all `qty` of them, 0 = free. */
export interface KursiEkstra { line: number, note: string, qty: number, price: number, tier: string, meja: string, floor: string, left?: boolean }
/** Guests of an order who can go home, or come back. */
export interface TamuPulang { seats: { id: string, label: string, meja: string, floor: string }[], standing: number, extras: KursiEkstra[] }
/** Its note, unless that only repeats the table's name. */
export function catatanEkstra(e: KursiEkstra) {
  return [e.meja, `meja ${e.meja}`, namaMeja(e.meja)].some(n => n.toLowerCase() === e.note.toLowerCase()) ? '' : e.note
}
/** "Meja 34 · ekstra 88A"; without a table only its note. */
export function judulEkstra(e: KursiEkstra) {
  return e.meja ? `${namaMeja(e.meja)} · ekstra ${catatanEkstra(e)}`.trim() : `Kursi ekstra ${e.note}`
}
/** The tables of a plan to choose from, each with the class of its chairs. */
export function daftarMeja(objek: ObjekDenah[]) {
  const peta = new Map<string, { value: string, label: string, kelas: string }>()
  for (const k of objek) {
    if (k.kind === 'area' || k.kind === 'table' || !k.meja || peta.has(kunciMeja(k))) continue
    peta.set(kunciMeja(k), { value: kunciMeja(k), label: `${namaMeja(k.meja)} · Lantai ${k.floor}`, kelas: k.class_id ?? '' })
  }
  return [...peta.values()].sort((a, b) => urutAngka(a.label, b.label))
}

/** The extra-chair rows of a form; `harga` null = the class price. */
export interface EkstraIsian { note: string, qty: number | undefined, kelas: string, harga: string | null, meja: string }
/** `meja` = a value of daftarMeja(), '' = no table */
export const ekstraKosong = (meja = '', kelas = ''): EkstraIsian => ({ note: '', qty: undefined, kelas, harga: null, meja })
/** What the server takes, or nothing when no extra chair is asked for. */
export function isiEkstra(e: EkstraIsian, kelas: { id: string, price: number }[], gratis = false) {
  const qty = Math.max(0, Math.floor(Number(e.qty) || 0))
  const c = kelas.find(k => k.id === e.kelas) ?? kelas[0]
  const batas = e.meja.indexOf('|')
  const meja = e.meja.slice(batas + 1)
  return qty && c
    ? { class_id: c.id, qty, price: gratis ? 0 : Number(e.harga ?? c.price) || 0, note: e.note.trim() || (meja && namaMeja(meja)), ...(meja ? { meja, floor: e.meja.slice(0, batas) } : {}) }
    : null
}

export interface PesananTiket {
  extras?: KursiEkstra[]
  voucher_makan?: boolean
  /** normal price of a compliment order; `total` stays 0 there */
  free_value?: number
  /** snack voucher numbers given as a bonus, free text */
  voucher?: string
  proofs?: BuktiFile[]
  /** what each place was sold for; a zone line covers `capacity` people */
  lines?: { seat_id: string, price: number, capacity: number, kind?: string }[]
  log?: CatatanPesanan[]
  additions?: TambahanTiket[]
  /** name of the promo chosen at booking; '' = none */
  promo?: string
  /** tickets of this order already scanned in at the door */
  arrived?: number
  /** of those, how many went home: their places are open again */
  left?: number
  tickets?: number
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
  open_bill?: boolean
  due_at: string | null
  standing: number
  paid: number
  remaining: number
  payments: PembayaranTiket[]
  /** `left`: the guests of that chair went home; it has no id any more */
  seats: { id: string, label: string, floor: string, meja?: string, left?: boolean }[]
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
    compliment: JumlahRekap & { value: number }
    refund: JumlahRekap
    net: number
    unpaid: { count: number, amount: number }
    voided: { count: number, amount: number }
    /** numbers typed on live orders; `count` reads "001-010" as ten */
    voucher_snack?: { count: number, orders: number, rows: { order_id: string, event: string, name: string, voucher: string, count: number, tickets: number }[] }
    voucher_makan?: { tickets: number, orders: number, amount: number }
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
export const namaMeja = (m: string) => (/^\d+$/.test(m) ? `Meja ${m}` : m)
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

/** Orders with extra chairs at a table, by kunciMeja(). */
export function ekstraPerMeja(bookings: BookingDenah[]) {
  const peta = new Map<string, { b: BookingDenah, ekstra: KursiEkstra[] }[]>()
  for (const b of bookings) {
    for (const e of b.extras ?? []) {
      if (!e.meja) continue
      const isi = peta.get(kunciMeja(e)) ?? []
      const punya = isi.find(x => x.b.id === b.id)
      if (punya) punya.ekstra.push(e)
      else isi.push({ b, ekstra: [e] })
      peta.set(kunciMeja(e), isi)
    }
  }
  return peta
}

/** Who sits at a table: one row per order, and one per status for seats without an order. */
export function isiMeja(kursi: ObjekDenah[], tambahan: { b: BookingDenah, ekstra: KursiEkstra[] }[] = []) {
  const peta = new Map<string, { orderId: string, status: StatusKursi, nomor: string[], ekstra: KursiEkstra[] }>()
  for (const k of kursi) {
    const status = k.status ?? 'free'
    if (status === 'free') continue
    const kunci = k.order_id || status
    const g = peta.get(kunci) ?? { orderId: k.order_id ?? '', status, nomor: [], ekstra: [] }
    g.nomor.push(k.label)
    peta.set(kunci, g)
  }
  for (const { b, ekstra } of tambahan) {
    const status: StatusKursi = b.status === 'Paid' ? (b.arrived ? 'checked_in' : 'paid') : b.paid ? 'partial' : 'unpaid'
    peta.set(b.id, { ...(peta.get(b.id) ?? { orderId: b.id, status, nomor: [] }), ekstra })
  }
  return [...peta.values()]
    .map(g => ({ ...g, nomor: g.nomor.sort(urutAngka) }))
    .sort((a, b) => Number(!a.nomor.length) - Number(!b.nomor.length) || urutAngka(a.nomor[0] ?? '', b.nomor[0] ?? ''))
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
