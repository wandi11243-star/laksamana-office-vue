// Small building kit for the 3D hall: shapes are collected per material and
// merged, so a whole building costs one draw call per material.
//
// Metres, Y up. Texture coordinates are metres too: a wood texture repeats at
// the same size on a table top and on a wall panel.
import type { Matrix4 } from 'three'
import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Euler, ExtrudeGeometry, Float32BufferAttribute, Matrix4 as M4, Quaternion, Shape, ShapeGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { CAT } from './cat'

export type Titik = [number, number, number]
/** One merged geometry per material name. */
export type Bagian = Map<string, BufferGeometry>

const ATAS = new Vector3(0, 1, 0)

/** Same layout for every shape, or they cannot be merged. */
function rata(g: BufferGeometry): BufferGeometry {
  const r = g.index ? g.toNonIndexed() : g
  if (r !== g) g.dispose()
  for (const n of Object.keys(r.attributes)) if (!['position', 'normal', 'uv'].includes(n)) r.deleteAttribute(n)
  r.clearGroups()
  return r
}

/** A box whose texture runs in metres on every side. */
function kotakUv(w: number, h: number, d: number): BufferGeometry {
  const g = new BoxGeometry(w, h, d)
  const uv = g.attributes.uv!
  const sisi: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
  for (let i = 0; i < uv.count; i++) {
    const [a, b] = sisi[Math.floor(i / 4)]!
    uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b)
  }
  return g
}

/** A rounded rectangle, centred. */
export function persegiBulat(w: number, d: number, r: number): Shape {
  const s = new Shape()
  const x = w / 2
  const y = d / 2
  const j = Math.min(r, x, y)
  s.moveTo(-x + j, -y)
  s.lineTo(x - j, -y)
  s.quadraticCurveTo(x, -y, x, -y + j)
  s.lineTo(x, y - j)
  s.quadraticCurveTo(x, y, x - j, y)
  s.lineTo(-x + j, y)
  s.quadraticCurveTo(-x, y, -x, y - j)
  s.lineTo(-x, -y + j)
  s.quadraticCurveTo(-x, -y, -x + j, -y)
  return s
}

export class Tumpukan {
  private isi = new Map<string, BufferGeometry[]>()
  /** applied to everything added until it is changed */
  private letak = new M4()

  /** Work in the frame of something that stands at (x, y, z), turned by `putar`. */
  di(x: number, y: number, z: number, putar: number, kerja: () => void) {
    const lama = this.letak
    this.letak = lama.clone().multiply(new M4().makeRotationY(putar).setPosition(x, y, z))
    kerja()
    this.letak = lama
  }

  /** `bahan` = a surface of bahan.ts, or a paint of cat.ts. */
  tambah(bahan: string, g: BufferGeometry, m?: Matrix4) {
    const r = rata(g)
    if (m) r.applyMatrix4(m)
    r.applyMatrix4(this.letak)
    const cat = CAT[bahan]
    if (cat) {
      const c = new Color(cat)
      r.setAttribute('color', new Float32BufferAttribute(Array.from({ length: r.attributes.position!.count }, () => [c.r, c.g, c.b]).flat(), 3))
    }
    const kunci = cat ? 'cat' : bahan
    const daftar = this.isi.get(kunci)
    if (daftar) daftar.push(r)
    else this.isi.set(kunci, [r])
  }

  /** Box between two corners. */
  kotak(bahan: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    const g = kotakUv(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0))
    this.tambah(bahan, g, new M4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
  }

  /** Box around its middle, turned. */
  balok(bahan: string, p: Titik, ukuran: Titik, rot: Titik = [0, 0, 0]) {
    this.tambah(bahan, kotakUv(...ukuran), new M4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...rot)), new Vector3(1, 1, 1)))
  }

  /** Upright cylinder or cone standing on `p`. */
  tabung(bahan: string, p: Titik, rBawah: number, rAtas: number, tinggi: number, seg = 14) {
    this.tambah(bahan, new CylinderGeometry(rAtas, rBawah, tinggi, seg), new M4().makeTranslation(p[0], p[1] + tinggi / 2, p[2]))
  }

  /** Bar from a to b; `rb` = radius at b. Four sides make a square section. */
  batang(bahan: string, a: Titik, b: Titik, ra: number, rb = ra, seg = 6) {
    const va = new Vector3(...a)
    const arah = new Vector3(...b).sub(va)
    const panjang = arah.length()
    const g = new CylinderGeometry(rb, ra, panjang, seg)
    if (seg === 4) g.rotateY(Math.PI / 4)
    const q = new Quaternion().setFromUnitVectors(ATAS, arah.normalize())
    this.tambah(bahan, g, new M4().compose(va.addScaledVector(arah, panjang / 2), q, new Vector3(1, 1, 1)))
  }

  /** Rounded slab lying flat, its top at `atas`. The grain runs along the longer side. */
  papan(bahan: string, cx: number, atas: number, cz: number, w: number, d: number, tebal: number, r: number, lurus = 4) {
    this.tambah(bahan, papanGeo(w, d, tebal, r, lurus), new M4().makeTranslation(cx, atas, cz))
  }

  /** Four corners, counter-clockwise as seen from the side that shows. Only that side is drawn. */
  bidang(bahan: string, a: Titik, b: Titik, c: Titik, d: Titik) {
    const [va, vb, vc, vd] = [a, b, c, d].map(p => new Vector3(...p)) as [Vector3, Vector3, Vector3, Vector3]
    const n = vb.clone().sub(va).cross(vc.clone().sub(va)).normalize()
    const lebar = va.distanceTo(vb)
    const tinggi = va.distanceTo(vd)
    const g = new BufferGeometry()
    const p = [va, vb, vc, va, vc, vd]
    const uv = [[0, 0], [lebar, 0], [lebar, tinggi], [0, 0], [lebar, tinggi], [0, tinggi]]
    g.setAttribute('position', new Float32BufferAttribute(p.flatMap(v => v.toArray()), 3))
    g.setAttribute('normal', new Float32BufferAttribute(p.flatMap(() => n.toArray()), 3))
    g.setAttribute('uv', new Float32BufferAttribute(uv.flat(), 2))
    this.tambah(bahan, g)
  }

  /** A flat outline (with holes) at height y, seen from above (`naik`) or below. Points are [x, z]. */
  denah(bahan: string, luar: [number, number][], lubang: [number, number][][], y: number, naik: boolean) {
    const s = garis(luar)
    s.holes.push(...lubang.map(garis))
    const g = new ShapeGeometry(s)
    // shape x → X, shape y → Z
    g.applyMatrix4(new M4().makeRotationX(Math.PI / 2))
    if (naik) balik(g)
    this.tambah(bahan, g, new M4().makeTranslation(0, y, 0))
  }

  /** A side profile [along, up] pushed sideways: stairs, wedges, ramps. `lebar` runs along +X. */
  profil(bahan: string, titik: [number, number][], lebar: number, p: Titik, putar = 0) {
    const g = new ExtrudeGeometry(garis(titik), { depth: lebar, bevelEnabled: false, steps: 1 })
    // profile: x → Z, y → Y, depth → X
    g.applyMatrix4(new M4().makeBasis(new Vector3(0, 0, 1), new Vector3(0, 1, 0), new Vector3(1, 0, 0)))
    balik(g)
    this.tambah(bahan, g, new M4().makeRotationY(putar).setPosition(...p))
  }

  jadi(): Bagian {
    const hasil: Bagian = new Map()
    for (const [bahan, daftar] of this.isi) {
      hasil.set(bahan, mergeGeometries(daftar))
      for (const g of daftar) g.dispose()
    }
    this.isi.clear()
    return hasil
  }
}

function garis(titik: [number, number][]): Shape {
  const s = new Shape()
  titik.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  s.closePath()
  return s
}

/** Turn a mirrored or upside-down surface right side out. */
function balik(g: BufferGeometry) {
  if (g.index) {
    const i = g.index
    for (let n = 0; n < i.count; n += 3) {
      const a = i.getX(n)
      i.setX(n, i.getX(n + 1))
      i.setX(n + 1, a)
    }
  }
  else {
    for (const nama of ['position', 'normal', 'uv']) {
      const at = g.attributes[nama]!
      for (let n = 0; n < at.count; n += 3) {
        for (let k = 0; k < at.itemSize; k++) {
          const a = at.getComponent(n, k)
          at.setComponent(n, k, at.getComponent(n + 1, k))
          at.setComponent(n + 1, k, a)
        }
      }
    }
  }
  g.computeVertexNormals()
}

/** Rounded slab with its top at y = 0. */
export function papanGeo(w: number, d: number, tebal: number, r: number, lurus = 4): BufferGeometry {
  const b = Math.min(0.006, tebal / 4)
  const g = new ExtrudeGeometry(persegiBulat(w - 2 * b, d - 2 * b, r), { depth: tebal - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: lurus, steps: 1 })
  // shape x → X, shape y → −Z, depth → Y
  g.rotateX(-Math.PI / 2)
  g.translate(0, -tebal + b, 0)
  if (d > w) {
    const uv = g.attributes.uv!
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i))
  }
  return g
}

/**
 * A band bent around an ellipse, for chair backs. The angle is 0 at the back
 * (+Z) and grows to the right hand; `bawah` / `atas` give its edges.
 */
export function pita(o: { rx: number, rz: number, cz?: number, sudut: number, seg: number, tebal: number, bawah: (a: number) => number, atas: (a: number) => number }): BufferGeometry {
  const pos: number[] = []
  const nor: number[] = []
  const uv: number[] = []
  const cz = o.cz ?? 0
  const di = (a: number, t: number, y: number): Titik => {
    const n = [Math.sin(a) / o.rx, Math.cos(a) / o.rz] as const
    const p = Math.hypot(...n)
    return [o.rx * Math.sin(a) + n[0] / p * t, y, cz + o.rz * Math.cos(a) + n[1] / p * t]
  }
  const segi = (a: Titik, b: Titik, c: Titik, d: Titik, na: Titik, nb: Titik) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d)
    nor.push(...na, ...nb, ...nb, ...na, ...nb, ...na)
    uv.push(0, 0, 0.1, 0, 0.1, 0.1, 0, 0, 0.1, 0.1, 0, 0.1)
  }
  const luar = (a: number): Titik => {
    const n = [Math.sin(a) / o.rx, Math.cos(a) / o.rz] as const
    const p = Math.hypot(...n)
    return [n[0] / p, 0, n[1] / p]
  }
  const h = o.tebal / 2
  for (let i = 0; i < o.seg; i++) {
    const a = -o.sudut + 2 * o.sudut * i / o.seg
    const b = -o.sudut + 2 * o.sudut * (i + 1) / o.seg
    const [ab, aa, bb, ba] = [o.bawah(a), o.atas(a), o.bawah(b), o.atas(b)]
    const [na, nb] = [luar(a), luar(b)]
    const neg = (n: Titik): Titik => [-n[0], 0, -n[2]]
    segi(di(a, h, ab), di(b, h, bb), di(b, h, ba), di(a, h, aa), na, nb)
    segi(di(b, -h, bb), di(a, -h, ab), di(a, -h, aa), di(b, -h, ba), neg(nb), neg(na))
    segi(di(a, h, aa), di(b, h, ba), di(b, -h, ba), di(a, -h, aa), [0, 1, 0], [0, 1, 0])
    segi(di(a, -h, ab), di(b, -h, bb), di(b, h, bb), di(a, h, ab), [0, -1, 0], [0, -1, 0])
  }
  for (const [a, tanda] of [[-o.sudut, -1], [o.sudut, 1]] as const) {
    const n: Titik = [Math.cos(a) * tanda, 0, -Math.sin(a) * tanda]
    const [q1, q2, q3, q4] = [di(a, -h, o.bawah(a)), di(a, h, o.bawah(a)), di(a, h, o.atas(a)), di(a, -h, o.atas(a))]
    if (tanda < 0) segi(q1, q2, q3, q4, n, n)
    else segi(q2, q1, q4, q3, n, n)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return g
}

/** The same "random" on every machine: a plant or a wood grain never jumps between two loads. */
export function acak(benih: number): () => number {
  let s = benih >>> 0
  return () => {
    s = (s + 0x6D2B79F5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
