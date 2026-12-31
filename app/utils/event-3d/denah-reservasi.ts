// The daily Reservasi plan in the 3D hall.
//
// That plan (venue-layouts.ts) is a sketch on a 1600 x 1160 canvas: not to
// scale, and the crew moves, adds and removes tables per template or per date.
// So a table is not looked up by its name:
//   1. its middle on the canvas is carried over to the real floor, pinned at
//      the stage, the booths, the rows and the balcony rail;
//   2. it gets the furniture of the owner's photos at its real size, with as
//      many chairs as it seats;
//   3. what then touches is nudged apart, clear of the building.
//
// Pure: no three.js, so tools/uji-denah-3d-reservasi.mjs can check it.
// Lengths are building units (ruang.ts), that is centimetres.
import type { ObjekDenah } from '~/utils/event-denah'
import type { FixDenah, LayoutDenah, MejaDenah } from '~/utils/venue-layouts'
import { capMax } from '~/utils/venue-layouts'
import { TITIK_PANDANG } from './pandangan'
import type { JenisKursi, JenisMeja, KursiRuang, MejaRuang, Susunan } from './perabot'
import { arahKe, dudukSofa, tandaiUjung } from './perabot'
import type { Paku } from './ruang'
import { BALKON, BANGKU_DINDING, GEDUNG, HALANGAN, LUBANG_TANGGA_KANAN, M, OPERATOR_L2, PANGGUNG, RUANG_KACA, SOFA_U, TANGGA_KANAN, TANGGA_KIRI, keX, keZ, lurus, tinggiLantai } from './ruang'

type Lantai = '1' | '2'
interface Kotak { x: number, y: number, w: number, h: number }

export const idMeja = (lantai: string, id: string) => `${lantai}|${id}`

/** A saved plan can hold its numbers as text ("553"). */
const angka = (v: unknown) => Number(v) || 0
const kotakDari = (o: Pick<MejaDenah | FixDenah, 'x' | 'y' | 'w' | 'h'>): Kotak => ({ x: angka(o.x), y: angka(o.y), w: angka(o.w), h: angka(o.h) })

// ── from the canvas to the floor ─────────────────────────────────────────────
/** How far `v` is from `a` to `b`, 0–1. */
const naik = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)))
const campur = (a: number, b: number, t: number) => a + (b - a) * t

/** Where the built-in plans draw the stage and the operator, for a plan without them. */
const STAGE: Kotak = { x: 630, y: 10, w: 380, h: 210 }
const FOH: Kotak = { x: 560, y: 895, w: 180, h: 150 }

/** Lantai 1, across the hall. Beside the stage a table is measured from the stage's own edges (the steps on its right included). */
const lintangSamping = (s: Kotak): Paku => [[0, -150], [62, 60], [120, 200], [190, 400], [370, 828], [s.x, 1290], [s.x + s.w, 2520], [1480, 2925], [1490, 2945], [1600, GEDUNG.kanan]]
/** … in front of the stage; past 1480 is the glass room. */
const LINTANG_DEPAN: Paku = [[0, -150], [62, 60], [120, 200], [190, 400], [370, 828], [1345, 2790], [1480, 2925], [1490, 2945], [1600, GEDUNG.kanan]]
/** … and along the back rows, 1–9 over their bench. */
const LINTANG_BARIS: Paku = [[0, -150], [120, 357], [1490, 2938], [1600, GEDUNG.kanan]]
/** Lantai 1, away from the stage wall: in the open hall, and at the booths, which stand closer together than they are drawn. */
// the hall from table 31 back came 246 closer to the stage (owner's count of the floor tiles, 31 Dec 2026)
const bujurAula = (s: Kotak): Paku => [[s.y, 60], [s.y + s.h, 530], [437, 764], [667, 1183], [855, 1520], [1025, 1884], [1160, GEDUNG.dinding]]
const BUJUR_SOFA: Paku = [[10, 60], [95, 177], [267, 445], [445, 713], [525, 844], [667, 1183], [855, 1520], [1025, 1884], [1160, GEDUNG.dinding]]

/**
 * Lantai 2: both sides follow the balcony rail, the back follows the operator's booth.
 * The left floor is as narrow as the right one and the back wall came forward (owner, 30 Dec 2026): the left
 * side's tables keep 88 from the wall, its rail seats 105 inside the rail; the back rows close up to the wall.
 */
const LINTANG_BALKON: Paku = [[0, -150], [72, -88], [150, BALKON.kiri - 153], [222, BALKON.kiri - 105], [300, BALKON.kiri], [1275, BALKON.kanan], [1352, 3120], [1425, 3210], [1477, 3374], [1600, GEDUNG.kanan]]
const lintangBelakang = (f: Kotak): Paku => [[0, -150], [f.x, 1583], [f.x + f.w, 1907], [1600, GEDUNG.kanan]]
/** Behind the back rail seats (1859) Reservasi's rows keep their order, closer together, up to the wall. */
const keBelakang = (y: number) => Math.round(1859 + (y - 1859) * (GEDUNG.belakang - 1859) / (2444 - 1859))
const BUJUR_BALKON: Paku = [[35, 60], [85, 194], [533, 1396], [613, BALKON.belakang - 15], [675, 1859], [780, keBelakang(1914)], [930, keBelakang(2136)], [1010, keBelakang(2291)], [1160, GEDUNG.belakang]]

/** A plan's own block of this kind, if it is about where the building has it. */
function acuan(l: LayoutDenah | null | undefined, jenis: string, bawaan: Kotak): Kotak {
  const f = l?.fixed?.find(x => x.t === jenis)
  if (!f) return bawaan
  const k = kotakDari(f)
  const dekat = Math.abs(k.x + k.w / 2 - bawaan.x - bawaan.w / 2) < 160 && Math.abs(k.y - bawaan.y) < 60 && Math.abs(k.h - bawaan.h) < 80
  return dekat && k.w > 100 ? k : bawaan
}

/** A point of the canvas → the floor of the building. */
export function letakReservasi(lantai: string, cx: number, cy: number, blok?: Kotak): [number, number] {
  if (lantai === '2') {
    const x = campur(lurus(cx, LINTANG_BALKON, 0), lurus(cx, lintangBelakang(blok ?? FOH), 0), naik(cy, 640, 760))
    return [x, lurus(cy, BUJUR_BALKON, 0)]
  }
  const s = blok ?? STAGE
  const bibir = s.y + s.h
  const depan = campur(lurus(cx, lintangSamping(s), 0), lurus(cx, LINTANG_DEPAN, 0), naik(cy, bibir, bibir + 70))
  return [
    campur(depan, lurus(cx, LINTANG_BARIS, 0), naik(cy, 540, 650)),
    campur(lurus(cy, BUJUR_SOFA, 0), lurus(cy, bujurAula(s), 0), naik(cx, 380, 470)),
  ]
}

// ── furniture ────────────────────────────────────────────────────────────────
interface Perabot {
  meja: JenisMeja
  kursi: JenisKursi
  /** across and along the hall, the way it usually stands */
  w: number
  d: number
  /** `panjang` fills its two long sides, then its ends; `persegi` all four sides; `bulat` goes round */
  bentuk?: 'panjang' | 'persegi' | 'bulat'
  /** edge of the table → middle of a chair */
  dari?: number
  /** between two chairs on one side */
  rapat?: number
  /** chairs that fit on one side, when the table is shorter than its chairs */
  deret?: number
  /** the chair at an end, when it is another one than along the sides */
  ujung?: JenisKursi
}
const JATI: Perabot = { meja: 'jati', kursi: 'jati-lengan', w: 154, d: 85 }
const BUNDAR: Perabot = { meja: 'jati-bundar', kursi: 'jati-oval', w: 100, d: 100, bentuk: 'bulat' }
const PERSEGI: Perabot = { meja: 'jati', kursi: 'jati-oval', w: 92, d: 92, bentuk: 'persegi' }
const VIP: Perabot = { meja: 'jati', kursi: 'kuning', w: 92, d: 190 }
const LIPAT: Perabot = { meja: 'lipat', kursi: 'bulat', w: 70, d: 129, dari: 30 }
const JATI_ATAS: Perabot = { meja: 'jati', kursi: 'bulat', w: 120, d: 75, dari: 28, rapat: 56 }

/** The tables of the photos by number; first match wins. */
const PERABOT: [Lantai, RegExp, Perabot][] = [
  ['1', /^3[1-5]$/, { meja: 'jati-bangku', kursi: 'bangku-ungu', w: 92, d: 190, ujung: 'jati-lengan' }],
  ['1', /^R\s*[135]$/i, { ...JATI, w: 266, d: 82, rapat: 56 }],
  ['1', /^2[1-4]$/, { ...BUNDAR, kursi: 'bangku-besi' }],
  ['1', /^(41|R\s*[246]|KC\s*\d+)$/i, BUNDAR],
  ['1', /^4[2-5]$/, PERSEGI],
  ['1', /^VIP/i, VIP],
  ['1', /^BM/i, { ...BUNDAR, meja: 'bm', kursi: 'besi-kayu' }],
  ['1', /^EXT?\s*\d+$/i, LIPAT],
  ['2', /^5\d$/, { meja: 'kopi', kursi: 'sofa-ungu', w: 110, d: 60, dari: 36, rapat: 56 }],
  ['2', /^6\d$/, { meja: 'kecil', kursi: 'santai', w: 60, d: 61, dari: 45, rapat: 66, deret: 2 }],
  ['2', /^87$/, { ...JATI_ATAS, meja: 'rangka', kursi: 'bangku-besi' }],
  ['2', /^8\d$/, { meja: 'rangka', kursi: 'bangku-besi', w: 75, d: 120, dari: 28, rapat: 56 }],
  ['2', /^M\s*\d+$/i, { ...LIPAT, w: 70, d: 71 }],
  ['2', /./, JATI_ATAS],
]
/** A table with a new name goes by the zone the crew gave it. */
const PER_ZONA: Partial<Record<MejaDenah['zone'], Perabot>> = {
  green: BUNDAR, diamond: PERSEGI, vip: VIP, ext: LIPAT, dark: { meja: 'panjang', kursi: 'bangku-besi', w: 154, d: 85 },
}
function perabotDari(f: Lantai, t: MejaDenah, k: Kotak): Perabot {
  const p = PERABOT.find(([l, pola]) => l === f && pola.test(String(t.id).trim()))?.[2] ?? PER_ZONA[t.zone] ?? JATI
  // drawn the other way round on the plan: turned in the hall too; a square one keeps its chairs where they are
  const aspek = Math.abs(p.w - p.d) < 10 ? 1 : k.w / Math.max(1, k.h)
  return (aspek > 1.25 && p.w < p.d) || (aspek < 0.8 && p.w > p.d) ? { ...p, w: p.d, d: p.w } : p
}

/** One chair, from the middle of its table. */
interface Tempat { dx: number, dz: number, arah: number, jenis: JenisKursi }
/** Chairs side by side along (ux, uz), the side of the table they sit at. */
function sebaris(n: number, rapat: number, ux: number, uz: number, jauh: number, jenis: JenisKursi): Tempat[] {
  return Array.from({ length: n }, (_, i) => {
    const s = (i - (n - 1) / 2) * rapat
    return { dx: ux * jauh + Math.abs(uz) * s, dz: uz * jauh + Math.abs(ux) * s, arah: arahKe(-ux, -uz), jenis }
  })
}

/** `n` chairs around a table; one that seats more than it usually does grows with them. */
function sekeliling(p: Perabot, n: number): { w: number, d: number, tempat: Tempat[] } {
  const dari = p.dari ?? 32
  if (p.bentuk === 'bulat') {
    const r = Math.max(p.w / 2 + dari, n * 54 / (2 * Math.PI))
    const tempat = Array.from({ length: n }, (_, i): Tempat => {
      const a = (i + 0.5) * 2 * Math.PI / n
      const [dx, dz] = [r * Math.sin(a), r * Math.cos(a)]
      return { dx, dz, arah: arahKe(-dx, -dz), jenis: p.kursi }
    })
    return { w: 2 * (r - dari), d: 2 * (r - dari), tempat }
  }
  if (p.bentuk === 'persegi') {
    const per = [0, 1, 2, 3].map(i => Math.floor((n + 3 - i) / 4))
    const s = Math.max(p.w, per[0]! * 50 - 10)
    const sisi = [[0, -1], [0, 1], [-1, 0], [1, 0]] as const
    return { w: s, d: s, tempat: sisi.flatMap(([ux, uz], i) => sebaris(per[i]!, 50, ux, uz, s / 2 + dari, p.kursi)) }
  }
  const tegak = p.d > p.w
  const rapat = p.rapat ?? 62
  let panjang = tegak ? p.d : p.w
  let muat = p.deret ?? Math.floor((panjang - 40) / rapat) + 1
  if (n > 2 * muat + 2) {
    muat = Math.ceil((n - 2) / 2)
    panjang = Math.max(panjang, (muat - 1) * rapat + 70)
  }
  const [w, d] = tegak ? [p.w, panjang] : [panjang, p.d]
  const diSisi = Math.min(n, 2 * muat)
  const jauh = (tegak ? w : d) / 2 + dari
  const ujung = panjang / 2 + dari
  // the first end is the one away from the stage, or the left one
  const [ax, az] = tegak ? [1, 0] : [0, 1]
  return { w, d, tempat: [
    ...sebaris(Math.ceil(diSisi / 2), rapat, ax, az, jauh, p.kursi),
    ...sebaris(Math.floor(diSisi / 2), rapat, -ax, -az, jauh, p.kursi),
    ...[tegak ? 1 : -1, tegak ? -1 : 1].slice(0, n - diSisi).flatMap(s => sebaris(1, 0, tegak ? 0 : s, tegak ? s : 0, ujung, p.ujung ?? p.kursi)),
  ] }
}

// ── one table on its way to its place ────────────────────────────────────────
interface Blok {
  o: ObjekDenah
  jenis: JenisMeja
  x: number
  y: number
  w: number
  d: number
  putar: number
  tempat: Tempat[]
  /** from the middle to the outer edge of its chairs */
  luas: { kiri: number, kanan: number, atas: number, bawah: number }
  /** fixed to the building: it does not give way along this axis */
  diamX?: boolean
  diamY?: boolean
}
const BADAN: Partial<Record<JenisKursi, number>> = { 'santai': 38, 'sofa-ungu': 36, 'bulat': 20, 'bangku-besi': 22, 'besi': 22 }

function luasDari(w: number, d: number, putar: number, tempat: Tempat[]): Blok['luas'] {
  const [a, b] = putar ? [(w + d) / 2 * Math.SQRT1_2, (w + d) / 2 * Math.SQRT1_2] : [w / 2, d / 2]
  const l = { kiri: a, kanan: a, atas: b, bawah: b }
  for (const t of tempat) {
    const r = BADAN[t.jenis] ?? 27
    l.kiri = Math.max(l.kiri, r - t.dx)
    l.kanan = Math.max(l.kanan, r + t.dx)
    l.atas = Math.max(l.atas, r - t.dz)
    l.bawah = Math.max(l.bawah, r + t.dz)
  }
  return l
}
function objekMeja(f: Lantai, label: string, shape: string, x: number, y: number, w: number, d: number): ObjekDenah {
  return { id: idMeja(f, label), kind: 'table', shape, label, meja: '', area: '', floor: f, x: x - w / 2, y: y - d / 2, w, h: d }
}

/** Booths U1–U3 where both plans draw them, and where they really stand. */
const SOFA: Record<string, { dari: readonly [number, number], ke: readonly [number, number] }> = {
  U1: { dari: [280, 95], ke: [670, 177] }, U2: { dari: [280, 267], ke: [670, 445] }, U3: { dari: [280, 445], ke: [670, 713] },
}
function blokSofa(t: MejaDenah, cx: number, cy: number, n: number, x: number, y: number): Blok {
  const rumah = SOFA[String(t.id).trim().toUpperCase()]
  const diRumah = rumah && Math.abs(cx - rumah.dari[0]) < 45 && Math.abs(cy - rumah.dari[1]) < 45
  if (diRumah) [x, y] = rumah.ke
  // a bench at the back and one on each side; whoever does not fit sits at the open side
  const belakang = n <= 4 ? 1 : n <= 6 ? 2 : 3
  const lengan = Math.min(8, Math.max(2, n - belakang))
  const lebih = Math.max(0, n - belakang - lengan)
  const tempat: Tempat[] = [
    ...sebaris(belakang, 62, -1, 0, 123, 'sofa-u'),
    ...sebaris(Math.ceil(lengan / 2), 56, 0, -1, 94, 'sofa-u'),
    ...sebaris(Math.floor(lengan / 2), 56, 0, 1, 94, 'sofa-u'),
    ...sebaris(lebih, 56, 1, 0, 112, 'jati-lengan'),
  ]
  return {
    o: objekMeja('1', String(t.id), 'rect', x, y, SOFA_U.w * M, SOFA_U.d * M), jenis: 'sofa-u', x, y, w: SOFA_U.w * M, d: SOFA_U.d * M, putar: 0, tempat,
    luas: { kiri: SOFA_U.kiri * M, kanan: lebih ? 140 : SOFA_U.kanan * M, atas: SOFA_U.sisi * M, bawah: SOFA_U.sisi * M }, diamX: diRumah, diamY: diRumah,
  }
}

/** A table of two at the counter that runs along the balcony rail; null when the crew took it away from there. */
function blokPagar(t: MejaDenah, cx: number, cy: number, n: number): Blok | null {
  if (!/^M\s*\d+$/i.test(String(t.id).trim())) return null
  const buat = (x: number, y: number, w: number, d: number, ux: number, uz: number, jauh: number): Blok => {
    const tempat = sebaris(n, 66, ux, uz, jauh, 'besi')
    return { o: objekMeja('2', String(t.id), 'rect', x, y, w, d), jenis: 'bar', x, y, w, d, putar: 0, tempat, luas: luasDari(w, d, 0, tempat), diamX: true, diamY: true }
  }
  // half of its chairs' width stays free at both ends of the counter
  const tepiKursi = n * 33 + 12
  const di = (v: number, a: number, b: number) => Math.min(b - tepiKursi, Math.max(a + tepiKursi, v))
  const y = di(lurus(cy, [[35, 60], [613, BALKON.belakang - 15]], 0), GEDUNG.depan, BALKON.belakang)
  if (cy < 640 && cx >= 140 && cx < 300) return buat(BALKON.kiri - 33, y, 46, 130, -1, 0, 72)
  if (cy < 640 && cx > 1275 && cx <= 1430) return buat(BALKON.kanan + 33, y, 46, 130, 1, 0, 72)
  if (cy >= 590 && cy < 760 && cx >= 290 && cx <= 1290) return buat(di(lurus(cx, [[300, 510], [1275, 2995]], 0), BALKON.kiri, BALKON.kanan), 1787, 120, 46, 0, 1, 72)
  return null
}

/** Where Reservasi's rows 1–9 stand on the bench under the back wall, and the row's own line. */
const BANGKU = { x0: 385, x1: 2935, y0: BANGKU_DINDING.y0, baris: 1884 }

function blokMeja(f: Lantai, t: MejaDenah, blok: Kotak): Blok {
  const k = kotakDari(t)
  const [cx, cy] = [k.x + k.w / 2, k.y + k.h / 2]
  // no capacity written down: a pair of chairs, so the table can still be picked
  const n = Math.min(40, capMax(t.cap) || 2)
  const [x, y] = letakReservasi(f, cx, cy, blok)
  if (f === '1' && /^U\s*\d+$/i.test(String(t.id).trim())) return blokSofa(t, cx, cy, n, x, y)
  const pagar = f === '2' && blokPagar(t, cx, cy, n)
  if (pagar) return pagar

  const p = perabotDari(f, t, k)
  if (f === '1' && p.meja === 'jati' && p.kursi === 'jati-lengan' && cy >= 960 && x > BANGKU.x0 && x < BANGKU.x1) {
    const [diBangku, diDalam] = [Math.ceil(n / 2), Math.floor(n / 2)]
    const w = Math.max(159, (diBangku - 1) * 62 + 35)
    const tempat = [...sebaris(diBangku, 62, 0, 1, 76, 'bangku-dinding'), ...sebaris(diDalam, 62, 0, -1, 76, 'jati-lengan')]
    return { o: objekMeja(f, String(t.id), 'rect', x, BANGKU.baris, w, 88), jenis: 'jati', x, y: BANGKU.baris, w, d: 88, putar: 0, tempat, luas: luasDari(w, 88, 0, tempat), diamY: true }
  }

  const { w, d, tempat } = sekeliling(p, n)
  const putar = p.bentuk === 'persegi' && t.zone === 'diamond' ? Math.PI / 4 : 0
  if (putar) {
    const [c, s] = [Math.cos(putar), Math.sin(putar)]
    for (const q of tempat) Object.assign(q, { dx: q.dx * c + q.dz * s, dz: q.dz * c - q.dx * s, arah: q.arah + putar })
  }
  const shape = p.bentuk === 'bulat' ? 'circle' : putar ? 'diamond' : 'rect'
  return { o: objekMeja(f, String(t.id), shape, x, y, w, d), jenis: p.meja, x, y, w, d, putar, tempat, luas: luasDari(w, d, putar, tempat) }
}

// ── room to move ─────────────────────────────────────────────────────────────
type Larangan = readonly [x0: number, y0: number, x1: number, y1: number]
/** Air left between two tables with their chairs. */
const CELAH = 8
const LARANGAN: Record<Lantai, Larangan[]> = {
  1: [
    ...HALANGAN.map(([, ...k]): Larangan => k),
    [PANGGUNG.x, -200, PANGGUNG.x + PANGGUNG.w, PANGGUNG.y + PANGGUNG.h],
    // the glass room: along the hall, and at its back
    [RUANG_KACA.kiri - 6, -200, RUANG_KACA.kiri + 6, RUANG_KACA.belakang + 6],
    [RUANG_KACA.kiri - 6, RUANG_KACA.belakang - 6, RUANG_KACA.kanan + 200, RUANG_KACA.belakang + 6],
    [BANGKU.x0, BANGKU.y0, BANGKU.x1, GEDUNG.dinding],
  ],
  2: [
    // the open middle with the counter along its rail: one piece, or a table would bounce between the two
    [BALKON.kiri - 60, -200, BALKON.kanan + 60, BALKON.belakang + 60],
    [GEDUNG.kiri - 200, TANGGA_KIRI[1] - 6, TANGGA_KIRI[2] + 16, TANGGA_KIRI[3] + 18],
    // the right stairs' rail came forward for table 87 (owner, 30 Dec 2026)
    [TANGGA_KANAN[0] - 14, TANGGA_KANAN[1] - 6, GEDUNG.kanan + 200, LUBANG_TANGGA_KANAN[3] + 16],
    [OPERATOR_L2.kiri - 14, OPERATOR_L2.depan - 13, OPERATOR_L2.kanan + 12, GEDUNG.belakang + 200],
  ],
}

const tepi = (b: Blok) => [b.x - b.luas.kiri, b.y - b.luas.atas, b.x + b.luas.kanan, b.y + b.luas.bawah] as const

/**
 * The shortest move that takes a table clear of everything in `larangan`; it may lead past more than one of them.
 * It never leads out of the building (`dalam`): a table with no room left stays where it is.
 */
function jalanKeluar(b: Blok, larangan: Larangan[], dalam: Larangan): readonly [number, number] {
  const [x0, y0, x1, y1] = tepi(b)
  const diDalam = ([dx, dy]: readonly [number, number]) => x0 + dx >= dalam[0] - 0.01 && x1 + dx <= dalam[2] + 0.01 && y0 + dy >= dalam[1] - 0.01 && y1 + dy <= dalam[3] + 0.01
  const kena = (dx: number, dy: number) => larangan.find(l => x0 + dx < l[2] - 0.01 && x1 + dx > l[0] + 0.01 && y0 + dy < l[3] - 0.01 && y1 + dy > l[1] + 0.01)
  const antre: [number, number][] = [[0, 0]]
  const sudah = new Set<string>()
  for (let i = 0; i < 300 && antre.length; i++) {
    antre.sort((p, q) => Math.abs(p[0]) + Math.abs(p[1]) - Math.abs(q[0]) - Math.abs(q[1]))
    const [dx, dy] = antre.shift()!
    const l = kena(dx, dy)
    if (!l) return [dx, dy]
    // out of this one by any of its four sides
    const sisi: [number, number][] = [
      ...(b.diamX ? [] : [[l[0] - x1, dy], [l[2] - x0, dy]] as [number, number][]),
      ...(b.diamY ? [] : [[dx, l[1] - y1], [dx, l[3] - y0]] as [number, number][]),
    ]
    for (const v of sisi) {
      const kunci = v.map(Math.round).join()
      // out through a wall is no way out: a crowded plan once sent a table 100 m behind the back wall
      if (!sudah.has(kunci) && diDalam(v)) antre.push(v)
      sudah.add(kunci)
    }
  }
  return [0, 0]
}

/** Nudge apart what touches: two tables share the way, the building and what is fixed to it give none. */
function longgarkan(blok: Blok[], f: Lantai) {
  const jauh = 1e4
  const [x0, x1, y0, y1] = [GEDUNG.kiri + 4, GEDUNG.kanan - 4, GEDUNG.depan + 4, (f === '2' ? GEDUNG.belakang : GEDUNG.dinding) - 2]
  const larangan: Larangan[] = [
    ...LARANGAN[f], ...blok.filter(b => b.diamX && b.diamY).map(tepi),
    [-jauh, -jauh, x0, jauh], [x1, -jauh, jauh, jauh], [-jauh, -jauh, jauh, y0], [-jauh, y1, jauh, jauh],
  ]
  const lepas = blok.filter(b => !(b.diamX && b.diamY))
  let bergerak = true
  const geser = (b: Blok, dx: number, dy: number) => {
    if (Math.abs(dx) + Math.abs(dy) < 0.01) return
    b.x += dx
    b.y += dy
    bergerak = true
  }
  for (let putaran = 0; putaran < 160 && bergerak; putaran++) {
    bergerak = false
    lepas.forEach((a, i) => {
      for (const b of lepas.slice(i + 1)) {
        const [p, q] = [tepi(a), tepi(b)]
        const sx = Math.min(p[2], q[2]) - Math.max(p[0], q[0]) + CELAH
        const sy = Math.min(p[3], q[3]) - Math.max(p[1], q[1]) + CELAH
        if (sx <= 0 || sy <= 0) continue
        // the short way apart; along the bench both of its tables only go sideways
        if (sx <= sy || (a.diamY && b.diamY)) {
          const arah = b.x >= a.x ? 1 : -1
          geser(a, -arah * sx / 2, 0)
          geser(b, arah * sx / 2, 0)
        }
        else {
          const arah = b.y >= a.y ? 1 : -1
          geser(a, 0, a.diamY ? 0 : -arah * sy / (b.diamY ? 1 : 2))
          geser(b, 0, b.diamY ? 0 : arah * sy / (a.diamY ? 1 : 2))
        }
      }
    })
    // last, so that whatever happens nothing ends up inside the building
    for (const b of lepas) geser(b, ...jalanKeluar(b, b.diamY ? larangan.filter(l => l[1] !== BANGKU.y0) : larangan, [x0, y0, x1, y1]))
  }
  // a table the others pushed against a wall stays in the hall, even where it still touches one of them
  for (const b of lepas) {
    b.x = Math.min(x1 - b.luas.kanan, Math.max(x0 + b.luas.kiri, b.x))
    b.y = Math.min(y1 - b.luas.bawah, Math.max(y0 + b.luas.atas, b.y))
  }
}

// ── the whole plan ───────────────────────────────────────────────────────────
function lantai(f: Lantai, l: LayoutDenah | null | undefined): Blok[] {
  const acu = f === '1' ? acuan(l, 'stage', STAGE) : acuan(l, 'foh', FOH)
  const blok = (l?.tables ?? []).map(t => blokMeja(f, t, acu))
  // the only sign of the plan that is a thing on the floor and not part of the building
  for (const d of f === '1' ? l?.fixed ?? [] : []) {
    if (d.t !== 'dj' || d.hidden) continue
    const k = kotakDari(d)
    const [x, y] = letakReservasi(f, k.x + k.w / 2, k.y + k.h / 2, acu)
    blok.push({ o: objekMeja(f, d.label || 'MEJA DJ', 'rect', x, y, 206, 86), jenis: 'dj', x, y, w: 206, d: 86, putar: 0, tempat: [], luas: luasDari(206, 86, 0, []) })
  }
  longgarkan(blok, f)
  return blok
}

/** Every table of both floors with its chairs, where it stands in the hall. */
export function susunReservasi(lt1: LayoutDenah | null | undefined, lt2: LayoutDenah | null | undefined): Susunan {
  const meja = [...lantai('1', lt1), ...lantai('2', lt2)].map((b): MejaRuang => {
    const y = tinggiLantai(b.o.floor)
    const [x, z] = [keX(b.x), keZ(b.y)]
    const kursi = b.tempat.map((t, i): KursiRuang => ({
      o: { ...b.o, id: `${b.o.id}#${i}`, kind: 'seat', shape: 'circle', label: '', meja: b.o.label },
      x: x + t.dx / M, y, z: z + t.dz / M, arah: t.arah, jenis: t.jenis, ujung: 0,
    }))
    tandaiUjung(kursi)
    if (b.jenis === 'sofa-u') dudukSofa(kursi.filter(k => k.jenis === 'sofa-u'), x, z)
    return { o: { ...b.o, x: b.x - b.w / 2, y: b.y - b.d / 2 }, x, y, z, w: b.w / M, d: b.d / M, putar: b.putar, jenis: b.jenis, kursi }
  })
  return { meja, kursi: meja.flatMap(m => m.kursi), lepas: [] }
}

/** Everything the picture is built from: as long as this stays the same, only its colours can change. */
export function tapakReservasi(lt1: LayoutDenah | null | undefined, lt2: LayoutDenah | null | undefined): string {
  return JSON.stringify([lt1, lt2].map(l => [
    (l?.tables ?? []).map(t => [t.id, t.x, t.y, t.w, t.h, t.cap, t.zone]),
    (l?.fixed ?? []).filter(f => ['stage', 'foh', 'dj'].includes(f.t)).map(f => [f.t, f.x, f.y, f.w, f.h, f.t === 'dj' && Boolean(f.hidden)]),
  ]))
}

/** The chair to look from: the one that faces the stage, nearest to the middle of the table. */
export function kursiView(m: MejaRuang): KursiRuang {
  const nilai = (k: KursiRuang) => {
    const [dx, dz] = [TITIK_PANDANG.x - k.x, TITIK_PANDANG.z - k.z]
    return (dx * -Math.sin(k.arah) + dz * -Math.cos(k.arah)) / Math.hypot(dx, dz) - Math.hypot(k.x - m.x, k.z - m.z) * 0.15
  }
  return m.kursi.reduce((a, b) => (nilai(b) > nilai(a) ? b : a))
}
