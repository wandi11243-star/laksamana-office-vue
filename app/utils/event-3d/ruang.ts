// The building behind the ticket plan: where the 2D units land in metres, and
// the parts of the hall the plan does not draw (stairs, bar, columns, glass room).
//
// Lantai 1 keeps the plan's own positions, 1 unit = 1 cm. Lantai 2 was drawn at
// another scale: its three balcony edges are pinned to where the photos show
// them on Lantai 1 (behind the U booths, at the glass wall, over the last row).
//
// Pure: no three.js, so tools/uji-denah-3d.mjs can check it.
import type { ObjekDenah } from '~/utils/event-denah'

/** Plan units in a metre. */
export const M = 100
/** World origin: the middle of the stage, at the front wall. X to the right, Z into the hall. */
export const PUSAT_X = 1850
export const DEPAN_Y = 60

/** Floor level of Lantai 2 and the thickness of its slab, metres. */
export const LANTAI_2 = 3.5
export const TEBAL_PELAT = 0.28
/** Underside of that slab. */
export const BAWAH_PELAT = LANTAI_2 - TEBAL_PELAT
/** Eaves at the stage wall and at the back, metres, and the ridge between them (plan units). */
export const ATAP = { depan: 6.6, belakang: 6.4, puncak: 10, bubungan: 1370 }
/** A little over a table top, 0.76 (owner, Dec 2026). */
export const TINGGI_PANGGUNG = 0.9

/** Outer walls and balcony edges, in Lantai 1 units. `dinding` = the wall with the LA sign. */
export const GEDUNG = { kiri: -150, kanan: 3700, depan: 40, dinding: 2276, belakang: 2690 }
export const BALKON = { kiri: 490, kanan: 3015, belakang: 2000 }
/** The non-smoking room under the right balcony. */
export const RUANG_KACA = { kiri: 3015, kanan: 3700, depan: 40, belakang: 1450 }
/** The stage of the house plan; a plan's own STAGE sign wins over it. */
export const PANGGUNG = { x: 1310, y: 60, w: 1080, h: 470 }

/** Steps up to the stage: on its right side, near the wall (owner, Dec 2026). `y0`–`y1` along that side, `anak` treads of `tapak` metres. */
export const TANGGA_PANGGUNG = { y0: 175, y1: 295, anak: 4, tapak: 0.28 }

/** The stairs that belong to the building, in Lantai 1 units: x0, y0, x1, y1. */
export const TANGGA_KIRI = [-150, 1830, 60, 2225] as const
export const TANGGA_KANAN = [3320, 1700, 3700, 2100] as const

/** Steel columns: the left and right balcony edge, clear of every table of the plan. */
export const TIANG: [number, number][] = [
  [490, 344], [490, 615], [490, 1235], [490, 1945],
  [3015, 545], [3015, 1005], [3015, 1450], [3015, 1945],
]

/** Parts of Lantai 1 nothing of the plan may stand in: name, x0, y0, x1, y1. */
export const HALANGAN: [string, number, number, number, number][] = [
  ['tangga kiri', ...TANGGA_KIRI],
  ['tangga kanan', ...TANGGA_KANAN],
  ['tangga panggung', PANGGUNG.x + PANGGUNG.w, TANGGA_PANGGUNG.y0, PANGGUNG.x + PANGGUNG.w + TANGGA_PANGGUNG.anak * TANGGA_PANGGUNG.tapak * M, TANGGA_PANGGUNG.y1],
  ['photobooth', -150, 45, 0, 205],
  ['mesin capit', -48, 222, 36, 386],
  ['rak roti', -150, 436, -50, 482],
  ['bar', -150, 490, 34, 1010],
  ['freezer', 34, 634, 98, 766],
  ['meja kasir', 3560, 1560, 3700, 1690],
  ...TIANG.map(([x, y], i): [string, number, number, number, number] => [`tiang ${i + 1}`, x - 15, y - 15, x + 15, y + 15]),
]

/**
 * Tables the 2D plan draws a little off from the real hall (owner, Dec 2026):
 * [x, y] of their middle on the plan → where they stand in 3D. The three booths
 * line up back to back; BM 1–3 stand halfway between them and the bar. A table
 * the crew moved away from its place on the house plan is left where it is.
 */
export const RAPI: Record<string, readonly [number, number, number, number]> = {
  'U1': [660, 190, 670, 177],
  'U2': [660, 470, 670, 445],
  'U3': [660, 760, 670, 713],
  'BM 1': [170, 330, 275, 330],
  'BM 2': [170, 600, 275, 600],
  'BM 3': [170, 870, 275, 870],
}
/** Every booth is the same: table, and the outside of its bench from the middle of the table, metres. */
export const SOFA_U = { w: 1.6, d: 1.2, kiri: 1.6, kanan: 0.95, sisi: 1.31 }

/** Pins between two drawings: each pair is the same spot on both. */
export type Paku = readonly (readonly [number, number])[]
/** Lantai 2 → Lantai 1, one straight piece between two pins. */
const PAKU_X: Paku = [[14, -140], [432, 385], [574, BALKON.kiri], [2616, BALKON.kanan], [2743, 3120], [3152, 3690]]
const PAKU_Y: Paku = [[49, 60], [1333, BALKON.belakang], [1461, 2105], [1905, 2680]]

/** A value carried over by its pins, straight between two of them and on past the last; `dari` = which side `v` is on. */
export function lurus(v: number, paku: Paku, dari: 0 | 1): number {
  const ke = dari ? 0 : 1
  let i = 0
  while (i < paku.length - 2 && v > paku[i + 1]![dari]) i++
  const a = paku[i]!
  const b = paku[i + 1]!
  return a[ke] + (v - a[dari]) * (b[ke] - a[ke]) / (b[dari] - a[dari])
}

/** Lantai 1 units → world metres. */
export const keX = (x: number) => (x - PUSAT_X) / M
export const keZ = (y: number) => (y - DEPAN_Y) / M

/** A point of the plan → world [x, z]. */
export function petaTitik(floor: string, x: number, y: number): [number, number] {
  return floor === '2'
    ? [keX(lurus(x, PAKU_X, 0)), keZ(lurus(y, PAKU_Y, 0))]
    : [keX(x), keZ(y)]
}
/** The way back: where something put down in 3D is saved on the plan. */
export function titikPeta(floor: string, X: number, Z: number): [number, number] {
  const x = X * M + PUSAT_X
  const y = Z * M + DEPAN_Y
  return floor === '2' ? [lurus(x, PAKU_X, 1), lurus(y, PAKU_Y, 1)] : [x, y]
}
export const tinggiLantai = (floor: string) => (floor === '2' ? LANTAI_2 : 0)

/** The STAGE sign of Lantai 1, if the plan has one. */
export const panggungDenah = (objek: ObjekDenah[]) =>
  objek.find(o => o.kind === 'area' && o.floor === '1' && /STAGE|PANGGUNG/.test(o.label.toUpperCase()))

/**
 * Does this plan stand in the building at all? Only a plan with the house plan's
 * stage, chair size and tables does: an older drawing uses other units, and its
 * tables would end up inside a wall.
 */
export function cocokGedung(objek: ObjekDenah[]): boolean {
  const s = panggungDenah(objek)
  const kursi = objek.filter(o => o.kind === 'seat' && o.floor === '1')
  if (!s || !kursi.length) return false
  const dekat = (a: number, b: number) => Math.abs(a - b) <= 150
  return dekat(s.x, PANGGUNG.x) && dekat(s.y, PANGGUNG.y) && dekat(s.w, PANGGUNG.w) && dekat(s.h, PANGGUNG.h)
    && kursi.filter(o => Math.abs(o.w - 44) <= 4 && o.meja).length >= kursi.length * 0.8
}
