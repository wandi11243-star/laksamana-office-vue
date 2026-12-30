// The tables of the hall after the owner's photos. A plan has fewer than a
// hundred of them, so they are not instanced: all tables of a floor are merged
// into one mesh per material.
import { BufferGeometry, CircleGeometry, CylinderGeometry, Float32BufferAttribute, Matrix4, TorusGeometry } from 'three'
import type { Titik, Tumpukan } from './bangun'
import { mejaDj } from './panggung'
import type { MejaRuang } from './perabot'
import { SOFA_U } from './ruang'

const SISI = [-1, 1] as const

/** Four round, tapering legs that lean outwards. */
function kakiJati(t: Tumpukan, cx: number, w: number, d: number, atas: number, r = 0.027) {
  for (const x of SISI) for (const z of SISI) t.batang('jati-kaki', [cx + x * (w / 2 - 0.045), 0, z * (d / 2 - 0.045)], [cx + x * (w / 2 - 0.105), atas, z * (d / 2 - 0.105)], r * 0.62, r, 8)
}

/** Tissue box, ashtray and the ordering QR, as on every table in the photos. */
function perlengkapan(t: Tumpukan, atas: number, x: number, z: number, asbak = true) {
  t.kotak('hitam', x - 0.065, atas, z - 0.06, x + 0.065, atas + 0.105, z + 0.06)
  // the slot is full of white paper, one sheet pulled up out of it
  t.papan('tisu', x, atas + 0.11, z, 0.094, 0.062, 0.006, 0.03, 2)
  t.tabung('tisu', [x - 0.01, atas + 0.108, z], 0.012, 0.036, 0.042, 5)
  t.tabung('tisu', [x + 0.016, atas + 0.108, z + 0.006], 0.008, 0.024, 0.062, 4)
  if (!asbak) return
  t.tabung('plastik', [x + 0.15, atas, z + 0.02], 0.06, 0.064, 0.028, 12)
  t.tabung('oranye', [x + 0.15, atas + 0.028, z + 0.02], 0.056, 0.05, 0.02, 12)
}
function qr(t: Tumpukan, atas: number, x: number, z: number) {
  t.kotak('hitam', x - 0.05, atas, z - 0.05, x + 0.05, atas + 0.004, z + 0.05)
  t.kotak('plastik', x - 0.036, atas + 0.004, z - 0.036, x + 0.01, atas + 0.006, z + 0.01)
}

function jati(t: Tumpukan, w: number, d: number, asbak = true) {
  const atas = 0.755
  // R1, R3 and R5 are two tables end to end
  const buah = w > 2.2 ? 2 : 1
  const lebar = w / buah
  for (let i = 0; i < buah; i++) {
    const cx = (i - (buah - 1) / 2) * lebar
    t.papan('jati', cx, atas, 0, lebar - 0.006, d, 0.036, 0.06)
    kakiJati(t, cx, lebar, d, atas - 0.036)
    perlengkapan(t, atas, cx - 0.06, 0.02, asbak)
  }
  qr(t, atas, w / 2 - 0.12, d / 2 - 0.1)
}

function jatiBundar(t: Tumpukan, w: number) {
  const r = Math.min(w / 2, 0.47)
  t.tabung('jati-samping', [0, 0.72, 0], r - 0.004, r, 0.03, 32)
  t.papan('jati', 0, 0.756, 0, r * 2, r * 2, 0.012, r, 10)
  kakiJati(t, 0, r * 1.5, r * 1.5, 0.72)
  perlengkapan(t, 0.756, -0.05, 0)
}

/**
 * KC: the round glass patio table of the photo. Hammered glass in a thin brown
 * steel ring, a cross of flat bars under the glass, four legs that splay out
 * and kick out again at the foot.
 */
function kaca(t: Tumpukan, w: number) {
  const r = Math.min(w / 2, 0.36)
  const atas = 0.7
  const datar = (y: number) => new Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, y, 0)
  t.tambah('kaca-meja', new CircleGeometry(r - 0.006, 40), datar(atas - 0.004))
  // the ring: a flat band round the edge with a rolled lip on top
  t.tambah('rangka-cokelat', new CylinderGeometry(r, r, 0.026, 40, 1, true), new Matrix4().makeTranslation(0, atas - 0.013, 0))
  t.tambah('rangka-cokelat', new TorusGeometry(r - 0.002, 0.007, 5, 40), datar(atas))
  for (const a of [0, Math.PI / 2]) {
    const [c, s] = [Math.cos(a) * (r - 0.01), Math.sin(a) * (r - 0.01)]
    t.batang('rangka-cokelat', [-c, atas - 0.018, -s], [c, atas - 0.018, s], 0.007, 0.007, 4)
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2
    const di = (jari: number, y: number): Titik => [Math.cos(a) * jari, y, Math.sin(a) * jari]
    t.batang('rangka-cokelat', di(r * 0.55, atas - 0.02), di(r * 0.78, 0.07), 0.009, 0.009, 6)
    t.batang('rangka-cokelat', di(r * 0.78, 0.07), di(r * 0.98, 0.008), 0.009, 0.009, 6)
  }
  qr(t, atas, 0.12, -0.12)
}

/** BM tables: a black cloth that falls to the floor in folds. */
function taplak(t: Tumpukan, w: number) {
  const r = w / 2
  const atas = 0.765
  const n = 72
  const baris = 6
  const jari = (a: number, s: number) => r + s ** 1.4 * (0.05 + 0.03 * Math.sin(9 * a) + 0.018 * Math.sin(17 * a + 1.3)) + 0.004
  const titik = (i: number, j: number) => {
    const a = i / n * 2 * Math.PI
    const s = j / baris
    const q = jari(a, s)
    return [Math.cos(a) * q, atas - 0.006 - s * (atas - 0.03 + 0.012 * Math.sin(9 * a)), Math.sin(a) * q]
  }
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  for (let j = 0; j <= baris; j++) {
    for (let i = 0; i <= n; i++) {
      pos.push(...titik(i, j))
      uv.push(i / n * 3, j / baris)
    }
  }
  for (let j = 0; j < baris; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i
      idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  t.tambah('taplak', g)
  t.tambah('taplak', new CylinderGeometry(r + 0.004, r + 0.004, 0.012, 48), new Matrix4().makeTranslation(0, atas - 0.006, 0))
  // the table sign on its chrome stand
  t.tabung('krom', [0.06, atas, 0], 0.045, 0.04, 0.01, 16)
  t.batang('krom', [0.06, atas, 0], [0.06, atas + 0.3, 0], 0.004)
  t.kotak('plastik', 0.0, atas + 0.24, -0.003, 0.12, atas + 0.42, 0.003)
}

/** Two-seat extension: white folding table on crossed black legs, drawn close to its chairs. */
function lipat(t: Tumpukan, m: MejaRuang) {
  const panjangZ = m.d >= m.w
  const panjang = Math.max(m.w, m.d) * 0.94
  const lebar = 0.6
  const atas = 0.745
  // the chairs all sit on one side: the table moves up to them
  const n = Math.max(1, m.kursi.length)
  const arahX = m.kursi.reduce((a, k) => a + k.x - m.x, 0) / n
  const arahZ = m.kursi.reduce((a, k) => a + k.z - m.z, 0) / n
  const gx = panjangZ ? Math.sign(arahX) * Math.min(0.14, Math.max(0, m.w / 2 - lebar / 2)) : 0
  const gz = panjangZ ? 0 : Math.sign(arahZ) * Math.min(0.08, Math.max(0, m.d / 2 - lebar / 2))
  t.papan('plastik', gx, atas, gz, panjangZ ? lebar : panjang, panjangZ ? panjang : lebar, 0.045, 0.09)
  // folding legs: two pairs that cross under the middle, each on its own foot bar
  const di = (sepanjang: number, y: number, lintang: number): [number, number, number] => (panjangZ ? [gx + lintang, y, gz + sepanjang] : [gx + sepanjang, y, gz + lintang])
  const [kaki, bahu] = [panjang / 2 - 0.16, panjang / 2 - 0.26]
  for (const s of SISI) {
    t.batang('besi', di(s * kaki, 0.02, -0.25), di(s * kaki, 0.02, 0.25), 0.015)
    for (const a of [-0.075, 0.075]) t.batang('besi', di(s * kaki, 0.02, a + s * 0.015), di(-s * bahu, atas - 0.045, a + s * 0.015), 0.0125)
  }
  perlengkapan(t, atas, gx - 0.04, gz)
}

/** The bigger extensions: a long dark top on folding legs. */
function panjangGelap(t: Tumpukan, w: number, d: number) {
  const atas = 0.75
  t.papan('papan-gelap', 0, atas, 0, w * 0.96, d * 0.96, 0.04, 0.02)
  const z = d >= w
  const p = Math.max(w, d) / 2 - 0.22
  const l = Math.min(w, d) / 2 - 0.12
  for (const s of SISI) {
    const di = (a: number, y: number): [number, number, number] => (z ? [a, y, s * p] : [s * p, y, a])
    t.batang('besi', di(-l, 0), di(-l, atas - 0.04), 0.014)
    t.batang('besi', di(l, 0), di(l, atas - 0.04), 0.014)
    t.batang('besi', di(-l, 0.08), di(l, 0.08), 0.012)
  }
  perlengkapan(t, atas, 0, 0)
}

/** Lantai 2 left: low coffee table with a slatted shelf. */
function kopi(t: Tumpukan, w: number, d: number, atas: number) {
  t.papan('jati', 0, atas, 0, w, d, 0.03, 0.05)
  kakiJati(t, 0, w, d, atas - 0.03, 0.022)
  const bilah = 6
  for (let i = 0; i < bilah; i++) {
    const s = (i / (bilah - 1) - 0.5)
    if (w >= d) t.balok('jati-kaki', [0, atas * 0.45, s * (d - 0.2)], [w - 0.16, 0.012, 0.028])
    else t.balok('jati-kaki', [s * (w - 0.2), atas * 0.45, 0], [0.028, 0.012, d - 0.16])
  }
  qr(t, atas, w / 2 - 0.1, d / 2 - 0.08)
}

/** Tables 81–87: brown top, black square frame. */
function rangka(t: Tumpukan, w: number, d: number) {
  const atas = 0.765
  t.papan('cokelat', 0, atas, 0, w, d, 0.012, 0.01)
  t.kotak('cokelat-tepi', -w / 2, atas - 0.05, -d / 2, w / 2, atas - 0.012, d / 2)
  const [x, z] = [w / 2 - 0.03, d / 2 - 0.03]
  for (const a of SISI) {
    for (const b of SISI) t.kotak('besi', a * x - 0.02, 0, b * z - 0.02, a * x + 0.02, atas - 0.05, b * z + 0.02)
    t.kotak('besi', -x, 0.58, a * z - 0.015, x, 0.62, a * z + 0.015)
    t.kotak('besi', a * x - 0.015, 0.58, -z, a * x + 0.015, 0.62, z)
  }
  qr(t, atas, w / 2 - 0.1, -d / 2 + 0.1)
}

/** The U booth around its own seats: walnut base and backs, leather corners, table on one foot. */
function sofa(t: Tumpukan, m: MejaRuang) {
  const atas = 0.755
  t.papan('marmer', 0, atas, 0, m.w, m.d, 0.045, 0.012)
  t.kotak('besi', -0.06, 0.03, -0.06, 0.06, atas - 0.045, 0.06)
  t.kotak('besi', -0.28, 0, -0.24, 0.28, 0.025, 0.24)
  perlengkapan(t, atas, -0.05, 0)

  const [x0, x1, z0, z1] = [-SOFA_U.kiri, SOFA_U.kanan, -SOFA_U.sisi, SOFA_U.sisi]
  const dalam = 0.62
  const tebal = 0.06
  const tinggi = 1
  const dudukan = 0.35
  const lengan = [[z0, z0 + dalam], [z1 - dalam, z1]] as const
  for (const [a, b] of lengan) t.kotak('lapis', x0, 0, a, x1, dudukan, b)
  t.kotak('lapis', x0, 0, z0 + dalam, x0 + dalam, dudukan, z1 - dalam)
  // backs with a lighter rail on top
  t.kotak('lapis', x0, dudukan, z0, x0 + tebal, tinggi, z1)
  t.kotak('lapis', x0, dudukan, z0, x1, tinggi, z0 + tebal)
  t.kotak('lapis', x0, dudukan, z1 - tebal, x1, tinggi, z1)
  t.kotak('lapis-tepi', x0 - 0.02, tinggi, z0 - 0.02, x0 + 0.13, tinggi + 0.025, z1 + 0.02)
  t.kotak('lapis-tepi', x0 - 0.02, tinggi, z0 - 0.02, x1, tinggi + 0.025, z0 + 0.13)
  t.kotak('lapis-tepi', x0 - 0.02, tinggi, z1 - 0.13, x1, tinggi + 0.025, z1 + 0.02)
  // leather under and behind the numbered seats, so the booth reads as one piece
  for (const [a, b, dinding] of [[z0 + tebal, z0 + dalam, z0 + tebal], [z1 - dalam, z1 - tebal, z1 - tebal - 0.07]] as const) {
    t.kotak('kulit', x0 + tebal, dudukan, a, x1 - 0.02, dudukan + 0.08, b)
    t.kotak('kulit', x0 + tebal, dudukan, dinding, x1 - 0.02, tinggi - 0.06, dinding + 0.07)
  }
  t.kotak('kulit', x0 + tebal, dudukan, z0 + dalam, x0 + dalam, dudukan + 0.08, z1 - dalam)
  t.kotak('kulit', x0 + tebal, dudukan, z0 + tebal, x0 + tebal + 0.07, tinggi - 0.06, z1 - tebal)
}

export function susunMeja(t: Tumpukan, m: MejaRuang) {
  t.di(m.x, m.y, m.z, m.putar, () => {
    switch (m.jenis) {
      case 'jati':
      case 'jati-bangku': return jati(t, m.w, m.d)
      case 'jati-bundar': return jatiBundar(t, m.w)
      case 'kaca': return kaca(t, m.w)
      case 'bm': return taplak(t, m.w)
      case 'lipat': return lipat(t, m)
      case 'panjang': return panjangGelap(t, m.w, m.d)
      case 'sofa-u': return sofa(t, m)
      case 'kopi': return kopi(t, m.w, m.d, 0.45)
      case 'kecil': return kopi(t, m.w, m.d, 0.52)
      case 'rangka': return rangka(t, m.w, m.d)
      case 'dj': return mejaDj(t)
      // the counter along the rail stands there already (gedung.ts)
      case 'bar':
    }
  })
}
