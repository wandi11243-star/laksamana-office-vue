// WhatsApp drafts of Stock › Purchasing › Monitor Order (old `DEFAULT_TEMPLATE*`,
// deploy/stock/purchasing/index.html:1572-1574), tidied up (owner request,
// Dec 2026). The placeholders are those of Database › Format chat, so a stored
// template works unchanged. Pure, so tools/uji-stock-catat.mjs runs it.

export const KAFE_PO = 'Laksamana Muda'

/** One order line, one number. */
export const TEMPLATE_ITEM = 'Halo {vendor},\nBerikut orderan resmi dari {cafe}:\n\n*INFO PESANAN*\n- No. Order: {no_order}\n- Tgl Kedatangan: {tgl_datang}\n- PIC: {pic}\n\n*RINCIAN BARANG*\n{items_list}\n\nMohon dikonfirmasi ya. Terima kasih!'

/** Every line of one vendor for one arrival date. */
export const TEMPLATE_GABUNG = 'Halo {vendor},\nBerikut orderan gabungan resmi dari {cafe}:\n\n*INFO PESANAN*\n- Tgl Kedatangan: {tgl_datang}\n- PIC: {pic}\n\n*RINCIAN BARANG*\n{items_list}\n\nMohon dikonfirmasi ketersediaan barang dan total tagihannya ya. Terima kasih!'

/** Bought menus of a Marketing event (Monitor Order › Event): the vendor delivers on the event day, an hour before serving. */
export const TEMPLATE_EVENT = 'Halo {vendor},\nBerikut orderan resmi dari {cafe} untuk acara:\n\n*INFO PESANAN*\n- Tgl Kedatangan: {tgl_datang}\n- Jam Kedatangan: {jam_datang}\n- PIC: {pic}\n\n*RINCIAN BARANG*\n{items_list}\n\nMohon dikonfirmasi ketersediaan dan total tagihannya ya. Terima kasih!'

export interface BarisPesan { item: string, jumlah: string, catatan: string }

/** One vendor's ordered lines of one event (Monitor Order › Event); `tgl` = YYYY-MM-DD. */
export interface DrafWaEvent { vendor: string, tgl: string, pic: string, jamDatang: string, baris: BarisPesan[] }

/** A note of "-" or blanks is no note. */
export const catatanBarang = (v: unknown): string => {
  const t = String(v ?? '').trim()
  return t === '-' ? '' : t
}

/** "1. Gas 3 Kg — 1 Tabung", with the note indented under its line. */
export const daftarBarang = (baris: BarisPesan[]): string => baris
  .map((b, i) => `${i + 1}. ${b.item} — ${b.jumlah}${b.catatan ? `\n   Catatan: ${b.catatan}` : ''}`)
  .join('\n')

export interface IsiPesan {
  vendor: string
  /** Arrival date already written out ("Rabu, 2 Des 2026"). */
  tgl: string
  pic: string
  baris: BarisPesan[]
  noOrder?: string
  /** Arrival time already written out ("paling lambat jam 09.00"); `{jam_datang}`. */
  jamDatang?: string
}

/**
 * Fill a template. `{item}`, `{qty}`, `{unit}` and `{note}` describe the first
 * line (per-item templates written before `{items_list}` existed).
 */
export function susunPesan(templat: string, isi: IsiPesan, satu?: { qty: string, unit: string }): string {
  const pertama = isi.baris[0]
  const nilai: Record<string, string> = {
    vendor: isi.vendor,
    cafe: KAFE_PO,
    no_order: isi.noOrder || '-',
    tgl_datang: isi.tgl || '-',
    pic: isi.pic || '-',
    jam_datang: isi.jamDatang || '-',
    items_list: daftarBarang(isi.baris),
    item: pertama?.item || '-',
    qty: satu?.qty ?? pertama?.jumlah ?? '-',
    unit: satu?.unit ?? '',
    note: pertama?.catatan || '-',
  }
  // One pass: a value that happens to contain "{pic}" is not filled again.
  return templat.replace(/\{(\w+)\}/g, (utuh, k: string) => (Object.hasOwn(nilai, k) ? nilai[k]! : utuh))
}

/** "6281234567890" -> "0812-3456-7890" for reading; the link keeps the stored number. */
export function nomorTampil(no: string): string {
  let d = String(no || '').replace(/\D/g, '')
  if (d.startsWith('62')) d = `0${d.slice(2)}`
  return d.replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3') || String(no || '')
}

/** "diinput" span of a group: one day, "1–2 Des", or "28 Nov – 2 Des". */
export function rentangHariInput(hari: string[], tulis: (iso: string) => string): string {
  const urut = hari.filter(h => /^\d{4}-\d{2}-\d{2}$/.test(h)).sort()
  const awal = urut[0]
  const akhir = urut.at(-1)
  if (!awal || !akhir) return ''
  if (awal === akhir) return tulis(awal)
  if (awal.slice(0, 7) === akhir.slice(0, 7)) return `${Number(awal.slice(8))}–${tulis(akhir)}`
  return `${tulis(awal)} – ${tulis(akhir)}`
}
