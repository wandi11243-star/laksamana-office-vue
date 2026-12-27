<!--
  The colours of the ticket plan, their meaning and how many seats of this floor
  have each: one press lights a status up, a second press clears it. Used by the
  3D map and by version B of the 2D plan.
-->
<script setup lang="ts">
import { SARING_STATUS, STATUS_KURSI } from '~/utils/event-denah'
import type { ObjekDenah, SaringStatus } from '~/utils/event-denah'
import { angka } from '~/utils/format'

const props = defineProps<{
  /** the seats of the floor on screen */
  kursi: ObjekDenah[]
  /** lies on the 3D picture: the buttons carry a shadow */
  melayang?: boolean
}>()
const status = defineModel<SaringStatus>({ required: true })

const jumlah = computed(() => {
  const n: Partial<Record<SaringStatus, number>> = { free: 0, penuh: 0 }
  for (const k of props.kursi) {
    const s = k.status ?? 'free'
    n[s] = (n[s] ?? 0) + 1
    if (s !== 'free') n.penuh!++
  }
  return n
})
/** The sign a seat's tag carries for this status, as on the 2D plan. */
const tanda = (s: SaringStatus) => (s && s !== 'penuh' ? STATUS_KURSI[s].tanda : '')
</script>

<template>
  <div
    class="grid grid-cols-4 gap-1 sm:flex sm:flex-wrap"
    :class="melayang ? 'sm:gap-1.5' : 'sm:gap-1'"
    role="group"
    aria-label="Keterangan warna dan sorot kursi"
  >
    <slot />
    <button
      v-for="s in SARING_STATUS"
      :key="s.nilai"
      type="button"
      :aria-pressed="status === s.nilai"
      :disabled="!jumlah[s.nilai] && status !== s.nilai"
      class="grid min-h-11 grid-cols-2 content-center items-center gap-x-1.5 rounded-field border px-0.5 text-[10.5px] leading-tight font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary sm:inline-flex sm:gap-2 sm:rounded-full sm:text-[13px]"
      :class="[status === s.nilai ? `${s.isi} border-transparent` : 'border-default bg-default text-highlighted enabled:hover:bg-muted', melayang ? 'shadow-panel sm:px-3' : 'sm:px-2.5']"
      @click="status = status === s.nilai ? '' : s.nilai"
    >
      <span
        class="grid size-4 place-items-center justify-self-end rounded-full text-[10px] leading-none font-extrabold"
        :class="s.titik"
        aria-hidden="true"
      >{{ tanda(s.nilai) }}</span>
      <span class="num sm:order-last">{{ angka(jumlah[s.nilai] ?? 0) }}</span>
      <span class="col-span-2 text-center whitespace-nowrap">
        <template v-if="s.pendek"><span :class="melayang && 'sm:hidden'">{{ s.pendek }}</span><span
          v-if="melayang"
          class="max-sm:hidden"
        >{{ s.label }}</span></template>
        <template v-else>{{ s.label }}</template>
      </span>
    </button>
  </div>
</template>
