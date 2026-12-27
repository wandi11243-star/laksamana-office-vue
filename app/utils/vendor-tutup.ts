// A vendor's weekly closed days (Database & Vendor › Hari tutup) against an
// arrival date. One rule for Monitor Order, its Order pop-up and Form Order
// Belanja. It only ever informs: a closed vendor stays selectable (owner, Dec
// 2026). Pure, so tools/uji-stock-catat.mjs runs it.
import type { VendorStock } from '~/composables/useStock'

type Tutup = Pick<VendorStock, 'nama' | 'tutupHari'>

/** Shares `Date.getDay()` numbering (0 Sunday), like the stored closed days. */
export const NAMA_HARI_TUTUP = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

/** Closed days normalised to 0–6; old rows hold them as "0,6" (old `tutupHariOf`). */
export function hariTutupVendor(v?: Tutup): number[] {
  const raw = v?.tutupHari as unknown
  const l = Array.isArray(raw) ? raw : (typeof raw === 'string' ? raw.split(',') : [])
  return [...new Set(l.map(x => parseInt(String(x), 10)).filter(n => n >= 0 && n <= 6))].sort()
}

/** Weekday of a YYYY-MM-DD date, null when unreadable — never guessed as open (old `hariDari`). */
export function hariDariTgl(tgl?: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl ?? '')) return null
  const d = new Date(`${tgl}T00:00:00`)
  return Number.isNaN(d.getTime()) ? null : d.getDay()
}

export const namaHariTgl = (tgl?: string) => NAMA_HARI_TUTUP[hariDariTgl(tgl) ?? -1] ?? 'hari itu'

export function vendorTutupTgl(v: Tutup | undefined, tgl?: string): boolean {
  const h = hariDariTgl(tgl)
  return h !== null && hariTutupVendor(v).includes(h)
}

/** Known vendors of an item that are open that day: the main one first, then the backups in Purchasing's order. */
export function vendorBuka(vendors: Record<string, Tutup>, utama: string, cadangan: string[] | undefined, tgl?: string): string[] {
  return [...new Set([utama, ...(cadangan ?? [])])].filter(n => n && vendors[n] && !vendorTutupTgl(vendors[n], tgl))
}
