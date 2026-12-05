<!--
  Marketing › Katalog (docs/migrasi/marketing.md D.15, issue #62): venue
  presentation material. The `katalog` document is ONE flat list of slides;
  each slide names its presentation (`pres`), so the page shows the
  presentations as cards and one presentation's slides in its editor
  (`?p=<id>`). The full-screen show plays exactly what was edited.
  Slide kinds: gambar (one picture), galeri (up to 6 photos), tabel (pasted
  from a spreadsheet), teks (title only) and kanvas ("desain bebas": a
  Canva-like free design, KatalogKanvasEditor). Upload: images only, 8 MB.
-->
<script setup lang="ts">
import type { FotoKatalogMkt, JenisSlideMkt, PresentasiMkt, SlideKatalogMkt } from '~/utils/marketing-operasional'
import type { KanvasKatalog } from '~/utils/katalog-kanvas'
import { judulKanvas, kanvasDari, kanvasDariSlide } from '~/utils/katalog-kanvas'
import {
  PRES_UTAMA_MKT, bacaTabelTempelMkt, cekGambarKatalogMkt, fotoSlideMkt, geserDalamPresMkt, jenisSlideMkt, pindahDalamPresMkt,
  kelompokPresentasiMkt, presDariSlideMkt, tabelKeTeksMkt, tebakJudulMkt, templateLayoutMejaMkt,
} from '~/utils/marketing-operasional'

definePageMeta({ access: ['marketing'] })

const toast = useToast()
const route = useRoute()
const router = useRouter()
const { data: st, status } = useStateMkt()
const { can, saya } = useAksesMkt()
const bisaUbah = computed(() => can('edit_katalog'))
const slides = computed(() => (st.value.katalog ?? []) as unknown as SlideKatalogMkt[])
const presentasi = computed(() => kelompokPresentasiMkt(slides.value))

/** The open presentation (`?p=`), or null on the list of presentations. */
const presId = computed(() => (typeof route.query.p === 'string' ? route.query.p : ''))
const pres = computed<PresentasiMkt | null>(() => presentasi.value.find(p => p.id === presId.value) ?? null)
const slidePres = computed(() => pres.value?.slides ?? [])
const bukaPres = (id: string) => router.push({ query: { ...route.query, p: id } })
const tutupPres = () => router.push({ query: { ...route.query, p: undefined } })

const sibuk = ref(false)
const tulis = (ubah: (k: SlideKatalogMkt[]) => SlideKatalogMkt[]) =>
  ubahDokumenMkt<SlideKatalogMkt[] | null>('katalog', k => ubah(Array.isArray(k) ? k : []))
const idBaru = (awal = 'kat') => `${awal}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const slideBaru = (isi: Partial<SlideKatalogMkt>): SlideKatalogMkt =>
  ({ id: idBaru(), judul: '', sub: '', desc: '', at: new Date().toISOString(), by: saya.value?.user.name ?? '', ...isi })
/** Fields that put a new slide into the open presentation. */
const kePres = () => (pres.value ? { pres: pres.value.id === PRES_UTAMA_MKT ? undefined : pres.value.id, presJudul: pres.value.judul } : {})

async function unggahSatu(f: File): Promise<FotoKatalogMkt | null> {
  const salah = cekGambarKatalogMkt(f.name, f.size)
  if (salah) {
    toast.add({ title: salah.judul, description: salah.isi, color: 'error' })
    return null
  }
  try {
    const r = await unggahBerkasMkt({ dataBase64: await berkasKeBase64(f), fileName: f.name, mimeType: f.type || 'image/jpeg' })
    return { key: r.data.key, name: f.name }
  }
  catch (e) {
    toast.add({ title: 'Gagal unggah', description: `${f.name}: ${apiErrorMessage(e)}`, color: 'error' })
    return null
  }
}
/** Files in name order with numbers counted as numbers (2.png before 10.png), like a Canva export. */
const urutNama = (daftar: File[]) => [...daftar].sort((a, b) => a.name.localeCompare(b.name, 'id', { numeric: true }))

// ---- presentations (list)
const formPres = reactive({ buka: false, id: '', judul: '', template: 'kosong' as 'kosong' | 'layout' })
function bukaPresBaru() {
  Object.assign(formPres, { buka: true, id: '', judul: '', template: 'kosong' })
}
function bukaGantiNama(p: PresentasiMkt) {
  Object.assign(formPres, { buka: true, id: p.id, judul: p.judul, template: 'kosong' })
}
async function simpanPres() {
  const judul = formPres.judul.trim() || (formPres.template === 'layout' ? 'Layout & Posisi Meja' : '')
  if (!judul) return toast.add({ title: 'Judul presentasi wajib diisi', color: 'warning' })
  sibuk.value = true
  if (formPres.id) {
    const id = formPres.id
    const ok = await mktSimpan(() => tulis(k => k.map(s => (presDariSlideMkt(s) === id ? { ...s, presJudul: judul } : s))), 'Nama presentasi diubah', { refType: 'katalog', refId: id, action: 'Presentasi katalog diganti nama', detail: judul })
    sibuk.value = false
    if (ok) formPres.buka = false
    return
  }
  const id = idBaru('pres')
  const baru = formPres.template === 'layout'
    ? templateLayoutMejaMkt(id, isi => slideBaru(isi)).map(s => ({ ...s, presJudul: judul }))
    : [slideBaru({ pres: id, presJudul: judul, jenis: 'teks', judul })]
  const ok = await mktSimpan(() => tulis(k => [...k, ...baru]), 'Presentasi dibuat', { refType: 'katalog', refId: id, action: 'Presentasi katalog dibuat', detail: judul })
  sibuk.value = false
  if (ok) {
    formPres.buka = false
    bukaPres(id)
  }
}
async function duplikatPres(p: PresentasiMkt) {
  const id = idBaru('pres')
  const judul = `${p.judul} (salinan)`
  const salin = p.slides.map(s => ({ ...s, id: idBaru(), pres: id, presJudul: judul, at: new Date().toISOString(), by: saya.value?.user.name ?? '' }))
  await mktSimpan(() => tulis(k => [...k, ...salin]), 'Presentasi diduplikat', { refType: 'katalog', refId: id, action: 'Presentasi katalog diduplikat', detail: judul })
}
async function hapusPres(p: PresentasiMkt) {
  if (!await konfirm({ judul: 'Hapus presentasi?', isi: `"${p.judul}" beserta ${p.slides.length} slide-nya dihapus dari katalog. Tidak bisa dibatalkan.` })) return
  const ok = await mktSimpan(() => tulis(k => k.filter(s => presDariSlideMkt(s) !== p.id)), 'Presentasi dihapus', { refType: 'katalog', refId: p.id, action: 'Presentasi katalog dihapus', detail: p.judul })
  if (ok && presId.value === p.id) tutupPres()
}
const menuPres = (p: PresentasiMkt) => [[
  { label: 'Ganti nama', icon: 'i-lucide-pencil', onSelect: () => bukaGantiNama(p) },
  { label: 'Duplikat', icon: 'i-lucide-copy', onSelect: () => duplikatPres(p) },
], [
  { label: 'Hapus presentasi', icon: 'i-lucide-trash-2', color: 'error' as const, onSelect: () => hapusPres(p) },
]]

// ---- slides (editor)
async function tambahGambar(files: FileList | null) {
  const daftar = urutNama([...(files ?? [])])
  if (!daftar.length) return
  sibuk.value = true
  const baru: SlideKatalogMkt[] = []
  for (const f of daftar) {
    const b = await unggahSatu(f)
    if (b) baru.push(slideBaru({ ...kePres(), jenis: 'gambar', judul: tebakJudulMkt(f.name), key: b.key, name: b.name }))
  }
  if (baru.length) {
    await mktSimpan(() => tulis(k => [...k, ...baru]), `${baru.length} gambar masuk presentasi. Rapikan judul & deskripsinya lewat tombol Edit.`, { refType: 'katalog', refId: pres.value?.id ?? '-', action: `${baru.length} slide katalog ditambahkan`, detail: pres.value?.judul ?? '' })
  }
  sibuk.value = false
}
async function tambahSlide(jenis: JenisSlideMkt) {
  const isi = jenis === 'galeri'
    ? { jenis, judul: 'Galeri foto', foto: [] }
    : jenis === 'tabel'
      ? { jenis, judul: 'Tabel', tabel: { kepala: ['Kolom 1', 'Kolom 2'], baris: [] } }
      : { jenis, judul: 'Judul slide' }
  const s = slideBaru({ ...kePres(), ...isi })
  const ok = await mktSimpan(() => tulis(k => [...k, s]), 'Slide ditambahkan', { refType: 'katalog', refId: s.id, action: 'Slide katalog ditambahkan', detail: s.judul ?? '' })
  if (ok) bukaEdit(s)
}
const menuTambah = computed(() => [[
  { label: 'Desain bebas (teks, gambar, bentuk)', icon: 'i-lucide-palette', onSelect: () => bukaDesain(null) },
  { label: 'Galeri foto (beberapa foto)', icon: 'i-lucide-images', onSelect: () => tambahSlide('galeri') },
  { label: 'Tabel (tempel dari spreadsheet)', icon: 'i-lucide-table', onSelect: () => tambahSlide('tabel') },
  { label: 'Slide judul / teks', icon: 'i-lucide-type', onSelect: () => tambahSlide('teks') },
]])

const edit = reactive({ buka: false, id: '', judul: '', sub: '', desc: '', file: null as File | null, foto: [] as FotoKatalogMkt[], tabelTeks: '' })
const slideEdit = computed(() => slides.value.find(x => x.id === edit.id) ?? null)
const jenisEdit = computed(() => (slideEdit.value ? jenisSlideMkt(slideEdit.value) : 'gambar'))
const tabelPratinjau = computed(() => bacaTabelTempelMkt(edit.tabelTeks))
function bukaEdit(s: SlideKatalogMkt) {
  if (jenisSlideMkt(s) === 'kanvas') return bukaDesain(s)
  Object.assign(edit, { buka: true, id: s.id, judul: s.judul ?? '', sub: s.sub ?? '', desc: s.desc ?? '', file: null, foto: [...(s.foto ?? [])], tabelTeks: tabelKeTeksMkt(s.tabel) })
}
async function tambahFotoEdit(files: FileList | null) {
  const daftar = urutNama([...(files ?? [])])
  if (!daftar.length) return
  if (edit.foto.length + daftar.length > 6) toast.add({ title: 'Maksimal 6 foto per slide', description: 'Foto berikutnya tidak dimasukkan. Buat slide galeri baru untuk foto lainnya.', color: 'warning' })
  sibuk.value = true
  for (const f of daftar.slice(0, Math.max(0, 6 - edit.foto.length))) {
    const b = await unggahSatu(f)
    if (b) edit.foto.push(b)
  }
  sibuk.value = false
}
async function simpanEdit() {
  const s = slideEdit.value
  if (!s) return
  sibuk.value = true
  let gambar: FotoKatalogMkt | null = null
  if (edit.file) {
    gambar = await unggahSatu(edit.file)
    if (!gambar) {
      sibuk.value = false
      return
    }
  }
  const isi: Partial<SlideKatalogMkt> = { judul: edit.judul.trim(), sub: edit.sub.trim(), desc: edit.desc }
  if (jenisEdit.value === 'gambar' && gambar) Object.assign(isi, { key: gambar.key, name: gambar.name })
  if (jenisEdit.value === 'galeri') isi.foto = edit.foto
  if (jenisEdit.value === 'tabel') isi.tabel = tabelPratinjau.value
  const ok = await mktSimpan(() => tulis(k => k.map(x => (x.id === s.id ? { ...x, ...isi } : x))), 'Slide tersimpan', { refType: 'katalog', refId: s.id, action: 'Slide katalog disimpan', detail: isi.judul || '(tanpa judul)' })
  sibuk.value = false
  if (ok) edit.buka = false
}
async function hapus(s: SlideKatalogMkt) {
  const terakhir = slidePres.value.length === 1
  if (!await konfirm({ judul: 'Hapus slide?', isi: `Slide "${s.judul || s.name || '(tanpa judul)'}" hilang dari presentasi.${terakhir ? ' Ini slide terakhir, jadi presentasinya ikut hilang.' : ''}` })) return
  const ok = await mktSimpan(() => tulis(k => k.filter(x => x.id !== s.id)), 'Slide dihapus', { refType: 'katalog', refId: s.id, action: 'Slide katalog dihapus', detail: s.judul ?? '' })
  if (ok && terakhir) tutupPres()
}
// ---- design slides (Canva-like editor)
const desain = reactive({ buka: false, id: '', awal: null as KanvasKatalog | null, baru: false })
/** Open the editor: an existing design slide, a new one (null), or a picture/text slide to convert. */
function bukaDesain(s: SlideKatalogMkt | null, ubah = false) {
  edit.buka = false
  Object.assign(desain, {
    buka: true,
    id: s?.id ?? '',
    baru: !s,
    awal: !s ? null : jenisSlideMkt(s) === 'kanvas' ? kanvasDari(s.kanvas) : ubah ? kanvasDariSlide(s) : null,
  })
}
async function simpanDesain(k: KanvasKatalog) {
  sibuk.value = true
  const judul = judulKanvas(k)
  let ok: boolean
  if (desain.id) {
    const id = desain.id
    // Converting a picture/text slide keeps its id and place; its old fields stay for the record.
    ok = await mktSimpan(() => tulis(arr => arr.map(x => (x.id === id ? { ...x, jenis: 'kanvas' as const, kanvas: k, judul } : x))), 'Desain slide tersimpan', { refType: 'katalog', refId: id, action: 'Desain slide katalog disimpan', detail: judul || '(tanpa judul)' })
  }
  else {
    const s = slideBaru({ ...kePres(), jenis: 'kanvas', kanvas: k, judul })
    ok = await mktSimpan(() => tulis(arr => [...arr, s]), 'Slide desain ditambahkan', { refType: 'katalog', refId: s.id, action: 'Slide desain katalog ditambahkan', detail: judul || '(tanpa judul)' })
  }
  sibuk.value = false
  if (ok) desain.buka = false
}

// Drag & drop reorder (desktop). Phones keep the up/down buttons: HTML5 drag
// does not fire on touch.
const seretId = ref<string | null>(null)
const atasId = ref<string | null>(null)
const bisaSeret = computed(() => bisaUbah.value && !sibuk.value)
function mulaiSeret(ev: DragEvent, s: SlideKatalogMkt) {
  if (!bisaSeret.value) return ev.preventDefault()
  seretId.value = s.id
  ev.dataTransfer?.setData('text/plain', s.id)
  if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'move'
}
function lewatSeret(ev: DragEvent, s: SlideKatalogMkt) {
  if (!seretId.value) return
  ev.preventDefault()
  if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move'
  atasId.value = s.id === seretId.value ? null : s.id
}
function selesaiSeret() {
  seretId.value = null
  atasId.value = null
}
async function lepasSeret(s: SlideKatalogMkt) {
  const id = seretId.value
  selesaiSeret()
  if (!id || id === s.id) return
  sibuk.value = true
  await mktSimpan(() => tulis(k => pindahDalamPresMkt(k, id, s.id)), 'Urutan slide diubah')
  sibuk.value = false
}
async function geser(s: SlideKatalogMkt, arah: -1 | 1) {
  sibuk.value = true
  // Swap by id inside the CURRENT document, so a concurrent edit is not undone.
  await mktSimpan(() => tulis(k => geserDalamPresMkt(k, s.id, arah)))
  sibuk.value = false
}

// ---- presentation (full screen)
const tampil = ref(false)
const mulaiDari = ref(0)
const slideTampil = ref<SlideKatalogMkt[]>([])
function presentasikan(daftar: SlideKatalogMkt[], i = 0) {
  if (!daftar.length) return toast.add({ title: 'Presentasi kosong', description: 'Tambahkan slide dulu sebelum presentasi.', color: 'error' })
  slideTampil.value = daftar
  mulaiDari.value = i
  tampil.value = true
}
</script>

<template>
  <AppPage
    :title="pres ? pres.judul : 'Katalog'"
    :description="pres
      ? `${pres.slides.length} slide. Urutan kartu di sini adalah urutan slide saat presentasi.`
      : 'Kumpulan presentasi venue. Buka satu presentasi untuk mengedit slide-nya, atau jalankan layar penuh seperti PPT.'"
    :back="pres ? { label: 'Semua presentasi', to: '/marketing/katalog' } : undefined"
  >
    <template #actions>
      <template v-if="pres">
        <UButton
          icon="i-lucide-presentation"
          label="Mulai Presentasi"
          @click="presentasikan(slidePres)"
        />
        <template v-if="bisaUbah">
          <UButton
            icon="i-lucide-palette"
            label="Desain Slide"
            color="neutral"
            variant="outline"
            @click="bukaDesain(null)"
          />
          <label>
            <UButton
              as="span"
              icon="i-lucide-image-plus"
              label="Tambah Gambar"
              color="neutral"
              variant="outline"
              :loading="sibuk"
              class="cursor-pointer"
            />
            <input
              type="file"
              accept="image/*"
              multiple
              hidden
              @change="tambahGambar(($event.target as HTMLInputElement).files); ($event.target as HTMLInputElement).value = ''"
            >
          </label>
          <UDropdownMenu :items="menuTambah">
            <UButton
              icon="i-lucide-plus"
              label="Slide Lain"
              color="neutral"
              variant="outline"
              trailing-icon="i-lucide-chevron-down"
            />
          </UDropdownMenu>
        </template>
      </template>
      <UButton
        v-else-if="bisaUbah"
        icon="i-lucide-plus"
        label="Presentasi Baru"
        @click="bukaPresBaru"
      />
    </template>

    <MarketingGerbang layar="katalog">
      <div
        v-if="status === 'pending' && !slides.length"
        class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        <div
          v-for="i in 6"
          :key="i"
          class="overflow-hidden rounded-xl border border-default bg-default"
        >
          <USkeleton class="aspect-video w-full rounded-none" />
          <div class="space-y-2 p-4">
            <USkeleton class="h-4 w-2/3" />
            <USkeleton class="h-3 w-full" />
          </div>
        </div>
      </div>

      <!-- A presentation that no longer exists (deleted elsewhere, or a stale link). -->
      <AppPanel v-else-if="presId && !pres">
        <div class="py-8 text-center">
          <p class="font-semibold text-highlighted">
            Presentasi tidak ditemukan
          </p>
          <p class="text-sm text-muted">
            Mungkin sudah dihapus.
          </p>
          <UButton
            label="Kembali ke semua presentasi"
            color="neutral"
            variant="outline"
            class="mt-3"
            @click="tutupPres"
          />
        </div>
      </AppPanel>

      <!-- ===== List of presentations ===== -->
      <template v-else-if="!pres">
        <AppPanel v-if="!presentasi.length">
          <div class="py-8 text-center">
            <UIcon
              name="i-lucide-presentation"
              class="size-8 text-dimmed"
            />
            <p class="mt-2 font-semibold text-highlighted">
              Katalog masih kosong
            </p>
            <p class="text-sm text-muted">
              {{ bisaUbah ? 'Tekan Presentasi Baru, lalu isi slide-nya dengan gambar, galeri foto, atau tabel.' : 'Belum ada materi katalog. Tim marketing yang mengisinya.' }}
            </p>
          </div>
        </AppPanel>
        <div
          v-else
          class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          <figure
            v-for="p in presentasi"
            :key="p.id"
            class="flex flex-col overflow-hidden rounded-xl border border-default bg-default"
          >
            <button
              type="button"
              class="relative block bg-muted"
              :title="`Buka ${p.judul}`"
              @click="bukaPres(p.id)"
            >
              <MarketingGambar
                v-if="p.sampul"
                :file-key="p.sampul"
                :alt="p.judul"
                img-class="aspect-video w-full object-cover"
              />
              <div
                v-else
                class="flex aspect-video items-center justify-center text-muted"
              >
                <UIcon
                  name="i-lucide-presentation"
                  class="size-8"
                />
              </div>
              <span class="num absolute top-2 left-2 rounded-md bg-default/90 px-1.5 text-xs font-semibold">{{ p.slides.length }} slide</span>
            </button>
            <figcaption class="flex-1 p-4">
              <h3 class="font-semibold text-highlighted">
                {{ p.judul }}
              </h3>
            </figcaption>
            <div class="flex items-center gap-1 border-t border-default p-2">
              <UButton
                icon="i-lucide-pencil-line"
                label="Buka"
                size="sm"
                color="neutral"
                variant="outline"
                @click="bukaPres(p.id)"
              />
              <UButton
                icon="i-lucide-presentation"
                label="Presentasi"
                size="sm"
                color="neutral"
                variant="ghost"
                @click="presentasikan(p.slides)"
              />
              <span class="flex-1" />
              <UDropdownMenu
                v-if="bisaUbah"
                :items="menuPres(p)"
              >
                <UButton
                  icon="i-lucide-ellipsis"
                  size="sm"
                  color="neutral"
                  variant="ghost"
                  :aria-label="`Pilihan untuk ${p.judul}`"
                />
              </UDropdownMenu>
            </div>
          </figure>
        </div>
      </template>

      <!-- ===== One presentation: its slides ===== -->
      <div
        v-else
        class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        <figure
          v-for="(s, i) in slidePres"
          :key="s.id"
          class="flex flex-col overflow-hidden rounded-xl border bg-default transition"
          :class="[
            atasId === s.id ? 'border-primary ring-2 ring-primary' : 'border-default',
            seretId === s.id ? 'opacity-40' : '',
            bisaSeret ? 'cursor-grab active:cursor-grabbing' : '',
          ]"
          :draggable="bisaSeret ? 'true' : 'false'"
          @dragstart="mulaiSeret($event, s)"
          @dragover="lewatSeret($event, s)"
          @dragleave="atasId === s.id && (atasId = null)"
          @drop.prevent="lepasSeret(s)"
          @dragend="selesaiSeret"
        >
          <button
            type="button"
            class="relative block bg-muted"
            title="Presentasikan dari slide ini"
            @click="presentasikan(slidePres, i)"
          >
            <template v-if="jenisSlideMkt(s) === 'gambar' && s.key">
              <MarketingGambar
                :file-key="s.key"
                :alt="s.judul || s.name || 'slide'"
                img-class="aspect-video w-full object-contain"
              />
            </template>
            <KatalogKanvas
              v-else-if="jenisSlideMkt(s) === 'kanvas'"
              :kanvas="kanvasDari(s.kanvas)"
            />
            <div
              v-else-if="jenisSlideMkt(s) === 'galeri'"
              class="grid aspect-video grid-cols-3 gap-0.5"
            >
              <MarketingGambar
                v-for="f in fotoSlideMkt(s).slice(0, 6)"
                :key="f.key"
                :file-key="f.key"
                img-class="size-full object-cover"
              />
              <span
                v-if="!fotoSlideMkt(s).length"
                class="col-span-3 flex items-center justify-center text-xs text-muted"
              >Galeri · belum ada foto</span>
            </div>
            <div
              v-else-if="jenisSlideMkt(s) === 'tabel'"
              class="flex aspect-video flex-col items-center justify-center gap-1 text-xs text-muted"
            >
              <UIcon
                name="i-lucide-table"
                class="size-6"
              />
              Tabel · {{ s.tabel?.baris.length ?? 0 }} baris
            </div>
            <div
              v-else
              class="flex aspect-video items-center justify-center px-4 text-center font-display font-semibold text-highlighted"
            >
              {{ s.judul || 'Slide teks' }}
            </div>
            <span class="num absolute top-2 left-2 rounded-md bg-default/90 px-1.5 text-xs font-semibold">{{ i + 1 }}</span>
          </button>
          <div
            v-if="bisaUbah"
            class="mt-auto flex items-center gap-1 border-t border-default p-2"
          >
            <UButton
              icon="i-lucide-arrow-up"
              size="sm"
              color="neutral"
              variant="ghost"
              aria-label="Naikkan urutan"
              :disabled="i === 0 || sibuk"
              @click="geser(s, -1)"
            />
            <UButton
              icon="i-lucide-arrow-down"
              size="sm"
              color="neutral"
              variant="ghost"
              aria-label="Turunkan urutan"
              :disabled="i === slidePres.length - 1 || sibuk"
              @click="geser(s, 1)"
            />
            <span class="flex-1" />
            <UButton
              icon="i-lucide-pencil"
              label="Edit"
              size="sm"
              color="neutral"
              variant="outline"
              @click="bukaEdit(s)"
            />
            <UButton
              icon="i-lucide-trash-2"
              size="sm"
              color="error"
              variant="ghost"
              aria-label="Hapus slide"
              loading-auto
              @click="hapus(s)"
            />
          </div>
        </figure>
      </div>

      <!-- New presentation / rename -->
      <ResponsiveSheet
        v-model:open="formPres.buka"
        :title="formPres.id ? 'Ganti Nama Presentasi' : 'Presentasi Baru'"
        :description="formPres.id ? 'Nama baru tampil di kartu presentasi.' : 'Mulai kosong, atau pakai template yang sudah berisi slide.'"
      >
        <div class="grid grid-cols-1 gap-4">
          <UFormField label="Judul presentasi">
            <UInput
              v-model="formPres.judul"
              :placeholder="formPres.template === 'layout' ? 'Layout & Posisi Meja' : 'mis. Kapasitas & Spesifikasi Venue'"
              class="w-full"
            />
          </UFormField>
          <UFormField
            v-if="!formPres.id"
            label="Isi awal"
          >
            <AppSeg
              v-model="formPres.template"
              :options="[
                { value: 'kosong', label: 'Kosong' },
                { value: 'layout', label: 'Template Layout & Posisi Meja' },
              ]"
            />
            <p
              v-if="formPres.template === 'layout'"
              class="mt-2 text-xs text-muted"
            >
              Berisi 5 slide: sampul, Clear Area, U Shape, Teater Seating, dan Table Setting. Tinggal tambahkan foto ke tiap slide lewat Edit.
            </p>
          </UFormField>
        </div>
        <template #footer>
          <UButton
            label="Simpan"
            :loading="sibuk"
            @click="simpanPres"
          />
          <UButton
            label="Batal"
            color="neutral"
            variant="outline"
            @click="formPres.buka = false"
          />
        </template>
      </ResponsiveSheet>

      <!-- Edit one slide -->
      <ResponsiveSheet
        v-model:open="edit.buka"
        title="Slide Katalog"
        description="Judul, subjudul & deskripsi yang tampil saat presentasi"
      >
        <MarketingGambar
          v-if="jenisEdit === 'gambar' && slideEdit?.key"
          :file-key="slideEdit.key"
          img-class="mb-4 h-40 w-full rounded-lg border border-default object-contain"
        />
        <div
          v-if="slideEdit && (jenisEdit === 'gambar' || jenisEdit === 'teks')"
          class="mb-4 flex items-center gap-3 rounded-field bg-muted p-3 text-sm"
        >
          <UIcon
            name="i-lucide-palette"
            class="size-5 shrink-0 text-gold-deep"
          />
          <span class="flex-1 text-muted">Mau atur tulisan & gambarnya sendiri seperti di Canva?</span>
          <UButton
            label="Buka Editor Desain"
            size="sm"
            color="neutral"
            variant="outline"
            @click="bukaDesain(slideEdit, true)"
          />
        </div>
        <div class="grid grid-cols-1 gap-4">
          <UFormField label="Judul">
            <UInput
              v-model="edit.judul"
              placeholder="mis. Area Indoor Full AC"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Subjudul"
            help="Satu baris penegas di bawah judul. Boleh dikosongkan."
          >
            <UInput
              v-model="edit.sub"
              placeholder="mis. Sepenuhnya ber-AC"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Deskripsi">
            <UTextarea
              v-model="edit.desc"
              :rows="3"
              placeholder="Penjelasan singkat yang dibacakan ke client…"
              class="w-full"
            />
          </UFormField>

          <UFormField
            v-if="jenisEdit === 'gambar'"
            label="Ganti Gambar"
            help="Biarkan kosong kalau gambarnya tidak diubah. Maks 8MB."
          >
            <UInput
              type="file"
              accept="image/*"
              class="w-full"
              @change="edit.file = ($event.target as HTMLInputElement).files?.[0] ?? null"
            />
          </UFormField>

          <UFormField
            v-else-if="jenisEdit === 'galeri'"
            :label="`Foto (${edit.foto.length}/6)`"
            help="Foto tampil berdampingan dalam satu slide. Maks 8MB per foto."
          >
            <div class="grid grid-cols-3 gap-2">
              <div
                v-for="(f, k) in edit.foto"
                :key="f.key"
                class="relative"
              >
                <MarketingGambar
                  :file-key="f.key"
                  img-class="aspect-square w-full rounded-lg border border-default object-cover"
                />
                <UButton
                  icon="i-lucide-x"
                  size="xs"
                  color="neutral"
                  class="absolute top-1 right-1"
                  :aria-label="`Lepas foto ${k + 1}`"
                  @click="edit.foto.splice(k, 1)"
                />
              </div>
              <label
                v-if="edit.foto.length < 6"
                class="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-default text-xs text-muted hover:bg-elevated/50"
              >
                <UIcon
                  :name="sibuk ? 'i-lucide-loader-circle' : 'i-lucide-image-plus'"
                  class="size-5"
                  :class="sibuk ? 'animate-spin' : ''"
                />
                Tambah foto
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  @change="tambahFotoEdit(($event.target as HTMLInputElement).files); ($event.target as HTMLInputElement).value = ''"
                >
              </label>
            </div>
          </UFormField>

          <UFormField
            v-else-if="jenisEdit === 'tabel'"
            label="Isi tabel"
            help="Blok sel di Google Sheets / Excel (termasuk baris judul kolom), salin (Ctrl+C), lalu tempel di sini. Baris pertama jadi judul kolom."
          >
            <UTextarea
              v-model="edit.tabelTeks"
              :rows="6"
              placeholder="Tempel sel dari spreadsheet di sini…"
              class="w-full font-mono text-xs"
            />
            <div
              v-if="tabelPratinjau.kepala.length"
              class="mt-2 max-h-56 overflow-auto rounded-lg border border-default"
            >
              <table class="w-full text-xs">
                <thead class="bg-muted">
                  <tr>
                    <th
                      v-for="(h, k) in tabelPratinjau.kepala"
                      :key="k"
                      class="px-2 py-1 text-left font-semibold"
                    >
                      {{ h }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(r, k) in tabelPratinjau.baris"
                    :key="k"
                    class="border-t border-default"
                  >
                    <td
                      v-for="(c, m) in r"
                      :key="m"
                      class="px-2 py-1"
                    >
                      {{ c }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </UFormField>
        </div>
        <template #footer>
          <UButton
            label="Simpan"
            :loading="sibuk"
            @click="simpanEdit"
          />
          <UButton
            label="Batal"
            color="neutral"
            variant="outline"
            @click="edit.buka = false"
          />
        </template>
      </ResponsiveSheet>

      <KatalogKanvasEditor
        v-model:open="desain.buka"
        :awal="desain.awal"
        :baru="desain.baru"
        :unggah="unggahSatu"
        :sibuk="sibuk"
        @simpan="simpanDesain"
      />

      <MarketingKatalogShow
        v-model:open="tampil"
        :mulai="mulaiDari"
        :slides="slideTampil"
      />
    </MarketingGerbang>
  </AppPage>
</template>
