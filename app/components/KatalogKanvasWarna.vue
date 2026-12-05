<!--
  Colour picker of the Katalog design editor: the palette swatches, a
  "transparent" chip when the colour may be empty, and the browser's own
  colour input for anything else.
-->
<script setup lang="ts">
import { PALET_KANVAS } from '~/utils/katalog-kanvas'

defineProps<{ boleh?: boolean }>()
const warna = defineModel<string | undefined>()
const hex = computed(() => (/^#[0-9a-f]{6}$/i.test(warna.value ?? '') ? warna.value! : '#000000'))
</script>

<template>
  <div class="flex flex-wrap items-center gap-1.5">
    <button
      v-if="boleh"
      type="button"
      class="flex size-7 items-center justify-center rounded-md border bg-default"
      :class="!warna ? 'border-primary ring-2 ring-primary' : 'border-default'"
      title="Tanpa warna"
      aria-label="Tanpa warna"
      @click="warna = undefined"
    >
      <UIcon
        name="i-lucide-ban"
        class="size-4 text-error"
      />
    </button>
    <button
      v-for="w in PALET_KANVAS"
      :key="w"
      type="button"
      class="size-7 rounded-md border"
      :class="warna?.toLowerCase() === w ? 'border-primary ring-2 ring-primary' : 'border-default'"
      :style="{ background: w }"
      :title="w"
      :aria-label="`Warna ${w}`"
      @click="warna = w"
    />
    <label
      class="relative flex size-7 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-default bg-default"
      title="Warna lain"
    >
      <UIcon
        name="i-lucide-pipette"
        class="size-4 text-muted"
      />
      <input
        type="color"
        :value="hex"
        class="absolute inset-0 cursor-pointer opacity-0"
        aria-label="Pilih warna lain"
        @input="warna = ($event.target as HTMLInputElement).value"
      >
    </label>
  </div>
</template>
