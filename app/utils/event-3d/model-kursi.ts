// The chairs of the hall, one model per kind, after the owner's photos.
//
// Local frame: the chair stands on the floor at the origin, the sitter looks
// towards −Z and has +X at the right hand. A chair on a shared bench is one
// seat wide; `ujung` adds the arm and the legs at the bench's ends.
//
// A model is a few parts. Parts marked `status` take the colour of the seat's
// status; the rest keep the colour of the real thing.
import type { BufferGeometry } from 'three'
import { CatmullRomCurve3, CircleGeometry, Matrix4, TorusGeometry, TubeGeometry, Vector3 } from 'three'
import type { Titik } from './bangun'
import { Tumpukan, pita } from './bangun'
import type { JenisKursi, KursiRuang } from './perabot'

export interface BagianKursi { geometri: BufferGeometry, bahan: string, warna: string, status: boolean }
type Rupa = Record<string, [bahan: string, warna: string, status?: boolean]>
interface Model { rupa: Rupa, susun: (t: Tumpukan, ujung: number) => void }

const TEAK = '#7b4425'
const TEAK_TERANG = '#93562f'
const BESI = '#1d1e21'
const KIRI = 1
const KANAN = 2
/** −1 for the left hand, 1 for the right. */
const SISI = [-1, 1] as const

function pipa(t: Tumpukan, nama: string, titik: Titik[], r: number, ruas: number, segi = 5) {
  t.tambah(nama, new TubeGeometry(new CatmullRomCurve3(titik.map(p => new Vector3(...p))), ruas, r, segi))
}
const diTitik = (p: Titik, rx = 0) => new Matrix4().makeRotationX(rx).setPosition(...p)

/** R tables, rows 1–19: teak armchair, its back bends round into short arms. */
const jatiLengan: Model = {
  rupa: { kayu: ['kayu', TEAK], duduk: ['kain', '#8d8a80', true] },
  susun(t) {
    for (const s of SISI) {
      t.batang('kayu', [s * 0.255, 0, -0.215], [s * 0.226, 0.65, -0.135], 0.013, 0.02)
      t.batang('kayu', [s * 0.225, 0, 0.27], [s * 0.19, 0.67, 0.19], 0.013, 0.02)
    }
    t.kotak('kayu', -0.215, 0.385, -0.2, 0.215, 0.432, 0.205)
    t.papan('duduk', 0, 0.478, 0, 0.45, 0.43, 0.052, 0.09, 2)
    t.tambah('kayu', pita({
      rx: 0.262, rz: 0.25, sudut: 2.12, seg: 16, tebal: 0.024,
      bawah: a => 0.636 + 0.012 * Math.cos(a),
      atas: a => 0.672 + 0.168 * Math.max(0, Math.cos(a * 0.82)) ** 1.5,
    }))
  },
}

/** Tables 42–45 and the round teak ones: a curved oval on two posts. */
const jatiOval: Model = {
  rupa: { kayu: ['kayu', TEAK_TERANG], duduk: ['kayu', '#a2683d', true] },
  susun(t) {
    for (const s of SISI) {
      t.batang('kayu', [s * 0.21, 0, -0.205], [s * 0.185, 0.44, -0.17], 0.013, 0.019)
      t.batang('kayu', [s * 0.205, 0, 0.235], [s * 0.17, 0.44, 0.18], 0.014, 0.019)
      t.batang('kayu', [s * 0.17, 0.44, 0.18], [s * 0.145, 0.8, 0.232], 0.018, 0.012)
      t.batang('kayu', [s * 0.2, 0.2, -0.19], [s * 0.19, 0.2, 0.21], 0.011)
    }
    t.batang('kayu', [-0.19, 0.2, 0.01], [0.19, 0.2, 0.01], 0.011)
    t.papan('duduk', 0, 0.468, 0, 0.44, 0.43, 0.034, 0.1, 2)
    const u = (a: number) => Math.sqrt(Math.max(0, 1 - (a / 0.7) ** 2))
    t.tambah('kayu', pita({ rx: 0.36, rz: 0.36, cz: -0.12, sudut: 0.7, seg: 12, tebal: 0.022, bawah: a => 0.768 - 0.088 * u(a), atas: a => 0.768 + 0.088 * u(a) }))
  },
}

function kakiBesi(t: Tumpukan, atas: number, bawah: number, tinggi: number) {
  for (const x of SISI) for (const z of SISI) t.batang('besi', [x * bawah, 0, z * bawah], [x * atas, tinggi, z * atas], 0.012, 0.021, 4)
}

/** BM tables: black steel armchair with a wooden seat. */
const besiKayu: Model = {
  rupa: { besi: ['logam', BESI], duduk: ['kayu', '#7d5533', true] },
  susun(t) {
    kakiBesi(t, 0.165, 0.215, 0.44)
    t.papan('duduk', 0, 0.468, 0, 0.39, 0.38, 0.03, 0.06, 2)
    t.balok('besi', [0, 0.655, 0.21], [0.135, 0.38, 0.008], [0.14, 0, 0])
    pipa(t, 'besi', [[-0.18, 0.45, -0.15], [-0.235, 0.62, -0.13], [-0.255, 0.69, 0], [-0.225, 0.78, 0.17], [-0.1, 0.845, 0.245], [0.1, 0.845, 0.245], [0.225, 0.78, 0.17], [0.255, 0.69, 0], [0.235, 0.62, -0.13], [0.18, 0.45, -0.15]], 0.0115, 26)
  },
}

/** Along the balcony rail: the same steel chair without arms. */
const besi: Model = {
  rupa: { besi: ['logam', BESI], duduk: ['logam', '#3a3633', true] },
  susun(t) {
    kakiBesi(t, 0.16, 0.21, 0.44)
    t.papan('duduk', 0, 0.462, 0, 0.37, 0.37, 0.022, 0.06, 2)
    t.balok('duduk', [0, 0.655, 0.205], [0.15, 0.39, 0.008], [0.14, 0, 0])
    pipa(t, 'besi', [[-0.165, 0.45, 0.15], [-0.2, 0.64, 0.19], [-0.17, 0.79, 0.222], [-0.075, 0.858, 0.24], [0.075, 0.858, 0.24], [0.17, 0.79, 0.222], [0.2, 0.64, 0.19], [0.165, 0.45, 0.15]], 0.0115, 18)
  },
}

/** Folding tables and 71–75: round stool, seat punched with flowers. */
const bulat: Model = {
  rupa: { besi: ['logam', BESI], duduk: ['lubang', '#232427', true] },
  susun(t) {
    for (const x of SISI) for (const z of SISI) t.batang('besi', [x * 0.15, 0, z * 0.15], [x * 0.095, 0.45, z * 0.095], 0.0095)
    t.tambah('duduk', new CircleGeometry(0.165, 22), diTitik([0, 0.462, 0], -Math.PI / 2))
    t.tambah('besi', new TorusGeometry(0.163, 0.008, 4, 22), diTitik([0, 0.456, 0], Math.PI / 2))
  },
}

/** Square steel stool with splayed legs. */
const bangkuBesi: Model = {
  rupa: { besi: ['logam', BESI], duduk: ['logam', '#26282b', true] },
  susun(t) {
    for (const x of SISI) for (const z of SISI) t.batang('besi', [x * 0.2, 0, z * 0.2], [x * 0.125, 0.45, z * 0.125], 0.017, 0.034, 4)
    t.papan('duduk', 0, 0.468, 0, 0.31, 0.31, 0.03, 0.045, 2)
    t.batang('besi', [-0.165, 0.2, -0.165], [0.165, 0.2, 0.165], 0.007, 0.007, 4)
    t.batang('besi', [0.165, 0.2, -0.165], [-0.165, 0.2, 0.165], 0.007, 0.007, 4)
  },
}

/** A-shaped teak end of the mauve benches, with its arm. */
function ujungA(t: Tumpukan, ujung: number, x: number, lengan: number, depan: number, belakang: number) {
  for (const [bit, s] of [[KIRI, -1], [KANAN, 1]] as const) {
    if (!(ujung & bit)) continue
    t.balok('kayu', [s * x, lengan, (depan + belakang) / 2], [0.06, 0.032, belakang - depan + 0.08])
    t.batang('kayu', [s * x, 0, depan - 0.02], [s * x, lengan - 0.01, 0.03], 0.021, 0.032, 4)
    t.batang('kayu', [s * x, 0, belakang + 0.02], [s * x, lengan - 0.01, 0.05], 0.021, 0.032, 4)
  }
}

/** Tables 31–35: long wooden bench, mauve cushion only at the back. */
const bangkuUngu: Model = {
  rupa: { kayu: ['kayu', TEAK_TERANG], duduk: ['kayu', '#a5643a', true], punggung: ['kain', '#ae97b4', true] },
  susun(t, ujung) {
    t.kotak('duduk', -0.309, 0.4, -0.24, 0.309, 0.445, 0.2)
    t.kotak('kayu', -0.31, 0.36, -0.2, 0.31, 0.4, -0.15)
    t.balok('punggung', [0, 0.66, 0.235], [0.612, 0.36, 0.085], [0.16, 0, 0])
    ujungA(t, ujung, 0.33, 0.63, -0.24, 0.25)
  },
}

/** Lantai 2 left: a two-seat sofa, mauve on seat and back. */
const sofaUngu: Model = {
  rupa: { kayu: ['kayu', TEAK], duduk: ['kain', '#a58cab', true] },
  susun(t, ujung) {
    t.balok('duduk', [0, 0.375, -0.03], [0.556, 0.13, 0.56])
    t.balok('duduk', [0, 0.655, 0.255], [0.556, 0.4, 0.11], [0.18, 0, 0])
    t.kotak('kayu', -0.28, 0.27, -0.27, 0.28, 0.31, 0.26)
    ujungA(t, ujung, 0.31, 0.59, -0.29, 0.29)
  },
}

/** Lantai 2, left of the operator: low lounge chair, blue cushions. */
const santai: Model = {
  rupa: { kayu: ['kayu', TEAK], duduk: ['kain', '#4b86a8', true] },
  susun(t) {
    t.balok('duduk', [0, 0.355, -0.03], [0.5, 0.1, 0.52], [0.13, 0, 0])
    t.balok('duduk', [0, 0.625, 0.31], [0.5, 0.52, 0.1], [0.42, 0, 0])
    for (const s of SISI) {
      t.batang('kayu', [s * 0.285, 0, -0.27], [s * 0.285, 0.53, -0.2], 0.019, 0.024, 4)
      t.batang('kayu', [s * 0.285, 0, 0.42], [s * 0.285, 0.36, 0.14], 0.021, 0.028, 4)
      t.batang('kayu', [s * 0.27, 0.3, 0.16], [s * 0.27, 0.92, 0.45], 0.022, 0.018, 4)
      t.balok('kayu', [s * 0.3, 0.545, -0.03], [0.075, 0.026, 0.5], [0.06, 0, 0])
    }
    t.batang('kayu', [-0.27, 0.92, 0.45], [0.27, 0.92, 0.45], 0.024, 0.024, 4)
    t.batang('kayu', [-0.28, 0.31, -0.25], [0.28, 0.31, -0.25], 0.022, 0.022, 4)
  },
}

/** U1–U3: a seat of the black booth; wood and corners belong to the booth itself. */
const sofaU: Model = {
  rupa: { duduk: ['kulit', '#1c1a1b', true] },
  susun(t) {
    t.papan('duduk', 0, 0.47, -0.02, 0.55, 0.5, 0.12, 0.05, 2)
    t.balok('duduk', [0, 0.71, 0.245], [0.55, 0.46, 0.1], [0.1, 0, 0])
  },
}

/** Rows 1–9, wall side: a pad on the long bench under Lantai 2. */
const bangkuDinding: Model = {
  rupa: { duduk: ['kulit', '#1c1b1a', true] },
  susun(t) {
    t.papan('duduk', 0, 0.475, 0.02, 0.56, 0.52, 0.09, 0.05, 2)
  },
}

/** VIP 1–4 in the glass room: the yellow upholstered armchair. */
const kuning: Model = {
  rupa: { kayu: ['kayu', TEAK], duduk: ['kain', '#b39a1c', true] },
  susun(t) {
    for (const s of SISI) {
      t.batang('kayu', [s * 0.25, 0, -0.2], [s * 0.235, 0.66, -0.05], 0.014, 0.022)
      t.batang('kayu', [s * 0.24, 0, 0.26], [s * 0.21, 0.66, 0.1], 0.014, 0.022)
    }
    t.papan('duduk', 0, 0.48, 0, 0.47, 0.44, 0.06, 0.1, 2)
    t.tambah('duduk', pita({ rx: 0.265, rz: 0.235, sudut: 1.75, seg: 12, tebal: 0.04, bawah: () => 0.65, atas: () => 0.8 }))
  },
}

/** A chair the plan draws but does not sell. */
const lepas: Model = {
  rupa: { besi: ['logam', '#8c8a86'], duduk: ['kain', '#b9b4aa'] },
  susun(t) {
    kakiBesi(t, 0.15, 0.17, 0.43)
    t.papan('duduk', 0, 0.46, 0, 0.36, 0.36, 0.03, 0.05, 2)
    t.balok('duduk', [0, 0.68, 0.185], [0.34, 0.26, 0.022], [0.12, 0, 0])
  },
}

const MODEL: Record<JenisKursi, Model> = {
  'jati-lengan': jatiLengan, 'jati-oval': jatiOval, 'besi-kayu': besiKayu, besi, bulat, 'bangku-besi': bangkuBesi,
  'bangku-ungu': bangkuUngu, 'sofa-ungu': sofaUngu, santai, 'sofa-u': sofaU, 'bangku-dinding': bangkuDinding, kuning, lepas,
}
const BERUJUNG = new Set<JenisKursi>(['bangku-ungu', 'sofa-ungu'])

/** Chairs with the same key are drawn together. */
export const kunciModel = (k: Pick<KursiRuang, 'jenis' | 'ujung'>) => (BERUJUNG.has(k.jenis) ? `${k.jenis}:${k.ujung}` : k.jenis)

export function modelKursi(kunci: string): BagianKursi[] {
  const [jenis, ujung] = kunci.split(':')
  const m = MODEL[jenis as JenisKursi]
  const t = new Tumpukan()
  m.susun(t, Number(ujung ?? 3))
  return [...t.jadi()].map(([nama, geometri]) => {
    const [bahan, warna, status] = m.rupa[nama]!
    return { geometri, bahan, warna, status: status ?? false }
  })
}
