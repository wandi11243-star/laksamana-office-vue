// Marketing › event › bought Prasmanan menus (owner, Dec 2026).
//
// Some Prasmanan menus (Bolu, Kue Sus, Nona Manis…) are bought from a vendor;
// HPP marks them. This finds them in an event's Menu Final and turns them into
// Monitor Order lines. Pure rules — no API, no Vue.

/** A bought menu as `GET /marketing/events/{id}/purchase` lists it; `vendor` = HPP's vendor for it. */
export interface MenuBeliMkt { id: string, nama: string, satuan: string, jenis: 'food' | 'drink', vendor?: string }

/** One order line of the event, already in Monitor Order. */
export interface BarisBeliTerkirimMkt {
  nomorOrder: string
  item: string
  qty: number
  unit: string
  tglDatang: string
  note: string
  /** Vendor Purchasing chose for this line. */
  vendor: string
  /** Was every Menu Final row of it confirmed by Marketing when ordered? */
  konfirmMkt: boolean
  kedatangan: string
  status: string
  tim: string
  pic: string
  waktu: string
}

/** Marketing's confirmation on a Menu Final row; valid only while `sidik` still matches the row. */
export interface KonfirmBeliMkt { oleh: string, at: string, sidik: string }

/**
 * One bought menu of an event: `asal` says where in the Menu Final it came from.
 * `konfirm` = every row of it is confirmed (and unchanged since), by Marketing or,
 * from H-2, automatically (`otomatis`: some row was not confirmed by hand);
 * `oleh` = who confirmed. `jam` = the earliest time it is served.
 */
export interface BarisBeliMkt { item: string, qty: number, unit: string, note: string, asal: string[], konfirm: boolean, otomatis: boolean, oleh: string[], jam: string }

interface BarisMenu { menu?: unknown, qty?: unknown, jam?: unknown, catatan?: unknown, konfirm?: KonfirmBeliMkt | null }
interface GrupMenu { jam?: unknown, qty?: unknown, rows?: BarisMenu[] }

const kecil = (s: unknown) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim()
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** "73 Pax" → 73, "1.000" → 1000, "" → 0. */
export function angkaQtyMkt(v: unknown): number {
  const m = String(v ?? '').match(/\d[\d.,]*/)
  if (!m) return 0
  const n = Number(m[0].replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

/** The bought menu a Menu Final row names: the same name, or the name as whole words inside it ("Kue Sus Vla"). */
export function cocokMenuBeliMkt(teks: unknown, menu: MenuBeliMkt[]): MenuBeliMkt | null {
  const t = kecil(teks)
  if (!t) return null
  const sama = menu.find(m => kecil(m.nama) === t)
  if (sama) return sama
  // longest name first, so "Risoles Mayo" wins over "Risoles"
  return [...menu].sort((a, b) => b.nama.length - a.nama.length)
    .find(m => kecil(m.nama) && new RegExp(`(^|[^\\p{L}\\p{N}])${escRe(kecil(m.nama))}($|[^\\p{L}\\p{N}])`, 'u').test(t)) ?? null
}

/** What a confirmation covers: the menu and the row's own quantity (else its group's). */
export const sidikBeliMkt = (menu: string, qtyBaris: unknown, qtyGrup: unknown) =>
  `${kecil(menu)}|${angkaQtyMkt(qtyBaris) || angkaQtyMkt(qtyGrup)}`

/** "10.00", "10:00 - 11:00", "jam 9.30" → minutes after midnight of the first time; null = no time. */
export function menitJamMkt(v: unknown): number | null {
  const m = String(v ?? '').match(/(\d{1,2})\s*[.:]\s*(\d{2})/)
  if (!m) return null
  const j = Number(m[1])
  const n = Number(m[2])
  return j < 24 && n < 60 ? j * 60 + n : null
}

/** Minutes → "09.30". */
export const tulisJamMkt = (menit: number) => {
  const m = ((Math.round(menit) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`
}

/** A vendor delivers this many minutes before the menu is served (owner, Dec 2026). */
export const MENIT_DATANG_AWAL = 60

/** When a bought menu served at `jam` must arrive: one hour before; null = no time given. */
export function jamDatangBeliMkt(jam: unknown): { pakai: string, datang: string } | null {
  const m = menitJamMkt(jam)
  return m === null ? null : { pakai: tulisJamMkt(m), datang: tulisJamMkt(m - MENIT_DATANG_AWAL) }
}

/** Confirmation state of one Menu Final row of a bought menu. */
export function statusKonfirmMkt(r: BarisMenu | undefined, menu: MenuBeliMkt, qtyGrup: unknown): 'ya' | 'berubah' | 'belum' {
  const k = r?.konfirm
  if (!k?.sidik) return 'belum'
  return k.sidik === sidikBeliMkt(menu.nama, r?.qty, qtyGrup) ? 'ya' : 'berubah'
}

/**
 * Bought lines of a Menu Final (`detail.menuFinal`: groups → rows). A row's qty
 * falls back to its group's, then to the event pax; the same menu in two groups
 * is one line with the quantities added. `otomatis` (from H-2, see
 * `otomatisKonfirmMkt`): a row Marketing did not confirm counts as confirmed.
 */
export function barisBeliMkt(menuFinal: unknown, menu: MenuBeliMkt[], pax = 0, otomatis = false): BarisBeliMkt[] {
  if (!menu.length || !menuFinal || typeof menuFinal !== 'object' || Array.isArray(menuFinal)) return []
  const out = new Map<string, BarisBeliMkt>()
  for (const [grup, g] of Object.entries(menuFinal as Record<string, GrupMenu>)) {
    if (grup === '_teks' || !g || typeof g !== 'object') continue
    for (const r of g.rows ?? []) {
      const m = cocokMenuBeliMkt(r?.menu, menu)
      if (!m) continue
      const qty = angkaQtyMkt(r.qty) || angkaQtyMkt(g.qty) || pax
      const jam = String(r.jam ?? '').trim() || String(g.jam ?? '').trim()
      const catatan = String(r.catatan ?? '').trim()
      const asal = [grup, jam && `jam ${jam}`, catatan].filter(Boolean).join(' · ')
      const manual = statusKonfirmMkt(r, m, g.qty) === 'ya'
      const ok = manual || otomatis
      const oleh = manual ? String(r.konfirm?.oleh ?? '') : ''
      const ada = out.get(m.id)
      if (ada) {
        ada.qty += qty
        ada.asal.push(asal)
        ada.note = ada.asal.join(' | ')
        ada.konfirm = ada.konfirm && ok
        ada.otomatis = ada.otomatis || (ok && !manual)
        if (oleh && !ada.oleh.includes(oleh)) ada.oleh.push(oleh)
        const mj = menitJamMkt(jam)
        if (jam && (!ada.jam || (mj !== null && mj < (menitJamMkt(ada.jam) ?? Infinity)))) ada.jam = jam
      }
      else {
        out.set(m.id, { item: m.nama, qty, unit: m.satuan || 'Porsi', note: asal, asal: [asal], konfirm: ok, otomatis: ok && !manual, oleh: oleh ? [oleh] : [], jam })
      }
    }
  }
  return [...out.values()]
}

/** Status word of a line Monitor Order holds. */
export function statusBeliMkt(b: BarisBeliTerkirimMkt): { teks: string, warna: 'neutral' | 'info' | 'success' | 'error' | 'warning' } {
  const k = kecil(b.kedatangan)
  if (k === 'datang') return { teks: 'Sudah datang', warna: 'success' }
  if (k) return { teks: b.kedatangan, warna: 'warning' }
  if (b.status && b.status !== 'Aktif') return { teks: 'Diarsip purchasing', warna: 'neutral' }
  return { teks: 'Di Monitor Order', warna: 'info' }
}

/** A line is locked once Purchasing handled it (arrival status or archived): re-ordering leaves it as is. */
export const terkunciBeliMkt = (b: BarisBeliTerkirimMkt) => kecil(b.kedatangan) !== '' || (b.status !== '' && b.status !== 'Aktif')

/** Bought menus from the HPP bundle (`setting.prasmananDibeli` + the recipes), for screens that already load it. */
export function menuBeliDariHpp(resep: { id?: unknown, nama?: unknown, yield_unit?: unknown, jenis?: unknown, seksi?: unknown, aktif?: unknown }[], ids: string[] | undefined, vendor?: unknown): MenuBeliMkt[] {
  const pilih = new Set(ids ?? [])
  if (!pilih.size) return []
  const peta = vendor && typeof vendor === 'object' && !Array.isArray(vendor) ? vendor as Record<string, unknown> : {}
  return resep
    .filter(r => pilih.has(String(r.id ?? '')) && /^PRASMANAN\b/i.test(String(r.seksi ?? '')) && r.aktif !== 0 && r.aktif !== false && r.aktif !== '0')
    .map(r => ({
      id: String(r.id),
      nama: String(r.nama ?? '').trim(),
      satuan: String(r.yield_unit ?? '').trim() || 'Porsi',
      jenis: r.jenis === 'drink' ? 'drink' as const : 'food' as const,
      vendor: String(peta[String(r.id)] ?? '').trim(),
    }))
}

/** Purchasing orders bought menus from this many days before the event (owner, Dec 2026). */
export const HARI_ORDER_BELI = 2

/** Whole days from `hariIni` to the event date (YYYY-MM-DD); negative = past. */
export function sisaHariBeliMkt(tglEvent: string, hariIni: string): number {
  const a = Date.parse(`${String(tglEvent).slice(0, 10)}T00:00:00Z`)
  const b = Date.parse(`${String(hariIni).slice(0, 10)}T00:00:00Z`)
  return Number.isFinite(a) && Number.isFinite(b) ? Math.round((a - b) / 86400000) : 0
}

/** From H-2 (and on the day or after) a bought menu Marketing did not confirm counts as confirmed (owner, Dec 2026). */
export const otomatisKonfirmMkt = (tglEvent: string, hariIni: string) =>
  /^\d{4}-\d{2}-\d{2}/.test(String(tglEvent)) && /^\d{4}-\d{2}-\d{2}/.test(String(hariIni)) && sisaHariBeliMkt(tglEvent, hariIni) <= HARI_ORDER_BELI

/** Today as YYYY-MM-DD on this device. */
export const hariIniMkt = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
