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
  deleteIngredient,
  getHppBundle,
  hppIngredients,
  hppIngredientsHalaman,
  hppRapikanBahan,
  importIngredients,
  mergeIngredients,
  type InfoBahanHpp,
} from '~/composables/useStock'
import { apiErrorMessage } from '~/composables/useApi'
import { bacaBerkasTabel } from '~/utils/xlsx-baca'
import { barisBerkolom } from '~/utils/stock-impor'
import { angka, persen, rupiah } from '~/utils/format'
import { SET_DEFAULT, biayaBaris, buatKonteks, low, modalMenu, numHpp, per1 } from '~/utils/stock-hpp'
import { unduhCsvStock } from '~/utils/stock-catat'
import { tanganiKonflik, type Versi } from '~/utils/versi'

definePageMeta({ access: ['hpp'] })

const toast = useToast()

// --- table: ONLY the open page comes from the API ---------------------------------
// `GET /stock/hpp/ingredients?page=&per_page=[&q][&tanpa_harga=1]`. The same read
// carries the whole-list counts (`meta.ringkas`) and each row's vendor, category,
// price side and recipe count (`meta.info`), so opening the page needs no full list.
const cari = ref('')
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
const hanyaTanpaHarga = ref(false)
const halQ = useAsyncData('hpp-bahan-hal', () => hppIngredientsHalaman({
  q: cariTunda.value || undefined,
  tanpaHarga: hanyaTanpaHarga.value,
  page: hal.value,
  perPage: perHal.value,
}), {
  watch: [cariTunda, hanyaTanpaHarga, hal, perHal],
  default: () => ({ rows: [] as BahanHpp[], total: 0, page: 1, versions: {} as Record<string, Versi>, ringkas: null, info: {} as Record<string, InfoBahanHpp> }),
})
const barisTabel = computed(() => halQ.data.value?.rows ?? [])
const totalTabel = computed(() => halQ.data.value?.total ?? 0)
const ringkas = computed(() => halQ.data.value?.ringkas ?? null)
watch([cariTunda, perHal, hanyaTanpaHarga], () => {
  hal.value = 1
})
watch(() => halQ.data.value?.page, (p) => {
  if (p && p !== hal.value) hal.value = p
})
const versi = computed(() => halQ.data.value?.versions ?? {})
/** After a write: re-read this page, and drop the shared full list so other screens re-read it too. */
const muatUlang = () => {
  clearNuxtData('hpp-bahan')
  return halQ.refresh()
}

/**
 * One source of truth with Purchasing (owner, Dec 2026): name, category and
 * vendor of a linked ingredient are edited only in Database Bahan Baku; the API
 * resolves the pair and sends the values to show in `meta.info`.
 */
const infoOf = (b: { nama?: unknown }): InfoBahanHpp | undefined => halQ.data.value?.info?.[String(b.nama ?? '')]
const kategoriOf = (b: BahanHpp) => String(infoOf(b)?.kategori || b.kategori || '')
const vendorOf = (b: BahanHpp) => String(infoOf(b)?.vendor || b.vendor || '')
const sisiOf = (b: BahanHpp) => infoOf(b)?.sisi || '—'
const dipakai = (b: BahanHpp) => infoOf(b)?.dipakai ?? 0
const tanpaHarga = (b: BahanHpp) => !(Number(b.harga_beli ?? 0) > 0)

/**
 * "Dipakai di resep" (old lihatPakai, hpp/index.html:1700, owner Dec 2026): the
 * recipes using this ingredient, its amount there, what it adds to that recipe
 * and its share of the recipe's cost — biggest share first, since those move
 * most when the price changes. The costing masters load only when it opens.
 */
const pakaiNama = ref('')
const pakaiBuka = computed({
  get: () => !!pakaiNama.value,
  set: (v) => {
    if (!v) pakaiNama.value = ''
  },
})
const pakaiQ = useAsyncData('hpp-bahan-pakai', () => getHppBundle({ produk: true }), {
  immediate: false,
  default: () => null,
})
watch(pakaiNama, (n) => {
  if (n) void pakaiQ.refresh()
})
const pakaiMemuat = computed(() => pakaiQ.status.value === 'pending')
const resepHitung = computed(() => (pakaiQ.data.value?.resep ?? []).map(r => ({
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
// Database & Vendor unit sizes let a recipe line in Pcs/Dus convert to the HPP unit.
const ctx = computed(() => buatKonteks(
  (pakaiQ.data.value?.bahan ?? []).map(b => ({
    nama: String(b.nama ?? ''),
    satuan: String(b.satuan ?? ''),
    qty_beli: Number(b.qty_beli ?? 0),
    harga_beli: Number(b.harga_beli ?? 0),
    produk: String(b.produk ?? ''),
    sisi_harga: String(b.sisi_harga ?? ''),
  })),
  resepHitung.value,
  (pakaiQ.data.value?.produk ?? []).map(p => ({
    nama: String(p.nama ?? ''),
    satuanDasar: String((p as unknown as Record<string, unknown>).satuanDasar ?? ''),
    isi: ((p as unknown as Record<string, unknown>).isi ?? {}) as Record<string, number>,
  })),
))
const pakaiBahan = computed(() => ctx.value.PB.get(low(pakaiNama.value)) ?? null)
const pakaiDaftar = computed(() => {
  const nama = low(pakaiNama.value)
  if (!nama) return []
  const buffer = pakaiQ.data.value?.setting?.buffer ?? SET_DEFAULT.buffer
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
  const nama = low(pakaiNama.value)
  const b = barisTabel.value.find(x => low(x.nama) === nama) ?? (pakaiQ.data.value?.bahan ?? []).find(x => low(x.nama) === nama)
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

// --- editor: the shared bahan baku sheet (same form as Database & Vendor) ---
// Mounted on first use only: its lists load when someone actually adds or edits.
const sheet = ref(false)
const sheetPernah = ref(false)
const editing = ref<BahanHpp | null>(null)
function bukaTambah() {
  editing.value = null
  sheetPernah.value = true
  sheet.value = true
}
function bukaUbah(b: BahanHpp) {
  editing.value = b
  sheetPernah.value = true
  sheet.value = true
}
async function hapus(b: BahanHpp) {
  const n = dipakai(b)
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
/** The export is the one place that needs every row, so it reads them on click. */
const mengunduh = ref(false)
async function unduhCsv() {
  mengunduh.value = true
  let semua: BahanHpp[]
  try {
    semua = (await hppIngredients()).rows
  }
  catch (e) {
    toast.add({ title: 'Gagal mengunduh', description: apiErrorMessage(e), color: 'error' })
    return
  }
  finally {
    mengunduh.value = false
  }
  const q = cari.value.trim().toLowerCase()
  const semuaCocok = semua.filter(b => (!q || [b.nama, b.vendor, b.kategori].some(v => String(v ?? '').toLowerCase().includes(q)))
    && (!hanyaTanpaHarga.value || tanpaHarga(b)))
  const sel = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  unduhCsvStock(
    'bahan.csv',
    ['Nama,Satuan,Qty beli,Harga beli,Vendor,Produk,Kategori,Sisi harga,Catatan',
      ...semuaCocok.map(b => [String(b.nama ?? ''), String(b.satuan ?? ''), String(b.qty_beli ?? ''), String(b.harga_beli ?? ''), String(b.vendor ?? ''), String(b.produk ?? ''), String(b.kategori ?? ''), String(b.sisi_harga ?? ''), String(b.catatan ?? '')].map(sel).join(','))].join('\n'),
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
        :loading="mengunduh"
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
        :value="ringkas ? angka(ringkas.semua) : '…'"
        satuan="bahan"
        icon="i-lucide-tags"
        tone="gold"
      />
      <AppStat
        label="Tanpa harga"
        :value="ringkas ? angka(ringkas.tanpa_harga) : '…'"
        satuan="bahan"
        icon="i-lucide-alert-circle"
        tone="error"
      />
      <AppStat
        label="Sisi resep"
        :value="ringkas ? angka(ringkas.sisi_resep) : '…'"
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
          :label="ringkas ? `Harga belum diisi (${ringkas.tanpa_harga_cocok})` : 'Harga belum diisi'"
          icon="i-lucide-alert-circle"
          :variant="hanyaTanpaHarga ? 'solid' : 'outline'"
          :color="hanyaTanpaHarga ? 'warning' : 'neutral'"
          @click="hanyaTanpaHarga = !hanyaTanpaHarga"
        />
      </template>
      <div class="hidden lg:block">
        <AppTabel
          :halaman="false"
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
            {{ sisiOf(row.original) }}
          </template>
          <template #dipakai-cell="{ row }">
            <UButton
              v-if="dipakai(row.original)"
              :label="`${dipakai(row.original)} resep`"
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
        </AppTabel>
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
              </template> · sisi {{ sisiOf(b) }}
            </p>
            <UButton
              v-if="dipakai(b)"
              :label="`Dipakai ${dipakai(b)} resep`"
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
      :title="pakaiMemuat ? pakaiNama : `${pakaiNama} dipakai di ${pakaiDaftar.length} resep`"
      :description="pakaiMemuat ? 'Memuat resep…' : `Harga sekarang ${rupiah(per1(pakaiBahan))} per ${pakaiBahan?.satuan || 'unit'}. Urut menurut seberapa besar bahan ini menyumbang modal resepnya.`"
      lebar="besar"
    >
      <div
        v-if="pakaiMemuat"
        class="flex flex-col gap-2"
      >
        <USkeleton
          v-for="i in 3"
          :key="i"
          class="h-12 w-full"
        />
      </div>
      <p
        v-else-if="!pakaiDaftar.length"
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

    <StockBahanSheet
      v-if="sheetPernah"
      v-model:open="sheet"
      :bahan="editing"
      @tersimpan="muatUlang()"
    />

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
