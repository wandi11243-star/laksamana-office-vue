// Booking rules per day (owner, Dec 2026), master section `aturanReservasi`:
// no arrivals from a set hour, and days that need a DP. The API enforces them
// (ReservasiAturan.php); this twin only warns before saving. Pure, so
// tools/uji-aturan-reservasi.mjs runs it.

export interface AturanHari {
  aktif: boolean
  /** 0 Sunday … 6 Saturday. */
  hari: number[]
  /** Single dates, YYYY-MM-DD. */
  tanggal: string[]
}
export interface AturanReservasi { batasJam: AturanHari & { jam: string }, wajibDp: AturanHari }

export const HARI_ATURAN = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

export const aturanKosong = (): AturanReservasi => ({
  batasJam: { aktif: false, hari: [], tanggal: [], jam: '22:00' },
  wajibDp: { aktif: false, hari: [], tanggal: [] },
})

const hariDari = (tgl: string) => new Date(`${tgl}T00:00:00`).getDay()

/** A time before 05:00 belongs to the night before. */
export function malamReservasi(tgl: string, jam: string): { tgl: string, menit: number } | null {
  const t = /^(\d{1,2}):([0-5]\d)/.exec(jam ?? '')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl ?? '') || !t || Number(t[1]) > 23) return null
  const menit = Number(t[1]) * 60 + Number(t[2])
  if (menit >= 300) return { tgl, menit }
  const d = new Date(`${tgl}T12:00:00`)
  d.setDate(d.getDate() - 1)
  const p = (n: number) => String(n).padStart(2, '0')
  return { tgl: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, menit: menit + 1440 }
}

const kena = (a: AturanHari | undefined, tgl: string) =>
  !!a?.aktif && ((a.hari ?? []).includes(hariDari(tgl)) || (a.tanggal ?? []).includes(tgl))

export const namaMalam = (tgl: string, jam: string) => HARI_ATURAN[hariDari(malamReservasi(tgl, jam)?.tgl ?? tgl)] ?? ''

/** The hour ("22:00") this arrival is at or past, '' when it may be booked. */
export function lewatBatasJam(a: AturanReservasi | null | undefined, tgl: string, jam: string): string {
  const m = malamReservasi(tgl, jam)
  if (!m || !a || !kena(a.batasJam, m.tgl)) return ''
  const b = malamReservasi(m.tgl, a.batasJam.jam)
  return b && m.menit >= b.menit ? a.batasJam.jam : ''
}

export function hariWajibDp(a: AturanReservasi | null | undefined, tgl: string, jam: string): boolean {
  const m = malamReservasi(tgl, jam)
  return !!m && !!a && kena(a.wajibDp, m.tgl)
}

/** "Jumat, Sabtu dan 31 Des 2026" for the one-line recap ('' = no day chosen). */
export function ringkasHari(a: AturanHari, tulis: (tgl: string) => string): string {
  const l = [...[1, 2, 3, 4, 5, 6, 0].filter(h => a.hari.includes(h)).map(h => HARI_ATURAN[h]!), ...[...a.tanggal].sort().map(tulis)]
  return l.length > 1 ? `${l.slice(0, -1).join(', ')} dan ${l.at(-1)}` : l[0] ?? ''
}
