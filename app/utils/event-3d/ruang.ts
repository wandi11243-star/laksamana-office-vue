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
export const ATAP = { depan: 6.6, belakang: 6.4, puncak: 10, bubungan: 1240 }
/** A little over a table top, 0.76 (owner, Dec 2026). */
export const TINGGI_PANGGUNG = 0.9

/** Outer walls and balcony edges, in Lantai 1 units. `dinding` = the back wall, along rows 1–8. */
// `kanan`: the right wall stands at the end of the right stairs, as the left wall does at the left stairs (owner, 30 Dec 2026)
// `belakang`: Lantai 2's back wall, cut to the owner's photos (30 Dec 2026): a walkway behind the rail seats, then the back tables
// `dinding`: 15 m from the edge of the stage, 25 floor tiles of 60 counted by the owner (31 Dec 2026). The hall was 2.46 m
// too long: everything from table 31 back, Lantai 2's back half included, came 246 forward; the stage end stayed
export const GEDUNG = { kiri: -150, kanan: 3425, depan: 40, dinding: 2030, belakang: 2294 }
/**
 * `kiri`: Lantai 2's left floor is as wide as its right one, 410 from the wall, the void between
 * them even about the building (owner, 30 Dec 2026): glass, the left stairs, a walkway, the rail.
 */
export const BALKON = { kiri: 260, kanan: 3015, belakang: 1754 }
/** Where the counters along the side rails end: just past the last rail seat, 61 on the right, 23 on the left (owner, 30 Dec 2026). */
export const UJUNG_BAR_SAMPING = 1566
/** The non-smoking room under the right balcony. */
// `belakang`: came forward with the hall (31 Dec 2026), just short of BM 7, its corner column clear of table 45
export const RUANG_KACA = { kiri: 3015, kanan: GEDUNG.kanan, depan: 40, belakang: 1220 }
/** Is this point of Lantai 1 inside the glass room? */
export const diRuangKaca = (x: number, y: number) =>
  x > RUANG_KACA.kiri && x < RUANG_KACA.kanan && y > RUANG_KACA.depan && y < RUANG_KACA.belakang
/** The stage of the house plan; a plan's own STAGE sign wins over it. */
export const PANGGUNG = { x: 1310, y: 60, w: 1080, h: 470 }

/** Steps up to the stage: on its right side, near the wall (owner, Dec 2026). `y0`–`y1` along that side, `anak` treads of `tapak` metres. */
export const TANGGA_PANGGUNG = { y0: 175, y1: 295, anak: 4, tapak: 0.28 }

/** The stairs that belong to the building, in Lantai 1 units: x0, y0, x1, y1. */
export const TANGGA_KIRI = [-150, 1584, 60, 1979] as const
/**
 * The right stairs stand on the line of the glass wall, in the corner of the
 * right wall and the back wall, against both, as the left stairs do; the steel
 * door is beside them (owner's photos, 30 Dec 2026).
 */
export const TANGGA_KANAN = [3045, GEDUNG.dinding - 400, GEDUNG.kanan, GEDUNG.dinding] as const
/**
 * The opening in Lantai 2 over the right stairs: only over the part that climbs
 * higher than a head under the slab. The first flight and its landing stay under
 * the balcony, where Lantai 2's counter seats along the rail stand. Its back rail
 * stands 40 short of the back wall, so table 87 behind it stays clear (owner, 30 Dec 2026) (x0, y0, x1, y1).
 */
export const LUBANG_TANGGA_KANAN = [TANGGA_KANAN[0] + 116, TANGGA_KANAN[1], TANGGA_KANAN[2], TANGGA_KANAN[3] - 40] as const
/** Middle of the steel door in the back wall, beside the right stairs. */
export const PINTU_BESI = 2975
/** The bench along the back wall, from the hall side to the wall; how long it is follows the seats on it. */
export const BANGKU_DINDING = { y0: 1938, jok: 1990 }

/**
 * Steel columns of Lantai 1, clear of every table of the plan. Lantai 1 stays as it is (owner, 30 Dec 2026):
 * the left ones stand where they always did, now in the open middle, and run up to the roof.
 */
export const TIANG: [number, number][] = [
  [490, 344], [490, 615], [490, 1235], [490, 1699],
  // no column beside the right stairs (owner, 30 Dec 2026)
  [3015, 545], [3015, 1005], [3015, RUANG_KACA.belakang],
]

/** Parts of Lantai 1 nothing of the plan may stand in: name, x0, y0, x1, y1. */
export const HALANGAN: [string, number, number, number, number][] = [
  ['tangga kiri', ...TANGGA_KIRI],
  ['tangga kanan', ...TANGGA_KANAN],
  ['tangga panggung', PANGGUNG.x + PANGGUNG.w, TANGGA_PANGGUNG.y0, PANGGUNG.x + PANGGUNG.w + TANGGA_PANGGUNG.anak * TANGGA_PANGGUNG.tapak * M, TANGGA_PANGGUNG.y1],
  ['photobooth', -150, 48, 4, 200],
  ['mesin capit', -150, 222, -50, 386],
  ['rak roti', -150, 394, -106, 488],
  ['bar', -150, 490, 34, 1010],
  ['freezer', 34, 634, 98, 766],
  ['meja kasir', 3320, TANGGA_KANAN[1] + 20, 3405, TANGGA_KANAN[1] + 150],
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
  // against the back of U3, as in the owner's photos (31 Dec 2026); on the plan just clear of U3's chairs
  'EX 8': [715, 895, 715, 871],
}
/** Every booth is the same: table, and the outside of its bench from the middle of the table, metres. */
export const SOFA_U = { w: 1.6, d: 1.2, kiri: 1.6, kanan: 0.95, sisi: 1.31 }

/** Pins between two drawings: each pair is the same spot on both. */
export type Paku = readonly (readonly [number, number])[]
/** Lantai 2 → Lantai 1, one straight piece between two pins. */
// the left side mirrors the right: the rail seats 105 inside the balcony edge, the wall 10 past the drawing's edge
const PAKU_X: Paku = [[14, -140], [432, BALKON.kiri - 105], [574, BALKON.kiri], [2616, BALKON.kanan], [2743, 3120], [3152, GEDUNG.kanan - 10]]
/** Behind the back rail seats the drawing's rooms keep straight rows, and the operator's booth where it stands. */
const PAKU_X_BELAKANG: Paku = [[14, -140], [1464, 1590], [1714, 1900], [3152, GEDUNG.kanan - 10]]
/** Lantai 2 drawing: from here back, the rooms along the back wall. */
export const AWAL_BELAKANG_L2 = 1500
const pakuX = (y: number) => (y >= AWAL_BELAKANG_L2 ? PAKU_X_BELAKANG : PAKU_X)
const PAKU_Y: Paku = [[49, 60], [1333, BALKON.belakang], [1461, 1859], [1905, 2434]]
/**
 * The operator's booth on Lantai 2, Lantai 1 units: from its front to the back wall. The front stands
 * 185 behind the middle of the rail seats, so there is a real walkway between them (photos, 30 Dec 2026).
 */
export const OPERATOR_L2 = { kiri: lurus(1464, PAKU_X_BELAKANG, 0), kanan: lurus(1714, PAKU_X_BELAKANG, 0), depan: 2044 }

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
    ? [keX(lurus(x, pakuX(y), 0)), keZ(lurus(y, PAKU_Y, 0))]
    : [keX(x), keZ(y)]
}
/** The way back: where something put down in 3D is saved on the plan. */
export function titikPeta(floor: string, X: number, Z: number): [number, number] {
  const x = X * M + PUSAT_X
  const y = Z * M + DEPAN_Y
  if (floor !== '2') return [x, y]
  const yy = lurus(y, PAKU_Y, 1)
  return [lurus(x, pakuX(yy), 1), yy]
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
    // a plan from before the hall was measured (31 Dec 2026) has its back rows behind today's back wall:
    // it waits for "Perbarui dari denah bawaan" instead of showing chairs in the wall
    && kursi.every(o => o.y + o.h <= GEDUNG.dinding)
}
