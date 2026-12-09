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
  createVendor,
  deleteProduk,
  deleteVendor,
  getStockSettings,
  importProducts,
  importVendors,
  getProducts,
  listVendors,
  produkHalaman,
  vendorHalaman,
  patchProduk,
  patchVendor,
  putStockSettings,
} from '~/composables/useStock'
import { apiErrorCode, apiErrorMessage } from '~/composables/useApi'
import { bacaBerkasTabel } from '~/utils/xlsx-baca'
import { barisBerkolom, barisKeProduk, barisKeVendor } from '~/utils/stock-impor'
import { unduhCsvStock } from '~/utils/stock-catat'
import { tanganiKonflik, type Versi } from '~/utils/versi'
import { refDebounced } from '@vueuse/core'
import { tulisAngka } from '~/utils/angka'
import { warnaKategori } from '~/utils/kategori-warna'

definePageMeta({ access: ['purchasing'] })

const toast = useToast()
// Purchasing `view` role (old PERM_DEFAULT): look, never change — the server refuses too.
const bisaUbah = computed(() => bolehUbahPurchasing('database'))
const sub = ref<'vendor' | 'bahan' | 'chat'>('vendor')

const BANK = ['BCA', 'Mandiri', 'BRI', 'BNI', 'UOB', 'CIMB Niaga', 'Permata', 'Danamon', 'BSI', 'Lainnya']
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

// ---------------------------------------------------------------- vendors
// Paged on the server (owner, Dec 2026: "pemanggilan per page"): only the
// visible page is fetched; search and column sorts run on the server.
const cariVendor = ref('')
const cariVendorQ = refDebounced(cariVendor, 300)
const pgVendor = useHalamanServer('db-vendor', p => vendorHalaman({ ...p, q: cariVendorQ.value.trim() }), {
  kolom: () => kolomVendor,
  urutKunci: { jumlahBahan: 'jumlahBahan' },
  pantau: [cariVendorQ],
})
const versiVendor = computed(() => pgVendor.data.value?.versions ?? {})
const muatVendor = () => pgVendor.refresh()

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
    await muatVendor()
    toast.add({ title: 'Vendor tersimpan', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => muatVendor()))) toast.add({ title: 'Gagal menyimpan', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    simpanVendor.value = false
  }
}
async function hapusV(v: VendorStock) {
  if (!await konfirm({ judul: 'Hapus vendor?', isi: `Vendor "${v.nama}" dihapus dari database. Tidak bisa dibatalkan.` })) return
  try {
    await deleteVendor(v.nama, versiVendor.value[v.nama])
    await muatVendor()
    toast.add({ title: 'Vendor dihapus', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => muatVendor()))) toast.add({ title: 'Gagal menghapus', description: apiErrorMessage(e), color: 'error' })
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
/** How many products name this vendor as main or backup (counted by the server for the page). */
const bahanVendor = computed(() => new Map(Object.entries(pgVendor.data.value?.jumlahBahan ?? {})))

// ---------------------------------------------------------------- products
const cariProduk = ref('')
const cariProdukQ = refDebounced(cariProduk, 300)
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
const tampilSumber = (k: SumberKey) => sub.value === 'bahan' && (filterSumber.value === 'semua' || filterSumber.value === k)
/** One server-paged list per source section; a hidden section (other tab, chip filter) fetches nothing. */
const pgSumber = (k: SumberKey) => useHalamanServer(`db-produk-${k}`, p => produkHalaman({ ...p, q: cariProdukQ.value.trim(), sumber: k }), {
  kolom: () => kolomProduk,
  pantau: [cariProdukQ],
  aktif: () => tampilSumber(k),
})
const pgProduk = { vendor: pgSumber('vendor'), ck: pgSumber('ck'), both: pgSumber('both'), bar: pgSumber('bar') }
/** Counts per source after the search (any loaded section carries them). */
const perSumber = computed<Record<string, number>>(() => {
  for (const k of KELOMPOK_SUMBER) {
    const d = pgProduk[k.key].data.value
    if (d) return d.perSumber
  }
  return {}
})
const jumlahSemua = computed(() => KELOMPOK_SUMBER.reduce((a, k) => a + (perSumber.value[k.key] ?? 0), 0))
const jumlahBahanTampil = computed(() => (filterSumber.value === 'semua' ? jumlahSemua.value : perSumber.value[filterSumber.value] ?? 0))
const opsiFilterSumber = computed(() => [
  { value: 'semua' as const, label: `Semua (${jumlahSemua.value})` },
  ...KELOMPOK_SUMBER.map(k => ({ value: k.key, label: `${k.label} (${perSumber.value[k.key] ?? 0})` })),
])
const kelompokProduk = computed(() => KELOMPOK_SUMBER
  .filter(k => tampilSumber(k.key) && pgProduk[k.key].total.value > 0)
  .map(k => ({ ...k, total: pgProduk[k.key].total.value })))
const memuatProduk = computed(() => KELOMPOK_SUMBER.some(k => pgProduk[k.key].pending.value))
const versiProduk = computed<Record<string, Versi>>(() => Object.assign({}, ...KELOMPOK_SUMBER.map(k => pgProduk[k.key].data.value?.versions ?? {})))
const muatProduk = () => Promise.all(KELOMPOK_SUMBER.filter(k => tampilSumber(k.key)).map(k => pgProduk[k.key].refresh()))

/* Add / edit opens the shared bahan baku editor (StockBahanSheet): the same
 *  form as HPP › Bahan & Harga, price included for HPP holders. */
const sheetProduk = ref(false)
const sheetPernah = ref(false)
const produkEdit = ref<ProdukStock | null>(null)
function bukaProduk(p?: ProdukStock) {
  produkEdit.value = p ?? null
  sheetPernah.value = true
  sheetProduk.value = true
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
    await muatProduk()
    toast.add({ title: `${p.nama} ${aktif ? 'diaktifkan' : 'dinonaktifkan'}`, color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => muatProduk()))) toast.add({ title: 'Gagal mengubah status', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    gantiAktif.value = ''
  }
}
async function hapusP(p: ProdukStock) {
  if (!await konfirm({ judul: 'Hapus bahan?', isi: `Bahan "${p.nama}" dihapus dari database. Tidak bisa dibatalkan.` })) return
  try {
    await deleteProduk(p.nama, versiProduk.value[p.nama])
    await muatProduk()
    toast.add({ title: 'Bahan dihapus', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => muatProduk()))) toast.add({ title: 'Gagal menghapus', description: apiErrorMessage(e), color: 'error' })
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
/** Exports read the whole list once, on click (the screen only holds one page). */
async function unduhVendor() {
  const q = cariVendor.value.trim().toLowerCase()
  const semua = (await listVendors()).rows.filter(v => !q || [v.nama, v.whatsapp, v.penerima].join(' ').toLowerCase().includes(q))
  unduhCsvStock(
    'vendor.csv',
    ['Nama,WhatsApp,Perlu jadwal jemput,Penerima,Bank,No. rekening,Hari tutup',
      ...semua.map(v => [v.nama, v.whatsapp || '', v.perluJadwalJemput ? 'Ya' : '', v.penerima || '', v.bank || '', v.norek || '', (v.tutupHari ?? []).join(' ')].map(sel).join(','))].join('\n'),
  )
}
async function unduhProduk() {
  const q = cariProduk.value.trim().toLowerCase()
  const semua = (await getProducts()).rows
    .filter(p => (!q || p.nama.toLowerCase().includes(q)) && (filterSumber.value === 'semua' || sumberKey(p) === filterSumber.value))
  unduhCsvStock(
    'bahan.csv',
    ['Nama,Sumber,Vendor utama,Cara beli,Kategori,Aktif',
      ...semua.map(p => [p.nama, labelSumber(String(p.sumber || '')), String(p.utama || ''), labelCara(String(p.caraBeli || '')), String(p.kategori || ''), p.aktif === false ? 'Tidak' : 'Ya'].map(sel).join(','))].join('\n'),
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
    await (jenis === 'vendor' ? muatVendor() : muatProduk())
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
            { value: 'vendor', label: 'Vendor', badge: pgVendor.total.value },
            { value: 'bahan', label: 'Bahan baku', badge: pgProduk.vendor.data.value || pgProduk.ck.data.value || pgProduk.both.data.value || pgProduk.bar.data.value ? jumlahBahanTampil : undefined },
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
          <AppTabel
            :halaman="false"
            :columns="kolomVendor"
            :data="pgVendor.rows.value"
            @urut-kolom="pgVendor.tangkap"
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
          </AppTabel>
        </div>
        <div class="flex flex-col gap-2 lg:hidden">
          <div
            v-for="v in pgVendor.rows.value"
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
        <AppPager
          v-model:page="pgVendor.hal.value"
          v-model:per="pgVendor.per.value"
          :total="pgVendor.total.value"
          satuan="vendor"
        />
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
            <span class="rounded-full bg-gold-soft px-2 py-0.5 text-xs font-bold text-gold-deep num">{{ k.total }}</span>
            <p class="w-full text-xs text-muted sm:w-auto sm:flex-1">
              {{ k.ket }}
            </p>
          </header>
          <div class="hidden bg-default lg:block">
            <AppTabel
              :halaman="false"
              :columns="kolomProduk"
              :data="pgProduk[k.key]!.rows.value"
              @urut-kolom="pgProduk[k.key]!.tangkap"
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
            </AppTabel>
          </div>
          <div class="flex flex-col gap-2 p-3 pt-0 lg:hidden">
            <div
              v-for="p in pgProduk[k.key]!.rows.value"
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
          <AppPager
            v-model:page="pgProduk[k.key]!.hal.value"
            v-model:per="pgProduk[k.key]!.per.value"
            :total="pgProduk[k.key]!.total.value"
            satuan="bahan"
            class="px-4 pb-3"
          />
        </section>
        <p
          v-if="!kelompokProduk.length"
          class="mt-4 text-sm text-dimmed"
        >
          {{ memuatProduk ? 'Memuat…' : 'Tidak ada bahan yang cocok.' }}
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

    <!-- Mounted on first use: its full lists load only when someone edits. -->
    <StockBahanSheet
      v-if="sheetPernah"
      v-model:open="sheetProduk"
      :produk="produkEdit"
      :versi="produkEdit ? versiProduk[produkEdit.nama] : undefined"
      @tersimpan="muatProduk()"
    />
  </AppPage>
</template>
