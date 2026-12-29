<!--
  The booking form's plan in 3D: the real hall with the tables of that date. One
  click picks a whole table, several may be picked, and "View" shows the stage
  from it. With `view` it only serves that: opened from the 2D plan straight at
  the picked table, and "Kembali" closes it. What a click may do is asked of the same rules as the 2D plan
  (denah-pilih.ts), so the two can never disagree about a table.

  No guest's name is written here: the crew may turn this screen to the guest
  who is choosing (owner, Dec 2026). Who holds a booked table only appears in
  the question the form asks, as in 2D.

  Loaded only when opened (three.js comes along). It books nothing itself.
-->
<script setup lang="ts">
import { usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import type { Reservasi } from '~/composables/useReservasi'
import { KELOMPOK_MEJA, paxTeks, petaPilih, rupaMeja, tanyaPilih } from '~/utils/denah-pilih'
import type { KelompokMeja, PermintaanTumpang } from '~/utils/denah-pilih'
import { Adegan } from '~/utils/event-3d/adegan'
import type { Tunjuk } from '~/utils/event-3d/adegan'
import { muatLogo } from '~/utils/event-3d/bahan'
import { idMeja, kursiView, susunReservasi, tapakReservasi } from '~/utils/event-3d/denah-reservasi'
import type { Orbit } from '~/utils/event-3d/kamera'
import { pandanganKursi } from '~/utils/event-3d/pandangan'
import type { MejaRuang, Susunan } from '~/utils/event-3d/perabot'
import { angka } from '~/utils/format'
import { dineEstOf, statusMeja } from '~/utils/kunci-meja'
import type { LayoutDenah, MasterDenah } from '~/utils/venue-layouts'
import { capMax, capMin, cariMeja } from '~/utils/venue-layouts'

const props = defineProps<{
  /** the plans of the date, one per floor */
  lt1: LayoutDenah | null
  lt2: LayoutDenah | null
  /** the rows around the date, as the 2D plan gets them */
  reservasi: Reservasi[]
  tanggal: string
  jam?: string
  /** tables picked in the form */
  terpilih: string[]
  /** tables the crew forced with approval, for this date + time */
  dipaksa: string[]
  /** the booking being edited: it does not block its own tables */
  kecualiId?: string | null
  master?: MasterDenah & { dineEstMin?: number, clashLeadMin?: number }
  /** over the whole screen from the start, with a way back to the form (phone) */
  layar?: boolean
  /** only the view from the picked tables, opened over the 2D plan (comes with `layar`) */
  view?: boolean
}>()
const emit = defineEmits<{
  /** pick this table, or let it go */
  pilih: [meja: string]
  /** a table that is refused or asks first: the form shows `pesan` and answers */
  tumpang: [p: PermintaanTumpang]
  ke2d: []
  /** `layar`: back to the form */
  tutup: []
}>()
const lantai = defineModel<'1' | '2'>('lantai', { required: true })

const kotak = ref<HTMLElement>()
const kanvas = ref<HTMLCanvasElement>()
const keadaan = ref<'siap' | 'memuat' | 'gagal'>('memuat')
let adegan: Adegan | undefined
const gerak = usePreferredReducedMotion()

// ── the tables, and who holds them at the form's time ──
const tabel = computed(() => ([['1', props.lt1], ['2', props.lt2]] as const).flatMap(([f, l]) => (l?.tables ?? []).map(t => ({ f, t, kunci: idMeja(f, String(t.id)) }))))
const status = computed(() => {
  const dineEst = dineEstOf(props.master)
  const peta = petaPilih(props.reservasi.filter(r => r.date && r.time), { tanggal: props.tanggal, jam: props.jam, kecualiId: props.kecualiId, dineEst })
  const cap = new Map(tabel.value.map(({ t }) => [String(t.id), capMax(t.cap)]))
  // a booking may use a table of another plan: its share of the party still counts
  const capOf = (id: string) => cap.get(id) ?? capMax(cariMeja(props.master, id)?.t.cap)
  return new Map(tabel.value.map(({ t, kunci }) => [kunci, statusMeja(t, {
    ...peta, mode: 'pilih', date: props.tanggal, time: props.jam, terpilih: props.terpilih, dipaksa: props.dipaksa, capOf, master: props.master, dineEst,
  })]))
})
const rupa = computed(() => new Map(tabel.value.map(({ t, kunci }) => [kunci, rupaMeja(status.value.get(kunci)!, t.cap, props.tanggal)])))

// ── the status bar: every colour, how many tables of this floor have it, and lighting one up ──
const sorot = ref<KelompokMeja | ''>('')
const jumlah = computed(() => {
  const n: Partial<Record<KelompokMeja, number>> = {}
  for (const { f, kunci } of tabel.value) {
    const k = rupa.value.get(kunci)!.kelompok
    if (f === lantai.value) n[k] = (n[k] ?? 0) + 1
  }
  return n
})
const cocok = computed(() => (sorot.value ? new Set([...rupa.value].filter(([, r]) => r.kelompok === sorot.value).map(([k]) => k)) : null))

// ── the furniture: only made anew when the plan itself changed ──
const tapak = computed(() => tapakReservasi(props.lt1, props.lt2))
const susunan = shallowRef<Susunan>({ kursi: [], meja: [], lepas: [] })
watch(tapak, () => (susunan.value = susunReservasi(props.lt1, props.lt2)), { immediate: true })
const ruang = computed(() => new Map(susunan.value.meja.map(m => [m.o.id, m])))
/** The picked tables, in the order they were picked: "View" walks along them. */
const pilihan = computed(() => props.terpilih.flatMap(id => ruang.value.get(idMeja('1', id)) ?? ruang.value.get(idMeja('2', id)) ?? []))
const capDari = (m: MejaRuang) => tabel.value.find(x => x.kunci === m.o.id)?.t.cap ?? ''
/** "14–17 pax": what the picked tables seat together. */
const muat = computed(() => {
  const caps = pilihan.value.map(capDari)
  const [a, b] = [caps.reduce((n, c) => n + capMin(c), 0), caps.reduce((n, c) => n + capMax(c), 0)]
  return a === b ? `${angka(b)} pax` : `${angka(a)}–${angka(b)} pax`
})

// ── clicks ──
const kecepatan = ref(false)
function klikMeja(m: MejaRuang) {
  kecepatan.value = false
  const s = status.value.get(m.o.id)
  if (!s) return
  const tanya = tanyaPilih(s, m.o.label, { tanggal: props.tanggal, jam: props.jam })
  if (tanya) emit('tumpang', tanya)
  else emit('pilih', m.o.label)
}

// ── the stage from a picked table ──
const duduk = shallowRef<MejaRuang>()
let sebelumDuduk: Orbit | undefined
const urutan = computed(() => pilihan.value.findIndex(m => m.o.id === duduk.value?.o.id))
const kartu = computed(() => {
  const m = duduk.value
  if (!m) return undefined
  const p = pandanganKursi(kursiView(m))
  const tengah = Math.abs(p.sisi) < 0.75
  return {
    judul: `Meja ${m.o.label}`,
    isi: [paxTeks(capDari(m)), `Lantai ${m.o.floor}`].filter(Boolean).join(' · '),
    kesan: p.kesan,
    ukuran: [
      { nilai: `± ${angka(Math.round(p.jarak))} m`, ket: 'ke stage' },
      { nilai: `${Math.round(p.lebar)}°`, ket: 'lebar stage' },
      { nilai: tengah ? 'Tengah' : `${angka(Math.round(Math.abs(p.sisi)))} m`, ket: tengah ? 'posisi' : `${p.sisi < 0 ? 'kiri' : 'kanan'} tengah` },
    ],
  }
})
function dudukDi(m: MejaRuang) {
  if (!adegan) return
  if (!duduk.value) sebelumDuduk = adegan.kendali.orbit
  tunjuk.value = null
  kecepatan.value = false
  duduk.value = m
  void adegan.duduk(kursiView(m))
}
function lihat() {
  const m = pilihan.value.at(-1)
  if (!m) return
  if (!penuh.value) kotak.value?.scrollIntoView({ block: 'nearest', behavior: gerak.value === 'reduce' ? 'auto' : 'smooth' })
  dudukDi(m)
}
function geserMeja(langkah: number) {
  const n = pilihan.value.length
  if (n) dudukDi(pilihan.value[(urutan.value + langkah + n) % n]!)
}
function berdiri() {
  duduk.value = undefined
  if (props.view) return emit('tutup')
  if (adegan && sebelumDuduk) adegan.kembali(sebelumDuduk)
}
/** Not this one: on to the next picked table, or back to the plan when it was the only one. */
function lepasMeja() {
  const m = duduk.value
  if (!m) return
  const lain = pilihan.value.length > 1 ? pilihan.value[(urutan.value + 1) % pilihan.value.length] : undefined
  emit('pilih', m.o.label)
  if (lain) dudukDi(lain)
  else berdiri()
}

// ── the word under the mouse ──
const tunjuk = shallowRef<Tunjuk | null>(null)
const teksTunjuk = computed(() => {
  const m = tunjuk.value?.meja
  if (!m) return ''
  const r = rupa.value.get(m.o.id)
  return [`Meja ${m.o.label}`, r?.kelompok !== 'kosong' && r?.teks, paxTeks(capDari(m))].filter(Boolean).join(' · ')
})

// ── full screen, and scrolling past a plan that sits in the form ──
const besar = ref(false)
const penuh = computed(() => props.layar || besar.value)
watch(penuh, (b) => {
  if (adegan) adegan.kendali.rodaBebas = b
})
const ditahan = ref(false)
let tunda: ReturnType<typeof setTimeout> | undefined
function rodaDitahan() {
  ditahan.value = true
  clearTimeout(tunda)
  tunda = setTimeout(() => (ditahan.value = false), 1200)
}
function escape(e: KeyboardEvent) {
  // a sheet over the plan closes itself first
  if (e.key !== 'Escape' || document.querySelector('[role="dialog"]')) return
  if (duduk.value) berdiri()
  else if (kecepatan.value) kecepatan.value = false
  else if (props.layar) emit('tutup')
  else besar.value = false
}
/** Left and right walk the picked tables, as the two buttons on the card do. */
function panah(e: KeyboardEvent) {
  const langkah = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
  if (!langkah || !duduk.value || pilihan.value.length < 2 || e.altKey || e.ctrlKey || e.metaKey) return
  if ((e.target as HTMLElement).closest('input, textarea, select, [role="slider"]') || document.querySelector('[role="dialog"]')) return
  // caught on the way down, so the camera does not pan on the same key
  e.preventDefault()
  e.stopPropagation()
  if (!e.repeat) geserMeja(langkah)
}
onMounted(() => {
  window.addEventListener('keydown', escape)
  window.addEventListener('keydown', panah, true)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', escape)
  window.removeEventListener('keydown', panah, true)
  clearTimeout(tunda)
})

// ── the scene ──
const tampilan = () => ({ dipilih: new Set<string>(), cocok: cocok.value, sorot: '', ekstra: new Map<string, number>(), meja: rupa.value })
let batal = false
onMounted(async () => {
  const logo = await muatLogo()
  await document.fonts?.ready
  // let the "menyiapkan" line appear before the hall is built
  await new Promise(r => setTimeout(r, 30))
  if (batal || !kanvas.value || !kotak.value) return
  try {
    const a = new Adegan(kanvas.value, kotak.value, {
      logo,
      kurangiGerak: gerak.value === 'reduce',
      perMeja: true,
      ruangKacaKosong: true,
      saatKursi: () => {},
      saatKursiDua: () => {},
      saatMeja: klikMeja,
      saatMejaDua: () => {},
      saatKosong: () => (kecepatan.value = false),
      saatTunjuk: t => (tunjuk.value = t),
      saatHilang: () => (keadaan.value = 'gagal'),
    })
    adegan = a
    // a handle for looking at the scene from the browser console while developing
    if (import.meta.dev) Object.assign(window, { __denah3d: a })
    a.kendali.rodaBebas = penuh.value
    a.kendali.saatRodaDitahan = rodaDitahan
    // rows 1–9 stay clear of the bar with the picked tables, also before there is one
    a.ruangBawah = props.layar ? 140 : 80
    a.ukuran()
    a.tampil(tampilan())
    a.muatSusunan(tapak.value, () => susunan.value)
    keadaan.value = 'siap'
    // the status bar takes its place first: the hall is framed under it
    await nextTick()
    ukurBar()
    a.keLantai(lantai.value, false)
    if (props.view) {
      // from straight above the table down into it, as ticketing does from its 2D plan
      const m = pilihan.value.at(-1)
      if (!m) return emit('tutup')
      a.mulaiDari(kursiView(m), a.atasKursi(kursiView(m)))
      dudukDi(m)
    }
  }
  catch (e) {
    console.error(e)
    keadaan.value = 'gagal'
  }
})
onBeforeUnmount(() => {
  batal = true
  adegan?.buang()
  adegan = undefined
})
useResizeObserver(kanvas, () => adegan?.ukuran())
const bar = ref<HTMLElement>()
function ukurBar() {
  if (adegan && bar.value) adegan.ruangAtas = bar.value.offsetTop + bar.value.offsetHeight + 8
}
useResizeObserver(bar, ukurBar)
watch(susunan, (s) => {
  adegan?.tampil(tampilan())
  adegan?.muatSusunan(tapak.value, () => s)
  // another date can bring another plan: stay at the same table, or get up when it is gone
  const m = duduk.value && ruang.value.get(duduk.value.o.id)
  if (m) dudukDi(m)
  else if (duduk.value) berdiri()
})
watch([rupa, cocok], () => adegan?.tampil(tampilan()))
watch(lantai, (l) => {
  if (!adegan || adegan.lantaiAktif === l) return
  duduk.value = undefined
  adegan.keLantai(l)
})
</script>

<template>
  <div
    ref="kotak"
    class="overflow-hidden bg-shell"
    :class="penuh ? 'fixed inset-0 z-30' : 'relative size-full rounded-panel border border-default'"
  >
    <canvas
      ref="kanvas"
      tabindex="0"
      class="absolute inset-0 size-full cursor-grab touch-none outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
      role="application"
      aria-label="Denah meja 3D. Panah atau W A S D menggeser kamera. Untuk pembaca layar pakai tampilan 2D."
    />

    <Denah3DKeadaan
      v-if="keadaan !== 'siap'"
      :gagal="keadaan === 'gagal'"
      pesan="Semua meja tetap bisa dipilih di tampilan 2D."
      tombol="Buka tampilan 2D"
      @kembali="emit('ke2d')"
    />

    <template v-else>
      <!-- at a table: where you are, and the way back -->
      <div
        v-if="duduk"
        class="pointer-events-none absolute start-3 end-16 top-3 flex items-center gap-2"
      >
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-arrow-left"
          class="pointer-events-auto min-h-11 shadow-panel"
          @click="berdiri"
        >
          Kembali
        </UButton>
        <span class="mx-auto truncate rounded-full bg-ink-900/75 px-3.5 py-2 text-xs font-semibold text-white">
          View dari meja {{ duduk.o.label }}
        </span>
      </div>

      <!-- from above: what the colours mean, and lighting one up -->
      <div
        v-else
        ref="bar"
        class="absolute inset-x-2 top-2 grid grid-cols-4 gap-1 sm:start-3 sm:end-16 sm:top-3 sm:flex sm:flex-wrap sm:gap-1.5"
        role="group"
        aria-label="Keterangan warna dan sorot meja"
      >
        <AppSeg
          v-if="penuh"
          v-model="lantai"
          class="col-span-4 justify-self-start shadow-panel"
          :options="[{ value: '1' as const, label: 'Lantai 1' }, { value: '2' as const, label: 'Lantai 2' }]"
        />
        <button
          v-for="k in KELOMPOK_MEJA"
          :key="k.nilai"
          type="button"
          :aria-pressed="sorot === k.nilai"
          :disabled="!jumlah[k.nilai] && sorot !== k.nilai"
          class="grid min-h-11 grid-cols-2 content-center items-center gap-x-1.5 rounded-field border px-0.5 text-[10.5px] leading-tight font-semibold shadow-panel transition-colors focus-visible:outline-2 focus-visible:outline-primary sm:inline-flex sm:gap-2 sm:rounded-full sm:px-3 sm:text-[13px]"
          :class="sorot === k.nilai ? `${k.isi} border-transparent` : 'border-default bg-default text-highlighted enabled:hover:bg-muted'"
          @click="sorot = sorot === k.nilai ? '' : k.nilai"
        >
          <span
            class="size-3.5 justify-self-end rounded-full"
            :class="k.titik"
            aria-hidden="true"
          />
          <span class="num sm:order-last">{{ angka(jumlah[k.nilai] ?? 0) }}</span>
          <span class="col-span-2 text-center whitespace-nowrap">{{ k.label }}</span>
        </button>
      </div>

      <Denah3DAlat
        v-model:buka="kecepatan"
        :mulai="duduk ? 'top-3' : 'top-[10.25rem]'"
        :bisa-penuh="!layar"
        :penuh="penuh"
        :duduk="Boolean(duduk)"
        @penuh="besar = !besar"
        @semua="adegan?.semua()"
        @zoom="kali => adegan?.kendali.zoom(kali)"
        @setel="s => adegan?.sensitif(s)"
      />

      <span
        v-if="tunjuk && teksTunjuk && !duduk"
        class="pointer-events-none absolute z-10 max-w-64 -translate-x-1/2 -translate-y-full rounded-lg bg-ink-900/90 px-2.5 py-1.5 text-xs font-semibold text-white"
        :style="{ left: `${tunjuk.x}px`, top: `${tunjuk.y - 14}px` }"
      >{{ teksTunjuk }}</span>

      <span
        v-if="ditahan"
        class="pointer-events-none absolute top-1/2 left-1/2 z-10 -translate-1/2 rounded-full bg-ink-900/85 px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-white"
        role="status"
      >Tahan Ctrl sambil scroll untuk zoom</span>

      <!-- the table you are at -->
      <div
        v-if="kartu"
        class="absolute inset-x-2 bottom-2 grid gap-2 rounded-panel bg-default p-3 shadow-xl sm:inset-x-3 sm:end-auto sm:bottom-3 sm:w-96 sm:gap-3 sm:p-4"
      >
        <div>
          <p class="text-xs font-bold tracking-wide text-gold-deep uppercase">
            {{ kartu.kesan }}<template v-if="pilihan.length > 1 && urutan >= 0">
              · {{ angka(urutan + 1) }} dari {{ angka(pilihan.length) }}
            </template>
          </p>
          <p class="font-display text-lg leading-snug font-bold text-highlighted sm:text-xl">
            {{ kartu.judul }}
          </p>
          <p class="text-sm text-muted">
            {{ kartu.isi }}
          </p>
        </div>
        <dl class="grid grid-cols-3 gap-2">
          <div
            v-for="u in kartu.ukuran"
            :key="u.ket"
            class="flex flex-col-reverse rounded-xl bg-muted px-2.5 py-1.5 sm:px-3 sm:py-2"
          >
            <dt class="text-[11px] whitespace-nowrap text-muted sm:text-xs">
              {{ u.ket }}
            </dt>
            <dd class="num text-sm font-bold text-highlighted sm:text-base">
              {{ u.nilai }}
            </dd>
          </div>
        </dl>
        <div class="flex gap-2">
          <template v-if="pilihan.length > 1">
            <UButton
              color="neutral"
              variant="outline"
              icon="i-lucide-chevron-left"
              class="size-11 shrink-0 justify-center"
              aria-label="Meja terpilih sebelumnya"
              @click="geserMeja(-1)"
            />
            <UButton
              color="neutral"
              variant="outline"
              icon="i-lucide-chevron-right"
              class="size-11 shrink-0 justify-center"
              aria-label="Meja terpilih berikutnya"
              @click="geserMeja(1)"
            />
          </template>
          <UButton
            color="neutral"
            variant="outline"
            class="min-h-11 flex-1 justify-center"
            @click="lepasMeja"
          >
            Lepas meja
          </UButton>
        </div>
      </div>

      <!-- the picked tables -->
      <div
        v-else
        class="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-end justify-end gap-2"
      >
        <div
          v-if="terpilih.length"
          class="pointer-events-auto me-auto flex flex-wrap items-center gap-2 rounded-panel bg-default p-2.5 shadow-xl"
          role="status"
        >
          <UButton
            v-for="m in terpilih"
            :key="m"
            color="neutral"
            variant="soft"
            trailing-icon="i-lucide-x"
            class="min-h-11 normal-case"
            :aria-label="`Lepas meja ${m}`"
            @click="emit('pilih', m)"
          >
            {{ m }}
          </UButton>
          <span
            v-if="pilihan.length"
            class="px-1 text-sm text-muted"
          >muat <b class="num text-highlighted">{{ muat }}</b></span>
          <UButton
            v-if="pilihan.length"
            color="neutral"
            variant="outline"
            icon="i-lucide-eye"
            class="min-h-11"
            @click="lihat"
          >
            View
          </UButton>
        </div>
        <span
          v-else
          class="me-auto rounded-full bg-ink-900/75 px-3.5 py-2 text-xs font-semibold text-white"
        >Klik meja untuk memilih, boleh lebih dari satu</span>
        <UButton
          v-if="layar"
          color="primary"
          class="pointer-events-auto min-h-11"
          :icon="terpilih.length ? 'i-lucide-check' : 'i-lucide-arrow-left'"
          @click="emit('tutup')"
        >
          {{ terpilih.length ? 'Selesai' : 'Kembali ke form' }}
        </UButton>
      </div>
    </template>
  </div>
</template>
