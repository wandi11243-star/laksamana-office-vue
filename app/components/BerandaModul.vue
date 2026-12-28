<!--
  One module card on Beranda: the old launcher's card in Miro skin, kept
  minimal — icon tile, then name over a short description, arrow on the right,
  as in the old Office launcher; the module's screens live in its own sidebar,
  not on the card. Desktop shows five low tiles per row, six from xl, all the same height (keep `desc` in utils/modul.ts short). A module
  without its page yet shows "Segera" and has no link.

  Beranda carries the Laksamana gold (owner request, Nov 2026) in a deep-gold
  description and the old launcher's icon tile for every module (`ubin-emas`
  in main.css: the exact gold gradient, white glyph, gold shadow). Under the
  cursor a ready card lifts slightly, takes a faint gold wash, a gold border,
  icon ring and arrow.
-->
<script setup lang="ts">
import type { Modul } from '~/utils/modul'

const props = defineProps<{ m: Modul & { to: string, ready: boolean } }>()

const buka = () => {
  if (props.m.ready) navigateTo(props.m.to)
}
</script>

<template>
  <div
    class="group flex min-h-11 flex-col items-center gap-2 rounded-panel border border-transparent bg-default p-2 text-center shadow-panel transition duration-200 ease-laks lg:h-24 min-[90rem]:h-[5.25rem] lg:flex-row lg:gap-3 lg:px-3.5 lg:py-3 lg:text-left"
    :class="m.ready
      ? 'cursor-pointer hover:-translate-y-0.5 hover:border-gold hover:bg-gold-soft/20 hover:shadow-panel-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40'
      : 'opacity-60'"
    :role="m.ready ? 'link' : undefined"
    :tabindex="m.ready ? 0 : undefined"
    :aria-disabled="!m.ready || undefined"
    @click="buka"
    @keydown.enter="buka"
  >
    <span
      class="ubin-emas size-[38px] rounded-[11px]"
    >
      <UIcon
        :name="m.icon"
        class="size-5"
      />
    </span>
    <div class="w-full lg:min-w-0 lg:flex-1">
      <!-- Never clipped: a long name ("Task Management") wraps whole instead of "…". -->
      <h3 class="text-balance break-words text-sm font-semibold leading-tight text-highlighted min-[90rem]:text-[15px]">
        {{ m.label }}
      </h3>
      <p class="mt-0.5 hidden text-[11px] font-semibold uppercase leading-snug tracking-wide text-gold-deep lg:line-clamp-2">
        {{ m.desc }}
      </p>
    </div>
    <UIcon
      v-if="m.ready"
      name="i-lucide-arrow-right"
      class="hidden size-4 shrink-0 text-dimmed transition group-hover:translate-x-0.5 group-hover:text-gold min-[106rem]:block"
    />
    <span
      v-else
      class="shrink-0 rounded-full border border-default px-2 py-0.5 text-xs text-dimmed lg:px-2.5 lg:py-1"
    >Segera</span>
  </div>
</template>
