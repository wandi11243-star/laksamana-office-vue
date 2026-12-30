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

// The team adds its own industries on Database Klien › Pengaturan (`industri` in Marketing's settings document).
export const MAKS_NAMA_INDUSTRI_MKT = 40
/** The industries the team added: trimmed, once each, none that is built in. */
export function industriTambahanMkt(v: unknown): string[] {
  return (Array.isArray(v) ? v : []).reduce<string[]>((ada, x) => {
    const n = bacaIndustriMkt(x)
    return n && ![...INDUSTRI_MKT, ...ada].some(i => i.toLowerCase() === n.toLowerCase()) ? [...ada, n] : ada
  }, [])
}
/** The choices of a client's industry: built in, then the team's. */
export const daftarIndustriMkt = (tambahan: unknown) => [...INDUSTRI_MKT, ...industriTambahanMkt(tambahan)]
/** Why a new industry cannot be added; '' when it can. */
export function salahIndustriMkt(nama: string, tambahan: unknown): string {
  const n = bacaIndustriMkt(nama)
  if (!n) return 'Isi nama industrinya.'
  if (n.length > MAKS_NAMA_INDUSTRI_MKT) return `Paling panjang ${MAKS_NAMA_INDUSTRI_MKT} huruf.`
  return [...daftarIndustriMkt(tambahan), 'Lainnya'].some(i => i.toLowerCase() === n.toLowerCase()) ? 'Industri itu sudah ada di daftar.' : ''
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

/** A name without case, punctuation and the legal form ("PT", "CV" ...), to tell whether two names are one. */
export const intiNamaMkt = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ')
  .replace(/\b(pt|cv|ud|pd|tbk|persero)\b/g, ' ').replace(/\s+/g, ' ').trim()

/**
 * The person to talk to at a client. Marketing enters a company client two ways (seen on 23 Dec 2026): the
 * person in Nama, or the company's own name again in Nama with the person in PIC (sisi client). For the second
 * it is the PIC, '' while nobody filled that in. A client with no company is their own Nama.
 */
export function orangMkt(c?: { nama?: string | null, pic?: string | null, perusahaan?: string | null } | null): string {
  const nama = String(c?.nama ?? '').trim()
  const pt = perusahaanMkt(c)
  if (!pt || intiNamaMkt(nama) !== intiNamaMkt(pt)) return nama
  return String(c?.pic ?? '').trim()
}

/**
 * Events a company tends to hold every year; free text beyond these is kept as typed. Marketing may add their own
 * in the client form (owner, 23 Dec 2026), and those are offered to every client while one still holds them
 * (acaraTambahanMkt): the list is what the clients hold, so nothing else needs to be stored.
 */
export const ACARA_RUTIN_MKT = [
  'Bukber', 'Halal bihalal', 'HUT perusahaan', 'Gathering akhir tahun', 'Rapat / meeting rutin',
  'Ulang tahun', 'Natal', 'Seminar / pelatihan', 'Arisan / komunitas',
]

/**
 * Old names of a recurring event, read as today's. "Ulang tahun karyawan" (a company's party for its staff)
 * became "Ulang tahun" on 23 Dec 2026 (owner): a person who celebrates their own birthday with us, so it is
 * for a client without a company and falls on their birth date.
 */
const ACARA_LAMA_MKT: Record<string, string> = { 'ulang tahun karyawan': 'Ulang tahun' }
const acaraBakuMkt = (t: string) => ACARA_LAMA_MKT[t.toLowerCase()] ?? ACARA_RUTIN_MKT.find(a => a.toLowerCase() === t.toLowerCase()) ?? t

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
    const baku = acaraBakuMkt(t)
    if (!out.some(x => x.toLowerCase() === baku.toLowerCase())) out.push(baku)
  }
  return out
}
export const tulisAcaraRutinMkt = (daftar: string[]) => daftar.join(', ')

// ---------------------------------------------------------------- reminders of the recurring events

/** The anniversary as a recurring event: its day is the HUT date above, not a season. */
export const HUT_ACARA_MKT = 'HUT perusahaan'
/** The client's own birthday party as a recurring event: its day is the birth date (Tanggal Lahir), not a season. */
export const ULTAH_ACARA_MKT = 'Ulang tahun'

/** Month and day ("12-31") of a birth date stored as YYYY-MM-DD; '' when it is not a real calendar day. */
export function bulanHariLahirMkt(lahir: unknown): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(lahir ?? '').trim().slice(0, 10))
  if (!m) return ''
  const [y, b, h] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const d = new Date(Date.UTC(y, b - 1, h))
  return d.getUTCFullYear() === y && d.getUTCMonth() === b - 1 && d.getUTCDate() === h ? `${m[2]}-${m[3]}` : ''
}

/**
 * The recurring events to offer in the client form: a company has no birthday party and a person no
 * company anniversary, so each sees only its own (owner, 23 Dec 2026). One already ticked stays, so it
 * can be unticked.
 */
export function opsiAcaraRutinMkt(perorangan: boolean, dipilih: string[] = [], tambahan: string[] = []): string[] {
  const lain = perorangan ? HUT_ACARA_MKT : ULTAH_ACARA_MKT
  const baku = ACARA_RUTIN_MKT.filter(a => a !== lain || dipilih.includes(a))
  return [...baku, ...tambahan.filter(t => !baku.some(a => a.toLowerCase() === t.toLowerCase()))]
}

/** The recurring events marketing added themselves, from every client: the one most clients hold first. */
export function acaraTambahanMkt(clients: { acaraRutin?: unknown }[]): string[] {
  const hitung = new Map<string, { nama: string, n: number }>()
  for (const c of clients) {
    for (const a of bacaAcaraRutinMkt(c.acaraRutin)) {
      if (ACARA_RUTIN_MKT.includes(a)) continue
      const x = hitung.get(a.toLowerCase()) ?? { nama: a, n: 0 }
      x.n++
      hitung.set(a.toLowerCase(), x)
    }
  }
  return [...hitung.values()].sort((a, b) => b.n - a.n || a.nama.localeCompare(b.nama, 'id')).map(x => x.nama)
}

/** Longest name of an added recurring event: it is shown as a chip and in messages. */
export const PANJANG_ACARA_MKT = 40

/**
 * A recurring event typed in "+ Acara lain": one name (a comma would split it into two when stored), spaces tidied,
 * the first letter capitalised. A name already on the list, or one of its old names, becomes that entry, and
 * `pilihan` (what the form offers) gives an added event the spelling it already has. Birthday and anniversary
 * keep their rule: each belongs to one kind of client.
 */
export function acaraBaruMkt(teks: string, perorangan: boolean, pilihan: string[] = []): { nama: string } | { galat: string } {
  const t = String(teks ?? '').replace(/[,;\n]+/g, ' ').trim().replace(/\s+/g, ' ')
  if (!t) return { galat: 'Tulis nama acaranya.' }
  if (t.length > PANJANG_ACARA_MKT) return { galat: `Nama acara paling panjang ${PANJANG_ACARA_MKT} huruf.` }
  const baku = acaraBakuMkt(t)
  if (perorangan && baku === HUT_ACARA_MKT) return { galat: 'HUT perusahaan hanya untuk klien perusahaan. Isi Perusahaan / Organisasi dulu.' }
  if (!perorangan && baku === ULTAH_ACARA_MKT) return { galat: 'Ulang tahun hanya untuk klien perorangan. Untuk perusahaan, pilih HUT perusahaan.' }
  const ada = pilihan.find(a => a.toLowerCase() === baku.toLowerCase())
  if (ada) return { nama: ada }
  return { nama: ACARA_RUTIN_MKT.includes(baku) ? baku : baku.charAt(0).toUpperCase() + baku.slice(1) }
}

/** Recurring events with a season, and when they fall in words: they need no month from marketing. */
export const WAKTU_ACARA_MKT: Record<string, string> = {
  'Bukber': 'Pertengahan Ramadan',
  'Halal bihalal': 'Seminggu setelah Lebaran',
  'Gathering akhir tahun': 'Pertengahan Desember',
  'Natal': 'Sekitar 20 Desember',
}
export const punyaMusimMkt = (acara: string) => Object.hasOwn(WAKTU_ACARA_MKT, acara)

/** Whether the team is reminded of one recurring event, and for an event without a season its month and, when known, its day. */
export interface PengingatAcaraMkt {
  ingat: boolean
  bulan?: number
  tanggal?: number
  /** Repeats every this many months; absent = once a year. Only for events with a picked month. */
  ulang?: UlangAcaraMkt
  /** What marketing wrote about it ("Rapat direksi, 30 orang"). */
  catatan?: string
}
export type UlangAcaraMkt = 1 | 3 | 6
export const PANJANG_CATATAN_ACARA_MKT = 200

/** The stored choices (`pengingatAcara`, by event name), cleaned: other shapes dropped, months 1–12 only, a day only if the month has it. */
export function bacaPengingatAcaraMkt(v: unknown): Record<string, PengingatAcaraMkt> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
  const out: Record<string, PengingatAcaraMkt> = {}
  // An old name gives way to today's when both are stored.
  for (const [lama, x] of Object.entries(v as Record<string, unknown>).sort(([a], [b]) => Number(a !== acaraBakuMkt(a)) - Number(b !== acaraBakuMkt(b)))) {
    const k = acaraBakuMkt(lama)
    if (Object.hasOwn(out, k)) continue
    if (!x || typeof x !== 'object') continue
    const { ingat, bulan, tanggal, ulang, catatan } = x as Record<string, unknown>
    const u = Number(ulang)
    const ket = typeof catatan === 'string' ? catatan.trim().slice(0, PANJANG_CATATAN_ACARA_MKT) : ''
    const lain = { ...(u === 1 || u === 3 || u === 6 ? { ulang: u as UlangAcaraMkt } : {}), ...(ket ? { catatan: ket } : {}) }
    const b = Number(bulan)
    const t = Number(tanggal)
    if (!Number.isInteger(b) || b < 1 || b > 12) out[k] = { ingat: ingat === true, ...lain }
    else if (Number.isInteger(t) && hutSahMkt(`${String(b).padStart(2, '0')}-${String(t).padStart(2, '0')}`)) out[k] = { ingat: ingat === true, bulan: b, tanggal: t, ...lain }
    else out[k] = { ingat: ingat === true, bulan: b, ...lain }
  }
  return out
}

/**
 * Is the team reminded of this recurring event of the client? Marketing switches it in the client form
 * (owner, Dec 2026: not every client wants to be asked again, so nobody has to guess what the system
 * does). Not switched yet: on for an event with a season, for the anniversary with its date and for the
 * birthday with a birth date; off for the rest, which have no month to remind in until marketing picks one.
 */
export function pengingatAcaraMkt(c: Pick<ClientMkt, 'hut' | 'pengingatAcara'> & { birthday?: string }, acara: string): PengingatAcaraMkt {
  const p = bacaPengingatAcaraMkt(c.pengingatAcara)[acara]
  if (p) return p
  if (acara === HUT_ACARA_MKT) return { ingat: !!hutSahMkt(c.hut) }
  if (acara === ULTAH_ACARA_MKT) return { ingat: !!bulanHariLahirMkt(c.birthday) }
  return { ingat: punyaMusimMkt(acara) }
}

/** Usual group size from "40", "± 40 orang" or "40-50" (the first number). '' when there is none. */
export function bacaPaxMkt(v: unknown): number | '' {
  const m = /\d+/.exec(String(v ?? '').replace(/[.,](?=\d{3}\b)/g, ''))
  const n = m ? Number(m[0]) : 0
  return n > 0 && n < 100_000 ? n : ''
}

// ---------------------------------------------------------------- completeness

/**
 * The profile questions that apply to this client, in the order the form asks them. A person without a
 * company (perorangan) is not asked for a job title, an industry or a company anniversary (owner, 23 Dec
 * 2026): counting them kept such a client "incomplete" forever, and marketing filled them in anyway.
 */
export function profilDitanyaMkt(c: Partial<ClientMkt>): string[] {
  return perusahaanMkt(c)
    ? ['Jabatan', 'Izin WhatsApp', 'Industri', 'HUT perusahaan', 'Acara rutin', 'Jumlah orang']
    : ['Izin WhatsApp', 'Acara rutin', 'Jumlah orang']
}

/** The profile questions (of profilDitanyaMkt) still unanswered, in the order the form asks them. */
export function profilKosongMkt(c: Partial<ClientMkt>): string[] {
  const terisi: Record<string, boolean> = {
    'Jabatan': !!String(c.jabatan ?? '').trim(),
    'Izin WhatsApp': c.izinWa === 'ya' || c.izinWa === 'tidak',
    'Industri': !!String(c.industri ?? '').trim(),
    'HUT perusahaan': !!hutSahMkt(c.hut),
    'Acara rutin': !!bacaAcaraRutinMkt(c.acaraRutin).length,
    'Jumlah orang': !!bacaPaxMkt(c.paxBiasa),
  }
  return profilDitanyaMkt(c).filter(k => !terisi[k])
}

// ---------------------------------------------------------------- grouping (#8)

/** '' = everyone, KOSONG_PROFIL_MKT = not filled in yet, else an industry / a group size bucket. */
export const KOSONG_PROFIL_MKT = '__kosong'
export interface SaringProfilMkt { industri?: string, rombongan?: string, acara?: string }

export function cocokProfilMkt(c: Partial<ClientMkt>, s: SaringProfilMkt): boolean {
  const ind = bacaIndustriMkt(c.industri)
  if (s.industri && (s.industri === KOSONG_PROFIL_MKT ? !!ind : ind.toLowerCase() !== s.industri.toLowerCase())) return false
  const rom = rombonganMkt(bacaPaxMkt(c.paxBiasa))
  if (s.rombongan && (s.rombongan === KOSONG_PROFIL_MKT ? !!rom : rom !== s.rombongan)) return false
  // A client holds several recurring events: any one of them matches.
  if (s.acara && !bacaAcaraRutinMkt(c.acaraRutin).some(a => a.toLowerCase() === s.acara!.toLowerCase())) return false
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
