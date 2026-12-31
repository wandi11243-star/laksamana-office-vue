// Lantai 2 Regular as tables (owner request, Dec 2026): the house plan only
// draws grey chairs there. This lays the tables of Reservasi › Input Lantai 2
// (51–55, 61–69, 71–75, 81–87) with their chairs: four at most tables, two at 61–69
// (owner, 30 Dec 2026). They only stand there: Regular is one class, sold by the
// quota the crew sets, without seat numbers (owner, 31 Dec 2026).
//
// Pure: the caller saves the plan and the quota.
import type { ObjekDenah } from '~/utils/event-denah'
import { keX, keZ, titikPeta } from '~/utils/event-3d/ruang'

/** The second class that plans of 30–31 Dec 2026 got for numbered Regular seats; merged back by `gabungReguler`. */
export const KELAS_REGULER_MEJA = 'Regular (meja)'
const KURSI = 44

type Titik = readonly [number, number]
interface Letak { label: string, x: number, y: number, w: number, h: number, kursi: readonly Titik[], area: string }

// chair centres from the middle of the table
const ATAS_BAWAH: readonly Titik[] = [[-28, -66], [28, -66], [-28, 66], [28, 66]]
const KIRI_KANAN: readonly Titik[] = [[-66, -28], [66, -28], [-66, 28], [66, 28]]
/** 61–69 (owner, 30 Dec 2026): a table long from side to side, one chair at each end. */
const MEJA_6 = { w: 90, h: 50 }
const BERDUA: readonly Titik[] = [[-(MEJA_6.w / 2 + 26), 0], [MEJA_6.w / 2 + 26, 0]]

/** A spot of the hall in Lantai 1 units (cm, as in 3D) → the Lantai 2 drawing, a tenth rounded. */
function diDenah(x: number, y: number) {
  const [a, b] = titikPeta('2', keX(x), keZ(y))
  return { x: Math.round(a * 10) / 10, y: Math.round(b * 10) / 10 }
}

/**
 * The back rooms, laid out in the hall (Lantai 1 units) after the owner's photos (30 Dec 2026), so their rows
 * stay straight in 3D and on the drawing alike:
 * - left, 61–69 where the crew put them in Ubah denah (30 Dec 2026, middles in drawing units): 69, 61 and 62
 *   behind the stairs, then 63–68 two tables a column on to the operator;
 * - right, along the back wall: 81–87 alike, 87 as 86, from the operator to the right wall.
 */
const TENGAH_6: readonly Titik[] = [[200, 1662], [200, 1714], [522, 1642], [517, 1699], [849, 1642], [849, 1694], [1216, 1642], [1216, 1694], [202, 1607]]
const BARIS_8 = { x0: 2028, x1: 3322, y: 2445 }

/** Middles of the 26 tables in the units of the Lantai 2 drawing, clear of the stairs, the rail seats and the operator. */
const LETAK: Letak[] = [
  ...[0, 1, 2, 3, 4].map(i => ({ label: `${51 + i}`, x: 88, y: 150 + i * 228, w: 110, h: 60, kursi: ATAS_BAWAH, area: 'Reguler kiri' })),
  ...TENGAH_6.map(([x, y], i) => ({ label: `${61 + i}`, x, y, ...MEJA_6, kursi: BERDUA, area: 'Reguler belakang kiri' })),
  ...[0, 1, 2, 3, 4].map(i => ({ label: `${71 + i}`, x: 3075, y: 150 + i * 228, w: 120, h: 75, kursi: ATAS_BAWAH, area: 'Reguler kanan' })),
  ...Array.from({ length: 7 }, (_, i) => ({ label: `${81 + i}`, ...diDenah(BARIS_8.x0 + i * (BARIS_8.x1 - BARIS_8.x0) / 6, BARIS_8.y), w: 75, h: 120, kursi: KIRI_KANAN, area: 'Reguler belakang kanan' })),
]
export const JUMLAH_MEJA_REGULER = LETAK.length
export const JUMLAH_KURSI_REGULER = LETAK.reduce((n, l) => n + l.kursi.length, 0)
const PER_NOMOR = new Map(LETAK.map(l => [l.label, l]))
/** One of the Regular tables of Lantai 2, by its number. */
export const mejaReguler = (o: Pick<ObjekDenah, 'kind' | 'floor' | 'label'>) => o.kind === 'table' && o.floor === '2' && PER_NOMOR.has(o.label.trim())

/** Chairs drawn on the plan but not for sale, and the strips that stand for their tables. */
const hiasan = (o: ObjekDenah) => o.floor === '2' && o.kind === 'area' && (o.shape === 'chair' || o.label.trim().toUpperCase() === 'REGULER')

/** Is this the house plan's Lantai 2 with its Regular still only drawn? */
export function bisaMejaReguler(objek: ObjekDenah[]): boolean {
  const lt2 = objek.filter(o => o.floor === '2')
  return lt2.some(o => o.kind === 'area' && o.shape === 'chair')
    && lt2.some(o => o.kind === 'area' && /VOID/i.test(o.label))
    && !lt2.some(mejaReguler)
}

const kirim = (o: ObjekDenah) => ({
  id: o.id, kind: o.kind, shape: o.shape, label: o.label, meja: o.meja, area: o.area, floor: o.floor, class_id: o.class_id ?? '', x: o.x, y: o.y, w: o.w, h: o.h,
})

/** The whole plan as PUT seat-map takes it: the drawn chairs make way for the tables. */
export function pasangMejaReguler(objek: ObjekDenah[]) {
  return [
    ...objek.filter(o => !hiasan(o)).map(kirim),
    ...LETAK.map(l => ({ kind: 'table' as const, shape: 'rect', label: l.label, meja: '', area: l.area, floor: '2', class_id: '', capacity: l.kursi.length, x: l.x - l.w / 2, y: l.y - l.h / 2, w: l.w, h: l.h })),
  ]
}

/** Numbered seats at the Regular tables, from when those were a class of their own. */
export const kursiBernomorReguler = (objek: ObjekDenah[]) =>
  objek.filter(o => o.kind === 'seat' && o.floor === '2' && PER_NOMOR.has(o.meja.trim()))

/** Can they go? Not while a guest sits on one, or the crew locked one by hand. */
export function bisaGabungReguler(objek: ObjekDenah[]): boolean {
  const kursi = kursiBernomorReguler(objek)
  return kursi.length > 0 && kursi.every(k => k.status === 'free' || k.nonaktif)
}

/** The plan without those seats, every Regular table standing there again. */
export function gabungReguler(objek: ObjekDenah[]) {
  const buang = new Set(kursiBernomorReguler(objek).map(k => k.id))
  return objek.filter(o => !buang.has(o.id)).map(o => (mejaReguler(o) ? { ...kirim(o), nonaktif: false } : kirim(o)))
}

/** The chairs around Regular tables that have no seats of their own: drawn, never sold or counted. */
export function kursiHiasReguler(objek: ObjekDenah[]): ObjekDenah[] {
  const terisi = new Set(kursiBernomorReguler(objek).map(k => k.meja.trim()))
  return objek.filter(o => mejaReguler(o) && !o.nonaktif && !terisi.has(o.label.trim())).flatMap(m =>
    PER_NOMOR.get(m.label.trim())!.kursi.map(([dx, dy], i) => ({
      id: `hias-${m.id}-${i}`, kind: 'area' as const, shape: 'chair', label: '', meja: m.label, area: m.area, floor: m.floor,
      x: m.x + m.w / 2 + dx - KURSI / 2, y: m.y + m.h / 2 + dy - KURSI / 2, w: KURSI, h: KURSI,
    })))
}
