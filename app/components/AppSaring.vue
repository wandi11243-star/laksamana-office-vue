<!--
  A page's filters behind one "Filter" button, like an online shop (owner, 29 Dec 2026: every filter on screen at
  once was too crowded). The button opens a panel (from the right on desktop, from below on phones) with one section
  per filter. Choices are held in the panel and only reach the page on the footer button; closing drops them.
  What is filtering shows beside the button as small tags, each removable.
    <AppSaring :saring="[{ key: 'source', label: 'Source', items, nilai: fSource, ubah: v => fSource = v }]" />
  The first item of a filter means "no filter". `bawaan` is where Reset goes, when that is not the first item.
  A page with many filters passes `ringkas`: smaller, long lists as dropdowns, so the panel fits one screen.
-->
<script lang="ts">
</script>

<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'

export interface SaringItem {
  key: string
  label: string
  items: { value: string, label: string }[]
  nilai: string
  bawaan?: string
  ubah: (v: string) => void
}

const props = defineProps<{
  saring: SaringItem[]
  /** Small layout for many filters. */
  ringkas?: boolean
  /** How many rows the chosen values would show, for the footer button. */
  hitung?: (pilihan: Record<string, string>) => number
  /** What is counted: "klien". */
  satuan?: string
  /** A page rule between filters, applied as a choice is made. */
  sesuaikan?: (pilihan: Record<string, string>, key: string) => Record<string, string>
}>()

/** Up to this many choices show as buttons; a longer list is a dropdown. */
const MAKS_TOMBOL = 10
const MAKS_TOMBOL_RINGKAS = 5

const desktop = useMediaQuery('(min-width: 1024px)')
const buka = ref(false)
const pilihan = ref<Record<string, string>>({})

const kosong = (s: SaringItem) => s.items[0]?.value ?? ''
const bawaan = (s: SaringItem) => s.bawaan ?? kosong(s)
// A sub-choice is listed as "↳ tahap X"; a tag shows just its words.
const teks = (s: SaringItem) => (s.items.find(i => i.value === s.nilai)?.label ?? s.nilai).replace(/^↳\s*/, '')
const aktif = computed(() => props.saring.filter(s => s.nilai !== kosong(s)))

watch(buka, (b) => {
  if (b) pilihan.value = Object.fromEntries(props.saring.map(s => [s.key, s.nilai]))
})
function pilih(key: string, v: string) {
  const baru = { ...pilihan.value, [key]: v }
  pilihan.value = props.sesuaikan?.(baru, key) ?? baru
}
function reset() {
  pilihan.value = Object.fromEntries(props.saring.map(s => [s.key, bawaan(s)]))
}
function terapkan() {
  for (const s of props.saring) {
    const v = pilihan.value[s.key]
    if (v !== undefined && v !== s.nilai) s.ubah(v)
  }
  buka.value = false
}
const jumlah = computed(() => (buka.value ? props.hitung?.(pilihan.value) : undefined))
const labelTerapkan = computed(() => (jumlah.value === undefined ? 'Terapkan' : `Tampilkan ${jumlah.value} ${props.satuan ?? 'data'}`))
</script>

<template>
  <div class="flex min-w-0 flex-wrap items-center gap-2">
    <UButton
      :label="aktif.length ? `Filter (${aktif.length})` : 'Filter'"
      icon="i-lucide-sliders-horizontal"
      color="neutral"
      variant="outline"
      :aria-expanded="buka"
      @click="buka = true"
    />
    <button
      v-for="s in aktif"
      :key="s.key"
      type="button"
      class="inline-flex h-8 max-w-full items-center gap-1 rounded-full border border-gold bg-gold-soft px-3 text-[13px] font-semibold text-gold-deep focus-visible:outline-2 focus-visible:outline-primary"
      :aria-label="`Hapus filter ${s.label}: ${teks(s)}`"
      @click="s.ubah(kosong(s))"
    >
      <span class="truncate">{{ teks(s) }}</span>
      <UIcon
        name="i-lucide-x"
        class="size-3.5 shrink-0"
      />
    </button>

    <USlideover
      v-if="desktop"
      v-model:open="buka"
      title="Filter"
      description="Pilih dulu, lalu tekan tombol di bawah."
      :ui="{ content: 'max-w-md', footer: 'justify-between' }"
    >
      <template #body>
        <AppSaringIsi
          :saring="saring"
          :pilihan="pilihan"
          :maks-tombol="ringkas ? MAKS_TOMBOL_RINGKAS : MAKS_TOMBOL"
          :ringkas="ringkas"
          @pilih="pilih"
        />
      </template>
      <template #footer>
        <UButton
          label="Reset"
          color="neutral"
          variant="outline"
          @click="reset"
        />
        <UButton
          :label="labelTerapkan"
          @click="terapkan"
        />
      </template>
    </USlideover>
    <UDrawer
      v-else
      v-model:open="buka"
      title="Filter"
      description="Pilih dulu, lalu tekan tombol di bawah."
      :ui="{ content: 'max-h-[88dvh]', body: 'min-h-0 overflow-y-auto', footer: 'border-t border-default pb-[calc(1rem+env(safe-area-inset-bottom))]' }"
    >
      <template #body>
        <AppSaringIsi
          :saring="saring"
          :pilihan="pilihan"
          :maks-tombol="ringkas ? MAKS_TOMBOL_RINGKAS : MAKS_TOMBOL"
          :ringkas="ringkas"
          @pilih="pilih"
        />
      </template>
      <template #footer>
        <div class="grid grid-cols-[auto_1fr] gap-2">
          <UButton
            label="Reset"
            color="neutral"
            variant="outline"
            @click="reset"
          />
          <UButton
            :label="labelTerapkan"
            block
            @click="terapkan"
          />
        </div>
      </template>
    </UDrawer>
  </div>
</template>
