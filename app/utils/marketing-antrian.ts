// Marketing › Antrian Follow Up: who to contact today, who is overdue, which new leads nobody has
// followed up yet, and which clients usually hold an event in the coming weeks (Acara tahunan).
// Pure rules over the Marketing state: no API, no Vue. Screen: pages/marketing/followup.vue.
// Tested by tools/uji-marketing-antrian.mjs.
//
// Not in the old Office: added Dec 2026 (owner: develop the CRM). Reminders before this screen fired
// only on the planned day itself (pengingatMkt), so a follow-up missed once vanished from every list.
import type { ClientMkt, EventMkt, FollowupMkt } from '~/utils/marketing'
import { hariAntaraMkt, STATUS_OMSET_MKT, TAHAP_TERBUKA_MKT, tglMkt } from '~/utils/marketing'
import { BULAN, tambahHari } from '~/utils/format'
import { panggilanKlien } from '~/utils/ulang-tahun'
import type { PengingatAcaraMkt } from '~/utils/marketing-profil'
import { HUT_ACARA_MKT, ULTAH_ACARA_MKT, WAKTU_ACARA_MKT, bacaAcaraRutinMkt, bulanHariLahirMkt, hutBerikutMkt, hutSahMkt, pengingatAcaraMkt, perusahaanMkt, punyaMusimMkt, tulisHutMkt } from '~/utils/marketing-profil'

/** "YYYY-MM-DD" when the value starts with a real date, else '' (imported sheets carry free text). */
export function tglSahMkt(v?: string | null): string {
  const s = String(v ?? '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return ''
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s ? s : ''
}

const terbukaMkt = (e: EventMkt) => TAHAP_TERBUKA_MKT.includes(e.status)

/** The latest follow-up per event and per client, in one pass. */
export function fuTerakhirMkt(followups: FollowupMkt[]) {
  const perEvent = new Map<string, FollowupMkt>()
  const perKlien = new Map<string, FollowupMkt>()
  for (const f of followups) {
    const at = String(f.at ?? '')
    if (f.eventId && at > String(perEvent.get(f.eventId)?.at ?? '')) perEvent.set(f.eventId, f)
    if (f.clientId && at > String(perKlien.get(f.clientId)?.at ?? '')) perKlien.set(f.clientId, f)
  }
  return { perEvent, perKlien }
}

// ---------------------------------------------------------------- the queue

export type KelompokFuMkt = 'telat' | 'hari' | 'pekan' | 'bulan'

/** How far ahead Jadwal follow up looks: 7 days, then up to 30 (owner, 24 Dec 2026), as Acara tahunan groups them. */
export const JENDELA_FU_MKT = 30

export interface BarisFuMkt {
  /** 'e:<event id>' or 'c:<client id>': unique across both kinds. */
  kunci: string
  /** An open opportunity's follow-up, or the client's own date (nurture: no open opportunity). */
  jenis: 'event' | 'klien'
  clientId: string
  klien?: ClientMkt
  event?: EventMkt
  /** The planned day (nextFU). */
  tgl: string
  /** Days from today: negative = overdue. */
  selisih: number
  kelompok: KelompokFuMkt
  /** Marketing PIC: a users id. */
  pic?: string
  /** The latest follow-up logged on this event (event rows) or this client (client rows). */
  terakhir?: FollowupMkt
}

/**
 * The follow-ups due up to `kedepan` days from today, overdue included.
 *
 * Event rows: open opportunities with a next date (the follow-up sheet moves it on every log).
 * Client rows: the client's own date, as the reminders read it: only while the client has no open
 * opportunity (that one carries the follow-up), and no longer once a follow-up was logged for the
 * client on or after the planned day. A log on one of the client's events leaves the client's own
 * date as it was, so without that check an old date would come back as overdue after every deal.
 *
 * Order: overdue, today, the coming 7 days, then up to `kedepan`; inside each the day nearest to today
 * first (yesterday's miss above last month's).
 */
export function antrianFuMkt(events: EventMkt[], clients: ClientMkt[], followups: FollowupMkt[], hari: string, kedepan = JENDELA_FU_MKT): BarisFuMkt[] {
  const sampai = tambahHari(hari, kedepan)
  const { perEvent, perKlien } = fuTerakhirMkt(followups)
  const klien = new Map(clients.map(c => [c.id, c]))
  const berpeluang = new Set(events.filter(terbukaMkt).map(e => e.clientId))
  const kelompok = (s: number): KelompokFuMkt => (s < 0 ? 'telat' : s === 0 ? 'hari' : s <= 7 ? 'pekan' : 'bulan')
  const out: BarisFuMkt[] = []

  for (const e of events) {
    const tgl = tglSahMkt(e.nextFU)
    if (!terbukaMkt(e) || !tgl || tgl > sampai) continue
    const selisih = hariAntaraMkt(hari, tgl)
    out.push({ kunci: `e:${e.id}`, jenis: 'event', clientId: e.clientId, klien: klien.get(e.clientId), event: e, tgl, selisih, kelompok: kelompok(selisih), pic: e.mktPIC, terakhir: perEvent.get(e.id) })
  }
  for (const c of clients) {
    const tgl = tglSahMkt(c.nextFU)
    if (!tgl || tgl > sampai || berpeluang.has(c.id)) continue
    const terakhir = perKlien.get(c.id)
    if (terakhir && String(terakhir.at ?? '').slice(0, 10) >= tgl) continue
    const selisih = hariAntaraMkt(hari, tgl)
    out.push({ kunci: `c:${c.id}`, jenis: 'klien', clientId: c.id, klien: c, tgl, selisih, kelompok: kelompok(selisih), pic: c.mktPIC, terakhir })
  }

  const urutan: Record<KelompokFuMkt, number> = { telat: 0, hari: 1, pekan: 2, bulan: 3 }
  return out.sort((a, b) => urutan[a.kelompok] - urutan[b.kelompok]
    || Math.abs(a.selisih) - Math.abs(b.selisih)
    || String(a.klien?.nama ?? '').localeCompare(String(b.klien?.nama ?? '')))
}

/**
 * The title of a client's own follow-up (no open opportunity), from their events: a won event still to come is
 * something to prepare; otherwise greet them again, naming the last one (the user, 29 Dec 2026).
 */
export function judulFuKlienMkt(events: EventMkt[], clientId: string, hari: string): string {
  const milik = events.filter(e => e.clientId === clientId)
  const urut = (a: EventMkt, b: EventMkt) => tglSahMkt(a.tanggal).localeCompare(tglSahMkt(b.tanggal))
  const menang = milik.filter(e => STATUS_OMSET_MKT.includes(e.status))
  const depan = menang.filter(e => e.status !== 'Event Done' && tglSahMkt(e.tanggal) >= hari).sort(urut)[0]
  if (depan) {
    const t = tglSahMkt(depan.tanggal)
    return `Persiapan · ${depan.nama || 'Acara'}, ${Number(t.slice(8))} ${BULAN[Number(t.slice(5, 7)) - 1]}`
  }
  const lalu = (menang.length ? menang : milik).sort(urut).at(-1)
  if (!lalu) return 'Sapa klien · belum ada event'
  return `Sapa lagi · terakhir ${lalu.nama || 'acara'}${menang.length ? '' : ' (batal)'}`
}

// ---------------------------------------------------------------- leads with no next date

export interface LeadTanpaJadwalMkt {
  event: EventMkt
  klien?: ClientMkt
  /** Days since the opportunity was entered (null: no creation date). */
  umur: number | null
  /** Days until the event itself (null: no date yet; negative: the date has passed). */
  hMin: number | null
  terakhir?: FollowupMkt
}

/**
 * Open opportunities with no next follow-up date. A new Lead gets its first date only when a
 * follow-up is logged, so these are mostly leads nobody has called yet. The nearest event first
 * (a lead for next week cannot wait), then the ones without a date, longest waiting first; leads
 * whose event day has already passed go last: they need closing or a new date, not a sales call.
 */
export function leadTanpaJadwalMkt(events: EventMkt[], clients: ClientMkt[], followups: FollowupMkt[], hari: string): LeadTanpaJadwalMkt[] {
  const { perEvent } = fuTerakhirMkt(followups)
  const klien = new Map(clients.map(c => [c.id, c]))
  const rows = events
    .filter(e => terbukaMkt(e) && !tglSahMkt(e.nextFU))
    .map((e) => {
      const dibuat = tglSahMkt(e.createdAt)
      const tgl = tglSahMkt(e.tanggal)
      return {
        event: e,
        klien: klien.get(e.clientId),
        umur: dibuat ? hariAntaraMkt(dibuat, hari) : null,
        hMin: tgl ? hariAntaraMkt(hari, tgl) : null,
        terakhir: perEvent.get(e.id),
      }
    })
  const kelas = (r: LeadTanpaJadwalMkt) => (r.hMin === null ? 1 : r.hMin >= 0 ? 0 : 2)
  return rows.sort((a, b) => kelas(a) - kelas(b)
    || (kelas(a) === 0 ? a.hMin! - b.hMin! : 0)
    || (kelas(a) === 2 ? b.hMin! - a.hMin! : 0)
    || (b.umur ?? -1) - (a.umur ?? -1))
}

// ---------------------------------------------------------------- the Islamic calendar

interface Hijriah { tahun: number, bulan: number, hari: number }

/**
 * Umm al-Qura through Intl, the browser's own calendar data: no table to keep up to date. A browser
 * that lacks the calendar answers in Gregorian instead of failing, hence the resolvedOptions check.
 * Indonesia's official first day of Ramadan can differ from it by a day; every use here says "sekitar".
 */
const FMT_HIJRIAH: Intl.DateTimeFormat | null = (() => {
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' })
    return f.resolvedOptions().calendar.startsWith('islamic') ? f : null
  }
  catch {
    return null
  }
})()

export function hijriahMkt(tgl: string): Hijriah | null {
  if (!FMT_HIJRIAH || !tglSahMkt(tgl)) return null
  const p = Object.fromEntries(FMT_HIJRIAH.formatToParts(new Date(`${tgl}T00:00:00Z`)).map(x => [x.type, x.value]))
  const h = { tahun: Number.parseInt(String(p.year ?? p.relatedYear ?? ''), 10), bulan: Number(p.month), hari: Number(p.day) }
  return Number.isFinite(h.tahun) && h.bulan >= 1 && h.bulan <= 12 && h.hari >= 1 && h.hari <= 30 ? h : null
}

/** Ramadan-bound by name or by date: buka bersama, sahur, halal bihalal, or any event held in Ramadan. */
const KATA_RAMADAN = /\b(bukber|buka\s*(puasa|bersama|bareng)|iftar|ifthar|sahur|ramadh?an|halal\s*bi\s*halal|halalbihalal|lebaran|idul\s*fitri|syawalan)\b/i
export function ikutRamadanMkt(e: Pick<EventMkt, 'nama' | 'jenis' | 'tanggal'>): boolean {
  return KATA_RAMADAN.test(`${e.nama ?? ''} ${e.jenis ?? ''}`) || hijriahMkt(String(e.tanggal ?? ''))?.bulan === 9
}

/** The same Hijri day one Hijri year later (about 354 days). Without the calendar: 354 days flat. */
export function hijriahBerikutMkt(tgl: string): string {
  const asal = hijriahMkt(tgl)
  if (asal) {
    for (const n of [354, 355, 353, 356]) {
      const t = tambahHari(tgl, n)
      const h = hijriahMkt(t)
      if (h && h.bulan === asal.bulan && h.hari === asal.hari) return t
    }
  }
  return tambahHari(tgl, 354)
}

/** First day of the Ramadan a date falls in, or '' outside Ramadan. */
export function awalRamadanMkt(tgl: string): string {
  const h = hijriahMkt(tgl)
  return h?.bulan === 9 ? tambahHari(tgl, 1 - h.hari) : ''
}

/** Same day and month one year later; 29 February falls on the 28th in an ordinary year. */
export function tahunBerikutMkt(tgl: string): string {
  const [y, m, d] = tgl.split('-').map(Number) as [number, number, number]
  const kabisat = (t: number) => (t % 4 === 0 && t % 100 !== 0) || t % 400 === 0
  const hari = m === 2 && d === 29 && !kabisat(y + 1) ? 28 : d
  return `${y + 1}-${String(m).padStart(2, '0')}-${String(hari).padStart(2, '0')}`
}

// ---------------------------------------------------------------- annual events

/** Days ahead an annual event is shown: 90 for all (the user, 29 Dec 2026; before that 60, Ramadan 90). */
export const JENDELA_TAHUNAN_MKT = 90
export const JENDELA_RAMADAN_MKT = 90
/** Still shown this many days after the expected day, for the client who simply has not called yet. */
export const LEWAT_TAHUNAN_MKT = 7
/** Another event of the client this close to the expected day means this year is already handled. */
export const DEKAT_TAHUNAN_MKT = 45
/** Events older than this are no longer a pattern. */
const UMUR_SUMBER_MKT = 800
/** A repeating event is offered this many days ahead (3 and 6 months), or a week ahead when monthly. */
export const JENDELA_BERULANG_MKT = { 6: 21, 3: 21, 1: 7 } as const
/** Another event this close to a repeating one covers that turn; wider would hide the next turn too. */
const DEKAT_BERULANG_MKT = { 6: 30, 3: 30, 1: 10 } as const
/** One-off by nature: nobody holds their wedding every year. */
const JENIS_SEKALI_MKT = ['Wedding']

export interface SaranTahunanMkt {
  kunci: string
  clientId: string
  klien?: ClientMkt
  /** The latest past event the suggestion comes from; absent when it comes from the client's profile only. */
  sumber?: EventMkt
  /** The recurring event from the profile ("Bukber", "HUT perusahaan") when no past event backs it. */
  acara?: string
  /** How many past events (years) point at this day; 0 for a profile-only suggestion. */
  kali: number
  /** Expected day this time; the 1st when only the month is known (see `akhir`). */
  perkiraan: string
  /** Only the month is known: its last day. The row stays until a week after it. */
  akhir?: string
  /** Days from today to `perkiraan`. */
  selisih: number
  /** Follows the Islamic calendar (moves about 11 days earlier each year). */
  ramadan: boolean
  /** First day of that Ramadan, when the expected day falls in Ramadan. */
  awalRamadan?: string
  /** The company anniversary (profile "HUT perusahaan") falls on this day. */
  hut: boolean
  pic?: string
  /** Every this many months, for a row that comes only from a repeating event. */
  ulang?: 1 | 3 | 6
  /** Marketing's notes on the recurring events behind this row. */
  catatanAcara?: string
  /** The latest follow-up logged for the client since the suggestion appeared. */
  dihubungi?: FollowupMkt
}

/** The groups of the Acara tahunan list, as Jadwal follow up has them (owner, 23 Dec 2026). */
export type KelompokTahunanMkt = 'telat' | 'pekan' | 'bulan' | 'dua' | 'tiga'

/**
 * Where an annual event sits: past its day (a whole month only once the month is over: the same
 * "Lewat" as its label), from today to 7 days, up to 30, 60 or 90 days (where the list ends). A month that has
 * begun counts as this week: the event can be any day now.
 */
export function kelompokTahunanMkt(s: Pick<SaranTahunanMkt, 'selisih' | 'perkiraan' | 'akhir'>): KelompokTahunanMkt {
  const sisaAkhir = s.akhir ? s.selisih + hariAntaraMkt(s.perkiraan, s.akhir) : s.selisih
  if (sisaAkhir < 0) return 'telat'
  if (s.selisih <= 7) return 'pekan'
  return s.selisih <= 30 ? 'bulan' : s.selisih <= 60 ? 'dua' : 'tiga'
}

/** The coming Ramadan (first day) and Idul Fitri (1 Syawal), the current one while it lasts. */
function ramadanTerdekatMkt(hari: string): { awal: string, syawal: string } | null {
  // Far enough back to still find this Ramadan while its halal bihalal (about day 37, plus the grace days) is listed.
  for (let n = -50; n <= 400; n++) {
    const t = tambahHari(hari, n)
    const h = hijriahMkt(t)
    if (!h) return null
    if (h.bulan === 9 && h.hari === 1) {
      for (let k = 28; k <= 31; k++) {
        const s = tambahHari(t, k)
        if (hijriahMkt(s)?.bulan === 10) return { awal: t, syawal: s }
      }
      return { awal: t, syawal: tambahHari(t, 30) }
    }
  }
  return null
}

/** The first day on or after `dari` that is this month and day ("12-15"). */
const tanggalTahunanMkt = (bh: string, dari: string) => {
  const y = Number(dari.slice(0, 4))
  return `${y}-${bh}` >= dari ? `${y}-${bh}` : `${y + 1}-${bh}`
}

/** What a client's reminders are about: the anniversary (when it has a date or is ticked) first, then each recurring event. */
function acaraProfilMkt(c: ClientMkt): string[] {
  const acara = bacaAcaraRutinMkt(c.acaraRutin)
  const lain = acara.filter(a => a !== HUT_ACARA_MKT)
  return hutSahMkt(c.hut) || acara.includes(HUT_ACARA_MKT) ? [HUT_ACARA_MKT, ...lain] : lain
}

/** The month (1–12) on or after `dari`: its first and last day, in the year whose month has not ended before `dari`. */
function bulanBerikutMkt(bulan: number, dari: string) {
  const mm = String(bulan).padStart(2, '0')
  const akhirDi = (y: number) => `${y}-${mm}-${String(new Date(y, bulan, 0).getDate()).padStart(2, '0')}`
  const y = Number(dari.slice(0, 4))
  const tahun = akhirDi(y) >= dari ? y : y + 1
  return { perkiraan: `${tahun}-${mm}-01`, akhir: akhirDi(tahun) }
}

/**
 * The next day of one recurring event, from `dari`: the anniversary on its date; the birthday party on the
 * client's birth date (29 February on the 28th in an ordinary year); Bukber mid-Ramadan;
 * Halal bihalal a week after Idul Fitri; the year-end gathering on 15 December; Natal on 20 December;
 * any other event on the day marketing picked, or, with only its month, the whole month: counted from
 * the 1st so an early-month event is not reminded late (owner, Dec 2026). null while it has no month.
 */
function perkiraanAcaraMkt(acara: string, p: PengingatAcaraMkt, c: ClientMkt, dari: string, ramadanIni: ReturnType<typeof ramadanTerdekatMkt>): { perkiraan: string, ramadan: boolean, akhir?: string } | null {
  if (acara === HUT_ACARA_MKT) {
    const hut = hutBerikutMkt(c.hut, dari)
    return hut ? { perkiraan: hut, ramadan: false } : null
  }
  if (acara === ULTAH_ACARA_MKT) {
    const ultah = hutBerikutMkt(bulanHariLahirMkt(c.birthday), dari)
    return ultah ? { perkiraan: ultah, ramadan: false } : null
  }
  switch (acara.toLowerCase()) {
    case 'bukber':
    case 'halal bihalal': {
      if (!ramadanIni) return null
      const tanggal = (r: NonNullable<typeof ramadanIni>) => (acara.toLowerCase() === 'bukber' ? tambahHari(r.awal, 14) : tambahHari(r.syawal, 7))
      // This Ramadan's day is already past: the next one.
      const r = tanggal(ramadanIni) >= dari ? ramadanIni : ramadanTerdekatMkt(tambahHari(ramadanIni.awal, 100))
      return r ? { perkiraan: tanggal(r), ramadan: true } : null
    }
    case 'gathering akhir tahun': return { perkiraan: tanggalTahunanMkt('12-15', dari), ramadan: false }
    case 'natal': return { perkiraan: tanggalTahunanMkt('12-20', dari), ramadan: false }
    default: {
      if (!p.bulan) return null
      // A repeating event: the picked month is one of its turns, the others follow from it.
      const giliran = Array.from({ length: p.ulang ? 12 / p.ulang : 1 }, (_, i) => ((p.bulan! - 1 + i * (p.ulang ?? 0)) % 12) + 1)
      // Monthly with only the month known: the next one takes over a week before it starts.
      const sejak = p.ulang === 1 && !p.tanggal ? tambahHari(dari, LEWAT_TAHUNAN_MKT + JENDELA_BERULANG_MKT[1]) : dari
      const calon = giliran.map((bulan) => {
        const mm = String(bulan).padStart(2, '0')
        // A turn may land in a shorter month (the 31st in April): its last day then.
        const tanggal = p.tanggal && p.ulang ? Math.min(p.tanggal, bulan === 2 ? 28 : new Date(2001, bulan, 0).getDate()) : p.tanggal
        const hari = tanggal ? hutBerikutMkt(`${mm}-${String(tanggal).padStart(2, '0')}`, dari) : null
        return hari ? { perkiraan: hari, ramadan: false } : { ...bulanBerikutMkt(bulan, sejak), ramadan: false }
      })
      return calon.sort((a, b) => a.perkiraan.localeCompare(b.perkiraan))[0]!
    }
  }
}

/** How often it repeats, for an event marketing dates by month; the dated and seasonal ones are yearly. */
const ulangAcaraMkt = (acara: string, p: PengingatAcaraMkt) =>
  (acara === HUT_ACARA_MKT || acara === ULTAH_ACARA_MKT || punyaMusimMkt(acara) ? undefined : p.ulang)

/** Days before its day that a suggestion starts to show. */
const jendelaMkt = (x: { ramadan: boolean, ulang?: 1 | 3 | 6 }) =>
  (x.ulang ? JENDELA_BERULANG_MKT[x.ulang] : x.ramadan ? JENDELA_RAMADAN_MKT : JENDELA_TAHUNAN_MKT)

/** Suggestions from the client's profile: every recurring event whose reminder is on and has a day. */
function calonProfilMkt(c: ClientMkt, hari: string, ramadanIni: ReturnType<typeof ramadanTerdekatMkt>) {
  const dari = tambahHari(hari, -LEWAT_TAHUNAN_MKT)
  const out: { acara: string, perkiraan: string, akhir?: string, ramadan: boolean, hut: boolean, ulang?: 1 | 3 | 6, catatan?: string }[] = []
  for (const acara of acaraProfilMkt(c)) {
    const p = pengingatAcaraMkt(c, acara)
    const t = p.ingat ? perkiraanAcaraMkt(acara, p, c, dari, ramadanIni) : null
    if (t) out.push({ acara, ...t, hut: acara === HUT_ACARA_MKT, ulang: ulangAcaraMkt(acara, p), catatan: p.catatan })
  }
  return out
}

/** One reminder of a client as the client form and card show it. */
export interface JadwalPengingatMkt {
  acara: string
  ingat: boolean
  /** An event without a season: marketing picks its month. */
  pakaiBulan: boolean
  /** The month marketing picked for it (1–12), and the day when known. */
  bulan?: number
  tanggal?: number
  /** When it falls, in words: "4 April", "Pertengahan Ramadan", "3 Juni", "Juni"; '' while unknown. */
  waktu: string
  /** What it still needs before it can be reminded: the HUT date or the birth date (`tanggal`), or a month. */
  kurang?: 'tanggal' | 'bulan'
  /** Every this many months; absent = yearly. */
  ulang?: 1 | 3 | 6
  catatan?: string
  /** On and known: its next day, and the first day it shows in Acara tahunan. */
  perkiraan?: string
  mulai?: string
}

/**
 * The client's reminders, one per recurring event (the anniversary first): on or off, when each falls
 * and from which day it shows in Acara tahunan. The client form and card show these, so marketing sees
 * what the team will be reminded of instead of guessing (owner, Dec 2026).
 */
export function jadwalPengingatMkt(c: ClientMkt, hari: string): JadwalPengingatMkt[] {
  const dari = tambahHari(hari, -LEWAT_TAHUNAN_MKT)
  const ramadanIni = ramadanTerdekatMkt(hari)
  return acaraProfilMkt(c).map((acara) => {
    const p = pengingatAcaraMkt(c, acara)
    // The anniversary and the birthday fall on a date of the client's own; the rest on a season or a picked month.
    const bertanggal = acara === HUT_ACARA_MKT || acara === ULTAH_ACARA_MKT
    const musim = punyaMusimMkt(acara)
    const waktu = acara === HUT_ACARA_MKT
      ? tulisHutMkt(c.hut)
      : acara === ULTAH_ACARA_MKT
        ? tulisHutMkt(bulanHariLahirMkt(c.birthday))
        : (WAKTU_ACARA_MKT[acara] ?? (p.bulan ? `${p.tanggal ? `${p.tanggal} ` : ''}${BULAN[p.bulan - 1]}` : ''))
    const kurang = bertanggal ? (waktu ? undefined : 'tanggal' as const) : (musim || p.bulan ? undefined : 'bulan' as const)
    const t = p.ingat ? perkiraanAcaraMkt(acara, p, c, dari, ramadanIni) : null
    return {
      acara,
      ingat: p.ingat,
      pakaiBulan: !bertanggal && !musim,
      ...(!bertanggal && !musim && p.bulan ? { bulan: p.bulan, ...(p.tanggal ? { tanggal: p.tanggal } : {}) } : {}),
      waktu,
      ...(ulangAcaraMkt(acara, p) ? { ulang: p.ulang } : {}),
      ...(p.catatan ? { catatan: p.catatan } : {}),
      ...(kurang ? { kurang } : {}),
      ...(t ? { perkiraan: t.perkiraan, mulai: tambahHari(t.perkiraan, -jendelaMkt({ ramadan: t.ramadan, ulang: ulangAcaraMkt(acara, p) })) } : {}),
    }
  })
}

/**
 * Clients to offer an event again within the window. Three sources:
 *  - their past events (Confirmed, Deal, Event Done): the same date a year on, or the same Hijri day
 *    for Ramadan events;
 *  - the company anniversary in their profile (HUT perusahaan), unless its reminder is switched off;
 *  - the recurring events in their profile whose reminder is on (calonProfilMkt).
 * Hidden once the client has another event (any stage, Lost too: they already said no) within
 * DEKAT_TAHUNAN_MKT days of the expected day, or an open opportunity without a date entered in the last
 * four months. Suggestions for one client and season become one row: a past event leads (it says what
 * they held), `kali` = the number of years it was held.
 */
export function acaraTahunanMkt(events: EventMkt[], clients: ClientMkt[], followups: FollowupMkt[], hari: string): SaranTahunanMkt[] {
  const klien = new Map(clients.map(c => [c.id, c]))
  const perKlien = new Map<string, EventMkt[]>()
  for (const e of events) {
    if (!perKlien.has(e.clientId)) perKlien.set(e.clientId, [])
    perKlien.get(e.clientId)!.push(e)
  }
  // A whole month (`akhir`) stays until a week after its last day.
  const diJendela = (x: { perkiraan: string, akhir?: string, ramadan: boolean, ulang?: 1 | 3 | 6 }) =>
    hariAntaraMkt(hari, x.akhir ?? x.perkiraan) >= -LEWAT_TAHUNAN_MKT && hariAntaraMkt(hari, x.perkiraan) <= jendelaMkt(x)

  interface Calon { clientId: string, sumber?: EventMkt, acara?: string, perkiraan: string, akhir?: string, ramadan: boolean, hut: boolean, ulang?: 1 | 3 | 6, catatan?: string }
  const calon: Calon[] = []
  for (const e of events) {
    const tgl = tglSahMkt(e.tanggal)
    if (!tgl || !STATUS_OMSET_MKT.includes(e.status) || JENIS_SEKALI_MKT.includes(String(e.jenis ?? ''))) continue
    const umur = hariAntaraMkt(tgl, hari)
    if (umur <= 0 || umur > UMUR_SUMBER_MKT) continue
    const ramadan = ikutRamadanMkt(e)
    let perkiraan = tgl
    // Step a year at a time until the expected day is not yet past the grace days.
    for (let i = 0; i < 4 && hariAntaraMkt(hari, perkiraan) < -LEWAT_TAHUNAN_MKT; i++)
      perkiraan = ramadan ? hijriahBerikutMkt(perkiraan) : tahunBerikutMkt(perkiraan)
    if (diJendela({ perkiraan, ramadan })) calon.push({ clientId: e.clientId, sumber: e, perkiraan, ramadan, hut: false })
  }
  const ramadanIni = ramadanTerdekatMkt(hari)
  for (const c of clients) {
    for (const p of calonProfilMkt(c, hari, ramadanIni)) {
      if (diJendela(p)) calon.push({ clientId: c.id, ...p })
    }
  }

  // One row per client and season. A repeating event keeps its own row (merged, it would drag a yearly one
  // to its date, or hide it); only a past event of about the same day joins it.
  const urut = [...calon].sort((a, b) => a.clientId.localeCompare(b.clientId) || a.perkiraan.localeCompare(b.perkiraan))
  const grup: Calon[][] = urut.filter(c => c.ulang).map(c => [c])
  const musiman: Calon[][] = []
  for (const c of urut.filter(c => !c.ulang)) {
    const berulang = c.sumber && grup.find(g => g[0]!.clientId === c.clientId && Math.abs(hariAntaraMkt(g[0]!.perkiraan, c.perkiraan)) <= DEKAT_BERULANG_MKT[g[0]!.ulang!])
    if (berulang) {
      berulang.push(c)
      continue
    }
    const g = musiman.at(-1)
    if (g && g[0]!.clientId === c.clientId && Math.abs(hariAntaraMkt(g[0]!.perkiraan, c.perkiraan)) <= DEKAT_TAHUNAN_MKT) g.push(c)
    else musiman.push([c])
  }
  grup.push(...musiman)

  const out: SaranTahunanMkt[] = []
  for (const g of grup) {
    const dariEvent = g.filter(x => x.sumber).sort((a, b) => String(b.sumber!.tanggal).localeCompare(String(a.sumber!.tanggal)))
    const utama = dariEvent[0] ?? g.find(x => x.hut) ?? g[0]!
    const { clientId, sumber, perkiraan, akhir, ramadan } = utama
    const ulang = g.find(x => x.ulang)?.ulang
    const dekat = ulang ? DEKAT_BERULANG_MKT[ulang] : DEKAT_TAHUNAN_MKT
    const catatanAcara = [...new Set(g.map(x => x.catatan).filter(Boolean))].join(' · ')
    const sumberIds = new Set(dariEvent.map(x => x.sumber!.id))
    const lain = (perKlien.get(clientId) ?? []).filter(e => !sumberIds.has(e.id))
    const sudahAda = lain.some((e) => {
      const tgl = tglSahMkt(e.tanggal)
      if (tgl && ulang && akhir) {
        const luar = tgl < perkiraan ? hariAntaraMkt(tgl, perkiraan) : tgl > akhir ? hariAntaraMkt(akhir, tgl) : 0
        return luar <= (ulang === 1 ? 0 : dekat)
      }
      if (tgl) return Math.abs(hariAntaraMkt(tgl, perkiraan)) <= dekat
      const dibuat = tglSahMkt(e.createdAt)
      // An undated opportunity answers one turn, not every turn of the next four months.
      return terbukaMkt(e) && !!dibuat && hariAntaraMkt(dibuat, perkiraan) <= (ulang ? Math.min(120, ulang * 30) : 120)
    })
    if (sudahAda) continue
    // The row shows since the first of its suggestions came into its window: a follow-up since then answers it.
    const buka = g.map(x => tambahHari(x.perkiraan, -jendelaMkt(x))).sort()[0]!
    const dihubungi = followups
      .filter(f => f.clientId === clientId && String(f.at ?? '').slice(0, 10) >= buka)
      .sort((a, b) => String(b.at).localeCompare(String(a.at)))[0]
    const c = klien.get(clientId)
    out.push({
      kunci: `${clientId}:${perkiraan}${ulang ? `:${g.find(x => x.ulang)!.acara}` : ''}`,
      clientId,
      klien: c,
      sumber,
      // From the profile only: every event of the season, the anniversary first ("HUT perusahaan, Natal").
      acara: sumber ? undefined : [...new Set(g.map(x => x.acara!))].sort((a, b) => Number(b === 'HUT perusahaan') - Number(a === 'HUT perusahaan')).join(', '),
      kali: new Set(dariEvent.map(x => String(x.sumber!.tanggal).slice(0, 4))).size,
      perkiraan,
      ...(akhir ? { akhir } : {}),
      ...(ulang ? { ulang } : {}),
      ...(catatanAcara ? { catatanAcara } : {}),
      selisih: hariAntaraMkt(hari, perkiraan),
      ramadan,
      // Only a row that follows Ramadan: a meeting (or last year's seminar) that now falls in Ramadan is no bukber.
      awalRamadan: (ramadan && awalRamadanMkt(perkiraan)) || undefined,
      hut: g.some(x => x.hut),
      pic: c?.mktPIC || sumber?.mktPIC,
      dihubungi,
    })
  }
  return out.sort((a, b) => a.perkiraan.localeCompare(b.perkiraan) || String(a.klien?.nama ?? '').localeCompare(String(b.klien?.nama ?? '')))
}

export const tulisUlangMkt = (ulang: 1 | 3 | 6) => (ulang === 1 ? 'Tiap bulan' : `Tiap ${ulang} bulan`)

/** One reminder in words, the same in the form and on the card: "4 April · muncul di Acara tahunan mulai Rab, 3 Feb 2027". */
export function ketPengingatMkt(r: JadwalPengingatMkt, hari: string): string {
  if (r.kurang === 'tanggal') return r.acara === ULTAH_ACARA_MKT ? 'Tanggal lahir belum diisi, jadi belum bisa diingatkan' : 'Tanggal HUT belum diisi, jadi belum bisa diingatkan'
  if (!r.ingat) return 'Tidak diingatkan'
  if (r.kurang === 'bulan') return 'Bulannya belum dipilih, jadi belum bisa diingatkan'
  if (!r.mulai) return `${r.waktu} · tanggalnya belum bisa dihitung`
  // The day never breaks over two lines ("Jum, 16 / Apr 2027").
  const tgl = tglMkt(r.mulai).replaceAll(' ', '\u00A0')
  const waktu = r.ulang ? `${tulisUlangMkt(r.ulang)}, berikutnya ${r.tanggal ? tglMkt(r.perkiraan!) : `${BULAN[+r.perkiraan!.slice(5, 7) - 1]} ${r.perkiraan!.slice(0, 4)}`}` : r.waktu
  return `${waktu} · ${r.mulai > hari ? `muncul di Acara tahunan mulai ${tgl}` : `masuk Acara tahunan sejak ${tgl}`}`
}

// ---------------------------------------------------------------- WhatsApp text

/** A company name typed where the person's name belongs (most clients came in as company + number). */
const NAMA_LEMBAGA = /^(pt|cv|ud|pd|yayasan|koperasi|kop|bank|universitas|univ|institut|politeknik|sekolah|sma|smk|smp|sd|tk|dinas|kantor|komunitas|gereja|masjid|rs|rsud|klinik|hotel|kementerian|badan|bpjs|perum|persero|asosiasi|ikatan|himpunan|paguyuban)\b/i
const BERSAPAAN = /^(bu|ibu|pak|bapak|bpk|kak|kakak|bang|mas|mbak|mba|ko|koh|ci|cici|dr|h|hj)\b/i

export function namaLembagaMkt(nama?: string): boolean {
  const n = String(nama ?? '').trim()
  return NAMA_LEMBAGA.test(n) || /\btbk\b/i.test(n)
}

/** "Halo Kak Rina", "Halo Bu Rina"; just "Halo" when the name on file is a company. */
export function sapaanMkt(c?: Pick<ClientMkt, 'nama'>): string {
  if (!c || namaLembagaMkt(c.nama)) return 'Halo'
  const p = panggilanKlien(c.nama)
  if (!p) return 'Halo'
  return BERSAPAAN.test(p) ? `Halo ${p}` : `Halo Kak ${p}`
}

/** Who held the event, as the message says it: the company, else "Kakak". Also {perusahaan} of a broadcast. */
export const siapaKlienMkt = (c?: Pick<ClientMkt, 'nama' | 'perusahaan'>) =>
  perusahaanMkt(c) || (c && namaLembagaMkt(c.nama) ? c.nama.trim() : 'Kakak')
const siapaMkt = siapaKlienMkt
const tglPanjangMkt = (tgl: string) => `${+tgl.slice(8, 10)} ${BULAN[+tgl.slice(5, 7) - 1]} ${tgl.slice(0, 4)}`
const bulanTahunMkt = (tgl: string) => `${BULAN[+tgl.slice(5, 7) - 1]} ${tgl.slice(0, 4)}`
const pembuka = (c: ClientMkt | undefined, pengirim: string) =>
  `${sapaanMkt(c)}, saya ${pengirim.trim() || 'tim marketing'} dari Laksamana Muda.`

/** The opening of a follow-up chat. Plain words: it is edited in WhatsApp before it goes. */
export function teksWaFuMkt(b: Pick<BarisFuMkt, 'klien' | 'event'>, pengirim: string): string {
  const e = b.event
  if (e) {
    const tgl = tglSahMkt(e.tanggal)
    return `${pembuka(b.klien, pengirim)} Menindaklanjuti rencana ${e.nama}${tgl ? ` tanggal ${tglPanjangMkt(tgl)}` : ''}, `
      + 'apakah ada kabar terbaru? Kami siap bantu menyiapkan tempat dan paketnya.'
  }
  return `${pembuka(b.klien, pengirim)} Semoga kabarnya baik. Apakah ada acara yang sedang direncanakan? `
    + 'Kami siap bantu menyiapkan tempat dan paketnya.'
}

/** How a sentence says a recurring event of the profile; the rest in lower case ("halal bihalal"). */
const KATA_ACARA_MKT: Record<string, string> = {
  'Natal': 'acara Natal',
  'Rapat / meeting rutin': 'rapat rutin',
  'Seminar / pelatihan': 'seminar atau pelatihan',
  'Arisan / komunitas': 'arisan atau acara komunitas',
  'Ulang tahun': 'acara ulang tahun',
}

/** The offer for an annual event: what they held and when (or what their profile says), then the question for this year. */
export function teksWaTahunanMkt(s: SaranTahunanMkt, pengirim: string): string {
  const siapa = siapaMkt(s.klien)
  const awal = pembuka(s.klien, pengirim)
  const tutup = 'Kami siap bantu menyiapkan tempat dan paketnya.'
  const lalu = tglSahMkt(s.sumber?.tanggal)
  if (s.hut) {
    // The day from the profile: last year's party may have been held on another day.
    const tgl = tulisHutMkt(s.klien?.hut) || `${+s.perkiraan.slice(8, 10)} ${BULAN[+s.perkiraan.slice(5, 7) - 1]}`
    const riwayat = s.sumber && lalu ? `Pada ${bulanTahunMkt(lalu)}, ${siapa} mengadakan ${s.sumber.nama} bersama kami. ` : ''
    return `${awal} Sebentar lagi HUT ${siapa}, ${tgl}. ${riwayat}`
      + `Apakah ada rencana merayakannya bersama tim${riwayat ? ' lagi' : ''}? ${tutup}`
  }
  if (s.awalRamadan) {
    const riwayat = s.sumber && lalu ? `Pada Ramadan ${lalu.slice(0, 4)}, ${siapa} mengadakan ${s.sumber.nama} bersama kami. ` : ''
    return `${awal} Ramadan sebentar lagi, sekitar ${tglPanjangMkt(s.awalRamadan)}. ${riwayat}`
      + `Apakah tahun ini ${riwayat ? 'ada rencana buka bersama lagi' : `${siapa} ada rencana buka bersama`}? `
      + 'Kami siap bantu menyiapkan tempat dan menunya.'
  }
  if (s.sumber && lalu) {
    return `${awal} Pada ${bulanTahunMkt(lalu)}, ${siapa} mengadakan ${s.sumber.nama} bersama kami. `
      + `Apakah tahun ini ada rencana mengadakannya lagi? ${tutup}`
  }
  // Only the birthday from the profile: its day is known, so say it ("Sebentar lagi ulang tahun Kakak, 31 Desember").
  if (s.acara === ULTAH_ACARA_MKT) {
    const tgl = tulisHutMkt(bulanHariLahirMkt(s.klien?.birthday)) || `${+s.perkiraan.slice(8, 10)} ${BULAN[+s.perkiraan.slice(5, 7) - 1]}`
    return `${awal} Sebentar lagi ulang tahun ${siapa}, ${tgl}. Apakah ada rencana merayakannya? ${tutup}`
  }
  // "bukber dan halal bihalal", "acara Natal": the profile's names as a sentence says them.
  const acara = String(s.acara || 'Acara').split(', ').map(a => KATA_ACARA_MKT[a] ?? a.toLowerCase()).join(' dan ')
  if (s.ulang) {
    return `${awal} Biasanya ${siapa} mengadakan ${acara} ${tulisUlangMkt(s.ulang).toLowerCase()}. `
      + `Apakah untuk ${BULAN[+s.perkiraan.slice(5, 7) - 1]} ini sudah ada rencananya? ${tutup}`
  }
  return `${awal} Biasanya ${siapa} mengadakan ${acara} sekitar ${BULAN[+s.perkiraan.slice(5, 7) - 1]}. `
    + `Apakah tahun ini sudah ada rencananya? ${tutup}`
}

/** Name of the new opportunity the follow-up sheet suggests: last year's name with this year's number, or "<acara> <company> <year>". */
export function namaPeluangTahunanMkt(s: SaranTahunanMkt): string {
  const tahunBaru = s.perkiraan.slice(0, 4)
  if (s.sumber) {
    const lama = String(s.sumber.nama ?? '').trim()
    const tahunLama = String(s.sumber.tanggal ?? '').slice(0, 4)
    if (tahunLama && lama.includes(tahunLama)) return lama.replaceAll(tahunLama, tahunBaru)
    return `${lama} ${tahunBaru}`.trim()
  }
  // "Rapat / meeting rutin" → "Rapat": the first word of a two-word choice reads as a name.
  const acara = s.hut ? 'HUT' : String(s.acara || 'Acara').split(', ')[0]!.split(' / ')[0]!
  const siapa = perusahaanMkt(s.klien) || s.klien?.nama?.trim() || ''
  // A repeating event needs its month, or every turn would get the same name.
  const bulan = s.ulang ? BULAN[+s.perkiraan.slice(5, 7) - 1] : ''
  return [acara, siapa, bulan, tahunBaru].filter(Boolean).join(' ')
}

/** The date the new opportunity starts with: the expected day; mid-month when only the month is known (marketing corrects it). */
export const tanggalPeluangTahunanMkt = (s: Pick<SaranTahunanMkt, 'perkiraan' | 'akhir'>) => (s.akhir ? `${s.perkiraan.slice(0, 8)}15` : s.perkiraan)

/** Event type for that new opportunity: last year's, else what the leading event of the profile usually is. */
export function jenisPeluangTahunanMkt(s: SaranTahunanMkt): string {
  if (s.sumber?.jenis) return s.sumber.jenis
  const acara = String(s.acara ?? '').split(', ')[0]!
  if (/seminar|pelatihan/i.test(acara)) return 'Seminar'
  if (acara === ULTAH_ACARA_MKT) return 'Birthday'
  return /gathering|bukber|halal|natal|arisan|komunitas/i.test(acara) ? 'Gathering' : 'Corporate Event'
}

// ---------------------------------------------------------------- row labels

/** A coloured word with its icon on a queue row (AppStatus): the colour is never the only sign. */
export interface TandaAntrianMkt {
  label: string
  color: 'success' | 'warning' | 'error' | 'info' | 'vip' | 'neutral' | 'gold'
  icon: string
  title?: string
}

/** When a follow-up is due: overdue in red with its days, today, tomorrow, else the day. */
export function waktuFuMkt(b: Pick<BarisFuMkt, 'selisih' | 'tgl'>): TandaAntrianMkt {
  const title = `Jadwal follow up ${tglMkt(b.tgl)}`
  if (b.selisih < 0) return { label: `Terlambat ${-b.selisih} hari`, color: 'error', icon: 'i-lucide-alarm-clock', title }
  if (b.selisih === 0) return { label: 'Hari ini', color: 'warning', icon: 'i-lucide-clock', title }
  if (b.selisih === 1) return { label: 'Besok', color: 'info', icon: 'i-lucide-calendar', title }
  return { label: tglMkt(b.tgl), color: 'neutral', icon: 'i-lucide-calendar', title }
}

/** How close a lead's event is: the nearer, the warmer the colour. */
export function waktuLeadMkt(r: Pick<LeadTanpaJadwalMkt, 'hMin' | 'event'>): TandaAntrianMkt {
  if (r.hMin === null) return { label: 'Tanggal acara belum ada', color: 'neutral', icon: 'i-lucide-calendar' }
  const title = `Tanggal acara ${tglMkt(r.event.tanggal)}`
  if (r.hMin < 0) return { label: 'Tanggal acara lewat', color: 'error', icon: 'i-lucide-alarm-clock', title }
  if (r.hMin === 0) return { label: 'Acara hari ini', color: 'error', icon: 'i-lucide-alarm-clock', title }
  return { label: `Acara H-${r.hMin}`, color: r.hMin <= 14 ? 'warning' : 'info', icon: 'i-lucide-calendar', title }
}

/** The expected day of an annual event, "sekitar" because it is a guess from last year. */
export function waktuTahunanMkt(s: Pick<SaranTahunanMkt, 'selisih' | 'perkiraan' | 'akhir'>): TandaAntrianMkt {
  if (s.akhir) {
    // Only the month is known: name the month, never a made-up day; late only once the month is over.
    const bulan = `${BULAN[+s.perkiraan.slice(5, 7) - 1]} ${s.perkiraan.slice(0, 4)}`
    const lewat = -(s.selisih + hariAntaraMkt(s.perkiraan, s.akhir))
    const title = `Perkiraan sepanjang ${bulan}`
    if (lewat > 0) return { label: `Lewat ${lewat} hari`, color: 'error', icon: 'i-lucide-alarm-clock', title }
    return { label: s.selisih <= 0 ? `Bulan ini (${bulan})` : bulan, color: s.selisih <= 21 ? 'warning' : 'info', icon: 'i-lucide-calendar-sync', title }
  }
  const title = `Perkiraan ${tglMkt(s.perkiraan)}`
  if (s.selisih < 0) return { label: `Lewat ${-s.selisih} hari`, color: 'error', icon: 'i-lucide-alarm-clock', title }
  return { label: `Sekitar ${tglMkt(s.perkiraan)}`, color: s.selisih <= 21 ? 'warning' : 'info', icon: 'i-lucide-calendar-sync', title }
}

/** "x hari lalu" for a follow-up time, by calendar day. */
export function laluHariMkt(at: string | undefined, hari: string): string {
  const tgl = tglSahMkt(at)
  if (!tgl) return ''
  const n = hariAntaraMkt(tgl, hari)
  return n <= 0 ? 'hari ini' : n === 1 ? 'kemarin' : `${n} hari lalu`
}

/** "Terakhir: WA · Belum jawab / masih pikir · kemarin", or that nobody has followed up yet. */
export function ringkasFuMkt(f: FollowupMkt | undefined, hari: string, kosong = 'Belum pernah di-follow up'): string {
  if (!f) return kosong
  return `Terakhir: ${[f.action, f.hasil, laluHariMkt(f.at, hari)].filter(Boolean).join(' · ')}`
}
