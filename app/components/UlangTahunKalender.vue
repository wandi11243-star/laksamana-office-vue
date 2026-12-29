<!--
  A small month calendar at the top right of the birthday page (owner, 29 Dec 2026: smaller and up there, so
  marketing does not scroll to it): gold days have birthdays or company anniversaries (a badge says how many), a click
  shows the names in a small box over the page, so nothing under the calendar moves. The big shared calendar (KalenderBulan) needs the full page width.
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import { hutDiBulan, namaBarisUltah, ultahDiBulan } from '~/utils/ulang-tahun'
import { geserBulan, selBulan } from '~/utils/kalender'
import { BULAN, fTglP } from '~/utils/format'

const props = defineProps<{ clients: ClientMkt[], hari: string }>()
const emit = defineEmits<{ lihat: [id: string] }>()

const bulan = ref(props.hari.slice(0, 7))
/** Each day's birthdays, then its company anniversaries (`hut`). */
const isi = computed(() => {
  const out = new Map<string, { c: ClientMkt, hut: boolean }[]>()
  const tambah = (peta: Map<string, ClientMkt[]>, hut: boolean) => {
    for (const [tgl, cs] of peta) out.set(tgl, [...(out.get(tgl) ?? []), ...cs.map(c => ({ c, hut }))])
  }
  tambah(ultahDiBulan(props.clients, bulan.value), false)
  tambah(hutDiBulan(props.clients, bulan.value), true)
  return out
})
const judul = computed(() => `${BULAN[Number(bulan.value.slice(5, 7)) - 1]} ${bulan.value.slice(0, 4)}`)

function geser(n: number) {
  bulan.value = geserBulan(bulan.value, n)
}
</script>

<template>
  <AppPanel
    flush
    class="p-3"
  >
    <div class="mb-1 flex items-center justify-between gap-2">
      <UButton
        icon="i-lucide-chevron-left"
        color="neutral"
        variant="ghost"
        size="xs"
        aria-label="Bulan sebelumnya"
        @click="geser(-1)"
      />
      <h2 class="text-sm font-bold text-highlighted">
        {{ judul }}
      </h2>
      <UButton
        icon="i-lucide-chevron-right"
        color="neutral"
        variant="ghost"
        size="xs"
        aria-label="Bulan berikutnya"
        @click="geser(1)"
      />
    </div>

    <div class="grid grid-cols-7 gap-0.5 text-center text-[11px] font-semibold text-muted">
      <span
        v-for="h in ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']"
        :key="h"
      >{{ h }}</span>
    </div>
    <div class="mt-0.5 grid grid-cols-7 gap-0.5 text-center text-xs">
      <template
        v-for="(s, i) in selBulan(bulan)"
        :key="`${bulan}-${i}`"
      >
        <span
          v-if="!s.tgl"
          aria-hidden="true"
        />
        <UPopover v-else-if="isi.has(s.tgl)">
          <button
            type="button"
            class="num relative grid h-7 place-content-center rounded-field bg-gold-soft font-bold text-gold-deep transition-colors hover:bg-gold/25"
            :class="s.tgl === hari && 'ring-2 ring-inset ring-gold'"
            :aria-label="`${fTglP(s.tgl)}, ${isi.get(s.tgl)!.length} ulang tahun atau HUT`"
          >
            {{ s.d }}
            <span class="absolute -top-1 -right-0.5 grid h-3.5 min-w-3.5 place-content-center rounded-full bg-primary px-0.5 text-[9px] leading-none text-white">{{ isi.get(s.tgl)!.length }}</span>
          </button>
          <template #content>
            <ul class="max-h-64 w-60 divide-y divide-default overflow-y-auto px-3">
              <li
                v-for="x in isi.get(s.tgl)"
                :key="`${x.hut ? 'hut' : 'ultah'}:${x.c.id}`"
              >
                <button
                  type="button"
                  class="w-full py-2 text-left"
                  @click="emit('lihat', x.c.id)"
                >
                  <span class="block text-sm font-semibold text-highlighted">{{ namaBarisUltah(x) }}</span>
                  <span class="num block text-xs text-muted">{{ x.hut ? 'HUT perusahaan · ' : '' }}{{ fTglP(s.tgl) }} · {{ x.c.hp || 'Tanpa nomor' }}</span>
                </button>
              </li>
            </ul>
          </template>
        </UPopover>
        <span
          v-else
          class="num grid h-7 place-content-center rounded-field"
          :class="s.tgl === hari && 'ring-2 ring-inset ring-gold font-bold'"
        >{{ s.d }}</span>
      </template>
    </div>
  </AppPanel>
</template>
