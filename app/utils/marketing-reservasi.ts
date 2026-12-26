// Database Klien › client card › Riwayat reservasi (owner, 25 Dec 2026): the Reservasi bookings made with the
// client's phone number, read from Reservasi as it is (nothing is copied onto the client, no backend change).
// It answers "how often did they come": the level and activity (marketing-tingkat.ts) count events only, on
// purpose, so that they read the same on an account without Reservasi access.
// Pure: no Vue, no API. Guard: tools/uji-marketing-reservasi.mjs.
import type { Reservasi } from '~/composables/useReservasi'
import { hpKunci } from '~/utils/marketing'
import { normPhone } from '~/utils/dp-reservasi'
import { normStatus } from '~/utils/riwayat'

/**
 * What to search Reservasi for. Its `q` is a plain substring of the number as stored ("62812…", "0812-3456-7801"),
 * so the last 4 digits survive most ways of writing it; the exact number is matched here afterwards. A number
 * split inside those 4 digits is caught by kurangReservasiMkt. '' = no usable number, nothing can be matched.
 */
export const cariReservasiMkt = (hp: unknown) => hpKunci(hp).slice(-4)

/**
 * Did the search miss bookings? Reservasi's guest summary strips every number to its digits before grouping, so
 * it counts rows a substring search cannot find. It counts dated rows only. True = read the whole list instead.
 */
export function kurangReservasiMkt(tamu: Record<string, readonly unknown[]> | undefined, hp: unknown, rows: Reservasi[]): boolean {
  const kunci = hpKunci(hp)
  if (!kunci) return false
  const diServer = Number(tamu?.[`k${normPhone(kunci)}`]?.[0] ?? 0)
  return diServer > rows.filter(r => r.date && hpKunci(r.phone) === kunci).length
}

export interface RiwayatReservasiMkt {
  /** Every booking with this number, newest first. */
  baris: Reservasi[]
  /** Days they came: two tables on one night are one visit. Only rows Reservasi marked "Datang". */
  datang: number
  /** Days they booked, did not show, and did not come on another row either. */
  noshow: number
  /** Days from today on with a booking still to come. */
  akan: number
  /** Past days still "Confirmed": the crew never marked them, so "datang" may be short by these. */
  belum: number
  /** Day of the last visit, '' when none is marked. */
  terakhir: string
  /** The largest number of people on one booking they came to, 0 when none is marked. */
  rombongan: number
}

/** What the card's summary box takes from the history below it. `tahu` false = no number, or loading failed. */
export interface AngkaReservasiKartu {
  id: string
  memuat: boolean
  tahu: boolean
  datang: number
  rombongan: number
}

export function riwayatReservasiMkt(rows: Reservasi[], hp: unknown, hari: string): RiwayatReservasiMkt {
  // hpKunci, as everywhere in Marketing: "0812…", "62812…", "812…" and "+62 0812…" are one number.
  const kunci = hpKunci(hp)
  const baris = kunci
    ? rows.filter(r => hpKunci(r.phone) === kunci).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))
    : []
  /** The days with such a row. A booking without a date cannot be counted as a day. */
  const hariDengan = (cocok: (status: string, tgl: string) => boolean) =>
    new Set(baris.filter(r => r.date && cocok(normStatus(r.status), r.date)).map(r => r.date))
  const datang = hariDengan(s => s === 'Datang')
  const tanpaDatang = (d: Set<string>) => [...d].filter(x => !datang.has(x)).length
  return {
    baris,
    datang: datang.size,
    noshow: tanpaDatang(hariDengan(s => s === 'No-show')),
    akan: tanpaDatang(hariDengan((s, d) => d >= hari && s !== 'Cancelled' && s !== 'No-show' && s !== 'Datang')),
    belum: tanpaDatang(hariDengan((s, d) => d < hari && s === 'Confirmed')),
    terakhir: [...datang].sort().at(-1) ?? '',
    rombongan: Math.max(0, ...baris.filter(r => normStatus(r.status) === 'Datang').map(r => Number(r.pax) || 0)),
  }
}
