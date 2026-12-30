<!--
  The ticket plan in 3D: the real hall with every seat of the 2D plan. A click
  picks a seat and the camera stays put, so a busy counter can pick many in a
  row; "View" shows the stage from the picked seats. Double-click a table for all
  its free seats, light up one status, or let the camera find a free seat.

  With `view` it serves the 2D plan instead: it waits out of sight until
  `terbuka`, then dives from the seat on the plan down into it while the plan
  fades away, and rises back the same way.

  Loaded only when opened (three.js comes along). It books nothing itself: seats
  and tables go back to EventDenahTiket, which owns the forms.
-->
<script setup lang="ts">
import { useLocalStorage, usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import { SARING_STATUS, STATUS_KURSI, namaMeja, ringkasMeja } from '~/utils/event-denah'
import type { KelasDenah, ObjekDenah, SaringStatus, StatusKursi } from '~/utils/event-denah'
import { Adegan } from '~/utils/event-3d/adegan'
import type { Tunjuk } from '~/utils/event-3d/adegan'
import type { Orbit } from '~/utils/event-3d/kamera'
import { kosongBerikut, kursiKosong, pandanganKursi } from '~/utils/event-3d/pandangan'
import type { KursiRuang, MejaRuang } from '~/utils/event-3d/perabot'
import { angka, rupiah } from '~/utils/format'

const props = defineProps<{
  /** the whole plan, every floor */
  objek: ObjekDenah[]
  dipilih: Set<string>
  /** ids that match the search and filters; null = no filter */
  cocok: Set<string> | null
  ekstra: Map<string, number>
  kelas: KelasDenah[]
  /** the area chosen in the filter bar; the free-seat finder stays inside it */
  area: string
  /** may pick seats */
  bolehPilih: boolean
  /** only the view from a seat, over the 2D plan */
  view?: boolean
  /** with `view`: where the 2D plan shows a seat on screen */
  letak?: (id: string) => { x: number, y: number, px: number } | undefined
}>()
const emit = defineEmits<{
  /** a tap that means the same as on the 2D plan */
  kursi: [ObjekDenah]
  meja: [ObjekDenah[]]
  /** double click on a table: every free seat of it */
  pilih: [ObjekDenah[]]
  booking: []
  ke2d: []
  /** the graphics card let go of a scene nobody is looking at */
  hilang: []
}>()
const lantai = defineModel<string>('lantai', { required: true })
const status = defineModel<SaringStatus>('status', { required: true })
const terbuka = defineModel<boolean>('terbuka', { default: false })
/** Waiting out of sight: nothing needs painting until it is opened. */
const tidur = () => props.view && !terbuka.value

const kotak = ref<HTMLElement>()
const kanvas = ref<HTMLCanvasElement>()
const keadaan = ref<'siap' | 'memuat' | 'gagal'>('memuat')
let adegan: Adegan | undefined

// ── what this device remembers ──
const SETELAN = { putar: 1, geser: 1, zoom: 1 }
const setelan = useLocalStorage('lm-denah-3d', { ...SETELAN }, { mergeDefaults: true })
const setelanBuka = ref(false)
const GESERAN = [
  { kunci: 'putar', label: 'Putar', ket: '1 jari atau klik kiri' },
  { kunci: 'geser', label: 'Geser', ket: '2 jari, klik kanan, atau WASD' },
  { kunci: 'zoom', label: 'Dekat dan jauh', ket: 'cubit atau scroll' },
] as const
const gerak = usePreferredReducedMotion()

// ── the seats, as the scene holds them ──
/** goes up whenever the scene took new data, so what reads a seat's status runs again */
const versi = ref(0)
const semua = computed(() => (versi.value, adegan?.semuaKursi() ?? []))
const diLantai = computed(() => semua.value.filter(k => k.o.floor === lantai.value))

/** The status lit up in the bar, as a colour. */
const sorot = computed(() => SARING_STATUS.find(s => s.nilai === status.value)?.warna ?? '')

// ── sitting in a seat ──
const duduk = shallowRef<KursiRuang>()
let sebelumDuduk: Orbit | undefined
const kartu = computed(() => {
  const k = duduk.value
  if (!k) return undefined
  void versi.value
  const s = (k.o.status ?? 'free') as StatusKursi
  const p = pandanganKursi(k)
  const kelas = props.kelas.find(c => c.id === k.o.class_id)
  return {
    id: k.o.id,
    judul: `${k.o.meja ? `${namaMeja(k.o.meja)} · ` : ''}Kursi ${k.o.label}`,
    kelas: kelas?.name ?? '',
    harga: kelas?.price ?? 0,
    kosong: s === 'free',
    status: STATUS_KURSI[s].label,
    kesan: p.kesan,
    ukuran: [
      { nilai: `± ${angka(Math.round(p.jarak))} m`, ket: 'ke stage' },
      { nilai: `${Math.round(p.lebar)}°`, ket: 'lebar stage' },
      { nilai: Math.abs(p.sisi) < 0.75 ? 'Tengah' : `${angka(Math.round(Math.abs(p.sisi)))} m`, ket: Math.abs(p.sisi) < 0.75 ? 'posisi' : `${p.sisi < 0 ? 'kiri' : 'kanan'} tengah` },
    ],
  }
})
/** The picked seats, in the order they were picked: "View" walks along them. */
const pilihan = computed(() => (versi.value, [...props.dipilih].flatMap(id => adegan?.kursi(id) ?? [])))
const urutan = computed(() => pilihan.value.findIndex(k => k.o.id === duduk.value?.o.id))

function dudukDi(k: KursiRuang) {
  if (!adegan) return
  if (!duduk.value) sebelumDuduk = adegan.kendali.orbit
  tutupTemuan()
  tunjuk.value = null
  duduk.value = k
  return adegan.duduk(k)
}
/** "View": the stage from the seat picked last. */
function lihat() {
  const k = pilihan.value.at(-1)
  if (!k || duduk.value) return
  setelanBuka.value = false
  kotak.value?.scrollIntoView({ block: 'nearest', behavior: gerak.value === 'reduce' ? 'auto' : 'smooth' })
  dudukDi(k)
}
function geserKursi(langkah: number) {
  const n = pilihan.value.length
  if (n) dudukDi(pilihan.value[(urutan.value + langkah + n) % n]!)
}
/** Get up again: back to the view from before, or close to the seat. */
function berdiri() {
  const k = duduk.value
  duduk.value = undefined
  if (props.view) return void tutupView(k)
  if (!adegan || !k) return
  if (sebelumDuduk) adegan.kembali(sebelumDuduk)
  else void adegan.dekati(k, 9)
}
/** Not this one: on to the next picked seat, or back to the plan when it was the only one. */
function lepasKursi() {
  const k = duduk.value
  if (!k) return
  const lain = pilihan.value.length > 1 ? pilihan.value[(urutan.value + 1) % pilihan.value.length] : undefined
  emit('kursi', k.o)
  if (lain) dudukDi(lain)
  else berdiri()
}

// ── clicks ──
function klikKursi(k: KursiRuang) {
  setelanBuka.value = false
  // a taken seat opens its order, a locked one its lock: same as in 2D
  if (k.o.status !== 'free') return emit('kursi', k.o)
  tutupTemuan()
  if (props.bolehPilih) return emit('kursi', k.o)
  // who may only look still gets to see what the seat is like
  temuan.value = { jenis: 'kursi', kursi: k, ke: 0, dari: 0 }
}
function klikKursiDua(k: KursiRuang) {
  // the first tap of the two picked it (or let it go): coming closer changes nothing
  if (k.o.status === 'free' && props.bolehPilih) emit('kursi', k.o)
  void adegan?.dekati(k, 3.4)
}
function klikMeja(m: MejaRuang) {
  setelanBuka.value = false
  if (!m.kursi.length) return
  // someone sits there: the sheet with who does; an empty table only introduces itself
  if (m.kursi.some(k => k.o.status !== 'free') || props.ekstra.has(`${m.o.floor}|${m.o.label}`)) return emit('meja', m.kursi.map(k => k.o))
  tandaiMeja(m)
}
function klikMejaDua(m: MejaRuang) {
  const bebas = m.kursi.filter(k => k.o.status === 'free').map(k => k.o)
  tutupTemuan()
  if (!bebas.length) return emit('meja', m.kursi.map(k => k.o))
  if (props.bolehPilih) emit('pilih', bebas)
}

// ── finding a free seat, and the caption under it ──
type Temuan = { jenis: 'kursi', kursi: KursiRuang, ke: number, dari: number } | { jenis: 'meja', meja: MejaRuang } | { jenis: 'habis' }
const temuan = shallowRef<Temuan>()
function cariKosong() {
  if (!adegan) return
  // "Penuh" lights up everything but what is looked for
  if (status.value && status.value !== 'free') status.value = ''
  const daftar = kursiKosong(semua.value, lantai.value, props.area)
  const kini = temuan.value?.jenis === 'kursi' ? temuan.value.kursi.o.id : ''
  const n = kosongBerikut(daftar, kini)
  duduk.value = undefined
  if (!n) {
    temuan.value = { jenis: 'habis' }
    adegan.tandai(null)
    return
  }
  temuan.value = { jenis: 'kursi', kursi: n.kursi, ke: n.ke, dari: daftar.length }
  void adegan.dekati(n.kursi, 6.5)
  adegan.tandai(n.kursi)
  lantai.value = n.kursi.o.floor
}
function tandaiMeja(m: MejaRuang) {
  adegan?.tandai(null)
  temuan.value = { jenis: 'meja', meja: m }
}
function tutupTemuan() {
  temuan.value = undefined
  adegan?.tandai(null)
}
const hargaKelas = (id?: string) => props.kelas.find(c => c.id === id)
/** Tickets without a chair may still be left when every chair is gone. */
const tanpaKursi = computed(() => props.kelas.filter(k => !k.seated && k.free > 0).map(k => `${angka(k.free)} tiket ${k.name}`).join(' dan '))
const teksTemuan = computed(() => {
  const t = temuan.value
  void versi.value
  if (t?.jenis === 'habis') {
    return {
      judul: props.area ? `Semua kursi di ${props.area} sudah terisi penuh` : 'Semua kursi sudah terisi penuh',
      isi: props.area ? 'Coba pilih area lain.' : tanpaKursi.value ? `Masih ada ${tanpaKursi.value} tanpa kursi.` : 'Kursi muncul lagi di sini kalau ada pesanan yang batal.',
    }
  }
  if (t?.jenis === 'kursi') {
    const k = t.kursi.o
    const c = hargaKelas(k.class_id)
    return { judul: `${k.meja ? `${namaMeja(k.meja)} · ` : ''}Kursi ${k.label}`, isi: `${!t.dari ? 'Kosong' : t.dari === 1 ? 'Satu-satunya yang masih kosong' : `Kursi kosong ${angka(t.ke)} dari ${angka(t.dari)}`}${c ? ` · ${c.name} ${rupiah(c.price)}` : ''}` }
  }
  if (t?.jenis === 'meja') {
    const c = hargaKelas(t.meja.kursi[0]?.o.class_id)
    return { judul: `${namaMeja(t.meja.o.label)} · ${angka(t.meja.kursi.length)} kursi kosong`, isi: `${c ? `${c.name} ${rupiah(c.price)} per kursi. ` : ''}Klik dua kali di mejanya juga bisa.` }
  }
  return undefined
})
function pilihTemuan() {
  const t = temuan.value
  tutupTemuan()
  if (t?.jenis === 'kursi' && t.kursi.o.status === 'free' && !props.dipilih.has(t.kursi.o.id)) emit('kursi', t.kursi.o)
  if (t?.jenis === 'meja') emit('pilih', t.meja.kursi.filter(k => k.o.status === 'free').map(k => k.o))
}

// ── the word under the mouse ──
const tunjuk = shallowRef<Tunjuk | null>(null)
const teksTunjuk = computed(() => {
  const t = tunjuk.value
  if (t?.kursi) {
    const k = t.kursi.o
    return `${k.meja ? `${namaMeja(k.meja)} · ` : ''}Kursi ${k.label} · ${STATUS_KURSI[k.status ?? 'free'].label}`
  }
  if (t?.meja) {
    const r = ringkasMeja(t.meja.kursi.map(k => k.o))
    return `${namaMeja(t.meja.o.label)} · ${r.kosong ? `${angka(r.kosong)} dari ${angka(r.total)} kosong` : r.total ? 'penuh' : 'tanpa kursi'}`
  }
  return ''
})

// ── full screen ──
const penuh = ref(false)
function escape(e: KeyboardEvent) {
  // a sheet over the plan closes itself first
  if (e.key !== 'Escape' || tidur() || document.querySelector('[role="dialog"]')) return
  if (duduk.value || props.view) berdiri()
  else if (setelanBuka.value) setelanBuka.value = false
  else penuh.value = false
}
onMounted(() => window.addEventListener('keydown', escape))
onBeforeUnmount(() => window.removeEventListener('keydown', escape))

// ── the scene ──
const muatLogo = () => new Promise<HTMLImageElement | null>((beres) => {
  const i = new Image()
  i.onload = () => beres(i)
  i.onerror = () => beres(null)
  i.src = '/mark.png'
})
const tampilan = () => ({ dipilih: props.dipilih, cocok: props.cocok, sorot: sorot.value, ekstra: props.ekstra })
/** Bring the scene up to what the counter holds now. */
function samakan() {
  if (!adegan) return
  adegan.muat(props.objek)
  adegan.tampil(tampilan())
  versi.value++
}
/** With `view`: how far the 3D covers the plan, and whether the seat was reached (its card waits for that). */
const muncul = ref(false)
const sampai = ref(false)
const PUDAR = 450
async function bukaView() {
  if (!adegan || keadaan.value !== 'siap') return
  await nextTick()
  adegan.ukuran()
  samakan()
  const k = pilihan.value.at(-1)
  if (!k) return void tutupView()
  sampai.value = false
  adegan.mulaiDari(k, adegan.atasKursi(k, props.letak?.(k.o.id)))
  // one picture from above has to be there before it fades in over the plan
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
  if (!terbuka.value) return
  muncul.value = true
  kanvas.value?.focus({ preventScroll: true })
  await dudukDi(k)
  if (!menutup) sampai.value = true
}
let menutup = false
async function tutupView(k?: KursiRuang) {
  if (menutup) return
  menutup = true
  sampai.value = false
  if (adegan && k && muncul.value) {
    const terbang = adegan.naik(k, adegan.atasKursi(k, props.letak?.(k.o.id)))
    // the plan comes back through the last part of the way up
    if (gerak.value !== 'reduce') await new Promise(r => setTimeout(r, 1200 - PUDAR * 0.7))
    muncul.value = false
    await Promise.all([terbang, new Promise(r => setTimeout(r, gerak.value === 'reduce' ? 0 : PUDAR))])
  }
  muncul.value = false
  terbuka.value = false
  // back to the still picture, or the stage lights would go on sweeping unseen
  if (props.view) adegan?.semua(false)
  menutup = false
}
watch(terbuka, (b) => {
  if (b && props.view) void bukaView()
})
/** From behind the 2D plan to the 3D tab, or back. */
watch(() => props.view, async () => {
  duduk.value = undefined
  terbuka.value = false
  muncul.value = false
  penuh.value = false
  tutupTemuan()
  await nextTick()
  if (!adegan) return
  adegan.ukuran()
  ukurBar()
  samakan()
  adegan.keLantai(lantai.value, false)
})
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
      saatKursi: klikKursi,
      saatKursiDua: klikKursiDua,
      saatMeja: klikMeja,
      saatMejaDua: klikMejaDua,
      saatKosong: () => {
        setelanBuka.value = false
        tutupTemuan()
      },
      saatTunjuk: t => (tunjuk.value = t),
      saatHilang: () => {
        if (tidur()) emit('hilang')
        else keadaan.value = 'gagal'
      },
    })
    adegan = a
    // a handle for looking at the scene from the browser console while developing
    if (import.meta.dev) Object.assign(window, { __denah3d: a })
    a.sensitif(setelan.value)
    a.ukuran()
    a.muat(props.objek)
    a.tampil(tampilan())
    versi.value++
    keadaan.value = 'siap'
    // the status bar takes its place first: the hall is framed under it
    await nextTick()
    ukurBar()
    a.keLantai(lantai.value, false)
    if (props.view && terbuka.value) void bukaView()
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
watch(() => props.objek, (o) => {
  if (!adegan || tidur()) return
  adegan.muat(o)
  versi.value++
  // a changed plan is built anew: hold on to the same seat, or let go when it is gone
  if (duduk.value) {
    const kini = adegan.kursi(duduk.value.o.id)
    if (kini) duduk.value = kini
    else berdiri()
  }
  const t = temuan.value
  if (t?.jenis === 'meja' || (t?.jenis === 'kursi' && adegan.kursi(t.kursi.o.id)?.o.status !== 'free')) tutupTemuan()
})
watch(() => [props.dipilih, props.cocok, props.ekstra, sorot.value], () => {
  if (!tidur()) adegan?.tampil(tampilan())
})
watch(lantai, (l) => {
  if (!adegan || adegan.lantaiAktif === l || props.view) return
  duduk.value = undefined
  tutupTemuan()
  adegan.keLantai(l)
})
watch(setelan, s => adegan?.sensitif(s), { deep: true })

defineExpose({
  lihat,
  siap: computed(() => keadaan.value !== 'memuat'),
  sedangView: computed(() => Boolean(duduk.value)),
  /** The booking went through: get up from the seat it was made from. */
  selesai() {
    tutupTemuan()
    if (duduk.value) berdiri()
  },
  /** Centre on a seat found by the search bar. */
  keObjek(o: ObjekDenah) {
    const k = adegan?.kursi(o.id)
    if (!k) return
    duduk.value = undefined
    void adegan!.dekati(k, 7)
  },
})
</script>

<template>
  <div
    ref="kotak"
    class="overflow-hidden bg-shell"
    :inert="view && !terbuka"
    :class="view ? ['fixed inset-0 z-30 transition-opacity duration-[450ms] ease-in-out motion-reduce:transition-none', { 'invisible': !terbuka || keadaan === 'memuat', 'opacity-0': !muncul && keadaan !== 'gagal' }] : penuh ? 'fixed inset-0 z-30' : 'relative h-[60dvh] min-h-96 rounded-panel border border-default sm:h-[min(72dvh,46rem)]'"
  >
    <canvas
      ref="kanvas"
      tabindex="0"
      class="absolute inset-0 size-full cursor-grab touch-none outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
      role="application"
      aria-label="Denah 3D. Panah atau W A S D menggeser kamera. Untuk pembaca layar pakai tampilan 2D."
    />

    <div
      v-if="keadaan === 'memuat'"
      class="absolute inset-0 grid place-items-center bg-shell"
      role="status"
    >
      <span class="flex items-center gap-2 text-sm font-semibold text-muted">
        <UIcon
          name="i-lucide-loader-circle"
          class="size-5 animate-spin"
        />
        Menyiapkan denah 3D…
      </span>
    </div>
    <div
      v-else-if="keadaan === 'gagal'"
      class="absolute inset-0 grid place-items-center bg-shell p-6 text-center"
    >
      <div class="grid max-w-sm justify-items-center gap-3">
        <UIcon
          name="i-lucide-monitor-x"
          class="size-8 text-muted"
        />
        <p class="text-sm">
          Perangkat ini tidak bisa menampilkan denah 3D. Semua kursi tetap bisa dipesan di tampilan 2D.
        </p>
        <UButton
          color="primary"
          class="min-h-11"
          @click="view ? berdiri() : emit('ke2d')"
        >
          {{ view ? 'Kembali ke denah' : 'Buka tampilan 2D' }}
        </UButton>
      </div>
    </div>

    <template v-else>
      <!-- in a seat: where you are, and the way back -->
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
          <span class="max-sm:hidden">View dari kursi</span><span class="sm:hidden">Kursi</span> {{ duduk.o.label }}
        </span>
      </div>

      <!-- from above: status filters -->
      <div
        v-else-if="!view"
        ref="bar"
        class="absolute inset-x-2 top-2 sm:start-3 sm:end-16 sm:top-3"
      >
        <EventDenahStatus
          v-model="status"
          :kursi="diLantai.map(k => k.o)"
          melayang
        >
          <AppSeg
            v-if="penuh"
            v-model="lantai"
            class="col-span-4 justify-self-start shadow-panel"
            :options="[...new Set(objek.map(o => o.floor))].sort().map(l => ({ value: l, label: `Lantai ${l}` }))"
          />
        </EventDenahStatus>
      </div>

      <!-- camera tools -->
      <div
        v-if="!view || sampai"
        class="absolute end-3 grid gap-1.5 sm:top-3"
        :class="duduk ? 'top-3' : penuh ? 'top-[10.25rem]' : 'top-28'"
      >
        <UButton
          v-if="!view"
          color="neutral"
          variant="outline"
          :icon="penuh ? 'i-lucide-minimize-2' : 'i-lucide-maximize-2'"
          class="size-11 justify-center shadow-panel"
          :aria-label="penuh ? 'Keluar dari layar penuh' : 'Layar penuh'"
          @click="penuh = !penuh"
        />
        <template v-if="!duduk">
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-settings-2"
            class="size-11 justify-center shadow-panel"
            aria-label="Atur kamera"
            :aria-expanded="setelanBuka"
            @click="setelanBuka = !setelanBuka"
          />
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-home"
            class="size-11 justify-center shadow-panel"
            aria-label="Lihat seluruh lantai"
            @click="tutupTemuan(), adegan?.semua()"
          />
        </template>
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-plus"
          class="size-11 justify-center shadow-panel max-sm:hidden"
          aria-label="Lebih dekat"
          @click="adegan?.kendali.zoom(0.75)"
        />
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-minus"
          class="size-11 justify-center shadow-panel max-sm:hidden"
          aria-label="Lebih jauh"
          @click="adegan?.kendali.zoom(1.33)"
        />
      </div>

      <div
        v-if="setelanBuka && !duduk"
        class="absolute end-16 top-3 z-10 grid w-[min(20rem,calc(100%-5rem))] gap-4 rounded-panel bg-default p-4 shadow-xl"
      >
        <p class="font-display text-base font-bold text-highlighted">
          Kecepatan kamera
        </p>
        <label
          v-for="g in GESERAN"
          :key="g.kunci"
          class="grid gap-1.5"
        >
          <span class="flex items-baseline justify-between gap-2 text-sm font-semibold text-highlighted">
            {{ g.label }}
            <span class="num text-xs text-muted">{{ Math.round(setelan[g.kunci] * 100) }}%</span>
          </span>
          <USlider
            v-model="setelan[g.kunci]"
            :min="0.3"
            :max="2.5"
            :step="0.1"
            :aria-label="`Kecepatan ${g.label.toLowerCase()}`"
          />
          <span class="text-xs text-muted">{{ g.ket }}</span>
        </label>
        <UButton
          color="neutral"
          variant="soft"
          class="min-h-10 justify-center"
          @click="setelan = { ...SETELAN }"
        >
          Kembalikan ke awal
        </UButton>
      </div>

      <span
        v-if="tunjuk && teksTunjuk && !duduk"
        class="pointer-events-none absolute z-10 max-w-64 -translate-x-1/2 -translate-y-full rounded-lg bg-ink-900/90 px-2.5 py-1.5 text-xs font-semibold text-white"
        :style="{ left: `${tunjuk.x}px`, top: `${tunjuk.y - 14}px` }"
      >{{ teksTunjuk }}</span>

      <!-- the seat you are in -->
      <div
        v-if="kartu && (!view || sampai)"
        class="absolute inset-x-2 bottom-2 grid gap-2 rounded-panel bg-default p-3 shadow-xl sm:inset-x-3 sm:end-auto sm:bottom-3 sm:w-96 sm:gap-3 sm:p-4"
      >
        <div>
          <p class="text-xs font-bold tracking-wide text-gold-deep uppercase">
            {{ kartu.kesan }}<template v-if="urutan >= 0 && pilihan.length > 1">
              · {{ angka(urutan + 1) }} dari {{ angka(pilihan.length) }}
            </template>
          </p>
          <p class="font-display text-lg leading-snug font-bold text-highlighted sm:text-xl">
            {{ kartu.judul }}
          </p>
          <p class="text-sm text-muted">
            {{ kartu.kelas }}<template v-if="kartu.harga">
              · <span class="num">{{ rupiah(kartu.harga) }}</span>
            </template> · {{ kartu.status }}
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
        <p
          v-if="!kartu.kosong"
          class="text-sm font-semibold text-error"
          role="status"
        >
          Kursi ini baru saja terisi. Pilih kursi lain.
        </p>
        <div class="flex gap-1.5 sm:gap-2">
          <template v-if="urutan >= 0">
            <template v-if="pilihan.length > 1">
              <UButton
                color="neutral"
                variant="outline"
                icon="i-lucide-chevron-left"
                class="size-11 shrink-0 justify-center"
                aria-label="Kursi pilihan sebelumnya"
                @click="geserKursi(-1)"
              />
              <UButton
                color="neutral"
                variant="outline"
                icon="i-lucide-chevron-right"
                class="size-11 shrink-0 justify-center"
                aria-label="Kursi pilihan berikutnya"
                @click="geserKursi(1)"
              />
            </template>
            <UButton
              color="neutral"
              variant="outline"
              class="min-h-11 flex-1 justify-center px-1.5 text-xs whitespace-nowrap sm:px-3 sm:text-sm"
              @click="lepasKursi"
            >
              Lepas kursi
            </UButton>
            <UButton
              color="primary"
              class="min-h-11 flex-1 justify-center px-1.5 text-xs whitespace-nowrap sm:px-3 sm:text-sm"
              @click="emit('booking')"
            >
              {{ pilihan.length > 1 ? `Booking ${angka(pilihan.length)} kursi` : 'Booking' }}
            </UButton>
          </template>
          <UButton
            v-else-if="kartu.kosong && bolehPilih"
            color="primary"
            class="min-h-11 flex-1 justify-center"
            @click="emit('kursi', duduk!.o)"
          >
            Pilih kursi ini
          </UButton>
        </div>
      </div>

      <!-- find a free seat -->
      <div
        v-else-if="!view"
        class="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-end gap-2"
      >
        <div
          v-if="teksTemuan"
          class="pointer-events-auto flex w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-panel bg-default p-3 shadow-xl sm:w-auto"
          role="status"
        >
          <span class="min-w-0 flex-1 sm:max-w-80">
            <b class="block text-sm text-highlighted">{{ teksTemuan.judul }}</b>
            <span class="num block text-xs text-muted">{{ teksTemuan.isi }}</span>
          </span>
          <UButton
            v-if="temuan?.jenis === 'kursi'"
            color="neutral"
            variant="outline"
            icon="i-lucide-eye"
            class="min-h-11"
            @click="dudukDi(temuan.kursi)"
          >
            View
          </UButton>
          <UButton
            v-if="bolehPilih && temuan?.jenis !== 'habis'"
            color="primary"
            class="min-h-11"
            @click="pilihTemuan"
          >
            {{ temuan?.jenis === 'meja' ? `Pilih ${angka(temuan.meja.kursi.length)} kursi` : 'Pilih kursi ini' }}
          </UButton>
          <UButton
            color="neutral"
            variant="ghost"
            icon="i-lucide-x"
            class="size-11 justify-center"
            aria-label="Tutup"
            @click="tutupTemuan"
          />
        </div>
        <UButton
          color="primary"
          icon="i-lucide-locate-fixed"
          class="pointer-events-auto min-h-11"
          @click="cariKosong"
        >
          {{ temuan?.jenis === 'kursi' && temuan.dari > 1 ? 'Kursi kosong berikutnya' : 'Cari kursi kosong' }}
        </UButton>
        <div
          v-if="penuh"
          class="pointer-events-auto ms-auto"
        >
          <slot name="pilihan" />
        </div>
      </div>
    </template>
  </div>
</template>
