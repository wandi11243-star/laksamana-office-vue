<!--
  Stock › Resep — the kitchen & bar crew's recipe book (owner, Dec 2026).
  Read-only, quantities only: the API (`GET /stock/hpp/resep-kru`, Modul
  `tree` or `hpp`) never sends a price, so nothing here can show one.
  Laid out like the old Pohon Resep panel (deploy/stock/tree): the list with
  its search on the left, the chosen recipe on the right; on a phone the
  recipe opens in a sheet. A line made from another recipe (`ref: resep`)
  opens that recipe, with Kembali back to the one before.
  Tim Bar reads drinks only, Tim Kitchen food only (owner, Dec 2026): the
  server filters by the Office Tim column and says which kinds in meta.jenis.
-->
<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import { getResepKru, type BarisResepKru, type ResepKru } from '~/composables/useStock'

definePageMeta({ access: ['tree', 'hpp'] })

const desktop = useMediaQuery('(min-width: 1024px)')
const { data: muatan, status, error, refresh } = useAsyncData('stock-resep-kru', getResepKru, { default: () => null })
const data = computed<ResepKru[]>(() => muatan.value?.rows ?? [])
/** Kinds this user may read; null while loading. */
const bolehJenis = computed(() => (muatan.value ? muatan.value.jenis : null))

const norm = (s: unknown) => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
const perNama = computed(() => new Map(data.value.map(r => [norm(r.nama), r])))

const jenis = useState<'food' | 'drink'>('stock-resep-jenis', () => 'food')
const tipe = useState<'dish' | 'base'>('stock-resep-tipe', () => 'dish')
const opsiJenis = computed(() => [{ value: 'food' as const, label: 'Makanan' }, { value: 'drink' as const, label: 'Minuman' }]
  .filter(o => bolehJenis.value?.includes(o.value)))
// A Bar crew member lands on Minuman, a Kitchen one on Makanan.
watch(bolehJenis, (b) => {
  if (b?.length && !b.includes(jenis.value)) jenis.value = b[0] as 'food' | 'drink'
}, { immediate: true })
const q = ref('')

/** A recipe matches the search by its name, section, or one of its ingredients. */
function cocok(r: ResepKru, kata: string[]): { ya: boolean, bahan?: string } {
  if (!kata.length) return { ya: true }
  const judul = norm(`${r.nama} ${r.seksi}`)
  if (kata.every(k => judul.includes(k))) return { ya: true }
  const b = r.bahan.find(x => x.nama && kata.every(k => norm(x.nama).includes(k)))
  return b ? { ya: true, bahan: b.nama } : { ya: false }
}
const hasil = computed(() => {
  const kata = norm(q.value).split(' ').filter(Boolean)
  return data.value
    .filter(r => r.jenis === jenis.value && (r.tipe === 'base' ? 'base' : 'dish') === tipe.value)
    .map(r => ({ r, ...cocok(r, kata) }))
    .filter(x => x.ya)
})
/** Grouped by section, in the order the API sends (jenis, tipe, nama). */
const kelompok = computed(() => {
  const m = new Map<string, typeof hasil.value>()
  for (const x of hasil.value) {
    const k = x.r.seksi || 'Tanpa seksi'
    m.set(k, [...(m.get(k) ?? []), x])
  }
  return [...m.entries()].map(([seksi, isi]) => ({ seksi, isi }))
})
const hitung = computed(() => {
  const n = { food: 0, drink: 0, dish: 0, base: 0 }
  for (const r of data.value) {
    n[r.jenis === 'drink' ? 'drink' : 'food']++
    if (r.jenis === jenis.value) n[r.tipe === 'base' ? 'base' : 'dish']++
  }
  return n
})

// ---- the open recipe, with the path walked through its base lines ----
const jejak = ref<ResepKru[]>([])
const kini = computed(() => jejak.value.at(-1) ?? null)
function buka(r: ResepKru) {
  jejak.value = [r]
}
const subResep = (b: BarisResepKru) => (b.ref === 'resep' && b.nama ? perNama.value.get(norm(b.nama)) ?? null : null)
function masuk(b: BarisResepKru) {
  const r = subResep(b)
  if (r) jejak.value = [...jejak.value, r]
}
const sheet = computed({
  get: () => !desktop.value && !!kini.value,
  set: (v) => {
    if (!v) jejak.value = []
  },
})
// Desktop shows the first recipe of the list rather than an empty half screen.
watch([desktop, hasil], () => {
  if (desktop.value && !kini.value && hasil.value[0]) buka(hasil.value[0].r)
}, { immediate: true })

const takaran = (v: unknown) => {
  const n = Number(v)
  return Number.isFinite(n) && String(v ?? '').trim() !== ''
    ? new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(n)
    : String(v ?? '—')
}
const hasilResep = (r: ResepKru) => (Number(r.yield_qty) > 0 ? `${takaran(r.yield_qty)} ${r.yield_unit || ''}`.trim() : '')
</script>

<template>
  <AppPage
    title="Resep"
    description="Bahan dan takaran tiap menu yang aktif. Tanpa harga."
  >
    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      class="mb-4"
      :title="`Gagal memuat: ${apiErrorMessage(error)}`"
      :actions="[{ label: 'Coba lagi', color: 'neutral', variant: 'outline', onClick: () => { refresh() } }]"
    />

    <div class="grid gap-5 lg:grid-cols-[minmax(300px,380px)_1fr] lg:items-start">
      <AppPanel flush>
        <template #head>
          <div class="grid w-full gap-2">
            <UInput
              v-model="q"
              type="search"
              icon="i-lucide-search"
              placeholder="Cari menu atau bahan…"
              aria-label="Cari resep"
              autocomplete="off"
            />
            <div class="flex flex-wrap gap-2">
              <AppSeg
                v-if="opsiJenis.length > 1"
                v-model="jenis"
                size="sm"
                :options="opsiJenis.map(o => ({ ...o, jumlah: hitung[o.value] }))"
              />
              <AppSeg
                v-model="tipe"
                size="sm"
                :options="[{ value: 'dish', label: 'Menu jadi', jumlah: hitung.dish }, { value: 'base', label: 'Base & prep', jumlah: hitung.base }]"
              />
            </div>
          </div>
        </template>

        <div
          v-if="status === 'pending' && !data.length"
          class="space-y-2 p-4"
        >
          <USkeleton
            v-for="i in 6"
            :key="i"
            class="h-10 w-full"
          />
        </div>
        <div
          v-else-if="bolehJenis && !bolehJenis.length"
          class="p-8 text-center text-sm text-muted"
        >
          <b class="block text-base text-highlighted">Belum ada resep untuk timmu</b>
          Resep minuman untuk Tim <b>Bar</b>, resep makanan untuk Tim <b>Kitchen</b>.
          Minta admin mengisi kolom Tim kamu di Kelola Akses Office.
        </div>
        <p
          v-else-if="!hasil.length && !error"
          class="p-8 text-center text-sm text-muted"
        >
          {{ q.trim() ? `Tidak ada resep yang cocok dengan "${q.trim()}" di sini. Coba tab lain.` : 'Belum ada resep di sini.' }}
        </p>
        <div
          v-else
          class="lg:max-h-[calc(100dvh-16rem)] lg:overflow-y-auto"
        >
          <section
            v-for="g in kelompok"
            :key="g.seksi"
          >
            <h3 class="bg-muted px-4 py-1.5 text-[11px] font-bold tracking-wide text-muted uppercase">
              {{ g.seksi }}
            </h3>
            <ul class="divide-y divide-default">
              <li
                v-for="x in g.isi"
                :key="x.r.id"
              >
                <button
                  type="button"
                  class="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-muted"
                  :class="kini?.id === x.r.id && jejak.length === 1 ? 'bg-gold-soft' : ''"
                  @click="buka(x.r)"
                >
                  <span class="min-w-0 flex-1">
                    <span class="block font-medium break-words text-highlighted">{{ x.r.nama }}</span>
                    <span
                      v-if="x.bahan"
                      class="block text-xs text-muted"
                    >memakai {{ x.bahan }}</span>
                  </span>
                  <span class="shrink-0 text-xs text-muted">{{ x.r.bahan.filter(b => b.nama).length }} bahan</span>
                </button>
              </li>
            </ul>
          </section>
        </div>
      </AppPanel>

      <AppPanel
        v-if="desktop"
        class="lg:sticky lg:top-24"
      >
        <StockResepKruIsi
          v-if="kini"
          :resep="kini"
          :jejak="jejak"
          :sub-resep="subResep"
          :takaran="takaran"
          :hasil="hasilResep"
          @masuk="masuk"
          @kembali="jejak = jejak.slice(0, -1)"
        />
        <p
          v-else
          class="py-10 text-center text-sm text-muted"
        >
          Pilih menu di sebelah kiri.
        </p>
      </AppPanel>
    </div>

    <ResponsiveSheet
      v-model:open="sheet"
      :title="kini?.nama ?? 'Resep'"
      :description="kini?.seksi || undefined"
      detail
    >
      <StockResepKruIsi
        v-if="kini"
        :resep="kini"
        :jejak="jejak"
        :sub-resep="subResep"
        :takaran="takaran"
        :hasil="hasilResep"
        tanpa-judul
        @masuk="masuk"
        @kembali="jejak = jejak.slice(0, -1)"
      />
    </ResponsiveSheet>
  </AppPage>
</template>
