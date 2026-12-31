// The hall itself: what the 2D plan leaves out and the photos show. Walls are
// drawn from the inside only, so from above and outside the hall lies open.
//
// Three groups: `dasar` always shows; `lantai2` is the balcony, hidden while the
// crew works on Lantai 1 from above; `dalam` is what hangs overhead and only
// shows to someone sitting in the hall.
import { Matrix4, SphereGeometry } from 'three'
import type { Bagian, Titik } from './bangun'
import { Tumpukan } from './bangun'
import { langitBar, sisiKiri } from './bar'
import { berbingkai, gambar, keBarat, keSelatan, keTimur, keUtara, pijar } from './dinding'
import type { Kotak } from './panggung'
import { dindingDepan, panggung } from './panggung'
import { ATAP, BALKON, BANGKU_DINDING, BAWAH_PELAT, GEDUNG, LANTAI_2, LUBANG_TANGGA_KANAN, M, OPERATOR_L2, PINTU_BESI, RUANG_KACA, TANGGA_KANAN, TANGGA_KIRI, TIANG, UJUNG_BAR_SAMPING, keX as X, keZ as Z } from './ruang'

export interface Gedung { dasar: Bagian, lantai2: Bagian, dalam: Bagian, perabotKaca: Bagian }

/** Rise of one stair. */
const TANJAK = 0.175

/** Something fixed to the back wall, standing out by `tebal`: only its hall side and its cheeks are drawn. */
function menempelDinding(t: Tumpukan, b: string, x: number, lebar: number, y0: number, y1: number, tebal: number) {
  const z = Z(GEDUNG.dinding)
  keUtara(t, b, x - lebar / 2, x + lebar / 2, y0, y1, z - tebal)
  keTimur(t, b, z - tebal, z, y0, y1, x + lebar / 2)
  keBarat(t, b, z - tebal, z, y0, y1, x - lebar / 2)
}

// ── rails and stairs ─────────────────────────────────────────────────────────
/** Balcony rail between two points [x, z]: posts, two top bars, a foot bar, steel mesh. */
function pagar(t: Tumpukan, a: [number, number], b: [number, number], y: number) {
  const panjang = Math.hypot(b[0] - a[0], b[1] - a[1])
  const n = Math.max(1, Math.round(panjang / 1.35))
  const di = (s: number, h: number): Titik => [a[0] + (b[0] - a[0]) * s, y + h, a[1] + (b[1] - a[1]) * s]
  for (let i = 0; i <= n; i++) t.batang('besi', di(i / n, 0), di(i / n, 1.08), 0.032, 0.032, 4)
  t.batang('besi', di(0, 1.08), di(1, 1.08), 0.042, 0.042, 4)
  t.batang('besi', di(0, 0.96), di(1, 0.96), 0.02, 0.02, 4)
  t.batang('besi', di(0, 0.1), di(1, 0.1), 0.02, 0.02, 4)
  t.bidang('jaring', di(0, 0.1), di(1, 0.1), di(1, 0.96), di(0, 0.96))
}

interface Deret {
  /** the low end, at the corner the width runs from */
  p: Titik
  lebar: number
  n: number
  tapak: number
  /** 0 climbs away from the stage, π towards it, π/2 to the right, −π/2 to the left */
  putar: number
  /** which sides are open: near the origin, far from it */
  pagar: [boolean, boolean]
  menggantung?: boolean
}
/** One flight: sawtooth treads with a warm strip under every nosing. */
function tangga(t: Tumpukan, d: Deret) {
  t.di(...d.p, d.putar, () => {
    const naik = d.n * TANJAK
    const jauh = d.n * d.tapak
    const luar: [number, number][] = [[0, d.menggantung ? -0.2 : 0]]
    for (let i = 0; i < d.n; i++) luar.push([i * d.tapak, (i + 1) * TANJAK], [(i + 1) * d.tapak, (i + 1) * TANJAK])
    luar.push([jauh, naik - 0.34], ...(d.menggantung ? [] : [[0.34 * d.tapak / TANJAK, 0] as [number, number]]))
    t.profil('anak-tangga', luar, d.lebar, [0, 0, 0])
    for (let i = 0; i < d.n; i++) t.kotak('lampu-tangga', 0.05, (i + 1) * TANJAK - 0.05, i * d.tapak - 0.012, d.lebar - 0.05, (i + 1) * TANJAK - 0.026, i * d.tapak + 0.002)
    d.pagar.forEach((ada, i) => {
      if (!ada) return
      const x = i ? d.lebar - 0.03 : 0.03
      const di = (s: number, h: number): Titik => [x, s * naik + h, s * jauh]
      for (const s of [0, 0.5, 1]) t.batang('besi', di(s, 0), di(s, 1.02), 0.026, 0.026, 4)
      t.batang('besi', di(0, 1.02), di(1, 1.02), 0.034, 0.034, 4)
      t.batang('besi', di(0, 0.9), di(1, 0.9), 0.016, 0.016, 4)
      t.batang('besi', di(0, 0.22), di(1, 0.22), 0.016, 0.016, 4)
      t.bidang('jaring', di(0, 0.22), di(1, 0.22), di(1, 0.9), di(0, 0.9))
    })
  })
}
const bordes = (t: Tumpukan, x0: number, x1: number, z0: number, z1: number, y: number) => {
  t.kotak('anak-tangga', x0, y - 0.2, z0, x1, y, z1)
}

/** The stairs by the entrance: up along the left wall, a landing at the back wall, back over it to the balcony. */
function tanggaKiri(t: Tumpukan) {
  const [x0, , x1, y1] = TANGGA_KIRI
  const bordesZ = Z(y1 - 123)
  const lebar = (x1 - x0) / 2 / M - 0.02
  tangga(t, { p: [X(x0), 0, bordesZ - 9 * 0.28], lebar, n: 9, tapak: 0.28, putar: 0, pagar: [false, true] })
  bordes(t, X(x0), X(x1), bordesZ, Z(y1), 9 * TANJAK)
  tangga(t, { p: [X(x1), 9 * TANJAK, bordesZ], lebar, n: 11, tapak: 0.25, putar: Math.PI, pagar: [true, true], menggantung: true })
  const h = 9 * TANJAK
  pagar(t, [X(x1) - 0.03, bordesZ + 0.05], [X(x1) - 0.03, Z(y1) - 0.03], h)
  pagar(t, [X(x1) - 0.03, Z(y1) - 0.03], [X(x0), Z(y1) - 0.03], h)
  t.kotak('baja', X(x1) - 0.12, 0, Z(y1) - 0.14, X(x1), h - 0.2, Z(y1) - 0.02)
}

/** The stairs on the right: away from the stage, then right, then back along the wall to the balcony. */
function tanggaKanan(t: Tumpukan) {
  const [x0, , x1, y1] = TANGGA_KANAN
  const lebar = 1.2
  const zb = Z(y1) - lebar
  const [h1, h2] = [5 * TANJAK, 10 * TANJAK]
  tangga(t, { p: [X(x0), 0, zb - 5 * 0.28], lebar, n: 5, tapak: 0.28, putar: 0, pagar: [true, true] })
  bordes(t, X(x0), X(x0) + lebar, zb, Z(y1), h1)
  t.kotak('anak-tangga', X(x0), 0, zb, X(x0) + 0.16, h1 - 0.2, Z(y1))
  tangga(t, { p: [X(x0) + lebar, h1, Z(y1)], lebar, n: 5, tapak: 0.28, putar: Math.PI / 2, pagar: [true, true], menggantung: true })
  bordes(t, X(x1) - lebar, X(x1), zb, Z(y1), h2)
  tangga(t, { p: [X(x1), h2, zb], lebar, n: 10, tapak: 0.28, putar: Math.PI, pagar: [false, true], menggantung: true })
  pagar(t, [X(x0) + 0.03, zb], [X(x0) + 0.03, Z(y1) - 0.03], h1)
  pagar(t, [X(x0) + 0.03, Z(y1) - 0.03], [X(x0) + lebar, Z(y1) - 0.03], h1)
  pagar(t, [X(x1) - lebar, Z(y1) - 0.03], [X(x1), Z(y1) - 0.03], h2)
}

// ── the right side: glass room, till, corridor ───────────────────────────────
/** A glazed wall between two points [x, z]: mullions, a transom, blinds behind the top lights. */
function dindingKaca(t: Tumpukan, a: [number, number], b: [number, number], ruas: number, dalam: [number, number]) {
  const di = (s: number, h: number): Titik => [a[0] + (b[0] - a[0]) * s, h, a[1] + (b[1] - a[1]) * s]
  for (let i = 0; i <= ruas; i++) t.batang('besi', di(i / ruas, 0), di(i / ruas, BAWAH_PELAT), 0.045, 0.045, 4)
  for (const h of [0.04, 2.15, BAWAH_PELAT - 0.05]) t.batang('besi', di(0, h), di(1, h), 0.045, 0.045, 4)
  t.bidang('kaca', di(0, 0.04), di(1, 0.04), di(1, BAWAH_PELAT), di(0, BAWAH_PELAT))
  const k = (s: number, h: number): Titik => {
    const p = di(s, h)
    return [p[0] + dalam[0], h, p[2] + dalam[1]]
  }
  t.bidang('kerai', k(0, 2.2), k(1, 2.2), k(1, BAWAH_PELAT - 0.08), k(0, BAWAH_PELAT - 0.08))
}

/** The yellow upholstered armchair of the glass room; not for sale on the ticket plan, so it is part of the room. */
function kursiKuning(t: Tumpukan, x: number, z: number, arah: number) {
  t.di(x, 0, z, arah, () => {
    for (const s of [-1, 1]) {
      t.batang('jati-kaki', [s * 0.25, 0, -0.2], [s * 0.235, 0.66, -0.05], 0.014, 0.022)
      t.batang('jati-kaki', [s * 0.24, 0, 0.26], [s * 0.21, 0.66, 0.1], 0.014, 0.022)
    }
    t.papan('kuning', 0, 0.48, 0, 0.47, 0.44, 0.06, 0.1, 2)
    const n = 12
    for (let i = 0; i < n; i++) {
      const a = -1.75 + 3.5 * (i + 0.5) / n
      t.balok('kuning', [Math.sin(a) * 0.265, 0.725, Math.cos(a) * 0.235], [0.09, 0.15, 0.04], [0, a, 0])
    }
  })
}

function ruangKaca(t: Tumpukan) {
  const { kiri, kanan, depan, belakang } = RUANG_KACA
  const [x0, x1, z0, z1] = [X(kiri), X(kanan), Z(depan), Z(belakang)]
  dindingKaca(t, [x0, z0], [x0, z1], 13, [0.07, 0])
  dindingKaca(t, [x0, z1], [x1, z1], Math.max(3, Math.round(x1 - x0)), [0, -0.07])
  // the door near the back corner, with its long chrome handle
  t.kotak('krom', x0 - 0.06, 0.9, Z(belakang - 132), x0 - 0.03, 1.5, Z(belakang - 129))
  for (const h of [1.0, 1.4]) t.kotak('krom', x0 - 0.05, h, Z(belakang - 132), x0, h + 0.02, Z(belakang - 129))
  gambar(t, 'non-smoking', 1.9, 0.42, [x0 - 0.06, 2.62, Z(760)], -Math.PI / 2)
  // the TV in the middle of the stage-side wall
  const tengah = (x0 + x1) / 2
  t.kotak('hitam', tengah - 0.7, 1.35, z0 + 0.02, tengah + 0.7, 2.15, z0 + 0.07)
  berbingkai(t, 'lukisan-1', 1.5, 1.05, [x1 - 0.02, 1.75, Z(belakang - 270)], -Math.PI / 2)
  t.kotak('baja', x1 - 0.12, 1, Z(640), x1, BAWAH_PELAT, Z(662))
  t.kotak('beton', x1 - 0.16, 0, Z(636), x1, 1, Z(666))
}

/**
 * The glass room's own two teak tables: ten chairs near the stage wall, four by
 * the door. Only shown while the plan has no tables of its own in the room
 * (ticketing VIP 1–3, Reservasi VIP 1–4).
 */
function perabotKaca(t: Tumpukan) {
  for (const [y0, y1, sisi, ujung] of [[250, 520, 4, true], [760, 895, 2, false]] as const) {
    const [cx, cz, d] = [X((RUANG_KACA.kiri + RUANG_KACA.kanan) / 2), Z((y0 + y1) / 2), (y1 - y0) / M]
    t.di(cx, 0, cz, 0, () => {
      const buah = d > 2 ? 2 : 1
      for (let i = 0; i < buah; i++) t.papan('jati', 0, 0.755, (i - (buah - 1) / 2) * d / buah, 0.92, d / buah - 0.006, 0.036, 0.07)
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.batang('jati-kaki', [sx * 0.41, 0, sz * (d / 2 - 0.05)], [sx * 0.35, 0.72, sz * (d / 2 - 0.12)], 0.018, 0.028, 8)
      t.kotak('hitam', -0.07, 0.755, -0.06, 0.07, 0.86, 0.06)
    })
    for (let i = 0; i < sisi; i++) {
      const z = cz + (i - (sisi - 1) / 2) * 0.62
      kursiKuning(t, cx - 0.72, z, -Math.PI / 2)
      kursiKuning(t, cx + 0.72, z, Math.PI / 2)
    }
    if (ujung) {
      kursiKuning(t, cx, cz - d / 2 - 0.26, Math.PI)
      kursiKuning(t, cx, cz + d / 2 + 0.26, 0)
    }
  }
}

function sisiKanan(t: Tumpukan) {
  const x = X(GEDUNG.kanan)
  // just behind the glass room
  const [k0, k1] = [Z(RUANG_KACA.belakang + 22), Z(RUANG_KACA.belakang + 102)]
  keBarat(t, 'dinding', Z(GEDUNG.depan), k0, 0, BAWAH_PELAT, x)
  keBarat(t, 'dinding', k0, k1, 2.3, BAWAH_PELAT, x)
  keBarat(t, 'dinding', k1, Z(GEDUNG.dinding), 0, BAWAH_PELAT, x)
  // a corridor leaves the hall here; it carries no name on purpose
  const ujung = x + 2.4
  t.denah('lantai', [[x, k0], [ujung, k0], [ujung, k1], [x, k1]], [], 0, true)
  keSelatan(t, 'beton', x, ujung, 0, 2.3, k0)
  keUtara(t, 'beton', x, ujung, 0, 2.3, k1)
  keBarat(t, 'jati-samping', k0, k1, 0, 2.3, ujung)
  // the dark red till under the top flight of the stairs (HALANGAN: meja kasir), measured from the foot of the stairs
  const k = TANGGA_KANAN[1]
  t.kotak('merah', X(3325), 0, Z(k + 22), X(3400), 1.02, Z(k + 150))
  t.kotak('merah', X(3320), 1.02, Z(k + 20), X(3405), 1.05, Z(k + 152))
  for (const [a, b, w] of [[35, 57, 'abu'], [72, 96, 'plastik'], [110, 136, 'abu']] as const) t.kotak(w, X(3345), 1.05, Z(k + a), X(3382), 1.11, Z(k + b))
  t.kotak('hitam', x - 0.05, 1.62, k1 + 0.48, x, 1.82, k1 + 0.88)
  t.kotak('oranye', x - 0.055, 1.67, k1 + 0.55, x - 0.05, 1.77, k1 + 0.81)
}

// ── the back wall ────────────────────────────────────────────────────────────
function dindingBelakang(t: Tumpukan) {
  const z = Z(GEDUNG.dinding)
  keUtara(t, 'dinding', X(GEDUNG.kiri), X(GEDUNG.kanan), 0, BAWAH_PELAT, z)
  // the steel columns in the wall; the last one stands 1.4 m from the steel door (owner's photos, 30 Dec 2026)
  for (const x of [445, 1010, 2060, PINTU_BESI - 225]) {
    menempelDinding(t, 'baja', X(x), 0.24, 1, BAWAH_PELAT, 0.13)
    menempelDinding(t, 'beton', X(x), 0.34, 0, 1, 0.16)
  }
  // lanterns; the sponsor's sign is not part of the hall
  for (const x of [720, 1180, 1780, 2320, PINTU_BESI - 325]) {
    pijar(t, 2.4, 3, [X(x), 1.9, z - 0.02], Math.PI)
    t.di(X(x), 0, z, 0, () => {
      t.kotak('jati-kaki', -0.06, 1.75, -0.05, 0.06, 2.2, 0)
      t.batang('besi', [0, 2.16, -0.03], [0, 2.3, -0.16], 0.012)
      t.batang('besi', [0, 2.3, -0.16], [0, 2.2, -0.24], 0.012)
      t.tabung('lampu', [0, 1.93, -0.24], 0.055, 0.05, 0.2, 10)
      t.tabung('besi', [0, 2.13, -0.24], 0.075, 0.03, 0.05, 10)
      t.tabung('besi', [0, 1.9, -0.24], 0.06, 0.065, 0.03, 10)
    })
  }
  // steel door beside the right stairs
  menempelDinding(t, 'besi', X(PINTU_BESI), 1.06, 0, 2.16, 0.02)
  menempelDinding(t, 'abu', X(PINTU_BESI), 0.92, 0, 2.09, 0.035)
}

/** The bench along the back wall between world x `x0` and `x1`; its pads are the numbered seats on it. */
export function bangkuDinding(t: Tumpukan, x0: number, x1: number) {
  const z = Z(GEDUNG.dinding)
  t.kotak('lapis', x0, 0, Z(BANGKU_DINDING.y0), x1, 0.385, z)
  t.kotak('kulit', x0, 0.385, Z(BANGKU_DINDING.jok), x1, 0.46, z)
}

// ── Lantai 2 ─────────────────────────────────────────────────────────────────
function lantaiAtas(t: Tumpukan) {
  const { kiri, kanan, depan, belakang } = GEDUNG
  const p = (x: number, y: number): [number, number] => [X(x), Z(y)]
  const luar = [p(kiri, depan), p(BALKON.kiri, depan), p(BALKON.kiri, BALKON.belakang), p(BALKON.kanan, BALKON.belakang), p(BALKON.kanan, depan), p(kanan, depan), p(kanan, belakang), p(kiri, belakang)]
  // a hair inside the outer wall: a hole may not touch the outline it is cut from
  const lubang = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y1)]
  const bukaan = [
    lubang(TANGGA_KIRI[0] + 1, TANGGA_KIRI[1], TANGGA_KIRI[2] + 4, TANGGA_KIRI[3] + 8),
    lubang(...LUBANG_TANGGA_KANAN),
  ]
  t.denah('lantai2', luar, bukaan, LANTAI_2, true)
  t.denah('langit', luar, bukaan, BAWAH_PELAT, false)
  // the pale edge of the slab, with the dark beam under it
  const y0 = BAWAH_PELAT
  const y1 = LANTAI_2
  keTimur(t, 'beton', Z(depan), Z(BALKON.belakang), y0, y1, X(BALKON.kiri))
  keBarat(t, 'beton', Z(depan), Z(BALKON.belakang), y0, y1, X(BALKON.kanan))
  keUtara(t, 'beton', X(BALKON.kiri), X(BALKON.kanan), y0, y1, Z(BALKON.belakang))
  t.kotak('baja', X(BALKON.kiri) - 0.22, y0 - 0.26, Z(depan), X(BALKON.kiri) - 0.04, y0, Z(BALKON.belakang))
  t.kotak('baja', X(BALKON.kanan) + 0.04, y0 - 0.26, Z(depan), X(BALKON.kanan) + 0.22, y0, Z(BALKON.belakang))
  t.kotak('baja', X(BALKON.kiri), y0 - 0.26, Z(BALKON.belakang) + 0.04, X(BALKON.kanan), y0, Z(BALKON.belakang) + 0.22)
  // stair openings: the thickness of the slab
  for (const [a, b, c, d] of [[TANGGA_KIRI[0], TANGGA_KIRI[1], TANGGA_KIRI[2] + 4, TANGGA_KIRI[3] + 8], LUBANG_TANGGA_KANAN] as const) {
    keSelatan(t, 'beton', X(a), X(c), y0, y1, Z(b))
    keUtara(t, 'beton', X(a), X(c), y0, y1, Z(d))
    // an opening that reaches the wall has no edge there
    if (c < kanan) keBarat(t, 'beton', Z(b), Z(d), y0, y1, X(c))
    keTimur(t, 'beton', Z(b), Z(d), y0, y1, X(a))
  }

  // rails around the void and the stairs
  const r = 0.05
  pagar(t, [X(BALKON.kiri) - r, Z(depan) + 0.05], [X(BALKON.kiri) - r, Z(BALKON.belakang) + r], y1)
  pagar(t, [X(BALKON.kiri) - r, Z(BALKON.belakang) + r], [X(BALKON.kanan) + r, Z(BALKON.belakang) + r], y1)
  pagar(t, [X(BALKON.kanan) + r, Z(BALKON.belakang) + r], [X(BALKON.kanan) + r, Z(depan) + 0.05], y1)
  const kiriLuar = X(TANGGA_KIRI[2]) + 0.09
  pagar(t, [kiriLuar, Z(TANGGA_KIRI[1]) + 0.05], [kiriLuar, Z(TANGGA_KIRI[3]) + 0.13], y1)
  pagar(t, [kiriLuar, Z(TANGGA_KIRI[3]) + 0.13], [X(kiri), Z(TANGGA_KIRI[3]) + 0.13], y1)
  pagar(t, [X(kiri), Z(TANGGA_KIRI[1]) - 0.05], [X(TANGGA_KIRI[0]) + 1.05, Z(TANGGA_KIRI[1]) - 0.05], y1)
  const [l0, l1, l2, l3] = LUBANG_TANGGA_KANAN
  const [kananLuar, kananDalam] = [X(l0) - 0.05, X(l2) + 0.05]
  pagar(t, [kananLuar, Z(l1) - 0.05], [kananLuar, Z(l3) + 0.05], y1)
  pagar(t, [kananLuar, Z(l3) + 0.05], [kananDalam, Z(l3) + 0.05], y1)
  if (l2 < kanan) pagar(t, [kananDalam, Z(l3) + 0.05], [kananDalam, Z(l1) - 0.05], y1)
  pagar(t, [kananLuar, Z(l1) - 0.05], [X(l2) - 1.22, Z(l1) - 0.05], y1)

  // the bar counter along the rail (REGULER + on the plan)
  const atas = y1 + 0.8
  const dalam = 0.46
  const bar = (x0: number, z0: number, x1: number, z1: number) => {
    t.kotak('papan-gelap', x0, atas - 0.04, z0, x1, atas, z1)
    const panjang = Math.max(x1 - x0, z1 - z0)
    for (let s = 0.4; s < panjang; s += 1.6) {
      if (x1 - x0 > z1 - z0) t.kotak('besi', x0 + s, atas - 0.3, z0, x0 + s + 0.03, atas - 0.04, z1 - 0.06)
      else t.kotak('besi', x0 + (x0 < 0 ? 0.06 : 0), atas - 0.3, z0 + s, x1 - (x0 < 0 ? 0 : 0.06), atas - 0.04, z0 + s + 0.03)
    }
  }
  bar(X(BALKON.kiri) - 0.1 - dalam, Z(depan) + 0.05, X(BALKON.kiri) - 0.1, Z(UJUNG_BAR_SAMPING))
  bar(X(BALKON.kanan) + 0.1, Z(depan) + 0.05, X(BALKON.kanan) + 0.1 + dalam, Z(UJUNG_BAR_SAMPING))
  bar(X(BALKON.kiri) + 0.2, Z(BALKON.belakang) + 0.1, X(BALKON.kanan) - 0.2, Z(BALKON.belakang) + 0.1 + dalam)
}

/**
 * The operator's booth: a black box against the back wall, closed on both
 * sides, with a low front under a strip of glass (owner's photos, Dec 2026).
 */
function operator(t: Tumpukan) {
  const x0 = X(OPERATOR_L2.kiri)
  const x1 = X(OPERATOR_L2.kanan)
  const z0 = Z(OPERATOR_L2.depan)
  const z1 = Z(GEDUNG.belakang)
  const y = LANTAI_2
  const tinggi = 1.72
  const alas = 0.24
  // a rail along the back wall, so that it reads as a closed square from above
  t.kotak('hitam', x0, y + tinggi - 0.07, z1 - 0.07, x1, y + tinggi, z1)
  for (const [a, b, luar] of [[x0 - 0.07, x0, -1], [x1, x1 + 0.07, 1]] as const) {
    t.kotak('hitam', a, y + alas, z0 - 0.06, b, y + tinggi, z1)
    t.kotak('baja', a - (luar < 0 ? 0.025 : 0), y, z0 - 0.085, b + (luar > 0 ? 0.025 : 0), y + alas, z1)
  }
  t.kotak('triplek', x0, y + alas, z0 - 0.05, x1, y + 0.98, z0)
  t.kotak('baja', x0, y, z0 - 0.085, x1, y + alas, z0)
  t.kotak('hitam', x0, y + 0.98, z0 - 0.06, x1, y + 1.0, z0 + 0.01)
  t.kotak('kaca', x0, y + 1.0, z0 - 0.045, x1, y + 1.28, z0 - 0.03)
  t.batang('besi', [x0, y + 1.28, z0 - 0.037], [x1, y + 1.28, z0 - 0.037], 0.01, 0.01, 4)
  // the plan of the hall taped to the side that faces the stairs
  gambar(t, 'poster-denah', 0.5, 0.42, [x1 + 0.074, y + 1.3, z0 + 0.62], Math.PI / 2)

  // inside: the desk with two mixers and three screens, turned to the crew
  t.kotak('papan-gelap', x0, y + 0.82, z0, x1, y + 0.86, z0 + 0.9)
  for (const [dx, w] of [[0.95, 1.35], [2.3, 0.95]] as const) {
    t.balok('abu', [x0 + dx, y + 0.94, z0 + 0.46], [w, 0.09, 0.62], [0.13, 0, 0])
    for (let i = 0; i < w / 0.075 - 1; i++) t.balok(i % 4 ? 'krom' : 'bungkus-4', [x0 + dx - w / 2 + 0.07 + i * 0.075, y + 0.985 - 0.012, z0 + 0.52 + (i % 3) * 0.06], [0.02, 0.02, 0.05], [0.13, 0, 0])
  }
  for (const [dx, w, h] of [[0.42, 0.5, 0.34], [1.5, 0.62, 0.4], [2.62, 0.5, 0.34]] as const) {
    const [cx, cy] = [x0 + dx, y + 1.02 + h / 2]
    t.batang('besi', [cx, y + 0.86, z0 + 0.13], [cx, cy, z0 + 0.13], 0.02, 0.02, 6)
    t.kotak('hitam', cx - w / 2, cy - h / 2, z0 + 0.12, cx + w / 2, cy + h / 2, z0 + 0.15)
    t.kotak('biru', cx - w / 2 + 0.02, cy - h / 2 + 0.02, z0 + 0.15, cx + w / 2 - 0.02, cy + h / 2 - 0.02, z0 + 0.153)
  }
  for (const dx of [1.0, 2.15]) {
    t.di(x0 + dx, y, z0 + 1.3, dx > 2 ? -0.3 : 0.2, () => {
      t.tabung('besi', [0, 0, 0], 0.26, 0.05, 0.06, 5)
      t.tabung('krom', [0, 0.05, 0], 0.025, 0.025, 0.4, 8)
      t.papan('hitam', 0, 0.52, 0, 0.48, 0.46, 0.08, 0.1, 2)
      t.balok('hitam', [0, 0.82, 0.24], [0.44, 0.48, 0.06], [0.12, 0, 0])
    })
  }
  // amplifier rack, a cupboard with the water gallon on it, the switch box on the wall
  t.kotak('hitam', x0 + 0.08, y, z1 - 0.75, x0 + 0.72, y + 1.45, z1 - 0.08)
  for (let i = 0; i < 6; i++) t.kotak('biru', x0 + 0.16, y + 0.28 + i * 0.18, z1 - 0.755, x0 + 0.3 + (i % 3) * 0.1, y + 0.3 + i * 0.18, z1 - 0.75)
  t.kotak('abu', x1 - 0.72, y, z1 - 0.6, x1 - 0.08, y + 1.3, z1 - 0.08)
  t.tabung('karton-air', [x1 - 0.4, y + 1.3, z1 - 0.34], 0.15, 0.15, 0.32, 16)
  t.tabung('karton-air', [x1 - 0.4, y + 1.62, z1 - 0.34], 0.14, 0.04, 0.07, 16)
  t.kotak('plastik', x1 - 1.35, y + 1.86, z1 - 0.1, x1 - 1.08, y + 2.3, z1)
  t.kotak('plastik', x1 - 1.0, y + 1.86, z1 - 0.05, x1 - 0.42, y + 2.02, z1)
}

/** Upper walls: a dark curtain and night windows on the left, paintings and the moon on the right. */
function dindingAtas(t: Tumpukan) {
  const { kiri, kanan, depan, belakang } = GEDUNG
  const y = LANTAI_2
  const [xL, xR, z0, z1, zp] = [X(kiri), X(kanan), Z(depan), Z(belakang), Z(ATAP.bubungan)]
  keUtara(t, 'dinding', xL, xR, y, ATAP.belakang, z1)
  // gables: two quads each, up to the ridge
  t.bidang('dinding', [xR, y, z0], [xR, y, zp], [xR, ATAP.puncak, zp], [xR, ATAP.depan, z0])
  t.bidang('dinding', [xR, y, zp], [xR, y, z1], [xR, ATAP.belakang, z1], [xR, ATAP.puncak, zp])
  const tirai = y + 1.9
  t.bidang('tirai', [xL, y, z1], [xL, y, z0], [xL, tirai, z0], [xL, tirai, z1])
  t.bidang('kaca-malam', [xL, tirai, zp], [xL, tirai, z0], [xL, ATAP.depan, z0], [xL, ATAP.puncak, zp])
  t.bidang('kaca-malam', [xL, tirai, z1], [xL, tirai, zp], [xL, ATAP.puncak, zp], [xL, ATAP.belakang, z1])
  for (let z = z0 + 1.6; z < z1; z += 1.6) {
    const h = z < zp ? ATAP.depan + (ATAP.puncak - ATAP.depan) * (z - z0) / (zp - z0) : ATAP.belakang + (ATAP.puncak - ATAP.belakang) * (z1 - z) / (z1 - zp)
    t.kotak('besi', xL, tirai, z - 0.025, xL + 0.05, h, z + 0.025)
    t.batang('tirai', [xL + 0.03, y, z - 0.6], [xL + 0.03, tirai, z - 0.6], 0.06, 0.06, 6)
  }
  for (const h of [tirai, 6.6, 7.9]) t.kotak('besi', xL, h - 0.03, z0 + (h > 6.6 ? 4.5 : 0), xL + 0.05, h + 0.03, z1 - (h > 6.6 ? 4.8 : 0))

  berbingkai(t, 'lukisan-2', 1.3, 1.75, [xR - 0.02, y + 1.75, Z(700)], -Math.PI / 2)
  berbingkai(t, 'lukisan-1', 1.25, 1.7, [xR - 0.02, y + 1.75, Z(1500)], -Math.PI / 2)
  gambar(t, 'bulan', 0.95, 0.95, [xR - 0.06, y + 1.75, Z(GEDUNG.belakang - 120)], -Math.PI / 2)
  // picture lights and the glow of the moon
  for (const u of [700, 1500, GEDUNG.belakang - 120]) pijar(t, 3, 3.6, [xR - 0.012, y + 1.9, Z(u)], -Math.PI / 2)
  for (const x of [700, 3340]) pijar(t, 2.8, 3.4, [X(x), y + 1.9, z1 - 0.012], Math.PI)
  berbingkai(t, 'lukisan-3', 1.0, 1.55, [X(3340), y + 1.7, z1 - 0.02], Math.PI)
  berbingkai(t, 'lukisan-3', 1.0, 1.4, [X(700), y + 1.7, z1 - 0.02], Math.PI)
}

// ── overhead, only for someone in a seat ─────────────────────────────────────
/** Underside of the roof above a line across the hall. */
function tinggiAtap(z: number): number {
  const [z0, z1, zp] = [Z(GEDUNG.depan), Z(GEDUNG.belakang), Z(ATAP.bubungan)]
  return z < zp ? ATAP.depan + (ATAP.puncak - ATAP.depan) * (z - z0) / (zp - z0) : ATAP.belakang + (ATAP.puncak - ATAP.belakang) * (z1 - z) / (z1 - zp)
}
/** The strings of warm bulbs under the roof. */
export function bohlam(): Titik[] {
  const titik: Titik[] = []
  for (const z of [4.5, 9, 14, 18.5, 22]) for (let x = X(GEDUNG.kiri) + 1.6; x < X(GEDUNG.kanan); x += 2.3) titik.push([x, tinggiAtap(z) - 0.42, z])
  return titik
}

function diAtasKepala(t: Tumpukan) {
  const { kiri, kanan, depan, belakang, dinding } = GEDUNG
  const [xL, xR, z0, z1, zp] = [X(kiri), X(kanan), Z(depan), Z(belakang), Z(ATAP.bubungan)]
  t.bidang('atap', [xL, ATAP.depan, z0], [xR, ATAP.depan, z0], [xR, ATAP.puncak, zp], [xL, ATAP.puncak, zp])
  t.bidang('atap', [xL, ATAP.puncak, zp], [xR, ATAP.puncak, zp], [xR, ATAP.belakang, z1], [xL, ATAP.belakang, z1])
  const tinggi = tinggiAtap
  // portal frames across, purlins along
  for (let x = xL + 3.2; x < xR; x += 6.4) {
    t.batang('baja', [x, tinggi(z0) - 0.2, z0], [x, tinggi(zp) - 0.2, zp], 0.16, 0.16, 4)
    t.batang('baja', [x, tinggi(zp) - 0.2, zp], [x, tinggi(z1) - 0.2, z1], 0.16, 0.16, 4)
  }
  for (let z = z0 + 1; z < z1; z += 1.5) t.batang('besi', [xL, tinggi(z) - 0.06, z], [xR, tinggi(z) - 0.06, z], 0.05, 0.05, 4)
  for (const p of bohlam()) t.tambah('lampu', new SphereGeometry(0.055, 7, 5), new Matrix4().makeTranslation(...p))
  // the black duct along the right wall
  t.batang('hitam', [xR - 0.35, LANTAI_2 + 2.75, Z(300)], [xR - 0.35, LANTAI_2 + 2.75, Z(1750)], 0.09, 0.09, 10)
  for (const z of [420, 980, 1640]) t.kotak('hitam', xR - 0.95, LANTAI_2 + 2.45, Z(z), xR - 0.35, LANTAI_2 + 2.68, Z(z) + 0.4)
  // air conditioners in a row under the back balcony, each with its bent duct
  for (const x of [560, 1020, 1960, 2430, 2900]) {
    t.di(X(x), 2.72, Z(dinding) - 0.75, 0, () => {
      t.kotak('abu', -0.75, 0, -0.35, 0.75, 0.38, 0.45)
      t.kotak('kaca-malam', -0.68, 0.06, -0.36, 0.68, 0.33, -0.35)
      t.batang('hitam', [0.75, 0.2, 0.1], [1.15, 0.2, 0.1], 0.08, 0.08, 10)
      t.batang('hitam', [1.15, 0.2, 0.1], [1.15, -0.12, 0.1], 0.08, 0.08, 10)
      t.kotak('hitam', 0.95, -0.32, -0.1, 1.4, -0.1, 0.3)
    })
  }
  for (const y of [300, 700, 1100, 1500]) {
    t.kotak('baja', xL, BAWAH_PELAT - 0.2, Z(y), X(BALKON.kiri), BAWAH_PELAT, Z(y) + 0.14)
    t.kotak('baja', X(BALKON.kanan), BAWAH_PELAT - 0.2, Z(y), xR, BAWAH_PELAT, Z(y) + 0.14)
  }
}

/** `perabotKaca` is kept apart: it is hidden while the plan brings its own tables for the glass room. */
export function buatGedung(s: Kotak): Gedung {
  const { kiri, kanan, depan, dinding } = GEDUNG
  const a = new Tumpukan()
  a.denah('lantai', [[X(kiri), Z(depan)], [X(kanan), Z(depan)], [X(kanan), Z(dinding)], [X(kiri), Z(dinding)]], [], 0, true)
  dindingDepan(a)
  sisiKiri(a)
  sisiKanan(a)
  dindingBelakang(a)
  ruangKaca(a)
  tanggaKiri(a)
  tanggaKanan(a)
  panggung(a, s)
  for (const [x, y] of TIANG) {
    // under a balcony a column holds it up; in the open middle it runs on to the roof
    const lepas = x > BALKON.kiri && x < BALKON.kanan && y < BALKON.belakang
    a.kotak('beton', X(x) - 0.15, 0, Z(y) - 0.15, X(x) + 0.15, 1.05, Z(y) + 0.15)
    a.kotak('baja', X(x) - 0.1, 1.05, Z(y) - 0.1, X(x) + 0.1, lepas ? tinggiAtap(Z(y)) : BAWAH_PELAT, Z(y) + 0.1)
  }
  const b = new Tumpukan()
  lantaiAtas(b)
  operator(b)
  dindingAtas(b)
  const c = new Tumpukan()
  diAtasKepala(c)
  langitBar(c)
  const d = new Tumpukan()
  perabotKaca(d)
  return { dasar: a.jadi(), lantai2: b.jadi(), dalam: c.jadi(), perabotKaca: d.jadi() }
}
