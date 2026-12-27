<!--
  Version B of the ticket plan, the part above the drawing: floor, search, the
  size of the group and the status bar in two rows, so the plan itself starts on
  the first screen. What the counter rarely needs sits under "Lainnya".
-->
<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import type { ObjekDenah, SaringDenah } from '~/utils/event-denah'
import { tempatRombongan, tempatTerbesar } from '~/utils/event-rombongan'
import type { TempatRombongan } from '~/utils/event-rombongan'
import { angka } from '~/utils/format'

const props = defineProps<{
  /** the plan narrowed to the chosen area, signs included, every floor */
  objek: ObjekDenah[]
  lantaiAda: string[]
  pilihanArea: { value: string, label: string }[]
  kolom: { value: SaringDenah['kolom'], label: string }[]
  bisa3d: boolean
  dipilih: Set<string>
  /** where the group fits on this floor; empty while no size is given */
  tempat: TempatRombongan[]
  /** how many seats the search matches; null = no search */
  cocok: number | null
  menu: DropdownMenuItem[][]
  penuh: boolean
}>()
const emit = defineEmits<{ cari: [], pilih: [TempatRombongan], penuh: [] }>()
const lantai = defineModel<string>('lantai', { required: true })
const tampilan = defineModel<'2d' | '3d'>('tampilan', { required: true })
const area = defineModel<string>('area', { required: true })
const butuh = defineModel<number>('butuh', { required: true })
const saring = defineModel<SaringDenah>('saring', { required: true })

const diLantai = computed(() => props.objek.filter(o => o.floor === lantai.value))
const kursi = computed(() => diLantai.value.filter(o => o.kind !== 'area' && o.kind !== 'table'))
const terbesar = computed(() => (butuh.value && !props.tempat.length ? tempatTerbesar(diLantai.value) : undefined))
/** Another floor that does have room, when this one has none. */
const lantaiLain = computed(() => {
  if (!butuh.value || props.tempat.length) return undefined
  return props.lantaiAda.filter(l => l !== lantai.value)
    .map(l => ({ l, n: tempatRombongan(props.objek.filter(o => o.floor === l), butuh.value).length })).find(x => x.n)
})
const SARAN = 4
const terpilih = (t: TempatRombongan) => t.kursi.length === props.dipilih.size && t.kursi.every(k => props.dipilih.has(k.id))
const isiButuh = computed({ get: () => butuh.value, set: v => (butuh.value = Math.max(0, Math.floor(Number(v) || 0))) })
</script>

<template>
  <div class="mb-3 grid gap-2 max-sm:-mx-2">
    <div class="flex flex-wrap items-center gap-2 max-sm:gap-x-1">
      <AppSeg
        v-model="lantai"
        :options="lantaiAda.map(l => ({ value: l, label: `Lantai ${l}` }))"
      />
      <AppSeg
        v-if="bisa3d"
        v-model="tampilan"
        :options="[{ value: '2d', label: '2D', icon: 'i-lucide-map' }, { value: '3d', label: '3D', icon: 'i-lucide-box' }]"
      />
      <UInput
        v-model="saring.q"
        icon="i-lucide-search"
        placeholder="Cari meja, kursi, nama, atau HP"
        aria-label="Cari meja, kursi, nama, atau nomor HP"
        class="min-w-36 flex-1"
        @keyup.enter="emit('cari')"
      />
      <USelect
        v-model="area"
        :items="pilihanArea"
        aria-label="Area"
        class="w-34 max-sm:flex-1"
      />
      <label class="flex items-center gap-2 text-sm font-semibold whitespace-nowrap text-highlighted">
        <span>Butuh<span class="max-sm:hidden lg:max-2xl:hidden"> berapa kursi?</span></span>
        <UInputNumber
          v-model="isiButuh"
          :min="0"
          :max="99"
          :format-options="{ useGrouping: false }"
          class="w-26"
          aria-label="Butuh berapa kursi"
        />
        <span class="sm:max-lg:hidden 2xl:hidden">kursi</span>
      </label>
      <UButton
        v-if="tampilan === '2d'"
        color="neutral"
        variant="outline"
        :icon="penuh ? 'i-lucide-minimize' : 'i-lucide-maximize'"
        class="size-11 justify-center"
        :aria-label="penuh ? 'Keluar dari layar penuh' : 'Layar penuh'"
        :title="penuh ? 'Keluar dari layar penuh' : 'Layar penuh'"
        @click="emit('penuh')"
      />
      <UDropdownMenu
        v-if="menu.length"
        :items="menu"
        :content="{ align: 'end' }"
      >
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-ellipsis"
          class="size-11 justify-center"
          aria-label="Lainnya"
          title="Lainnya"
        />
      </UDropdownMenu>
    </div>

    <EventDenahStatus
      v-if="tampilan === '2d'"
      v-model="saring.status"
      :kursi="kursi"
    />

    <div
      v-if="butuh"
      class="flex flex-wrap items-center gap-1.5 text-sm"
      role="status"
    >
      <template v-if="tempat.length">
        <span class="me-1 text-muted"><b class="text-highlighted num">{{ angka(tempat.length) }} tempat</b> muat {{ angka(butuh) }} orang. Terdekat ke stage:</span>
        <button
          v-for="t in tempat.slice(0, SARAN)"
          :key="t.id"
          type="button"
          :aria-pressed="terpilih(t)"
          class="min-h-9 rounded-full border px-3 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary"
          :class="terpilih(t) ? 'border-transparent bg-denah-pilih text-white' : 'border-default bg-default text-highlighted hover:bg-muted'"
          @click="emit('pilih', t)"
        >
          {{ t.nama }} <span class="font-normal num">· {{ t.kosong.length }} kosong</span>
        </button>
      </template>
      <template v-else>
        <span class="text-muted">Tidak ada meja di Lantai {{ lantai }} yang muat {{ angka(butuh) }} orang<template v-if="terbesar">, paling banyak {{ terbesar.nama }} dengan {{ angka(terbesar.kosong) }} kursi kosong</template>.</span>
        <UButton
          v-if="lantaiLain"
          color="neutral"
          variant="outline"
          size="sm"
          @click="lantai = lantaiLain.l"
        >
          Lihat Lantai {{ lantaiLain.l }} ({{ angka(lantaiLain.n) }} tempat)
        </UButton>
      </template>
    </div>
    <div
      v-if="saring.q.trim()"
      class="flex flex-wrap items-center gap-2 text-sm text-muted"
      role="status"
    >
      <span class="num">{{ cocok ? `${angka(cocok)} kursi cocok` : 'Tidak ada kursi yang cocok' }}, dicari di</span>
      <AppSeg
        v-model="saring.kolom"
        size="sm"
        :options="kolom"
      />
    </div>
  </div>
</template>
