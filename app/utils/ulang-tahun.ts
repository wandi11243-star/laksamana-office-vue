// Client birthdays (Marketing › Ulang tahun klien, pages/marketing/ultah): whose is next, what was done for
// it, and the greeting. The rules and the wording come from the owner's Database Klien file
// (public/database-klien/app.html: ultahBerikut, panggilan, setelan.ultah); the clients are
// Marketing's own rows. Pure: no Vue, no API. Guard: tools/uji-ulang-tahun.mjs.
import type { ClientMkt, UltahMkt } from '~/utils/marketing'
import { hariKe } from '~/utils/kalender'
import type { TingkatMkt } from '~/utils/marketing-tingkat'
import { hutBerikutMkt, orangMkt, perusahaanMkt } from '~/utils/marketing-profil'

// ---------------------------------------------------------------- dates

/** The birth date when it is a real calendar day (YYYY-MM-DD), else ''. An Excel import can leave free text here. */
export function tglLahirSah(v?: string | null): string {
  const s = String(v ?? '').trim().slice(0, 10)
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return ''
  const [y, b, h] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const d = new Date(Date.UTC(y, b - 1, h))
  return d.getUTCFullYear() === y && d.getUTCMonth() === b - 1 && d.getUTCDate() === h ? s : ''
}

const kabisat = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0

/** The first birthday on or after `dari`. Someone born on 29 Feb is greeted on 28 Feb in an ordinary year. */
export function ultahBerikut(lahir: string | undefined, dari: string): string | null {
  const l = tglLahirSah(lahir)
  if (!l) return null
  const bh = l.slice(5)
  const di = (y: number) => `${y}-${bh === '02-29' && !kabisat(y) ? '02-28' : bh}`
  const y = Number(dari.slice(0, 4))
  return di(y) >= dari ? di(y) : di(y + 1)
}

/** The age reached on that birthday; null when the birth year cannot be right. */
export function umurPada(lahir: string | undefined, tgl: string): number | null {
  const l = tglLahirSah(lahir)
  const n = l ? Number(tgl.slice(0, 4)) - Number(l.slice(0, 4)) : 0
  return n > 0 && n <= 110 ? n : null
}

// ---------------------------------------------------------------- the list

export interface BarisUltah {
  c: ClientMkt
  /** The birthday this time, YYYY-MM-DD. */
  tgl: string
  /** Days from today; 0 = today. */
  sisa: number
  umur: number | null
  /** What was done for THIS birthday, null when nothing yet. */
  catatan: UltahMkt | null
  /** The company's anniversary (profile "HUT perusahaan", Dec 2026) instead of the person's birthday. */
  hut?: boolean
}

/**
 * Whose birthday it is: the person on file. At a company client that is the PIC when Nama only repeats the
 * company (orangMkt), so "CV Sinar Abadi" with PIC "Pak Budi" is Pak Budi's birthday (24 Dec 2026: the greeting
 * read "Selamat ulang tahun, CV!"). '' when the company names nobody.
 */
export const orangUltah = (c: Pick<ClientMkt, 'nama' | 'perusahaan'> & { pic?: string }) => orangMkt(c)

/** The name a row goes by: the company for an anniversary, the person for a birthday (the name on file when nobody is named). */
export const namaBarisUltah = (b: Pick<BarisUltah, 'c' | 'hut'>) =>
  (b.hut ? perusahaanMkt(b.c) || String(b.c.nama ?? '') : orangUltah(b.c) || String(b.c.nama ?? ''))

/** How far ahead the page looks: one month (the user, 29 Dec 2026: 60 and 90 days are too far off). */
export const SAMPAI_ULTAH = 30

/** Clients whose birthday falls within `sampai` days, the nearest first. */
export function daftarUltah(clients: ClientMkt[], hari: string, sampai = SAMPAI_ULTAH): BarisUltah[] {
  const out: BarisUltah[] = []
  for (const c of clients) {
    const tgl = ultahBerikut(c.birthday, hari)
    if (!tgl) continue
    const sisa = hariKe(tgl) - hariKe(hari)
    if (sisa > sampai) continue
    out.push({ c, tgl, sisa, umur: umurPada(c.birthday, tgl), catatan: c.ultah?.tahun === Number(tgl.slice(0, 4)) ? c.ultah : null })
  }
  return out.sort((a, b) => a.sisa - b.sisa || namaBarisUltah(a).localeCompare(namaBarisUltah(b), 'id'))
}

/**
 * Company anniversaries within `sampai` days, as rows marked `hut`. What was done for one is kept in
 * `hutCatatan`, one year at a time like `ultah`, so a person's greeting and their company's never mix.
 */
export function daftarHut(clients: ClientMkt[], hari: string, sampai = SAMPAI_ULTAH): BarisUltah[] {
  const out: BarisUltah[] = []
  for (const c of clients) {
    const tgl = hutBerikutMkt(c.hut, hari)
    if (!tgl) continue
    const sisa = hariKe(tgl) - hariKe(hari)
    if (sisa > sampai) continue
    out.push({ c, tgl, sisa, umur: null, catatan: c.hutCatatan?.tahun === Number(tgl.slice(0, 4)) ? c.hutCatatan : null, hut: true })
  }
  return out
}

/** Birthdays and company anniversaries in one list, the nearest first; on one day the people first. */
export function daftarUcapan(clients: ClientMkt[], hari: string, sampai = SAMPAI_ULTAH): BarisUltah[] {
  return [...daftarUltah(clients, hari, sampai), ...daftarHut(clients, hari, sampai)]
    .sort((a, b) => a.sisa - b.sisa || Number(!!a.hut) - Number(!!b.hut) || namaBarisUltah(a).localeCompare(namaBarisUltah(b), 'id'))
}

/** Days until the next birthday (0 = today); null without a usable birth date. */
export function sisaUltah(lahir: string | undefined, hari: string): number | null {
  const tgl = ultahBerikut(lahir, hari)
  return tgl ? hariKe(tgl) - hariKe(hari) : null
}

/**
 * The birth-date filter of Database Klien: only a missing date. Who has a birthday coming is Marketing ›
 * Ulang tahun klien, so the client list does not repeat it (24 Dec 2026).
 */
export type SaringUltah = '' | 'kosong'
export const OPSI_SARING_ULTAH: { value: SaringUltah, label: string }[] = [
  { value: '', label: 'Semua tanggal lahir' },
  { value: 'kosong', label: 'Tanggal lahir belum diisi' },
]
export function cocokSaringUltah(c: ClientMkt, saring: SaringUltah, hari: string): boolean {
  return !saring || sisaUltah(c.birthday, hari) === null
}

export interface KelompokUltah { key: string, judul: string, isi: BarisUltah[] }

/** The groups of the page. "Hari ini", 7 and 30 days stay when empty (the user, 29 Dec 2026); "Besok" does not. */
export function kelompokUltah(baris: BarisUltah[]): KelompokUltah[] {
  const g = (key: string, judul: string, dari: number, sampai: number) =>
    ({ key, judul, isi: baris.filter(b => b.sisa >= dari && b.sisa <= sampai) })
  return [g('hari-ini', 'Hari ini', 0, 0), g('besok', 'Besok', 1, 1), g('minggu', '7 hari ke depan', 2, 7), g('bulan', '30 hari ke depan', 8, SAMPAI_ULTAH)]
    .filter(x => x.key !== 'besok' || x.isi.length)
}

/** The company anniversaries of one month (`YYYY-MM`), by day. */
export function hutDiBulan(clients: ClientMkt[], bulan: string): Map<string, ClientMkt[]> {
  const out = new Map<string, ClientMkt[]>()
  for (const c of clients) {
    const tgl = hutBerikutMkt(c.hut, `${bulan}-01`)
    if (tgl?.startsWith(bulan)) out.set(tgl, [...(out.get(tgl) ?? []), c])
  }
  return out
}

/** The birthdays of one month (`YYYY-MM`), by day. */
export function ultahDiBulan(clients: ClientMkt[], bulan: string): Map<string, ClientMkt[]> {
  const out = new Map<string, ClientMkt[]>()
  for (const c of clients) {
    const tgl = ultahBerikut(c.birthday, `${bulan}-01`)
    if (tgl?.startsWith(bulan)) out.set(tgl, [...(out.get(tgl) ?? []), c])
  }
  return out
}

// ---------------------------------------------------------------- the greeting

/**
 * Before the day: congratulate on what is coming, then invite them to celebrate here (owner, 29 Dec 2026:
 * cheerful and inviting; ask whether they are interested and for how many, and offer to arrange it all).
 * Editable in WhatsApp. The age is left out when the birth year is unknown, and for a company.
 */
export function pesanMenjelangUltah(b: Pick<BarisUltah, 'c' | 'hut' | 'tgl' | 'umur'>, pengirim: string, tanggal: string): string {
  const siapa = panggilanKlien(orangUltah(b.c)) || 'Kakak'
  const pembuka = b.hut
    ? `Wah, sebentar lagi ${perusahaanMkt(b.c) || String(b.c.nama ?? '')} merayakan HUT, tepatnya ${tanggal}! `
    + 'Selamat ya, semoga makin sukses, makin kompak, dan terus bertumbuh. 🥳'
    : `Wah, sebentar lagi ${siapa} ulang tahun${b.umur ? ` yang ke-${b.umur}` : ''}, tepatnya ${tanggal}! `
      + 'Selamat ya, semoga makin sehat, makin bahagia, dan makin banyak hal seru di umur yang baru. 🥳'
  const ajakan = b.hut
    ? 'Momen seperti ini sayang kalau lewat begitu saja. Yuk rayakan bareng tim di Laksamana Muda! '
    + 'Tertarik? Kira-kira berapa orang yang ikut? 🎂'
    : 'Biar harinya makin berkesan, yuk rayakan di Laksamana Muda! Tertarik? Kira-kira mau ajak berapa orang? 🎂'
  const saya = pengirim.trim() ? `${pengirim.trim()} - ` : 'Tim '
  return `Halo ${siapa}! 🎉\n\n${pembuka}\n\n${ajakan}\n\n`
    + 'Kalau berminat, balas chat ini saja ya. Kami bantu siapkan semuanya sampai acaranya beres, '
    + `tinggal datang dan menikmati! ✨\n\nSalam hangat,\n${saya}Laksamana Muda`
}

/** Used until someone saves another text (`pesanUltah` in Marketing's settings). The emoji is part of the message. */
export const PESAN_ULTAH_BAWAAN = 'Selamat ulang tahun, {panggilan}! 🎉🎂\n\n'
  + 'Hari spesial nih! Semoga makin sehat, makin bahagia, dan semua rencananya lancar. 🥳\n\n'
  + 'Sudah ada rencana merayakannya? Yuk rayakan di Laksamana Muda! Kira-kira mau ajak berapa orang? '
  + 'Kabari kami ya, nanti kami bantu siapkan sampai beres. ✨\n\n'
  + 'Salam hangat,\nKeluarga Laksamana Muda'

const SAPAAN = /^(bu|ibu|pak|bapak|bpk|kak|kakak|bang|mas|mbak|mba|ko|koh|ci|cici|dr|h|hj)\.?$/i
const besarAwal = (k: string) => k.charAt(0).toUpperCase() + k.slice(1).toLowerCase()

/** What the greeting calls them: the first name, after its title when there is one ("Bu Rina"). */
export function panggilanKlien(nama?: string): string {
  const kata = String(nama ?? '').trim().split(/\s+/).filter(Boolean)
  const bersapaan = SAPAAN.test(kata[0] ?? '') && kata.length > 1
  return kata.slice(0, bersapaan ? 2 : 1).map((k, i) => {
    if (bersapaan && i === 0) return besarAwal(k)
    // Typed in capitals or in small letters: a greeting should not shout. Two-letter names (AJ) stay.
    return k.length > 2 && (k === k.toUpperCase() || k === k.toLowerCase()) ? besarAwal(k) : k
  }).join(' ')
}

/** Used until someone saves another text (`pesanHut` in Marketing's settings). The emoji is part of the message. */
export const PESAN_HUT_BAWAAN = 'Selamat ulang tahun untuk {perusahaan}! 🎉🎂\n\n'
  + 'Terima kasih sudah jadi bagian dari Laksamana Muda. Semoga makin sukses, makin kompak, dan terus bertumbuh. 🥳\n\n'
  + 'Yuk rayakan momennya bareng tim di Laksamana Muda! Tertarik? Kira-kira berapa orang yang ikut? '
  + 'Kabari kami ya, nanti kami bantu siapkan sampai beres. ✨\n\n'
  + 'Salam hangat,\nKeluarga Laksamana Muda'

/**
 * The anniversary text: {perusahaan} = the company (else the name on file), {panggilan} and {nama} = the contact
 * person (orangUltah: the PIC when Nama only repeats the company), "Kakak" when the company names nobody.
 */
export function isiPesanHut(pesan: string, c: Pick<ClientMkt, 'nama' | 'perusahaan'> & { pic?: string }): string {
  const orang = orangUltah(c)
  const isi: Record<string, string> = {
    perusahaan: perusahaanMkt(c) || String(c.nama ?? '').trim(),
    panggilan: panggilanKlien(orang) || 'Kakak',
    nama: orang || 'Kakak',
  }
  return pesan.replace(/\{(perusahaan|panggilan|nama)\}/g, (_, k: string) => isi[k]!)
}

/**
 * The text with {panggilan} and {nama} filled in; other words in braces stay as typed. `nama` is the person
 * (orangUltah); without one both read "Kakak", never an empty "Selamat ulang tahun, !".
 */
export function isiPesanUltah(pesan: string, nama?: string): string {
  const isi: Record<string, string> = { panggilan: panggilanKlien(nama) || 'Kakak', nama: String(nama ?? '').trim() || 'Kakak' }
  // A function, not a text: "$&" inside a name would otherwise be read as a replacement pattern.
  return pesan.replace(/\{(panggilan|nama)\}/g, (_, k: string) => isi[k]!)
}

// ---------------------------------------------------------------- the gift

/** Select items cannot be empty, so "nothing yet" has a word of its own; it is stored as no value. */
export const OPSI_HADIAH: { value: 'belum' | 'siap' | 'beri', label: string }[] = [
  { value: 'belum', label: 'Belum disiapkan' },
  { value: 'siap', label: 'Sudah disiapkan' },
  { value: 'beri', label: 'Sudah diberikan' },
]

/** For a company anniversary the gift matters less than the occasion: offer to host the celebration. */
export const USULAN_HUT = 'Ucapan + tawarkan acara HUT bersama tim'

/** Suggested gift by the client's level (utils/marketing-tingkat.ts), from the owner's file. */
export const USULAN_HADIAH: Record<TingkatMkt, string> = {
  vip: 'Kue ulang tahun + kartu ucapan',
  loyal: 'Dessert gratis saat datang',
  regular: 'Voucher minuman',
  baru: 'Ucapan WhatsApp',
}

export const MAKS_USULAN_HADIAH = 120
export type UsulanHadiahMkt = Record<TingkatMkt | 'hut', string>
/** The texts above as the team changed them (Database Klien › Pengaturan, `usulanHadiah`); empty = the default. */
export function bacaUsulanHadiahMkt(v: unknown): UsulanHadiahMkt {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>
  const bawaan: UsulanHadiahMkt = { ...USULAN_HADIAH, hut: USULAN_HUT }
  return Object.fromEntries(Object.entries(bawaan).map(([k, teks]) => {
    const x = o[k]
    return [k, (typeof x === 'string' && x.trim().slice(0, MAKS_USULAN_HADIAH)) || teks]
  })) as UsulanHadiahMkt
}
