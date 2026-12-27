// Walls and what hangs on them. A wall is one sheet that only shows from the
// side it faces, so from above and from outside the hall lies open.
import { Matrix4, PlaneGeometry } from 'three'
import type { Titik, Tumpukan } from './bangun'

type Rentang = [x0: number, x1: number, y0: number, y1: number, letak: number]
export const keSelatan = (t: Tumpukan, b: string, ...[x0, x1, y0, y1, z]: Rentang) => t.bidang(b, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z])
export const keUtara = (t: Tumpukan, b: string, ...[x0, x1, y0, y1, z]: Rentang) => t.bidang(b, [x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z])
export const keTimur = (t: Tumpukan, b: string, ...[z0, z1, y0, y1, x]: Rentang) => t.bidang(b, [x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1])
export const keBarat = (t: Tumpukan, b: string, ...[z0, z1, y0, y1, x]: Rentang) => t.bidang(b, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0])

/** A picture hung flat: `putar` 0 faces the hall from the stage wall (+Z). */
export function gambar(t: Tumpukan, b: string, w: number, h: number, p: Titik, putar: number) {
  t.tambah(b, new PlaneGeometry(w, h), new Matrix4().makeRotationY(putar).setPosition(...p))
}
/** Flat like the wall it hangs on: from outside the hall neither may cover the seats. */
export function berbingkai(t: Tumpukan, b: string, w: number, h: number, p: Titik, putar: number) {
  t.di(p[0], p[1], p[2], putar, () => {
    gambar(t, 'jati-kaki', w + 0.12, h + 0.12, [0, 0, 0.02], 0)
    gambar(t, b, w, h, [0, 0, 0.03], 0)
  })
}
/** Lamp light washing over a wall, on the wall itself. */
export const pijar = (t: Tumpukan, w: number, h: number, p: Titik, putar: number) => gambar(t, 'pijar', w, h, p, putar)
