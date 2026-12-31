// Geometry and rules of the floor plan editor (EventDenahEditor.vue). The API
// checks the same rules again when the plan is saved.
import type { ObjekDenah } from '~/utils/event-denah'

export type Benda = ObjekDenah & {
  /** stable id while editing; new objects have no server id yet */
  kunci: string
  /** sent only when the editor changed a table's chair count */
  capacity?: number
}

/** Chair size, the gap to its table, and the least distance between chair centres. */
const KURSI = 44
const SELA = 10
const JARAK = 56

export const terpakai = (o: Benda) => o.kind === 'seat' && Boolean(o.status) && o.status !== 'free'
export const kursiMejaIni = (semua: Benda[], meja: Benda) =>
  semua.filter(o => o.kind === 'seat' && o.floor === meja.floor && o.meja === meja.label)

/**
 * Move what was picked together (Shift+click) as one: every table takes its chairs, a chair picked along with its
 * own table moves once, and nothing goes past the top or left edge of the plan.
 */
export function geserBersama(semua: Benda[], kunci: readonly string[], dx: number, dy: number) {
  const ikut = new Set(kunci.flatMap(k => semua.filter(o => o.kunci === k)).flatMap(o => (o.kind === 'table' ? [o, ...kursiMejaIni(semua, o)] : [o])))
  if (!ikut.size) return
  const x = Math.max(dx, -Math.min(...[...ikut].map(b => b.x)))
  const y = Math.max(dy, -Math.min(...[...ikut].map(b => b.y)))
  for (const b of ikut) Object.assign(b, { x: b.x + x, y: b.y + y })
}

/** The next free seat number of a floor. */
export function nomorBerikut(semua: Benda[], floor: string) {
  const angka = semua.filter(o => o.kind === 'seat' && o.floor === floor).map(o => Number(o.label)).filter(Number.isFinite)
  return Math.floor(Math.max(0, ...angka)) + 1
}

export function namaMejaBaru(semua: Benda[], floor: string) {
  const ada = new Set(semua.filter(o => o.kind === 'table' && o.floor === floor).map(o => o.label.toLowerCase()))
  let n = 1
  while (ada.has(`t${n}`)) n++
  return `T${n}`
}

/** Spread a table's chairs evenly: around a round table, above and below a long one. */
export function aturKursi(meja: Benda, kursi: Benda[]) {
  const n = kursi.length
  if (!n) return
  const cx = meja.x + meja.w / 2
  const cy = meja.y + meja.h / 2
  const wajik = meja.shape === 'diamond'
  if (meja.shape === 'circle' || wajik) {
    const r = Math.max(meja.w / 2 + SELA + KURSI / 2, n > 1 ? JARAK / (2 * Math.sin(Math.PI / n)) : 0)
    // keep the order they sit in now; new chairs join at the end
    kursi.forEach((k, i) => {
      // a diamond's chairs start on a diagonal, clear of its points
      const a = (wajik ? -0.75 : -0.5) * Math.PI + (2 * Math.PI * i) / n
      Object.assign(k, { x: Math.max(0, Math.round(cx + r * Math.cos(a) - KURSI / 2)), y: Math.max(0, Math.round(cy + r * Math.sin(a) - KURSI / 2)), w: KURSI, h: KURSI })
    })
    return
  }
  const atas = Math.ceil(n / 2)
  const lebar = Math.max(meja.w, atas * JARAK)
  meja.x = Math.max(0, Math.round(cx - lebar / 2))
  meja.w = lebar
  kursi.forEach((k, i) => {
    const bawah = i >= atas
    const baris = bawah ? n - atas : atas
    const x = meja.x + lebar / 2 + ((bawah ? i - atas : i) - (baris - 1) / 2) * JARAK - KURSI / 2
    Object.assign(k, { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(bawah ? meja.y + meja.h + SELA : meja.y - SELA - KURSI)), w: KURSI, h: KURSI })
  })
}

/** Keys of chairs and tables that sit on top of each other on one floor. */
export function bertumpuk(semua: Benda[]) {
  const kena = new Set<string>()
  const benda = semua.filter(o => o.kind !== 'area')
  const bulat = (o: Benda) => o.kind === 'seat' || o.shape === 'circle'
  for (let i = 0; i < benda.length; i++) {
    const a = benda[i]!
    for (let j = i + 1; j < benda.length; j++) {
      const b = benda[j]!
      if (a.floor !== b.floor || a.x >= b.x + b.w || b.x >= a.x + a.w || a.y >= b.y + b.h || b.y >= a.y + a.h) continue
      let tindih = true
      const wajik = a.shape === 'diamond' ? [a, b] : b.shape === 'diamond' ? [b, a] : null
      if (wajik && bulat(wajik[1]!)) {
        // distance from the chair's centre to the diamond's nearest edge
        const [m, k] = wajik as [Benda, Benda]
        const hw = m.w / 2
        const hh = m.h / 2
        const jarak = (Math.abs(k.x + k.w / 2 - m.x - hw) * hh + Math.abs(k.y + k.h / 2 - m.y - hh) * hw - hw * hh) / Math.hypot(hw, hh)
        tindih = jarak < k.w / 2 - 1
      }
      else if (bulat(a) && bulat(b)) {
        tindih = Math.hypot(a.x + a.w / 2 - b.x - b.w / 2, a.y + a.h / 2 - b.y - b.h / 2) < (a.w + b.w) / 2 - 1
      }
      else if (bulat(a) !== bulat(b)) {
        const [o, k] = bulat(a) ? [a, b] : [b, a]
        const ox = o.x + o.w / 2
        const oy = o.y + o.h / 2
        tindih = Math.hypot(ox - Math.min(Math.max(ox, k.x), k.x + k.w), oy - Math.min(Math.max(oy, k.y), k.y + k.h)) < o.w / 2 - 1
      }
      if (tindih) {
        kena.add(a.kunci)
        kena.add(b.kunci)
      }
    }
  }
  return kena
}

/** Where a new table with its chairs can go without covering anything, nearest first. */
export function tempatKosong(semua: Benda[], baru: Benda[]): { dx: number, dy: number } {
  const lama = semua.filter(o => !baru.includes(o) && o.floor === baru[0]!.floor)
  for (let cincin = 0; cincin < 30; cincin++) {
    for (let arah = 0; arah < (cincin ? 8 * cincin : 1); arah++) {
      const a = (2 * Math.PI * arah) / Math.max(1, 8 * cincin)
      const dx = Math.round((Math.cos(a) * cincin * 60) / 5) * 5
      const dy = Math.round((Math.sin(a) * cincin * 60) / 5) * 5
      const coba = baru.map(o => ({ ...o, x: o.x + dx, y: o.y + dy }))
      const bebas = coba.every(o => o.x >= 0 && o.y >= 0 && lama.every(l => o.x >= l.x + l.w || l.x >= o.x + o.w || o.y >= l.y + l.h || l.y >= o.y + o.h))
      if (bebas) return { dx, dy }
    }
  }
  return { dx: 0, dy: 0 }
}

/** What PUT /event/events/{id}/seat-map takes. */
export const kirimanDenah = (semua: Benda[]) => semua.map(o => ({
  ...(o.id ? { id: o.id } : {}),
  kind: o.kind,
  shape: o.shape,
  label: o.label,
  meja: o.meja,
  area: o.area,
  floor: o.floor,
  class_id: o.class_id ?? '',
  ...(o.capacity === undefined ? {} : { capacity: o.capacity }),
  ...(o.kind === 'table' ? { jenis_meja: o.jenis_meja ?? '', jenis_kursi: o.jenis_kursi ?? '', nonaktif: Boolean(o.nonaktif) } : {}),
  x: o.x,
  y: o.y,
  w: o.w,
  h: o.h,
}))
