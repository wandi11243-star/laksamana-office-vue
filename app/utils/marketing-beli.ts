// Marketing › event › bought Prasmanan menus (owner, Dec 2026).
//
// Some Prasmanan menus (Bolu, Kue Sus, Nona Manis…) are bought from a vendor;
// HPP marks them. This finds them in an event's Menu Final and turns them into
// Monitor Order lines. Pure rules — no API, no Vue.

/** A bought menu as `GET /marketing/events/{id}/purchase` lists it. */
export interface MenuBeliMkt { id: string, nama: string, satuan: string, jenis: 'food' | 'drink' }

/** One order line of the event, already in Monitor Order. */
export interface BarisBeliTerkirimMkt {
  nomorOrder: string
  item: string
  qty: number
  unit: string
  tglDatang: string
  note: string
  kedatangan: string
  status: string
  tim: string
  pic: string
  waktu: string
}

/** One line to send: `asal` says where in the Menu Final it came from. */
export interface BarisBeliMkt { item: string, qty: number, unit: string, note: string, asal: string[] }

interface BarisMenu { menu?: unknown, qty?: unknown, jam?: unknown, catatan?: unknown }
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

/**
 * Bought lines of a Menu Final (`detail.menuFinal`: groups → rows). A row's qty
 * falls back to its group's, then to the event pax; the same menu in two groups
 * is one line with the quantities added.
 */
export function barisBeliMkt(menuFinal: unknown, menu: MenuBeliMkt[], pax = 0): BarisBeliMkt[] {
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
      const ada = out.get(m.id)
      if (ada) {
        ada.qty += qty
        ada.asal.push(asal)
        ada.note = ada.asal.join(' | ')
      }
      else {
        out.set(m.id, { item: m.nama, qty, unit: m.satuan || 'Porsi', note: asal, asal: [asal] })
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

/** A sent line is locked once Purchasing handled it: sending again leaves it as is. */
export const terkunciBeliMkt = (b: BarisBeliTerkirimMkt) => kecil(b.kedatangan) !== '' || (b.status !== '' && b.status !== 'Aktif')

/** Does sending `mau` change anything compared with what Monitor Order holds? */
export function adaBedaBeliMkt(mau: BarisBeliMkt[], terkirim: BarisBeliTerkirimMkt[], tgl: string): boolean {
  const bebas = terkirim.filter(b => !terkunciBeliMkt(b))
  const kunci = new Set(terkirim.filter(terkunciBeliMkt).map(b => kecil(b.item)))
  const kirim = mau.filter(m => !kunci.has(kecil(m.item)))
  if (kirim.length !== bebas.length) return true
  return kirim.some((m) => {
    const b = bebas.find(x => kecil(x.item) === kecil(m.item))
    return !b || b.qty !== m.qty || b.unit !== m.unit || b.tglDatang !== tgl || (b.note || '-') !== (m.note || '-')
  })
}
