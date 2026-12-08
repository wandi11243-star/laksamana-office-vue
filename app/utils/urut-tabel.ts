// Column sorting shared by every table (owner request, Des 2026: "pastikan bisa
// di sorting per kolom"). Two users:
//  - plugins/urut-tabel.client.ts sorts any table's rendered rows by the TEXT of
//    a cell, so it needs `kunciTeks` to read "Rp1.234", "8 Des 2026", "12,5%"
//    as numbers / dates rather than letters;
//  - composables/useUrutTabel.ts sorts a paged list by the row VALUE before it
//    is sliced, through `bandingNilai`.

export type ArahUrut = 'asc' | 'desc'

/** Detail of the `urut-kolom` event the plugin fires on a `<table>` (bubbles). */
export interface UrutKolom {
  /** 0-based column, counting colspans in the last header row. */
  indeks: number
  /** The header's visible text. */
  label: string
  /** null = back to the original order. */
  arah: ArahUrut | null
}

/** A sort key: 0 number/date (comparable as numbers), 1 text, 2 empty (always last). */
export type Kunci = readonly [0, number] | readonly [1, string] | readonly [2, '']

const KOSONG: Kunci = [2, '']
const kolasi = new Intl.Collator('id', { numeric: true, sensitivity: 'base' })

const BULAN: Record<string, number> = {
  jan: 1, januari: 1, january: 1,
  feb: 2, februari: 2, february: 2, peb: 2,
  mar: 3, maret: 3, march: 3,
  apr: 4, april: 4,
  mei: 5, may: 5,
  jun: 6, juni: 6, june: 6,
  jul: 7, juli: 7, july: 7,
  agu: 8, agt: 8, agus: 8, agustus: 8, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  okt: 10, oktober: 10, oct: 10, october: 10,
  nov: 11, nopember: 11, november: 11,
  des: 12, desember: 12, dec: 12, december: 12,
}

function waktuDari(sisa: string): number {
  const m = /(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?/.exec(sisa)
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] ?? 0) : 0
}

function tahun4(y: number) {
  return y < 100 ? 2000 + y : y
}

/** "2026-12-08", "08/12/2026", "8 Des 2026 14:30", "Sen, 8 Des", "Des 2026", "14:30" → seconds; else null. */
function tanggal(t: string): number | null {
  let m = /^(\d{4})-(\d{2})-(\d{2})(.*)$/.exec(t)
  if (m) return Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!) / 1000 + waktuDari(m[4]!)
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})(?!\d)(.*)$/.exec(t)
  if (m) return Date.UTC(tahun4(+m[3]!), +m[2]! - 1, +m[1]!) / 1000 + waktuDari(m[4]!)
  // Optional weekday ("Sen,", "Senin"), day, month name, optional year.
  m = /^(?:[a-z]+,?\s+)?(\d{1,2})\s+([a-z]+)\.?(?:\s+(\d{4}))?(.*)$/i.exec(t)
  if (m) {
    const bl = BULAN[m[2]!.toLowerCase()]
    if (bl) return Date.UTC(m[3] ? +m[3] : new Date().getFullYear(), bl - 1, +m[1]!) / 1000 + waktuDari(m[4]!)
  }
  m = /^([a-z]+)\s+(\d{4})$/i.exec(t)
  if (m) {
    const bl = BULAN[m[1]!.toLowerCase()]
    if (bl) return Date.UTC(+m[2]!, bl - 1, 1) / 1000
  }
  m = /^(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:\s*(?:wib|wita|wit))?$/i.exec(t)
  if (m) return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] ?? 0)
  return null
}

const PENGALI: Record<string, number> = { rb: 1e3, ribu: 1e3, k: 1e3, jt: 1e6, juta: 1e6, m: 1e9, miliar: 1e9, mlyr: 1e9 }

/** Indonesian-formatted number: "Rp1.234.567", "-Rp 1,5 jt", "12,5%", "(1.234)", "24 Botol". */
function angka(t: string): number | null {
  const m = /^(\(?)\s*([+\-−]?)\s*(?:rp\.?|idr)?\s*([+\-−]?)\s*(\d[\d.,]*)\s*([a-z%×]*)\.?(?:\s.*)?\)?$/i.exec(t)
  if (!m) return null
  let s = m[4]!
  const titik = s.lastIndexOf('.')
  const koma = s.lastIndexOf(',')
  if (titik >= 0 && koma >= 0) {
    // Both: the later one is the decimal mark.
    s = koma > titik ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')
  }
  else if (titik >= 0) {
    // "1.234" / "1.234.567" are thousands; "1.5" a decimal.
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '')
  }
  else if (koma >= 0) {
    s = /^\d{1,3}(,\d{3}){2,}$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.')
  }
  let n = Number(s)
  if (!Number.isFinite(n)) return null
  n *= PENGALI[m[5]!.toLowerCase()] ?? 1
  const neg = (m[1] === '(' && t.trim().endsWith(')')) || /[-−]/.test(m[2]! + m[3]!)
  return neg ? -n : n
}

/** Sort key for a cell's visible text. */
export function kunciTeks(teks: string): Kunci {
  const baris = teks.trim().split(/\n/)[0]!.replace(/\s+/g, ' ').trim()
  if (!baris || /^[—–\-·]+$/.test(baris)) return KOSONG
  const tgl = tanggal(baris)
  if (tgl !== null) return [0, tgl]
  const n = angka(baris)
  if (n !== null) return [0, n]
  return [1, teks.replace(/\s+/g, ' ').trim()]
}

/** Sort key for a raw row value (number, boolean, Date, ISO string, text). */
export function kunciNilai(v: unknown): Kunci {
  if (v === null || v === undefined || v === '') return KOSONG
  if (typeof v === 'number') return Number.isFinite(v) ? [0, v] : KOSONG
  if (typeof v === 'boolean') return [0, v ? 1 : 0]
  if (v instanceof Date) return [0, v.getTime() / 1000]
  if (Array.isArray(v)) return v.length ? kunciNilai(v.map(String).join(', ')) : KOSONG
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>
    return kunciNilai(o.nama ?? o.name ?? o.label ?? '')
  }
  const s = String(v).trim()
  // Numeric strings from the API ("12000.00") compare as numbers.
  if (/^-?\d+(\.\d+)?$/.test(s)) return [0, Number(s)]
  return kunciTeks(s)
}

/** Compare two keys; empty values stay last whichever the direction. */
export function bandingKunci(a: Kunci, b: Kunci, arah: ArahUrut): number {
  if (a[0] === 2 || b[0] === 2) return a[0] === b[0] ? 0 : a[0] === 2 ? 1 : -1
  let r: number
  if (a[0] !== b[0]) r = a[0] - b[0]
  else if (a[0] === 0) r = (a[1] as number) - (b[1] as number)
  else r = kolasi.compare(a[1] as string, b[1] as string)
  return arah === 'desc' ? -r : r
}

/** Stable sort of `list` by `nilai(row)`. */
export function urutkanNilai<T>(list: readonly T[], nilai: (r: T) => unknown, arah: ArahUrut): T[] {
  return list
    .map((r, i) => ({ r, i, k: kunciNilai(nilai(r)) }))
    .sort((a, b) => bandingKunci(a.k, b.k, arah) || a.i - b.i)
    .map(x => x.r)
}
