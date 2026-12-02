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
} from '~/composables/useStock'
import { apiErrorMessage } from '~/composables/useApi'
import { bacaBerkasTabel } from '~/utils/xlsx-baca'
import { barisBerkolom } from '~/utils/stock-impor'
import { angka, rupiah } from '~/utils/format'
import { buatKonteks, dipakaiOleh, sisiHarga } from '~/utils/stock-hpp'
import { unduhCsvStock } from '~/utils/stock-catat'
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
const versi = computed(() => ({ ...(bahanQ.data.value?.versions ?? {}), ...(halQ.data.value?.versions ?? {}) }))
const muatUlang = () => Promise.all([bahanQ.refresh(), halQ.refresh()])

const ctx = computed(() => buatKonteks(
  semua.value.map(b => ({ nama: String(b.nama ?? ''), sisi_harga: String(b.sisi_harga ?? '') })),
  (resepQ.data.value?.rows ?? []).map(r => ({ id: String(r.id ?? ''), nama: String(r.nama ?? ''), jenis: String(r.jenis ?? ''), tipe: String(r.tipe ?? '') })),
))
const sisiOf = (nama: string) => sisiHarga(ctx.value, { nama }) || '—'
const dipakai = (nama: string) => dipakaiOleh(
  (resepQ.data.value?.rows ?? []).map(r => ({ nama: String(r.nama ?? ''), bahan: (r.bahan ?? []).map(b => ({ nama: b.nama })) })),
  nama,
).length

const kolom: TableColumn<BahanHpp>[] = [
  { accessorKey: 'nama', header: 'Bahan' },
  { accessorKey: 'harga_beli', header: 'Harga beli' },
  { accessorKey: 'per1', header: 'Per 1' },
  { accessorKey: 'vendor', header: 'Vendor' },
  { accessorKey: 'kategori', header: 'Kategori' },
  { accessorKey: 'sisi_harga', header: 'Sisi' },
  { id: 'aksi', header: '' },
]

// --- editor -----------------------------------------------------------------------
const sheet = ref(false)
const editing = ref<BahanHpp | null>(null)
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
    vendor: String(b.vendor ?? ''),
    produk: String(b.produk ?? ''),
    kategori: String(b.kategori ?? ''),
    catatan: String(b.catatan ?? ''),
    sisi_harga: String(b.sisi_harga ?? '') || 'auto',
    di_purchasing: b.di_purchasing !== false,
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
    const body = {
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
    if (editing.value?.nama) await patchIngredient(String(editing.value.nama), body, versi.value[String(editing.value.nama)])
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
      </template>
      <div class="hidden lg:block">
        <UTable
          :columns="kolom"
          :data="halRows"
          :loading="halQ.status.value === 'pending'"
          :empty="cari ? `Tidak ada bahan yang cocok dengan “${cari}”.` : 'Belum ada bahan.'"
        >
          <template #harga_beli-cell="{ row }">
            {{ Number(row.original.harga_beli ?? 0) > 0 ? rupiah(Number(row.original.harga_beli)) : '—' }}
          </template>
          <template #per1-cell="{ row }">
            {{ Number(row.original.qty_beli ?? 0) > 0 ? rupiah(Math.round(Number(row.original.harga_beli ?? 0) / Number(row.original.qty_beli))) : '—' }}
          </template>
          <template #vendor-cell="{ row }">
            {{ row.original.vendor || '—' }}
          </template>
          <template #kategori-cell="{ row }">
            {{ row.original.kategori || '—' }}
          </template>
          <template #sisi_harga-cell="{ row }">
            {{ sisiOf(String(row.original.nama ?? '')) }}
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
          v-for="b in halRows"
          :key="String(b.nama)"
          class="flex items-center justify-between gap-2 rounded-xl border border-default p-3"
        >
          <div>
            <b class="text-highlighted">{{ b.nama }}</b>
            <p class="text-sm text-muted">
              {{ Number(b.harga_beli ?? 0) > 0 ? rupiah(Number(b.harga_beli)) : 'tanpa harga' }} · sisi {{ sisiOf(String(b.nama ?? '')) }}
            </p>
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
          v-if="!halRows.length"
          class="text-sm text-dimmed"
        >
          {{ cari ? `Tidak ada bahan yang cocok dengan “${cari}”.` : 'Belum ada bahan.' }}
        </p>
      </div>
      <AppPager
        v-model:page="hal"
        v-model:per="perHal"
        :total="halTotal"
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
      v-model:open="sheet"
      :title="editing ? 'Ubah bahan' : 'Tambah bahan'"
      :description="editing ? `${editing.nama} · dipakai ${dipakai(String(editing.nama ?? ''))} resep` : undefined"
      lebar="sedang"
    >
      <div class="flex flex-col gap-6">
        <section>
          <AppSectionTitle title="Identitas" />
          <div class="grid gap-4 sm:grid-cols-2">
            <UFormField label="Nama bahan">
              <UInput
                v-model="f.nama"
                :disabled="!!editing"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Kategori">
              <UInput
                v-model="f.kategori"
                class="w-full"
              />
            </UFormField>
          </div>
        </section>

        <section>
          <AppSectionTitle title="Pembelian" />
          <div class="grid gap-4 sm:grid-cols-3">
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
            <UFormField label="Harga beli">
              <AppNominal
                :model-value="f.harga_beli"
                class="w-full num"
                @update:model-value="(v: string) => { f.harga_beli = Number(v) || 0 }"
              />
            </UFormField>
            <UFormField label="Vendor">
              <UInput
                v-model="f.vendor"
                class="w-full"
              />
            </UFormField>
            <UFormField
              label="Pasangan Purchasing"
              class="sm:col-span-2"
            >
              <UInput
                v-model="f.produk"
                class="w-full"
              />
            </UFormField>
          </div>
        </section>

        <section>
          <AppSectionTitle title="Lainnya" />
          <div class="grid gap-4 sm:grid-cols-2">
            <UFormField label="Sisi harga">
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
            <UFormField label="Catatan">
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
