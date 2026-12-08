<!--
  Stock › Purchasing › Database & Vendor (old `deploy/stock/purchasing/index.html:191-192,820-965`).

  Two blocks: Daftar Kontak Vendor and Aturan Distribusi Bahan Baku & Produk,
  plus Kustomisasi Format Chat. Categories must match SO_KATEGORI exactly
  (old `:1444-1453`); `caraBeli ''` = Diantar vendor (`:1498-1508`).
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { isAdminOf } from '~/composables/useMe'
import type { ProdukStock, VendorStock } from '~/composables/useStock'
import {
  bolehUbahPurchasing,
  createProduk,
  createVendor,
  deleteProduk,
  deleteVendor,
  getStockSettings,
  importProducts,
  importVendors,
  useVendorStock,
  patchProduk,
  patchVendor,
  putStockSettings,
  useProdukStock,
} from '~/composables/useStock'
import { apiErrorCode, apiErrorMessage } from '~/composables/useApi'
import { bacaBerkasTabel } from '~/utils/xlsx-baca'
import { barisBerkolom, barisKeProduk, barisKeVendor } from '~/utils/stock-impor'
import { SATUAN_TERSEDIA, ckKeDasar, unduhCsvStock } from '~/utils/stock-catat'
import { tanganiKonflik } from '~/utils/versi'
import { tulisAngka } from '~/utils/angka'
import { adaDiGudang, kirimPack, muatPack, periksaPack, satuanPack } from '~/utils/pack-stock'
import { warnaKategori } from '~/utils/kategori-warna'

definePageMeta({ access: ['purchasing'] })

const toast = useToast()
// Purchasing `view` role (old PERM_DEFAULT): look, never change — the server refuses too.
const bisaUbah = computed(() => bolehUbahPurchasing('database'))
const sub = ref<'vendor' | 'bahan' | 'chat'>('vendor')

const KATEGORI = ['DRY ITEM', 'CHILLER ITEM', 'FRESH', 'OPERATIONAL', 'STORE ITEM', 'Liquid/Syrup', 'Tea Section', 'Fresh Fruits', 'Cake', 'Kelapa', 'Buah Prep', 'Packaging', 'Powder', 'Powder Herbs']
const BANK = ['BCA', 'Mandiri', 'BRI', 'BNI', 'UOB', 'CIMB Niaga', 'Permata', 'Danamon', 'BSI', 'Lainnya']
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const AREA = ['Kitchen', 'Bar', 'Floor']

// ---------------------------------------------------------------- vendors
const vendorQ = useVendorStock()
const versiVendor = computed(() => vendorQ.data.value?.versions ?? {})
const cariVendor = ref('')
const vendorTampil = computed(() => {
  const q = cariVendor.value.trim().toLowerCase()
  return (vendorQ.data.value?.rows ?? []).filter(v => !q || [v.nama, v.whatsapp, v.penerima].join(' ').toLowerCase().includes(q))
})

const sheetVendor = ref(false)
const vendorEdit = ref<VendorStock | null>(null)
const fv = ref({ nama: '', whatsapp: '', perluJadwalJemput: false, penerima: '', bank: '', norek: '', tutupHari: [] as number[] })
function bukaVendor(v?: VendorStock) {
  vendorEdit.value = v ?? null
  fv.value = v
    ? { nama: v.nama, whatsapp: v.whatsapp || '', perluJadwalJemput: !!v.perluJadwalJemput, penerima: v.penerima || '', bank: v.bank || '', norek: v.norek || '', tutupHari: [...(v.tutupHari ?? [])] }
    : { nama: '', whatsapp: '', perluJadwalJemput: false, penerima: '', bank: '', norek: '', tutupHari: [] }
  sheetVendor.value = true
}
const hanyaDigit = (v: unknown) => String(v ?? '').replace(/\D/g, '')
const simpanVendor = ref(false)
async function simpanV() {
  if (!fv.value.nama.trim() || !fv.value.whatsapp.trim()) {
    toast.add({ title: 'Nama & WhatsApp wajib diisi', color: 'warning' })
    return
  }
  simpanVendor.value = true
  try {
    const body = {
      nama: fv.value.nama.trim(),
      whatsapp: fv.value.whatsapp.trim(),
      perluJadwalJemput: fv.value.perluJadwalJemput,
      penerima: fv.value.penerima.trim(),
      bank: fv.value.bank,
      norek: fv.value.norek.trim(),
      tutupHari: fv.value.tutupHari,
    }
    if (vendorEdit.value) await patchVendor(vendorEdit.value.nama, body, versiVendor.value[vendorEdit.value.nama])
    else await createVendor(body)
    sheetVendor.value = false
    await vendorQ.refresh()
    toast.add({ title: 'Vendor tersimpan', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => vendorQ.refresh()))) toast.add({ title: 'Gagal menyimpan', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    simpanVendor.value = false
  }
}
async function hapusV(v: VendorStock) {
  if (!await konfirm({ judul: 'Hapus vendor?', isi: `Vendor "${v.nama}" dihapus dari database. Tidak bisa dibatalkan.` })) return
  try {
    await deleteVendor(v.nama, versiVendor.value[v.nama])
    await vendorQ.refresh()
    toast.add({ title: 'Vendor dihapus', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => vendorQ.refresh()))) toast.add({ title: 'Gagal menghapus', description: apiErrorMessage(e), color: 'error' })
  }
}

const kolomVendor: TableColumn<VendorStock>[] = [
  { accessorKey: 'nama', header: 'Nama vendor' },
  { accessorKey: 'whatsapp', header: 'WhatsApp' },
  { accessorKey: 'penerima', header: 'Penerima' },
  { accessorKey: 'bank', header: 'Bank' },
  { accessorKey: 'perluJadwalJemput', header: 'Jemput' },
  { accessorKey: 'tutupHari', header: 'Hari tutup' },
  { id: 'jumlahBahan', header: 'Bahan' },
  { id: 'aksi', header: '' },
]
/** How many products name this vendor as main or backup. */
const bahanVendor = computed(() => {
  const m = new Map<string, number>()
  for (const p of produkQ.data.value?.rows ?? []) {
    for (const v of new Set([p.utama, ...(((p as unknown as Record<string, unknown>).cadangan as string[] | undefined) ?? [])].filter(Boolean) as string[])) {
      m.set(v, (m.get(v) ?? 0) + 1)
    }
  }
  return m
})

// ---------------------------------------------------------------- products
const produkQ = useProdukStock()
const versiProduk = computed(() => produkQ.data.value?.versions ?? {})
const cariProduk = ref('')
/* Where a product lives decides who handles it (owner request, Nov 2026): the
 *  list is split by `sumber`, each warehouse's goods under their own heading,
 *  with a chip filter per source. '' / unknown = bought from a vendor. */
type SumberKey = 'vendor' | 'ck' | 'both' | 'bar'
const KELOMPOK_SUMBER: { key: SumberKey, label: string, icon: string, ket: string }[] = [
  { key: 'vendor', label: 'Beli dari vendor', icon: 'i-lucide-truck', ket: 'Dipesan ke vendor, langsung dipakai outlet.' },
  { key: 'ck', label: 'Central Kitchen', icon: 'i-lucide-chef-hat', ket: 'Diproduksi dapur sendiri, disimpan di Central Kitchen.' },
  { key: 'both', label: 'Vendor & CK', icon: 'i-lucide-warehouse', ket: 'Dibeli ke vendor, disimpan di Central Kitchen.' },
  { key: 'bar', label: 'Vendor & Gudang Bar', icon: 'i-lucide-wine', ket: 'Dibeli ke vendor, disimpan di Gudang Bar dan diminta tim bar.' },
]
const sumberKey = (p: ProdukStock): SumberKey => (['ck', 'both', 'bar'].includes(p.sumber ?? '') ? p.sumber as SumberKey : 'vendor')
const filterSumber = ref<'semua' | SumberKey>('semua')
const produkCari = computed(() => {
  const q = cariProduk.value.trim().toLowerCase()
  return (produkQ.data.value?.rows ?? []).filter(p => !q || p.nama.toLowerCase().includes(q))
})
const produkTampil = computed(() => produkCari.value.filter(p => filterSumber.value === 'semua' || sumberKey(p) === filterSumber.value))
const opsiFilterSumber = computed(() => [
  { value: 'semua' as const, label: `Semua (${produkCari.value.length})` },
  ...KELOMPOK_SUMBER.map(k => ({ value: k.key, label: `${k.label} (${produkCari.value.filter(p => sumberKey(p) === k.key).length})` })),
])
const kelompokProduk = computed(() => KELOMPOK_SUMBER
  .map(k => ({ ...k, rows: produkTampil.value.filter(p => sumberKey(p) === k.key) }))
  .filter(k => k.rows.length))

const sheetProduk = ref(false)
const produkEdit = ref<ProdukStock | null>(null)
const fp = ref({
  nama: '',
  sumber: 'vendor',
  satuanDasar: '',
  packSatuan: '',
  dipack: true,
  packIsi: 0,
  satuanTampil: '',
  diOutlet: false,
  utama: '',
  cadangan: [] as string[],
  satuan: [] as string[],
  isi: {} as Record<string, number>,
  kategori: '',
  area: [] as string[],
  caraBeli: 'antar',
  aktif: true,
})
function bukaProduk(p?: ProdukStock) {
  produkEdit.value = p ?? null
  cariCadangan.value = ''
  fp.value = p
    ? {
        nama: p.nama,
        sumber: (p.sumber as string) || 'vendor',
        satuanDasar: (p.satuanDasar as string) || '',
        ...muatPack(p),
        satuanTampil: String((p as unknown as Record<string, unknown>).satuanTampil ?? ''),
        diOutlet: !!((p as unknown as Record<string, unknown>).diOutlet),
        utama: (p.utama as string) || '',
        cadangan: [...((p.cadangan as string[]) ?? [])],
        satuan: [...((p.satuan as string[]) ?? [])],
        isi: { ...((p.isi as Record<string, number>) ?? {}) },
        kategori: (p.kategori as string) || '',
        area: [...((p.area as string[]) ?? [])],
        caraBeli: (p.caraBeli as string) || 'antar',
        aktif: p.aktif !== false,
      }
    : { nama: '', sumber: 'vendor', satuanDasar: '', ...muatPack(), satuanTampil: '', diOutlet: false, utama: '', cadangan: [], satuan: [], isi: {}, kategori: '', area: [], caraBeli: 'antar', aktif: true }
  tebakRef()
  sheetProduk.value = true
}
const namaVendorSemua = computed(() => (vendorQ.data.value?.rows ?? []).map(v => v.nama))
/** Dozens of vendors: the backup list is searched and scrolls in its own box. */
const cariCadangan = ref('')
const cadanganTampil = computed(() => {
  const q = cariCadangan.value.trim().toLowerCase()
  return namaVendorSemua.value.filter(n => !q || n.toLowerCase().includes(q))
})

/** Old rule: choosing Pack as the storage unit moves the good to "Curah / Eceran". */
const simpanPerPack = computed(() => satuanPack(fp.value.packSatuan))
watch(simpanPerPack, (ya) => {
  if (ya) fp.value.dipack = false
})
const gudang = computed(() => adaDiGudang(fp.value.sumber))
/** The storage unit list keeps a saved unit that is not in the standard list. */
const opsiPackSatuan = computed(() => [...new Set([...SATUAN_TERSEDIA, fp.value.packSatuan].filter(Boolean))])
/**
 * "Satuan Tampilan Stok" options (CK goods only): Otomatis (`''`) plus every
 * unit the crew could mean — the checked units, Pack, the base unit, measured
 * sizes and the standard list. The display falls back to automatic when the
 * chosen unit does not convert, so offering broadly here is safe.
 */
const opsiTampil = computed(() => {
  const ada: string[] = []
  const tambah = (x: unknown) => {
    const s = String(x ?? '').trim()
    if (s && !ada.some(y => y.toLowerCase() === s.toLowerCase())) ada.push(s)
  }
  fp.value.satuan.forEach(tambah)
  if (fp.value.dipack && Number(fp.value.packIsi) > 0) tambah('Pack')
  tambah(fp.value.packSatuan)
  tambah(fp.value.satuanDasar)
  Object.keys(fp.value.isi ?? {}).forEach(tambah)
  tambah(fp.value.satuanTampil)
  SATUAN_TERSEDIA.forEach(tambah)
  return [{ value: KOSONG, label: 'Otomatis' }, ...ada.map(u => ({ value: u, label: u }))]
})
/**
 * "Ukuran satuan": how much base unit one bigger unit holds (1 Botol = 750 ML;
 * 1 Dus = 12 Botol is stored as 1 Dus = 9000 ML, see tebakRef). Listed for every checked
 * unit except the base unit (and Pack of a packed warehouse item, sized above); units the
 * system already converts (Kg↔Gram, Liter↔ML) show as automatic.
 */
const dasarUkuran = computed(() => String(fp.value.satuanDasar || '').trim())
const barisUkuran = computed(() => {
  const dasar = dasarUkuran.value
  if (!dasar || fp.value.sumber === 'ck') return []
  // Only checked units: unchecking a unit drops its row (and its size on save).
  const daftar = [...new Set(fp.value.satuan)]
  return daftar
    // Pack is sized in the warehouse block ("1 Pack = …") only for a packed
    // warehouse item; anywhere else (Blue Cheese from a vendor) it is a row here.
    .filter(u => u.toLowerCase() !== dasar.toLowerCase() && (u.toLowerCase() !== 'pack' || !(gudang.value && fp.value.dipack)))
    .map((u) => {
      const otomatis = ckKeDasar(1, u, { satuanDasar: dasar, isi: {} })
      return { unit: u, otomatis }
    })
})
/**
 * Multi-level sizes (owner, Dec 2026): a unit can be sized in another unit
 * (1 Dus = 24 Botol, 1 Botol = 1000 ML). Storage stays "base units per unit"
 * (Dus = 24000 ML) because stock, order and the API read it that way; the
 * reference unit only lives in the editor. On open it is guessed: the biggest
 * other sized unit that divides this one evenly.
 */
const ukuranRef = ref<Record<string, string>>({})
const ukuranN = ref<Record<string, number>>({})
function basisOf(u: string): number {
  const dasar = dasarUkuran.value
  if (!u || u.toLowerCase() === dasar.toLowerCase()) return 1
  const oto = ckKeDasar(1, u, { satuanDasar: dasar, isi: {} })
  if (oto !== null) return oto
  return Number(fp.value.isi?.[u]) || 0
}
function tebakRef() {
  const dasar = dasarUkuran.value
  const ref_: Record<string, string> = {}
  const n_: Record<string, number> = {}
  for (const { unit } of barisUkuran.value) {
    const total = Number(fp.value.isi?.[unit]) || 0
    let pilih = dasar
    let best = 1
    for (const o of fp.value.satuan) {
      if (o === unit || o.toLowerCase() === 'pack') continue
      const b = basisOf(o)
      if (b > best && b < total && Math.abs(total / b - Math.round(total / b)) < 1e-9) {
        pilih = o
        best = b
      }
    }
    ref_[unit] = pilih
    n_[unit] = total ? Number((total / best).toFixed(3)) : 0
  }
  ukuranRef.value = ref_
  ukuranN.value = n_
}
function tulisIsi(unit: string, n: number) {
  const isi = Object.fromEntries(Object.entries(fp.value.isi ?? {}).filter(([k]) => k !== unit))
  const total = n * basisOf(ukuranRef.value[unit] || dasarUkuran.value)
  if (n > 0 && total > 0) isi[unit] = Number(total.toFixed(6))
  fp.value.isi = isi
}
function setUkuran(unit: string, v: string) {
  const n = Number(v) || 0
  ukuranN.value = { ...ukuranN.value, [unit]: n }
  tulisIsi(unit, n)
  // Units sized in this one follow along (Dus = 24 Botol keeps 24 when Botol changes).
  for (const [u, r] of Object.entries(ukuranRef.value)) {
    if (r === unit && u !== unit) tulisIsi(u, ukuranN.value[u] || 0)
  }
}
function setRef(unit: string, r: string) {
  ukuranRef.value = { ...ukuranRef.value, [unit]: r }
  tulisIsi(unit, ukuranN.value[unit] || 0)
}
/** Reference choices for one row: the base unit plus other sized units (not itself, not one sized in it). */
function opsiRef(unit: string) {
  const dasar = dasarUkuran.value
  return [dasar, ...barisUkuran.value.map(b => b.unit).filter(u => u !== unit && ukuranRef.value[u] !== unit)]
}
/** "= 24.000 ML" hint when the row is sized in another unit. */
function setaraDasar(unit: string) {
  const r = ukuranRef.value[unit]
  const isi = Number(fp.value.isi?.[unit]) || 0
  return r && r !== dasarUkuran.value && isi ? `= ${tulisAngka(isi, 3)} ${dasarUkuran.value}` : ''
}
/**
 * Aktif / Nonaktif straight from the list (owner, Dec 2026), no editor. The
 * server keeps every other field when its key is absent — except the vendors,
 * which it always rewrites, so those go along unchanged.
 */
const gantiAktif = ref('')
async function ubahAktif(p: ProdukStock, aktif: boolean) {
  gantiAktif.value = p.nama
  try {
    await patchProduk(p.nama, { nama: p.nama, utama: p.utama ?? '', cadangan: p.cadangan ?? [], aktif }, versiProduk.value[p.nama])
    await produkQ.refresh()
    toast.add({ title: `${p.nama} ${aktif ? 'diaktifkan' : 'dinonaktifkan'}`, color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => produkQ.refresh()))) toast.add({ title: 'Gagal mengubah status', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    gantiAktif.value = ''
  }
}
const simpanProduk = ref(false)
async function simpanP() {
  if (!fp.value.nama.trim()) {
    toast.add({ title: 'Nama bahan wajib diisi', color: 'warning' })
    return
  }
  const salahPack = periksaPack(fp.value)
  if (salahPack) {
    toast.add({ title: salahPack.judul, description: salahPack.pesan, color: 'error' })
    return
  }
  simpanProduk.value = true
  try {
    const body: Record<string, unknown> = {
      nama: fp.value.nama.trim(),
      sumber: fp.value.sumber === 'vendor' ? '' : fp.value.sumber,
      satuanDasar: fp.value.satuanDasar,
      isi: Object.fromEntries(Object.entries(fp.value.isi ?? {}).filter(([k]) => fp.value.satuan.some(s => s.toLowerCase() === k.toLowerCase()))),
      // Without these two the server keeps the old values, so the form's
      // pack size was silently dropped (fixed Dec 2026).
      ...kirimPack(fp.value),
      // `''` = automatic display (the server's preserve-if-null keeps the old
      // value when the key is absent; sending `''` resets to automatic).
      satuanTampil: fp.value.satuanTampil,
      diOutlet: fp.value.diOutlet,
      utama: fp.value.utama,
      cadangan: fp.value.cadangan,
      satuan: fp.value.satuan,
      kategori: fp.value.kategori,
      area: fp.value.area,
      caraBeli: fp.value.caraBeli === 'antar' ? '' : fp.value.caraBeli,
      aktif: fp.value.aktif,
    }
    if (produkEdit.value) await patchProduk(produkEdit.value.nama, body, versiProduk.value[produkEdit.value.nama])
    else await createProduk(body as Partial<ProdukStock> & { nama: string })
    sheetProduk.value = false
    await produkQ.refresh()
    toast.add({ title: 'Aturan tersimpan', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => produkQ.refresh()))) toast.add({ title: 'Gagal menyimpan', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    simpanProduk.value = false
  }
}
async function hapusP(p: ProdukStock) {
  if (!await konfirm({ judul: 'Hapus bahan?', isi: `Bahan "${p.nama}" dihapus dari database. Tidak bisa dibatalkan.` })) return
  try {
    await deleteProduk(p.nama, versiProduk.value[p.nama])
    await produkQ.refresh()
    toast.add({ title: 'Bahan dihapus', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => produkQ.refresh()))) toast.add({ title: 'Gagal menghapus', description: apiErrorMessage(e), color: 'error' })
  }
}

const labelSumber = (s: string) => (s === 'ck' ? 'Central Kitchen' : s === 'both' ? 'Vendor & CK' : s === 'bar' ? 'Vendor & Gudang Bar' : 'Beli dari vendor')
const labelCara = (s: string) => (s === 'online' ? 'Online' : s === 'jemput' ? 'Jemput' : 'Diantar vendor')
// The old Database columns (owner request, Nov 2026).
const kolomProduk: TableColumn<ProdukStock>[] = [
  { accessorKey: 'nama', header: 'Nama bahan baku' },
  { accessorKey: 'kategori', header: 'Kategori' },
  { accessorKey: 'area', header: 'Area' },
  { accessorKey: 'utama', header: 'Vendor utama' },
  { accessorKey: 'cadangan', header: 'Vendor alternatif' },
  { accessorKey: 'satuan', header: 'Satuan' },
  { accessorKey: 'caraBeli', header: 'Cara beli' },
  { id: 'pack', header: 'Pack' },
  { accessorKey: 'aktif', header: 'Aktif' },
  { id: 'aksi', header: '' },
]
const rec = (p: ProdukStock) => p as unknown as Record<string, unknown>
const daftarOf = (p: ProdukStock, k: string) => ((rec(p)[k] as string[] | undefined) ?? []).filter(Boolean)
/** One unit chip per checked unit, with its size in the base unit when measured ("Liter · 1000"). */
function satuanChip(p: ProdukStock) {
  const isi = (rec(p).isi as Record<string, number> | undefined) ?? {}
  const dasar = String(rec(p).satuanDasar ?? '').trim()
  return daftarOf(p, 'satuan').map(s => ({
    nama: s,
    ket: s.toLowerCase() === dasar.toLowerCase() ? 'terkecil' : (Number(isi[s]) > 0 ? tulisAngka(isi[s], 3) : ''),
  }))
}
function packOf(p: ProdukStock) {
  const n = Number(rec(p).packIsi) || 0
  const dasar = String(rec(p).packSatuan || rec(p).satuanDasar || '').trim()
  return n > 0 ? `1 Pack = ${tulisAngka(n, 3)}${dasar ? ` ${dasar}` : ''}` : ''
}
const iconCara = (s: string) => (s === 'online' ? 'i-lucide-globe' : s === 'jemput' ? 'i-lucide-car' : 'i-lucide-truck')

// ---------------------------------------------------------------- import / export
const sel = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
function unduhVendor() {
  unduhCsvStock(
    'vendor.csv',
    ['Nama,WhatsApp,Perlu jadwal jemput,Penerima,Bank,No. rekening,Hari tutup',
      ...vendorTampil.value.map(v => [v.nama, v.whatsapp || '', v.perluJadwalJemput ? 'Ya' : '', v.penerima || '', v.bank || '', v.norek || '', (v.tutupHari ?? []).join(' ')].map(sel).join(','))].join('\n'),
  )
}
function unduhProduk() {
  unduhCsvStock(
    'bahan.csv',
    ['Nama,Sumber,Vendor utama,Cara beli,Kategori,Aktif',
      ...produkTampil.value.map(p => [p.nama, labelSumber(String(p.sumber || '')), String(p.utama || ''), labelCara(String(p.caraBeli || '')), String(p.kategori || ''), p.aktif === false ? 'Tidak' : 'Ya'].map(sel).join(','))].join('\n'),
  )
}
const imporSibuk = ref(false)
async function impor(e: Event, jenis: 'vendor' | 'produk') {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  imporSibuk.value = true
  try {
    const tb = await bacaBerkasTabel(file)
    // Letter-keyed rows -> header-keyed rows, then export labels -> API keys
    // (the API reads lowercase `nama`, `whatsapp`, ... — letters arrive as
    // nameless rows and are all skipped).
    const mapped = barisBerkolom(tb)
    const r = jenis === 'vendor'
      ? await importVendors(mapped.map(barisKeVendor).filter(x => x.nama))
      : await importProducts(mapped.map(barisKeProduk).filter(x => x.nama))
    await (jenis === 'vendor' ? vendorQ.refresh() : produkQ.refresh())
    toast.add({ title: 'Impor selesai', description: `${r.baru} baru, ${r.diubah} diubah, ${r.dilewati} dilewati.`, color: 'success' })
  }
  catch (err) {
    toast.add({ title: 'Impor gagal', description: apiErrorMessage(err), color: 'error' })
  }
  finally {
    imporSibuk.value = false
    ;(e.target as HTMLInputElement).value = ''
  }
}

// ---------------------------------------------------------------- chat templates (server settings)
// `GET /stock/settings/purchasing` is admin-only; others keep the built-in templates.
const me = useMe()
const admin = computed(() => isAdminOf(me.value, 'purchasing'))
const setQ = useAsyncData('stock-db-set', () => (admin.value ? getStockSettings('purchasing') : Promise.resolve({ data: {}, versi: undefined, tersedia: true })), {
  watch: [admin],
  default: () => ({ data: {} as { perms?: unknown, templates?: { item?: string, gabungan?: string } }, versi: undefined, tersedia: true }),
})
const tplItem = ref('')
const tplGabung = ref('')
watch(() => setQ.data.value?.data, (d) => {
  tplItem.value = d?.templates?.item || ''
  tplGabung.value = d?.templates?.gabungan || ''
}, { immediate: true })
const simpanTpl = ref(false)
async function simpanTemplate() {
  simpanTpl.value = true
  try {
    await putStockSettings('purchasing', { templates: { item: tplItem.value, gabungan: tplGabung.value } }, setQ.data.value?.versi)
    await setQ.refresh()
    toast.add({ title: 'Format chat tersimpan', color: 'success' })
  }
  catch (e) {
    if (apiErrorCode(e) === 'settings_unavailable') {
      toast.add({ title: 'Pengaturan belum tersedia', description: 'Tabel pengaturan belum dibuat saat cutover — format chat belum bisa disimpan.', color: 'warning' })
    }
    else toast.add({ title: 'Gagal menyimpan', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    simpanTpl.value = false
  }
}
</script>

<template>
  <AppPage
    title="Database & Vendor"
    description="Kontak vendor & aturan distribusi bahan baku"
  >
    <p
      v-if="!bisaUbah"
      class="mb-4 rounded-xl border-l-4 border-warning bg-warning/10 p-3 text-sm text-warning"
    >
      Peran Purchasing kamu hanya boleh <b>melihat</b> halaman ini.
    </p>
    <AppPanel title="Database">
      <template #head>
        <AppSeg
          v-model="sub"
          :options="[
            { value: 'vendor', label: 'Vendor', badge: vendorTampil.length },
            { value: 'bahan', label: 'Bahan baku', badge: produkTampil.length },
            { value: 'chat', label: 'Format chat' },
          ]"
        />
      </template>

      <div v-if="sub === 'vendor'">
        <AppFilterGrid>
          <UFormField label="Cari vendor">
            <UInput
              v-model="cariVendor"
              type="search"
              icon="i-lucide-search"
              placeholder="Nama / WA / penerima…"
            />
          </UFormField>
          <div class="flex items-end gap-2">
            <UButton
              v-if="bisaUbah"
              label="Tambah vendor"
              icon="i-lucide-plus"
              @click="bukaVendor()"
            />
            <UButton
              label="Unduh CSV"
              icon="i-lucide-download"
              variant="outline"
              @click="unduhVendor"
            />
            <UButton
              v-if="bisaUbah"
              label="Impor"
              icon="i-lucide-upload"
              variant="outline"
              :loading="imporSibuk"
              @click="($refs.imporVendor as HTMLInputElement)?.click()"
            />
            <input
              ref="imporVendor"
              type="file"
              accept=".xlsx,.xls,.csv"
              class="hidden"
              @change="impor($event, 'vendor')"
            >
          </div>
        </AppFilterGrid>
        <div class="mt-4 hidden lg:block">
          <UTable
            :columns="kolomVendor"
            :data="vendorTampil"
          >
            <template #penerima-cell="{ row }">
              {{ row.original.penerima || '—' }}
            </template>
            <template #nama-cell="{ row }">
              <b class="text-highlighted">{{ row.original.nama }}</b>
            </template>
            <template #bank-cell="{ row }">
              {{ row.original.bank ? `${row.original.bank} · ${row.original.norek || '—'}` : '—' }}
            </template>
            <template #perluJadwalJemput-cell="{ row }">
              <span class="text-sm">{{ row.original.perluJadwalJemput ? 'Tidak bisa hari yang sama' : 'Hari yang sama' }}</span>
            </template>
            <template #tutupHari-cell="{ row }">
              <span class="text-sm">{{ (row.original.tutupHari ?? []).map(i => HARI[i]).filter(Boolean).join(', ') || '—' }}</span>
            </template>
            <template #jumlahBahan-cell="{ row }">
              <span class="num">{{ bahanVendor.get(row.original.nama) ?? 0 }}</span>
            </template>
            <template #aksi-cell="{ row }">
              <div class="flex justify-end gap-1">
                <UButton
                  v-if="bisaUbah"
                  icon="i-lucide-pencil"
                  variant="ghost"
                  size="sm"
                  :aria-label="`Ubah ${row.original.nama}`"
                  @click="bukaVendor(row.original)"
                />
                <UButton
                  v-if="bisaUbah"
                  icon="i-lucide-trash-2"
                  variant="ghost"
                  size="sm"
                  color="error"
                  :aria-label="`Hapus ${row.original.nama}`"
                  loading-auto
                  @click="hapusV(row.original)"
                />
              </div>
            </template>
          </UTable>
        </div>
        <div class="flex flex-col gap-2 lg:hidden">
          <div
            v-for="v in vendorTampil.slice(0, 60)"
            :key="v.nama"
            class="flex items-center justify-between gap-2 rounded-xl border border-default p-3"
          >
            <div>
              <b class="text-highlighted">{{ v.nama }}</b>
              <p class="text-sm text-muted">
                {{ v.whatsapp }}{{ v.penerima ? ` · ${v.penerima}` : '' }}
              </p>
            </div>
            <div class="flex gap-1">
              <UButton
                v-if="bisaUbah"
                icon="i-lucide-pencil"
                variant="ghost"
                :aria-label="`Ubah ${v.nama}`"
                @click="bukaVendor(v)"
              />
              <UButton
                v-if="bisaUbah"
                icon="i-lucide-trash-2"
                variant="ghost"
                color="error"
                :aria-label="`Hapus ${v.nama}`"
                loading-auto
                @click="hapusV(v)"
              />
            </div>
          </div>
        </div>
      </div>

      <div v-if="sub === 'bahan'">
        <AppFilterGrid>
          <UFormField label="Cari bahan">
            <UInput
              v-model="cariProduk"
              type="search"
              icon="i-lucide-search"
              placeholder="Nama bahan…"
            />
          </UFormField>
          <div class="flex items-end gap-2">
            <UButton
              v-if="bisaUbah"
              label="Tambah aturan baru"
              icon="i-lucide-plus"
              @click="bukaProduk()"
            />
            <UButton
              label="Unduh CSV"
              icon="i-lucide-download"
              variant="outline"
              @click="unduhProduk"
            />
            <UButton
              v-if="bisaUbah"
              label="Impor"
              icon="i-lucide-upload"
              variant="outline"
              :loading="imporSibuk"
              @click="($refs.imporProduk as HTMLInputElement)?.click()"
            />
            <input
              ref="imporProduk"
              type="file"
              accept=".xlsx,.xls,.csv"
              class="hidden"
              @change="impor($event, 'produk')"
            >
          </div>
        </AppFilterGrid>
        <AppChips
          v-model="filterSumber"
          :options="opsiFilterSumber"
          class="mt-3"
        />

        <!-- One section per source (where the goods live), each its own layer-3 box. -->
        <section
          v-for="k in kelompokProduk"
          :key="k.key"
          class="mt-4 overflow-hidden rounded-xl border border-default bg-muted"
        >
          <header class="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
            <span class="grid size-8 shrink-0 place-items-center rounded-lg bg-gold-soft text-gold-deep">
              <UIcon
                :name="k.icon"
                class="size-4"
              />
            </span>
            <h3 class="text-sm font-bold text-highlighted">
              {{ k.label }}
            </h3>
            <span class="rounded-full bg-gold-soft px-2 py-0.5 text-xs font-bold text-gold-deep num">{{ k.rows.length }}</span>
            <p class="w-full text-xs text-muted sm:w-auto sm:flex-1">
              {{ k.ket }}
            </p>
          </header>
          <div class="hidden bg-default lg:block">
            <UTable
              :columns="kolomProduk"
              :data="k.rows"
            >
              <template #nama-cell="{ row }">
                <b class="text-highlighted">{{ row.original.nama }}</b>
              </template>
              <template #kategori-cell="{ row }">
                <span
                  v-if="row.original.kategori"
                  class="whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-bold"
                  :class="warnaKategori(String(row.original.kategori))"
                >{{ row.original.kategori }}</span>
                <span
                  v-else
                  class="text-dimmed"
                >—</span>
              </template>
              <template #area-cell="{ row }">
                <div
                  v-if="daftarOf(row.original, 'area').length"
                  class="flex flex-col items-start gap-1"
                >
                  <span
                    v-for="a in daftarOf(row.original, 'area')"
                    :key="a"
                    class="rounded-md border border-info/30 px-2 py-0.5 text-[11px] font-semibold text-info"
                  >{{ a }}</span>
                </div>
                <span
                  v-else
                  class="text-xs text-dimmed"
                >Umum</span>
              </template>
              <template #utama-cell="{ row }">
                <span
                  v-if="row.original.utama"
                  class="whitespace-nowrap rounded-md border border-success/30 px-2 py-0.5 text-xs font-semibold text-success"
                >{{ row.original.utama }}</span>
                <span
                  v-else
                  class="text-dimmed"
                >—</span>
              </template>
              <template #cadangan-cell="{ row }">
                <div
                  v-if="daftarOf(row.original, 'cadangan').length"
                  class="flex flex-col items-start gap-1"
                >
                  <span
                    v-for="v in daftarOf(row.original, 'cadangan')"
                    :key="v"
                    class="whitespace-nowrap rounded-md border border-warning/30 px-2 py-0.5 text-[11px] font-semibold text-warning"
                  >{{ v }}</span>
                </div>
                <span
                  v-else
                  class="text-dimmed"
                >—</span>
              </template>
              <template #satuan-cell="{ row }">
                <div
                  v-if="satuanChip(row.original).length"
                  class="flex flex-col items-start gap-1"
                >
                  <span
                    v-for="s in satuanChip(row.original)"
                    :key="s.nama"
                    class="whitespace-nowrap rounded-md border border-default px-2 py-0.5 text-[11px] font-semibold text-highlighted"
                  >{{ s.nama }}<span
                    v-if="s.ket"
                    class="font-normal text-muted"
                  > · {{ s.ket }}</span></span>
                </div>
                <span
                  v-else
                  class="text-dimmed"
                >—</span>
              </template>
              <template #caraBeli-cell="{ row }">
                <span class="inline-flex items-center gap-1 whitespace-nowrap text-sm">
                  <UIcon
                    :name="iconCara(String(row.original.caraBeli || ''))"
                    class="size-3.5 text-muted"
                  />
                  {{ labelCara(String(row.original.caraBeli || '')) }}
                </span>
              </template>
              <template #pack-cell="{ row }">
                <span class="num whitespace-nowrap text-sm">{{ packOf(row.original) || '—' }}</span>
              </template>
              <template #aktif-cell="{ row }">
                <USwitch
                  v-if="bisaUbah"
                  :model-value="row.original.aktif !== false"
                  :loading="gantiAktif === row.original.nama"
                  :disabled="!!gantiAktif"
                  :label="row.original.aktif === false ? 'Nonaktif' : 'Aktif'"
                  size="sm"
                  @update:model-value="(v: boolean) => ubahAktif(row.original, v)"
                />
                <AppStatus
                  v-else
                  :color="row.original.aktif === false ? 'neutral' : 'success'"
                  size="sm"
                >
                  {{ row.original.aktif === false ? 'Nonaktif' : 'Aktif' }}
                </AppStatus>
              </template>
              <template #aksi-cell="{ row }">
                <div class="flex justify-end gap-1">
                  <UButton
                    v-if="bisaUbah"
                    icon="i-lucide-pencil"
                    variant="ghost"
                    size="sm"
                    :aria-label="`Ubah ${row.original.nama}`"
                    @click="bukaProduk(row.original)"
                  />
                  <UButton
                    v-if="bisaUbah"
                    icon="i-lucide-trash-2"
                    variant="ghost"
                    size="sm"
                    color="error"
                    :aria-label="`Hapus ${row.original.nama}`"
                    loading-auto
                    @click="hapusP(row.original)"
                  />
                </div>
              </template>
            </UTable>
          </div>
          <div class="flex flex-col gap-2 p-3 pt-0 lg:hidden">
            <div
              v-for="p in k.rows.slice(0, 60)"
              :key="p.nama"
              class="flex items-center justify-between gap-2 rounded-lg bg-default p-3 shadow-panel"
            >
              <div>
                <b class="text-highlighted">{{ p.nama }}</b>
                <p class="text-sm text-muted">
                  {{ p.utama || 'tanpa vendor' }} · {{ labelCara(String(p.caraBeli || '')) }}
                </p>
                <p class="text-xs text-dimmed">
                  {{ [p.kategori, daftarOf(p, 'area').join('/') || 'Umum', daftarOf(p, 'satuan').join(', '), packOf(p), !bisaUbah && p.aktif === false ? 'Nonaktif' : ''].filter(Boolean).join(' · ') }}
                </p>
                <USwitch
                  v-if="bisaUbah"
                  class="mt-2"
                  :model-value="p.aktif !== false"
                  :loading="gantiAktif === p.nama"
                  :disabled="!!gantiAktif"
                  :label="p.aktif === false ? 'Nonaktif' : 'Aktif'"
                  size="sm"
                  @update:model-value="(v: boolean) => ubahAktif(p, v)"
                />
              </div>
              <div class="flex gap-1">
                <UButton
                  v-if="bisaUbah"
                  icon="i-lucide-pencil"
                  variant="ghost"
                  :aria-label="`Ubah ${p.nama}`"
                  @click="bukaProduk(p)"
                />
                <UButton
                  v-if="bisaUbah"
                  icon="i-lucide-trash-2"
                  variant="ghost"
                  color="error"
                  :aria-label="`Hapus ${p.nama}`"
                  loading-auto
                  @click="hapusP(p)"
                />
              </div>
            </div>
          </div>
        </section>
        <p
          v-if="!kelompokProduk.length"
          class="mt-4 text-sm text-dimmed"
        >
          Tidak ada bahan yang cocok.
        </p>
      </div>

      <div v-if="sub === 'chat'">
        <p
          v-if="!setQ.data.value?.tersedia"
          class="mb-3 rounded-xl border-l-4 border-warning bg-warning/10 p-3 text-sm text-warning"
        >
          Tabel pengaturan belum ada — format yang disimpan belum bisa dimuat server. Isian di bawah hanya draf lokal.
        </p>
        <UFormField label="Format chat per item">
          <UTextarea
            v-model="tplItem"
            :rows="8"
            placeholder="Halo {vendor}, … {item} : {qty} {unit} …"
          />
        </UFormField>
        <UFormField
          label="Format chat gabungan"
          class="mt-3"
        >
          <UTextarea
            v-model="tplGabung"
            :rows="8"
            placeholder="Halo {vendor}, … {items_list} …"
          />
        </UFormField>
        <UButton
          v-if="bisaUbah"
          label="Simpan format"
          class="mt-3"
          :loading="simpanTpl"
          @click="simpanTemplate"
        />
      </div>
    </AppPanel>

    <ResponsiveSheet
      v-model:open="sheetVendor"
      :title="vendorEdit ? 'Ubah vendor' : 'Tambah vendor baru'"
      :description="vendorEdit?.nama"
      lebar="sedang"
    >
      <div class="flex flex-col gap-6">
        <section>
          <AppSectionTitle title="Identitas" />
          <div class="grid gap-4 sm:grid-cols-2">
            <UFormField label="Nama vendor">
              <UInput
                v-model="fv.nama"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Nomor WhatsApp">
              <UInput
                v-model="fv.whatsapp"
                inputmode="numeric"
                placeholder="62…"
                class="w-full"
                @update:model-value="(v: string) => { fv.whatsapp = hanyaDigit(v) }"
              />
            </UFormField>
          </div>
        </section>

        <section>
          <AppSectionTitle title="Pembayaran" />
          <div class="grid gap-4 sm:grid-cols-2">
            <UFormField
              label="Nama penerima (persis seperti di buku rekening)"
              class="sm:col-span-2"
            >
              <UInput
                v-model="fv.penerima"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Bank">
              <USelect
                v-model="fv.bank"
                :items="BANK"
                placeholder="Pilih bank"
                class="w-full"
              />
            </UFormField>
            <UFormField label="No. rekening">
              <UInput
                v-model="fv.norek"
                inputmode="numeric"
                class="w-full num"
                @update:model-value="(v: string) => { fv.norek = hanyaDigit(v) }"
              />
            </UFormField>
          </div>
        </section>

        <section>
          <AppSectionTitle title="Jadwal" />
          <UFormField label="Hari tutup">
            <div class="grid grid-cols-2 gap-2 rounded-panel bg-muted p-3 sm:grid-cols-4">
              <UCheckbox
                v-for="(h, i) in HARI"
                :id="`cb-database-844-${String(h).replace(/\s+/g, '-')}`"
                :key="h"
                :model-value="fv.tutupHari.includes(i)"
                :label="h"
                @update:model-value="fv.tutupHari = $event ? [...fv.tutupHari, i] : fv.tutupHari.filter(x => x !== i)"
              />
            </div>
          </UFormField>
          <UCheckbox
            v-model="fv.perluJadwalJemput"
            label="Barang tidak bisa dijemput di hari yang sama"
            class="mt-3"
          />
        </section>
      </div>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton
            label="Batal"
            variant="outline"
            @click="sheetVendor = false"
          />
          <UButton
            v-if="bisaUbah"
            label="Simpan"
            :loading="simpanVendor"
            @click="simpanV"
          />
        </div>
      </template>
    </ResponsiveSheet>

    <ResponsiveSheet
      v-model:open="sheetProduk"
      title="Atur distribusi produk"
      :description="produkEdit?.nama ?? 'Bahan baku baru'"
      :lebar="true"
    >
      <div class="flex flex-col gap-6">
        <section>
          <AppSectionTitle title="Identitas" />
          <div class="flex flex-col gap-4">
            <UFormField label="Nama bahan baku">
              <UInput
                v-model="fp.nama"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Sumber barang">
              <AppPilihan
                v-model="fp.sumber"
                name="produk-sumber"
                class="max-sm:!grid-flow-row max-sm:grid-cols-2"
                :options="[
                  { value: 'vendor', label: 'Beli dari vendor' },
                  { value: 'ck', label: 'Central Kitchen' },
                  { value: 'both', label: 'Vendor & CK' },
                  { value: 'bar', label: 'Vendor & Gudang Bar' },
                ]"
              />
              <!-- Old `:1276-1286`: 'bar' is the 'both' of the second warehouse. -->
              <p class="mt-1 text-xs text-muted">
                <b>Vendor &amp; CK</b> = dibeli ke vendor, disimpan di Central Kitchen.
                <b>Vendor &amp; Gudang Bar</b> = sama, tapi disimpan di Gudang Bar dan diminta tim bar.
              </p>
            </UFormField>
            <UCheckbox
              v-model="fp.aktif"
              label="Bahan ini masih dipakai"
            />
          </div>
        </section>

        <section>
          <AppSectionTitle title="Satuan" />
          <div class="grid gap-4 sm:grid-cols-2">
            <template v-if="gudang">
              <UFormField label="Satuan simpan stok gudang">
                <USelect
                  v-model="fp.packSatuan"
                  :items="opsiPackSatuan"
                  placeholder="Pilih satuan"
                  class="w-full"
                />
                <p class="mt-1 text-xs text-muted">
                  Satuan yang dipakai menyimpan saldo stok barang ini (mis. Gram, ML, Pcs).
                </p>
              </UFormField>
              <UFormField label="Bentuk simpanan">
                <AppPilihan
                  v-model="fp.dipack"
                  name="produk-dipack"
                  :options="[
                    { value: true, label: 'Dipack', disabled: simpanPerPack },
                    { value: false, label: 'Curah / Eceran' },
                  ]"
                />
                <div
                  v-if="fp.dipack"
                  class="mt-2 flex items-center gap-2"
                >
                  <span class="shrink-0 text-sm font-semibold text-highlighted">1 Pack =</span>
                  <AppAngka
                    :model-value="fp.packIsi || ''"
                    :desimal="3"
                    placeholder="500"
                    aria-label="Isi satu pack"
                    class="w-32 num"
                    @update:model-value="(v: string) => { fp.packIsi = Number(v) || 0 }"
                  />
                  <span class="text-sm text-muted">{{ fp.packSatuan }}</span>
                </div>
                <p class="mt-1 text-xs text-muted">
                  <b>Dipack</b> = diambil dari gudang dalam pack utuh. <b>Curah</b> = ditakar bebas dalam satuan simpan.
                </p>
              </UFormField>
            </template>
            <UFormField
              v-if="fp.sumber !== 'ck'"
              label="Satuan terkecil (untuk ukuran satuan)"
            >
              <USelect
                v-model="fp.satuanDasar"
                :items="SATUAN_TERSEDIA"
                placeholder="Pilih satuan"
                class="w-full"
              />
            </UFormField>
            <UFormField
              v-if="fp.sumber === 'ck' || fp.sumber === 'both' || fp.sumber === 'bar'"
              label="Satuan Tampilan Stok"
            >
              <USelect
                :model-value="fp.satuanTampil || KOSONG"
                :items="opsiTampil"
                class="w-full"
                @update:model-value="fp.satuanTampil = dariKosong($event)"
              />
              <p class="mt-1 text-xs text-muted">
                Otomatis mengikuti bentuk simpanan; pilih satuan bila saldo harus selalu tampil dalam satuan itu.
              </p>
            </UFormField>
            <UFormField
              v-if="fp.sumber === 'ck'"
              label="Disimpan di"
            >
              <AppPilihan
                v-model="fp.diOutlet"
                name="produk-outlet"
                :options="[{ value: false, label: 'CK saja' }, { value: true, label: 'CK & outlet' }]"
              />
            </UFormField>
            <UFormField
              label="Satuan bahan ini"
              class="sm:col-span-2"
            >
              <div class="grid grid-cols-3 gap-2 rounded-panel bg-muted p-3 sm:grid-cols-5">
                <UCheckbox
                  v-for="s in SATUAN_TERSEDIA"
                  :id="`cb-database-963-${String(s).replace(/\s+/g, '-')}`"
                  :key="s"
                  :model-value="fp.satuan.includes(s)"
                  :label="s"
                  @update:model-value="fp.satuan = $event ? [...fp.satuan, s] : fp.satuan.filter(x => x !== s)"
                />
              </div>
            </UFormField>
          </div>
          <div
            v-if="barisUkuran.length"
            class="mt-4 rounded-panel bg-muted p-3"
          >
            <p class="text-sm font-semibold text-highlighted">
              Ukuran satuan besar
            </p>
            <p class="mb-3 mt-0.5 text-xs text-muted">
              Isi berapa banyak dalam satu satuan besar, boleh memakai satuan lain (mis. 1 Botol = 1000 ML, 1 Dus = 24 Botol). Kosongkan kalau satuannya tidak dipakai.
            </p>
            <div class="flex flex-col gap-2">
              <div
                v-for="b in barisUkuran"
                :key="b.unit"
                class="flex flex-wrap items-center gap-2"
              >
                <span class="w-24 shrink-0 text-sm font-semibold text-highlighted">1 {{ b.unit }} =</span>
                <span
                  v-if="b.otomatis !== null"
                  class="text-sm text-muted"
                >
                  <span class="num">{{ b.otomatis }}</span> {{ dasarUkuran }} (otomatis)
                </span>
                <template v-else>
                  <AppAngka
                    :model-value="ukuranN[b.unit] || ''"
                    :desimal="3"
                    placeholder="0"
                    :aria-label="`Isi satu ${b.unit}`"
                    class="w-28 num"
                    @update:model-value="(v: string) => setUkuran(b.unit, v)"
                  />
                  <USelect
                    :model-value="ukuranRef[b.unit] || dasarUkuran"
                    :items="opsiRef(b.unit)"
                    :aria-label="`Satuan isi ${b.unit}`"
                    class="w-28"
                    @update:model-value="(v: string) => setRef(b.unit, v)"
                  />
                  <span
                    v-if="setaraDasar(b.unit)"
                    class="text-xs text-muted num"
                  >{{ setaraDasar(b.unit) }}</span>
                </template>
              </div>
            </div>
          </div>
        </section>

        <section>
          <AppSectionTitle title="Vendor & cara beli" />
          <div class="grid gap-4 sm:grid-cols-2">
            <UFormField label="Vendor utama">
              <USelect
                v-model="fp.utama"
                :items="namaVendorSemua"
                placeholder="Tanpa vendor"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Cara beli">
              <USelect
                v-model="fp.caraBeli"
                :items="[
                  { value: 'antar', label: 'Diantar vendor' },
                  { value: 'online', label: 'Online' },
                  { value: 'jemput', label: 'Jemput' },
                ]"
                class="w-full"
              />
            </UFormField>
            <UFormField
              label="Vendor alternatif / cadangan"
              class="sm:col-span-2"
            >
              <UInput
                v-model="cariCadangan"
                type="search"
                icon="i-lucide-search"
                placeholder="Cari vendor…"
                class="w-full"
              />
              <p
                v-if="fp.cadangan.length"
                class="mt-2 text-xs text-muted"
              >
                Dipilih ({{ fp.cadangan.length }}): <b class="text-highlighted">{{ fp.cadangan.join(', ') }}</b>
              </p>
              <div class="mt-2 grid max-h-48 grid-cols-1 gap-2 overflow-y-auto rounded-panel bg-muted p-3 sm:grid-cols-3">
                <UCheckbox
                  v-for="n in cadanganTampil"
                  :id="`cb-database-951-${String(n).replace(/\s+/g, '-')}`"
                  :key="n"
                  :model-value="fp.cadangan.includes(n)"
                  :label="n"
                  @update:model-value="fp.cadangan = $event ? [...fp.cadangan, n] : fp.cadangan.filter(x => x !== n)"
                />
                <p
                  v-if="!cadanganTampil.length"
                  class="text-sm text-muted"
                >
                  Tidak ada vendor yang cocok.
                </p>
              </div>
            </UFormField>
          </div>
        </section>

        <section>
          <AppSectionTitle title="Daily SO" />
          <div class="grid gap-4 sm:grid-cols-2">
            <UFormField label="Kategori">
              <UInput
                v-model="fp.kategori"
                list="stock-db-kategori"
                class="w-full"
              />
              <datalist id="stock-db-kategori">
                <option
                  v-for="k in KATEGORI"
                  :key="k"
                  :value="k"
                />
              </datalist>
            </UFormField>
            <UFormField label="Area (kosong = umum)">
              <div class="flex flex-wrap gap-4 rounded-panel bg-muted px-3 py-2">
                <UCheckbox
                  v-for="a in AREA"
                  :id="`cb-database-988-${String(a).replace(/\s+/g, '-')}`"
                  :key="a"
                  :model-value="fp.area.includes(a)"
                  :label="a"
                  @update:model-value="fp.area = $event ? [...fp.area, a] : fp.area.filter(x => x !== a)"
                />
              </div>
            </UFormField>
          </div>
        </section>
      </div>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton
            label="Batal"
            variant="outline"
            @click="sheetProduk = false"
          />
          <UButton
            v-if="bisaUbah"
            label="Simpan"
            :loading="simpanProduk"
            @click="simpanP"
          />
        </div>
      </template>
    </ResponsiveSheet>
  </AppPage>
</template>
