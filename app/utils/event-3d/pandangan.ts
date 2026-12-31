// What a guest sees from a seat, and which free seat to show next.
// Distances follow the plan (1 unit = 1 cm), so they are shown as "±".
//
// Pure: no three.js, so tools/uji-denah-3d.mjs can check it.
import type { KursiRuang } from './perabot'
import { PANGGUNG, TINGGI_PANGGUNG, keX, keZ } from './ruang'

/** Eye level of someone sitting, above the floor of the chair. */
export const TINGGI_MATA = 1.2
/**
 * Eye level of someone standing. The single seats along the rail of Lantai 2 (Regular+) see the stage
 * as a guest standing at the rail does, over the counter (owner, 31 Dec 2026).
 */
export const TINGGI_MATA_BERDIRI = 1.6
/** How high the eyes are in a seat: standing at the rail of Lantai 2, sitting everywhere else. */
export function tinggiMata(k: Pick<KursiRuang, 'o'>): number {
  return k.o.floor === '2' && !k.o.meja ? TINGGI_MATA_BERDIRI : TINGGI_MATA
}
/** Lip of the stage: its two front corners and the middle, in metres. */
const KIRI = keX(PANGGUNG.x)
const KANAN = keX(PANGGUNG.x + PANGGUNG.w)
const BIBIR = keZ(PANGGUNG.y + PANGGUNG.h)
/** Where a seated guest looks: the performers, a little behind the lip. */
export const TITIK_PANDANG = { x: 0, y: TINGGI_PANGGUNG + 1.3, z: BIBIR - 2.4 }

export interface PandanganKursi {
  /** metres to the middle of the stage's lip */
  jarak: number
  /** metres beside the stage's middle; negative = left as the guest sees it */
  sisi: number
  /** how wide the stage looks from here, degrees */
  lebar: number
  /** one line for the card */
  kesan: string
}

export function pandanganKursi(k: Pick<KursiRuang, 'x' | 'y' | 'z'>): PandanganKursi {
  const jarak = Math.hypot(k.x, k.z - BIBIR, k.y)
  // the widest angle between two corners: beside the stage its long side counts, not only its lip
  const sudut = [KIRI, KANAN].flatMap(x => [BIBIR, keZ(PANGGUNG.y)].map(z => Math.atan2(x - k.x, z - k.z)))
  let lebar = 0
  for (const a of sudut) {
    for (const b of sudut) {
      const beda = Math.abs(a - b) * 180 / Math.PI
      lebar = Math.max(lebar, beda > 180 ? 360 - beda : beda)
    }
  }
  const serong = Math.atan2(Math.abs(k.x), Math.max(0.1, k.z - TITIK_PANDANG.z)) * 180 / Math.PI
  const kesan = k.y > 0
    ? 'Dari atas, lantai 2'
    : serong <= 20
      ? jarak <= 6 ? 'Tepat di depan stage' : 'Lurus ke stage'
      : jarak <= 6 ? 'Dekat stage' : `Dari sisi ${k.x < 0 ? 'kiri' : 'kanan'}`
  return { jarak, sisi: k.x, lebar, kesan }
}

/** Free seats, best first: the floor on screen, then the nearest to the stage. `area` '' = every area. */
export function kursiKosong(kursi: KursiRuang[], lantai: string, area: string): KursiRuang[] {
  return kursi
    .filter(k => k.o.status === 'free' && (!area || k.o.area === area))
    .map(k => ({ k, jauh: pandanganKursi(k).jarak }))
    .sort((a, b) => Number(b.k.o.floor === lantai) - Number(a.k.o.floor === lantai) || a.jauh - b.jauh)
    .map(x => x.k)
}

/** The free seat after the one shown last, round and round; null when nothing is free. */
export function kosongBerikut(daftar: KursiRuang[], terakhir: string): { kursi: KursiRuang, ke: number } | null {
  if (!daftar.length) return null
  // -1 when it was sold in the meantime: start over
  const i = (daftar.findIndex(k => k.o.id === terakhir) + 1) % daftar.length
  return { kursi: daftar[i]!, ke: i + 1 }
}
