<!--
  The one line that says where a change is: saving, saved, or refused — and
  when somebody else changed one of my tasks. It floats in the corner and never
  covers or blocks the board; the reason of a refusal is in the toast.
-->
<script setup lang="ts">
import { useStatusBd } from '~/composables/useBdTanda'

const { status, kabar } = useStatusBd()
const ISI = {
  menyimpan: { icon: 'i-lucide-loader-circle', kelas: 'animate-spin text-gold-deep', teks: 'Menyimpan…' },
  tersimpan: { icon: 'i-lucide-circle-check', kelas: 'text-success', teks: 'Tersimpan' },
  gagal: { icon: 'i-lucide-circle-alert', kelas: 'text-error', teks: 'Ada yang tidak tersimpan' },
}
</script>

<template>
  <div
    role="status"
    aria-live="polite"
    class="pointer-events-none fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-2 lg:bottom-6 lg:left-auto lg:right-6 print:hidden"
  >
    <p
      v-if="kabar"
      class="flex max-w-full items-center gap-2 rounded-full border border-default bg-default px-3.5 py-2 text-sm font-semibold text-highlighted shadow-lg sm:max-w-sm"
    >
      <UIcon
        name="i-lucide-user-pen"
        class="size-4 shrink-0 text-info"
      />
      <span class="min-w-0 truncate">{{ kabar }}</span>
    </p>
    <p
      v-if="status"
      class="flex items-center gap-2 rounded-full border border-default bg-default px-3.5 py-2 text-sm font-semibold text-highlighted shadow-lg"
    >
      <UIcon
        :name="ISI[status].icon"
        class="size-4 shrink-0"
        :class="ISI[status].kelas"
      />
      {{ ISI[status].teks }}
    </p>
  </div>
</template>
