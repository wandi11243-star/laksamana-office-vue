// Which real table and chair each object of the plan is, and which way it faces.
// The plan only knows a name, a size and a round or square shape; the furniture
// comes from the owner's labelled photos (docs/superpowers/specs/2026-12-27-…).
//
// Pure: no three.js, so tools/uji-denah-3d.mjs can check it.
import type { ObjekDenah } from '~/utils/event-denah'
import { M, PUSAT_X, RAPI, SOFA_U, keX, petaTitik, tinggiLantai } from './ruang'

export type JenisMeja
  = | 'jati' | 'jati-bangku' | 'jati-bundar' | 'bm' | 'lipat' | 'panjang' | 'sofa-u' | 'kaca' // Lantai 1
    | 'kopi' | 'kecil' | 'rangka' // Lantai 2
    | 'bar' // the counter along the rail, which is part of the building
    | 'dj' // the DJ desk on the floor, never for sale
export type JenisKursi
  = | 'jati-lengan' | 'jati-oval' | 'besi-kayu' | 'bulat' | 'bangku-besi'
    | 'bangku-ungu' | 'bangku-dinding' | 'sofa-u' | 'kuning' // Lantai 1
    | 'besi' | 'sofa-ungu' | 'santai' | 'lepas' // Lantai 2

export interface KursiRuang {
  o: ObjekDenah
  /** metres; `y` = the floor it stands on */
  x: number
  y: number
  z: number
  /** turn around the vertical axis: at 0 the sitter looks to the stage wall (−Z) */
  arah: number
  jenis: JenisKursi
  /** place on a shared bench: 0 middle, 1 left end, 2 right end, 3 both (a bench for one) */
  ujung: 0 | 1 | 2 | 3
}
export interface MejaRuang {
  o: ObjekDenah
  x: number
  y: number
  z: number
  /** metres, along X and along Z before `putar` */
  w: number
  d: number
  putar: number
  jenis: JenisMeja
  kursi: KursiRuang[]
}
/** A whole plan as it stands in the hall; `lepas` = chairs that are drawn but not sold. */
export interface Susunan { kursi: KursiRuang[], meja: MejaRuang[], lepas: KursiRuang[] }

interface Aturan { lantai: string, pola: RegExp, meja: JenisMeja, kursi: JenisKursi }
/** First match wins; a table the crew adds later falls through to its shape. */
const ATURAN: Aturan[] = [
  { lantai: '1', pola: /^U\s*\d/i, meja: 'sofa-u', kursi: 'sofa-u' },
  { lantai: '1', pola: /^BM/i, meja: 'bm', kursi: 'besi-kayu' },
  { lantai: '1', pola: /^3[1-5]$/, meja: 'jati-bangku', kursi: 'bangku-ungu' },
  { lantai: '1', pola: /^2[1-4]$/, meja: 'jati-bundar', kursi: 'bangku-besi' },
  // KC = meja kaca: a small round glass patio table for two, on the flower stools (owner, 30 Dec 2026)
  { lantai: '1', pola: /^KC\s*\d/i, meja: 'kaca', kursi: 'bulat' },
  // VIP 1–3 stand in the non-smoking glass room: its teak tables and yellow armchairs (owner, 30 Dec 2026)
  { lantai: '1', pola: /^VIP\s*[1-3]$/i, meja: 'jati', kursi: 'kuning' },
  { lantai: '2', pola: /^5\d$/, meja: 'kopi', kursi: 'sofa-ungu' },
  { lantai: '2', pola: /^6\d$/, meja: 'kecil', kursi: 'santai' },
  { lantai: '2', pola: /^7\d$/, meja: 'jati', kursi: 'bulat' },
  { lantai: '2', pola: /^8\d$/, meja: 'rangka', kursi: 'bangku-besi' },
]
/** Rows 1–8 stand against the back wall: that side is one long bench. Table 9 is a square table without it (owner, 30 Dec 2026). */
const BARIS_DINDING = /^[1-8]$/

/** The choices of the plan editor, in the order shown. */
export const PILIHAN_MEJA: { value: JenisMeja, label: string }[] = [
  { value: 'jati', label: 'Meja jati' },
  { value: 'jati-bundar', label: 'Meja jati bundar' },
  { value: 'jati-bangku', label: 'Meja jati + bangku ungu' },
  { value: 'bm', label: 'Meja BM (taplak hitam)' },
  { value: 'sofa-u', label: 'Sofa U' },
  { value: 'lipat', label: 'Meja lipat' },
  { value: 'panjang', label: 'Meja panjang gelap' },
  { value: 'kopi', label: 'Meja kopi' },
  { value: 'kecil', label: 'Meja kecil' },
  { value: 'rangka', label: 'Meja cokelat rangka hitam' },
  { value: 'kaca', label: 'Meja kaca bundar' },
]
export const PILIHAN_KURSI: { value: JenisKursi, label: string }[] = [
  { value: 'jati-lengan', label: 'Jati sandaran lengkung' },
  { value: 'jati-oval', label: 'Jati sandaran oval' },
  { value: 'besi-kayu', label: 'Besi-kayu' },
  { value: 'besi', label: 'Besi tanpa lengan' },
  { value: 'bulat', label: 'Kursi bulat' },
  { value: 'bangku-besi', label: 'Bangku besi kotak' },
  { value: 'bangku-ungu', label: 'Bangku ungu' },
  { value: 'sofa-ungu', label: 'Sofa ungu' },
  { value: 'santai', label: 'Kursi santai biru' },
  { value: 'sofa-u', label: 'Jok sofa hitam' },
  { value: 'kuning', label: 'Kursi kuning (ruang kaca)' },
]
/** The chairs that come with a table picked by hand; the counter and the DJ desk cannot be picked. */
const KURSI_BAWAAN: Partial<Record<JenisMeja, JenisKursi>> = {
  'jati': 'jati-lengan', 'jati-bundar': 'jati-oval', 'jati-bangku': 'bangku-ungu', 'bm': 'besi-kayu', 'sofa-u': 'sofa-u',
  'lipat': 'bulat', 'panjang': 'bangku-besi', 'kopi': 'sofa-ungu', 'kecil': 'santai', 'rangka': 'bangku-besi', 'kaca': 'bulat',
}

/** What the crew picked wins over what the name says. */
function aturan(meja: ObjekDenah, jumlahKursi: number): { meja: JenisMeja, kursi: JenisKursi } {
  const otomatis = dariNama(meja, jumlahKursi)
  const m = PILIHAN_MEJA.find(p => p.value === meja.jenis_meja)?.value ?? otomatis.meja
  const k = PILIHAN_KURSI.find(p => p.value === meja.jenis_kursi)?.value
  return { meja: m, kursi: k ?? (m === otomatis.meja ? otomatis.kursi : KURSI_BAWAAN[m] ?? otomatis.kursi) }
}

function dariNama(meja: ObjekDenah, jumlahKursi: number): { meja: JenisMeja, kursi: JenisKursi } {
  const a = ATURAN.find(r => r.lantai === meja.floor && r.pola.test(meja.label.trim()))
  if (a) return a
  if (/^EX/i.test(meja.label.trim())) return jumlahKursi > 3 ? { meja: 'panjang', kursi: 'bangku-besi' } : { meja: 'lipat', kursi: 'bulat' }
  if (meja.shape === 'circle') return { meja: 'jati-bundar', kursi: 'jati-oval' }
  // a square table, straight or turned into a diamond, has the oval-backed chairs of tables 42–45
  const persegi = meja.shape === 'diamond' || Math.abs(meja.w - meja.h) <= 10
  return { meja: 'jati', kursi: persegi ? 'jati-oval' : 'jati-lengan' }
}
export const jenisMeja = (meja: ObjekDenah, jumlahKursi: number): JenisMeja => aturan(meja, jumlahKursi).meja

/**
 * The furniture a table stands with now, and what its name alone gives (`bawaan`), for the plan
 * editor: it shows the real type instead of "automatic" and keeps a pick equal to the default empty,
 * so the name still rules that table. `dinding`: rows 1–8 left alone sit on the bench along the wall.
 */
export function perabotMeja(meja: ObjekDenah, jumlahKursi: number) {
  const mejaBawaan = dariNama(meja, jumlahKursi).meja
  const kursiBawaan = aturan({ ...meja, jenis_kursi: '' }, jumlahKursi).kursi
  const kini = aturan(meja, jumlahKursi)
  const dinding = !meja.jenis_meja && !meja.jenis_kursi && meja.floor === '1' && BARIS_DINDING.test(meja.label.trim())
  return { meja: kini.meja, kursi: kini.kursi, mejaBawaan, kursiBawaan, dinding }
}

/** The turn that makes a chair look along (dx, dz). */
export const arahKe = (dx: number, dz: number) => Math.atan2(-dx, -dz)

/** A chair at (dx, dy) from its table's middle looks straight at the side it sits on, or at a round table's middle. */
function hadapMeja(meja: ObjekDenah, dx: number, dy: number): number {
  if (meja.shape === 'circle' || meja.shape === 'diamond') return arahKe(-dx, -dy)
  return Math.abs(dy) - meja.h / 2 >= Math.abs(dx) - meja.w / 2 ? arahKe(0, -Math.sign(dy)) : arahKe(-Math.sign(dx), 0)
}
/** A chair without a table stands along a balcony rail and looks over it. */
function hadapPagar(o: ObjekDenah): number {
  const x = o.x + o.w / 2
  const kiri = x < 574
  if (!kiri && x < 2616) return 0
  // straight at the counter, the last seat by the stairs too (owner, 30 Dec 2026)
  return arahKe(kiri ? 1 : -1, 0)
}

const tengah = (o: ObjekDenah): [number, number] => [o.x + o.w / 2, o.y + o.h / 2]

/** Every seat, table and unsold chair of a plan where it stands in the hall. */
export function susunDenah(objek: ObjekDenah[]): Susunan {
  const perMeja = new Map<string, ObjekDenah[]>()
  const hias = new Map<string, ObjekDenah[]>()
  const kunci = (floor: string, meja: string) => `${floor}|${meja}`
  const tabel = new Map(objek.filter(o => o.kind === 'table').map(o => [kunci(o.floor, o.label), o]))
  const kursi: KursiRuang[] = []
  const lepas: KursiRuang[] = []
  for (const o of objek) {
    if (o.kind === 'seat' && o.meja && tabel.has(kunci(o.floor, o.meja))) {
      perMeja.set(kunci(o.floor, o.meja), [...(perMeja.get(kunci(o.floor, o.meja)) ?? []), o])
      continue
    }
    const takDijual = o.kind === 'area' && o.shape === 'chair'
    // chairs that only stand at a table (Regular): its furniture, nothing to pick
    if (takDijual && o.meja && tabel.has(kunci(o.floor, o.meja))) {
      hias.set(kunci(o.floor, o.meja), [...(hias.get(kunci(o.floor, o.meja)) ?? []), o])
      continue
    }
    if (o.kind !== 'seat' && !takDijual) continue
    const [x, z] = petaTitik(o.floor, ...tengah(o))
    const k: KursiRuang = { o, x, y: tinggiLantai(o.floor), z, arah: takDijual ? 0 : hadapPagar(o), jenis: takDijual ? 'lepas' : 'besi', ujung: 3 }
    ;(takDijual ? lepas : kursi).push(k)
  }

  const meja = [...tabel].map(([k, o]): MejaRuang => {
    const isi = perMeja.get(k) ?? []
    const [cx, cy] = tengah(o)
    const rapi = o.floor === '1' ? RAPI[o.label.trim()] : undefined
    const diTempat = rapi && Math.hypot(cx - rapi[0], cy - rapi[1]) < 8
    const [x, z] = petaTitik(o.floor, ...(diTempat ? [rapi[2], rapi[3]] as const : [cx, cy] as const))
    const y = tinggiLantai(o.floor)
    const a = aturan(o, isi.length)
    const letak = (s: ObjekDenah): KursiRuang => {
      const [sx, sy] = tengah(s)
      const dinding = !o.jenis_meja && !o.jenis_kursi && o.floor === '1' && BARIS_DINDING.test(o.label) && sy > cy + o.h / 2
      return {
        o: s, x: x + (sx - cx) / M, y, z: z + (sy - cy) / M,
        arah: hadapMeja(o, sx - cx, sy - cy), jenis: dinding ? 'bangku-dinding' : a.kursi, ujung: 0,
      }
    }
    const duduk = isi.map(letak)
    const kosongan = (hias.get(k) ?? []).map(letak)
    tandaiUjung(duduk)
    tandaiUjung(kosongan)
    kursi.push(...duduk)
    lepas.push(...kosongan)
    const sama = a.meja === 'sofa-u' && dudukSofa(duduk, x, z)
    return { o, x, y, z, w: sama ? SOFA_U.w : o.w / M, d: sama ? SOFA_U.d : o.h / M, putar: o.shape === 'diamond' ? Math.PI / 4 : 0, jenis: a.meja, kursi: duduk }
  })
  return { kursi, meja, lepas }
}

/** Where the bench along the back wall runs, world x from–to: under every seat that sits on it, null without any. */
export function rentangBangku(kursi: KursiRuang[]): [number, number] | null {
  const xs = kursi.filter(k => k.jenis === 'bangku-dinding').map(k => k.x)
  return xs.length ? [Math.min(...xs) - 0.45, Math.max(...xs) + 0.45] : null
}

/** Spread a booth's seats over its three benches; false when it has more than fit, or none on a side. */
export function dudukSofa(kursi: KursiRuang[], x: number, z: number): boolean {
  const sisi = (f: (k: KursiRuang) => number) => kursi.filter(k => f(k) > 0.5)
  const belakang = sisi(k => -Math.sin(k.arah)).sort((a, b) => a.z - b.z)
  const lengan = [sisi(k => -Math.cos(k.arah)), sisi(k => Math.cos(k.arah))]
  if (!belakang.length || belakang.length > 3 || lengan.some(l => !l.length || l.length > 4)) return false
  belakang.forEach((k, i) => Object.assign(k, { x: x - SOFA_U.kiri + 0.37, z: z + (i - (belakang.length - 1) / 2) * 0.62 }))
  lengan.forEach((l, s) => l.sort((a, b) => a.x - b.x).forEach((k, i) => Object.assign(k, { x: x - 0.21 + (i - (l.length - 1) / 2) * 0.56, z: z + (s ? 1 : -1) * (SOFA_U.sisi - 0.37) })))
  return true
}

/** Seats of one table that look the same way share a bench: mark its two ends. */
export function tandaiUjung(kursi: KursiRuang[]) {
  const deret = new Map<string, KursiRuang[]>()
  for (const k of kursi) {
    const a = k.arah.toFixed(2)
    deret.set(a, [...(deret.get(a) ?? []), k])
  }
  for (const d of deret.values()) {
    const { arah } = d[0]!
    // along the sitter's own right hand
    const kanan = (k: KursiRuang) => k.x * Math.cos(arah) - k.z * Math.sin(arah)
    d.sort((a, b) => kanan(a) - kanan(b))
    d.forEach((k, i) => (k.ujung = ((i === 0 ? 1 : 0) + (i === d.length - 1 ? 2 : 0)) as 0 | 1 | 2 | 3))
  }
}

/** Left or right of the stage's middle, in metres; negative = left as the guest sees it. */
export const sisiPanggung = (x: number) => x - keX(PUSAT_X)
