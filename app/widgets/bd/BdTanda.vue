<!--
  Small sign on one task card/row: spinner while saving, tick once saved, and a
  line naming who else just changed it. Saving signs sit in the card's own
  padding (absolute), so nothing moves while they come and go. The parent is
  `relative`.
-->
<script setup lang="ts">
import { tandaBaris } from '~/composables/useBdTanda'

const props = defineProps<{ id: string }>()
const t = computed(() => tandaBaris(props.id))
const IKON = {
  menyimpan: { icon: 'i-lucide-loader-circle', kelas: 'animate-spin text-gold-deep', teks: 'Menyimpan…' },
  tersimpan: { icon: 'i-lucide-circle-check', kelas: 'text-success', teks: 'Tersimpan' },
  gagal: { icon: 'i-lucide-circle-alert', kelas: 'text-error', teks: 'Tidak tersimpan' },
}
</script>

<template>
  <span
    v-if="t && t.jenis !== 'orang'"
    class="pointer-events-none absolute right-0.5 top-1 flex"
    :data-tanda="t.jenis"
  >
    <UIcon
      :name="IKON[t.jenis].icon"
      class="size-3.5"
      :class="IKON[t.jenis].kelas"
      :title="IKON[t.jenis].teks"
    />
  </span>
  <span
    v-else-if="t"
    class="mt-1.5 flex w-fit max-w-full items-center gap-1 rounded-full bg-info/12 px-2 py-0.5 text-[11px] font-semibold text-info"
    data-tanda="orang"
  >
    <UIcon
      name="i-lucide-user-pen"
      class="size-3 shrink-0"
    />
    <span class="min-w-0 truncate">{{ t.baru ? 'Task baru dari' : 'Baru diubah' }} {{ t.oleh }}</span>
  </span>
</template>
