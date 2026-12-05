<!--
  Layout editor: move, add, resize and rename tables, then hand the finished
  plan back through `simpan`. It writes nothing itself — the caller owns the
  write (PUT /master/layouts, /master/layoutTanggal, …) with the section's
  version, so the same editor serves the plan, a template and a single date.

  Two rules that are not negotiable, from the old editor (`:6288-6310`,
  `:6262-6280`):
    - Saving a template and saving one date are SEPARATE modes with one button
      each (`mode`). Saving a date into its template is what used to shift the
      plan of every weekday at once.
    - A plan stored for one date is not a template: it must not appear in the
      template picker, and cannot be deleted as one.

  On a phone the canvas cannot be dragged precisely, so the editor is read-only
  there and says so (recorded in reservasi.md bagian J): a plan moved by
  accident from a fingertip is worse than no edit at all.
-->
<script setup lang="ts">
import { useEventListener, useMediaQuery } from '@vueuse/core'
import type { FixDenah, LayoutDenah, MejaDenah, ZonaMeja } from '~/utils/venue-layouts'
import { JENIS_LATAR, LABEL_ZONA, SEAT_W, SEAT_H, ZONA_MEJA, kapasitasLayout } from '~/utils/venue-layouts'

const props = withDefaults(defineProps<{
  /** The plan being edited. Cloned inside; the caller's object is never touched. */
  layout: LayoutDenah
  /** `templat` = edits a template (every date using it); `tanggal` = edits the plan of ONE date. */
  mode?: 'templat' | 'tanggal'
  /** The date being edited, in `tanggal` mode. */
  tanggal?: { date: string, lt: 1 | 2 } | null
  /** Allow dragging & editing. Off on phones. */
  bisaUbah?: boolean
  /** Who last edited this plan, and when — shown ABOVE the plan, not below (`:6222-6229`). */
  jejak?: string
}>(), { bisaUbah: true, mode: 'templat', tanggal: null, jejak: '' })

/** `simpanTemplat` (mode templat) = save into the template. `simpanTanggal` (mode tanggal) = this date only. */
const emit = defineEmits<{
  simpanTemplat: [data: LayoutDenah]
  simpanTanggal: [data: LayoutDenah]
}>()

const lebar = useMediaQuery('(min-width: 1024px)')
const bolehUbah = computed(() => props.bisaUbah && lebar.value)

/** A copy of the plan with numeric coordinates: older saves hold some sizes as
 *  strings ("90"), and dragging would then concatenate instead of add. Saving
 *  writes the numbers back, which repairs the stored plan. */
function salinDenah(l: LayoutDenah): LayoutDenah {
  const c = structuredClone(toRaw(l))
  for (const o of [...(c.tables ?? []), ...(c.fixed ?? [])]) {
    o.x = Number(o.x) || 0
    o.y = Number(o.y) || 0
    o.w = Number(o.w) || 0
    o.h = Number(o.h) || 0
  }
  return c
}

const data = ref<LayoutDenah>(salinDenah(props.layout))
const sel = ref<number | null>(null)
const selF = ref<number | null>(null)
const kotor = ref(false)
const pita = ref<HTMLDivElement | null>(null)

watch(() => props.layout, (l) => {
  data.value = salinDenah(l)
  sel.value = null
  selF.value = null
  kotor.value = false
  // Right after OUR save the page reloads this same plan: the undo history
  // stays, so a saved change can still be undone (then saved again).
  // Any other new plan (another date or template, a reload) starts clean.
  if (Date.now() - baruDisimpan > JEDA_SIMPAN) {
    mundur.value = []
    maju.value = []
  }
  awal = JSON.stringify(data.value)
})

/** When this editor last emitted a save; the reload that follows keeps the undo history. */
let baruDisimpan = 0
const JEDA_SIMPAN = 20_000
function kirimSimpan() {
  baruDisimpan = Date.now()
  if (props.mode === 'templat') emit('simpanTemplat', data.value)
  else emit('simpanTanggal', data.value)
}

// --- undo / redo (owner, Nov 2026: "kalau ada salah edit bisa ctrl + z") ------
// Whole-plan snapshots: a plan is a few KB, so 100 steps cost nothing and every
// kind of change (drag, inspector, background, name) undoes the same way.
// Typing into one field within a second is ONE step, not one per keystroke.

const BATAS_UNDO = 100
const mundur = ref<string[]>([])
const maju = ref<string[]>([])
let awal = JSON.stringify(data.value)
let gabung = { kunci: '', waktu: 0 }

function simpanLangkah(snap: string) {
  mundur.value.push(snap)
  if (mundur.value.length > BATAS_UNDO) mundur.value.shift()
  maju.value = []
}

/** Call BEFORE a change. Same `kunci` within 1 s = the same step (typing). */
function catatLangkah(kunci = '') {
  const kini = Date.now()
  if (kunci && kunci === gabung.kunci && kini - gabung.waktu < 1000) {
    gabung.waktu = kini
    return
  }
  gabung = { kunci, waktu: kini }
  simpanLangkah(JSON.stringify(data.value))
}

function pulihkan(snap: string) {
  data.value = JSON.parse(snap) as LayoutDenah
  if (sel.value !== null && sel.value >= meja.value.length) sel.value = null
  if (selF.value !== null && selF.value >= (data.value.fixed?.length ?? 0)) selF.value = null
  kotor.value = snap !== awal
  gabung = { kunci: '', waktu: 0 }
}

function urungkan() {
  const snap = mundur.value.pop()
  if (snap === undefined) return
  maju.value.push(JSON.stringify(data.value))
  pulihkan(snap)
}

function ulangi() {
  const snap = maju.value.pop()
  if (snap === undefined) return
  mundur.value.push(JSON.stringify(data.value))
  pulihkan(snap)
}

/** Ctrl/Cmd+Z undoes, Ctrl+Y or Ctrl+Shift+Z redoes. Inside a text field the browser's own undo of that text wins. */
useEventListener(window, 'keydown', (e: KeyboardEvent) => {
  if (!bolehUbah.value || !(e.ctrlKey || e.metaKey) || e.altKey) return
  const el = e.target as HTMLElement | null
  if (el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))) return
  const k = e.key.toLowerCase()
  if (k === 'z' && !e.shiftKey) {
    e.preventDefault()
    urungkan()
  }
  else if (k === 'y' || (k === 'z' && e.shiftKey)) {
    e.preventDefault()
    ulangi()
  }
})

/** Delete / Backspace removes the selected table or fixture (Ctrl+Z brings it back). Typing in a field keeps its own keys. */
useEventListener(window, 'keydown', (e: KeyboardEvent) => {
  if (!bolehUbah.value || (e.key !== 'Delete' && e.key !== 'Backspace') || e.ctrlKey || e.metaKey || e.altKey) return
  const el = e.target as HTMLElement | null
  if (el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))) return
  if (sel.value === null && selF.value === null) return
  e.preventDefault()
  if (selF.value !== null) hapusLatar()
  else hapus()
})

const meja = computed<MejaDenah[]>(() => data.value.tables ?? [])
const total = computed(() => kapasitasLayout(data.value))
const mepet = computed(() => {
  const n = meja.value.length
  return new Set(meja.value.map(t => String(t.id))).size !== n
})

const pc = (v: number, totalPx: number) => `${((v / totalPx) * 100).toFixed(3)}%`
const kotak = (o: { x: number, y: number, w: number, h: number }) => ({
  left: pc(o.x, SEAT_W),
  top: pc(o.y, SEAT_H),
  width: pc(o.w, SEAT_W),
  height: pc(o.h, SEAT_H),
})

// --- dragging ----------------------------------------------------------------
// Pointer events only, no drag library: one table, one pointer, and the canvas
// box is all the maths needs (`leDragStart`/`leDragMove`, `:6288-6305`).

// A background block (stage, DJ, entrance…) is dragged the same way as a table;
// `latar` says which list the index points into.
let seret: { i: number, latar: boolean, sx: number, sy: number, ox: number, oy: number, rw: number, rh: number, geser: boolean, pra: string } | null = null

function mulai(e: PointerEvent, i: number, latar = false) {
  if (!bolehUbah.value) return
  if (latar) {
    selF.value = i
    sel.value = null
  }
  else {
    sel.value = i
    selF.value = null
  }
  const kotakPita = pita.value?.getBoundingClientRect()
  if (!kotakPita) return
  const t = latar ? data.value.fixed?.[i] : meja.value[i]
  if (!t) return
  seret = { i, latar, sx: e.clientX, sy: e.clientY, ox: t.x, oy: t.y, rw: kotakPita.width, rh: kotakPita.height, geser: false, pra: JSON.stringify(data.value) }
  window.addEventListener('pointermove', geserMeja)
  window.addEventListener('pointerup', lepasMeja, { once: true })
}

function geserMeja(e: PointerEvent) {
  if (!seret) return
  const t = seret.latar ? data.value.fixed?.[seret.i] : meja.value[seret.i]
  if (!t) return
  let nx = seret.ox + (e.clientX - seret.sx) / seret.rw * SEAT_W
  let ny = seret.oy + (e.clientY - seret.sy) / seret.rh * SEAT_H
  nx = Math.max(0, Math.min(SEAT_W - t.w, nx))
  ny = Math.max(0, Math.min(SEAT_H - t.h, ny))
  if (Math.abs(nx - seret.ox) > 2 || Math.abs(ny - seret.oy) > 2) seret.geser = true
  t.x = Math.round(nx)
  t.y = Math.round(ny)
}

function lepasMeja() {
  window.removeEventListener('pointermove', geserMeja)
  if (seret?.geser) {
    simpanLangkah(seret.pra)
    gabung = { kunci: '', waktu: 0 }
    kotor.value = true
  }
  seret = null
}

onBeforeUnmount(() => window.removeEventListener('pointermove', geserMeja))

// --- the inspector -----------------------------------------------------------

const terpilih = computed(() => (sel.value === null ? null : meja.value[sel.value] ?? null))

function set(prop: 'id' | 'cap' | 'zone' | 'w' | 'h', v: string) {
  const t = terpilih.value
  if (!t) return
  catatLangkah(`t:${sel.value}:${prop}`)
  // Assigning through the selected object keeps its identity, so the table on
  // the plan moves with the number typed into the inspector. The size is saved
  // as a NUMBER: a string "90" made the map add "553" + "90" (Dec 2026).
  if (prop === 'w' || prop === 'h') t[prop] = Math.max(20, Math.min(prop === 'w' ? SEAT_W : SEAT_H, Number(v) || 20))
  else (t as unknown as Record<string, string>)[prop] = v
  kotor.value = true
}

/** Next free "T<n>" id, so a new table never silently takes an existing number. */
/**
 * Background blocks (stage, DJ, entrance…) are switched off per plan, not
 * deleted: `hidden` keeps the coordinates so the block can come back next week
 * (old app, 23 Oct 2026). Saved with the same Save button as the tables.
 */
function latar(i: number, tampil: boolean) {
  const f = data.value.fixed?.[i]
  if (!f) return
  catatLangkah()
  if (tampil) delete f.hidden
  else f.hidden = true
  kotor.value = true
}

// --- background blocks: move, resize, rename, add, delete (owner request, Nov 2026) ---

const latarTerpilih = computed<FixDenah | null>(() => (selF.value === null ? null : data.value.fixed?.[selF.value] ?? null))

function setLatar(prop: 'label' | 't' | 'w' | 'h', v: string) {
  const f = latarTerpilih.value
  if (!f) return
  catatLangkah(`f:${selF.value}:${prop}`)
  if (prop === 'w' || prop === 'h') {
    const maks = prop === 'w' ? SEAT_W : SEAT_H
    f[prop] = Math.max(20, Math.min(maks, Number(v) || 20))
    // Keep the block on the canvas after it grows.
    if (prop === 'w') f.x = Math.min(f.x, SEAT_W - f.w)
    else f.y = Math.min(f.y, SEAT_H - f.h)
  }
  else {
    // Changing the kind of a block still named after the old kind renames it too.
    if (prop === 't') {
      const lama = JENIS_LATAR.find(j => j.value === f.t)?.bawaan
      const baru = JENIS_LATAR.find(j => j.value === v)?.bawaan
      if (baru && (!f.label || f.label === lama)) f.label = baru
    }
    f[prop] = v
  }
  kotor.value = true
}

function tambahLatar(t = 'dj') {
  const j = JENIS_LATAR.find(x => x.value === t) ?? JENIS_LATAR[0]!
  catatLangkah()
  const tegak = j.value === 'entrance'
  const f: FixDenah = { t: j.value, label: j.bawaan, x: Math.round(SEAT_W / 2 - 75), y: Math.round(SEAT_H / 2 - 35), w: tegak ? 44 : 150, h: tegak ? 180 : 70 }
  data.value.fixed = [...(data.value.fixed ?? []), f]
  selF.value = data.value.fixed.length - 1
  sel.value = null
  kotor.value = true
}

const jenisBaru = ref('dj')

function hapusLatar() {
  if (selF.value === null) return
  catatLangkah()
  data.value.fixed = (data.value.fixed ?? []).filter((_, i) => i !== selF.value)
  selF.value = null
  kotor.value = true
}

function idBerikut() {
  const pakai = new Set(meja.value.map(t => String(t.id)))
  let n = 1
  while (pakai.has(`T${n}`)) n++
  return `T${n}`
}

function tambah() {
  catatLangkah()
  data.value.tables = [...meja.value, { id: idBerikut(), x: Math.round(SEAT_W / 2 - 45), y: Math.round(SEAT_H / 2 - 40), w: 90, h: 80, cap: '4', zone: 'green' }]
  sel.value = data.value.tables.length - 1
  selF.value = null
  kotor.value = true
}

function hapus() {
  if (sel.value === null) return
  catatLangkah()
  data.value.tables = meja.value.filter((_, i) => i !== sel.value)
  sel.value = null
  kotor.value = true
}

const gantiZona = (v: ZonaMeja) => set('zone', v)

function ubahNama(v: unknown) {
  catatLangkah('nama')
  data.value.name = String(v ?? '')
  kotor.value = true
}
</script>

<template>
  <div>
    <p
      v-if="!bolehUbah"
      class="mb-3 text-sm text-muted"
    >
      <UIcon
        name="i-lucide-info"
        class="mr-1 inline size-4 align-text-bottom"
      />Buka di layar lebar untuk mengubah denah. Di HP denah hanya bisa dilihat.
    </p>
    <p
      v-else-if="!lebar"
      class="mb-3 text-sm text-muted"
    >
      <UIcon
        name="i-lucide-info"
        class="mr-1 inline size-4 align-text-bottom"
      />Di layar sempit denah hanya bisa dilihat.
    </p>

    <!-- Who changed the plan last, ABOVE the plan: the question "who moved this"
         comes before the edit, not after it. -->
    <p
      v-if="jejak"
      class="mb-2 text-sm text-muted"
    >
      {{ jejak }}
    </p>

    <div
      ref="pita"
      class="denah"
      :class="{ 'denah-mati': !bolehUbah }"
    >
      <div class="denah-in">
        <div
          v-for="(f, i) in data.fixed ?? []"
          :key="`f${i}`"
          class="fix"
          :class="[`fix-${f.t}`, { 'fix-mati': f.hidden, 'fix-ubah': bolehUbah, 'sel': selF === i }]"
          :style="kotak(f)"
          :title="f.hidden ? 'Disembunyikan — nyalakan lagi di panel Latar denah' : (bolehUbah ? 'Seret untuk memindah, klik untuk mengubah' : undefined)"
          @pointerdown="mulai($event, i, true)"
        >
          {{ f.label }}
        </div>
        <div
          v-for="(t, i) in meja"
          :key="`${t.id}-${i}`"
          class="seat"
          :class="[`seat-${t.zone}`, { sel: sel === i }]"
          :style="[kotak(t), { '--n': String(t.id).length }]"
          @pointerdown="mulai($event, i)"
        >
          <span class="sn">{{ t.id }}</span>
          <!-- A narrow table stacks "2" over "pax" so both stay readable. -->
          <span
            class="sp"
            :class="{ 'sp-sempit': t.w < 60 }"
          >{{ t.cap }}<span :class="t.w < 60 ? 'block' : ''"> pax</span></span>
        </div>
      </div>
    </div>

    <div
      v-if="bolehUbah"
      class="mt-2 flex flex-wrap items-center gap-2"
    >
      <UButton
        icon="i-lucide-undo-2"
        label="Urungkan"
        color="neutral"
        variant="outline"
        size="sm"
        :disabled="!mundur.length"
        title="Ctrl + Z"
        @click="urungkan"
      />
      <UButton
        icon="i-lucide-redo-2"
        label="Ulangi"
        color="neutral"
        variant="outline"
        size="sm"
        :disabled="!maju.length"
        title="Ctrl + Y"
        @click="ulangi"
      />
      <span class="text-xs text-muted">Ctrl + Z untuk membatalkan langkah terakhir (juga sesudah disimpan, selama halaman ini belum ditutup), Ctrl + Y untuk mengulanginya. Pilih meja lalu tekan Delete untuk menghapusnya.</span>
    </div>
    <p class="mt-2 text-sm text-muted">
      <template v-if="bolehUbah">
        Seret meja atau latar (stage, DJ, entrance…) untuk memindah, klik untuk mengubah.
      </template>
      <template v-else>
        Denah hanya bisa dilihat di layar ini.
      </template>
      <b>{{ meja.length }}</b> meja · total <b>{{ total }}</b> pax
      <span
        v-if="mepet"
        class="text-error"
      >· ada nomor meja kembar</span>
    </p>

    <div
      v-if="bolehUbah"
      class="mt-4 grid gap-4 lg:grid-cols-2"
    >
      <div
        v-if="!terpilih"
        class="rounded-xl bg-default p-4"
      >
        <p class="font-semibold text-highlighted">
          Belum ada meja dipilih
        </p>
        <p class="mt-1 text-sm text-muted">
          Klik salah satu meja di denah untuk mengatur nama, kapasitas, zona & ukuran.
        </p>
        <UButton
          class="mt-3"
          label="Tambah meja"
          size="xl"
          @click="tambah"
        />
      </div>

      <div
        v-else
        class="rounded-xl bg-default p-4"
      >
        <p class="mb-3 font-semibold text-highlighted">
          Meja {{ terpilih.id }}
        </p>
        <div class="grid gap-3 sm:grid-cols-2">
          <UFormField label="Nama / id">
            <UInput
              :model-value="terpilih.id"
              size="xl"
              class="w-full"
              @update:model-value="set('id', String($event))"
            />
          </UFormField>
          <UFormField
            label="Kapasitas (pax)"
            help="mis. 4 atau 10-12"
          >
            <UInput
              :model-value="terpilih.cap"
              size="xl"
              class="w-full"
              @update:model-value="set('cap', String($event))"
            />
          </UFormField>
          <UFormField label="Zona / warna">
            <USelect
              :model-value="terpilih.zone"
              :items="ZONA_MEJA.map(z => ({ value: z, label: LABEL_ZONA[z] }))"
              size="xl"
              class="w-full"
              @update:model-value="gantiZona($event as ZonaMeja)"
            />
          </UFormField>
          <UFormField label="Lebar">
            <UInput
              type="number"
              :model-value="terpilih.w"
              size="xl"
              class="w-full"
              @update:model-value="set('w', String($event))"
            />
          </UFormField>
          <UFormField label="Tinggi">
            <UInput
              type="number"
              :model-value="terpilih.h"
              size="xl"
              class="w-full"
              @update:model-value="set('h', String($event))"
            />
          </UFormField>
        </div>
        <div class="mt-3 flex gap-2">
          <UButton
            label="Hapus meja"
            color="error"
            variant="soft"
            size="xl"
            @click="hapus"
          />
          <UButton
            label="Tambah meja lain"
            color="neutral"
            variant="soft"
            size="xl"
            @click="tambah"
          />
        </div>
      </div>

      <div class="rounded-xl bg-default p-4">
        <p class="font-semibold text-highlighted">
          Latar denah
        </p>
        <template v-if="data.fixed?.length">
          <p class="mt-1 mb-2 text-sm text-muted">
            Centang yang ditampilkan — yang dimatikan tetap tersimpan. Klik nama (atau bloknya di denah) untuk mengatur posisi, ukuran & tulisan.
          </p>
          <div class="grid gap-2 sm:grid-cols-2">
            <div
              v-for="(f, i) in data.fixed"
              :key="`l${i}`"
              class="flex items-center gap-2 rounded-lg px-2 py-1"
              :class="selF === i ? 'bg-gold-soft' : ''"
            >
              <UCheckbox
                :model-value="!f.hidden"
                :aria-label="`Tampilkan ${f.label || f.t}`"
                @update:model-value="(v) => latar(i, !!v)"
              />
              <button
                type="button"
                class="min-w-0 flex-1 truncate text-left text-sm text-default hover:underline"
                @click="selF = i; sel = null"
              >
                {{ f.label || f.t || 'Latar' }}
              </button>
            </div>
          </div>
        </template>
        <p
          v-else
          class="mt-1 text-sm text-muted"
        >
          Denah ini belum punya latar (stage, meja DJ, entrance, tangga, dsb).
        </p>

        <div
          v-if="latarTerpilih"
          class="mt-4 border-t border-default pt-4"
        >
          <p class="mb-3 font-semibold text-highlighted">
            Latar: {{ latarTerpilih.label || latarTerpilih.t }}
          </p>
          <div class="grid gap-3 sm:grid-cols-2">
            <UFormField label="Tulisan">
              <UInput
                :model-value="latarTerpilih.label"
                size="xl"
                class="w-full"
                @update:model-value="setLatar('label', String($event))"
              />
            </UFormField>
            <UFormField label="Jenis / tampilan">
              <USelect
                :model-value="latarTerpilih.t"
                :items="JENIS_LATAR.map(j => ({ value: j.value, label: j.label }))"
                size="xl"
                class="w-full"
                @update:model-value="setLatar('t', String($event))"
              />
            </UFormField>
            <UFormField label="Lebar">
              <UInput
                type="number"
                :model-value="latarTerpilih.w"
                size="xl"
                class="w-full"
                @update:model-value="setLatar('w', String($event))"
              />
            </UFormField>
            <UFormField label="Tinggi">
              <UInput
                type="number"
                :model-value="latarTerpilih.h"
                size="xl"
                class="w-full"
                @update:model-value="setLatar('h', String($event))"
              />
            </UFormField>
          </div>
          <div class="mt-3 flex flex-wrap gap-2">
            <UButton
              label="Hapus latar"
              color="error"
              variant="soft"
              size="xl"
              @click="hapusLatar"
            />
            <UButton
              label="Selesai"
              color="neutral"
              variant="soft"
              size="xl"
              @click="selF = null"
            />
          </div>
        </div>

        <div class="mt-4 flex flex-wrap items-end gap-2">
          <UFormField
            label="Tambah latar"
            class="min-w-48 flex-1"
          >
            <USelect
              v-model="jenisBaru"
              :items="JENIS_LATAR.map(j => ({ value: j.value, label: j.label }))"
              size="xl"
              class="w-full"
            />
          </UFormField>
          <UButton
            label="Tambah"
            icon="i-lucide-plus"
            color="neutral"
            variant="soft"
            size="xl"
            @click="tambahLatar(jenisBaru)"
          />
        </div>
      </div>

      <div class="rounded-xl bg-default p-4">
        <template v-if="mode === 'templat'">
          <p class="mb-2 font-semibold text-highlighted">
            Nama denah
          </p>
          <UFormField
            label="Nama"
            help="Sebut “Lantai 2” kalau denah ini untuk lantai atas — dari situlah lantainya dikenali."
          >
            <UInput
              :model-value="data.name"
              size="xl"
              class="w-full"
              @update:model-value="ubahNama"
            />
          </UFormField>
        </template>

        <div
          class="flex flex-wrap gap-2"
          :class="mode === 'templat' ? 'mt-4' : ''"
        >
          <UButton
            v-if="mode === 'templat'"
            label="Simpan template"
            :disabled="!kotor"
            size="xl"
            @click="kirimSimpan"
          />
          <UButton
            v-else
            label="Simpan untuk tanggal ini"
            :disabled="!kotor"
            size="xl"
            @click="kirimSimpan"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Geometry and type only; every colour is a token (DESIGN.md). */
.denah {
  position: relative;
  width: 100%;
  aspect-ratio: 1600 / 1160;
  max-height: 78vh;
  overflow: auto;
  background: var(--color-seat-floor);
  border: 1px solid var(--color-seat-line);
  border-radius: 0.75rem;
  user-select: none;
  touch-action: pan-y;
}

/* On a phone the editor is read-only, so the plan gets a scroll window of its own. */
@media (width < 64rem) {
  .denah {
    height: 55vh;
    aspect-ratio: auto;
  }
}

.denah-in {
  position: relative;
  width: 100%;
  min-width: 42rem;
  aspect-ratio: 1600 / 1160;
}

.denah-mati .seat {
  cursor: default;
}

.fix {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.25rem;
  text-align: center;
  font-weight: 700;
  color: var(--color-seat-ink);
  border-radius: 0.375rem;
  pointer-events: none;
}

.fix.fix-ubah {
  pointer-events: auto;
  cursor: grab;
  touch-action: none;
}

.fix.sel {
  box-shadow: 0 0 0 3px var(--ui-primary);
  z-index: 6;
}

.fix-videotron {
  background: var(--color-seat-dark);
  color: var(--color-seat-ink);
  font-size: clamp(0.6rem, 1.6vw, 1.2rem);
  letter-spacing: 0.08em;
}

/* Switched off: still drawn in the editor, faded and dashed, so it can be found again. */
.fix.fix-mati {
  opacity: 0.22;
  border: 1px dashed var(--color-seat-line);
}

.fix-stage {
  background: var(--color-seat-line);
  color: var(--color-seat-ink);
  font-size: clamp(0.7rem, 2.1vw, 1.6rem);
  letter-spacing: 0.06em;
}

.fix-floor2 {
  border: 1px solid var(--color-seat-line);
  font-size: clamp(0.7rem, 1.9vw, 1.4rem);
}

.fix-foh {
  background: var(--color-seat-dark);
  color: var(--color-seat-ink);
  font-size: clamp(0.6rem, 1.3vw, 0.95rem);
}

.fix-dj,
.fix-tangga {
  background: var(--color-laksamana-200);
  color: var(--color-laksamana-950);
  font-size: clamp(0.5rem, 1vw, 0.8rem);
}

.fix-viproom {
  border: 1px dashed var(--color-seat-line);
  color: var(--color-seat-ink);
  font-size: clamp(0.5rem, 1vw, 0.8rem);
}

/* See DenahPeta: the 44-unit-wide entrance label is written along its height. */
.fix-entrance {
  border: 1px dashed var(--color-seat-line);
  background: var(--color-seat-ext);
  color: var(--color-seat-ink);
  font-size: clamp(0.45rem, 0.8vw, 0.7rem);
  letter-spacing: 0.08em;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
}

.seat {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0;
  padding: 0.125rem;
  overflow: hidden;
  line-height: 1.05;
  color: var(--color-seat-ink);
  border: 1.5px solid var(--color-seat-line);
  border-radius: 0.375rem;
  cursor: grab;
  touch-action: none;
  /* Type follows the table's own width (cqw), like the day-of map: a narrow
     table in the Lantai 2 strip shows "M11", not "M…" (owner, Nov 2026). */
  container-type: size;
}

.seat-green {
  background: var(--color-seat-green);
  border-radius: 9999px;
}

.seat-blue { background: var(--color-seat-blue); }
.seat-wood { background: var(--color-seat-wood); }
.seat-vip { background: var(--color-seat-vip); }
.seat-dark { background: var(--color-seat-dark); }
.seat-diamond { background: var(--color-seat-diamond); }
.seat-ext { background: var(--color-seat-ext); }

.seat.sel {
  box-shadow: 0 0 0 3px var(--ui-primary);
  z-index: 6;
}

.sn {
  font-weight: 700;
  /* --n is the id length: "M11" may grow past 26cqw, a long "EXT 10" still fits. */
  /* 48cqh: a short, wide table (M1 column) leaves room for the pax line below. */
  font-size: min(clamp(0.5rem, 1.4vw, 0.95rem), max(26cqw, calc(125cqw / var(--n, 5))), 48cqh);
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
}

.sp {
  font-size: min(clamp(0.4rem, 0.85vw, 0.65rem), 19cqw, 32cqh);
  text-align: center;
  font-weight: 600;
  opacity: 0.8;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Narrow table: "2" over "pax", each line big enough to read. */
.sp.sp-sempit {
  font-size: min(clamp(0.4rem, 0.85vw, 0.65rem), 30cqw);
  line-height: 1.1;
}
</style>
