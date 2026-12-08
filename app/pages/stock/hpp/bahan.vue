<!--
  Stock › HPP › Bahan & Harga (old `deploy/stock/hpp/index.html:220`, JUDUL bahan `:834`).

  "Harga beli tiap bahan — sumber semua angka modal di modul ini." Price side
  (`sisi_harga`), shadow flags, and the tidy-up actions: merge, pull from
  Purchasing, align names, remove shadows. Imports never delete or rename (F.9).
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { BahanHpp } from '~/utils/pohon-resep'
import {
  createIngredient,
  deleteIngredient,
  useBahanHpp,
  hppIngredientsHalaman,
  hppRapikanBahan,
  importIngredients,
  mergeIngredients,
  patchIngredient,
  useProdukStock,
} from '~/composables/useStock'
import { apiErrorMessage } from '~/composables/useApi'
import { bacaBerkasTabel } from '~/utils/xlsx-baca'
import { barisBerkolom } from '~/utils/stock-impor'
import { angka, persen, rupiah } from '~/utils/format'
import { SET_DEFAULT, satuanSekeluarga, biayaBaris, buatKonteks, dipakaiOleh, low, modalMenu, numHpp, per1, sisiHarga } from '~/utils/stock-hpp'
import { ckKeDasar, unduhCsvStock } from '~/utils/stock-catat'
import { tanganiKonflik, type Versi } from '~/utils/versi'

definePageMeta({ access: ['hpp'] })

const toast = useToast()

const bahanQ = useBahanHpp()
const resepQ = useAsyncData('hpp-bahan-resep', () => import('~/composables/useStock').then(m => m.getHppRecipes()), {
  default: () => ({ rows: [], versions: {} as Record<string, Versi> }),
})
const cari = ref('')
/** Every ingredient (stats + CSV export); the shared, cached master read. */
const semua = computed(() => bahanQ.data.value?.rows ?? [])
const semuaCocok = computed(() => {
  const q = cari.value.trim().toLowerCase()
  return q ? semua.value.filter(b => [b.nama, b.vendor, b.kategori].some(v => String(v ?? '').toLowerCase().includes(q))) : semua.value
})

// --- table: paged on the server (`GET /stock/hpp/ingredients?page=&per_page=`) ---
const cariTunda = ref('')
let tundaCari: ReturnType<typeof setTimeout> | undefined
watch(cari, (v) => {
  clearTimeout(tundaCari)
  tundaCari = setTimeout(() => {
    cariTunda.value = v.trim()
  }, 300)
})
const hal = ref(1)
const perHal = ref(25)
const halQ = useAsyncData('hpp-bahan-hal', () => hppIngredientsHalaman({ q: cariTunda.value || undefined, page: hal.value, perPage: perHal.value }), {
  watch: [cariTunda, hal, perHal],
  default: () => ({ rows: [] as BahanHpp[], total: 0, page: 1, versions: {} as Record<string, Versi> }),
})
const halRows = computed(() => halQ.data.value?.rows ?? [])
const halTotal = computed(() => halQ.data.value?.total ?? 0)
watch([cariTunda, perHal], () => {
  hal.value = 1
})
watch(() => halQ.data.value?.page, (p) => {
  if (p && p !== hal.value) hal.value = p
})
// The page's versions win: it is the fresher read of the rows being edited.
/**
 * One source of truth with Purchasing (owner, Dec 2026): name, category and
 * vendor of a linked ingredient are edited only in Database Bahan Baku; HPP
 * shows them from there and edits the price fields only.
 */
const produkQ = useProdukStock()
const produkPeta = computed(() => new Map((produkQ.data.value?.rows ?? []).map(p => [low(p.nama), p])))
/** Pair by `produk` first, then by the same name; `produk` "-" (old "no pair" mark) falls back to the name too. */
function pasanganOf(b: { nama?: unknown, produk?: unknown }) {
  const produk = String(b.produk ?? '').trim()
  return (produk && produk !== '-' ? produkPeta.value.get(low(produk)) : undefined)
    ?? produkPeta.value.get(low(String(b.nama ?? ''))) ?? null
}
const kategoriOf = (b: BahanHpp) => String(pasanganOf(b)?.kategori || b.kategori || '')
const vendorOf = (b: BahanHpp) => String(pasanganOf(b)?.utama || b.vendor || '')
/** The note the server stamps on rows it creates from Purchasing; shown as a "Harga belum diisi" label instead. */
const CATATAN_OTOMATIS = 'Dibuat otomatis dari Purchasing'
const tanpaHarga = (b: BahanHpp) => !(Number(b.harga_beli ?? 0) > 0)

/** "Tanpa harga" filter: the full list is already loaded, so it pages on the client. */
const hanyaTanpaHarga = ref(false)
const kosongCocok = computed(() => semuaCocok.value.filter(tanpaHarga))
watch(hanyaTanpaHarga, () => {
  hal.value = 1
})
const barisTabel = computed(() => hanyaTanpaHarga.value
  ? kosongCocok.value.slice((hal.value - 1) * perHal.value, hal.value * perHal.value)
  : halRows.value)
const totalTabel = computed(() => (hanyaTanpaHarga.value ? kosongCocok.value.length : halTotal.value))

const versi = computed(() => ({ ...(bahanQ.data.value?.versions ?? {}), ...(halQ.data.value?.versions ?? {}) }))
const muatUlang = () => Promise.all([bahanQ.refresh(), halQ.refresh()])

const setQ = useAsyncData('hpp-bahan-set', () => import('~/composables/useStock').then(m => m.hppSettings()), {
  default: () => ({ data: SET_DEFAULT, versi: undefined }),
})
/** Full costing context (prices + recipe lines), the same build as Resep, for "Dipakai di resep". */
const resepHitung = computed(() => (resepQ.data.value?.rows ?? []).map(r => ({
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
})))
// Database & Vendor unit sizes (produkQ) let a recipe line in Pcs/Dus convert to the HPP unit.
const ctx = computed(() => buatKonteks(
  semua.value.map(b => ({
    nama: String(b.nama ?? ''),
    satuan: String(b.satuan ?? ''),
    qty_beli: Number(b.qty_beli ?? 0),
    harga_beli: Number(b.harga_beli ?? 0),
    produk: String(b.produk ?? ''),
    sisi_harga: String(b.sisi_harga ?? ''),
  })),
  resepHitung.value,
  (produkQ.data.value?.rows ?? []).map(p => ({
    nama: String(p.nama ?? ''),
    satuanDasar: String((p as unknown as Record<string, unknown>).satuanDasar ?? ''),
    isi: ((p as unknown as Record<string, unknown>).isi ?? {}) as Record<string, number>,
  })),
))
const sisiOf = (nama: string) => sisiHarga(ctx.value, { nama }) || '—'
const dipakai = (nama: string) => dipakaiOleh(
  (resepQ.data.value?.rows ?? []).map(r => ({ nama: String(r.nama ?? ''), bahan: (r.bahan ?? []).map(b => ({ nama: b.nama })) })),
  nama,
).length

/**
 * "Dipakai di resep" (old lihatPakai, hpp/index.html:1700, owner Dec 2026): the
 * recipes using this ingredient, its amount there, what it adds to that recipe
 * and its share of the recipe's cost — biggest share first, since those move
 * most when the price changes.
 */
const pakaiNama = ref('')
const pakaiBuka = computed({
  get: () => !!pakaiNama.value,
  set: (v) => {
    if (!v) pakaiNama.value = ''
  },
})
const pakaiBahan = computed(() => ctx.value.PB.get(low(pakaiNama.value)) ?? null)
const pakaiDaftar = computed(() => {
  const nama = low(pakaiNama.value)
  if (!nama) return []
  const buffer = setQ.data.value?.data?.buffer ?? SET_DEFAULT.buffer
  return resepHitung.value
    .filter(r => r.bahan.some(b => low(b.nama) === nama))
    .map((r) => {
      const baris = r.bahan.filter(b => low(b.nama) === nama)
      const nilai = baris.reduce((s, b) => s + biayaBaris(ctx.value, b, r.jenis).biaya, 0)
      const modal = modalMenu(ctx.value, r, buffer).total
      return {
        r,
        qty: baris.reduce((s, b) => s + numHpp(b.qty), 0),
        sat: baris[0]?.satuan || pakaiBahan.value?.satuan || '',
        viaResep: baris[0]?.ref === 'resep',
        nilai,
        porsi: modal > 0 ? nilai / modal : 0,
      }
    })
    .sort((a, b) => b.nilai - a.nilai)
})
const tulisTakaran = (n: number) => String(Number(n.toFixed(3))).replace('.', ',')
function ubahHargaDariPakai() {
  const b = semua.value.find(x => low(x.nama) === low(pakaiNama.value))
  pakaiNama.value = ''
  if (b) bukaUbah(b)
}

const kolom: TableColumn<BahanHpp>[] = [
  { accessorKey: 'nama', header: 'Bahan' },
  { accessorKey: 'harga_beli', header: 'Harga beli' },
  { accessorKey: 'per1', header: 'Per 1' },
  { accessorKey: 'vendor', header: 'Vendor' },
  { accessorKey: 'kategori', header: 'Kategori' },
  { accessorKey: 'sisi_harga', header: 'Sisi' },
  { id: 'dipakai', header: 'Dipakai' },
  { id: 'aksi', header: '' },
]

// --- editor -----------------------------------------------------------------------
const sheet = ref(false)
const editing = ref<BahanHpp | null>(null)
const pasanganEdit = computed(() => (editing.value ? pasanganOf(editing.value) : null))
/**
 * Satuan & qty beli of a linked ingredient are picked, not typed (owner, Dec 2026):
 * satuan from the units ticked in Database & Vendor, qty from its unit sizes —
 * "1 Dus = 24.000 ML" offers 24000 when satuan beli is ML. The stored values
 * stay in the lists so opening and saving never changes them by itself.
 */
const infoPasangan = computed(() => {
  const p = pasanganEdit.value
  return p ? { satuanDasar: String(p.satuanDasar ?? ''), isi: (p.isi as Record<string, number> | undefined) ?? {}, packIsi: Number(p.packIsi) || 0 } : null
})
const satuanPasangan = computed(() => {
  const p = pasanganEdit.value
  if (!p) return [] as string[]
  const daftar: string[] = []
  const tambah = (x: unknown) => {
    const u = String(x ?? '').trim()
    if (u && !daftar.some(y => low(y) === low(u))) daftar.push(u)
  }
  tambah(p.satuanDasar)
  ;((p.satuan as string[] | undefined) ?? []).forEach(tambah)
  tambah(f.value.satuan)
  // Kg ↔ Gram, Liter ↔ ML always listed together.
  ;[...daftar].forEach(u => satuanSekeluarga(u).forEach(tambah))
  return daftar
})
/** How many `satuan` one `unit` holds, through the base unit; null when not convertible. */
function isiDalam(unit: string, satuan: string): number | null {
  const info = infoPasangan.value
  const a = ckKeDasar(1, unit, info)
  const b = ckKeDasar(1, satuan, info)
  return a && b ? a / b : null
}
/** Up to 4 decimals, Indonesian style (0,15 · 24.000) — sizes like 1 Pcs = 0,15 Kg must not round to 0. */
const tulisN = (n: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 4 }).format(n)
/**
 * "1 Dus = 24 Botol = 24.000 ML": each unit written down to the smallest unit
 * set in Database & Vendor, through the next packaging unit that fits it a
 * whole number of times. Written in HPP's own unit before (owner, Dec 2026:
 * Virgin Oil kept in Botol showed "1 ML = 0,002 Botol", "1 Liter = 2 Botol").
 * A measure unit (Kg, Liter) goes straight to the base: "1 Liter = 1.000 ML".
 */
function rantaiOf(u: string): string {
  const dasar = infoPasangan.value?.satuanDasar.trim() || f.value.satuan.trim()
  const total = isiDalam(u, dasar)
  if (!total || low(u) === low(dasar)) return `1 ${u}`
  let tengah = ''
  if (!satuanSekeluarga(u).length) {
    let best = 1
    for (const v of satuanPasangan.value) {
      if (low(v) === low(u) || low(v) === low(dasar) || satuanSekeluarga(v).length) continue
      const nv = isiDalam(v, dasar)
      if (nv && nv > best && nv < total && Math.abs(total / nv - Math.round(total / nv)) < 1e-9) {
        best = nv
        tengah = ` = ${tulisN(total / nv)} ${v}`
      }
    }
  }
  return `1 ${u}${tengah} = ${tulisN(total)} ${dasar}`
}
const rantaiUkuran = computed(() => satuanPasangan.value
  .filter(u => low(u) !== low(infoPasangan.value?.satuanDasar.trim() || f.value.satuan.trim()) && isiDalam(u, f.value.satuan.trim()))
  .sort((x, y) => (isiDalam(x, f.value.satuan) ?? 0) - (isiDalam(y, f.value.satuan) ?? 0))
  .map(rantaiOf))
/**
 * "Beli per" (owner, Dec 2026): pick the bought unit (Botol, Dus…) and the qty
 * follows from Database & Vendor's sizes. HPP's own unit stays as it is, so the
 * recipes keep costing the same way.
 */
const opsiBeliPer = computed(() => {
  const sat = f.value.satuan.trim()
  const hasil = satuanPasangan.value
    .filter(u => isiDalam(u, sat))
    .map(u => ({ value: u, label: rantaiOf(u) }))
  if (!beliPerTebak.value && Number(f.value.qty_beli) > 0) hasil.push({ value: TERSIMPAN, label: `${tulisN(Number(f.value.qty_beli) || 0)} ${sat} (tersimpan)` })
  return hasil
})
const TERSIMPAN = '__tersimpan'
/** The unit whose size equals the stored qty, if any. */
const beliPerTebak = computed(() => {
  const q = Number(f.value.qty_beli) || 0
  return satuanPasangan.value.find(u => Math.abs((isiDalam(u, f.value.satuan.trim()) ?? -1) - q) < 1e-6) ?? ''
})
const beliPerKini = computed(() => beliPerTebak.value || (Number(f.value.qty_beli) > 0 ? TERSIMPAN : undefined))
function pilihBeliPer(u: string) {
  if (u === TERSIMPAN) return
  const n = isiDalam(u, f.value.satuan.trim())
  if (n) f.value.qty_beli = Number(n.toFixed(6))
}
const f = ref({ nama: '', satuan: '', qty_beli: 0, harga_beli: 0, vendor: '', produk: '', kategori: '', catatan: '', sisi_harga: 'auto', di_purchasing: true })
function bukaTambah() {
  editing.value = null
  f.value = { nama: '', satuan: '', qty_beli: 0, harga_beli: 0, vendor: '', produk: '', kategori: '', catatan: '', sisi_harga: 'auto', di_purchasing: true }
  sheet.value = true
}
function bukaUbah(b: BahanHpp) {
  editing.value = b
  f.value = {
    nama: String(b.nama ?? ''),
    satuan: String(b.satuan ?? ''),
    qty_beli: Number(b.qty_beli ?? 0),
    harga_beli: Number(b.harga_beli ?? 0),
    vendor: vendorOf(b),
    produk: String(b.produk ?? ''),
    kategori: kategoriOf(b),
    catatan: String(b.catatan ?? '').startsWith(CATATAN_OTOMATIS) ? '' : String(b.catatan ?? ''),
    sisi_harga: String(b.sisi_harga ?? '') || 'auto',
    di_purchasing: Boolean(b.di_purchasing ?? true),
  }
  sheet.value = true
}
const menyimpan = ref(false)
async function simpan() {
  if (!f.value.nama.trim()) {
    toast.add({ title: 'Nama bahan wajib diisi', color: 'warning' })
    return
  }
  menyimpan.value = true
  try {
    // Editing sends the stored identity back as it was: only the price fields change here.
    const asal = editing.value
    const body = asal
      ? {
          nama: String(asal.nama ?? ''),
          // Linked: picked from Database & Vendor's units; unlinked: kept as stored.
          satuan: pasanganEdit.value ? f.value.satuan.trim() : String(asal.satuan ?? ''),
          qty_beli: pasanganEdit.value ? Number(f.value.qty_beli) || 0 : Number(asal.qty_beli ?? 0),
          harga_beli: Number(f.value.harga_beli) || 0,
          vendor: String(asal.vendor ?? ''),
          produk: String(asal.produk ?? ''),
          kategori: String(asal.kategori ?? ''),
          catatan: String(asal.catatan ?? '').startsWith(CATATAN_OTOMATIS) ? '' : String(asal.catatan ?? ''),
          sisi_harga: f.value.sisi_harga === 'auto' ? '' : f.value.sisi_harga,
          di_purchasing: Boolean(asal.di_purchasing ?? true),
        }
      : {
          nama: f.value.nama.trim(),
          satuan: f.value.satuan.trim(),
          qty_beli: Number(f.value.qty_beli) || 0,
          harga_beli: Number(f.value.harga_beli) || 0,
          vendor: f.value.vendor.trim(),
          produk: f.value.produk.trim(),
          kategori: f.value.kategori.trim(),
          catatan: f.value.catatan.trim(),
          sisi_harga: f.value.sisi_harga === 'auto' ? '' : f.value.sisi_harga,
          di_purchasing: f.value.di_purchasing,
        }
    if (asal?.nama) await patchIngredient(String(asal.nama), body, versi.value[String(asal.nama)])
    else await createIngredient(body)
    sheet.value = false
    await muatUlang()
    toast.add({ title: 'Bahan tersimpan', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => muatUlang()))) toast.add({ title: 'Gagal menyimpan', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    menyimpan.value = false
  }
}
async function hapus(b: BahanHpp) {
  const n = dipakai(String(b.nama ?? ''))
  if (n > 0) {
    toast.add({ title: `${n} resep memakai bahan ini`, description: 'Baris resep yang menyebutnya dibiarkan apa adanya — periksa dulu sebelum menghapus.', color: 'warning' })
    return
  }
  if (!await konfirm({ judul: 'Hapus bahan?', isi: `Bahan "${String(b.nama)}" dihapus dari daftar HPP. Tidak bisa dibatalkan.` })) return
  try {
    await deleteIngredient(String(b.nama), versi.value[String(b.nama ?? '')])
    await muatUlang()
    toast.add({ title: 'Bahan dihapus', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => muatUlang()))) toast.add({ title: 'Gagal menghapus', description: apiErrorMessage(e), color: 'error' })
  }
}

// --- tidy-up actions ----------------------------------------------------------------
const rapiSibuk = ref('')
async function rapikan(aksi: 'pull-products' | 'remove-shadows' | 'align-names', label: string) {
  rapiSibuk.value = aksi
  try {
    const r = await hppRapikanBahan(aksi)
    await muatUlang()
    toast.add({ title: label, description: JSON.stringify(r), color: 'success' })
  }
  catch (e) {
    toast.add({ title: 'Gagal', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    rapiSibuk.value = ''
  }
}
const sheetGabung = ref(false)
const gabung = ref({ dari: '', ke: '' })
const menggabung = ref(false)
async function gabungkan() {
  if (!gabung.value.dari.trim() || !gabung.value.ke.trim()) {
    toast.add({ title: 'Isi bahan asal & tujuan', color: 'warning' })
    return
  }
  menggabung.value = true
  try {
    await mergeIngredients(gabung.value.dari.trim(), gabung.value.ke.trim(), versi.value[gabung.value.dari.trim()])
    sheetGabung.value = false
    await muatUlang()
    toast.add({ title: 'Bahan digabungkan', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => muatUlang()))) toast.add({ title: 'Gagal menggabungkan', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    menggabung.value = false
  }
}

// --- import / export ------------------------------------------------------------------
function unduhCsv() {
  const sel = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  unduhCsvStock(
    'bahan.csv',
    ['Nama,Satuan,Qty beli,Harga beli,Vendor,Produk,Kategori,Sisi harga,Catatan',
      ...semuaCocok.value.map(b => [String(b.nama ?? ''), String(b.satuan ?? ''), String(b.qty_beli ?? ''), String(b.harga_beli ?? ''), String(b.vendor ?? ''), String(b.produk ?? ''), String(b.kategori ?? ''), String(b.sisi_harga ?? ''), String(b.catatan ?? '')].map(sel).join(','))].join('\n'),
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
    const rows = barisBerkolom(tb).map(r => ({
      nama: String(r.Nama || r.nama || '').trim(),
      satuan: String(r.Satuan || r.satuan || ''),
      qty_beli: Number(r['Qty beli'] || r.qty_beli || 0),
      harga_beli: Number(r['Harga beli'] || r.harga_beli || 0),
      vendor: String(r.Vendor || r.vendor || ''),
      produk: String(r.Produk || r.produk || ''),
      kategori: String(r.Kategori || r.kategori || ''),
      sisi_harga: String(r['Sisi harga'] || r.sisi_harga || ''),
      catatan: String(r.Catatan || r.catatan || ''),
    })).filter(r => r.nama)
    const hasil = await importIngredients(rows)
    await muatUlang()
    toast.add({ title: 'Impor selesai', description: `${hasil.baru} baru, ${hasil.diubah} diubah, ${hasil.dilewati} dilewati.`, color: 'success' })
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
    title="Bahan & Harga"
    description="Harga beli tiap bahan — sumber semua angka modal di modul ini"
  >
    <template #actions>
      <UButton
        label="Tambah bahan"
        icon="i-lucide-plus"
        @click="bukaTambah"
      />
      <UButton
        label="Unduh CSV"
        icon="i-lucide-download"
        variant="outline"
        @click="unduhCsv"
      />
      <UButton
        label="Impor"
        icon="i-lucide-upload"
        variant="outline"
        :loading="imporSibuk"
        @click="($refs.imporBahan as HTMLInputElement)?.click()"
      />
      <input
        ref="imporBahan"
        type="file"
        accept=".xlsx,.xls,.csv"
        class="hidden"
        @change="impor"
      >
    </template>

    <AppStatGrid>
      <AppStat
        label="Bahan"
        :value="angka(semua.length)"
        satuan="bahan"
        icon="i-lucide-tags"
        tone="gold"
      />
      <AppStat
        label="Tanpa harga"
        :value="String(semua.filter(b => !(Number(b.harga_beli ?? 0) > 0)).length)"
        satuan="bahan"
        icon="i-lucide-alert-circle"
        tone="error"
      />
      <AppStat
        label="Sisi resep"
        :value="String(semua.filter(b => sisiOf(String(b.nama ?? '')) === 'resep').length)"
        satuan="bahan"
        icon="i-lucide-book-open"
        tone="info"
      />
    </AppStatGrid>

    <AppPanel title="Bahan">
      <template #head>
        <UInput
          v-model="cari"
          type="search"
          placeholder="Cari bahan, vendor, kategori…"
          icon="i-lucide-search"
        />
        <UButton
          :label="`Harga belum diisi (${kosongCocok.length})`"
          icon="i-lucide-alert-circle"
          :variant="hanyaTanpaHarga ? 'solid' : 'outline'"
          :color="hanyaTanpaHarga ? 'warning' : 'neutral'"
          @click="hanyaTanpaHarga = !hanyaTanpaHarga"
        />
      </template>
      <div class="hidden lg:block">
        <UTable
          :columns="kolom"
          :data="barisTabel"
          :loading="halQ.status.value === 'pending'"
          :empty="cari ? `Tidak ada bahan yang cocok dengan “${cari}”.` : 'Belum ada bahan.'"
        >
          <template #nama-cell="{ row }">
            <span class="font-medium text-highlighted">{{ row.original.nama }}</span>
            <UBadge
              v-if="tanpaHarga(row.original)"
              label="Harga belum diisi"
              color="warning"
              variant="soft"
              size="sm"
              class="ml-2"
            />
          </template>
          <template #harga_beli-cell="{ row }">
            {{ Number(row.original.harga_beli ?? 0) > 0 ? rupiah(Number(row.original.harga_beli)) : '—' }}
          </template>
          <template #per1-cell="{ row }">
            {{ Number(row.original.qty_beli ?? 0) > 0 ? rupiah(Math.round(Number(row.original.harga_beli ?? 0) / Number(row.original.qty_beli))) : '—' }}
          </template>
          <template #vendor-cell="{ row }">
            {{ vendorOf(row.original) || '—' }}
          </template>
          <template #kategori-cell="{ row }">
            {{ kategoriOf(row.original) || '—' }}
          </template>
          <template #sisi_harga-cell="{ row }">
            {{ sisiOf(String(row.original.nama ?? '')) }}
          </template>
          <template #dipakai-cell="{ row }">
            <UButton
              v-if="dipakai(String(row.original.nama ?? ''))"
              :label="`${dipakai(String(row.original.nama ?? ''))} resep`"
              variant="ghost"
              size="xs"
              title="Lihat resep mana saja yang memakainya"
              @click="pakaiNama = String(row.original.nama ?? '')"
            />
            <span
              v-else
              class="text-dimmed"
            >0</span>
          </template>
          <template #aksi-cell="{ row }">
            <div class="flex justify-end gap-1">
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
        </UTable>
      </div>
      <div class="flex flex-col gap-2 lg:hidden">
        <div
          v-for="b in barisTabel"
          :key="String(b.nama)"
          class="flex items-center justify-between gap-2 rounded-xl border border-default p-3"
        >
          <div>
            <b class="text-highlighted">{{ b.nama }}</b>
            <p class="text-sm text-muted">
              <span
                v-if="tanpaHarga(b)"
                class="font-medium text-warning"
              >Harga belum diisi</span>
              <template v-else>
                {{ rupiah(Number(b.harga_beli)) }}
              </template> · sisi {{ sisiOf(String(b.nama ?? '')) }}
            </p>
            <UButton
              v-if="dipakai(String(b.nama ?? ''))"
              :label="`Dipakai ${dipakai(String(b.nama ?? ''))} resep`"
              variant="link"
              size="xs"
              class="px-0"
              @click="pakaiNama = String(b.nama ?? '')"
            />
          </div>
          <div class="flex gap-1">
            <UButton
              icon="i-lucide-pencil"
              variant="ghost"
              :aria-label="`Ubah ${b.nama}`"
              @click="bukaUbah(b)"
            />
            <UButton
              icon="i-lucide-trash-2"
              variant="ghost"
              color="error"
              :aria-label="`Hapus ${b.nama}`"
              loading-auto
              @click="hapus(b)"
            />
          </div>
        </div>
        <p
          v-if="!barisTabel.length"
          class="text-sm text-dimmed"
        >
          {{ cari ? `Tidak ada bahan yang cocok dengan “${cari}”.` : 'Belum ada bahan.' }}
        </p>
      </div>
      <AppPager
        v-model:page="hal"
        v-model:per="perHal"
        :total="totalTabel"
        satuan="bahan"
      />
    </AppPanel>

    <AppPanel title="Rapikan">
      <div class="flex flex-wrap gap-2">
        <UButton
          label="Tarik bahan dari Purchasing"
          icon="i-lucide-arrow-down-to-line"
          variant="outline"
          :loading="rapiSibuk === 'pull-products'"
          @click="rapikan('pull-products', 'Bahan ditarik')"
        />
        <UButton
          label="Samakan nama dengan Purchasing"
          icon="i-lucide-case-sensitive"
          variant="outline"
          :loading="rapiSibuk === 'align-names'"
          @click="rapikan('align-names', 'Nama disamakan')"
        />
        <UButton
          label="Hapus bahan bayangan"
          icon="i-lucide-ghost"
          variant="outline"
          :loading="rapiSibuk === 'remove-shadows'"
          @click="rapikan('remove-shadows', 'Bayangan dihapus')"
        />
        <UButton
          label="Gabungkan…"
          icon="i-lucide-merge"
          variant="outline"
          @click="sheetGabung = true"
        />
      </div>
      <p class="mt-2 text-sm text-muted">
        Impor tidak pernah menghapus & tidak pernah mengganti nama; baris yang tidak ada di berkas dibiarkan.
      </p>
    </AppPanel>

    <ResponsiveSheet
      v-model:open="pakaiBuka"
      :title="`${pakaiNama} dipakai di ${pakaiDaftar.length} resep`"
      :description="`Harga sekarang ${rupiah(per1(pakaiBahan))} per ${pakaiBahan?.satuan || 'unit'}. Urut menurut seberapa besar bahan ini menyumbang modal resepnya.`"
      lebar="besar"
    >
      <p
        v-if="!pakaiDaftar.length"
        class="text-sm text-muted"
      >
        Belum dipakai resep mana pun.
      </p>
      <div
        v-else
        class="flex flex-col divide-y divide-default"
      >
        <div
          v-for="p in pakaiDaftar"
          :key="p.r.id"
          class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3 sm:grid-cols-[minmax(0,2fr)_auto_auto_auto_auto_auto]"
        >
          <div class="min-w-0">
            <b class="text-highlighted">{{ p.r.nama }}</b>
            <UBadge
              v-if="p.viaResep"
              label="via resep"
              color="info"
              variant="soft"
              size="sm"
              class="ms-1"
            />
            <p class="text-xs uppercase text-muted">
              {{ p.r.seksi }}
            </p>
          </div>
          <UBadge
            :label="p.r.tipe === 'base' ? 'Base' : 'Menu jadi'"
            :color="p.r.tipe === 'base' ? 'info' : 'warning'"
            variant="soft"
            class="justify-self-end sm:justify-self-auto"
          />
          <span class="num text-sm text-toned sm:text-right">{{ tulisTakaran(p.qty) }} {{ p.sat }}</span>
          <span class="num text-sm sm:text-right">{{ rupiah(p.nilai) }}</span>
          <span class="num text-sm font-semibold sm:text-right">{{ p.porsi ? persen(p.porsi) : '—' }}</span>
          <UButton
            label="Ubah resep"
            trailing-icon="i-lucide-arrow-right"
            size="xs"
            class="justify-self-end"
            :to="`/stock/hpp/resep?buka=${encodeURIComponent(p.r.id)}`"
          />
        </div>
      </div>
      <template #footer>
        <div class="flex justify-end gap-2">
          <UButton
            label="Ubah harga bahan ini"
            variant="outline"
            @click="ubahHargaDariPakai"
          />
          <UButton
            label="Tutup"
            variant="ghost"
            @click="pakaiNama = ''"
          />
        </div>
      </template>
    </ResponsiveSheet>

    <ResponsiveSheet
      v-model:open="sheet"
      :title="editing ? 'Ubah bahan' : 'Tambah bahan'"
      :description="editing ? `${editing.nama} · dipakai ${dipakai(String(editing.nama ?? ''))} resep` : undefined"
      lebar="sedang"
    >
      <div class="flex flex-col gap-6">
        <!-- Edit: identity is view-only (owner, Dec 2026) — it lives in Database & Vendor. -->
        <section v-if="editing">
          <AppSectionTitle title="Data bahan" />
          <dl class="grid gap-x-4 gap-y-3 rounded-panel bg-muted p-3 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-xs text-muted">
                Nama bahan
              </dt>
              <dd class="font-medium text-highlighted">
                {{ f.nama }}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted">
                Kategori
              </dt>
              <dd class="text-highlighted">
                {{ f.kategori || '—' }}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted">
                Vendor
              </dt>
              <dd class="text-highlighted">
                {{ f.vendor || '—' }}
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted">
                Di Database Bahan Baku
              </dt>
              <dd class="text-highlighted">
                {{ pasanganEdit ? pasanganEdit.nama : 'Belum terdaftar' }}
              </dd>
            </div>
            <div
              v-if="f.catatan"
              class="sm:col-span-2"
            >
              <dt class="text-xs text-muted">
                Catatan
              </dt>
              <dd class="text-highlighted">
                {{ f.catatan }}
              </dd>
            </div>
          </dl>
          <div class="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>Data bahan & ukuran satuan diubah di Database & Vendor. Di sini pilih beli per apa, lalu isi harganya.</span>
            <UButton
              label="Buka Database & Vendor"
              trailing-icon="i-lucide-arrow-right"
              size="xs"
              variant="outline"
              to="/stock/purchasing/database"
            />
          </div>
        </section>

        <section v-else>
          <AppSectionTitle title="Identitas" />
          <div class="grid gap-4 sm:grid-cols-2">
            <UFormField label="Nama bahan">
              <UInput
                v-model="f.nama"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Kategori">
              <UInput
                v-model="f.kategori"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Vendor">
              <UInput
                v-model="f.vendor"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Pasangan Purchasing">
              <UInput
                v-model="f.produk"
                class="w-full"
              />
            </UFormField>
            <UFormField
              label="Catatan"
              class="sm:col-span-2"
            >
              <UInput
                v-model="f.catatan"
                class="w-full"
              />
            </UFormField>
          </div>
          <UCheckbox
            v-model="f.di_purchasing"
            label="Daftarkan juga di Purchasing"
            class="mt-3"
          />
        </section>

        <section>
          <AppSectionTitle title="Harga" />
          <div class="grid gap-4 sm:grid-cols-3">
            <template v-if="editing && pasanganEdit">
              <UFormField
                label="Beli per"
                class="sm:col-span-2"
              >
                <USelect
                  :model-value="beliPerKini"
                  :items="opsiBeliPer"
                  placeholder="Pilih beli per apa"
                  class="w-full"
                  @update:model-value="pilihBeliPer"
                />
                <p class="mt-1 text-xs text-muted">
                  Qty beli: <b class="num text-highlighted">{{ Number(f.qty_beli) > 0 ? `${tulisN(Number(f.qty_beli))} ${f.satuan}` : 'belum diisi' }}</b> · harga beli di bawah adalah harga untuk jumlah ini.
                </p>
              </UFormField>
              <div
                v-if="rantaiUkuran.length"
                class="rounded-panel bg-muted p-3 text-sm sm:col-span-3"
              >
                <p class="text-xs text-muted">
                  Ukuran satuan (dari Database &amp; Vendor)
                </p>
                <p
                  v-for="r in rantaiUkuran"
                  :key="r"
                  class="num text-highlighted"
                >
                  {{ r }}
                </p>
              </div>
            </template>
            <template v-else-if="editing">
              <div>
                <p class="text-sm font-medium text-highlighted">
                  Satuan beli
                </p>
                <p class="mt-2 text-sm text-toned">
                  {{ f.satuan || '—' }}
                </p>
              </div>
              <div>
                <p class="text-sm font-medium text-highlighted">
                  Qty beli
                </p>
                <p class="num mt-2 text-sm text-toned">
                  {{ f.qty_beli ? angka(f.qty_beli) : '—' }}
                </p>
              </div>
            </template>
            <template v-else>
              <UFormField label="Satuan beli">
                <UInput
                  v-model="f.satuan"
                  class="w-full"
                />
              </UFormField>
              <UFormField label="Qty beli">
                <AppAngka
                  :model-value="f.qty_beli"
                  :desimal="6"
                  class="w-full num"
                  @update:model-value="(v: string) => { f.qty_beli = Number(v) || 0 }"
                />
              </UFormField>
            </template>
            <UFormField label="Harga beli">
              <AppNominal
                :model-value="f.harga_beli"
                class="w-full num"
                @update:model-value="(v: string) => { f.harga_beli = Number(v) || 0 }"
              />
            </UFormField>
            <UFormField
              label="Sisi harga"
              class="sm:col-span-3"
            >
              <USelect
                v-model="f.sisi_harga"
                :items="[
                  { value: 'auto', label: 'Ikut aturan (base → resep)' },
                  { value: 'beli', label: 'Beli' },
                  { value: 'resep', label: 'Resep' },
                ]"
                class="w-full"
              />
            </UFormField>
          </div>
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
            :loading="menyimpan"
            @click="simpan"
          />
        </div>
      </template>
    </ResponsiveSheet>

    <ResponsiveSheet
      v-model:open="sheetGabung"
      title="Gabungkan bahan"
    >
      <div class="flex flex-col gap-3">
        <p class="text-sm text-muted">
          Baris resep & pemakaian bahan asal pindah ke tujuan, lalu bahan asal dihapus. Harga tujuan tidak berubah.
        </p>
        <UFormField label="Dari (dihapus)">
          <UInput v-model="gabung.dari" />
        </UFormField>
        <UFormField label="Ke (dipertahankan)">
          <UInput v-model="gabung.ke" />
        </UFormField>
        <div class="flex justify-end gap-2">
          <UButton
            label="Batal"
            variant="outline"
            @click="sheetGabung = false"
          />
          <UButton
            label="Gabungkan"
            :loading="menggabung"
            @click="gabungkan"
          />
        </div>
      </div>
    </ResponsiveSheet>
  </AppPage>
</template>
