<!--
  Database Klien › Analitik › Per bulan: the omset of held events for the last 12 months as one row of columns
  (28 Dec 2026; it was 12 stacked bars, almost a screen tall). One series, so one colour and no legend. Hover,
  focus or tap a column: it darkens and the line under the chart reads that month's omset, events and new
  clients (the latest month so far until then: a chosen year still running has months to come, drawn empty with
  a faint label). "Lihat angka" opens the same months as a table.
  Columns stretch with the panel, so the chart fills a phone and a laptop alike. With `dari` (a "last N months"
  period shorter than the chart) the months before it turn grey: the 12-month trend stays, the counted months show.
-->
<script setup lang="ts">
import type { BulanAnalitikMkt } from '~/utils/klien-analitik'
import { BLN, hariIni, rupiah } from '~/utils/format'

const props = defineProps<{ bulan: BulanAnalitikMkt[], dari?: string }>()
/** In the chosen period (the month the period starts in counts). */
const masuk = (b: BulanAnalitikMkt) => !props.dari || b.bulan >= props.dari.slice(0, 7)

const namaBulan = (b: string) => `${BLN[Number(b.slice(5, 7)) - 1]} ${b.slice(0, 4)}`
/** "12 jt", "1,5 M": the axis ticks. */
function pendek(n: number): string {
  const f = (v: number) => v.toLocaleString('id-ID', { maximumFractionDigits: v < 10 ? 1 : 0 })
  if (n >= 1e9) return `${f(n / 1e9)} M`
  if (n >= 1e6) return `${f(n / 1e6)} jt`
  if (n >= 1e3) return `${f(n / 1e3)} rb`
  return f(n)
}
/** The axis top: the highest month rounded up to a clean number, so the ticks read 0 / half / top. */
const atas = computed(() => {
  const m = Math.max(0, ...props.bulan.map(b => b.nilai))
  if (m <= 0) return 1
  const p = 10 ** Math.floor(Math.log10(m))
  const langkah = [1, 2, 2.5, 5, 10].find(k => k * p >= m)! * p
  return langkah
})
const tinggi = (n: number) => `${Math.max(0, Math.min(100, (n / atas.value) * 100))}%`
const kosong = computed(() => !props.bulan.some(b => b.nilai > 0))

const bulanIni = hariIni().slice(0, 7)
const nanti = (b: BulanAnalitikMkt) => b.bulan > bulanIni
const sorot = ref(-1)
const akhir = computed(() => {
  const i = props.bulan.findLastIndex(b => !nanti(b))
  return i >= 0 ? i : props.bulan.length - 1
})
const dibaca = computed(() => props.bulan[sorot.value >= 0 ? sorot.value : akhir.value])
const tabel = ref(false)
</script>

<template>
  <div>
    <div
      v-if="!tabel"
      class="flex gap-2"
    >
      <!-- y axis: the top, half and zero -->
      <div class="num flex h-48 shrink-0 flex-col justify-between pb-0 text-right text-[11px] text-muted">
        <span class="-translate-y-1/2">{{ kosong ? '' : pendek(atas) }}</span>
        <span>{{ kosong ? '' : pendek(atas / 2) }}</span>
        <span class="translate-y-1/2">0</span>
      </div>
      <div class="min-w-0 flex-1">
        <div
          class="relative h-48 border-b border-default"
          role="group"
          aria-label="Omset event selesai per bulan"
          @mouseleave="sorot = -1"
        >
          <!-- hairline grid at the top and half -->
          <div class="pointer-events-none absolute inset-x-0 top-0 border-t border-default" />
          <div class="pointer-events-none absolute inset-x-0 top-1/2 border-t border-default" />
          <div class="relative flex h-full">
            <button
              v-for="(b, i) in bulan"
              :key="b.bulan"
              type="button"
              class="group flex h-full min-w-0 flex-1 items-end justify-center focus-visible:outline-none"
              :aria-label="`${namaBulan(b.bulan)}: ${rupiah(b.nilai)}, ${b.event} event, ${b.klienBaru} klien baru`"
              :aria-pressed="sorot === i"
              @mouseenter="sorot = i"
              @focus="sorot = i"
              @click="sorot = i"
            >
              <span
                class="block w-3/5 max-w-6 rounded-t-[4px] transition-[height,background-color] duration-300 group-focus-visible:ring-2 group-focus-visible:ring-primary"
                :class="[sorot === i ? (masuk(b) ? 'bg-gold-deep' : 'bg-(--ui-text-dimmed)') : masuk(b) ? 'bg-gold' : 'bg-(--ui-border-accented)', b.nilai > 0 ? '' : 'opacity-0']"
                :style="{ height: tinggi(b.nilai) }"
              />
            </button>
          </div>
        </div>
        <div class="flex pt-1.5">
          <span
            v-for="(b, i) in bulan"
            :key="b.bulan"
            class="num min-w-0 flex-1 text-center text-[10px] sm:text-[11px]"
            :class="sorot === i ? 'font-bold text-highlighted' : nanti(b) ? 'text-dimmed' : 'text-muted'"
          >{{ BLN[Number(b.bulan.slice(5, 7)) - 1] }}</span>
        </div>
      </div>
    </div>

    <table
      v-else
      class="w-full text-sm"
    >
      <thead>
        <tr class="text-left text-xs text-muted">
          <th class="py-1.5 pr-3 font-medium">
            Bulan
          </th>
          <th class="py-1.5 pr-3 text-right font-medium">
            Omset
          </th>
          <th class="py-1.5 pr-3 text-right font-medium">
            Event
          </th>
          <th class="py-1.5 text-right font-medium">
            Klien baru
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="b in bulan"
          :key="b.bulan"
          class="border-t border-default"
        >
          <td class="py-1.5 pr-3 whitespace-nowrap">
            {{ namaBulan(b.bulan) }}
          </td>
          <td class="num py-1.5 pr-3 text-right whitespace-nowrap">
            {{ rupiah(b.nilai) }}
          </td>
          <td class="num py-1.5 pr-3 text-right">
            {{ b.event }}
          </td>
          <td class="num py-1.5 text-right">
            {{ b.klienBaru }}
          </td>
        </tr>
      </tbody>
    </table>

    <div class="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <p
        v-if="!tabel && dibaca"
        class="text-sm"
        aria-live="polite"
      >
        <b class="text-highlighted">{{ namaBulan(dibaca.bulan) }}</b>
        <span class="num text-gold-deep"> · {{ rupiah(dibaca.nilai) }}</span>
        <span class="num text-muted"> · {{ dibaca.event }} event · {{ dibaca.klienBaru }} klien baru</span>
      </p>
      <span v-else />
      <UButton
        :label="tabel ? 'Lihat grafik' : 'Lihat angka'"
        :icon="tabel ? 'i-lucide-chart-column' : 'i-lucide-table'"
        color="neutral"
        variant="link"
        size="sm"
        class="normal-case"
        @click="tabel = !tabel"
      />
    </div>
  </div>
</template>
