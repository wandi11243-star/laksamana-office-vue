// Database Klien › kerja sama (29 Dec 2026, BD sub-task "Buat kode unik client sponsor & branding event laksamana
// muda"): a mark on a client that sponsors our events or does branding at them. It sits beside Perorangan /
// Perusahaan, not instead of it (a sponsor is usually a company), and the client keeps its one LM-00001 code.
// Stored like Acara rutin: one comma-separated text field, `kemitraan`.
// Pure: no Vue, no API. Guard: tools/uji-klien-kemitraan.mjs.

export const KEMITRAAN_MKT = ['Sponsor', 'Branding'] as const
export type KemitraanMkt = (typeof KEMITRAAN_MKT)[number]

export const IKON_KEMITRAAN_MKT: Record<KemitraanMkt, string> = { Sponsor: 'i-lucide-handshake', Branding: 'i-lucide-stamp' }

/** The marks stored or typed in a file, in the list's order; anything else is dropped. */
export function bacaKemitraanMkt(v: unknown): KemitraanMkt[] {
  const ada = String(v ?? '').split(/[,;/&]/).map(x => x.trim().toLowerCase())
  return KEMITRAAN_MKT.filter(k => ada.includes(k.toLowerCase()))
}
export const tulisKemitraanMkt = (v: unknown) => bacaKemitraanMkt(Array.isArray(v) ? v.join(',') : v).join(', ')

/** The filter: '' any, else that mark. 'semua' (any mark at all) is no longer offered; a saved segment may hold it. */
export function cocokKemitraanMkt(c: { kemitraan?: unknown }, saring: string): boolean {
  if (!saring) return true
  const ada = bacaKemitraanMkt(c.kemitraan)
  return saring === 'semua' ? ada.length > 0 : ada.includes(saring as KemitraanMkt)
}
export const labelSaringKemitraanMkt = (v: string) => (v === 'semua' ? 'Sponsor atau branding' : v)

/** The choices of the filter, each with its number of clients. */
export function opsiSaringKemitraanMkt(clients: readonly { kemitraan?: unknown }[]): { value: string, label: string }[] {
  const n = (v: string) => clients.filter(c => cocokKemitraanMkt(c, v)).length
  return [
    { value: '', label: 'Semua klien' },
    ...KEMITRAAN_MKT.map(v => ({ value: v, label: `${v} (${n(v)})` })),
  ]
}
