// The left side of Lantai 1 after the owner's photos: from the stage wall to the
// door stand the photobooth, two claw machines, a bread rack, the till, the
// freezer and the bar with its lit glass case. Drawn to be recognised from a
// seat, not to be read up close.
import { Matrix4, SphereGeometry } from 'three'
import type { Titik, Tumpukan } from './bangun'
import { acak } from './bangun'
import { gambar, keBarat, keSelatan, keTimur, keUtara, pijar } from './dinding'
import { BAWAH_PELAT, GEDUNG, keX as X, keZ as Z } from './ruang'

/** The bar's own room, behind the wall line. */
const RELUNG = X(-430)
const DINDING = X(GEDUNG.kiri)
const [BAR0, BAR1] = [Z(490), Z(1010)]
/** The counter: its two faces, and where the till ends and the bar begins. */
const [MEJA0, MEJA1] = [X(-90), X(26)]
const BATAS = Z(690)

/** A front of upright ribs that faces the hall. */
function berusuk(t: Tumpukan, b: string, x: number, z0: number, z1: number, tinggi: number) {
  for (let z = z0 + 0.04; z < z1; z += 0.085) t.batang(b, [x, 0.03, z], [x, tinggi, z], 0.028, 0.028, 5)
}
/** Glass on a dark steel frame, lit under its top. */
function etalase(t: Tumpukan, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
  t.kotak('kaca', x0, y0, z0, x1, y1, z1)
  for (const y of [y0, y1]) {
    for (const z of [z0, z1]) t.batang('besi', [x0, y, z], [x1, y, z], 0.022, 0.022, 4)
    for (const x of [x0, x1]) t.batang('besi', [x, y, z0], [x, y, z1], 0.022, 0.022, 4)
  }
  for (const x of [x0, x1]) for (const z of [z0, z1]) t.batang('besi', [x, y0, z], [x, y1, z], 0.022, 0.022, 4)
  t.kotak('putih-dingin', x0 + 0.12, y1 - 0.05, z0 + 0.06, x0 + 0.2, y1 - 0.03, z1 - 0.06)
}
function bola(t: Tumpukan, b: string, p: Titik, r: number) {
  t.tambah(b, new SphereGeometry(r, 7, 5), new Matrix4().makeTranslation(...p))
}

function ruangBar(t: Tumpukan) {
  t.denah('panggung', [[RELUNG, BAR0], [DINDING, BAR0], [DINDING, BAR1], [RELUNG, BAR1]], [], 0.004, true)
  keTimur(t, 'dinding-bar', BAR0, BAR1, 0, BAWAH_PELAT, RELUNG)
  keSelatan(t, 'dinding-bar', RELUNG, DINDING, 0, BAWAH_PELAT, BAR0)
  keUtara(t, 'dinding-bar', RELUNG, DINDING, 0, BAWAH_PELAT, BAR1)
  // the old map with the house's name
  gambar(t, 'peta-tua', 2.3, 1.05, [RELUNG + 0.03, 2.1, Z(772)], Math.PI / 2)
  // work tops along the back and the far side, with the machines on them
  t.kotak('abu', RELUNG, 0, Z(650), RELUNG + 0.62, 0.92, BAR1)
  t.kotak('abu', RELUNG, 0, Z(944), X(-190), 1.0, BAR1 - 0.02)
  t.kotak('baja', RELUNG, 1.0, Z(940), X(-186), 1.04, BAR1 - 0.02)
  for (const z of [672, 708]) {
    t.kotak('hitam', RELUNG + 0.08, 0.92, Z(z), RELUNG + 0.5, 1.32, Z(z) + 0.3)
    t.tabung('krom', [RELUNG + 0.42, 0.92, Z(z) + 0.15], 0.05, 0.05, 0.12, 8)
  }
  const r = acak(5)
  for (let z = Z(752); z < Z(930); z += 0.17) {
    t.tabung(['krom', 'plastik', 'botol-cokelat', 'jati-samping', 'botol-air'][Math.floor(r() * 5)]!, [RELUNG + 0.18 + r() * 0.2, 0.92, z], 0.045, 0.032, 0.16 + r() * 0.14, 7)
  }
  t.kotak('abu', RELUNG, 1.85, Z(948), X(-245), 2.85, BAR1 - 0.02)
  // rusty rack of glasses hanging over the far side
  const [rx0, rx1, rz0, rz1] = [X(-300), X(-160), Z(896), Z(938)]
  for (const x of [rx0, rx1]) for (const z of [rz0, rz1]) t.batang('karat', [x, 1.92, z], [x, BAWAH_PELAT, z], 0.022, 0.022, 4)
  for (const y of [1.94, 2.32, 2.7]) {
    t.kotak('karat', rx0, y - 0.015, rz0, rx1, y + 0.015, rz1)
    for (let x = rx0 + 0.1; x < rx1 - 0.05; x += 0.14) t.tabung(r() < 0.6 ? 'botol-air' : 'plastik', [x, y + 0.015, rz0 + 0.12 + r() * 0.2], 0.03, 0.038, 0.11, 7)
  }
  // drinks fridge with two lit doors, and the hatch to the store room
  t.kotak('plastik', RELUNG, 0, Z(498), RELUNG + 0.62, 1.95, Z(628))
  for (const z of [502, 566]) {
    t.kotak('hitam', RELUNG + 0.62, 0.1, Z(z), RELUNG + 0.65, 1.92, Z(z + 58))
    t.kotak('putih-dingin', RELUNG + 0.65, 0.18, Z(z) + 0.04, RELUNG + 0.655, 1.86, Z(z + 58) - 0.04)
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 5; j++) t.kotak(['kaleng', 'botol-air', 'bungkus-2', 'kaleng'][i]!, RELUNG + 0.655, 0.26 + i * 0.4, Z(z) + 0.07 + j * 0.09, RELUNG + 0.675, 0.46 + i * 0.4, Z(z) + 0.13 + j * 0.09)
    }
  }
  t.kotak('langit-muda', RELUNG + 0.05, 1.98, Z(505), RELUNG + 0.45, 2.18, Z(560))
  t.kotak('plastik', X(-318), 0.95, BAR0, X(-208), 2.35, BAR0 + 0.05)
  t.kotak('cokelat', X(-310), 1.03, BAR0 + 0.05, X(-216), 2.27, BAR0 + 0.06)
}

function mejaBar(t: Tumpukan) {
  const akhir = BAR1 - 0.06
  t.kotak('hitam', MEJA0, 0, BATAS, MEJA1, 0.9, akhir)
  berusuk(t, 'hitam', MEJA1, BATAS, akhir, 0.86)
  t.kotak('baja', MEJA0 - 0.03, 0.9, BATAS, MEJA1 + 0.05, 0.935, akhir)

  // the glass case: cakes above, bottles and cans below
  const [x0, x1, z0, z1, y0] = [X(-62), X(20), Z(806), Z(966), 0.935]
  etalase(t, x0, x1, y0, 1.52, z0, z1)
  t.kotak('krom', x1 + 0.003, y0, z0, x1 + 0.02, y0 + 0.09, z1)
  t.kotak('jati-kaki', x0 + 0.05, 1.255, z0 + 0.04, x1 - 0.12, 1.275, z1 - 0.04)
  for (let z = z0 + 0.12; z < z1 - 0.1; z += 0.135) {
    for (const x of [x0 + 0.18, x0 + 0.42]) {
      const b = z > (z0 + z1) / 2 ? 'krim' : 'kue'
      t.kotak(b, x - 0.07, 1.275, z - 0.045, x + 0.07, 1.325, z + 0.045)
      t.kotak(b === 'kue' ? 'krim' : 'kue', x - 0.07, 1.325, z - 0.045, x + 0.07, 1.337, z + 0.045)
    }
  }
  let i = 0
  for (let z = z0 + 0.09; z < z1 - 0.05; z += 0.088, i++) {
    const jenis = i < 9 ? 'kaleng' : i < 12 ? 'botol-cokelat' : 'botol-air'
    for (const x of [x1 - 0.1, x1 - 0.2]) {
      t.tabung(jenis, [x, y0, z], 0.033, 0.03, jenis === 'kaleng' ? 0.14 : 0.19, 7)
      if (jenis !== 'kaleng') t.tabung('tutup-botol', [x, y0 + 0.19, z], 0.016, 0.016, 0.035, 6)
    }
  }
  // the low white case beside it
  etalase(t, X(-58), X(16), y0, 1.34, Z(716), Z(796))
  t.kotak('krom', X(-58), 1.34, Z(716), X(-20), 1.4, Z(796))
  for (let k = 0; k < 5; k++) t.kotak(k % 2 ? 'krim' : 'roti', X(-44), 1.05, Z(724) + k * 0.15, X(-8), 1.1, Z(724) + k * 0.15 + 0.1)

  // menus at the open end, cartons of water behind it
  for (let k = 0; k < 4; k++) t.kotak('map-menu', X(-20), 0.935 + k * 0.02, Z(978), X(18), 0.95 + k * 0.02, Z(1000))
  for (let k = 0; k < 4; k++) {
    t.kotak('karton-air', X(-136), k * 0.25, Z(958), X(-98), k * 0.25 + 0.24, Z(996))
    t.kotak('plastik', X(-98), k * 0.25 + 0.08, Z(964), X(-98) + 0.004, k * 0.25 + 0.16, Z(990))
  }
  // three caged lamps over the counter
  for (const z of [742, 838, 934]) {
    const [lx, lz, ly] = [X(-40), Z(z), 2.28]
    t.batang('besi', [lx, ly + 0.2, lz], [lx, BAWAH_PELAT, lz], 0.008)
    t.tabung('hitam', [lx, ly + 0.08, lz], 0.2, 0.05, 0.12, 16)
    t.tabung('besi', [lx, ly + 0.2, lz], 0.05, 0.04, 0.1, 10)
    t.tabung('lampu', [lx, ly - 0.08, lz], 0.045, 0.055, 0.15, 10)
    for (let k = 0; k < 5; k++) {
      const a = k * 2 * Math.PI / 5
      t.batang('besi', [lx + Math.cos(a) * 0.075, ly + 0.08, lz + Math.sin(a) * 0.075], [lx + Math.cos(a) * 0.06, ly - 0.13, lz + Math.sin(a) * 0.06], 0.005, 0.005, 3)
    }
  }
}

/** The till: a ribbed wooden desk, and the dark column with its lit signs. */
function kasir(t: Tumpukan) {
  const z0 = BAR0 + 0.12
  t.kotak('triplek', MEJA0, 0, z0, MEJA1, 1.02, BATAS)
  berusuk(t, 'triplek', MEJA1, z0, BATAS, 0.98)
  t.kotak('papan-gelap', MEJA0 - 0.03, 1.02, z0 - 0.04, MEJA1 + 0.05, 1.06, BATAS)
  t.di(X(-28), 1.06, Z(585), 0.4, () => {
    t.tabung('hitam', [0, 0, 0], 0.09, 0.07, 0.03, 12)
    t.batang('hitam', [0, 0, 0], [0, 0.2, 0], 0.018)
    t.balok('hitam', [0, 0.3, 0], [0.36, 0.25, 0.03], [-0.25, 0, 0])
  })
  t.kotak('langit-muda', X(-5), 1.06, Z(540), X(-3), 1.32, Z(558))
  t.kotak('hitam', X(-70), 1.06, Z(512), X(-46), 1.62, Z(530))

  const [cx, cz] = [X(-44), BATAS + 0.02]
  t.kotak('beton', cx - 0.16, 0, cz - 0.16, cx + 0.16, 1.05, cz + 0.16)
  t.kotak('baja', cx - 0.11, 1.05, cz - 0.11, cx + 0.11, BAWAH_PELAT, cz + 0.11)
  // signs stick out of the column and read from both sides
  t.kotak('putih-dingin', cx + 0.13, 2.36, cz - 0.05, cx + 0.53, 2.86, cz + 0.05)
  t.kotak('daun', cx + 0.17, 2.68, cz - 0.055, cx + 0.49, 2.8, cz + 0.055)
  t.kotak('langit-muda', cx + 0.13, 2.02, cz - 0.05, cx + 0.57, 2.3, cz + 0.05)
  gambar(t, 'kasir', 0.42, 0.26, [cx + 0.35, 2.16, cz + 0.056], 0)
  gambar(t, 'kasir', 0.42, 0.26, [cx + 0.35, 2.16, cz - 0.056], Math.PI)
}

/** Ice cream chest against the counter: navy, a gold rim, sweets under the glass. */
function freezer(t: Tumpukan) {
  const [x0, x1, z0, z1] = [X(36), X(97), Z(637), Z(763)]
  t.kotak('navy', x0, 0.06, z0, x1, 0.74, z1)
  for (const [a, b, c, d] of [[x0, z0, x1, z0 + 0.05], [x0, z1 - 0.05, x1, z1], [x0, z0, x0 + 0.05, z1], [x1 - 0.05, z0, x1, z1]] as const) t.kotak('emas', a, 0.74, b, c, 0.85, d)
  t.kotak('putih-dingin', x0 + 0.05, 0.745, z0 + 0.05, x1 - 0.05, 0.75, z1 - 0.05)
  const r = acak(21)
  for (let i = 0; i < 46; i++) {
    const [x, z] = [x0 + 0.1 + r() * (x1 - x0 - 0.2), z0 + 0.1 + r() * (z1 - z0 - 0.2)]
    t.balok(['bungkus-1', 'bungkus-2', 'bungkus-3', 'bungkus-4', 'kaleng'][i % 5]!, [x, 0.765 + r() * 0.03, z], [0.11, 0.022, 0.05], [0, r() * 3, (r() - 0.5) * 0.4])
  }
  t.kotak('kaca', x0 + 0.03, 0.845, z0 + 0.03, x1 - 0.03, 0.855, z1 - 0.03)
  gambar(t, 'es-krim', 0.46, 0.2, [(x0 + x1) / 2, 0.42, z1 + 0.004], 0)
  gambar(t, 'es-krim', 0.9, 0.39, [x1 + 0.004, 0.42, (z0 + z1) / 2], Math.PI / 2)
}

/** Lit wooden rack of bread, built with its sign to the bar (+z); sisiKiri turns it to the stage. */
function rakRoti(t: Tumpukan) {
  const [x0, x1, z0, z1] = [X(-146), X(-56), Z(440), Z(478)]
  for (const x of [x0, x1]) for (const z of [z0, z1]) t.batang('kayu-kuning', [x, 0, z], [x, 1.75, z], 0.025, 0.025, 4)
  const r = acak(33)
  for (const y of [0.3, 0.72, 1.06, 1.4]) {
    t.balok('kayu-kuning', [(x0 + x1) / 2, y, (z0 + z1) / 2], [x1 - x0, 0.025, z1 - z0], [0.18, 0, 0])
    t.kotak('lampu', x0 + 0.03, y + 0.29, z0 + 0.03, x1 - 0.03, y + 0.305, z0 + 0.05)
    if (y < 0.5) continue
    for (let x = x0 + 0.1; x < x1 - 0.05; x += 0.115) {
      for (const dz of [-0.08, 0.07]) t.balok(r() < 0.65 ? 'roti' : 'kue', [x, y + 0.04 - dz * 0.18, (z0 + z1) / 2 + dz], [0.085, 0.05, 0.1], [0.18, r() * 0.5, 0])
    }
  }
  t.kotak('kayu-kuning', x0 - 0.03, 1.72, z1 - 0.02, x1 + 0.03, 2.06, z1 + 0.02)
  gambar(t, 'roti-tulis', x1 - x0, 0.3, [(x0 + x1) / 2, 1.89, z1 + 0.026], 0)
}

/** Two claw machines side by side, built played from the wall side with white backs to the hall; sisiKiri turns them round. */
function mesinCapit(t: Tumpukan) {
  const [x0, x1] = [X(-46), X(34)]
  const r = acak(47)
  for (const z0 of [Z(224), Z(306)]) {
    const z1 = z0 + 0.78
    t.kotak('plastik', x0 + 0.1, 0, z0, x1, 0.82, z1)
    t.kotak('boneka-pink', x0 + 0.12, 0.82, z0 + 0.02, x1 - 0.04, 0.9, z1 - 0.02)
    // white back and corner posts, glass on the other sides
    t.kotak('plastik', x1 - 0.03, 0.82, z0, x1, 1.72, z1)
    for (const z of [z0 + 0.02, z1 - 0.02]) t.batang('plastik', [x0 + 0.12, 0.82, z], [x0 + 0.12, 1.72, z], 0.025, 0.025, 4)
    t.kotak('kaca', x0 + 0.12, 0.9, z0 + 0.02, x1 - 0.04, 1.72, z1 - 0.02)
    t.kotak('langit-muda', x0 + 0.08, 1.72, z0, x1, 2.0, z1)
    t.kotak('putih-dingin', x0 + 0.16, 1.7, z0 + 0.06, x1 - 0.1, 1.715, z1 - 0.06)
    for (let i = 0; i < 26; i++) bola(t, r() < 0.7 ? 'boneka-putih' : 'boneka-pink', [x0 + 0.2 + r() * 0.5, 0.95 + r() * 0.16, z0 + 0.1 + r() * 0.58], 0.06 + r() * 0.03)
    t.batang('krom', [(x0 + x1) / 2, 1.7, (z0 + z1) / 2], [(x0 + x1) / 2, 1.42, (z0 + z1) / 2], 0.012)
    // the desk with its joystick
    t.di(x0 + 0.1, 0, (z0 + z1) / 2, -Math.PI / 2, () => t.profil('plastik', [[-0.02, 0.1], [0.12, 0.2], [0.24, 0.84], [-0.02, 0.92]], 0.6, [-0.3, 0, 0]))
    // two padlocks on the back
    for (const s of [0.2, 0.58]) t.kotak('krom', x1, 1.02, z0 + s - 0.05, x1 + 0.02, 1.1, z0 + s + 0.05)
  }
  // the green tube between them
  t.kotak('hijau-neon', x0 + 0.08, 0.25, Z(302), x0 + 0.12, 1.9, Z(302) + 0.03)
}

/** SNAP BABY SNAP: mirrored front (built to +z), curtain on one side, a lit sign around the top; sisiKiri turns it to the stage. */
function photobooth(t: Tumpukan) {
  const [x0, x1, z0, z1] = [X(-146), X(-4), Z(48), Z(200)]
  t.kotak('baja', x0, 0, z0, x1, 0.1, z1)
  for (const x of [x0, x1]) t.batang('krom', [x, 0, z1], [x, 2.1, z1], 0.03, 0.03, 4)
  keSelatan(t, 'baja', x0, x1, 0.1, 2.1, z1 - 0.5)
  for (let x = x0 + 0.07, i = 0; x < x1; x += 0.105, i++) t.tabung(i % 3 ? 'krom' : 'emas', [x, 0.1, z1 - 0.47], 0.05, 0.05, 1.98, 8)
  t.kotak('plastik', x0 + 0.38, 1.18, z1 - 0.42, x1 - 0.38, 1.62, z1 - 0.38)
  t.kotak('biru', x0 + 0.46, 1.24, z1 - 0.38, x1 - 0.46, 1.56, z1 - 0.375)
  t.kotak('putih-dingin', x0 + 0.2, 1.8, z1 - 0.42, x1 - 0.2, 1.98, z1 - 0.38)
  const r = acak(61)
  for (let i = 0; i < 26; i++) t.batang(i % 2 ? 'daun' : 'daun-tua', [x0 + 0.45 + r() * 0.75, 0.1, z1 - 0.3 + r() * 0.16], [x0 + 0.35 + r() * 0.95, 0.2 + r() * 0.28, z1 - 0.26 + r() * 0.2], 0.03, 0.004, 4)
  // red and dark green cloth in folds
  for (let z = z0 + 0.05, i = 0; z < z1 - 0.06; z += 0.1, i++) t.batang(z > z1 - 0.62 ? 'tirai-merah' : 'tirai-hijau', [x1 - 0.04 + (i % 2) * 0.03, 0.06, z], [x1 - 0.04 + (i % 2) * 0.03, 2.1, z], 0.06, 0.06, 6)
  t.kotak('hitam', x0 - 0.03, 2.1, z0 - 0.03, x1 + 0.05, 2.46, z1 + 0.05)
  gambar(t, 'snap', x1 - x0, 0.28, [(x0 + x1) / 2 + 0.01, 2.28, z1 + 0.056], 0)
  gambar(t, 'snap', z1 - z0, 0.28, [x1 + 0.056, 2.28, (z0 + z1) / 2 + 0.01], Math.PI / 2)
}

/** Build `kerja` turned by `putar` about (cx, cz), its middle set down at `ke`. */
function putarDi(t: Tumpukan, cx: number, cz: number, putar: number, kerja: () => void, ke: [number, number] = [cx, cz]) {
  t.di(ke[0], 0, ke[1], putar, () => t.di(-cx, 0, -cz, 0, kerja))
}

/** Entrance: dark double door in a black frame beside the bar, the sign above it. */
function pintuMasuk(t: Tumpukan) {
  const [z0, z1] = [Z(1050), Z(1200)]
  const luar = DINDING - 0.35
  t.denah('lantai', [[luar, z0], [DINDING, z0], [DINDING, z1], [luar, z1]], [], 0, true)
  keTimur(t, 'gelap', z0, z1, 0, 2.35, luar)
  const tengah = (z0 + z1) / 2
  for (const z of [z0, tengah, z1]) t.kotak('besi', DINDING - 0.05, 0, z - 0.035, DINDING + 0.03, 2.35, z + 0.035)
  t.kotak('besi', DINDING - 0.05, 2.28, z0, DINDING + 0.03, 2.35, z1)
  t.kotak('kaca', DINDING - 0.03, 0.05, z0 + 0.05, DINDING - 0.01, 2.28, z1 - 0.05)
  for (const s of [-1, 1]) t.kotak('krom', DINDING + 0.01, 0.85, tengah + s * 0.09 - 0.012, DINDING + 0.04, 1.35, tengah + s * 0.09 + 0.012)
  gambar(t, 'masuk', 1.5, 0.33, [DINDING + 0.05, 2.62, tengah], Math.PI / 2)
}

export function sisiKiri(t: Tumpukan) {
  // the wall, open at the bar and at the door
  keTimur(t, 'dinding', Z(GEDUNG.depan), BAR0, 0, BAWAH_PELAT, DINDING)
  keTimur(t, 'dinding', BAR1, Z(1050), 0, BAWAH_PELAT, DINDING)
  keTimur(t, 'dinding', Z(1050), Z(1200), 2.35, BAWAH_PELAT, DINDING)
  keTimur(t, 'dinding', Z(1200), Z(GEDUNG.dinding), 0, BAWAH_PELAT, DINDING)
  ruangBar(t)
  mejaBar(t)
  kasir(t)
  freezer(t)
  // the corner by the stage faces the stage (owner, 30 Dec 2026): the rack and the booth a quarter turn, the claw machines round
  putarDi(t, X(-101), Z(459), Math.PI / 2, () => rakRoti(t), [X(-127), Z(441)])
  // the claw machines turned round stand with their white backs against the wall
  putarDi(t, X(-6), Z(305), Math.PI, () => mesinCapit(t), [X(-106), Z(305)])
  putarDi(t, X(-75), Z(124), Math.PI / 2, () => photobooth(t), [X(-73), Z(124)])
  pintuMasuk(t)
  // neon sign and its glow on the wall towards the stairs
  t.kotak('neon', DINDING + 0.01, 2.5, Z(1400), DINDING + 0.05, 2.82, Z(1580))
  t.kotak('pink', DINDING + 0.005, 2.46, Z(1396), DINDING + 0.03, 2.86, Z(1584))
  pijar(t, 4.2, 2.6, [DINDING + 0.02, 2.1, Z(1490)], Math.PI / 2)
  // the pink cabinet with nine boxes beside the column, the wooden totem behind them: at the end of
  // the row of tables 41, R2, R1 … that runs straight to it (owner's photo, 31 Dec 2026)
  t.di(X(432), 0, Z(1182), 0, () => {
    t.kotak('pink', -0.2, 0, -0.45, 0.2, 1.85, 0.45)
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) t.kotak('plastik', 0.2, 0.62 + i * 0.38, -0.39 + j * 0.27, 0.206, 0.94 + i * 0.38, -0.16 + j * 0.27)
    for (const z of [-0.4, 0.34]) t.kotak('pink', -0.06, 1.85, z, 0.06, 2.42, z + 0.06)
    t.kotak('neon', -0.03, 1.95, -0.34, 0.03, 2.36, 0.34)
  })
  t.kotak('jati-samping', X(425), 0, Z(1300), X(470), 1.5, Z(1322))
  t.kotak('lampu', X(471), 0.1, Z(1302), X(473), 1.45, Z(1305))
}

/** What closes the bar's room overhead, for someone who looks up at it from a seat. */
export function langitBar(t: Tumpukan) {
  t.denah('langit-bar', [[RELUNG, BAR0], [DINDING, BAR0], [DINDING, BAR1], [RELUNG, BAR1]], [], BAWAH_PELAT, false)
  t.kotak('plastik', X(-330), BAWAH_PELAT - 0.05, Z(700), X(-250), BAWAH_PELAT, Z(780))
  for (const [x, z] of [[-370, 590], [-210, 590], [-370, 900], [-210, 900]] as const) t.kotak('putih-dingin', X(x), BAWAH_PELAT - 0.02, Z(z), X(x) + 0.16, BAWAH_PELAT - 0.005, Z(z) + 0.16)
  // the wall side of the opening, seen from inside the bar
  keBarat(t, 'dinding-bar', BAR0, BAR1, BAWAH_PELAT - 0.25, BAWAH_PELAT, DINDING)
}
