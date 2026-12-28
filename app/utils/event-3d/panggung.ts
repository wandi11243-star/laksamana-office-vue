// The stage: platform, LED wall, the band's gear, the truss and what hangs on it.
// The beams themselves move, so they are in lampu.ts; their heads hang here.
import { CylinderGeometry, Matrix4, SphereGeometry, TorusGeometry } from 'three'
import type { Titik, Tumpukan } from './bangun'
import { gambar, keBarat, keSelatan, keTimur, pijar } from './dinding'
import { ATAP, BAWAH_PELAT, GEDUNG, LANTAI_2, TANGGA_PANGGUNG, TINGGI_PANGGUNG, keX as X, keZ as Z } from './ruang'

export interface Kotak { x: number, y: number, w: number, h: number }
/** Middle of the truss above the floor. */
const RANGKA = 5.85
/** Tilt of each hanging speaker box, top to bottom: five boxes (owner, Dec 2026), bent as far as the seven drawn before. */
export const SPEAKER = [0.04, 0.09, 0.19, 0.32, 0.47]

function ukuran(s: Kotak) {
  const [x0, x1, z0, z1] = [X(s.x), X(s.x + s.w), Z(GEDUNG.depan), Z(s.y + s.h)]
  return { x0, x1, z0, z1, cx: (x0 + x1) / 2, tz: z1 - 0.35, tx: (x1 - x0) / 2 + 0.55 }
}
/** The moving heads: a row at the front that lights the stage, one at the back that shoots over the hall. */
export function kepalaLampu(s: Kotak): { depan: Titik[], belakang: Titik[] } {
  const { cx, tx, tz, z0 } = ukuran(s)
  const baris = (n: number, lebar: number, z: number) => Array.from({ length: n }, (_, i): Titik => [cx + (i / (n - 1) - 0.5) * lebar, RANGKA - 0.42, z])
  return { depan: baris(9, 2 * tx - 2.6, tz), belakang: baris(6, 2 * tx - 3.6, z0 + 0.9) }
}

/** Lattice girder between two points: four chords and zigzag braces. */
function rangka(t: Tumpukan, a: Titik, b: Titik, s = 0.15) {
  const datar = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2])
  const panjang = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const n = Math.round(panjang / 0.5)
  const sudut = (k: number, i: number): Titik => {
    const p = [0, 1, 2].map(q => a[q]! + (b[q]! - a[q]!) * i / n)
    const u = k & 1 ? s : -s
    const v = k & 2 ? s : -s
    return datar ? [p[0]!, p[1]! + u, p[2]! + v] : [p[0]! + v, p[1]! + u, p[2]!]
  }
  for (let k = 0; k < 4; k++) t.batang('besi', sudut(k, 0), sudut(k, n), 0.022, 0.022, 5)
  for (let i = 0; i < n; i++) {
    const g = i % 2
    t.batang('besi', sudut(g, i), sudut(1 - g, i + 1), 0.011, 0.011, 4)
    t.batang('besi', sudut(2 + g, i), sudut(3 - g, i + 1), 0.011, 0.011, 4)
    t.batang('besi', sudut(g ? 3 : 1, i), sudut(g ? 1 : 3, i + 1), 0.011, 0.011, 4)
  }
}

/** Speaker boxes hanging in a curve. */
function speakerGantung(t: Tumpukan, x: number, y: number, z: number, putar: number) {
  t.di(x, y, z, putar, () => {
    t.kotak('besi', -0.55, 0, -0.35, 0.55, 0.06, 0.45)
    let [py, pz] = [-0.02, 0.06]
    for (const a of SPEAKER) {
      py -= 0.16 * Math.cos(a)
      pz -= 0.16 * Math.sin(a)
      t.balok('hitam', [0, py, pz], [1.0, 0.31, 0.62], [a, 0, 0])
      // the horn
      t.balok('abu', [0, py - Math.sin(a) * 0.31, pz + Math.cos(a) * 0.312], [0.3, 0.05, 0.006], [a, 0, 0])
      py -= 0.16 * Math.cos(a)
      pz -= 0.16 * Math.sin(a)
    }
    for (const s of [-0.4, 0.4]) t.batang('besi', [s, 0.06, 0], [s * 0.2, 1.2, 0], 0.012)
  })
}

function drum(t: Tumpukan, x: number, y: number, z: number) {
  t.di(x, y, z, 0.12, () => {
    const melintang = (nama: string, r: number, p: number, q: Titik) => t.tambah(nama, new CylinderGeometry(r, r, p, 28), new Matrix4().makeRotationX(Math.PI / 2).setPosition(...q))
    melintang('drum', 0.29, 0.42, [0, 0.3, 0.1])
    t.tambah('krom', new TorusGeometry(0.29, 0.014, 6, 32), new Matrix4().makeTranslation(0, 0.3, 0.315))
    melintang('hitam', 0.28, 0.012, [0, 0.3, 0.318])
    t.tambah('emas', new TorusGeometry(0.15, 0.006, 5, 28), new Matrix4().makeTranslation(0, 0.3, 0.325))
    const tong = (r: number, h: number, q: Titik, miring = 0) => {
      const m = new Matrix4().makeRotationX(miring).setPosition(...q)
      t.tambah('drum', new CylinderGeometry(r, r, h, 22), m)
      t.tambah('plastik', new CylinderGeometry(r * 0.97, r * 0.97, h + 0.012, 22), m)
      t.tambah('krom', new CylinderGeometry(r + 0.008, r + 0.008, 0.018, 22), new Matrix4().makeTranslation(0, h / 2, 0).premultiply(m))
    }
    tong(0.15, 0.22, [-0.19, 0.76, 0.02], 0.3)
    tong(0.16, 0.24, [0.19, 0.76, 0.02], 0.3)
    tong(0.21, 0.4, [0.56, 0.36, -0.25])
    tong(0.18, 0.15, [-0.5, 0.6, -0.28])
    for (const [cx, cy, cz, r] of [[-0.62, 1.12, 0.12, 0.2], [0.62, 1.18, 0.1, 0.24], [-0.78, 0.92, -0.3, 0.17]] as const) {
      t.tambah('emas', new CylinderGeometry(0.03, r, 0.025, 26), new Matrix4().makeRotationX(0.16).setPosition(cx, cy, cz))
      t.batang('krom', [cx, 0, cz], [cx, cy, cz], 0.011)
      for (const a of [0, 2.1, 4.2]) t.batang('krom', [cx, 0.28, cz], [cx + Math.cos(a) * 0.2, 0, cz + Math.sin(a) * 0.2], 0.008)
    }
    t.tabung('hitam', [0, 0.44, -0.62], 0.17, 0.17, 0.09, 18)
    t.tabung('krom', [0, 0, -0.62], 0.025, 0.025, 0.44, 8)
  })
}

function mikrofon(t: Tumpukan, x: number, y: number, z: number, tinggi = 1.45) {
  t.tabung('besi', [x, y, z], 0.13, 0.12, 0.03, 16)
  t.batang('besi', [x, y, z], [x, y + tinggi, z], 0.011)
  t.batang('besi', [x, y + tinggi, z], [x, y + tinggi + 0.12, z + 0.16], 0.012)
  t.tambah('abu', new SphereGeometry(0.032, 8, 6), new Matrix4().makeTranslation(x, y + tinggi + 0.14, z + 0.18))
}

/** The DJ desk: slate front with gold lines and the ship, the front towards the hall. */
export function mejaDj(t: Tumpukan) {
  t.kotak('dj', -1, 0, -0.4, 1, 1.08, 0.4)
  t.kotak('dj', -1.03, 1.08, -0.43, 1.03, 1.12, 0.43)
  for (const g of [-0.62, 0.62]) t.batang('emas', [g * 1.45, 0.08, 0.406], [g * 0.9, 1.02, 0.406], 0.012, 0.012, 4)
  t.batang('emas', [-0.558, 1.02, 0.406], [0.558, 1.02, 0.406], 0.01, 0.01, 4)
  gambar(t, 'logo', 0.55, 0.55, [0, 0.55, 0.41], 0)
  t.kotak('hitam', -0.75, 1.12, -0.25, -0.33, 1.19, 0.2)
  t.kotak('hitam', -0.25, 1.12, -0.25, 0.12, 1.21, 0.2)
  t.kotak('hitam', 0.2, 1.12, -0.25, 0.62, 1.19, 0.2)
  for (const d of [-0.54, 0.41]) t.tabung('krom', [d, 1.19, -0.02], 0.15, 0.15, 0.015, 24)
  t.kotak('biru', -0.2, 1.21, -0.2, 0.07, 1.215, -0.05)
  t.balok('abu', [0.8, 1.27, -0.12], [0.32, 0.22, 0.015], [-0.3, 0, 0])
}

export function panggung(t: Tumpukan, s: Kotak) {
  const { x0, x1, z0, z1, cx, tx, tz } = ukuran(s)
  const y = TINGGI_PANGGUNG
  t.kotak('hitam', x0, 0, z0, x1, y - 0.02, z1)
  t.kotak('panggung', x0 - 0.02, y - 0.02, z0, x1 + 0.02, y, z1 + 0.02)
  // the steps up, with a pale nosing on every tread
  const { y0: sy0, y1: sy1, anak, tapak } = TANGGA_PANGGUNG
  for (let i = 0; i < anak; i++) {
    const [ujung, h] = [x1 + (anak - i) * tapak, (i + 1) * y / (anak + 1)]
    t.kotak('hitam', x1, 0, Z(sy0), ujung, h, Z(sy1))
    t.kotak('abu', ujung - 0.03, h, Z(sy0), ujung + 0.004, h + 0.006, Z(sy1))
  }

  // LED wall
  const [lw, lh] = [6.7, 3.77]
  const ly = y + 0.9
  const [fx0, fx1, fy0, fy1] = [cx - lw / 2 - 0.12, cx + lw / 2 + 0.12, ly - 0.12, ly + lh + 0.12]
  keSelatan(t, 'hitam', fx0, fx1, fy0, fy1, z0 + 0.16)
  keTimur(t, 'hitam', z0, z0 + 0.16, fy0, fy1, fx1)
  keBarat(t, 'hitam', z0, z0 + 0.16, fy0, fy1, fx0)
  gambar(t, 'led', lw, lh, [cx, ly + lh / 2, z0 + 0.17], 0)

  t.di(cx - 1.5, y, z0 + 2.0, 0.06, () => mejaDj(t))
  // keyboard on its X stand, angled to the middle
  t.di(cx - 3.75, y, z0 + 2.3, 0.7, () => {
    t.kotak('hitam', -0.62, 0.86, -0.17, 0.62, 0.95, 0.17)
    t.kotak('plastik', -0.57, 0.95, -0.15, 0.57, 0.957, -0.01)
    for (const g of [-0.3, 0.3]) {
      t.batang('besi', [g, 0, -0.3], [g, 0.86, 0.15], 0.018)
      t.batang('besi', [g, 0, 0.3], [g, 0.86, -0.15], 0.018)
    }
  })
  mikrofon(t, cx - 3.3, y, z0 + 3.0, 1.3)
  drum(t, cx + 1.55, y, z0 + 2.0)
  // amp rack: red sides, rows of small lights
  t.di(cx + 3.9, y, z0 + 1.1, -0.15, () => {
    t.kotak('merah', -0.5, 0.06, -0.35, 0.5, 1.12, 0.35)
    t.kotak('hitam', -0.44, 0.1, 0.35, 0.44, 1.08, 0.37)
    for (let i = 0; i < 6; i++) t.kotak('biru', -0.36, 0.2 + i * 0.14, 0.37, -0.36 + 0.1 + (i % 3) * 0.12, 0.225 + i * 0.14, 0.375)
    t.kotak('hitam', -0.4, 1.12, -0.25, 0.4, 1.24, 0.25)
  })
  // floor monitors look at the band
  for (const m of [-1.5, 0.35]) {
    t.di(cx + m, y, z1 - 0.75, 0, () => {
      t.profil('hitam', [[-0.28, 0], [0.24, 0], [0.24, 0.3], [0.1, 0.42], [-0.28, 0.08]], 0.7, [-0.35, 0, 0])
    })
  }
  mikrofon(t, cx - 0.55, y, z1 - 1.5)
  mikrofon(t, cx + 0.9, y, z1 - 1.7)
  t.kotak('hitam', x0 + 0.1, y, z1 - 0.75, x0 + 0.75, y + 0.62, z1 - 0.1)
  // the gold pillar at the corner
  t.di(x0 - 0.28, 0, z1 + 0.1, 0.35, () => {
    t.kotak('hitam', -0.13, 0, -0.13, 0.13, 0.12, 0.13)
    t.kotak('emas', -0.1, 0.12, -0.1, 0.1, 1.75, 0.1)
    for (const a of [-1, 1]) for (const b of [-1, 1]) t.kotak('lampu', a * 0.105 - 0.012, 0.12, b * 0.105 - 0.012, a * 0.105 + 0.012, 1.75, b * 0.105 + 0.012)
    gambar(t, 'tanda-la', 0.42, 0.42, [0, 1.98, 0.03], 0)
    t.kotak('hitam', -0.03, 1.75, -0.02, 0.03, 2.0, 0.02)
  })

  // truss with moving heads, and the two hanging speakers
  const ty = RANGKA
  rangka(t, [cx - tx, ty, tz], [cx + tx, ty, tz])
  for (const g of [-1, 1]) rangka(t, [cx + g * tx, ty, z0 + 0.5], [cx + g * tx, ty, tz])
  rangka(t, [cx - tx, ty, z0 + 0.9], [cx + tx, ty, z0 + 0.9])
  const { depan, belakang } = kepalaLampu(s)
  // the yokes the heads swing in
  for (const [lx, ly2, lz] of [...depan, ...belakang]) {
    t.kotak('hitam', lx - 0.13, ly2 + 0.2, lz - 0.1, lx + 0.13, ly2 + 0.28, lz + 0.1)
    for (const g of [-1, 1]) t.kotak('hitam', lx + g * 0.13 - 0.015, ly2 - 0.05, lz - 0.05, lx + g * 0.13 + 0.015, ly2 + 0.22, lz + 0.05)
  }
  for (const g of [-1, 1]) {
    speakerGantung(t, cx + g * (tx + 0.05), ty - 0.5, tz + 0.35, -g * 0.12)
    for (const z of [z0 + 0.9, tz]) t.batang('besi', [cx + g * (tx - 0.6), ty + 0.15, z], [cx + g * (tx - 1.4), ATAP.depan + (z - z0) * 0.24, z], 0.012, 0.012, 4)
  }
}

/** The wall behind the stage, up to the roof, with warm light from the floor. */
export function dindingDepan(t: Tumpukan) {
  const z = Z(GEDUNG.depan)
  const [x0, x1] = [X(GEDUNG.kiri), X(GEDUNG.kanan)]
  keSelatan(t, 'dinding', x0, x1, 0, ATAP.depan, z)
  for (const x of [490, 1130, 2560, 3015]) t.kotak('baja', X(x) - 0.1, 0, z, X(x) + 0.1, ATAP.depan, z + 0.1)
  t.kotak('baja', X(2560), BAWAH_PELAT, z, X(3015), LANTAI_2, z + 0.12)
  t.kotak('baja', X(490), BAWAH_PELAT, z, X(1130), LANTAI_2, z + 0.12)
  for (const x of [620, 990, 2700, 2900]) pijar(t, 2.6, 6.4, [X(x), 1.5, z + 0.03], 0)
}
