<!--
  Stock › HPP › Daftar Resep (old `deploy/stock/hpp/index.html:216`, JUDUL resep `:833`).

  Tabs Menu Jadi · Base & Olahan · Prasmanan (from `seksi`, T-17), separate
  pager per tab, Excel/CSV export + import, "Cetak resep" (StockCetakResep: pick
  recipes, A4 11pt cards, print / save as PDF).
  COGS = portion cost / selling price; the price is always for ONE yield (F.4).
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { ResepHppTulis } from '~/composables/useStock'
import {
  createRecipe,
  deleteRecipe,
  hppSettings,
  getHppIngredients,
  getProducts,
  hppRecipes,
  hppResepHalaman,
  importRecipes,
  patchRecipe,
  petaVendorDibeli,
  setResepDibeli,
  useVendorStock,
} from '~/composables/useStock'
import { apiErrorMessage } from '~/composables/useApi'
import { bacaBerkasTabel } from '~/utils/xlsx-baca'
import { barisBerkolom } from '~/utils/stock-impor'
import { persen, rupiah } from '~/utils/format'
import {
  biayaBaris,
  buatKonteks,
  csvResep,
  kategoriResep,
  modalMenu,
  seksiTanpaPras,
  SET_DEFAULT,
  satuanSekeluarga,
  type KonteksHpp,
} from '~/utils/stock-hpp'
import { unduhCsvStock } from '~/utils/stock-catat'
import { tulisAngka } from '~/utils/angka'
import { tanganiKonflik } from '~/utils/versi'

definePageMeta({ access: ['hpp'] })

const toast = useToast()

// --- list: ONLY the open page comes from the API -----------------------------------
// `GET /stock/hpp/recipes?page=&per_page=&tab=…` answers the page already costed
// (modal, per unit, COGS: StockHppCosting, the same rules as utils/stock-hpp),
// with the stat-card and chip counts. Sorting by a cost sorts the whole list there.
const tab = ref<'dish' | 'base' | 'pras'>('dish')
const jenisTab = ref<'semua' | 'food' | 'drink'>('semua')
const statusTab = ref<'semua' | 'aktif' | 'nonaktif'>('semua')
const cari = ref('')
const cariTunda = ref('')
let tundaCari: ReturnType<typeof setTimeout> | undefined
watch(cari, (v) => {
  clearTimeout(tundaCari)
  tundaCari = setTimeout(() => {
    cariTunda.value = v.trim()
  }, 300)
})

// Columns of the old Daftar Resep (owner request, Nov 2026), without Kode POS.
const kolom: TableColumn<ResepHppTulis>[] = [
  { accessorKey: 'nama', header: 'Nama' },
  { accessorKey: 'jenis', header: 'Jenis' },
  { accessorKey: 'seksi', header: 'Seksi' },
  { accessorKey: 'yield_qty', header: 'Yield' },
  { id: 'bahan', header: 'Bahan', meta: { class: { th: 'text-right', td: 'text-right' } } },
  { id: 'modal', header: 'Modal', meta: { class: { th: 'text-right', td: 'text-right' } } },
  { id: 'perunit', header: 'Per unit', meta: { class: { th: 'text-right', td: 'text-right' } } },
  { accessorKey: 'harga_baru', header: 'Harga jual', meta: { class: { th: 'text-right', td: 'text-right' } } },
  { id: 'cogs', header: 'COGS%' },
  { accessorKey: 'aktif', header: 'Aktif' },
  { id: 'aksi', header: '' },
]

const pg = useHalamanServer('hpp-resep-hal', p => hppResepHalaman({
  ...p,
  tab: tab.value,
  jenis: jenisTab.value,
  status: statusTab.value,
  q: cariTunda.value,
}), {
  kolom,
  urutKunci: { bahan: 'bahan', modal: 'modal', perunit: 'perunit', cogs: 'cogs' },
  pantau: [tab, jenisTab, statusTab, cariTunda],
})
const tampil = computed(() => pg.rows.value as ResepHppTulis[])
const ringkas = computed(() => pg.data.value?.ringkas ?? null)
const jumlah = computed(() => pg.data.value?.jumlah ?? null)
const hitungOf = (r: ResepHppTulis) => pg.data.value?.hitung?.[String(r.id)]
const modalOf = (r: ResepHppTulis) => hitungOf(r)?.modal ?? 0
const perUnitOf = (r: ResepHppTulis) => hitungOf(r)?.perunit ?? 0
const cogs = (r: ResepHppTulis) => hitungOf(r)?.cogs ?? null
const nBahan = (r: ResepHppTulis) => hitungOf(r)?.bahan ?? (r.bahan ?? []).filter(b => (b.nama || '').trim()).length
const aktifOf = (r: ResepHppTulis) => r.aktif !== 0 && r.aktif !== false
const versiHal = computed(() => pg.data.value?.versions ?? {})

const angkaChip = (n?: number) => (n == null ? '' : ` (${n})`)
const opsiJenis = computed(() => [
  { value: 'semua' as const, label: `Semua${angkaChip(jumlah.value?.jenis.semua)}` },
  { value: 'food' as const, label: `Makanan${angkaChip(jumlah.value?.jenis.food)}`, icon: 'i-lucide-utensils' },
  { value: 'drink' as const, label: `Minuman${angkaChip(jumlah.value?.jenis.drink)}`, icon: 'i-lucide-cup-soda' },
])
const opsiStatus = computed(() => [
  { value: 'semua' as const, label: `Semua status${angkaChip(jumlah.value?.status.semua)}` },
  { value: 'aktif' as const, label: `Aktif${angkaChip(jumlah.value?.status.aktif)}`, icon: 'i-lucide-circle-check' },
  { value: 'nonaktif' as const, label: `Nonaktif${angkaChip(jumlah.value?.status.nonaktif)}`, icon: 'i-lucide-circle-pause' },
])

// --- editor masters: loaded the first time the editor opens, not with the list ----
// Name pickers, unit choices and the live cost while typing need every
// ingredient, recipe and Purchasing product; the list itself does not.
const masterQ = useAsyncData('hpp-resep-master', async () => {
  const [resep, bahan, setelan, produk] = await Promise.all([hppRecipes(), getHppIngredients(), hppSettings(), getProducts()])
  return { resep, bahan: bahan.rows, setelan: setelan.data, produk: produk.rows }
}, { immediate: false, default: () => null })
const masterMemuat = computed(() => masterQ.status.value === 'pending')
function muatMaster() {
  if (!masterQ.data.value && masterQ.status.value !== 'pending') return masterQ.refresh()
}
const semuaResep = computed(() => masterQ.data.value?.resep.rows ?? [])
const semuaBahan = computed(() => masterQ.data.value?.bahan ?? [])
/** Fresh list read + drop the editor masters so the next edit re-reads them. */
async function muatUlang() {
  masterQ.data.value = null
  clearNuxtData('hpp-bahan')
  await pg.refresh()
}

/**
 * Recipe line names are picked from Bahan & Harga (or from the recipes when the
 * line is "Dari resep"); typing a new name is still allowed. Picking fills the
 * unit when the line has none yet.
 */
const namaBahanPilih = computed(() => [...new Set(semuaBahan.value.map(b => String(b.nama ?? '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id')))
const namaResepPilih = computed(() => [...new Set(semuaResep.value.map(r => String(r.nama ?? '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id')))
/**
 * Unit choices for a recipe line: the units ticked for that ingredient in
 * Database & Vendor plus its HPP unit; a "Dari resep" line offers the recipe's
 * yield unit. The line's current unit stays listed.
 */
const produkPeta = computed(() => new Map((masterQ.data.value?.produk ?? []).map(p => [String(p.nama ?? '').trim().toLowerCase(), p])))
// Name → row maps, built once per load.
const bahanPeta = computed(() => new Map(semuaBahan.value.map(b => [String(b.nama ?? '').trim().toLowerCase(), b])))
const resepPeta = computed(() => new Map(semuaResep.value.map(x => [String(x.nama ?? '').trim().toLowerCase(), x])))
function opsiSatuanBaris(b: { nama: string, satuan: string, ref: string }): string[] {
  const hasil: string[] = []
  const tambah = (x: unknown) => {
    const u = String(x ?? '').trim()
    if (u && !hasil.some(y => y.toLowerCase() === u.toLowerCase())) hasil.push(u)
  }
  const kunci = b.nama.trim().toLowerCase()
  if (b.ref === 'resep') {
    tambah(resepPeta.value.get(kunci)?.yield_unit)
  }
  else {
    const h = bahanPeta.value.get(kunci)
    const produk = String(h?.produk ?? '').trim()
    const p = (produk && produk !== '-' ? produkPeta.value.get(produk.toLowerCase()) : undefined) ?? produkPeta.value.get(kunci)
    tambah(h?.satuan)
    tambah(p?.satuanDasar)
    ;((p?.satuan as string[] | undefined) ?? []).forEach(tambah)
  }
  tambah(b.satuan)
  // Kg ↔ Gram, Liter ↔ ML always listed together.
  ;[...hasil].forEach(u => satuanSekeluarga(u).forEach(tambah))
  return hasil
}
function pilihNamaBaris(b: { nama: string, satuan: string, ref: string }, nama: string) {
  b.nama = nama
  if (b.satuan.trim()) return
  const kunci = nama.trim().toLowerCase()
  if (b.ref === 'resep') {
    const r = resepPeta.value.get(kunci)
    if (r?.yield_unit) b.satuan = String(r.yield_unit)
  }
  else {
    const x = bahanPeta.value.get(kunci)
    if (x?.satuan) b.satuan = String(x.satuan)
  }
}
/** The list page's versions win: it is the fresher read of the rows shown. */
const versiResep = computed(() => ({ ...(masterQ.data.value?.resep.versions ?? {}), ...versiHal.value }))
const set = computed(() => ({ ...SET_DEFAULT, ...(masterQ.data.value?.setelan ?? {}) }))

// Cetak resep (owner request, Dec 2026): pick recipes, print / save as PDF on A4 at 11pt.
const cetakBuka = ref(false)
const cetakAwal = ref<string[]>([])
function bukaCetak(r?: ResepHppTulis) {
  cetakAwal.value = r?.id ? [String(r.id)] : []
  muatMaster()
  cetakBuka.value = true
}

// Database & Vendor unit sizes let a recipe line in Pcs/Dus convert to the HPP unit.
const ctx = computed<KonteksHpp>(() => buatKonteks(
  semuaBahan.value.map(b => ({
    nama: String(b.nama ?? ''),
    satuan: String(b.satuan ?? ''),
    qty_beli: Number(b.qty_beli ?? 0),
    harga_beli: Number(b.harga_beli ?? 0),
    produk: String(b.produk ?? ''),
    sisi_harga: String(b.sisi_harga ?? ''),
  })),
  semuaResep.value.map(r => ({
    id: String(r.id ?? ''),
    nama: String(r.nama ?? ''),
    jenis: String(r.jenis ?? ''),
    tipe: String(r.tipe ?? ''),
    seksi: String(r.seksi ?? ''),
    yield_qty: Number(r.yield_qty ?? 1),
    yield_unit: String(r.yield_unit ?? ''),
    harga_baru: Number(r.harga_baru ?? 0),
    modal_manual: Number(r.modal_manual ?? 0),
    bahan: (r.bahan ?? []).map(b => ({ nama: b.nama, qty: Number(b.qty ?? 0), satuan: b.satuan, ref: b.ref, catatan: b.catatan })),
  })),
  (masterQ.data.value?.produk ?? []).map(p => ({
    nama: String(p.nama ?? ''),
    satuanDasar: String((p as unknown as Record<string, unknown>).satuanDasar ?? ''),
    isi: ((p as unknown as Record<string, unknown>).isi ?? {}) as Record<string, number>,
  })),
))

/** Flip Aktif straight from the list (partial PATCH, only `aktif` changes). */
const mengubahAktif = ref<string | null>(null)
async function ubahAktif(r: ResepHppTulis, aktif: boolean) {
  const id = String(r.id)
  mengubahAktif.value = id
  try {
    await patchRecipe(id, { aktif: aktif ? 1 : 0 }, versiResep.value[id])
    await muatUlang()
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => muatUlang()))) toast.add({ title: 'Gagal mengubah status', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    mengubahAktif.value = null
  }
}

// --- Prasmanan bought from a vendor (owner, Dec 2026) -----------------------------
// Bolu, Kue Sus, Nona Manis… are bought, not cooked. The switch lives on the
// Prasmanan tab; an event's Menu Final then offers them to Monitor Order.
// Its vendor (from the Purchasing vendor database) is what Monitor Order ›
// Event picks for it; Purchasing can still choose another per order.
const dibeliQ = useAsyncData('hpp-pras-dibeli', async () => {
  const s = (await hppSettings()).data
  return { ids: s.prasmananDibeli ?? [], vendor: petaVendorDibeli(s.prasmananVendor) }
}, { default: () => ({ ids: [] as string[], vendor: {} as Record<string, string> }) })
const dibeliKah = (r: ResepHppTulis) => dibeliQ.data.value.ids.includes(String(r.id))
const vendorDibeli = (r: ResepHppTulis) => dibeliQ.data.value.vendor[String(r.id)] ?? ''
const vendorQ = useVendorStock()
const opsiVendor = computed(() => [...new Set((vendorQ.data.value?.rows ?? []).map(v => v.nama).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id')))
const mengubahDibeli = ref<string | null>(null)
async function ubahDibeli(r: ResepHppTulis, dibeli: boolean, vendor?: string) {
  const id = String(r.id)
  mengubahDibeli.value = id
  try {
    const h = await setResepDibeli(id, dibeli, vendor)
    dibeliQ.data.value = { ids: h.prasmananDibeli, vendor: h.prasmananVendor }
    toast.add({
      title: vendor !== undefined
        ? (vendor ? `Vendor ${r.nama}: ${vendor}` : `Vendor ${r.nama} dikosongkan`)
        : (dibeli ? `${r.nama} ditandai dibeli` : `${r.nama} ditandai dibuat sendiri`),
      color: 'success',
    })
  }
  catch (e) {
    toast.add({ title: 'Gagal mengubah sumber menu', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    mengubahDibeli.value = null
  }
}

// --- editor -----------------------------------------------------------------------
const sheet = ref(false)
const editing = ref<ResepHppTulis | null>(null)
const f = ref({
  nama: '', jenis: 'food', tipe: 'dish', seksi: '', kode: '',
  yield_qty: 1, yield_unit: 'Porsi', harga_baru: 0, modal_manual: 0, aktif: true, catatan: '',
  bahan: [] as { nama: string, qty: number, satuan: string, ref: string, catatan: string }[],
})
/**
 * Live cost while typing (old editor, owner Dec 2026): a subtotal on every line
 * and the recipe's cost under the list — spare only on finished menus.
 */
const formHitung = computed(() => ({
  id: String(editing.value?.id ?? ''),
  nama: f.value.nama,
  jenis: f.value.jenis,
  tipe: f.value.tipe,
  seksi: f.value.seksi,
  yield_qty: Number(f.value.yield_qty) || 1,
  yield_unit: f.value.yield_unit,
  harga_baru: Number(f.value.harga_baru) || 0,
  modal_manual: 0,
  bahan: f.value.bahan.filter(b => b.nama.trim()).map(b => ({ nama: b.nama.trim(), qty: Number(b.qty) || 0, satuan: b.satuan, ref: b.ref, catatan: b.catatan })),
}))
function subtotalBaris(b: { nama: string, qty: number, satuan: string, ref: string, catatan: string }) {
  if (!b.nama.trim()) return null
  return biayaBaris(ctx.value, { nama: b.nama.trim(), qty: Number(b.qty) || 0, satuan: b.satuan, ref: b.ref, catatan: b.catatan }, f.value.jenis)
}
/**
 * Per editor line, computed once per change: unit choices and subtotal. The
 * template used to call opsiSatuanBaris once and subtotalBaris up to five times
 * per line on every render, so picking a name or unit lagged on long recipes.
 */
const infoBaris = computed(() => f.value.bahan.map(b => ({ opsi: opsiSatuanBaris(b), sub: subtotalBaris(b) })))
const formModal = computed(() => modalMenu(ctx.value, formHitung.value, set.value.buffer))
const formCogs = computed(() => {
  const jual = Number(f.value.harga_baru) || 0
  const per = formModal.value.total / (Number(f.value.yield_qty) || 1)
  return jual > 0 ? per / jual : null
})
const rpDesimal = (n: number) => `Rp${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(n)}`
function bukaTambah() {
  editing.value = null
  void muatMaster()
  f.value = { nama: '', jenis: 'food', tipe: tab.value === 'base' ? 'base' : 'dish', seksi: tab.value === 'pras' ? 'PRASMANAN' : '', kode: '', yield_qty: 1, yield_unit: 'Porsi', harga_baru: 0, modal_manual: 0, aktif: true, catatan: '', bahan: [{ nama: '', qty: 1, satuan: '', ref: 'bahan', catatan: '' }] }
  sheet.value = true
}
/** `?buka=<id>`: opened from "Dipakai di resep" on Bahan & Harga — straight into that recipe's editor. */
const route = useRoute()
watch(() => [route.query.buka, semuaResep.value.length] as const, ([id]) => {
  if (!id) return
  void muatMaster()
  const r = semuaResep.value.find(x => String(x.id) === String(id))
  if (!r) return
  bukaUbah(r)
  navigateTo({ query: { ...route.query, buka: undefined } }, { replace: true })
}, { immediate: true })

function bukaUbah(r: ResepHppTulis) {
  void muatMaster()
  editing.value = r
  f.value = {
    nama: String(r.nama ?? ''),
    jenis: String(r.jenis ?? 'food'),
    tipe: String(r.tipe ?? 'dish'),
    seksi: String(r.seksi ?? ''),
    kode: String(r.kode ?? ''),
    yield_qty: Number(r.yield_qty ?? 1),
    yield_unit: String(r.yield_unit ?? ''),
    harga_baru: Number(r.harga_baru ?? 0),
    modal_manual: Number(r.modal_manual ?? 0),
    aktif: r.aktif !== 0 && r.aktif !== false,
    catatan: String(r.catatan ?? ''),
    bahan: (r.bahan ?? []).map(b => ({ nama: b.nama || '', qty: Number(b.qty ?? 0), satuan: b.satuan || '', ref: b.ref || 'bahan', catatan: b.catatan || '' })),
  }
  if (!f.value.bahan.length) f.value.bahan = [{ nama: '', qty: 1, satuan: '', ref: 'bahan', catatan: '' }]
  sheet.value = true
}
const menyimpan = ref(false)
/** Recipes with a "Dari resep" line pointing at this name (other than the one being edited). */
function pemakaiResep(nama: string) {
  const k = nama.trim().toLowerCase()
  return semuaResep.value.filter(r => String(r.id) !== String(editing.value?.id)
    && (r.bahan ?? []).some(b => b.ref === 'resep' && String(b.nama ?? '').trim().toLowerCase() === k))
}
async function simpan() {
  if (!f.value.nama.trim()) {
    toast.add({ title: 'Nama resep wajib diisi', color: 'warning' })
    return
  }
  if (!masterQ.data.value) await masterQ.refresh()
  // Renaming a recipe that other recipes use "Dari resep" (by name): say so, then carry them along.
  const namaLama = String(editing.value?.nama ?? '').trim()
  const namaBaru = f.value.nama.trim()
  const ganti = !!editing.value && !!namaLama && namaLama.toLowerCase() !== namaBaru.toLowerCase()
  const pemakai = ganti ? pemakaiResep(namaLama) : []
  if (pemakai.length && !await konfirm({
    judul: 'Ganti nama resep?',
    isi: `"${namaLama}" dipakai di ${pemakai.length} resep lain (${pemakai.slice(0, 3).map(r => r.nama).join(', ')}${pemakai.length > 3 ? ', …' : ''}). Baris di resep-resep itu ikut diganti menjadi "${namaBaru}".`,
  })) return
  menyimpan.value = true
  try {
    const body: Record<string, unknown> = {
      nama: namaBaru,
      jenis: f.value.jenis,
      tipe: f.value.tipe,
      seksi: f.value.seksi.trim(),
      kode: f.value.kode.trim().toUpperCase(),
      yield_qty: Number(f.value.yield_qty) || 1,
      yield_unit: f.value.yield_unit,
      harga_baru: Number(f.value.harga_baru) || 0,
      modal_manual: Number(f.value.modal_manual) || 0,
      aktif: f.value.aktif ? 1 : 0,
      catatan: f.value.catatan.trim(),
      bahan: f.value.bahan.filter(b => b.nama.trim() || b.catatan.trim()).map(b => ({
        nama: b.nama.trim() || undefined,
        qty: Number(b.qty) || 0,
        satuan: b.satuan.trim(),
        ref: b.ref === 'resep' ? 'resep' : undefined,
        catatan: b.catatan.trim() || undefined,
      })),
    }
    if (editing.value?.id != null) {
      await patchRecipe(String(editing.value.id), body, versiResep.value[String(editing.value.id)])
      let gagal = 0
      for (const r of pemakai) {
        try {
          await patchRecipe(String(r.id), {
            bahan: (r.bahan ?? []).map(b => (b.ref === 'resep' && String(b.nama ?? '').trim().toLowerCase() === namaLama.toLowerCase() ? { ...b, nama: namaBaru } : b)),
          }, versiResep.value[String(r.id)])
        }
        catch {
          gagal++
        }
      }
      if (gagal) toast.add({ title: `${gagal} resep pemakai belum ikut berganti nama`, description: `Ganti baris "${namaLama}" di resep itu secara manual.`, color: 'warning' })
    }
    else {
      await createRecipe(body as { nama: string })
    }
    sheet.value = false
    await muatUlang()
    toast.add({ title: 'Resep tersimpan', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => muatUlang()))) toast.add({ title: 'Gagal menyimpan', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    menyimpan.value = false
  }
}
async function hapus(r: ResepHppTulis) {
  if (!await konfirm({ judul: 'Hapus resep?', isi: `Resep "${String((r as { nama?: string }).nama ?? r.id)}" dihapus. Tidak bisa dibatalkan.` })) return
  try {
    await deleteRecipe(String(r.id), versiResep.value[String(r.id)])
    await muatUlang()
    toast.add({ title: 'Resep dihapus', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => muatUlang()))) toast.add({ title: 'Gagal menghapus', description: apiErrorMessage(e), color: 'error' })
  }
}
// --- import / export ----------------------------------------------------------------
/** The export is the one place that needs every recipe of the tab, so it reads them on click. */
const mengunduh = ref(false)
async function unduhCsv() {
  mengunduh.value = true
  let semua: ResepHppTulis[]
  try {
    semua = (await hppRecipes()).rows
  }
  catch (e) {
    toast.add({ title: 'Gagal mengunduh', description: apiErrorMessage(e), color: 'error' })
    return
  }
  finally {
    mengunduh.value = false
  }
  const q = cari.value.trim().toLowerCase()
  const saring = semua.filter(r => kategoriResep({ nama: String(r.nama), tipe: String(r.tipe), seksi: String(r.seksi) }) === tab.value
    && (!q || [r.nama, r.seksi].some(v => String(v ?? '').toLowerCase().includes(q)))
    && (jenisTab.value === 'semua' || String(r.jenis ?? 'food') === jenisTab.value)
    && (statusTab.value === 'semua' || aktifOf(r) === (statusTab.value === 'aktif')))
    .sort((a, b) => String(a.nama ?? '').localeCompare(String(b.nama ?? ''), 'id'))
  unduhCsvStock(
    `resep-${tab.value}.csv`,
    csvResep(saring.map(r => ({
      nama: String(r.nama ?? ''),
      jenis: String(r.jenis ?? ''),
      tipe: String(r.tipe ?? ''),
      seksi: String(r.seksi ?? ''),
      kode: String(r.kode ?? ''),
      yield_qty: Number(r.yield_qty ?? 0),
      yield_unit: String(r.yield_unit ?? ''),
      harga_baru: Number(r.harga_baru ?? 0),
      modal_manual: Number(r.modal_manual ?? 0),
      aktif: r.aktif,
      bahan: (r.bahan ?? []).map(b => ({ nama: b.nama, qty: Number(b.qty ?? 0), satuan: b.satuan, ref: b.ref, catatan: b.catatan })),
    }))),
  )
}
const imporSibuk = ref(false)
async function impor(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  imporSibuk.value = true
  try {
    const tb = await bacaBerkasTabel(file)
    // Letter-keyed rows -> header-keyed rows (the header is the first row).
    const rows = barisBerkolom(tb)
    // One spreadsheet row = one ingredient line; the recipe columns repeat on
    // the first line of each recipe (F.8). Group by recipe name + kind.
    const grup = new Map<string, Record<string, unknown> & { bahan: Record<string, unknown>[] }>()
    let kunci = ''
    for (const r of rows) {
      const nm = String(r.Nama || r.nama || '').trim()
      if (nm) {
        kunci = `${r.Jenis || r.jenis || 'food'}|${nm}`
        if (!grup.has(kunci)) {
          const ambilResep = (k: string): string => String(r[k] ?? '').trim()
          const det: Record<string, unknown> & { bahan: Record<string, unknown>[] } = {
            nama: nm,
            jenis: String(r.Jenis || r.jenis || 'food'),
            tipe: String(r.Tipe || r.tipe || 'dish'),
            seksi: String(r.Seksi || r.seksi || ''),
            kode: String(r.Kode || r.kode || ''),
            bahan: [],
          }
          // The export repeats the recipe columns on the first line, so a
          // re-uploaded export restores them (unset cells keep the default).
          if (ambilResep('Yield') !== '') det.yield_qty = Number(ambilResep('Yield')) || 1
          if (ambilResep('Satuan yield') !== '') det.yield_unit = ambilResep('Satuan yield')
          if (ambilResep('Harga jual') !== '') det.harga_baru = Number(ambilResep('Harga jual')) || 0
          if (ambilResep('Modal manual') !== '') det.modal_manual = Number(ambilResep('Modal manual')) || 0
          if (ambilResep('Aktif') !== '') det.aktif = Number(ambilResep('Aktif')) ? 1 : 0
          grup.set(kunci, det)
        }
      }
      const g = grup.get(kunci)
      if (!g) continue
      const bn = String(r.Bahan || r.bahan || '').trim()
      const ct = String(r['Catatan baris'] || r.catatan || '').trim()
      if (bn || ct) {
        g.bahan.push({ nama: bn || undefined, qty: Number(r.Qty || r.qty || 0), satuan: String(r.Satuan || r.satuan || ''), ref: String(r.Ref || r.ref || ''), catatan: ct || undefined })
      }
    }
    const hasil = await importRecipes([...grup.values()])
    await muatUlang()
    toast.add({ title: 'Impor selesai', description: `${hasil.baru} baru, ${hasil.diubah} diubah, ${hasil.lewat} lewat.`, color: 'success' })
  }
  catch (err) {
    toast.add({ title: 'Impor gagal', description: apiErrorMessage(err), color: 'error' })
  }
  finally {
    imporSibuk.value = false
    ;(e.target as HTMLInputElement).value = ''
  }
}
</script>

<template>
  <AppPage
    title="Daftar Resep"
    description="Semua resep base & menu jadi berikut modalnya"
  >
    <template #actions>
      <UButton
        label="Tambah resep"
        icon="i-lucide-plus"
        @click="bukaTambah"
      />
      <UButton
        label="Unduh CSV"
        icon="i-lucide-download"
        variant="outline"
        :loading="mengunduh"
        @click="unduhCsv"
      />
      <UButton
        label="Cetak resep"
        icon="i-lucide-printer"
        variant="outline"
        @click="bukaCetak()"
      />
      <UButton
        label="Impor"
        icon="i-lucide-upload"
        variant="outline"
        :loading="imporSibuk"
        @click="($refs.imporResep as HTMLInputElement)?.click()"
      />
      <input
        ref="imporResep"
        type="file"
        accept=".xlsx,.xls,.csv"
        class="hidden"
        @change="impor"
      >
    </template>

    <AppStatGrid>
      <AppStat
        label="Menu jadi"
        :value="ringkas ? String(ringkas.dish) : '…'"
        satuan="resep"
        icon="i-lucide-utensils"
        tone="gold"
      />
      <AppStat
        label="Base & olahan"
        :value="ringkas ? String(ringkas.base) : '…'"
        satuan="resep"
        icon="i-lucide-cooking-pot"
        tone="info"
      />
      <AppStat
        label="Prasmanan"
        :value="ringkas ? String(ringkas.pras) : '…'"
        satuan="resep"
        icon="i-lucide-concierge-bell"
        tone="vip"
      />
    </AppStatGrid>

    <AppPanel title="Resep">
      <template #head>
        <div class="flex flex-wrap items-center gap-2">
          <AppSeg
            v-model="tab"
            :options="[
              { value: 'dish', label: 'Menu jadi' },
              { value: 'base', label: 'Base & olahan' },
              { value: 'pras', label: 'Prasmanan' },
            ]"
          />
          <UInput
            v-model="cari"
            type="search"
            placeholder="Cari nama resep atau seksi…"
            icon="i-lucide-search"
          />
        </div>
      </template>
      <div class="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <AppChips
          v-model="jenisTab"
          :options="opsiJenis"
        />
        <span
          class="hidden h-5 border-l border-default sm:block"
          aria-hidden="true"
        />
        <AppChips
          v-model="statusTab"
          :options="opsiStatus"
        />
      </div>
      <div class="hidden lg:block">
        <AppTabel
          :halaman="false"
          :columns="kolom"
          :data="tampil"
          :loading="pg.pending.value"
          @urut-kolom="pg.tangkap"
        >
          <template #nama-cell="{ row }">
            <b class="text-highlighted">{{ row.original.nama }}</b>
            <USwitch
              v-if="tab === 'pras'"
              :model-value="dibeliKah(row.original)"
              label="Dibeli dari vendor"
              :loading="mengubahDibeli === String(row.original.id)"
              size="xs"
              class="mt-1"
              @update:model-value="ubahDibeli(row.original, !!$event)"
            />
            <UInputMenu
              v-if="tab === 'pras' && dibeliKah(row.original)"
              :model-value="vendorDibeli(row.original)"
              :items="opsiVendor"
              placeholder="Pilih vendor"
              size="xs"
              icon="i-lucide-store"
              class="mt-1 block w-56"
              :disabled="mengubahDibeli === String(row.original.id)"
              :aria-label="`Vendor ${row.original.nama}`"
              @click.stop
              @update:model-value="ubahDibeli(row.original, true, String($event ?? ''))"
            />
          </template>
          <template #jenis-cell="{ row }">
            <AppStatus
              :color="String(row.original.jenis) === 'drink' ? 'info' : 'vip'"
              size="sm"
            >
              {{ String(row.original.jenis) === 'drink' ? 'Minuman' : 'Makanan' }}
            </AppStatus>
          </template>
          <template #seksi-cell="{ row }">
            <span class="text-muted">{{ row.original.seksi ? seksiTanpaPras(String(row.original.seksi)) : '—' }}</span>
          </template>
          <template #yield_qty-cell="{ row }">
            <span class="whitespace-nowrap">{{ tulisAngka(row.original.yield_qty ?? 0, 3) }} {{ row.original.yield_unit || '' }}</span>
          </template>
          <template #bahan-cell="{ row }">
            <span class="num">{{ nBahan(row.original) }}</span>
          </template>
          <template #harga_baru-cell="{ row }">
            <span class="num whitespace-nowrap">{{ Number(row.original.harga_baru ?? 0) > 0 ? rupiah(Number(row.original.harga_baru)) : '—' }}</span>
          </template>
          <template #modal-cell="{ row }">
            <span class="num whitespace-nowrap">{{ rupiah(Math.round(modalOf(row.original))) }}</span>
          </template>
          <template #perunit-cell="{ row }">
            <span class="num whitespace-nowrap">{{ rupiah(Math.round(perUnitOf(row.original))) }}</span>
          </template>
          <template #aktif-cell="{ row }">
            <USwitch
              :model-value="aktifOf(row.original)"
              :label="aktifOf(row.original) ? 'Aktif' : 'Nonaktif'"
              :loading="mengubahAktif === String(row.original.id)"
              size="sm"
              @update:model-value="ubahAktif(row.original, !!$event)"
            />
          </template>
          <template #cogs-cell="{ row }">
            <span
              v-if="cogs(row.original) == null"
              class="text-sm text-dimmed"
            >belum ada harga</span>
            <AppStatus
              v-else
              :color="cogs(row.original)! <= 0.25 ? 'success' : cogs(row.original)! <= 0.33 ? 'warning' : 'error'"
              size="sm"
            >
              {{ persen(cogs(row.original), 1) }}
            </AppStatus>
          </template>
          <template #aksi-cell="{ row }">
            <div class="flex justify-end gap-1">
              <UButton
                icon="i-lucide-printer"
                variant="ghost"
                size="sm"
                :aria-label="`Cetak ${row.original.nama}`"
                @click="bukaCetak(row.original)"
              />
              <UButton
                icon="i-lucide-pencil"
                variant="ghost"
                size="sm"
                :aria-label="`Ubah ${row.original.nama}`"
                @click="bukaUbah(row.original)"
              />
              <UButton
                icon="i-lucide-trash-2"
                variant="ghost"
                size="sm"
                color="error"
                :aria-label="`Hapus ${row.original.nama}`"
                loading-auto
                @click="hapus(row.original)"
              />
            </div>
          </template>
        </AppTabel>
      </div>
      <div class="flex flex-col gap-2 lg:hidden">
        <div
          v-for="r in tampil"
          :key="String(r.id)"
          class="rounded-xl border border-default p-3"
        >
          <div class="flex items-center justify-between gap-2">
            <b class="text-highlighted">{{ r.nama }}</b>
            <span
              v-if="cogs(r) == null"
              class="text-sm text-dimmed"
            >belum ada harga</span>
            <AppStatus
              v-else
              :color="cogs(r)! <= 0.25 ? 'success' : cogs(r)! <= 0.33 ? 'warning' : 'error'"
              size="sm"
            >
              {{ persen(cogs(r), 1) }}
            </AppStatus>
          </div>
          <p class="mt-1 text-sm text-muted">
            {{ String(r.jenis) === 'drink' ? 'Minuman' : 'Makanan' }}{{ r.seksi ? ` · ${seksiTanpaPras(String(r.seksi))}` : '' }} · {{ nBahan(r) }} bahan
          </p>
          <USwitch
            v-if="tab === 'pras'"
            :model-value="dibeliKah(r)"
            label="Dibeli dari vendor"
            :loading="mengubahDibeli === String(r.id)"
            size="sm"
            class="mt-1"
            @update:model-value="ubahDibeli(r, !!$event)"
          />
          <UInputMenu
            v-if="tab === 'pras' && dibeliKah(r)"
            :model-value="vendorDibeli(r)"
            :items="opsiVendor"
            placeholder="Pilih vendor"
            icon="i-lucide-store"
            class="mt-1 w-full"
            :disabled="mengubahDibeli === String(r.id)"
            :aria-label="`Vendor ${r.nama}`"
            @click.stop
            @update:model-value="ubahDibeli(r, true, String($event ?? ''))"
          />
          <p class="text-sm text-muted">
            Modal {{ rupiah(Math.round(modalOf(r))) }} · Harga jual {{ Number(r.harga_baru ?? 0) > 0 ? rupiah(Number(r.harga_baru)) : '—' }}
          </p>
          <div class="mt-2 flex items-center gap-1">
            <USwitch
              :model-value="aktifOf(r)"
              :label="aktifOf(r) ? 'Aktif' : 'Nonaktif'"
              :loading="mengubahAktif === String(r.id)"
              size="sm"
              class="mr-auto"
              @update:model-value="ubahAktif(r, !!$event)"
            />
            <UButton
              icon="i-lucide-printer"
              variant="ghost"
              size="sm"
              :aria-label="`Cetak ${r.nama}`"
              @click="bukaCetak(r)"
            />
            <UButton
              icon="i-lucide-pencil"
              variant="ghost"
              size="sm"
              :aria-label="`Ubah ${r.nama}`"
              @click="bukaUbah(r)"
            />
            <UButton
              icon="i-lucide-trash-2"
              variant="ghost"
              size="sm"
              color="error"
              :aria-label="`Hapus ${r.nama}`"
              loading-auto
              @click="hapus(r)"
            />
          </div>
        </div>
        <p
          v-if="!tampil.length"
          class="text-sm text-dimmed"
        >
          Tidak ada resep di tab ini.
        </p>
      </div>
      <AppPager
        v-model:page="pg.hal.value"
        v-model:per="pg.per.value"
        :total="pg.total.value"
        satuan="resep"
      />
    </AppPanel>

    <ResponsiveSheet
      v-model:open="sheet"
      :title="editing ? 'Ubah resep' : 'Tambah resep'"
      :description="masterMemuat ? 'Memuat daftar bahan & resep…' : editing ? String(editing.nama ?? '') : undefined"
      :lebar="true"
    >
      <div class="flex flex-col gap-6">
        <section>
          <AppSectionTitle title="Identitas" />
          <div class="grid gap-4 sm:grid-cols-2">
            <UFormField
              label="Nama resep"
              class="sm:col-span-2"
            >
              <UInput
                v-model="f.nama"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Jenis">
              <USelect
                v-model="f.jenis"
                :items="[{ value: 'food', label: 'Makanan' }, { value: 'drink', label: 'Minuman' }]"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Tipe">
              <USelect
                v-model="f.tipe"
                :items="[{ value: 'dish', label: 'Menu jadi' }, { value: 'base', label: 'Base & olahan' }]"
                class="w-full"
              />
            </UFormField>
            <!-- Kode POS is no longer shown (owner request, Nov 2026); the stored value rides along unchanged. -->
            <UFormField
              label="Seksi (PRASMANAN… = prasmanan)"
              class="sm:col-span-2"
            >
              <UInput
                v-model="f.seksi"
                placeholder="Mis. Dapur / PRASMANAN Pagi"
                class="w-full"
              />
            </UFormField>
          </div>
        </section>

        <section>
          <AppSectionTitle title="Hasil & harga" />
          <div class="grid gap-4 sm:grid-cols-4">
            <UFormField label="Yield">
              <AppAngka
                :model-value="f.yield_qty"
                :desimal="6"
                class="w-full num"
                @update:model-value="(v: string) => { f.yield_qty = Number(v) || 0 }"
              />
            </UFormField>
            <UFormField label="Satuan yield">
              <UInput
                v-model="f.yield_unit"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Harga jual">
              <AppNominal
                :model-value="f.harga_baru"
                class="w-full num"
                @update:model-value="(v: string) => { f.harga_baru = Number(v) || 0 }"
              />
            </UFormField>
            <UFormField label="Modal ketikan tangan">
              <AppNominal
                :model-value="f.modal_manual"
                class="w-full num"
                @update:model-value="(v: string) => { f.modal_manual = Number(v) || 0 }"
              />
            </UFormField>
          </div>
          <UCheckbox
            v-model="f.aktif"
            label="Resep aktif"
            class="mt-3"
          />
        </section>

        <section>
          <AppSectionTitle :title="`Baris bahan (${f.bahan.length})`" />
          <div class="flex flex-col gap-2">
            <div
              v-for="(b, i) in f.bahan"
              :key="i"
              class="grid grid-cols-2 gap-2 rounded-panel bg-muted p-3 lg:grid-cols-[2fr_1.4fr_0.9fr_0.9fr_1.1fr_1fr_auto]"
            >
              <UFormField label="Nama">
                <UInputMenu
                  :model-value="b.nama || undefined"
                  :items="b.ref === 'resep' ? namaResepPilih : namaBahanPilih"
                  create-item
                  :placeholder="b.ref === 'resep' ? 'Pilih resep base' : 'Pilih bahan'"
                  class="w-full"
                  @update:model-value="(v: unknown) => pilihNamaBaris(b, String(v ?? ''))"
                  @create="(v: string) => pilihNamaBaris(b, v)"
                />
              </UFormField>
              <UFormField label="Catatan tahap">
                <UInput
                  v-model="b.catatan"
                  placeholder="Kosongkan bila bahan"
                  class="w-full"
                />
              </UFormField>
              <UFormField label="Qty">
                <AppAngka
                  :model-value="b.qty"
                  :desimal="6"
                  class="w-full num"
                  @update:model-value="(v: string) => { b.qty = Number(v) || 0 }"
                />
              </UFormField>
              <UFormField label="Satuan">
                <UInputMenu
                  :model-value="b.satuan || undefined"
                  :items="infoBaris[i]?.opsi ?? []"
                  create-item
                  placeholder="Pilih"
                  class="w-full"
                  @update:model-value="(v: unknown) => { b.satuan = String(v ?? '') }"
                  @create="(v: string) => { b.satuan = v }"
                />
              </UFormField>
              <UFormField label="Dari resep?">
                <USelect
                  v-model="b.ref"
                  :items="[{ value: 'bahan', label: 'Dari bahan' }, { value: 'resep', label: 'Dari resep' }]"
                  class="w-full"
                />
              </UFormField>
              <div class="flex flex-col justify-end">
                <span class="mb-1 text-xs text-muted">Subtotal</span>
                <span
                  class="num flex h-8 items-center text-sm"
                  :class="infoBaris[i]?.sub?.hilang ? 'text-error' : infoBaris[i]?.sub?.campur ? 'text-warning' : 'text-highlighted'"
                  :title="infoBaris[i]?.sub?.hilang ? 'Belum ada harga / bahan tidak ditemukan' : infoBaris[i]?.sub?.campur ? 'Satuan tidak bisa dikonversi' : undefined"
                >
                  {{ infoBaris[i]?.sub ? (infoBaris[i]!.sub!.hilang ? 'Belum ada harga' : rpDesimal(infoBaris[i]!.sub!.biaya)) : '—' }}
                </span>
              </div>
              <div class="flex items-end justify-end">
                <UButton
                  icon="i-lucide-trash-2"
                  variant="ghost"
                  color="error"
                  aria-label="Hapus baris"
                  @click="f.bahan.splice(i, 1)"
                />
              </div>
            </div>
          </div>
          <UButton
            label="Tambah baris"
            icon="i-lucide-plus"
            variant="outline"
            class="mt-3"
            @click="f.bahan.push({ nama: '', qty: 1, satuan: '', ref: 'bahan', catatan: '' })"
          />
          <p class="mt-3 rounded-panel bg-muted p-3 text-sm text-toned">
            <template v-if="formModal.rate > 0">
              Modal bahan <b class="num">{{ rupiah(formModal.bahan) }}</b>
              + spare {{ persen(formModal.rate) }} <b class="num">{{ rupiah(formModal.spare) }}</b>
              → Modal <b class="num text-highlighted">{{ rupiah(formModal.total) }}</b>
            </template>
            <template v-else>
              Modal <b class="num text-highlighted">{{ rupiah(formModal.total) }}</b>
            </template>
            · per {{ f.yield_unit || 'porsi' }} <b class="num">{{ rpDesimal(formModal.total / (Number(f.yield_qty) || 1)) }}</b>
            <template v-if="formCogs !== null">
              · harga jual <b class="num">{{ rupiah(Number(f.harga_baru)) }}</b> → COGS <b class="num text-highlighted">{{ persen(formCogs) }}</b>
            </template>
          </p>
        </section>
      </div>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton
            label="Batal"
            variant="outline"
            @click="sheet = false"
          />
          <UButton
            label="Simpan"
            :loading="menyimpan || masterMemuat"
            @click="simpan"
          />
        </div>
      </template>
    </ResponsiveSheet>

    <StockCetakResep
      v-model:open="cetakBuka"
      :resep="semuaResep"
      :ctx="ctx"
      :buffer="set.buffer"
      :memuat="masterMemuat"
      :awal="cetakAwal"
    />
  </AppPage>
</template>
