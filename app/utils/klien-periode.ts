// Database Klien › the period choice shared by Analitik and Analisa klien (28 Dec 2026, the user: "apa bedanya 12
// bulan sama satu tahun?"). "Tahun ini" read almost the same as "12 bulan" in December and as a few days in
// January, so it became a chosen calendar year: "12 bulan terakhir", "Tahun 2025", or "Semua waktu"; then (same
// day) the last 1 to 12 months, not only 12. A period is one string: a month count '1'…'12', 'semua', or a year
// 'YYYY'. Analitik compares the numbers with the span before (the same number of months before, or the year before
// up to the same day, so a year still running is weighed fairly).
// Pure: no Vue, no API. Guard: tools/uji-klien-analisa.mjs.
import type { ClientMkt, EventMkt } from '~/utils/marketing'
import { BLN, tambahHari } from '~/utils/format'

const TAHUN = /^\d{4}$/
export const tahunPeriodeMkt = (p: string) => TAHUN.test(p)
/** The month count of a "last N months" period (1–12), or 0. */
export const bulanPeriodeMkt = (p: string): number => (/^\d{1,2}$/.test(p) && +p >= 1 && +p <= 12 ? +p : 0)
/** A period from outside (an address): '1'…'12', 'semua' or a year. */
export const periodeSahMkt = (p: unknown): p is string => typeof p === 'string' && (p === 'semua' || TAHUN.test(p) || bulanPeriodeMkt(p) > 0)
/** The month counts to choose from, longest first. */
export const PILIHAN_BULAN_MKT: readonly string[] = Array.from({ length: 12 }, (_, i) => String(12 - i))

/** The same day `n` months earlier, held to the month's last day (31 Mar − 1 month = 28/29 Feb). */
export function mundurBulanMkt(hari: string, n: number): string {
  const [y, m, d] = hari.split('-').map(Number) as [number, number, number]
  const t = new Date(Date.UTC(y, m - 1 - n, 1))
  const akhir = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate()
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(Math.min(d, akhir)).padStart(2, '0')}`
}

export interface RentangKlienMkt { dari: string, sampai: string, label: string }

/** First and last day ('' dari = no start) and the words for it. A year still running ends today. */
export function rentangKlienMkt(p: string, hari: string): RentangKlienMkt {
  if (TAHUN.test(p)) {
    const akhir = `${p}-12-31`
    return { dari: `${p}-01-01`, sampai: akhir < hari ? akhir : hari, label: `tahun ${p}` }
  }
  const n = bulanPeriodeMkt(p)
  if (n) return { dari: mundurBulanMkt(hari, n), sampai: hari, label: `${n} bulan terakhir` }
  return { dari: '', sampai: hari, label: 'semua waktu' }
}

/** The span the period is compared with; null for all time. */
export function pembandingKlienMkt(p: string, hari: string): RentangKlienMkt | null {
  const n = bulanPeriodeMkt(p)
  if (n) {
    const dari = mundurBulanMkt(hari, n)
    return { dari: mundurBulanMkt(hari, 2 * n), sampai: tambahHari(dari, -1), label: `${n} bulan sebelumnya` }
  }
  if (!TAHUN.test(p)) return null
  const r = rentangKlienMkt(p, hari)
  const lalu = String(Number(p) - 1)
  // The same day a year earlier; 29 Feb becomes 28 Feb.
  const md = r.sampai.slice(5) === '02-29' ? '02-28' : r.sampai.slice(5)
  const penuh = md === '12-31'
  return {
    dari: `${lalu}-01-01`,
    sampai: `${lalu}-${md}`,
    label: penuh ? `tahun ${lalu}` : `1 Jan–${Number(md.slice(3))} ${BLN[Number(md.slice(0, 2)) - 1]} ${lalu}`,
  }
}

/** The years with any held event or added client, newest first, always with this year. */
export function tahunAdaMkt(clients: readonly ClientMkt[], events: readonly EventMkt[], hari: string): string[] {
  const kini = hari.slice(0, 4)
  const ada = new Set<string>([kini])
  const ambil = (t: unknown) => {
    const y = String(t ?? '').slice(0, 4)
    if (TAHUN.test(y) && y <= kini && y >= '2000') ada.add(y)
  }
  for (const e of events) if (e.status === 'Event Done') ambil(e.tanggal)
  for (const c of clients) if (typeof c.createdAt === 'string') ambil(c.createdAt)
  return [...ada].sort().reverse()
}

/** Change in whole percent against the span before; null when there is nothing to compare with. */
export const perubahanMkt = (kini: number, lalu: number): number | null => (lalu > 0 ? Math.round(((kini - lalu) / lalu) * 100) : null)
