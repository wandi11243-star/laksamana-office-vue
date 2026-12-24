<!--
  One floor of a ticketed event, drawn at a fixed scale: on a phone the plan is
  panned inside its box, never squeezed to the screen. Tap a seat to pick it,
  tap a table to pick all its free seats.
-->
<script setup lang="ts">
import { STATUS_KURSI, kunciMeja, ringkasMeja, titikWajik, ukuranDenah } from '~/utils/event-denah'
import type { ObjekDenah } from '~/utils/event-denah'

const props = defineProps<{
  /** objects of ONE floor */
  objek: ObjekDenah[]
  dipilih: Set<string>
  /** ids that match the search; null = no filter */
  cocok: Set<string> | null
}>()
const emit = defineEmits<{ kursi: [ObjekDenah], meja: [ObjekDenah[]] }>()

const skala = ref(1)
const kotak = ref<HTMLElement>()
const ukuran = computed(() => ukuranDenah(props.objek))
const kursiMeja = computed(() => {
  const m = new Map<string, ObjekDenah[]>()
  for (const o of props.objek) {
    if (o.kind !== 'seat' || !o.meja) continue
    m.set(kunciMeja(o), [...(m.get(kunciMeja(o)) ?? []), o])
  }
  return m
})
const meja = computed(() => props.objek.filter(o => o.kind === 'table').map((o) => {
  const kursi = kursiMeja.value.get(kunciMeja({ floor: o.floor, meja: o.label })) ?? []
  return { o, kursi, ...ringkasMeja(kursi) }
}))
const area = computed(() => props.objek.filter(o => o.kind === 'area'))
const kursi = computed(() => props.objek.filter(o => o.kind !== 'area' && o.kind !== 'table'))

const WARNA_MEJA = {
  tanpa: ['fill-white stroke-meja-kosong-line', 'fill-meja-lain'],
  kosong: ['fill-meja-kosong stroke-meja-kosong-line', 'fill-meja-kosong-ink'],
  sisa: ['fill-meja-sisa stroke-meja-sisa', 'fill-white'],
  penuh: ['fill-meja-confirmed stroke-meja-kosong-ink', 'fill-white'],
} as const

const zoom = (kali: number) => (skala.value = Math.min(1.6, Math.max(0.2, skala.value * kali)))
function lihatSemua() {
  if (kotak.value) skala.value = Math.min(1, (kotak.value.clientWidth - 2) / ukuran.value.w)
}
/** Centre the box on an object (search result). */
function keObjek(o: ObjekDenah) {
  const el = kotak.value
  if (!el) return
  el.scrollTo({ left: (o.x + o.w / 2) * skala.value - el.clientWidth / 2, top: (o.y + o.h / 2) * skala.value - el.clientHeight / 2, behavior: 'smooth' })
}
defineExpose({ keObjek })
</script>

<template>
  <div>
    <div class="mb-2 flex flex-wrap items-center gap-2">
      <UButton
        color="neutral"
        variant="outline"
        icon="i-lucide-zoom-out"
        class="size-11 justify-center"
        aria-label="Perkecil denah"
        @click="zoom(0.8)"
      />
      <UButton
        color="neutral"
        variant="outline"
        icon="i-lucide-zoom-in"
        class="size-11 justify-center"
        aria-label="Perbesar denah"
        @click="zoom(1.25)"
      />
      <UButton
        color="neutral"
        variant="outline"
        class="min-h-11"
        @click="lihatSemua"
      >
        Lihat semua
      </UButton>
      <span class="text-xs text-muted">Geser denah ke samping atau ke bawah.</span>
    </div>
    <div
      ref="kotak"
      class="max-h-[70dvh] overflow-auto overscroll-contain rounded-panel border border-default bg-muted"
    >
      <svg
        :width="ukuran.w * skala"
        :height="ukuran.h * skala"
        :viewBox="`0 0 ${ukuran.w} ${ukuran.h}`"
        class="block select-none"
      >
        <g
          v-for="a in area"
          :key="a.id"
        >
          <rect
            :x="a.x"
            :y="a.y"
            :width="a.w"
            :height="a.h"
            rx="14"
            class="fill-meja-kosong-line"
          />
          <text
            :x="a.x + a.w / 2"
            :y="a.y + a.h / 2"
            text-anchor="middle"
            dominant-baseline="central"
            class="fill-meja-kosong-ink font-bold"
            :font-size="Math.min(44, a.w / 9)"
          >{{ a.label }}</text>
        </g>
        <g
          v-for="m in meja"
          :key="m.o.id"
          :class="m.kosong ? 'cursor-pointer' : ''"
          :opacity="cocok && !m.kursi.some(k => cocok!.has(k.id)) ? 0.25 : 1"
          @click="m.kosong && emit('meja', m.kursi.filter(k => k.status === 'free'))"
        >
          <ellipse
            v-if="m.o.shape === 'circle'"
            :cx="m.o.x + m.o.w / 2"
            :cy="m.o.y + m.o.h / 2"
            :rx="m.o.w / 2"
            :ry="m.o.h / 2"
            :class="WARNA_MEJA[m.keadaan][0]"
            :stroke-width="m.keadaan === 'penuh' ? 5 : 2"
          />
          <polygon
            v-else-if="m.o.shape === 'diamond'"
            :points="titikWajik(m.o)"
            :class="WARNA_MEJA[m.keadaan][0]"
            :stroke-width="m.keadaan === 'penuh' ? 5 : 2"
          />
          <rect
            v-else
            :x="m.o.x"
            :y="m.o.y"
            :width="m.o.w"
            :height="m.o.h"
            rx="12"
            :class="WARNA_MEJA[m.keadaan][0]"
            :stroke-width="m.keadaan === 'penuh' ? 5 : 2"
          />
          <text
            :x="m.o.x + m.o.w / 2"
            :y="m.o.y + m.o.h / 2 - 8"
            text-anchor="middle"
            dominant-baseline="central"
            class="text-[20px] font-extrabold"
            :class="WARNA_MEJA[m.keadaan][1]"
          >{{ m.o.label }}</text>
          <text
            :x="m.o.x + m.o.w / 2"
            :y="m.o.y + m.o.h / 2 + 14"
            text-anchor="middle"
            dominant-baseline="central"
            class="text-[13px] font-semibold"
            :class="WARNA_MEJA[m.keadaan][1]"
          >{{ m.teks }}</text>
        </g>
        <g
          v-for="k in kursi"
          :key="k.id"
          class="cursor-pointer"
          role="button"
          :aria-label="`Kursi ${k.label}${k.meja ? `, meja ${k.meja}` : ''}, ${STATUS_KURSI[k.status ?? 'free'].label}`"
          :opacity="cocok && !cocok.has(k.id) ? 0.25 : 1"
          @click="emit('kursi', k)"
        >
          <circle
            :cx="k.x + k.w / 2"
            :cy="k.y + k.h / 2"
            :r="k.w / 2"
            :class="STATUS_KURSI[k.status ?? 'free'].isi"
            stroke-width="2"
          />
          <circle
            v-if="dipilih.has(k.id)"
            :cx="k.x + k.w / 2"
            :cy="k.y + k.h / 2"
            :r="k.w / 2 + 4"
            class="fill-none stroke-primary"
            stroke-width="5"
          />
          <text
            :x="k.x + k.w / 2"
            :y="k.y + k.h / 2"
            text-anchor="middle"
            dominant-baseline="central"
            class="text-[15px] font-bold"
            :class="STATUS_KURSI[k.status ?? 'free'].tulis"
          >{{ k.label }}</text>
          <text
            v-if="STATUS_KURSI[k.status ?? 'free'].tanda"
            :x="k.x + k.w - 3"
            :y="k.y + 6"
            text-anchor="middle"
            dominant-baseline="central"
            class="fill-meja-kosong-ink text-[16px] font-extrabold"
          >{{ STATUS_KURSI[k.status ?? 'free'].tanda }}</text>
        </g>
      </svg>
    </div>
    <ul class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      <li
        v-for="(s, kunci) in STATUS_KURSI"
        :key="kunci"
        class="flex items-center gap-1.5"
      >
        <svg
          width="16"
          height="16"
          aria-hidden="true"
        ><circle
          cx="8"
          cy="8"
          r="7"
          :class="s.isi"
        /></svg>
        {{ s.label }}<template v-if="s.tanda">
          ({{ s.tanda }})
        </template>
      </li>
    </ul>
  </div>
</template>
