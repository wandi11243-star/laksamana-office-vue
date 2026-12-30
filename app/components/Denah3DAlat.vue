<!--
  The camera buttons on a 3D plan: full screen, speed, the whole floor, nearer
  and further. Shared by the ticket plan and the Reservasi plan, and so are the
  speeds this device remembers.
-->
<script setup lang="ts">
import { useLocalStorage } from '@vueuse/core'
import type { Sensitivitas } from '~/utils/event-3d/kamera'

defineProps<{
  /** where the column starts on a phone, below what covers the top there; a class like `top-28` */
  mulai: string
  /** offers the full screen button */
  bisaPenuh: boolean
  penuh: boolean
  /** looking from a seat: only nearer and further are left */
  duduk: boolean
}>()
const emit = defineEmits<{
  penuh: []
  semua: []
  /** >1 = further away */
  zoom: [kali: number]
  /** the speeds, on opening and after every change */
  setel: [s: Sensitivitas]
}>()
/** the speed panel */
const buka = defineModel<boolean>('buka', { required: true })

const SETELAN: Sensitivitas = { putar: 1, geser: 1, zoom: 1 }
const setelan = useLocalStorage('lm-denah-3d', { ...SETELAN }, { mergeDefaults: true })
watch(setelan, s => emit('setel', s), { deep: true, immediate: true })
const GESERAN = [
  { kunci: 'putar', label: 'Putar', ket: '1 jari atau klik kiri' },
  { kunci: 'geser', label: 'Geser', ket: '2 jari, klik kanan, atau WASD' },
  { kunci: 'zoom', label: 'Dekat dan jauh', ket: 'cubit atau scroll' },
] as const
</script>

<template>
  <div
    class="absolute end-3 grid gap-1.5 sm:top-3"
    :class="mulai"
  >
    <UButton
      v-if="bisaPenuh"
      color="neutral"
      variant="outline"
      :icon="penuh ? 'i-lucide-minimize-2' : 'i-lucide-maximize-2'"
      class="size-11 justify-center shadow-panel"
      :aria-label="penuh ? 'Keluar dari layar penuh' : 'Layar penuh'"
      @click="emit('penuh')"
    />
    <template v-if="!duduk">
      <UButton
        color="neutral"
        variant="outline"
        icon="i-lucide-settings-2"
        class="size-11 justify-center shadow-panel"
        aria-label="Atur kamera"
        :aria-expanded="buka"
        @click="buka = !buka"
      />
      <UButton
        color="neutral"
        variant="outline"
        icon="i-lucide-home"
        class="size-11 justify-center shadow-panel"
        aria-label="Lihat seluruh lantai"
        @click="emit('semua')"
      />
    </template>
    <UButton
      color="neutral"
      variant="outline"
      icon="i-lucide-plus"
      class="size-11 justify-center shadow-panel max-sm:hidden"
      aria-label="Lebih dekat"
      @click="emit('zoom', 0.75)"
    />
    <UButton
      color="neutral"
      variant="outline"
      icon="i-lucide-minus"
      class="size-11 justify-center shadow-panel max-sm:hidden"
      aria-label="Lebih jauh"
      @click="emit('zoom', 1.33)"
    />
  </div>

  <div
    v-if="buka && !duduk"
    class="absolute end-16 top-3 z-10 grid w-[min(20rem,calc(100%-5rem))] gap-4 rounded-panel bg-default p-4 shadow-xl"
  >
    <p class="font-display text-base font-bold text-highlighted">
      Kecepatan kamera
    </p>
    <label
      v-for="g in GESERAN"
      :key="g.kunci"
      class="grid gap-1.5"
    >
      <span class="flex items-baseline justify-between gap-2 text-sm font-semibold text-highlighted">
        {{ g.label }}
        <span class="num text-xs text-muted">{{ Math.round(setelan[g.kunci] * 100) }}%</span>
      </span>
      <USlider
        v-model="setelan[g.kunci]"
        :min="0.3"
        :max="2.5"
        :step="0.1"
        :aria-label="`Kecepatan ${g.label.toLowerCase()}`"
      />
      <span class="text-xs text-muted">{{ g.ket }}</span>
    </label>
    <UButton
      color="neutral"
      variant="soft"
      class="min-h-10 justify-center"
      @click="setelan = { ...SETELAN }"
    >
      Kembalikan ke awal
    </UButton>
  </div>
</template>
