<!--
  Pictures attached to the event briefing, drawn in the printable Overview:
  images as a grid with their caption, PDFs as a link.
-->
<script setup lang="ts">
import type { BerkasBrief } from '~/utils/event-briefing'
import { bukaBerkasEvent } from '~/composables/useEvent'

defineProps<{ daftar: BerkasBrief[] }>()
const gambar = (n: string) => /\.(jpe?g|png|webp|gif)$/i.test(n)
</script>

<template>
  <div
    v-if="daftar.length"
    class="mb-2 grid gap-3 sm:grid-cols-2"
  >
    <figure
      v-for="g in daftar"
      :key="g.key"
      class="break-inside-avoid"
    >
      <EventGambar
        v-if="gambar(g.name)"
        :file-key="g.key"
        :alt="g.ket || g.name"
        img-class="w-full rounded-field border border-default object-contain"
      />
      <button
        v-else
        type="button"
        class="text-primary-700 underline"
        @click="bukaBerkasEvent(g.key)"
      >
        {{ g.name }}
      </button>
      <figcaption
        v-if="g.ket"
        class="mt-1 text-center text-xs font-semibold text-muted"
      >
        {{ g.ket }}
      </figcaption>
    </figure>
  </div>
</template>
