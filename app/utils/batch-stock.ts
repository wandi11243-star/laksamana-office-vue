// How a shopping batch is named on screen (owner request, Dec 2026: a title,
// never a code). The API stores an unnamed batch with an empty `batchName`, and
// the old screens then showed the batch id ("BATCH-260721-183312-725B"). A name
// somebody typed is shown as is; anything else gets a title built from the
// batch itself. Display only: the stored name never changes. Pure, so
// tools/uji-stock-catat.mjs runs it.

export interface ButirBatch {
  batchName?: string
  /** Team of the batch ("Kitchen"). */
  tim?: string
  /** Planned arrival, "YYYY-MM-DD". */
  tglDatang?: string
  /** When it was started, "YYYY-MM-DD HH:MM:SS" in venue time. */
  waktu?: string
  jmlItem?: number
}

/** Empty, or one of the codes the server writes (BATCH-… id, LKS-… order number). */
export const namaOtomatis = (nama?: string): boolean => {
  const n = String(nama ?? '').trim()
  return !n || n === '-' || /^(BATCH|LKS)-\d{6}-\d{6}-/i.test(n)
}

/** The short title of a card: the typed name, or "Belanja Kitchen". */
export const judulBatch = (b: ButirBatch): string => {
  if (!namaOtomatis(b.batchName)) return String(b.batchName).trim()
  const tim = String(b.tim ?? '').trim()
  return tim && tim !== '-' ? `Belanja ${tim}` : 'Belanja'
}

const tanggal = (iso: string, opsi: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', opsi)

const tglDatangTeks = (v?: string): string => {
  const iso = String(v ?? '').match(/^\d{4}-\d{2}-\d{2}/)?.[0]
  return iso ? `datang ${tanggal(iso, { weekday: 'short', day: 'numeric', month: 'short' })}` : ''
}

/** "dibuat 21 Jul 18.33" — tells two batches with the same title apart. */
export const ketDibuat = (waktu?: string): string => {
  const m = String(waktu ?? '').match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})/)
  return m ? `dibuat ${tanggal(m[1]!, { day: 'numeric', month: 'short' })} ${m[2]}.${m[3]}` : ''
}

/**
 * One row of the "Gabung batch" list: an unnamed batch carries its arrival date
 * and size in the title, a named one under it.
 */
export function pilihanBatch(b: ButirBatch): { label: string, description: string } {
  const rinci = [tglDatangTeks(b.tglDatang), b.jmlItem ? `${b.jmlItem} barang` : ''].filter(Boolean)
  return namaOtomatis(b.batchName)
    ? { label: [judulBatch(b), ...rinci].join(' · '), description: ketDibuat(b.waktu) }
    : { label: judulBatch(b), description: [...rinci, ketDibuat(b.waktu)].filter(Boolean).join(' · ') }
}
