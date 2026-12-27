// "Butuh berapa kursi?": where a group can sit together on one floor of a
// ticketed event, the place nearest to the stage first. Pure, so
// tools/uji-denah-3d.mjs can check it.
import { kunciMeja, namaMeja } from '~/utils/event-denah'
import type { ObjekDenah } from '~/utils/event-denah'

export interface TempatRombongan {
  id: string
  nama: string
  /** the seats offered: as many as asked for, next to each other */
  kursi: ObjekDenah[]
  /** every free seat of the place */
  kosong: ObjekDenah[]
  /** from the middle of the offered seats to the front of the stage, in plan units */
  jarak: number
}

type Titik = readonly [number, number]
const tengah = (o: ObjekDenah): Titik => [o.x + o.w / 2, o.y + o.h / 2]
const jauh = (a: Titik, b: Titik) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Where the audience meets the stage; a floor without one is measured from its top edge. */
function depanStage(objek: ObjekDenah[]): Titik {
  const s = objek.find(o => o.kind === 'area' && /STAGE|PANGGUNG/.test(o.label.toUpperCase()))
  if (s) return [s.x + s.w / 2, s.y + s.h]
  const x = objek.map(o => tengah(o)[0])
  return [(Math.min(...x) + Math.max(...x)) / 2, Math.min(...objek.map(o => o.y))]
}

/** Seats sold without a table stand in rows: chairs next to each other make one place. */
function deret(kursi: ObjekDenah[]): ObjekDenah[][] {
  const sisa = new Set(kursi)
  const hasil: ObjekDenah[][] = []
  for (const awal of kursi) {
    if (!sisa.delete(awal)) continue
    const isi = [awal]
    for (const k of isi) {
      for (const l of sisa) {
        if (l.area === k.area && jauh(tengah(k), tengah(l)) <= k.w * 1.6) {
          sisa.delete(l)
          isi.push(l)
        }
      }
    }
    hasil.push(isi)
  }
  return hasil
}

/** The `n` seats that sit closest together; of equally close ones, those nearest to the stage. */
function berdekatan(kosong: ObjekDenah[], n: number, depan: Titik): ObjekDenah[] {
  let terbaik: { kursi: ObjekDenah[], nilai: number } | undefined
  for (const pusat of kosong) {
    const p = tengah(pusat)
    const kursi = [...kosong].sort((a, b) => jauh(tengah(a), p) - jauh(tengah(b), p)).slice(0, n)
    const nilai = kursi.reduce((t, k) => t + jauh(tengah(k), p) + jauh(tengah(k), depan) / 100, 0)
    if (!terbaik || nilai < terbaik.nilai) terbaik = { kursi, nilai }
  }
  return terbaik?.kursi ?? []
}

/** "Kursi 12–15", or the numbers one by one when they do not follow each other. */
function namaDeret(k: ObjekDenah[]) {
  const n = k.map(o => o.label)
  const rapat = n.length > 2 && n.every((l, i) => Number(l) === Number(n[0]) + i)
  return `Kursi ${rapat ? `${n[0]}–${n.at(-1)}` : n.join(', ')}`
}
const urutNomor = (a: ObjekDenah, b: ObjekDenah) => a.label.localeCompare(b.label, 'id', { numeric: true })

/** Free seats of one floor, gathered per table or row. */
function kelompok(objek: ObjekDenah[]): { id: string, nama: (k: ObjekDenah[]) => string, kosong: ObjekDenah[] }[] {
  const bebas = objek.filter(o => o.kind !== 'area' && o.kind !== 'table' && o.status === 'free')
  const meja = new Map<string, ObjekDenah[]>()
  for (const k of bebas) if (k.meja) meja.set(kunciMeja(k), [...(meja.get(kunciMeja(k)) ?? []), k])
  return [
    ...[...meja].map(([id, kosong]) => ({ id, nama: () => namaMeja(kosong[0]!.meja), kosong })),
    ...deret(bebas.filter(k => !k.meja)).map(kosong => ({
      id: kosong[0]!.id,
      nama: namaDeret,
      kosong,
    })),
  ]
}

/** Every table or row of this floor with room for `n`, nearest to the stage first. `objek` = one floor, its signs included. */
export function tempatRombongan(objek: ObjekDenah[], n: number): TempatRombongan[] {
  if (n < 1 || !objek.length) return []
  const depan = depanStage(objek)
  return kelompok(objek).filter(g => g.kosong.length >= n).map((g) => {
    const kursi = berdekatan(g.kosong, n, depan).sort(urutNomor)
    const [x, y] = [0, 1].map(i => kursi.reduce((t, k) => t + tengah(k)[i]!, 0) / n) as [number, number]
    return { id: g.id, nama: g.nama(kursi), kursi, kosong: g.kosong, jarak: jauh([x, y], depan) }
  }).sort((a, b) => a.jarak - b.jarak)
}

/** The roomiest place of this floor, for a group nobody can seat together. */
export function tempatTerbesar(objek: ObjekDenah[]): { nama: string, kosong: number } | undefined {
  const g = kelompok(objek).sort((a, b) => b.kosong.length - a.kosong.length)[0]
  return g && { nama: g.nama([...g.kosong].sort(urutNomor)), kosong: g.kosong.length }
}
