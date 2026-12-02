// How a warehouse good (Central Kitchen / Gudang Bar) is stored — the old
// Database & Vendor form rules (deploy/stock/purchasing/index.html:7140-7338,
// :7775-7778). Two fields, apart from `satuanDasar`/`isi` (the vendor side):
//   packSatuan  the unit the warehouse balance is kept in ("Gram")
//   packIsi     how many of those make one Pack; 0 = loose ("curah")
// Every CK balance is converted with them, so a wrong value here changes stock
// figures. Pure, so tools/uji-stock-catat.mjs runs it.

export interface FormPack {
  sumber: string
  packSatuan: string
  /** "Dipack" (whole packs) or "Curah / Eceran". Stored only as packIsi > 0. */
  dipack: boolean
  packIsi: number
}

export const adaDiGudang = (sumber: string): boolean => sumber === 'ck' || sumber === 'both' || sumber === 'bar'

/** The unit "Pack" cannot itself be packed ("1 Pack = 10 Pack"). */
export const satuanPack = (u: string): boolean => String(u ?? '').trim().toLowerCase() === 'pack'

/**
 * Form values of a saved product. A new one starts as "Dipack" with an empty
 * size, so the question has to be answered before it saves (old default). The
 * storage unit is never guessed.
 */
export function muatPack(p?: object | null): Omit<FormPack, 'sumber'> {
  if (!p) return { packSatuan: '', dipack: true, packIsi: 0 }
  const r = p as { packIsi?: unknown, packSatuan?: unknown }
  const n = Number(r.packIsi) || 0
  return { packSatuan: String(r.packSatuan ?? '').trim(), dipack: n > 0, packIsi: n > 0 ? n : 0 }
}

/** Why the form may not be saved, or null. Same three refusals as the old form. */
export function periksaPack(f: FormPack): { judul: string, pesan: string } | null {
  if (!adaDiGudang(f.sumber)) return null
  if (!f.packSatuan.trim()) return { judul: 'Satuan simpan stok kosong', pesan: 'Barang gudang harus punya satuan simpan stok (mis. Gram).' }
  if (!f.dipack) return null
  if (satuanPack(f.packSatuan)) return { judul: 'Satuan simpan Pack', pesan: 'Satuan Pack sudah berarti disimpan per pack — pilih "Curah / Eceran".' }
  if (!(Number(f.packIsi) > 0)) return { judul: 'Isi pack kosong', pesan: `Barang "Dipack" harus diisi berapa ${f.packSatuan} per pack — atau pilih "Curah / Eceran".` }
  return null
}

/** The two keys of the save request. Loose goods and vendor-only goods send 0. */
export function kirimPack(f: FormPack): { packIsi: number, packSatuan: string } {
  if (!adaDiGudang(f.sumber)) return { packIsi: 0, packSatuan: '' }
  return { packIsi: f.dipack ? Number(f.packIsi) || 0 : 0, packSatuan: f.packSatuan.trim() }
}
