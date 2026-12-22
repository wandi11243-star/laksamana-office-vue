// Marketing › the client's profile: what marketing asks the client beyond name and number (owner,
// Dec 2026): job title, WhatsApp consent, industry, company anniversary (HUT), recurring events and
// usual group size. Stored on the client row like every other field (the API keeps client data as
// sent), read and written by the client form, the client card and Export / Import Excel.
// Pure: no Vue, no API. No value import from utils/marketing (that file imports this one).
// Guard: tools/uji-marketing-profil.mjs.
import type { ClientMkt } from '~/utils/marketing'
import { BULAN } from '~/utils/format'

// ---------------------------------------------------------------- choices

/** Industries the venue's corporate clients come from; anything else is typed under "Lainnya". */
export const INDUSTRI_MKT = [
  'Perbankan & keuangan', 'Asuransi', 'Pemerintahan', 'BUMN', 'Pendidikan', 'Kesehatan', 'Teknologi & startup',
  'Telekomunikasi', 'Manufaktur', 'Retail & distribusi', 'F&B', 'Properti & konstruksi', 'Otomotif',
  'Energi & tambang', 'Logistik & transportasi', 'Media & kreatif', 'Hotel & pariwisata', 'Komunitas & organisasi',
]

/** The industry as the list spells it when it is one of them ("f&b" → "F&B"), else as typed, trimmed. */
export function bacaIndustriMkt(v: unknown): string {
  const s = String(v ?? '').trim().replace(/\s+/g, ' ')
  return INDUSTRI_MKT.find(i => i.toLowerCase() === s.toLowerCase()) ?? s
}

// ---------------------------------------------------------------- the company

/** What people type in the company field for "none": the client list itself shows "Perorangan" for an empty one. */
const TANPA_PERUSAHAAN = new Set(['perorangan', 'pribadi', 'personal', 'individu', 'individual', '-', '--', '—', 'tidak ada', 'n/a'])

/**
 * The client's company, or '' when the field is empty or only says there is none ("Perorangan", "-").
 * Titles, counts and every message that names the company read it through here, so such a word never
 * reaches a client as if it were a company name. The client form and Excel import store it the same way.
 */
export function perusahaanMkt(c?: { perusahaan?: string | null } | null): string {
  const v = String(c?.perusahaan ?? '').trim().replace(/\s+/g, ' ')
  const k = v.toLowerCase().replace(/[().]/g, '').trim()
  return !k || TANPA_PERUSAHAAN.has(k) ? '' : v
}

/** Events a company tends to hold every year; free text beyond these is kept as typed. */
export const ACARA_RUTIN_MKT = [
  'Bukber', 'Halal bihalal', 'HUT perusahaan', 'Gathering akhir tahun', 'Rapat / meeting rutin',
  'Ulang tahun karyawan', 'Natal', 'Seminar / pelatihan', 'Arisan / komunitas',
]

/** Usual group size, for grouping (#8): one bucket per kind of room and package. */
export const ROMBONGAN_MKT = [
  { value: 'kecil', label: 'Di bawah 20 orang', dari: 1, sampai: 19 },
  { value: 'sedang', label: '20–49 orang', dari: 20, sampai: 49 },
  { value: 'besar', label: '50–99 orang', dari: 50, sampai: 99 },
  { value: 'akbar', label: '100 orang ke atas', dari: 100, sampai: Number.POSITIVE_INFINITY },
] as const
export type RombonganMkt = typeof ROMBONGAN_MKT[number]['value']

export function rombonganMkt(pax: unknown): RombonganMkt | '' {
  const n = Number(pax)
  if (!Number.isFinite(n) || n <= 0) return ''
  return ROMBONGAN_MKT.find(r => n >= r.dari && n <= r.sampai)?.value ?? ''
}

// ---------------------------------------------------------------- WhatsApp consent

export type IzinWaMkt = 'ya' | 'tidak'
export const LABEL_IZIN_WA_MKT: Record<IzinWaMkt | '', string> = { 'ya': 'Boleh dikirimi promo', 'tidak': 'Tidak mau dikirimi promo', '': 'Belum ditanya' }

/** 'ya' / 'tidak' from what a sheet says; '' when empty; null when it cannot be read. */
export function bacaIzinWaMkt(v: unknown): IzinWaMkt | '' | null {
  const s = String(v ?? '').trim().toLowerCase()
  if (!s) return ''
  if (/^(ya|y|yes|iya|boleh|bersedia|setuju|mau|ok|oke|1|true)$/.test(s) || s.startsWith('boleh')) return 'ya'
  if (/^(tidak|tdk|gak|nggak|no|n|stop|menolak|0|false)$/.test(s) || s.startsWith('tidak') || s.startsWith('jangan')) return 'tidak'
  return null
}
export const tulisIzinWaMkt = (v: unknown) => (v === 'ya' ? 'Ya' : v === 'tidak' ? 'Tidak' : '')

// ---------------------------------------------------------------- company anniversary (HUT)

const HARI_BULAN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
const pad = (n: number) => String(n).padStart(2, '0')

/** Stored as "MM-DD" (no year: most clients know the day, not the founding year). '' when not a real day. */
export function hutSahMkt(v: unknown): string {
  const m = /^(\d{2})-(\d{2})$/.exec(String(v ?? '').trim())
  if (!m) return ''
  const [b, h] = [Number(m[1]), Number(m[2])]
  return b >= 1 && b <= 12 && h >= 1 && h <= HARI_BULAN[b - 1]! ? `${pad(b)}-${pad(h)}` : ''
}

/** Month number from an Indonesian or English name or abbreviation ("Mar", "Maret", "Agustus", "Aug"). */
function bulanDariNama(s: string): number {
  const k = s.toLowerCase().replace(/\./g, '')
  const peta: [RegExp, number][] = [
    [/^jan/, 1], [/^feb/, 2], [/^mar/, 3], [/^apr/, 4], [/^(mei|may)/, 5], [/^jun/, 6], [/^jul/, 7],
    [/^(agu|agt|ags|aug)/, 8], [/^sep/, 9], [/^(okt|oct)/, 10], [/^nov/, 11], [/^(des|dec)/, 12],
  ]
  return peta.find(([r]) => r.test(k))?.[1] ?? 0
}

/**
 * The anniversary from what a sheet says: "14 Maret", "14 Mar 2010", "14/03", "14-03-2010" (day first,
 * as written in Indonesia), or "2010-03-14". '' when empty, null when it cannot be read.
 */
export function bacaHutMkt(v: unknown): string | null {
  const s = String(v ?? '').trim()
  if (!s) return ''
  const hasil = (b: number, h: number) => hutSahMkt(`${pad(b)}-${pad(h)}`) || null
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s)
  if (m) return hasil(Number(m[2]), Number(m[3]))
  m = /^(\d{1,2})\s*[/.-]\s*(\d{1,2})(?:\s*[/.-]\s*\d{2,4})?$/.exec(s)
  if (m) return hasil(Number(m[2]), Number(m[1]))
  m = /^(\d{1,2})\s+([a-z.]+)(?:\s+\d{2,4})?$/i.exec(s)
  if (m) return hasil(bulanDariNama(m[2]!), Number(m[1]))
  return null
}

/** "14 Maret": how the card and the export write it (a word, so Excel does not turn it into a date). */
export function tulisHutMkt(v: unknown): string {
  const s = hutSahMkt(v)
  return s ? `${Number(s.slice(3))} ${BULAN[Number(s.slice(0, 2)) - 1]}` : ''
}

const kabisat = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0

/** The first anniversary on or after `dari` (YYYY-MM-DD); 29 February falls on the 28th in an ordinary year. */
export function hutBerikutMkt(hut: unknown, dari: string): string | null {
  const s = hutSahMkt(hut)
  if (!s) return null
  const di = (y: number) => `${y}-${s === '02-29' && !kabisat(y) ? '02-28' : s}`
  const y = Number(dari.slice(0, 4))
  return di(y) >= dari ? di(y) : di(y + 1)
}

// ---------------------------------------------------------------- recurring events and group size

/** One list from comma (or ; / new line) separated text: trimmed, no repeats, known names in their usual spelling. */
export function bacaAcaraRutinMkt(v: unknown): string[] {
  const out: string[] = []
  for (const bagian of String(v ?? '').split(/[,;\n]/)) {
    const t = bagian.trim().replace(/\s+/g, ' ')
    if (!t) continue
    const baku = ACARA_RUTIN_MKT.find(a => a.toLowerCase() === t.toLowerCase()) ?? t
    if (!out.some(x => x.toLowerCase() === baku.toLowerCase())) out.push(baku)
  }
  return out
}
export const tulisAcaraRutinMkt = (daftar: string[]) => daftar.join(', ')

// ---------------------------------------------------------------- reminders of the recurring events

/** The anniversary as a recurring event: its day is the HUT date above, not a season. */
export const HUT_ACARA_MKT = 'HUT perusahaan'

/** Recurring events with a season, and when they fall in words: they need no month from marketing. */
export const WAKTU_ACARA_MKT: Record<string, string> = {
  'Bukber': 'Pertengahan Ramadan',
  'Halal bihalal': 'Seminggu setelah Lebaran',
  'Gathering akhir tahun': 'Pertengahan Desember',
  'Natal': 'Sekitar 20 Desember',
}
export const punyaMusimMkt = (acara: string) => Object.hasOwn(WAKTU_ACARA_MKT, acara)

/** Whether the team is reminded of one recurring event, and for an event without a season its month and, when known, its day. */
export interface PengingatAcaraMkt { ingat: boolean, bulan?: number, tanggal?: number }

/** The stored choices (`pengingatAcara`, by event name), cleaned: other shapes dropped, months 1–12 only, a day only if the month has it. */
export function bacaPengingatAcaraMkt(v: unknown): Record<string, PengingatAcaraMkt> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
  const out: Record<string, PengingatAcaraMkt> = {}
  for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
    if (!x || typeof x !== 'object') continue
    const { ingat, bulan, tanggal } = x as { ingat?: unknown, bulan?: unknown, tanggal?: unknown }
    const b = Number(bulan)
    const t = Number(tanggal)
    if (!Number.isInteger(b) || b < 1 || b > 12) out[k] = { ingat: ingat === true }
    else if (Number.isInteger(t) && hutSahMkt(`${String(b).padStart(2, '0')}-${String(t).padStart(2, '0')}`)) out[k] = { ingat: ingat === true, bulan: b, tanggal: t }
    else out[k] = { ingat: ingat === true, bulan: b }
  }
  return out
}

/**
 * Is the team reminded of this recurring event of the client? Marketing switches it in the client form
 * (owner, Dec 2026: not every client wants to be asked again, so nobody has to guess what the system
 * does). Not switched yet: on for an event with a season and for the anniversary with its date, off for
 * the rest, which have no month to remind in until marketing picks one.
 */
export function pengingatAcaraMkt(c: Pick<ClientMkt, 'hut' | 'pengingatAcara'>, acara: string): PengingatAcaraMkt {
  const p = bacaPengingatAcaraMkt(c.pengingatAcara)[acara]
  if (p) return p
  return { ingat: acara === HUT_ACARA_MKT ? !!hutSahMkt(c.hut) : punyaMusimMkt(acara) }
}

/** Usual group size from "40", "± 40 orang" or "40-50" (the first number). '' when there is none. */
export function bacaPaxMkt(v: unknown): number | '' {
  const m = /\d+/.exec(String(v ?? '').replace(/[.,](?=\d{3}\b)/g, ''))
  const n = m ? Number(m[0]) : 0
  return n > 0 && n < 100_000 ? n : ''
}

// ---------------------------------------------------------------- completeness

/** The profile questions still unanswered, in the order the form asks them. */
export function profilKosongMkt(c: Partial<ClientMkt>): string[] {
  const kosong: string[] = []
  if (!String(c.jabatan ?? '').trim()) kosong.push('Jabatan')
  if (c.izinWa !== 'ya' && c.izinWa !== 'tidak') kosong.push('Izin WhatsApp')
  if (!String(c.industri ?? '').trim()) kosong.push('Industri')
  if (!hutSahMkt(c.hut)) kosong.push('HUT perusahaan')
  if (!bacaAcaraRutinMkt(c.acaraRutin).length) kosong.push('Acara rutin')
  if (!bacaPaxMkt(c.paxBiasa)) kosong.push('Jumlah orang')
  return kosong
}

// ---------------------------------------------------------------- grouping (#8)

/** '' = everyone, KOSONG_PROFIL_MKT = not filled in yet, else an industry / a group size bucket. */
export const KOSONG_PROFIL_MKT = '__kosong'
export interface SaringProfilMkt { industri?: string, rombongan?: string }

export function cocokProfilMkt(c: Partial<ClientMkt>, s: SaringProfilMkt): boolean {
  const ind = bacaIndustriMkt(c.industri)
  if (s.industri && (s.industri === KOSONG_PROFIL_MKT ? !!ind : ind.toLowerCase() !== s.industri.toLowerCase())) return false
  const rom = rombonganMkt(bacaPaxMkt(c.paxBiasa))
  if (s.rombongan && (s.rombongan === KOSONG_PROFIL_MKT ? !!rom : rom !== s.rombongan)) return false
  return true
}

/**
 * The industry filter: only industries some client has (a choice that shows nothing is a dead end),
 * in the form's order then typed ones A–Z, each with its number of clients; "belum diisi" last.
 */
export function opsiSaringIndustriMkt(clients: Partial<ClientMkt>[], semua = 'Semua industri') {
  const hitung = new Map<string, { nama: string, n: number }>()
  let kosong = 0
  for (const c of clients) {
    const ind = bacaIndustriMkt(c.industri)
    if (!ind) {
      kosong++
      continue
    }
    const x = hitung.get(ind.toLowerCase()) ?? { nama: ind, n: 0 }
    x.n++
    hitung.set(ind.toLowerCase(), x)
  }
  const urutan = (n: string) => {
    const i = INDUSTRI_MKT.indexOf(n)
    return i < 0 ? INDUSTRI_MKT.length : i
  }
  const isi = [...hitung.values()].sort((a, b) => urutan(a.nama) - urutan(b.nama) || a.nama.localeCompare(b.nama, 'id'))
  return [
    { value: '', label: semua },
    ...isi.map(x => ({ value: x.nama, label: `${x.nama} (${x.n})` })),
    { value: KOSONG_PROFIL_MKT, label: `Industri belum diisi (${kosong})` },
  ]
}

/** The group size filter, each bucket with its number of clients. */
export function opsiSaringRombonganMkt(clients: Partial<ClientMkt>[], semua = 'Semua jumlah orang') {
  const n = (v: string) => clients.filter(c => (rombonganMkt(bacaPaxMkt(c.paxBiasa)) || KOSONG_PROFIL_MKT) === v).length
  return [
    { value: '', label: semua },
    ...ROMBONGAN_MKT.map(r => ({ value: r.value as string, label: `${r.label} (${n(r.value)})` })),
    { value: KOSONG_PROFIL_MKT, label: `Jumlah orang belum diisi (${n(KOSONG_PROFIL_MKT)})` },
  ]
}

/** The recurring-event filter: only events some client holds, in the form's order then typed ones A–Z, with counts. */
export function opsiSaringAcaraMkt(clients: Partial<ClientMkt>[], semua = 'Semua acara rutin') {
  const hitung = new Map<string, { nama: string, n: number }>()
  for (const c of clients) {
    for (const a of bacaAcaraRutinMkt(c.acaraRutin)) {
      const x = hitung.get(a.toLowerCase()) ?? { nama: a, n: 0 }
      x.n++
      hitung.set(a.toLowerCase(), x)
    }
  }
  const urutan = (n: string) => {
    const i = ACARA_RUTIN_MKT.indexOf(n)
    return i < 0 ? ACARA_RUTIN_MKT.length : i
  }
  const isi = [...hitung.values()].sort((a, b) => urutan(a.nama) - urutan(b.nama) || a.nama.localeCompare(b.nama, 'id'))
  return [{ value: '', label: semua }, ...isi.map(x => ({ value: x.nama, label: `${x.nama} (${x.n})` }))]
}
