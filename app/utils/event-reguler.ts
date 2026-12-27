// Lantai 2 Regular as tables (owner request, Dec 2026): the house plan only
// draws grey chairs there and sells the tickets by quota. This lays the tables of
// Reservasi › Input Lantai 2 (51–55, 61–69, 71–75, 81–87) with four numbered
// chairs each, sold through the same seat map as every other seat.
//
// Pure: the caller makes the ticket class and saves the plan.
import type { KelasDenah, ObjekDenah } from '~/utils/event-denah'

/** Same category as "Regular" on the server, which ignores words in brackets. */
export const KELAS_REGULER_MEJA = 'Regular (meja)'
const KURSI = 44

type Titik = readonly [number, number]
interface Letak { label: string, x: number, y: number, w: number, h: number, kursi: readonly Titik[], area: string }

// chair centres from the middle of the table
const ATAS_BAWAH: readonly Titik[] = [[-28, -66], [28, -66], [-28, 66], [28, 66]]
const KIRI_KANAN: readonly Titik[] = [[-66, -28], [66, -28], [-66, 28], [66, 28]]
const SANTAI: readonly Titik[] = [[-75, -33], [75, -33], [-75, 33], [75, 33]]

/** Middles of the 26 tables in the units of the Lantai 2 drawing, clear of the stairs, the rail seats and the operator. */
const LETAK: Letak[] = [
  ...[0, 1, 2, 3, 4].map(i => ({ label: `${51 + i}`, x: 88, y: 150 + i * 228, w: 110, h: 60, kursi: ATAS_BAWAH, area: 'Reguler kiri' })),
  { label: '61', x: 330, y: 1500, w: 60, h: 60, kursi: SANTAI, area: 'Reguler belakang kiri' },
  ...[0, 1, 2, 3].flatMap(k => [0, 1].map(b => ({ label: `${62 + 2 * k + b}`, x: 150 + k * 330, y: 1675 + b * 120, w: 60, h: 60, kursi: SANTAI, area: 'Reguler belakang kiri' }))),
  ...[0, 1, 2, 3, 4].map(i => ({ label: `${71 + i}`, x: 3075, y: 150 + i * 228, w: 120, h: 75, kursi: ATAS_BAWAH, area: 'Reguler kanan' })),
  ...[0, 1, 2, 3, 4, 5].map(i => ({ label: `${81 + i}`, x: 1840 + i * 230, y: 1812, w: 75, h: 120, kursi: KIRI_KANAN, area: 'Reguler belakang kanan' })),
  { label: '87', x: 3060, y: 1565, w: 120, h: 75, kursi: ATAS_BAWAH, area: 'Reguler belakang kanan' },
]
export const JUMLAH_MEJA_REGULER = LETAK.length
export const JUMLAH_KURSI_REGULER = LETAK.length * 4

/** Chairs drawn on the plan but not for sale, and the strips that stand for their tables. */
const hiasan = (o: ObjekDenah) => o.floor === '2' && o.kind === 'area' && (o.shape === 'chair' || o.label.trim().toUpperCase() === 'REGULER')

/** Is this the house plan's Lantai 2 with its Regular still only drawn? */
export function bisaMejaReguler(objek: ObjekDenah[]): boolean {
  const lt2 = objek.filter(o => o.floor === '2')
  const nama = new Set(LETAK.map(l => l.label))
  return lt2.some(o => o.kind === 'area' && o.shape === 'chair')
    && lt2.some(o => o.kind === 'area' && /VOID/i.test(o.label))
    && !lt2.some(o => o.kind === 'table' && nama.has(o.label))
}

/** The whole plan as PUT seat-map takes it: the drawn chairs make way for real tables and seats. */
export function pasangMejaReguler(objek: ObjekDenah[], classId: string) {
  const tetap = objek.filter(o => !hiasan(o)).map(o => ({
    id: o.id, kind: o.kind, shape: o.shape, label: o.label, meja: o.meja, area: o.area, floor: o.floor, class_id: o.class_id ?? '', x: o.x, y: o.y, w: o.w, h: o.h,
  }))
  const terakhir = Math.max(0, ...objek.filter(o => o.kind === 'seat' && o.floor === '2').map(o => Number(o.label)).filter(Number.isFinite))
  const baru = LETAK.flatMap((l, i) => [
    { kind: 'table' as const, shape: 'rect', label: l.label, meja: '', area: l.area, floor: '2', class_id: classId, capacity: 4, x: l.x - l.w / 2, y: l.y - l.h / 2, w: l.w, h: l.h },
    ...l.kursi.map(([dx, dy], j) => ({
      kind: 'seat' as const, shape: 'circle', label: `${terakhir + i * 4 + j + 1}`, meja: l.label, area: l.area, floor: '2', class_id: classId, capacity: 1,
      x: l.x + dx - KURSI / 2, y: l.y + dy - KURSI / 2, w: KURSI, h: KURSI,
    })),
  ])
  return [...tetap, ...baru]
}

/** What stays for sale without a chair, so the class as a whole keeps its size; never below what is already taken. */
export function sisaTanpaKursi(k: Pick<KelasDenah, 'total' | 'free'>): number {
  return Math.max(k.total - k.free, k.total - JUMLAH_KURSI_REGULER)
}
