<!--
  Stock › HPP › Barang Floor (old `deploy/stock/hpp/index.html:228`, JUDUL floor `:835`).

  "Barang berarea Floor di purchasing — dibeli & berharga, tapi tidak masuk
  resep." Same ingredient rows as Bahan & Harga, filtered to names paired with
  a Purchasing product whose area includes Floor.
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { BahanHpp } from '~/utils/pohon-resep'
import { deleteIngredient, hppIngredientsHalaman, patchIngredient, useBahanHpp, useProdukStock } from '~/composables/useStock'
import { apiErrorMessage } from '~/composables/useApi'
import { angka, rupiah } from '~/utils/format'
import { tanganiKonflik, type Versi } from '~/utils/versi'

definePageMeta({ access: ['hpp'] })

const toast = useToast()

const bahanQ = useBahanHpp()
const produkQ = useProdukStock()
// The page's versions win: it is the fresher read of the rows being edited.
const versi = computed(() => ({ ...(bahanQ.data.value?.versions ?? {}), ...(halQ.data.value?.versions ?? {}) }))
const muatUlang = () => Promise.all([bahanQ.refresh(), halQ.refresh()])

const namaFloor = computed(() => {
  const cari = new Set<string>()
  for (const p of (produkQ.data.value?.rows ?? []) as { nama: string, area?: string[] }[]) {
    if ((p.area ?? []).some(a => String(a).toLowerCase() === 'floor')) cari.add(p.nama.toLowerCase())
  }
  return cari
})
const semua = computed(() => (bahanQ.data.value?.rows ?? []).filter((b) => {
  const n = String(b.nama ?? '').toLowerCase()
  const pasangan = String(b.produk ?? '').toLowerCase()
  return namaFloor.value.has(n) || (pasangan && pasangan !== '-' && namaFloor.value.has(pasangan))
}))

// --- table: paged on the server (`area=floor` does the same pairing there) ---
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
const halQ = useAsyncData('hpp-floor-hal', () => hppIngredientsHalaman({ area: 'floor', q: cariTunda.value || undefined, page: hal.value, perPage: perHal.value }), {
  watch: [cariTunda, hal, perHal],
  default: () => ({ rows: [] as BahanHpp[], total: 0, page: 1, versions: {} as Record<string, Versi> }),
})
const tampil = computed(() => halQ.data.value?.rows ?? [])
const halTotal = computed(() => halQ.data.value?.total ?? 0)
watch([cariTunda, perHal], () => {
  hal.value = 1
})
watch(() => halQ.data.value?.page, (p) => {
  if (p && p !== hal.value) hal.value = p
})

const kolom: TableColumn<BahanHpp>[] = [
  { accessorKey: 'nama', header: 'Barang' },
  { accessorKey: 'harga_beli', header: 'Harga beli' },
  { accessorKey: 'vendor', header: 'Vendor' },
  { id: 'aksi', header: '' },
]

const sheet = ref(false)
const editing = ref<BahanHpp | null>(null)
const f = ref({ harga_beli: 0, qty_beli: 0, satuan: '', vendor: '' })
function bukaUbah(b: BahanHpp) {
  editing.value = b
  f.value = { harga_beli: Number(b.harga_beli ?? 0), qty_beli: Number(b.qty_beli ?? 0), satuan: String(b.satuan ?? ''), vendor: String(b.vendor ?? '') }
  sheet.value = true
}
const menyimpan = ref(false)
async function simpan() {
  if (!editing.value?.nama) return
  menyimpan.value = true
  try {
    await patchIngredient(String(editing.value.nama), {
      harga_beli: Number(f.value.harga_beli) || 0,
      qty_beli: Number(f.value.qty_beli) || 0,
      satuan: f.value.satuan.trim(),
      vendor: f.value.vendor.trim(),
    }, versi.value[String(editing.value.nama)])
    sheet.value = false
    await muatUlang()
    toast.add({ title: 'Harga tersimpan', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => muatUlang()))) toast.add({ title: 'Gagal menyimpan', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    menyimpan.value = false
  }
}
async function hapus(b: BahanHpp) {
  if (!await konfirm({ judul: 'Hapus barang?', isi: `Harga lantai "${String(b.nama)}" dihapus. Tidak bisa dibatalkan.` })) return
  try {
    await deleteIngredient(String(b.nama), versi.value[String(b.nama ?? '')])
    await muatUlang()
    toast.add({ title: 'Barang dihapus', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => muatUlang()))) toast.add({ title: 'Gagal menghapus', description: apiErrorMessage(e), color: 'error' })
  }
}
</script>

<template>
  <AppPage
    title="Barang Floor"
    description="Barang berarea Floor di Purchasing — dibeli & berharga, tapi tidak masuk resep"
  >
    <AppStatGrid>
      <AppStat
        label="Barang floor"
        :value="angka(semua.length)"
        satuan="barang"
        icon="i-lucide-armchair"
        tone="info"
      />
      <AppStat
        label="Tanpa harga"
        :value="String(semua.filter(b => !(Number(b.harga_beli ?? 0) > 0)).length)"
        satuan="barang"
        icon="i-lucide-alert-circle"
        tone="error"
      />
    </AppStatGrid>

    <AppPanel title="Barang floor">
      <template #head>
        <UInput
          v-model="cari"
          type="search"
          placeholder="Cari barang…"
          icon="i-lucide-search"
        />
      </template>
      <div class="hidden lg:block">
        <AppTabel
          :halaman="false"
          :columns="kolom"
          :data="tampil"
          :loading="halQ.status.value === 'pending'"
          :empty="cari ? `Tidak ada barang yang cocok dengan “${cari}”.` : 'Tidak ada barang floor. Atur area di Purchasing › Database & Vendor.'"
        >
          <template #harga_beli-cell="{ row }">
            {{ Number(row.original.harga_beli ?? 0) > 0 ? rupiah(Number(row.original.harga_beli)) : '—' }}
          </template>
          <template #vendor-cell="{ row }">
            {{ row.original.vendor || '—' }}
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
          v-for="b in tampil"
          :key="String(b.nama)"
          class="flex items-center justify-between gap-2 rounded-xl border border-default p-3"
        >
          <div>
            <b class="text-highlighted">{{ b.nama }}</b>
            <p class="text-sm text-muted">
              {{ Number(b.harga_beli ?? 0) > 0 ? rupiah(Number(b.harga_beli)) : 'tanpa harga' }}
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
          v-if="!tampil.length"
          class="text-sm text-dimmed"
        >
          {{ cari ? `Tidak ada barang yang cocok dengan “${cari}”.` : 'Tidak ada barang floor. Atur area di Purchasing › Database & Vendor.' }}
        </p>
      </div>
      <AppPager
        v-model:page="hal"
        v-model:per="perHal"
        :total="halTotal"
        satuan="barang"
      />
    </AppPanel>

    <ResponsiveSheet
      v-model:open="sheet"
      title="Ubah harga"
      :description="editing ? String(editing.nama ?? '') : undefined"
      lebar="sedang"
    >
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
        <UFormField
          label="Vendor"
          class="sm:col-span-3"
        >
          <UInput
            v-model="f.vendor"
            class="w-full"
          />
        </UFormField>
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
  </AppPage>
</template>
