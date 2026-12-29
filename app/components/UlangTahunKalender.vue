<!--
  A small month calendar beside the birthday list: gold days have birthdays or company anniversaries
  (with how many), a click shows the names under it. The big shared calendar (KalenderBulan) needs the
  full page width.
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import { hutDiBulan, namaBarisUltah, ultahDiBulan } from '~/utils/ulang-tahun'
import { geserBulan, selBulan } from '~/utils/kalender'
import { BULAN, fTglP } from '~/utils/format'

const props = defineProps<{ clients: ClientMkt[], hari: string }>()
const emit = defineEmits<{ lihat: [id: string] }>()

const bulan = ref(props.hari.slice(0, 7))
const pilih = ref('')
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
const dipilih = computed(() => isi.value.get(pilih.value) ?? [])

function geser(n: number) {
  bulan.value = geserBulan(bulan.value, n)
  pilih.value = ''
}
</script>

<template>
  <AppPanel>
    <template #head>
      <div class="flex w-full items-center justify-between gap-2">
        <UButton
          icon="i-lucide-chevron-left"
          color="neutral"
          variant="ghost"
          aria-label="Bulan sebelumnya"
          @click="geser(-1)"
        />
        <h2 class="text-lg font-bold text-highlighted">
          {{ judul }}
        </h2>
        <UButton
          icon="i-lucide-chevron-right"
          color="neutral"
          variant="ghost"
          aria-label="Bulan berikutnya"
          @click="geser(1)"
        />
      </div>
    </template>

    <div class="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted">
      <span
        v-for="h in ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']"
        :key="h"
        class="py-1"
      >{{ h }}</span>
    </div>
    <div class="grid grid-cols-7 gap-1 text-center text-sm">
      <template
        v-for="(s, i) in selBulan(bulan)"
        :key="`${bulan}-${i}`"
      >
        <span
          v-if="!s.tgl"
          aria-hidden="true"
        />
        <button
          v-else-if="isi.has(s.tgl)"
          type="button"
          class="num grid aspect-square place-content-center rounded-field bg-gold-soft font-bold text-gold-deep transition-colors hover:bg-gold/25"
          :class="[s.tgl === hari && 'ring-2 ring-inset ring-gold', pilih === s.tgl && 'bg-primary text-white hover:bg-primary']"
          :aria-pressed="pilih === s.tgl"
          :aria-label="`${fTglP(s.tgl)}, ${isi.get(s.tgl)!.length} ulang tahun atau HUT`"
          @click="pilih = pilih === s.tgl ? '' : s.tgl"
        >
          {{ s.d }}
          <span class="text-[10px] leading-none">{{ isi.get(s.tgl)!.length }}</span>
        </button>
        <span
          v-else
          class="num grid aspect-square place-content-center rounded-field"
          :class="s.tgl === hari && 'ring-2 ring-inset ring-gold font-bold'"
        >{{ s.d }}</span>
      </template>
    </div>

    <ul
      v-if="dipilih.length"
      class="mt-4 divide-y divide-default border-t border-default"
    >
      <li
        v-for="x in dipilih"
        :key="`${x.hut ? 'hut' : 'ultah'}:${x.c.id}`"
      >
        <button
          type="button"
          class="w-full py-2.5 text-left"
          @click="emit('lihat', x.c.id)"
        >
          <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span class="font-semibold text-highlighted">{{ namaBarisUltah(x) }}</span>
            <AppStatus
              v-if="x.hut"
              color="gold"
              icon="i-lucide-party-popper"
              size="sm"
            >
              HUT perusahaan
            </AppStatus>
          </span>
          <span class="num block text-sm text-muted">{{ fTglP(pilih) }} · {{ x.c.hp || 'Tanpa nomor' }}</span>
        </button>
      </li>
    </ul>
  </AppPanel>
</template>
