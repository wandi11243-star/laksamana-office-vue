// Database Klien › the client's level and activity (owner, 25 Dec 2026, from the owner's CRM file): how often and
// how much a client came in the last 12 months (VIP / Loyal / Regular / Baru), and how long since they last came
// (Aktif / Mulai jarang / Klien tidur). Both are read from the client's events, so nothing is stored on the client.
// The limits are `tingkatKlien` in Marketing's `settings` document, edited on Database Klien ("Aturan tingkat").
// This is the one rule for "VIP": the client table, the client card and the birthday gift all read it.
// Not the same thing as Reservasi VIP (utils/marketing-vip.ts).
// Pure: no Vue, no API. Guard: tools/uji-marketing-tingkat.mjs.
import type { EventMkt, SettingsMkt } from '~/utils/marketing'
import { STATUS_OMSET_MKT, hariAntaraMkt, tglSelesaiEvent } from '~/utils/marketing'
import { eventFinance } from '~/utils/marketing-uang'
import { rupiah } from '~/utils/format'

// ---------------------------------------------------------------- the limits

export interface AturanTingkatMkt {
  /** Reached by either one: finished events, or their total in rupiah. 0 = that measure is not used. */
  vip: { n: number, nilai: number }
  loyal: { n: number, nilai: number }
  regular: { n: number }
  /** Days since the last visit: up to `aktif` = Aktif, up to `tidur` = Mulai jarang, beyond it = Klien tidur. */
  aktif: number
  tidur: number
}

/**
 * Used until someone saves their own. The owner's file had Rp10 juta for VIP and 60 / 120 days, numbers for
 * café visits; raised on 25 Dec 2026 (owner) because one event here costs tens of millions and many clients
 * hold theirs once a year.
 */
export const ATURAN_TINGKAT_BAWAAN: AturanTingkatMkt = {
  vip: { n: 10, nilai: 50_000_000 },
  loyal: { n: 5, nilai: 3_000_000 },
  regular: { n: 2 },
  aktif: 180,
  tidur: 365,
}

/** The level looks at events of the last year. */
export const JENDELA_TINGKAT_HARI = 365

/**
 * The stored limits, whole and safe: a missing or unreadable number takes the default, a day limit is at least 1
 * and "tidur" is never shorter than "aktif". A stored 0 on a level stays 0 (that measure is off) — reading it as
 * "0 or more" would make every client a VIP.
 */
export function bacaAturanTingkatMkt(v: unknown): AturanTingkatMkt {
  const o = (x: unknown) => (x && typeof x === 'object' ? x : {}) as Record<string, unknown>
  const bulat = (x: unknown, bawaan: number, paling = 0) => {
    const n = x === null || x === '' || x === undefined ? Number.NaN : Number(x)
    return Number.isFinite(n) && Math.round(n) >= paling ? Math.round(n) : bawaan
  }
  const s = o(v)
  const B = ATURAN_TINGKAT_BAWAAN
  const aktif = bulat(s.aktif, B.aktif, 1)
  return {
    vip: { n: bulat(o(s.vip).n, B.vip.n), nilai: bulat(o(s.vip).nilai, B.vip.nilai) },
    loyal: { n: bulat(o(s.loyal).n, B.loyal.n), nilai: bulat(o(s.loyal).nilai, B.loyal.nilai) },
    regular: { n: bulat(o(s.regular).n, B.regular.n) },
    aktif,
    tidur: Math.max(aktif, bulat(s.tidur, B.tidur, 1)),
  }
}

/** What stops the form from saving, '' when the numbers make sense. `a` is what was typed (empty = 0). */
export function salahAturanTingkatMkt(a: AturanTingkatMkt): string {
  if (a.aktif < 1) return 'Batas Aktif minimal 1 hari.'
  if (a.tidur <= a.aktif) return 'Batas Klien tidur harus lebih lama daripada batas Aktif.'
  if (!a.vip.n && !a.vip.nilai) return 'VIP butuh minimal satu syarat: jumlah event atau total belanja.'
  if (!a.loyal.n && !a.loyal.nilai) return 'Loyal butuh minimal satu syarat: jumlah event atau total belanja.'
  // Loyal above VIP would never be reached: the higher level is checked first.
  if (a.vip.n && a.loyal.n > a.vip.n) return 'Jumlah event Loyal tidak boleh lebih besar daripada VIP.'
  if (a.vip.nilai && a.loyal.nilai > a.vip.nilai) return 'Total belanja Loyal tidak boleh lebih besar daripada VIP.'
  if (a.loyal.n && a.regular.n > a.loyal.n) return 'Jumlah event Regular tidak boleh lebih besar daripada Loyal.'
  return ''
}

// ---------------------------------------------------------------- level and activity

export type TingkatMkt = 'vip' | 'loyal' | 'regular' | 'baru'
export type KeaktifanMkt = 'aktif' | 'jarang' | 'tidur' | 'belum'
type Warna = 'vip' | 'gold' | 'success' | 'warning' | 'error' | 'neutral' | 'info'

export const TINGKAT_MKT: Record<TingkatMkt, { label: string, icon: string, warna: Warna }> = {
  vip: { label: 'VIP', icon: 'i-lucide-star', warna: 'vip' },
  loyal: { label: 'Loyal', icon: 'i-lucide-heart', warna: 'gold' },
  regular: { label: 'Regular', icon: 'i-lucide-user-check', warna: 'neutral' },
  baru: { label: 'Baru', icon: 'i-lucide-sprout', warna: 'neutral' },
}

export const KEAKTIFAN_MKT: Record<KeaktifanMkt, { label: string, icon: string, warna: Warna }> = {
  aktif: { label: 'Aktif', icon: 'i-lucide-circle-check', warna: 'success' },
  jarang: { label: 'Mulai jarang', icon: 'i-lucide-clock', warna: 'warning' },
  tidur: { label: 'Klien tidur', icon: 'i-lucide-moon', warna: 'error' },
  belum: { label: 'Belum pernah event', icon: 'i-lucide-circle-dashed', warna: 'neutral' },
}

const capai = (punya: number, batas: number) => batas > 0 && punya >= batas

export function tingkatMkt(n: number, nilai: number, a: AturanTingkatMkt): TingkatMkt {
  if (capai(n, a.vip.n) || capai(nilai, a.vip.nilai)) return 'vip'
  if (capai(n, a.loyal.n) || capai(nilai, a.loyal.nilai)) return 'loyal'
  return capai(n, a.regular.n) ? 'regular' : 'baru'
}

export interface RingkasKlienMkt {
  /** Finished events (Event Done) of the last 365 days, and their total. */
  n12: number
  nilai12: number
  tingkat: TingkatMkt
  /** Day of the last visit, '' when they never came. */
  terakhir: string
  /** Day of the next booked event, '' when none. */
  berikut: string
  hariSejak: number | null
  keaktifan: KeaktifanMkt
}

/**
 * One client, from its events. The level counts finished events only, like Total Spending. The last visit also
 * counts a booked event whose day has passed and was not marked Event Done yet: they did come, and calling them
 * "tidur" for a stage nobody moved would be wrong. A booked event still to come keeps them Aktif.
 */
export function ringkasKlienMkt(events: EventMkt[], st: SettingsMkt, a: AturanTingkatMkt, hari: string): RingkasKlienMkt {
  let n12 = 0
  let nilai12 = 0
  let terakhir = ''
  let berikut = ''
  for (const e of events) {
    if (!STATUS_OMSET_MKT.includes(e.status) || !e.tanggal) continue
    const selesai = e.status === 'Event Done'
    if (selesai && hariAntaraMkt(e.tanggal, hari) <= JENDELA_TINGKAT_HARI) {
      n12++
      nilai12 += eventFinance(e, st).grand
    }
    if (selesai || e.tanggal <= hari) {
      // A two-day event still running, or one marked done ahead of its date, counts as today.
      const akhir = tglSelesaiEvent(e)
      const t = akhir > hari ? hari : akhir
      if (t > terakhir) terakhir = t
    }
    else if (!berikut || e.tanggal < berikut) {
      berikut = e.tanggal
    }
  }
  const hariSejak = terakhir ? hariAntaraMkt(terakhir, hari) : null
  const keaktifan: KeaktifanMkt = berikut
    ? 'aktif'
    : hariSejak === null ? 'belum' : hariSejak <= a.aktif ? 'aktif' : hariSejak <= a.tidur ? 'jarang' : 'tidur'
  return { n12, nilai12, tingkat: tingkatMkt(n12, nilai12, a), terakhir, berikut, hariSejak, keaktifan }
}

/** Every client at once (the table and its filters ask many times): events are walked one time. */
export function ringkasPerKlienMkt(events: EventMkt[], st: SettingsMkt, a: AturanTingkatMkt, hari: string) {
  const per = new Map<string, EventMkt[]>()
  for (const e of events) {
    const x = per.get(e.clientId)
    if (x) x.push(e)
    else per.set(e.clientId, [e])
  }
  const hasil = new Map([...per].map(([id, es]) => [id, ringkasKlienMkt(es, st, a, hari)]))
  const kosong = ringkasKlienMkt([], st, a, hari)
  return (id: string) => hasil.get(id) ?? kosong
}

// ---------------------------------------------------------------- words

/** "2 event selesai · Rp 12.000.000 dalam 12 bulan" — why the client has their level. */
export const alasanTingkatMkt = (r: RingkasKlienMkt) =>
  (r.n12 ? `${r.n12} event selesai · ${rupiah(r.nilai12)} dalam 12 bulan` : 'Belum ada event selesai dalam 12 bulan')

/** "Terakhir datang 3 Mar 2026 · 297 hari lalu" — why the client has their activity. `tgl` writes a date. */
export function ketKeaktifanMkt(r: RingkasKlienMkt, tgl: (d: string) => string): string {
  const lalu = r.terakhir ? `terakhir datang ${tgl(r.terakhir)} · ${r.hariSejak ? `${r.hariSejak} hari lalu` : 'hari ini'}` : ''
  const teks = r.berikut ? [`event berikutnya ${tgl(r.berikut)}`, lalu].filter(Boolean).join(' · ') : lalu || 'belum ada event yang jadi'
  return teks.charAt(0).toUpperCase() + teks.slice(1)
}

/** One tag under a client's name: the level or the activity, coloured, with the reason on hover. */
export interface TandaKlienMkt { label: string, icon: string, warna: Warna, kenapa: string }

/**
 * The tags under a client's name wherever a client is listed (Database Klien, Antrian Follow Up, Broadcast,
 * Ulang tahun…): the level (not "Baru", which most clients are) and the activity, "Aktif" included (owner,
 * 25 Dec 2026), but not "Belum pernah event": there is no activity to tell. `tgl` writes a date.
 */
export function tandaKlienMkt(r: RingkasKlienMkt, tgl: (d: string) => string): TandaKlienMkt[] {
  return [
    ...(r.tingkat === 'baru' ? [] : [{ ...TINGKAT_MKT[r.tingkat], kenapa: alasanTingkatMkt(r) }]),
    ...(r.keaktifan !== 'belum' ? [{ ...KEAKTIFAN_MKT[r.keaktifan], kenapa: ketKeaktifanMkt(r, tgl) }] : []),
  ]
}

/** The limits in words, for the note under the table and the form. A measure that is off is not named. */
export function syaratTingkatMkt(a: AturanTingkatMkt, t: 'vip' | 'loyal' | 'regular'): string {
  const n = a[t].n
  const nilai = t === 'regular' ? 0 : a[t].nilai
  return [n ? `${n} event` : '', nilai ? `belanja ${rupiah(nilai)}` : ''].filter(Boolean).join(' atau ')
}

/** The filters of the client table: every level and every activity, each with its number of clients. */
export function opsiSaringTingkatMkt(ids: string[], ringkas: (id: string) => RingkasKlienMkt) {
  return [
    { value: '', label: 'Semua tingkat' },
    ...(Object.keys(TINGKAT_MKT) as TingkatMkt[]).map(k => ({ value: k as string, label: `${TINGKAT_MKT[k].label} (${ids.filter(id => ringkas(id).tingkat === k).length})` })),
  ]
}
export function opsiSaringKeaktifanMkt(ids: string[], ringkas: (id: string) => RingkasKlienMkt) {
  return [
    { value: '', label: 'Semua keaktifan' },
    ...(Object.keys(KEAKTIFAN_MKT) as KeaktifanMkt[]).map(k => ({ value: k as string, label: `${KEAKTIFAN_MKT[k].label} (${ids.filter(id => ringkas(id).keaktifan === k).length})` })),
  ]
}
