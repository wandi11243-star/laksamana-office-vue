<!--
  Katalog › design editor (owner request, Dec 2026): a Canva-like full-screen
  editor for one "desain bebas" slide (utils/katalog-kanvas.ts).

  - Left: add text / pictures / shapes, background, templates.
  - Centre: the 16:9 canvas. Drag to move (snaps to the canvas centre/edges and
    to other elements, with guide lines), handles to resize (corners keep the
    proportion; on text they scale the font), the round handle to rotate.
    Double-click a text to type in place; double-click a picture to replace it.
  - Right (phones: the "Atur" tab): the selected element's settings.
  - Keys: Delete, arrows (Shift = bigger step), Ctrl+Z / Ctrl+Y, Ctrl+D,
    Ctrl+C / Ctrl+V, Esc.
  Nothing is written until Simpan; Tutup with changes asks first.
-->
<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import type { ElemenKanvas, KanvasKatalog } from '~/utils/katalog-kanvas'
import { TEMPLATE_KANVAS, elemenBaru, idElemen, isiElemen, kotakElemen, salinKanvas } from '~/utils/katalog-kanvas'

type Unggah = (f: File) => Promise<{ key: string, name?: string } | null>
const props = defineProps<{ awal: KanvasKatalog | null, baru?: boolean, unggah: Unggah, sibuk?: boolean }>()
const emit = defineEmits<{ simpan: [k: KanvasKatalog] }>()
const open = defineModel<boolean>('open', { default: false })

const desktop = useMediaQuery('(min-width: 1024px)')
const k = ref<KanvasKatalog>({ latar: '#ffffff', elemen: [] })
const pilihId = ref<string | null>(null)
const editId = ref<string | null>(null)
const tab = ref<'tambah' | 'latar' | 'template' | 'atur'>('tambah')
const unggahan = ref(false)
const tanya = ref<null | { judul: string, isi: string, ya: () => void }>(null)

const pilih = computed(() => k.value.elemen.find(e => e.id === pilihId.value) ?? null)

// ---------------------------------------------------------------- history
const riwayat = ref<string[]>([])
const posisi = ref(0)
let tahan = false
let pewaktu: ReturnType<typeof setTimeout> | null = null
function catat() {
  const s = JSON.stringify(k.value)
  if (riwayat.value[posisi.value] === s) return
  riwayat.value = [...riwayat.value.slice(0, posisi.value + 1), s].slice(-80)
  posisi.value = riwayat.value.length - 1
}
watch(k, () => {
  if (tahan || aksi) return
  if (pewaktu) clearTimeout(pewaktu)
  pewaktu = setTimeout(catat, 250)
}, { deep: true })
function lompat(n: number) {
  const i = posisi.value + n
  if (i < 0 || i >= riwayat.value.length) return
  posisi.value = i
  tahan = true
  k.value = JSON.parse(riwayat.value[i]!)
  if (pilihId.value && !k.value.elemen.some(e => e.id === pilihId.value)) pilihId.value = null
  nextTick(() => (tahan = false))
}
const bisaUndo = computed(() => posisi.value > 0)
const bisaRedo = computed(() => posisi.value < riwayat.value.length - 1)
const berubah = computed(() => riwayat.value.length > 0 && riwayat.value[posisi.value] !== riwayat.value[0])

watch(open, (b) => {
  if (b) {
    tahan = true
    k.value = props.awal ? salinKanvas(props.awal) : TEMPLATE_KANVAS[0]!.buat()
    riwayat.value = [JSON.stringify(k.value)]
    posisi.value = 0
    pilihId.value = null
    editId.value = null
    tanya.value = null
    tab.value = props.baru ? 'template' : 'tambah'
    window.addEventListener('keydown', tombol)
    nextTick(() => (tahan = false))
  }
  else {
    window.removeEventListener('keydown', tombol)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', tombol)
  lepasPointer()
})

function tutup() {
  if (!berubah.value) {
    open.value = false
    return
  }
  tanya.value = { judul: 'Tutup tanpa menyimpan?', isi: 'Perubahan desain slide ini akan hilang.', ya: () => (open.value = false) }
}
function simpan() {
  editId.value = null
  emit('simpan', salinKanvas(k.value))
}

// ---------------------------------------------------------------- add / remove
function tambah(e: ElemenKanvas) {
  k.value.elemen.push(e)
  pilihId.value = e.id
  if (!desktop.value) tab.value = 'atur'
}
const ukuranGambar = (f: File) => new Promise<number>((res) => {
  const url = URL.createObjectURL(f)
  const img = new Image()
  img.onload = () => {
    res(img.naturalWidth ? img.naturalHeight / img.naturalWidth : 0.75)
    URL.revokeObjectURL(url)
  }
  img.onerror = () => {
    res(0.75)
    URL.revokeObjectURL(url)
  }
  img.src = url
})
async function unggahFile(files: FileList | null, ke: 'baru' | 'ganti' | 'latar') {
  const daftar = [...(files ?? [])]
  if (!daftar.length) return
  unggahan.value = true
  try {
    for (const [i, f] of daftar.entries()) {
      const [b, rasio] = await Promise.all([props.unggah(f), ukuranGambar(f)])
      if (!b) continue
      if (ke === 'latar') {
        k.value.latarKey = b.key
        break
      }
      if (ke === 'ganti' && pilih.value) {
        Object.assign(pilih.value, { key: b.key, name: b.name })
        break
      }
      // Fit the picture's own shape inside 40% × 60% of the canvas.
      let w = 40
      let h = w * rasio * 16 / 9
      if (h > 60) {
        w = w * 60 / h
        h = 60
      }
      tambah({ ...elemenBaru.gambar(b.key, b.name), w, h, x: (100 - w) / 2 + i * 3, y: (100 - h) / 2 + i * 3 })
    }
  }
  finally {
    unggahan.value = false
  }
}
const inputGanti = ref<HTMLInputElement | null>(null)
const gantiGambar = () => inputGanti.value?.click()

function hapus() {
  if (!pilih.value) return
  k.value.elemen = k.value.elemen.filter(e => e.id !== pilihId.value)
  pilihId.value = null
}
function duplikat(e = pilih.value) {
  if (!e) return
  tambah({ ...JSON.parse(JSON.stringify(e)), id: idElemen(), x: e.x + 3, y: e.y + 3 })
}
function lapisan(arah: 'depan' | 'belakang' | 'maju' | 'mundur') {
  const arr = k.value.elemen
  const i = arr.findIndex(e => e.id === pilihId.value)
  if (i < 0) return
  const [e] = arr.splice(i, 1)
  const ke = arah === 'depan' ? arr.length : arah === 'belakang' ? 0 : arah === 'maju' ? Math.min(arr.length, i + 1) : Math.max(0, i - 1)
  arr.splice(ke, 0, e!)
}
function tengahkan(sumbu: 'x' | 'y') {
  const e = pilih.value
  if (!e) return
  if (sumbu === 'x') e.x = round((100 - e.w) / 2)
  else e.y = round((100 - tinggi(e)) / 2)
}
let papan: ElemenKanvas | null = null

function pakaiTemplate(id: string) {
  const t = TEMPLATE_KANVAS.find(x => x.id === id)
  if (!t) return
  const jalan = () => {
    k.value = t.buat()
    pilihId.value = null
    if (!desktop.value) tab.value = 'tambah'
  }
  if (k.value.elemen.length) tanya.value = { judul: 'Ganti dengan template?', isi: `Isi slide sekarang diganti template "${t.label}". Bisa dibatalkan dengan Undo.`, ya: jalan }
  else jalan()
}

// ---------------------------------------------------------------- pointer: move / resize / rotate
const kanvasEl = ref<HTMLElement | null>(null)
const garisX = ref<number[]>([])
const garisY = ref<number[]>([])
const round = (n: number) => Math.round(n * 100) / 100

/** Height in % — text boxes are measured, their stored h is not used. */
function tinggi(e: ElemenKanvas): number {
  if (e.tipe !== 'teks') return e.h
  const el = kanvasEl.value?.querySelector<HTMLElement>(`[data-el="${e.id}"]`)
  const H = kanvasEl.value?.clientHeight
  return el && H ? el.offsetHeight / H * 100 : e.h
}

type Arah = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'
let aksi: null | { jenis: 'geser' | 'ubah' | 'putar', id: string, sx: number, sy: number, awal: ElemenKanvas, arah?: Arah, th: number, cx?: number, cy?: number, gerak: boolean } = null

function mulai(ev: PointerEvent, e: ElemenKanvas, jenis: 'geser' | 'ubah' | 'putar', arah?: Arah) {
  if (ev.button !== 0 || editId.value === e.id) return
  ev.stopPropagation()
  if (editId.value) editId.value = null
  pilihId.value = e.id
  const box = kanvasEl.value?.querySelector<HTMLElement>(`[data-el="${e.id}"]`)?.getBoundingClientRect()
  aksi = { jenis, id: e.id, sx: ev.clientX, sy: ev.clientY, awal: { ...e }, arah, th: tinggi(e), gerak: false,
    cx: box ? box.left + box.width / 2 : 0, cy: box ? box.top + box.height / 2 : 0 }
  window.addEventListener('pointermove', gerak)
  window.addEventListener('pointerup', selesai)
  window.addEventListener('pointercancel', selesai)
}
function lepasPointer() {
  window.removeEventListener('pointermove', gerak)
  window.removeEventListener('pointerup', selesai)
  window.removeEventListener('pointercancel', selesai)
}
function selesai() {
  lepasPointer()
  const ada = aksi?.gerak
  aksi = null
  garisX.value = []
  garisY.value = []
  if (ada) catat()
}

/** Snap one axis: try the element's start / middle / end against the targets. */
function tempel(pos: number, uk: number, target: number[], batas: number): { pos: number, garis: number | null } {
  let terbaik: { d: number, pos: number, garis: number } | null = null
  for (const t of target) {
    for (const [titik, geser] of [[pos, 0], [pos + uk / 2, uk / 2], [pos + uk, uk]] as const) {
      const d = Math.abs(titik - t)
      if (d <= batas && (!terbaik || d < terbaik.d)) terbaik = { d, pos: t - geser, garis: t }
    }
  }
  return terbaik ? { pos: terbaik.pos, garis: terbaik.garis } : { pos, garis: null }
}

function gerak(ev: PointerEvent) {
  const a = aksi
  const r = kanvasEl.value?.getBoundingClientRect()
  const e = k.value.elemen.find(x => x.id === a?.id)
  if (!a || !r || !e) return
  const dx = (ev.clientX - a.sx) / r.width * 100
  const dy = (ev.clientY - a.sy) / r.height * 100
  if (!a.gerak && Math.abs(ev.clientX - a.sx) + Math.abs(ev.clientY - a.sy) < 3) return
  a.gerak = true
  const o = a.awal

  if (a.jenis === 'geser') {
    const lain = k.value.elemen.filter(x => x.id !== e.id)
    const tx = [0, 50, 100, ...lain.flatMap(x => [x.x, x.x + x.w / 2, x.x + x.w])]
    const ty = [0, 50, 100, ...lain.flatMap((x) => {
      const h = tinggi(x)
      return [x.y, x.y + h / 2, x.y + h]
    })]
    const sx = ev.shiftKey ? { pos: o.x + dx, garis: null } : tempel(o.x + dx, o.w, tx, 0.8)
    const sy = ev.shiftKey ? { pos: o.y + dy, garis: null } : tempel(o.y + dy, a.th, ty, 1.4)
    e.x = round(sx.pos)
    e.y = round(sy.pos)
    garisX.value = sx.garis == null ? [] : [sx.garis]
    garisY.value = sy.garis == null ? [] : [sy.garis]
    return
  }

  if (a.jenis === 'putar') {
    let sudut = Math.atan2(ev.clientY - (a.cy ?? 0), ev.clientX - (a.cx ?? 0)) * 180 / Math.PI + 90
    sudut = ((Math.round(sudut) % 360) + 360) % 360
    for (const t of [0, 45, 90, 135, 180, 225, 270, 315, 360]) if (Math.abs(sudut - t) <= 4) sudut = t % 360
    e.rot = sudut
    return
  }

  const arah = a.arah ?? 'se'
  const sudutan = arah.length === 2 && e.tipe !== 'garis'
  if (sudutan) {
    const tanda = arah.includes('e') ? 1 : -1
    const w = Math.max(2, o.w + tanda * dx)
    const rasio = w / o.w
    e.w = round(w)
    e.x = round(arah.includes('w') ? o.x + o.w - w : o.x)
    if (e.tipe === 'teks') {
      e.ukuran = Math.max(4, Math.round((o.ukuran ?? 40) * rasio * 10) / 10)
      e.y = round(arah.includes('n') ? o.y + a.th - a.th * rasio : o.y)
    }
    else {
      const h = o.h * rasio
      e.h = round(h)
      e.y = round(arah.includes('n') ? o.y + o.h - h : o.y)
    }
    return
  }
  if (arah.includes('e')) e.w = round(Math.max(1, o.w + dx))
  if (arah.includes('w')) {
    const w = Math.max(1, o.w - dx)
    e.w = round(w)
    e.x = round(o.x + o.w - w)
  }
  if (e.tipe === 'teks') return
  if (arah.includes('s')) e.h = round(Math.max(0.3, o.h + dy))
  if (arah.includes('n')) {
    const h = Math.max(0.3, o.h - dy)
    e.h = round(h)
    e.y = round(o.y + o.h - h)
  }
}

const SEMUA_ARAH: Arah[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']
const arahUntuk = (e: ElemenKanvas): Arah[] => (e.tipe === 'teks' ? ['nw', 'ne', 'e', 'se', 'sw', 'w'] : e.tipe === 'garis' ? ['e', 'w'] : SEMUA_ARAH)
const POS_ARAH: Record<Arah, string> = {
  nw: 'top-0 left-0 cursor-nwse-resize', n: 'top-0 left-1/2 cursor-ns-resize', ne: 'top-0 left-full cursor-nesw-resize',
  e: 'top-1/2 left-full cursor-ew-resize', se: 'top-full left-full cursor-nwse-resize', s: 'top-full left-1/2 cursor-ns-resize',
  sw: 'top-full left-0 cursor-nesw-resize', w: 'top-1/2 left-0 cursor-ew-resize',
}

// ---------------------------------------------------------------- inline text editing
const editEl = ref<HTMLElement | null>(null)
async function mulaiEdit(e: ElemenKanvas) {
  if (e.tipe === 'gambar') {
    pilihId.value = e.id
    return gantiGambar()
  }
  if (e.tipe !== 'teks') return
  pilihId.value = e.id
  editId.value = e.id
  await nextTick()
  const el = editEl.value
  if (!el) return
  el.textContent = e.teks ?? ''
  el.focus()
  const sel = window.getSelection()
  const rg = document.createRange()
  rg.selectNodeContents(el)
  sel?.removeAllRanges()
  sel?.addRange(rg)
}
function akhiriEdit() {
  const e = k.value.elemen.find(x => x.id === editId.value)
  if (e && editEl.value) e.teks = editEl.value.innerText.replace(/\n$/, '')
  editId.value = null
}

// ---------------------------------------------------------------- keyboard
function tombol(ev: KeyboardEvent) {
  if (!open.value) return
  const t = ev.target as HTMLElement | null
  const ngetik = !!t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))
  if (ev.key === 'Escape') {
    if (tanya.value) tanya.value = null
    else if (editId.value) akhiriEdit()
    else if (pilihId.value) pilihId.value = null
    else tutup()
    ev.preventDefault()
    return
  }
  if (ngetik) return
  const ctrl = ev.ctrlKey || ev.metaKey
  const low = ev.key.toLowerCase()
  if (ctrl && low === 'z') {
    lompat(ev.shiftKey ? 1 : -1)
  }
  else if (ctrl && low === 'y') {
    lompat(1)
  }
  else if (ctrl && low === 's') {
    simpan()
  }
  else if (ctrl && low === 'd') {
    duplikat()
  }
  else if (ctrl && low === 'c') {
    if (!pilih.value) return
    papan = JSON.parse(JSON.stringify(pilih.value))
  }
  else if (ctrl && low === 'v') {
    if (!papan) return
    duplikat(papan)
    papan = { ...papan, x: papan.x + 3, y: papan.y + 3 }
  }
  else if (pilih.value && (ev.key === 'Delete' || ev.key === 'Backspace')) {
    hapus()
  }
  else if (pilih.value && ev.key.startsWith('Arrow')) {
    const n = ev.shiftKey ? 2 : 0.5
    const e = pilih.value
    if (ev.key === 'ArrowLeft') e.x = round(e.x - n)
    if (ev.key === 'ArrowRight') e.x = round(e.x + n)
    if (ev.key === 'ArrowUp') e.y = round(e.y - n * 16 / 9)
    if (ev.key === 'ArrowDown') e.y = round(e.y + n * 16 / 9)
  }
  else if (pilih.value?.tipe === 'teks' && ev.key === 'Enter') {
    mulaiEdit(pilih.value)
  }
  else {
    return
  }
  ev.preventDefault()
}

// ---------------------------------------------------------------- panel helpers
/** The selected element for the settings panel (only its fields are edited, never the whole object). */
const pilihModel = computed({ get: () => pilih.value!, set: () => {} })
const tabs = computed(() => [
  { value: 'tambah', label: 'Tambah' },
  { value: 'latar', label: 'Latar' },
  { value: 'template', label: 'Template' },
  ...(desktop.value ? [] : [{ value: 'atur', label: 'Atur' }]),
])
watch(desktop, (d) => {
  if (d && tab.value === 'atur') tab.value = 'tambah'
})
function klikKosong() {
  if (editId.value) akhiriEdit()
  pilihId.value = null
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[60] flex flex-col bg-muted text-default"
      role="dialog"
      aria-label="Editor desain slide"
    >
      <!-- Top bar -->
      <header class="flex shrink-0 items-center gap-1.5 border-b border-default bg-default px-3 py-2">
        <UButton
          icon="i-lucide-x"
          color="neutral"
          variant="ghost"
          aria-label="Tutup editor"
          @click="tutup"
        />
        <p class="min-w-0 flex-1 truncate font-display font-semibold text-highlighted">
          Desain slide
        </p>
        <UButton
          icon="i-lucide-undo-2"
          color="neutral"
          variant="ghost"
          aria-label="Urungkan (Ctrl+Z)"
          :disabled="!bisaUndo"
          @click="lompat(-1)"
        />
        <UButton
          icon="i-lucide-redo-2"
          color="neutral"
          variant="ghost"
          aria-label="Ulangi (Ctrl+Y)"
          :disabled="!bisaRedo"
          @click="lompat(1)"
        />
        <UButton
          label="Simpan"
          icon="i-lucide-check"
          :loading="sibuk"
          :disabled="unggahan"
          @click="simpan"
        />
      </header>

      <div class="flex min-h-0 flex-1 flex-col lg:flex-row">
        <!-- Left panel (phones: below the canvas) -->
        <aside class="order-2 flex min-h-0 flex-1 flex-col border-default bg-default lg:order-1 lg:w-72 lg:flex-none lg:border-r">
          <div class="shrink-0 border-b border-default p-2">
            <AppSeg
              v-model="tab"
              :options="tabs"
              size="sm"
              class="w-full"
            />
          </div>
          <div class="min-h-0 flex-1 overflow-y-auto p-3">
            <!-- Tambah -->
            <div
              v-if="tab === 'tambah'"
              class="space-y-5"
            >
              <section>
                <p class="mb-2 text-xs font-bold tracking-wider text-muted uppercase">
                  Teks
                </p>
                <div class="grid gap-1.5">
                  <button
                    type="button"
                    class="rounded-field border border-default px-3 py-2 text-left font-display text-xl font-bold hover:bg-muted"
                    @click="tambah(elemenBaru.judul())"
                  >
                    Tambah judul
                  </button>
                  <button
                    type="button"
                    class="rounded-field border border-default px-3 py-2 text-left font-display text-base hover:bg-muted"
                    @click="tambah(elemenBaru.subjudul())"
                  >
                    Tambah subjudul
                  </button>
                  <button
                    type="button"
                    class="rounded-field border border-default px-3 py-2 text-left text-sm hover:bg-muted"
                    @click="tambah(elemenBaru.isi())"
                  >
                    Tambah isi teks
                  </button>
                </div>
              </section>
              <section>
                <p class="mb-2 text-xs font-bold tracking-wider text-muted uppercase">
                  Gambar
                </p>
                <label class="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-field border border-dashed border-default px-3 py-5 text-sm text-muted hover:bg-muted">
                  <UIcon
                    :name="unggahan ? 'i-lucide-loader-circle' : 'i-lucide-image-plus'"
                    class="size-6"
                    :class="unggahan ? 'animate-spin' : ''"
                  />
                  {{ unggahan ? 'Mengunggah…' : 'Unggah gambar (boleh beberapa)' }}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    :disabled="unggahan"
                    @change="unggahFile(($event.target as HTMLInputElement).files, 'baru'); ($event.target as HTMLInputElement).value = ''"
                  >
                </label>
                <button
                  type="button"
                  class="mt-1.5 flex w-full items-center gap-2 rounded-field border border-default px-3 py-2 text-sm hover:bg-muted"
                  @click="tambah(elemenBaru.gambar())"
                >
                  <UIcon
                    name="i-lucide-square-dashed"
                    class="size-4 text-muted"
                  />
                  Kotak gambar kosong (isi nanti)
                </button>
              </section>
              <section>
                <p class="mb-2 text-xs font-bold tracking-wider text-muted uppercase">
                  Bentuk
                </p>
                <div class="grid grid-cols-4 gap-1.5">
                  <button
                    v-for="b in [
                      { l: 'Kotak', f: elemenBaru.kotak, c: 'h-7 w-9' },
                      { l: 'Kotak bulat', f: elemenBaru.kotakBulat, c: 'h-7 w-9 rounded-md' },
                      { l: 'Lingkaran', f: elemenBaru.lingkaran, c: 'size-8 rounded-full' },
                      { l: 'Garis', f: elemenBaru.garis, c: 'h-1 w-9 rounded-full' },
                    ]"
                    :key="b.l"
                    type="button"
                    class="flex aspect-square items-center justify-center rounded-field border border-default hover:bg-muted"
                    :title="b.l"
                    :aria-label="`Tambah ${b.l}`"
                    @click="tambah(b.f())"
                  >
                    <span
                      class="bg-gold-deep"
                      :class="b.c"
                    />
                  </button>
                </div>
              </section>
              <p class="hidden text-xs text-muted lg:block">
                Klik 2× teks untuk mengetik langsung, klik 2× gambar untuk menggantinya. Tahan Shift saat menyeret supaya tidak menempel ke garis bantu.
              </p>
            </div>

            <!-- Latar -->
            <div
              v-else-if="tab === 'latar'"
              class="space-y-5"
            >
              <section>
                <p class="mb-2 text-xs font-bold tracking-wider text-muted uppercase">
                  Warna latar
                </p>
                <KatalogKanvasWarna v-model="k.latar" />
              </section>
              <section>
                <p class="mb-2 text-xs font-bold tracking-wider text-muted uppercase">
                  Gambar latar
                </p>
                <MarketingGambar
                  v-if="k.latarKey"
                  :file-key="k.latarKey"
                  img-class="mb-2 aspect-video w-full rounded-field border border-default object-cover"
                />
                <div class="flex flex-wrap gap-1.5">
                  <label>
                    <UButton
                      as="span"
                      :label="k.latarKey ? 'Ganti gambar latar' : 'Unggah gambar latar'"
                      icon="i-lucide-image"
                      size="sm"
                      color="neutral"
                      variant="outline"
                      :loading="unggahan"
                      class="cursor-pointer"
                    />
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      @change="unggahFile(($event.target as HTMLInputElement).files, 'latar'); ($event.target as HTMLInputElement).value = ''"
                    >
                  </label>
                  <UButton
                    v-if="k.latarKey"
                    label="Hapus"
                    icon="i-lucide-trash-2"
                    size="sm"
                    color="error"
                    variant="ghost"
                    @click="k.latarKey = undefined"
                  />
                </div>
              </section>
            </div>

            <!-- Template -->
            <div
              v-else-if="tab === 'template'"
              class="grid grid-cols-2 gap-2 lg:grid-cols-1"
            >
              <button
                v-for="t in TEMPLATE_KANVAS"
                :key="t.id"
                type="button"
                class="overflow-hidden rounded-field border border-default text-left hover:border-primary"
                @click="pakaiTemplate(t.id)"
              >
                <KatalogKanvas :kanvas="t.buat()" />
                <span class="block border-t border-default px-2 py-1.5 text-xs font-semibold">{{ t.label }}</span>
              </button>
            </div>

            <!-- Atur (phones) -->
            <template v-else>
              <p
                v-if="!pilih"
                class="py-6 text-center text-sm text-muted"
              >
                Ketuk elemen di slide untuk mengaturnya.
              </p>
              <KatalogKanvasAtur
                v-else
                v-model:e="pilihModel"
                @hapus="hapus"
                @duplikat="duplikat()"
                @lapisan="lapisan"
                @tengah="tengahkan"
                @ganti="gantiGambar"
                @edit="pilih && mulaiEdit(pilih)"
              />
            </template>
          </div>
        </aside>

        <!-- Canvas -->
        <main
          class="kke-area order-1 flex shrink-0 items-center justify-center p-3 lg:order-2 lg:min-h-0 lg:flex-1 lg:p-8"
          @pointerdown.self="klikKosong"
        >
          <div
            ref="kanvasEl"
            class="kke-kanvas relative aspect-video w-full touch-none overflow-hidden shadow-lg select-none"
            :style="{ background: k.latar || 'white' }"
            @pointerdown.self="klikKosong"
          >
            <MarketingGambar
              v-if="k.latarKey"
              :file-key="k.latarKey"
              img-class="pointer-events-none absolute inset-0 size-full object-cover"
            />
            <div
              v-for="e in k.elemen"
              :key="e.id"
              :data-el="e.id"
              class="absolute"
              :class="editId === e.id ? 'cursor-text' : 'cursor-move'"
              :style="kotakElemen(e)"
              @pointerdown="mulai($event, e, 'geser')"
              @dblclick.stop="mulaiEdit(e)"
            >
              <template v-if="e.tipe === 'teks'">
                <div
                  v-if="editId === e.id"
                  :ref="(el) => { editEl = el as HTMLElement | null }"
                  contenteditable="plaintext-only"
                  class="outline-none"
                  :style="isiElemen(e)"
                  @blur="akhiriEdit"
                  @pointerdown.stop
                />
                <div
                  v-else
                  :style="isiElemen(e)"
                >
                  {{ e.teks || ' ' }}
                </div>
              </template>
              <div
                v-else-if="e.tipe === 'gambar'"
                class="pointer-events-none size-full"
                :style="isiElemen(e)"
              >
                <MarketingGambar
                  v-if="e.key"
                  :file-key="e.key"
                  :img-class="`size-full ${e.pas === 'contain' ? 'object-contain' : 'object-cover'}`"
                />
                <div
                  v-else
                  class="flex size-full flex-col items-center justify-center gap-1 border-2 border-dashed border-default bg-elevated/80 text-center text-xs text-muted"
                >
                  <UIcon
                    name="i-lucide-image-plus"
                    class="size-6"
                  />
                  <span class="hidden sm:block">Klik 2× untuk pilih gambar</span>
                </div>
              </div>
              <div
                v-else
                class="pointer-events-none size-full"
                :style="isiElemen(e)"
              />

              <!-- Selection frame + handles -->
              <template v-if="pilihId === e.id && editId !== e.id">
                <div class="pointer-events-none absolute -inset-px border-2 border-primary" />
                <span
                  v-for="a in arahUntuk(e)"
                  :key="a"
                  class="absolute z-10 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-default"
                  :class="POS_ARAH[a]"
                  @pointerdown="mulai($event, e, 'ubah', a)"
                />
                <span
                  class="absolute top-full left-1/2 z-10 mt-4 flex size-6 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border border-default bg-default shadow"
                  title="Putar"
                  @pointerdown="mulai($event, e, 'putar')"
                >
                  <UIcon
                    name="i-lucide-rotate-cw"
                    class="size-3.5"
                  />
                </span>
              </template>
            </div>
            <!-- Snap guides -->
            <div
              v-for="g in garisX"
              :key="`x${g}`"
              class="pointer-events-none absolute inset-y-0 w-px bg-error"
              :style="{ left: `${g}%` }"
            />
            <div
              v-for="g in garisY"
              :key="`y${g}`"
              class="pointer-events-none absolute inset-x-0 h-px bg-error"
              :style="{ top: `${g}%` }"
            />
          </div>
        </main>

        <!-- Right panel (desktop) -->
        <aside
          v-if="desktop"
          class="order-3 w-80 shrink-0 overflow-y-auto border-l border-default bg-default p-4"
        >
          <KatalogKanvasAtur
            v-if="pilih"
            v-model:e="pilihModel"
            @hapus="hapus"
            @duplikat="duplikat()"
            @lapisan="lapisan"
            @tengah="tengahkan"
            @ganti="gantiGambar"
            @edit="pilih && mulaiEdit(pilih)"
          />
          <div
            v-else
            class="space-y-3 text-sm text-muted"
          >
            <p class="font-semibold text-highlighted">
              Belum ada yang dipilih
            </p>
            <p>Klik teks, gambar, atau bentuk di slide untuk mengatur warna, ukuran, huruf, dan lapisannya.</p>
            <ul class="space-y-1 text-xs">
              <li><kbd class="rounded bg-muted px-1">Del</kbd> hapus · <kbd class="rounded bg-muted px-1">Ctrl+D</kbd> duplikat</li>
              <li><kbd class="rounded bg-muted px-1">Ctrl+Z</kbd> urungkan · <kbd class="rounded bg-muted px-1">Ctrl+Y</kbd> ulangi</li>
              <li><kbd class="rounded bg-muted px-1">←↑→↓</kbd> geser sedikit (Shift = lebih jauh)</li>
              <li><kbd class="rounded bg-muted px-1">Ctrl+S</kbd> simpan</li>
            </ul>
          </div>
        </aside>
      </div>

      <input
        ref="inputGanti"
        type="file"
        accept="image/*"
        hidden
        @change="unggahFile(($event.target as HTMLInputElement).files, 'ganti'); ($event.target as HTMLInputElement).value = ''"
      >

      <!-- In-editor confirm (the app's konfirm dialog sits under this overlay) -->
      <div
        v-if="tanya"
        class="fixed inset-0 z-[61] flex items-center justify-center bg-black/40 p-4"
        @click.self="tanya = null"
      >
        <div class="w-full max-w-sm rounded-panel bg-default p-5 shadow-xl">
          <p class="font-display text-lg font-semibold text-highlighted">
            {{ tanya.judul }}
          </p>
          <p class="mt-1 text-sm text-muted">
            {{ tanya.isi }}
          </p>
          <div class="mt-4 flex justify-end gap-2">
            <UButton
              label="Batal"
              color="neutral"
              variant="outline"
              @click="tanya = null"
            />
            <UButton
              label="Ya, lanjut"
              @click="() => { const t = tanya; tanya = null; t?.ya() }"
            />
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.kke-kanvas {
  container-type: inline-size;
}
@media (min-width: 1024px) {
  .kke-area {
    container-type: size;
  }
  .kke-kanvas {
    width: min(100cqw, calc(100cqh * 16 / 9));
  }
}
</style>
