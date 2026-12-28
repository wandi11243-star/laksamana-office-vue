// Monitor Order › Order pop-up (owner, Dec 2026): the active lines as an
// editable recap per vendor (quantity, vendor, left out or not), then one WhatsApp message
// per vendor and arrival date. The server (`POST /stock/vendor-wa`) writes the
// text, sends and archives. Pure, so tools/uji-stock-catat.mjs runs it.
import type { OrderStock } from '~/composables/useStock'

export interface BarisOrderVendor {
  nomor: string
  item: string
  unit: string
  /** What this message will order (the typed string of AppAngka, or a number). */
  qty: string | number
  vendor: string
  tgl: string
  tim: string
  pic: string
  catatan: string
  ikut: boolean
  /** Why it starts left out, or what the buyer should know. */
  ket: string
  /** Sent before without a clear answer: `kirimWa.id` of that send. */
  ragu: string
}

export interface PesanVendor { kunci: string, vendor: string, tgl: string, baris: BarisOrderVendor[] }

const angka = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',')

/** Already ordered by an earlier message; only when the crew added to the line since (same rule as the server's StockOrderWa::sudah). */
export function sudahDiorder(o: OrderStock): number {
  const w = o.kirimWa
  if (!w || w.unit !== o.unit) return 0
  const q = Number((w.status === 'terkirim' ? w.qty : w.dasar) ?? 0)
  return q > 0 && Number(o.qty) > q ? q : 0
}

export function barisOrderVendor(o: OrderStock, vendor: string, hariIni: string): BarisOrderVendor {
  const w = o.kirimWa
  const sudah = sudahDiorder(o)
  const jam = (w?.at || '').slice(11, 16).replace(':', '.')
  let ket = ''
  let ikut = true
  let ragu = ''
  if (w && w.status !== 'terkirim') {
    ragu = w.id
    ikut = false
    ket = `Pernah dikirim ke ${w.vendor}${jam ? ` jam ${jam}` : ''}, tapi tidak pasti masuk. Cek chat di HP Purchasing.`
  }
  else if (sudah) {
    ket = `Tambahan: ${angka(sudah)} ${o.unit} sudah diorder ke ${w!.vendor}, sekarang diminta ${angka(Number(o.qty))} ${o.unit}.`
  }
  else if (w) {
    ikut = false
    ket = `Sudah diorder ke ${w.vendor}, lalu dikembalikan dari arsip.`
  }
  if (ikut && o.tglDatang && o.tglDatang < hariIni) {
    ikut = false
    ket = 'Tanggal datangnya sudah lewat.'
  }
  const catatan = String(o.note ?? '').trim()
  return {
    nomor: o.nomorOrder,
    item: o.item,
    unit: o.unit || '',
    qty: Math.round((Number(o.qty) - sudah) * 1000) / 1000,
    vendor,
    tgl: o.tglDatang || '',
    tim: o.tim || '',
    pic: o.pic || '',
    catatan: catatan === '-' ? '' : catatan,
    ikut,
    ket,
    ragu,
  }
}

/** What stops a line from being sent ('' = nothing). */
export const kurangBaris = (b: BarisOrderVendor): string =>
  !b.vendor ? 'Pilih vendornya' : !(Number(b.qty) > 0) ? 'Isi jumlahnya' : ''

/** Lines per vendor and arrival date, nearest date first; lines without a vendor lead their date. */
export function kelompokVendor(baris: BarisOrderVendor[]): PesanVendor[] {
  const m = new Map<string, PesanVendor>()
  for (const b of baris) {
    const kunci = `${b.vendor}|${b.tgl}`
    const p = m.get(kunci) ?? { kunci, vendor: b.vendor, tgl: b.tgl, baris: [] }
    p.baris.push(b)
    m.set(kunci, p)
  }
  return [...m.values()].sort((a, b) => a.tgl.localeCompare(b.tgl) || a.vendor.localeCompare(b.vendor))
}

/** One message per vendor and arrival date: only the lines that go along. */
export const pesanPerVendor = (baris: BarisOrderVendor[]): PesanVendor[] => kelompokVendor(baris.filter(b => b.ikut))

/**
 * The vendors a line may choose from (owner, Dec 2026: not every vendor there
 * is): the item's main vendor, then its backups, as far as they still exist in
 * the master. Empty = none registered, so any vendor may be picked.
 */
export const vendorTerdaftar = (utama: string, cadangan: string[], dikenal: Record<string, unknown>): string[] =>
  [...new Set([utama, ...cadangan])].filter(n => n && dikenal[n])

/**
 * Vendors a whole group can move to, with how many of its lines each serves
 * (most first). `boleh` = the line's own list, empty = any of `semua`.
 */
export function tujuanKelompok(g: PesanVendor, boleh: (b: BarisOrderVendor) => string[], semua: string[]): { vendor: string, jumlah: number }[] {
  const hitung = new Map<string, number>()
  for (const b of g.baris) {
    const l = boleh(b)
    for (const n of l.length ? l : semua) hitung.set(n, (hitung.get(n) ?? 0) + 1)
  }
  hitung.delete(g.vendor)
  return [...hitung.entries()].map(([vendor, jumlah]) => ({ vendor, jumlah }))
    .sort((a, b) => b.jumlah - a.jumlah || a.vendor.localeCompare(b.vendor))
}
