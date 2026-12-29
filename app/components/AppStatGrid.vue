<!-- The KPI row: as many stat cards as fit, at least 170px each.
  While `loading`, skeleton cells with the same card shape stand in for the
  slot, so the page never flashes "0" before the first fetch resolves.
  `ringkas` (28 Dec 2026, the user: the cards "terlalu besar dan makan banyak tempat"): every card inside becomes the
  short one-row card of AppStat (icon beside the number), about half as tall, with tighter gaps. -->
<script setup lang="ts">
import { STAT_RINGKAS } from '~/utils/stat-ringkas'

const props = withDefaults(defineProps<{
  /** Show pulsing skeleton cells instead of the slot (first load). */
  loading?: boolean
  /** How many skeleton cells to render while loading. */
  count?: number
  /**
   * Keep all 6-7 cards on ONE row from 1280px up, with a tighter card, instead
   * of wrapping the last one onto its own line (owner request, Nov 2026).
   * Narrower screens use four per row (two on a phone).
   */
  satuBaris?: boolean
  /** Short cards: icon beside the number, one line of context (AppStat › ringkas). */
  ringkas?: boolean
}>(), { loading: false, count: 4, satuBaris: false, ringkas: false })
provide(STAT_RINGKAS, computed(() => props.ringkas))
</script>

<template>
  <div
    class="grid grid-cols-2 gap-3"
    :class="ringkas
      // Short cards: as many as fit (at least 190px), or with satuBaris all on one row from 1280px up, where the
      // icon tiles step aside so six or seven numbers still fit.
      ? (satuBaris ? 'mb-4 sm:grid-cols-4 lg:gap-4 xl:grid-flow-col xl:auto-cols-fr xl:grid-cols-none xl:[&_[data-ikon]]:hidden' : 'mb-4 sm:grid-cols-[repeat(auto-fit,minmax(190px,1fr))] lg:gap-4')
      : (satuBaris ? 'mb-6 sm:grid-cols-4 xl:grid-flow-col xl:auto-cols-fr xl:grid-cols-none xl:*:p-4' : 'mb-6 sm:grid-cols-[repeat(auto-fit,minmax(170px,1fr))] lg:gap-6')"
  >
    <template v-if="loading">
      <div
        v-for="i in count"
        :key="i"
        role="status"
        aria-label="Memuat statistik"
        class="animate-pulse rounded-panel bg-default shadow-panel"
        :class="ringkas ? 'flex items-center gap-3 px-4 py-3' : 'p-5'"
      >
        <template v-if="ringkas">
          <div class="size-8 shrink-0 rounded-lg bg-muted" />
          <div class="min-w-0 flex-1">
            <div class="h-3 w-20 rounded bg-muted" />
            <div class="mt-1.5 h-6 w-24 max-w-full rounded bg-muted" />
          </div>
        </template>
        <template v-else>
          <div class="mb-4 size-10 rounded-lg bg-muted" />
          <div class="h-3 w-24 rounded bg-muted" />
          <div class="mt-2 h-9 w-20 rounded bg-muted" />
          <div class="mt-1.5 h-4 w-32 max-w-full rounded bg-muted" />
        </template>
      </div>
    </template>
    <slot v-else />
  </div>
</template>
