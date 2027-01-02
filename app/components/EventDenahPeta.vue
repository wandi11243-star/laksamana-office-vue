<!--
  One floor of a ticketed event, drawn at a fixed scale: on a phone the plan is
  panned inside its box, never squeezed to the screen. Tap a seat to pick it,
  tap a table to act on its seats.
-->
<script setup lang="ts">
import { useEventListener, useResizeObserver } from '@vueuse/core'
import { STATUS_KURSI, kunciMeja, namaDiMeja, rapatkanDenah, ringkasMeja, bernama, titikWajik, ukuranDenah, urutArea, warnaArea } from '~/utils/event-denah'
import type { ObjekDenah } from '~/utils/event-denah'
import { mejaReguler } from '~/utils/event-reguler'

const props = defineProps<{
  /** objects of ONE floor */
  objek: ObjekDenah[]
  dipilih: Set<string>
  /** ids that match the search; null = no filter */
  cocok: Set<string> | null
  /** extra chairs per table (kunciMeja), marked "+2" on it */
  ekstra?: Map<string, number>
  /** the ticket plan: the whole floor fits the screen, picked seats solid blue, zoom on the plan, statuses explained above it */
  baru?: boolean
  /** the ticket plan on the whole screen */
  penuh?: boolean
  /** a tap on a Regular table (no seats, sold by quota) means something here */
  jualReguler?: boolean
}>()
const emit = defineEmits<{ kursi: [ObjekDenah], meja: [ObjekDenah[]], reguler: [] }>()

const skala = ref(1)
/** Room for the plan on the ticket plan, px; undefined = as tall as it is. */
const tinggi = ref<number>()
const kotak = ref<HTMLElement>()
const tampil = computed(() => rapatkanDenah(props.objek))
const ukuran = computed(() => {
  const u = ukuranDenah(tampil.value)
  if (!props.baru || !tampil.value.length) return { x: 0, y: 0, ...u }
  // the ticket plan trims the empty margin, so everything comes out a little bigger
  const [x, y] = [Math.min(...tampil.value.map(o => o.x)) - 16, Math.min(...tampil.value.map(o => o.y)) - 16]
  return { x, y, w: u.w - 24 - x, h: u.h - 24 - y }
})
const kursiMeja = computed(() => {
  const m = new Map<string, ObjekDenah[]>()
  for (const o of tampil.value) {
    if (o.kind !== 'seat' || !o.meja) continue
    m.set(kunciMeja(o), [...(m.get(kunciMeja(o)) ?? []), o])
  }
  return m
})
const meja = computed(() => tampil.value.filter(o => o.kind === 'table').map((o) => {
  // switched off in Ubah denah: grey, no seats, nothing to tap
  if (o.nonaktif) return { o, kursi: [] as ObjekDenah[], total: 0, kosong: 0, keadaan: 'nonaktif' as const, teks: 'Nonaktif' }
  const kursi = kursiMeja.value.get(kunciMeja({ floor: o.floor, meja: o.label })) ?? []
  // no seats of its own by design, so not a table that still misses them
  if (!kursi.length && mejaReguler(o)) return { o, kursi, total: 0, kosong: 0, keadaan: 'kosong' as const, teks: 'Regular' }
  return { o, kursi, ...ringkasMeja(kursi) }
}))
const nama = (o: ObjekDenah) => namaDiMeja(o, lebarKursi.value * 0.78)
/**
 * A table too small for the second line (61–69 on Lantai 2, two rows close together, or a name that takes two lines
 * itself, EX 1–10) shows its name only: the colour and the chairs still tell the rest.
 */
const tulisan = (m: { o: ObjekDenah, teks: string }) => (m.o.w >= 50 && m.o.h > 50 && nama(m.o).baris.length === 1 ? m.teks : '')
const area = computed(() => urutArea(tampil.value.filter(o => o.kind === 'area' && o.shape !== 'circle')))
/** A name in a tall narrow strip reads from bottom to top. */
const tegak = (a: ObjekDenah) => a.h > a.w * 2.5
/** Chairs drawn on the plan but not numbered yet: shown, never sold. */
const kursiTakDijual = computed(() => tampil.value.filter(o => o.kind === 'area' && o.shape === 'circle'))
/** A room's name moves to its foot when tables stand in the middle of it. */
function yNama(a: ObjekDenah) {
  const isi = tampil.value.some(o => o.kind === 'table' && o.x > a.x && o.x < a.x + a.w && o.y > a.y && o.y < a.y + a.h)
  return isi ? a.y + a.h - 28 : a.y + a.h / 2
}
const kursi = computed(() => tampil.value.filter(o => o.kind !== 'area' && o.kind !== 'table'))

/** A table stays furniture: wood while it has room, only tinted by its status once full. */
const WARNA_MEJA = {
  tanpa: ['fill-white stroke-meja-kosong-line', 'fill-meja-lain'],
  kosong: ['fill-seat-wood stroke-meja-kosong-ink', 'fill-meja-kosong-ink'],
  sisa: ['fill-seat-wood stroke-meja-sisa', 'fill-meja-kosong-ink'],
  unpaid: ['fill-meja-pending/35 stroke-meja-pending', 'fill-meja-kosong-ink'],
  partial: ['fill-meja-dp/30 stroke-meja-dp', 'fill-meja-kosong-ink'],
  paid: ['fill-meja-confirmed/30 stroke-meja-confirmed', 'fill-meja-kosong-ink'],
  checked_in: ['fill-meja-datang/30 stroke-meja-datang', 'fill-meja-kosong-ink'],
  locked: ['fill-meja-lain/35 stroke-meja-lain', 'fill-meja-kosong-ink'],
  online: ['fill-meja-sharing/30 stroke-meja-sharing', 'fill-meja-kosong-ink'],
  penuh: ['fill-meja-kosong-ink/35 stroke-meja-kosong-ink', 'fill-meja-kosong-ink'],
  nonaktif: ['fill-meja-lain/20 stroke-meja-lain', 'fill-meja-lain'],
} as const
/** A dashed edge: no chairs yet, or switched off. */
const putus = (keadaan: string) => (['tanpa', 'nonaktif'].includes(keadaan) ? '8 6' : undefined)
const tebal = (keadaan: string) => (['tanpa', 'kosong', 'nonaktif'].includes(keadaan) ? 2 : 7)

/** Plans differ in units (old ones draw seats 18 wide): sizes and zoom follow the seat. */
const lebarKursi = computed(() => kursi.value[0]?.w ?? 44)
/** "+2" for extra chairs, on the first spot of the table's edge no chair covers. */
const tandaEkstra = computed(() => meja.value.flatMap(({ o }) => {
  const n = props.ekstra?.get(kunciMeja({ floor: o.floor, meja: o.label }))
  if (!n) return []
  const [kiri, tengah, kanan] = [o.x, o.x + o.w / 2, o.x + o.w]
  const [atas, pusat, bawah] = [o.y, o.y + o.h / 2, o.y + o.h]
  const titik = [...(['circle', 'diamond'].includes(o.shape) ? [] : [[kanan, atas]]), [tengah, atas], [kanan, pusat], [tengah, bawah], [kiri, pusat]]
    .map(([x, y]) => ({ x: x!, y: y!, jarak: Math.min(...kursi.value.map(k => Math.hypot(k.x + k.w / 2 - x!, k.y + k.h / 2 - y!))) }))
  const bebas = titik.find(t => t.jarak >= lebarKursi.value * 1.1) ?? titik.reduce((a, b) => (b.jarak > a.jarak ? b : a))
  return [{ id: o.id, n, ...bebas }]
}))
function skalaAwal() {
  const lebar = kotak.value?.clientWidth
  if (!lebar) return
  tinggi.value = props.baru && (lebar >= 640 || props.penuh) ? ruangTinggi() : undefined
  // a phone keeps seats finger sized and pans; anything wider opens on the whole floor
  skala.value = lebar < 640 ? Math.min(2, 40 / lebarKursi.value) : skalaPas(lebar)
}
/** The scale that shows the whole floor: as wide as the box, on the ticket plan as tall as well and clear of the zoom buttons. */
const skalaPas = (lebar: number) => Math.min(1.6, (lebar - (tinggi.value ? 58 : 2)) / ukuran.value.w, tinggi.value ? (tinggi.value - 2) / ukuran.value.h : Infinity)
/** What is left under the buttons above the plan: on the whole screen down to the booking bar, otherwise one screen below the app's own bar. */
function ruangTinggi() {
  const atas = kotak.value!.getBoundingClientRect().top
  if (props.penuh) return Math.max(260, window.innerHeight - atas - (window.innerWidth < 640 ? 118 : 72))
  const panel = kotak.value!.closest('section')?.getBoundingClientRect().top ?? atas
  return Math.max(420, window.innerHeight - 72 - (atas - panel) - 16)
}
onMounted(skalaAwal)
watch(() => [props.objek[0]?.floor, props.baru, props.penuh], skalaAwal, { flush: 'post' })
useEventListener(window, 'resize', () => props.baru && skalaAwal())
// the box can settle after the window did (the sidebar comes or goes)
let lebarLama = 0
useResizeObserver(kotak, () => {
  const lebar = kotak.value?.offsetWidth ?? 0
  if (props.baru && lebarLama && lebar !== lebarLama) skalaAwal()
  lebarLama = lebar
})

const zoom = (kali: number) => (skala.value = Math.min(3, Math.max(0.2, skala.value * kali)))
const ALAT = [
  { label: 'Perbesar denah', icon: 'i-lucide-zoom-in', aksi: () => zoom(1.25) },
  { label: 'Perkecil denah', icon: 'i-lucide-zoom-out', aksi: () => zoom(0.8) },
  { label: 'Lihat semua', icon: 'i-lucide-scan', aksi: () => lihatSemua() },
]
/** The screen decides what a table tap does; it gets every seat of the table. */
const bisaReguler = (m: { o: ObjekDenah, kursi: ObjekDenah[] }) => Boolean(props.jualReguler && !m.kursi.length && !m.o.nonaktif && mejaReguler(m.o))
function tekanMeja(m: { o: ObjekDenah, kursi: ObjekDenah[] }) {
  if (m.kursi.length) emit('meja', m.kursi)
  else if (bisaReguler(m)) emit('reguler')
}
function lihatSemua() {
  if (kotak.value) skala.value = skalaPas(kotak.value.clientWidth)
}
/** Centre the box on an object (search result). */
function keObjek(asli: ObjekDenah) {
  const el = kotak.value
  const o = tampil.value.find(x => x.id === asli.id)
  if (!el || !o) return
  el.scrollTo({ left: (o.x + o.w / 2 - ukuran.value.x) * skala.value - el.clientWidth / 2, top: (o.y + o.h / 2 - ukuran.value.y) * skala.value - el.clientHeight / 2, behavior: 'smooth' })
}
/** Where a seat is on screen right now, and how many pixels a metre of the plan takes there. */
function letakKursi(id: string) {
  const r = kotak.value?.querySelector(`[data-kursi="${CSS.escape(id)}"] circle`)?.getBoundingClientRect()
  if (!r?.width) return undefined
  const [x, y] = [r.left + r.width / 2, r.top + r.height / 2]
  // the ring around a chair is half a metre wide
  return x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight ? undefined : { x, y, px: r.width / 0.52 }
}
/** Something above the plan changed height: fit again, unless the crew zoomed in themselves. */
function paskan() {
  const lebar = kotak.value?.clientWidth
  if (lebar && Math.abs(skala.value - skalaPas(lebar)) < 0.001) skalaAwal()
}
defineExpose({ keObjek, letakKursi, paskan })
</script>

<template>
  <div :class="baru ? 'relative' : ''">
    <div
      v-if="baru"
      class="absolute top-2 right-2 z-1 grid gap-1.5"
    >
      <UButton
        v-for="t in ALAT"
        :key="t.label"
        color="neutral"
        variant="outline"
        :icon="t.icon"
        class="size-11 justify-center shadow-panel"
        :aria-label="t.label"
        :title="t.label"
        @click="t.aksi"
      />
    </div>
    <div
      v-else
      class="mb-2 flex flex-wrap items-center gap-2"
    >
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
      <span class="text-xs text-muted">Perbesar lalu geser untuk melihat lebih dekat.</span>
    </div>
    <div
      ref="kotak"
      class="overflow-auto overscroll-x-contain rounded-panel border border-default bg-muted"
      :class="tinggi ? 'flex pe-14' : 'max-h-[70dvh] lg:max-h-none'"
      :style="tinggi ? { height: `${tinggi}px` } : undefined"
    >
      <svg
        :width="ukuran.w * skala"
        :height="ukuran.h * skala"
        :viewBox="`${ukuran.x} ${ukuran.y} ${ukuran.w} ${ukuran.h}`"
        class="block shrink-0 select-none"
        :class="tinggi ? 'm-auto' : ''"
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
            :rx="Math.min(14, a.w / 4)"
            :class="warnaArea(a.label).isi"
          />
          <text
            v-if="bernama(a)"
            :x="a.x + a.w / 2"
            :y="yNama(a)"
            :transform="tegak(a) ? `rotate(-90 ${a.x + a.w / 2} ${yNama(a)})` : undefined"
            text-anchor="middle"
            dominant-baseline="central"
            class="font-bold"
            :class="warnaArea(a.label).tulis"
            :font-size="Math.max(30, Math.min(44, (tegak(a) ? a.h : a.w) / 9))"
          >{{ a.label }}</text>
        </g>
        <g
          v-for="t in kursiTakDijual"
          :key="t.id"
        >
          <circle
            :cx="t.x + t.w / 2"
            :cy="t.y + t.h / 2"
            :r="t.w / 2"
            class="fill-white stroke-meja-kosong-line"
            stroke-width="2"
            stroke-dasharray="6 4"
          />
          <text
            :x="t.x + t.w / 2"
            :y="t.y + t.h / 2"
            text-anchor="middle"
            dominant-baseline="central"
            class="fill-meja-lain font-semibold"
            :font-size="t.w * 0.45"
          >{{ t.label }}</text>
        </g>
        <g
          v-for="m in meja"
          :key="m.o.id"
          :class="m.kursi.length || bisaReguler(m) ? 'cursor-pointer' : ''"
          :opacity="cocok && !m.kursi.some(k => cocok!.has(k.id)) ? 0.25 : 1"
          @click="tekanMeja(m)"
        >
          <title v-if="m.keadaan === 'nonaktif'">Meja {{ m.o.label }} nonaktif. Aktifkan lagi lewat Ubah denah.</title>
          <ellipse
            v-if="m.o.shape === 'circle'"
            :cx="m.o.x + m.o.w / 2"
            :cy="m.o.y + m.o.h / 2"
            :rx="m.o.w / 2"
            :ry="m.o.h / 2"
            :class="WARNA_MEJA[m.keadaan][0]"
            :stroke-width="tebal(m.keadaan)"
            :stroke-dasharray="putus(m.keadaan)"
          />
          <polygon
            v-else-if="m.o.shape === 'diamond'"
            :points="titikWajik(m.o)"
            :class="WARNA_MEJA[m.keadaan][0]"
            :stroke-width="tebal(m.keadaan)"
            :stroke-dasharray="putus(m.keadaan)"
          />
          <rect
            v-else
            :x="m.o.x"
            :y="m.o.y"
            :width="m.o.w"
            :height="m.o.h"
            rx="12"
            :class="WARNA_MEJA[m.keadaan][0]"
            :stroke-width="tebal(m.keadaan)"
            :stroke-dasharray="putus(m.keadaan)"
          />
          <text
            :x="m.o.x + m.o.w / 2"
            :y="m.o.y + m.o.h / 2 - (tulisan(m) ? lebarKursi * 0.24 : 0)"
            text-anchor="middle"
            dominant-baseline="central"
            class="font-extrabold"
            :font-size="nama(m.o).huruf"
            :class="WARNA_MEJA[m.keadaan][1]"
          ><tspan
            v-for="(b, i) in nama(m.o).baris"
            :key="i"
            :x="m.o.x + m.o.w / 2"
            :dy="i ? nama(m.o).huruf : -(nama(m.o).baris.length - 1) * nama(m.o).huruf / 2"
          >{{ b }}</tspan></text>
          <text
            :x="m.o.x + m.o.w / 2"
            :y="m.o.y + m.o.h / 2 + lebarKursi * 0.42"
            text-anchor="middle"
            dominant-baseline="central"
            class="font-semibold"
            :font-size="lebarKursi * 0.55"
            :class="WARNA_MEJA[m.keadaan][1]"
          >{{ tulisan(m) }}</text>
        </g>
        <g
          v-for="k in kursi"
          :key="k.id"
          :data-kursi="k.id"
          class="cursor-pointer"
          role="button"
          :aria-label="`Kursi ${k.label}${k.meja ? `, meja ${k.meja}` : ''}, ${STATUS_KURSI[k.status ?? 'free'].label}`"
          :opacity="cocok && !cocok.has(k.id) ? 0.25 : 1"
          @click="emit('kursi', k)"
        >
          <circle
            :cx="k.x + k.w / 2"
            :cy="k.y + k.h / 2"
            :r="k.w * 0.57"
            :class="baru && dipilih.has(k.id) ? 'fill-denah-pilih stroke-denah-pilih' : STATUS_KURSI[k.status ?? 'free'].isi"
            stroke-width="2"
          />
          <circle
            v-if="dipilih.has(k.id)"
            :cx="k.x + k.w / 2"
            :cy="k.y + k.h / 2"
            :r="k.w * 0.57 + 3"
            class="fill-none"
            :class="baru ? 'stroke-denah-pilih' : 'stroke-primary'"
            stroke-width="5"
          />
          <text
            :x="k.x + k.w / 2"
            :y="k.y + k.h / 2"
            text-anchor="middle"
            dominant-baseline="central"
            class="font-bold"
            :font-size="k.w * 0.6"
            :class="baru && dipilih.has(k.id) ? 'fill-white' : STATUS_KURSI[k.status ?? 'free'].tulis"
          >{{ k.label }}</text>
          <text
            v-if="STATUS_KURSI[k.status ?? 'free'].tanda"
            :x="k.x + k.w - 3"
            :y="k.y + 6"
            text-anchor="middle"
            dominant-baseline="central"
            class="fill-meja-kosong-ink font-extrabold"
            :font-size="k.w * 0.4"
          >{{ STATUS_KURSI[k.status ?? 'free'].tanda }}</text>
        </g>
        <g
          v-for="t in tandaEkstra"
          :key="t.id"
          class="pointer-events-none"
        >
          <circle
            :cx="t.x"
            :cy="t.y"
            :r="lebarKursi * 0.5"
            class="fill-primary stroke-white"
            stroke-width="3"
          />
          <text
            :x="t.x"
            :y="t.y"
            text-anchor="middle"
            dominant-baseline="central"
            class="fill-white font-bold"
            :font-size="lebarKursi * 0.5"
          >+{{ t.n }}</text>
        </g>
      </svg>
    </div>
    <ul class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      <li
        v-for="[kunci, s] in baru ? [] : Object.entries(STATUS_KURSI)"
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
      <li
        v-if="baru"
        class="flex items-center gap-1.5"
      >
        <span
          class="size-4 rounded-full bg-denah-pilih"
          aria-hidden="true"
        />
        Kursi pilihan
      </li>
      <li
        v-if="meja.length"
        class="flex items-center gap-1.5"
      >
        <span
          class="size-4 rounded border border-meja-kosong-ink bg-seat-wood"
          aria-hidden="true"
        />
        Meja
      </li>
      <li
        v-if="meja.length"
        class="flex items-center gap-1.5"
      >
        <span
          class="size-4 rounded border-2 border-meja-sisa bg-seat-wood"
          aria-hidden="true"
        />
        Meja terisi sebagian
      </li>
      <li
        v-if="tandaEkstra.length"
        class="flex items-center gap-1.5"
      >
        <span
          class="grid size-4 place-items-center rounded-full bg-primary text-[9px] font-bold text-white"
          aria-hidden="true"
        >+</span>
        Kursi ekstra
      </li>
      <li
        v-if="kursiTakDijual.length"
        class="flex items-center gap-1.5"
      >
        <span
          class="size-4 rounded-full border border-dashed border-meja-kosong-line bg-white"
          aria-hidden="true"
        />
        Belum dijual
      </li>
    </ul>
  </div>
</template>
