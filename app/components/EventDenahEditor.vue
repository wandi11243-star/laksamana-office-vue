<!--
  Full-screen editor of one event's floor plan: move tables, rename, add or take
  away chairs, add a table. Nothing is sent until "Simpan denah"; a booked, sold
  or locked chair keeps its number and cannot be removed (the API refuses too).
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { STATUS_KURSI, bernama, titikWajik, ukuranDenah, urutArea, warnaArea } from '~/utils/event-denah'
import type { DenahTiket } from '~/utils/event-denah'
import { aturKursi, bertumpuk, geserBersama, kirimanDenah, kursiMejaIni, namaMejaBaru, nomorBerikut, tempatKosong, terpakai } from '~/utils/event-editor'
import type { Benda } from '~/utils/event-editor'
import { PILIHAN_KURSI, PILIHAN_MEJA, perabotMeja } from '~/utils/event-3d/perabot'
import { angka } from '~/utils/format'

const MEJA = 'fill-seat-wood stroke-meja-kosong-ink'
/** a table switched off: grey, a dashed edge */
const MATI = 'fill-meja-lain/20 stroke-meja-lain'
const props = defineProps<{ eventId: string, denah: DenahTiket }>()
const emit = defineEmits<{ selesai: [], tutup: [] }>()

const toast = useToast()
const loket = useLoketTiket(() => props.eventId)

const benda = ref<Benda[]>([])
let versi = ''
const riwayat = ref<string[]>([])
function muat(d: DenahTiket) {
  benda.value = d.objects.map(o => ({ ...o, kunci: o.id }))
  versi = d.version
  riwayat.value = []
}
muat(props.denah)
const berubah = computed(() => riwayat.value.length > 0)
/** Call before every change, so it can be taken back. */
function catat() {
  riwayat.value = [...riwayat.value.slice(-49), JSON.stringify(benda.value)]
}
function urungkan() {
  const lalu = riwayat.value.pop()
  if (lalu) benda.value = JSON.parse(lalu) as Benda[]
}

const lantaiAda = computed(() => [...new Set(benda.value.map(o => o.floor))].sort())
const lantai = ref(lantaiAda.value[0] ?? '1')
const diLantai = computed(() => benda.value.filter(o => o.floor === lantai.value))
const urutan = { area: 0, table: 1, seat: 2 } as const
// among signs the biggest is painted first, as on the plan itself
const gambar = computed(() => urutArea(diLantai.value).sort((a, b) => urutan[a.kind] - urutan[b.kind]))
const ukuran = computed(() => {
  const u = ukuranDenah(diLantai.value)
  return { w: u.w + 300, h: u.h + 300 }
})
const tumpuk = computed(() => bertumpuk(diLantai.value))

const skala = ref(0.8)
const zoom = (kali: number) => (skala.value = Math.min(1.6, Math.max(0.2, skala.value * kali)))
const kotak = ref<HTMLElement>()

// ── selection and dragging ──
const pilih = ref('')
const terpilih = computed(() => benda.value.find(o => o.kunci === pilih.value))
/** Picked together with Shift (or Ctrl/⌘) and moved as one; `pilih` is the last of them. */
const grup = ref<string[]>([])
const banyak = computed(() => grup.value.length > 1)
const isiGrup = computed(() => grup.value.flatMap(k => benda.value.filter(o => o.kunci === k)))
// whatever picks one thing (a new table, a floor, an empty spot) starts the group over
watch(pilih, (k) => {
  if (!k) grup.value = []
  else if (!grup.value.includes(k)) grup.value = [k]
})
watch(lantai, () => (pilih.value = ''))
/** A table takes its chairs along. */
const rombongan = (o: Benda) => (o.kind === 'table' ? [o, ...kursiMejaIni(benda.value, o)] : [o])
const geser = (o: Benda, dx: number, dy: number) => geserBersama(benda.value, [o.kunci], dx, dy)
function tombolGeser(dx: number, dy: number) {
  if (!grup.value.length) return
  catat()
  geserBersama(benda.value, grup.value, dx, dy)
}
function lepasGrup() {
  grup.value = pilih.value ? [pilih.value] : []
}

let seret: { kunci: string, x: number, y: number, mulai: boolean, sendiri: boolean } | null = null
function tekan(o: Benda, e: PointerEvent) {
  let sendiri = false
  if (e.shiftKey || e.ctrlKey || e.metaKey) {
    // into the group, or out of it again
    if (grup.value.includes(o.kunci) && banyak.value) {
      grup.value = grup.value.filter(k => k !== o.kunci)
      if (pilih.value === o.kunci) pilih.value = grup.value.at(-1)!
      return
    }
    grup.value = [...grup.value.filter(k => k !== o.kunci), o.kunci]
  }
  // pressed on one of the group: it stays together to be dragged, a plain click picks only this one
  else if (grup.value.includes(o.kunci)) sendiri = banyak.value
  else grup.value = [o.kunci]
  pilih.value = o.kunci
  // dragging is for a mouse; on a touch screen the finger pans and the arrows move
  if (e.pointerType !== 'mouse') return
  e.preventDefault()
  seret = { kunci: o.kunci, x: e.clientX, y: e.clientY, mulai: false, sendiri }
}
function tarik(e: PointerEvent) {
  if (!seret) return
  const dx = Math.round((e.clientX - seret.x) / skala.value / 5) * 5
  const dy = Math.round((e.clientY - seret.y) / skala.value / 5) * 5
  if (!dx && !dy) return
  if (!seret.mulai) {
    catat()
    seret.mulai = true
  }
  geserBersama(benda.value, grup.value, dx, dy)
  seret.x += dx * skala.value
  seret.y += dy * skala.value
}
function lepas() {
  if (seret?.sendiri && !seret.mulai) grup.value = [seret.kunci]
  seret = null
}
onMounted(() => window.addEventListener('pointerup', lepas))
onBeforeUnmount(() => window.removeEventListener('pointerup', lepas))

// ── the selected object ──
const kursiTerpilih = computed(() => (terpilih.value?.kind === 'table' ? kursiMejaIni(benda.value, terpilih.value) : []))
const terkunci = computed(() => (terpilih.value ? rombongan(terpilih.value).some(terpakai) : false))
const kelasKursi = computed(() => props.denah.classes.filter(k => k.seated).map(k => ({ value: k.id, label: k.name })))

function ubahNama(nilai: string) {
  const o = terpilih.value
  const nama = nilai.trim()
  if (!o || nama === o.label) return
  if (!nama) return toast.add({ title: 'Nama atau nomor tidak boleh kosong.', color: 'error' })
  if (o.kind !== 'area' && diLantai.value.some(b => b !== o && b.kind === o.kind && b.label.toLowerCase() === nama.toLowerCase())) {
    return toast.add({ title: `${o.kind === 'table' ? 'Meja' : 'Kursi'} ${nama} sudah ada di lantai ini.`, color: 'error' })
  }
  catat()
  const kursi = o.kind === 'table' ? kursiMejaIni(benda.value, o) : []
  o.label = nama
  for (const k of kursi) k.meja = nama
}
function ubahArea(nilai: string) {
  const o = terpilih.value
  if (!o || nilai.trim() === o.area) return
  catat()
  for (const b of rombongan(o)) b.area = nilai.trim()
}
function ubahKelas(id: string) {
  const o = terpilih.value
  if (!o) return
  catat()
  for (const b of rombongan(o)) b.class_id = id
}

// an older API drops these two fields on save, so they stay shut until it sends them
const bisaPerabot = computed(() => props.denah.objects.some(o => o.kind === 'table' && o.jenis_meja !== undefined))
// the lists show the type the table really has; the one its name gives is marked, and picking it
// stores nothing, so the name keeps ruling that table (and rows 1–8 keep their wall bench)
const perabot = computed(() => (terpilih.value?.kind === 'table' ? perabotMeja(terpilih.value, kursiTerpilih.value.length) : undefined))
const pilihanMeja = computed(() => PILIHAN_MEJA.map(p => ({ ...p, label: p.value === perabot.value?.mejaBawaan ? `${p.label} (bawaan)` : p.label })))
const pilihanKursi = computed(() => PILIHAN_KURSI.map(p => ({
  ...p,
  label: p.value === perabot.value?.kursiBawaan ? `${p.label} (${perabot.value.dinding ? 'bawaan, + bangku dinding' : 'bawaan'})` : p.label,
})))
function ubahPerabot(kunci: 'jenis_meja' | 'jenis_kursi', nilai: string) {
  const o = terpilih.value
  if (!o) return
  const bawaan = kunci === 'jenis_meja' ? perabot.value?.mejaBawaan : perabot.value?.kursiBawaan
  catat()
  o[kunci] = nilai === bawaan ? '' : nilai
}

/** Back to what the name says, table and chairs in one step. */
function perabotBawaan() {
  const o = terpilih.value
  if (!o) return
  catat()
  Object.assign(o, { jenis_meja: '', jenis_kursi: '' })
}

// ── a table out of use for a while: its seats stay, with their numbers, but nobody sees or sells them ──
// an older API drops the switch, so it stays shut until the plan carries it
const bisaNonaktif = computed(() => props.denah.objects.some(o => o.kind === 'table' && o.nonaktif !== undefined))
const mejaMati = computed(() => new Set(benda.value.filter(o => o.kind === 'table' && o.nonaktif).map(o => `${o.floor}|${o.label}`)))
/** A seat of a table switched off, shown faint here so its number is still in sight. */
const kursiMati = (o: Benda) => o.kind === 'seat' && mejaMati.value.has(`${o.floor}|${o.meja}`)
/** A guest on the table (a booking, a payment, a basket) keeps it on; seats the crew locked do not. */
const adaTamu = computed(() => kursiTerpilih.value.some(k => !k.nonaktif && Boolean(k.status) && !['free', 'locked'].includes(k.status!)))
function ubahNonaktif(nilai: boolean) {
  const o = terpilih.value
  if (!o || o.kind !== 'table') return
  catat()
  o.nonaktif = nilai
}

/** The class most chairs of this floor have, else the first seated one. */
function kelasBiasa() {
  const hitung = new Map<string, number>()
  for (const o of diLantai.value) if (o.kind === 'seat' && o.class_id) hitung.set(o.class_id, (hitung.get(o.class_id) ?? 0) + 1)
  return [...hitung].sort((a, b) => b[1] - a[1])[0]?.[0] ?? kelasKursi.value[0]?.value ?? ''
}
let nomorKunci = 0
const kursiBaru = (meja: Benda, label: number): Benda => ({
  kunci: `baru-${++nomorKunci}`, id: '', kind: 'seat', shape: 'circle', label: String(label), meja: meja.label, area: meja.area,
  floor: meja.floor, x: meja.x, y: meja.y, w: 44, h: 44, class_id: meja.class_id || kelasBiasa(), status: 'free',
})

function tambahKursi() {
  const m = terpilih.value
  if (!m || m.kind !== 'table') return
  catat()
  const kursi = [...kursiTerpilih.value]
  const baru = kursiBaru({ ...m, class_id: kursi[0]?.class_id ?? m.class_id }, nomorBerikut(benda.value, m.floor))
  benda.value.push(baru)
  // the pushed object is now reactive: arrange that one, not the raw copy
  const semua = kursiMejaIni(benda.value, m)
  aturKursi(m, semua)
  m.capacity = semua.length
}
function kurangiKursi() {
  const m = terpilih.value
  const k = [...kursiTerpilih.value].reverse().find(x => !terpakai(x))
  if (!m || !k) return
  catat()
  benda.value = benda.value.filter(b => b.kunci !== k.kunci)
  const meja = terpilih.value!
  const sisa = kursiMejaIni(benda.value, meja)
  aturKursi(meja, sisa)
  meja.capacity = sisa.length
}
function tambahMeja() {
  catat()
  const el = kotak.value
  const x = Math.round(((el?.scrollLeft ?? 0) + (el?.clientWidth ?? 600) / 2) / skala.value / 5) * 5
  const y = Math.round(((el?.scrollTop ?? 0) + (el?.clientHeight ?? 400) / 2) / skala.value / 5) * 5
  benda.value.push({
    kunci: `baru-${++nomorKunci}`, id: '', kind: 'table', shape: 'circle', label: namaMejaBaru(benda.value, lantai.value), meja: '', area: '',
    floor: lantai.value, x: Math.max(80, x - 46), y: Math.max(80, y - 46), w: 92, h: 92, class_id: kelasBiasa(), capacity: 4,
  })
  const m = benda.value[benda.value.length - 1]!
  const awal = nomorBerikut(benda.value, lantai.value)
  benda.value.push(...[0, 1, 2, 3].map(i => kursiBaru(m, awal + i)))
  const rombong = [m, ...kursiMejaIni(benda.value, m)]
  aturKursi(m, rombong.slice(1))
  const { dx, dy } = tempatKosong(benda.value, rombong)
  geser(m, dx, dy)
  pilih.value = m.kunci
  // it may have landed outside what is on screen
  void nextTick(() => el?.scrollTo({ left: (m.x + m.w / 2) * skala.value - el.clientWidth / 2, top: (m.y + m.h / 2) * skala.value - el.clientHeight / 2 }))
}
function hapus() {
  const o = terpilih.value
  if (!o || terkunci.value) return
  catat()
  const buang = new Set(rombongan(o).map(b => b.kunci))
  benda.value = benda.value.filter(b => !buang.has(b.kunci))
  pilih.value = ''
}

// ── saving and leaving ──
const sibuk = ref(false)
async function simpan() {
  if (sibuk.value) return
  sibuk.value = true
  try {
    await loket.simpanDenah(versi, kirimanDenah(benda.value))
    riwayat.value = []
    toast.add({ title: 'Denah tersimpan.', color: 'success' })
    emit('selesai')
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    sibuk.value = false
  }
}
const yakinKeluar = ref(false)
function keluar() {
  if (berubah.value && !yakinKeluar.value) yakinKeluar.value = true
  else emit('tutup')
}
watch(berubah, () => (yakinKeluar.value = false))
const tahan = (e: BeforeUnloadEvent) => {
  if (berubah.value) e.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', tahan))
onBeforeUnmount(() => window.removeEventListener('beforeunload', tahan))
</script>

<template>
  <UModal
    :open="true"
    fullscreen
    :dismissible="false"
    :close="false"
    title="Ubah denah"
    description="Perubahan hanya untuk event ini, baru berlaku setelah disimpan."
    :ui="{ body: 'flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3 sm:p-4', footer: 'flex-wrap justify-end gap-2' }"
  >
    <template #body>
      <div class="flex flex-wrap items-center gap-2">
        <AppSeg
          v-model="lantai"
          :options="lantaiAda.map(l => ({ value: l, label: `Lantai ${l}` }))"
        />
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-plus"
          class="min-h-11"
          @click="tambahMeja"
        >
          Tambah meja
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-undo-2"
          class="min-h-11"
          :disabled="!riwayat.length"
          @click="urungkan"
        >
          Urungkan
        </UButton>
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
        <span
          v-if="tumpuk.size"
          class="text-xs font-semibold text-error num"
          role="status"
        >{{ angka(tumpuk.size) }} benda bertumpuk (garis merah)</span>
      </div>

      <div class="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div
          ref="kotak"
          class="h-[52dvh] overflow-auto overscroll-x-contain rounded-panel border border-default bg-muted lg:h-full"
        >
          <svg
            :width="ukuran.w * skala"
            :height="ukuran.h * skala"
            :viewBox="`0 0 ${ukuran.w} ${ukuran.h}`"
            class="block select-none"
            @pointermove="tarik"
            @click.self="(e: MouseEvent) => { if (!e.shiftKey && !e.ctrlKey && !e.metaKey) pilih = '' }"
          >
            <g
              v-for="o in gambar"
              :key="o.kunci"
              class="cursor-move"
              role="button"
              :opacity="kursiMati(o) ? 0.3 : 1"
              :stroke-dasharray="o.kind === 'table' && o.nonaktif ? '8 6' : undefined"
              :aria-label="`${o.kind === 'seat' ? 'Kursi' : o.kind === 'table' ? 'Meja' : 'Area'} ${o.label}${o.kind === 'table' && o.nonaktif ? ', nonaktif' : ''}`"
              @pointerdown="tekan(o, $event)"
            >
              <ellipse
                v-if="o.shape === 'circle' || o.kind === 'seat'"
                :cx="o.x + o.w / 2"
                :cy="o.y + o.h / 2"
                :rx="o.w / 2"
                :ry="o.h / 2"
                :class="[o.kind === 'seat' ? STATUS_KURSI[o.status ?? 'free'].isi : o.kind === 'table' ? (o.nonaktif ? MATI : MEJA) : 'fill-white stroke-meja-kosong-line', tumpuk.has(o.kunci) ? 'stroke-error' : '']"
                :stroke-width="tumpuk.has(o.kunci) ? 4 : 2"
              />
              <polygon
                v-else-if="o.shape === 'diamond'"
                :points="titikWajik(o)"
                :class="[o.nonaktif ? MATI : MEJA, tumpuk.has(o.kunci) ? 'stroke-error' : '']"
                :stroke-width="tumpuk.has(o.kunci) ? 4 : 2"
              />
              <rect
                v-else
                :x="o.x"
                :y="o.y"
                :width="o.w"
                :height="o.h"
                rx="12"
                :class="[o.kind === 'area' ? warnaArea(o.label).isi : o.nonaktif ? MATI : MEJA, tumpuk.has(o.kunci) ? 'stroke-error' : '']"
                :stroke-width="tumpuk.has(o.kunci) ? 4 : 2"
              />
              <ellipse
                v-if="grup.includes(o.kunci)"
                :cx="o.x + o.w / 2"
                :cy="o.y + o.h / 2"
                :rx="o.w / 2 + 6"
                :ry="o.h / 2 + 6"
                class="fill-none stroke-primary"
                stroke-width="5"
              />
              <text
                v-if="bernama(o)"
                :x="o.x + o.w / 2"
                :y="o.y + o.h / 2 - (o.kind === 'table' && o.nonaktif ? 10 : 0)"
                text-anchor="middle"
                :transform="o.kind === 'area' && o.h > o.w * 2.5 ? `rotate(-90 ${o.x + o.w / 2} ${o.y + o.h / 2})` : undefined"
                dominant-baseline="central"
                class="font-bold"
                :class="o.kind === 'seat' ? ['text-[15px]', STATUS_KURSI[o.status ?? 'free'].tulis] : [o.kind === 'area' ? warnaArea(o.label).tulis : o.nonaktif ? 'fill-meja-lain' : 'fill-meja-kosong-ink', 'text-[20px]']"
              >{{ o.label }}</text>
              <text
                v-if="o.kind === 'table' && o.nonaktif"
                :x="o.x + o.w / 2"
                :y="o.y + o.h / 2 + 13"
                text-anchor="middle"
                dominant-baseline="central"
                class="fill-meja-lain text-[14px] font-semibold"
              >Nonaktif</text>
            </g>
          </svg>
        </div>

        <div class="rounded-panel border border-default bg-default p-3 text-sm lg:overflow-y-auto">
          <p
            v-if="!terpilih"
            class="text-muted"
          >
            Ketuk meja, kursi, atau area untuk mengubahnya. Di laptop bisa langsung diseret. Tahan Shift sambil klik untuk memilih beberapa sekaligus, lalu seret salah satunya.
          </p>
          <div
            v-else-if="banyak"
            class="grid gap-3"
          >
            <div>
              <p class="font-semibold text-highlighted num">
                {{ angka(grup.length) }} dipilih
              </p>
              <p class="text-muted">
                {{ isiGrup.map(o => `${o.kind === 'seat' ? 'Kursi' : o.kind === 'table' ? 'Meja' : 'Area'} ${o.label}`).join(', ') }}
              </p>
            </div>
            <p class="text-xs text-muted">
              Seret salah satunya atau pakai tombol panah: semuanya ikut pindah, kursinya juga. Shift + klik sekali lagi untuk melepas satu.
            </p>
            <div>
              <p class="mb-1 text-xs text-muted">
                Geser
              </p>
              <div class="flex gap-2">
                <UButton
                  v-for="a in ([['left', -10, 0, 'kiri'], ['up', 0, -10, 'atas'], ['down', 0, 10, 'bawah'], ['right', 10, 0, 'kanan']] as const)"
                  :key="a[0]"
                  color="neutral"
                  variant="outline"
                  :icon="`i-lucide-arrow-${a[0]}`"
                  :aria-label="`Geser semua ke ${a[3]}`"
                  class="size-11 justify-center"
                  @click="tombolGeser(a[1], a[2])"
                />
              </div>
            </div>
            <UButton
              color="neutral"
              variant="outline"
              class="min-h-11 justify-self-start"
              @click="lepasGrup"
            >
              Pilih satu saja
            </UButton>
          </div>
          <div
            v-else
            :key="terpilih.kunci"
            class="grid gap-3"
          >
            <UFormField :label="terpilih.kind === 'seat' ? 'Nomor kursi' : terpilih.kind === 'table' ? 'Nama meja' : 'Tulisan area'">
              <UInput
                :model-value="terpilih.label"
                :disabled="terpilih.kind === 'seat' && terkunci"
                maxlength="32"
                class="w-full"
                @change="ubahNama(($event.target as HTMLInputElement).value)"
              />
            </UFormField>
            <UFormField
              v-if="terpilih.kind === 'table'"
              label="Area"
              help="mis. VIP Room, Balkon"
            >
              <UInput
                :model-value="terpilih.area"
                maxlength="60"
                class="w-full"
                @change="ubahArea(($event.target as HTMLInputElement).value)"
              />
            </UFormField>
            <UFormField
              v-if="terpilih.kind !== 'area'"
              label="Kelas tiket"
            >
              <USelect
                :model-value="(terpilih.kind === 'table' ? kursiTerpilih[0]?.class_id : terpilih.class_id) || terpilih.class_id"
                :items="kelasKursi"
                :disabled="terkunci"
                class="w-full"
                @update:model-value="ubahKelas(String($event))"
              />
            </UFormField>

            <template v-if="terpilih.kind === 'table'">
              <UFormField
                label="Jenis meja (3D)"
                :help="bisaPerabot ? undefined : 'Belum bisa dipakai: server API belum diperbarui.'"
              >
                <USelect
                  :model-value="perabot?.meja"
                  :items="pilihanMeja"
                  :disabled="!bisaPerabot"
                  class="w-full"
                  @update:model-value="ubahPerabot('jenis_meja', String($event))"
                />
              </UFormField>
              <UFormField label="Jenis kursi (3D)">
                <USelect
                  :model-value="perabot?.kursi"
                  :items="pilihanKursi"
                  :disabled="!bisaPerabot"
                  class="w-full"
                  @update:model-value="ubahPerabot('jenis_kursi', String($event))"
                />
              </UFormField>
              <UButton
                v-if="bisaPerabot"
                color="neutral"
                variant="outline"
                icon="i-lucide-rotate-ccw"
                class="min-h-11 justify-center"
                :disabled="!terpilih.jenis_meja && !terpilih.jenis_kursi"
                @click="perabotBawaan"
              >
                Kembalikan ke default
              </UButton>
              <p
                v-if="terpilih.jenis_meja === 'sofa-u'"
                class="text-xs text-muted"
              >
                Sofa U pas untuk kursi di sisi belakang dan kedua samping meja. Cek hasilnya di tampilan 3D.
              </p>
              <UFormField
                v-if="bisaNonaktif"
                label="Status meja"
                :help="terpilih.nonaktif
                  ? 'Meja tampil abu-abu di denah. Kursinya disembunyikan dari denah, tamu, dan 3D; nomornya tetap dan tidak dipakai kursi lain.'
                  : adaTamu ? 'Masih ada pesanan di meja ini. Pindahkan dulu pesanannya.' : 'Untuk sementara: kursinya disembunyikan, nomornya tetap.'"
              >
                <USwitch
                  :model-value="Boolean(terpilih.nonaktif)"
                  label="Nonaktifkan meja"
                  :disabled="!terpilih.nonaktif && adaTamu"
                  @update:model-value="ubahNonaktif(Boolean($event))"
                />
              </UFormField>
            </template>

            <div
              v-if="terpilih.kind === 'table'"
              class="grid gap-2"
            >
              <p class="num">
                <b class="text-highlighted">{{ kursiTerpilih.length }}</b> kursi
              </p>
              <div class="flex flex-wrap gap-2">
                <UButton
                  color="primary"
                  variant="soft"
                  icon="i-lucide-plus"
                  class="min-h-11"
                  @click="tambahKursi"
                >
                  Tambah kursi
                </UButton>
                <UButton
                  color="neutral"
                  variant="outline"
                  icon="i-lucide-minus"
                  class="min-h-11"
                  :disabled="!kursiTerpilih.some(k => !terpakai(k))"
                  @click="kurangiKursi"
                >
                  Kurangi kursi
                </UButton>
              </div>
            </div>

            <div>
              <p class="mb-1 text-xs text-muted">
                Geser
              </p>
              <div class="flex gap-2">
                <UButton
                  v-for="a in ([['left', -10, 0, 'kiri'], ['up', 0, -10, 'atas'], ['down', 0, 10, 'bawah'], ['right', 10, 0, 'kanan']] as const)"
                  :key="a[0]"
                  color="neutral"
                  variant="outline"
                  :icon="`i-lucide-arrow-${a[0]}`"
                  :aria-label="`Geser ke ${a[3]}`"
                  class="size-11 justify-center"
                  @click="tombolGeser(a[1], a[2])"
                />
              </div>
            </div>

            <p
              v-if="terkunci"
              class="text-xs text-muted"
            >
              Ada kursi yang sudah dipesan atau dikunci: bisa digeser, tetapi nomor dan kelasnya tetap, dan tidak bisa dihapus.
            </p>
            <UButton
              v-else
              color="error"
              variant="outline"
              icon="i-lucide-trash-2"
              class="min-h-11 justify-self-start"
              @click="hapus"
            >
              {{ terpilih.kind === 'table' ? 'Hapus meja & kursinya' : 'Hapus' }}
            </UButton>
          </div>
        </div>
      </div>
    </template>
    <template #footer>
      <span
        v-if="yakinKeluar"
        class="me-auto text-sm font-semibold text-error"
        role="alert"
      >Perubahan belum disimpan.</span>
      <UButton
        :color="yakinKeluar ? 'error' : 'neutral'"
        variant="outline"
        class="min-h-11"
        :disabled="sibuk"
        @click="keluar"
      >
        {{ yakinKeluar ? 'Buang perubahan' : 'Tutup' }}
      </UButton>
      <UButton
        color="primary"
        class="min-h-11"
        :loading="sibuk"
        :disabled="sibuk || !berubah"
        @click="simpan"
      >
        {{ sibuk ? 'Memproses…' : 'Simpan denah' }}
      </UButton>
    </template>
  </UModal>
</template>
