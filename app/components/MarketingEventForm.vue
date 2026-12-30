<!--
  Marketing › schema-driven detail sections (tabs 1–2, EVENT_SCHEMA D.1–D.11).
  One card per section, head as the old renderEventTab: number, title,
  question, fill bar and the "Tampil di PDF" tick (detail._pdfSec). The
  finance section's body comes from the #finance slot.
  Edits the page draft in place ({atas, detail}); the page saves per tab with
  a versioned PATCH. Field shapes match the old collectField(): yn {v},
  timerange "HH:MM - HH:MM", cur/num numbers, multi arrays, files [{key,name}].
-->
<script setup lang="ts">
import { daftarJenisEventMkt } from '~/utils/marketing'
import type { EventMkt } from '~/utils/marketing'
import type { DrafEventMkt, FieldEventMkt, SeksiEventMkt } from '~/utils/marketing-event'
import {
  KUNCI_ATAS_EVENT_MKT, MAKS_BERKAS_MKT, barisBillMkt, berkasGambarOv, condTerpenuhiMkt, progresSeksiMkt, ringkasNilaiMkt,
} from '~/utils/marketing-event'
import { bukaBerkasMkt, unggahBertahapMkt } from '~/composables/useMarketing'
import { ynBool } from '~/utils/marketing-uang'

const props = defineProps<{
  ev: EventMkt
  seksi: SeksiEventMkt[]
  bisaUbah: boolean
  fbFormats: string[]
  staffNames: string[]
  events: EventMkt[]
  /** The types the team added (settings `jenisEvent`). */
  jenisTambahan?: unknown
  /** Client choices for the `client` field. */
  clients?: { id: string, nama?: string, perusahaan?: string }[]
}>()

const draft = defineModel<DrafEventMkt>('draft', { required: true })
const toast = useToast()

/** Read like the old detailVal: row first, then detail. */
const baca = (k: string): unknown => {
  const a = draft.value.atas[k]
  // A row field (nama, pax…) that was just emptied must stay empty: falling
  // back to the detail copy put the old value straight back while typing.
  if (KUNCI_ATAS_EVENT_MKT.includes(k) && a !== undefined && a !== null) return a
  if (a !== undefined && a !== null && a !== '') return a
  return draft.value.detail[k]
}
function tulis(k: string, v: unknown) {
  if (KUNCI_ATAS_EVENT_MKT.includes(k)) draft.value.atas[k] = v
  else draft.value.detail[k] = v
}
const evGabung = computed(() => ({ ...props.ev, ...draft.value.atas, detail: draft.value.detail }) as EventMkt)
const terlihat = (f: FieldEventMkt) => condTerpenuhiMkt(f, evGabung.value)
const progres = (s: SeksiEventMkt) => progresSeksiMkt(evGabung.value, s)
const kolomField = (f: FieldEventMkt) => f.full || f.t === 'multi'
  ? 'col-span-full'
  : f.t === 'ynnote'
    ? 'col-span-2 min-[1081px]:col-span-3'
    : 'col-span-2'

/** "Tampil di PDF" per section (old pdfSecOn): never ticked = printed. Saved with the tab. */
const pdfAktif = (id: string) => ((draft.value.detail._pdfSec ?? {}) as Record<string, unknown>)[id] !== false
function pdfSet(id: string, on: boolean) {
  draft.value.detail._pdfSec = { ...((draft.value.detail._pdfSec ?? {}) as Record<string, unknown>), [id]: on }
}
function opsiSel(f: FieldEventMkt): string[] {
  if (f.o === 'fb') return [...props.fbFormats, 'Lainnya']
  if (f.o === 'jenis') return daftarJenisEventMkt(props.jenisTambahan, String(baca(f.k) ?? ''))
  return f.o as string[]
}
const { bisa: bisaTambah, tambah: tambahPilihan } = useTambahPilihanMkt()
const itemSel = (f: FieldEventMkt) => (f.o === 'jenis'
  ? opsiSel(f).map(value => ({ value, label: value === 'Lainnya' && bisaTambah.value ? '+ Tambah jenis baru' : value }))
  : opsiSel(f))
/** A new type typed on the event: once the box is left, it joins the list and becomes the event's type. */
async function jenisDiketik(f: FieldEventMkt) {
  if (f.k !== 'jenisLain') return
  const nama = String(baca(f.k) ?? '').trim()
  const jadi = nama ? await tambahPilihan('jenis', nama) : ''
  if (!jadi) return
  tulis('jenis', jadi)
  tulis('jenisLain', '')
}

const angka = (v: unknown) => {
  const s = String(v ?? '').replace(/\D/g, '')
  return s === '' ? '' : +s
}
function toggleMulti(f: FieldEventMkt, o: string, on: boolean) {
  const skr = (Array.isArray(baca(f.k)) ? (baca(f.k) as string[]) : []).filter(x => x !== o)
  tulis(f.k, on ? [...skr, o] : skr)
}

// ---- files: uploaded at once, like the old dpBuktiPilih ----
const mengunggah = ref<string | null>(null)
const persenUnggah = ref(0)
const tahapUnggah = ref<'siapkan' | 'kirim'>('siapkan')
async function pilihBerkas(f: FieldEventMkt, files: FileList | null) {
  if (!files?.length) return
  mengunggah.value = f.k
  persenUnggah.value = 0
  try {
    const lama = Array.isArray(baca(f.k)) ? [...(baca(f.k) as Record<string, string>[])] : []
    for (const file of [...files]) {
      if (f.img && !file.type.startsWith('image/') && !berkasGambarOv(file.name)) {
        toast.add({ title: 'Hanya gambar', description: `${file.name}: ${f.l} hanya menerima gambar (PNG, JPG, WEBP). Ubah PDF jadi gambar dulu.`, color: 'error' })
        continue
      }
      if (file.size > MAKS_BERKAS_MKT) {
        toast.add({ title: 'File terlalu besar', description: `${file.name}: maksimal 8MB per berkas.`, color: 'error' })
        continue
      }
      // In ~2 MB pieces: one base64 body of a big photo passed the server's
      // 10 MB post limit and came back empty, so the upload never finished.
      const r = await unggahBertahapMkt(file, (pr) => {
        tahapUnggah.value = pr.tahap
        persenUnggah.value = Math.round(pr.persen * 100)
      })
      if (!r.key) throw new Error(`${file.name} tidak tersimpan di server. Coba lagi.`)
      lama.push({ key: r.key, name: r.name || file.name })
    }
    tulis(f.k, lama)
  }
  catch (e) {
    toast.add({ title: 'Gagal mengunggah', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    mengunggah.value = null
  }
}
const berkas = (f: FieldEventMkt): { key: string, name: string }[] =>
  (Array.isArray(baca(f.k)) ? baca(f.k) : []) as { key: string, name: string }[]
function hapusBerkas(f: FieldEventMkt, key: string) {
  tulis(f.k, berkas(f).filter(b => b.key !== key))
}

// ---- salinlayout: copy layoutFile + layoutImgs from another event ----
const salinDari = ref('__pilih')
function salinLayout() {
  const src = props.events.find(e => e.id === salinDari.value)
  if (!src) return
  draft.value.detail.layoutFile = (src.detail ?? {}).layoutFile ?? draft.value.detail.layoutFile
  const imgs = (src.detail ?? {}).layoutImgs
  if (Array.isArray(imgs) && imgs.length) draft.value.detail.layoutImgs = imgs
  toast.add({ title: 'Layout disalin', description: `Catatan layout & gambar diambil dari ${src.nama}.`, color: 'success' })
  salinDari.value = '__pilih'
}

// ---- yn tri-state through USelect (USelect cannot hold '') ----
const KOSONG_YN = '__kosong'
const ynVal = (f: FieldEventMkt) => {
  const v = ynBool(baca(f.k))
  void f
  return v === true ? 'ya' : v === false ? 'tidak' : KOSONG_YN
}
function ynSet(f: FieldEventMkt, v: string) {
  tulis(f.k, v === KOSONG_YN ? undefined : { v: v === 'ya' })
}
const ynnoteV = (f: FieldEventMkt): boolean | undefined => {
  const v = baca(f.k) as { v?: boolean, note?: string } | boolean | undefined
  if (typeof v === 'boolean') return v
  return v?.v
}
const ynnoteN = (f: FieldEventMkt) => String((baca(f.k) as { note?: string } | undefined)?.note ?? '')
/** `dariJawab`: the Ya/Tidak itself was clicked — an undo stays empty even with a note. */
function ynnoteSet(f: FieldEventMkt, v: boolean | undefined, note: string, dariJawab = false) {
  const n = note.trim()
  if (v === undefined && !n) tulis(f.k, undefined)
  // The note is kept as typed: trimming it on every key ate the space just typed.
  else tulis(f.k, { v: dariJawab ? v : v ?? (n ? true : undefined), note })
}

// ---- billtbl: Ketentuan Bill {open, close} ----
function billSet(f: FieldEventMkt, k: 'open' | 'close', v: string) {
  const lama = baca(f.k)
  const o = { ...((lama && typeof lama === 'object' && !Array.isArray(lama)) ? lama as Record<string, unknown> : {}), [k]: v }
  tulis(f.k, Object.values(o).some(x => String(x ?? '').trim()) ? o : undefined)
}
/** The old single "Ketentuan Bill" pick + limit, shown until the table is filled. */
const billLama = computed(() => {
  const d = draft.value.detail
  const k = String(d.ketentuanBill ?? '').trim()
  const l = String(d.limitAnggaran ?? '').trim()
  return k ? `${k}${l ? ` · limit anggaran ${l}` : ''}` : ''
})

// ---- timerange ----
const rentang = (f: FieldEventMkt) => String(baca(f.k) ?? '').split('-').map(s => s.trim())
function rentangSet(f: FieldEventMkt, i: number, v: string) {
  const p = rentang(f)
  p[i] = v
  tulis(f.k, p[0] || p[1] ? `${p[0] || ''} - ${p[1] || ''}`.replace(/^- /, '').replace(/ -$/, '') : '')
}
</script>

<template>
  <div>
    <!-- id + scroll margin: the Ringkasan Pengisian chips jump straight to a section. -->
    <AppPanel
      v-for="s in seksi"
      :id="`seksi-${s.id}`"
      :key="s.id"
      class="scroll-mt-36 transition-shadow duration-500"
    >
      <template #head>
        <div class="flex min-w-0 flex-1 basis-72 items-start gap-3">
          <span class="mt-0.5 shrink-0 rounded-md bg-primary-50 px-2 py-1 text-xs font-bold text-primary-700 num">{{ s.n }}</span>
          <div class="min-w-0">
            <h3 class="text-base font-semibold text-highlighted">
              {{ s.title }}
            </h3>
            <p class="mt-0.5 text-sm text-muted">
              {{ s.desc }}
            </p>
          </div>
        </div>
      </template>
      <template #actions>
        <span
          v-if="progres(s).total"
          class="flex items-center gap-2 text-xs text-muted num"
          :title="`${progres(s).isi} dari ${progres(s).total} isian sudah terisi`"
        >
          <span class="h-1.5 w-16 overflow-hidden rounded-full bg-elevated">
            <span
              class="block h-full rounded-full"
              :class="progres(s).isi === progres(s).total ? 'bg-success' : 'bg-primary-400'"
              :style="{ width: `${Math.round(progres(s).isi / progres(s).total * 100)}%` }"
            />
          </span>
          {{ progres(s).isi }}/{{ progres(s).total }}
        </span>
        <UCheckbox
          v-if="bisaUbah"
          :model-value="pdfAktif(s.id)"
          label="Tampil di PDF"
          title="Kalau dimatikan, seksi ini tidak ikut tercetak di Event Brief / PDF"
          @update:model-value="pdfSet(s.id, !!$event)"
        />
      </template>
      <slot
        v-if="s.id === 'finance'"
        name="finance"
      />
      <div
        v-else
        class="grid grid-cols-2 gap-x-6 gap-y-0 min-[861px]:grid-cols-4 min-[1081px]:grid-cols-6"
      >
        <template
          v-for="f in s.fields"
          :key="f.k"
        >
          <!-- Slim tint divider: stacked title + desc with a deep-yellow edge marker. -->
          <div
            v-if="f.t === 'head' && terlihat(f)"
            class="col-span-full mb-4 mt-6 rounded-md border-l-[3px] border-yellow-deep bg-yellow-light px-3 py-2 first:mt-0"
          >
            <p class="text-sm font-semibold text-ink-900">
              {{ f.l }}
            </p>
            <p
              v-if="f.desc"
              class="mt-0.5 text-xs text-muted"
            >
              {{ f.desc }}
            </p>
          </div>
          <div
            v-else-if="f.t !== 'head' && terlihat(f)"
            :class="[kolomField(f), 'mb-6']"
          >
            <UFormField
              v-if="!['tog', 'mirror', 'head', 'mejalock', 'salinlayout'].includes(f.t)"
              :label="f.l"
              :required="!!f.req"
              class="w-full"
            >
              <USelectMenu
                v-if="f.t === 'client'"
                size="lg"
                :model-value="String(baca(f.k) ?? '')"
                :items="[...(props.clients ?? [])].sort((a, b) => String(a.nama ?? '').localeCompare(String(b.nama ?? ''), 'id')).map(c => ({ value: c.id, label: c.perusahaan ? `${c.nama} — ${c.perusahaan}` : String(c.nama ?? c.id) }))"
                value-key="value"
                placeholder="Pilih client"
                :disabled="!bisaUbah"
                class="w-full"
                @update:model-value="tulis(f.k, String($event ?? ''))"
              />
              <UInput
                v-else-if="f.t === 'text'"
                size="lg"
                :model-value="String(baca(f.k) ?? '')"
                :list="f.src === 'staff' ? `dl-staf-${f.k}` : undefined"
                :disabled="!bisaUbah"
                class="w-full"
                @update:model-value="tulis(f.k, String($event))"
                @change="jenisDiketik(f)"
              />
              <datalist
                v-if="f.t === 'text' && f.src === 'staff'"
                :id="`dl-staf-${f.k}`"
              >
                <option
                  v-for="n in staffNames"
                  :key="n"
                  :value="n"
                />
              </datalist>
              <AppCatatan
                v-else-if="f.t === 'ta'"
                size="lg"
                :model-value="String(baca(f.k) ?? '')"
                :disabled="!bisaUbah"
                autoresize
                class="w-full"
                @update:model-value="tulis(f.k, String($event))"
              />
              <UInput
                v-else-if="f.t === 'num'"
                size="lg"
                :model-value="String(baca(f.k) ?? '')"
                type="number"
                :disabled="!bisaUbah"
                class="w-full"
                @update:model-value="tulis(f.k, String($event) === '' ? '' : +String($event))"
              />
              <AppNominal
                v-else-if="f.t === 'cur'"
                size="lg"
                :model-value="String(baca(f.k) ?? '')"
                :disabled="!bisaUbah"
                class="w-full"
                @update:model-value="tulis(f.k, angka($event))"
              />
              <AppTanggal
                v-else-if="f.t === 'date'"
                size="lg"
                :model-value="String(baca(f.k) ?? '')"
                :disabled="!bisaUbah"
                class="w-full"
                @update:model-value="tulis(f.k, String($event))"
              />
              <AppJam
                v-else-if="f.t === 'time'"
                size="lg"
                :model-value="String(baca(f.k) ?? '')"
                :disabled="!bisaUbah"
                class="w-full"
                @update:model-value="tulis(f.k, String($event))"
              />
              <div
                v-else-if="f.t === 'timerange'"
                class="flex w-full items-center gap-2"
              >
                <AppJam
                  size="lg"
                  :model-value="rentang(f)[0] ?? ''"
                  aria-label="Jam mulai"
                  :disabled="!bisaUbah"
                  class="min-w-0 flex-1"
                  @update:model-value="rentangSet(f, 0, String($event))"
                />
                <span class="flex-none text-xs text-muted">s/d</span>
                <AppJam
                  size="lg"
                  :model-value="rentang(f)[1] ?? ''"
                  aria-label="Jam selesai"
                  :disabled="!bisaUbah"
                  class="min-w-0 flex-1"
                  @update:model-value="rentangSet(f, 1, String($event))"
                />
              </div>
              <USelect
                v-else-if="f.t === 'sel'"
                size="lg"
                :model-value="String(baca(f.k) ?? '')"
                :items="itemSel(f)"
                :disabled="!bisaUbah"
                placeholder="Pilih…"
                class="w-full"
                @update:model-value="tulis(f.k, String($event))"
              />
              <div
                v-else-if="f.t === 'multi'"
                class="flex flex-wrap gap-1.5"
              >
                <UCheckbox
                  v-for="o in (f.o as string[])"
                  :id="`cb-marketingeventform-319-${String(o).replace(/\s+/g, '-')}`"
                  :key="o"
                  :model-value="(Array.isArray(baca(f.k)) ? (baca(f.k) as string[]) : []).includes(o)"
                  :label="o"
                  :disabled="!bisaUbah"
                  @update:model-value="toggleMulti(f, o, Boolean($event))"
                />
              </div>
              <USelect
                v-else-if="f.t === 'yn'"
                size="lg"
                :model-value="ynVal(f)"
                :items="[{ value: KOSONG_YN, label: 'Belum dijawab' }, { value: 'ya', label: 'Ya' }, { value: 'tidak', label: 'Tidak' }]"
                value-key="value"
                label-key="label"
                :disabled="!bisaUbah"
                class="w-full"
                @update:model-value="ynSet(f, String($event))"
              />
              <div
                v-else-if="f.t === 'ynnote'"
                class="flex flex-wrap items-start gap-2.5"
              >
                <AppSeg
                  :model-value="ynnoteV(f)"
                  :options="[{ value: true, label: 'Ya' }, { value: false, label: 'Tidak' }]"
                  size="sm"
                  bisa-kosong
                  title="Klik lagi jawaban yang terpilih untuk membatalkannya"
                  :class="['shrink-0', bisaUbah ? '' : 'pointer-events-none opacity-70']"
                  @update:model-value="ynnoteSet(f, $event as boolean | undefined, ynnoteN(f), true)"
                />
                <AppCatatan
                  size="lg"
                  :model-value="ynnoteN(f)"
                  placeholder="Catatan / detail (opsional) — boleh beberapa baris"
                  :disabled="!bisaUbah"
                  :rows="1"
                  autoresize
                  class="min-w-0 flex-1"
                  @update:model-value="ynnoteSet(f, ynnoteV(f), String($event))"
                />
              </div>
              <MarketingBarisTabel
                v-else-if="f.t === 'rundown'"
                v-model="draft.detail[f.k] as never"
                kind="rundown"
              />
              <MarketingBarisTabel
                v-else-if="f.t === 'itemtbl'"
                v-model="draft.detail[f.k] as never"
                kind="item"
              />
              <MarketingBarisTabel
                v-else-if="f.t === 'barangtbl'"
                v-model="draft.detail[f.k] as never"
                kind="barang"
              />
              <MarketingBarisTabel
                v-else-if="f.t === 'menutbl'"
                v-model="draft.detail[f.k] as never"
                kind="menu"
                :groups="f.src ? ((draft.detail[f.src] as string[] | undefined) ?? []) : undefined"
                :bar="!!f.bar"
                :tanggal="String(draft.atas.tanggal ?? ev.tanggal ?? '')"
              />
              <div
                v-else-if="f.t === 'billtbl'"
                class="grid w-full gap-1.5"
              >
                <div class="overflow-hidden rounded-xl border border-default bg-default">
                  <div class="hidden grid-cols-[11rem_minmax(0,1fr)] gap-3 border-b border-default bg-muted/50 px-3 py-2 text-xs font-bold uppercase tracking-wide text-muted sm:grid">
                    <span>Ketentuan Bill</span><span>Keterangan</span>
                  </div>
                  <div
                    v-for="b in barisBillMkt(baca(f.k))"
                    :key="b.k"
                    class="grid grid-cols-1 gap-1.5 border-b border-default px-3 py-2.5 last:border-0 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-start sm:gap-3"
                  >
                    <span class="text-sm font-semibold uppercase text-highlighted sm:pt-2.5">{{ b.label }}</span>
                    <AppCatatan
                      size="lg"
                      :model-value="b.ket"
                      :placeholder="b.k === 'open' ? 'mis. VIP yang duduk di meja utama, MC & band boleh order' : 'mis. karyawan, supir'"
                      :aria-label="`Keterangan ${b.label}`"
                      :disabled="!bisaUbah"
                      :rows="1"
                      autoresize
                      class="w-full"
                      @update:model-value="billSet(f, b.k, String($event))"
                    />
                  </div>
                </div>
                <p
                  v-if="billLama && !barisBillMkt(baca(f.k)).some(b => b.ket.trim())"
                  class="text-xs text-muted"
                >
                  Isian lama: <b>{{ billLama }}</b>. Tulis ulang di tabel ini.
                </p>
              </div>
              <div
                v-else-if="f.t === 'files'"
                class="grid grid-cols-1 gap-2"
              >
                <div
                  v-for="b in berkas(f)"
                  :key="b.key"
                  class="grid grid-cols-1 gap-1.5"
                >
                  <div class="flex items-center gap-2 text-sm">
                    <UIcon
                      name="i-lucide-paperclip"
                      class="size-4 flex-none text-muted"
                    />
                    <UButton
                      color="neutral"
                      variant="link"
                      size="xs"
                      class="min-w-0 flex-1 justify-start truncate px-0 text-primary-700 underline"
                      @click="bukaBerkasMkt(b.key)"
                    >
                      {{ b.name }}
                    </UButton>
                    <UButton
                      v-if="bisaUbah"
                      icon="i-lucide-x"
                      color="neutral"
                      variant="ghost"
                      size="xs"
                      aria-label="Hapus berkas"
                      @click="hapusBerkas(f, b.key)"
                    />
                  </div>
                  <!-- Every image attachment shows the picture right here, not only a
                       link to click first (owner request, Nov 2026); a tap opens it full size. -->
                  <button
                    v-if="berkasGambarOv(b.name)"
                    type="button"
                    class="block w-full cursor-zoom-in"
                    :title="`Buka ${b.name} ukuran penuh`"
                    @click="bukaBerkasMkt(b.key)"
                  >
                    <MarketingGambar
                      :file-key="b.key"
                      :alt="b.name"
                      img-class="min-h-16 max-h-72 w-full rounded border border-default bg-muted object-contain"
                    />
                  </button>
                </div>
                <UInput
                  v-if="bisaUbah"
                  size="lg"
                  type="file"
                  multiple
                  :accept="f.img ? 'image/*' : 'image/*,application/pdf'"
                  :disabled="mengunggah === f.k"
                  class="w-full"
                  @change="pilihBerkas(f, ($event.target as HTMLInputElement).files); ($event.target as HTMLInputElement).value = ''"
                />
                <p
                  v-if="mengunggah === f.k"
                  class="text-xs text-muted"
                >
                  {{ tahapUnggah === 'siapkan' ? 'Menyiapkan gambar…' : `Mengunggah… ${persenUnggah}%` }}
                </p>
              </div>
            </UFormField>
            <USwitch
              v-else-if="f.t === 'tog'"
              :model-value="!!baca(f.k)"
              :label="f.l"
              :disabled="!bisaUbah"
              @update:model-value="tulis(f.k, $event)"
            />
            <div
              v-else-if="f.t === 'mirror'"
              class="text-sm"
            >
              <p class="mb-1 text-xs font-semibold tracking-wide text-muted uppercase">
                {{ f.l }}
              </p>
              <p class="whitespace-pre-line">
                {{ ringkasNilaiMkt('text', (f.from ? (Array.isArray(f.from) ? f.from.map(k => (draft.detail[k] ?? (evGabung as unknown as Record<string, unknown>)[k])) : [draft.detail[f.from as string] ?? (evGabung as unknown as Record<string, unknown>)[f.from as string]]) : []).filter(x => x !== undefined && x !== '').map(x => ringkasNilaiMkt('text', x)).filter(Boolean).join(' · ') || null) ?? '— belum diisi di seksi asalnya —' }}
              </p>
            </div>
            <div v-else-if="f.t === 'mejalock'">
              <p class="mb-1 text-xs font-semibold tracking-wide text-muted uppercase">
                {{ f.l }}
              </p>
              <MarketingMejaKunci
                :ev="evGabung"
                :tanggal="String(draft.atas.tanggal ?? ev.tanggal ?? '')"
                :jam="String(draft.detail.tamuDatang ?? draft.detail.mulaiSetup ?? '')"
                :bisa-ubah="bisaUbah"
                @kunci="(m, t) => { draft.detail.mejaKunci = m; draft.detail.mejaKunciTgl = t }"
                @lepas="() => { draft.detail.mejaKunci = []; draft.detail.mejaKunciTgl = '' }"
              />
            </div>
            <div
              v-else-if="f.t === 'salinlayout' && bisaUbah"
              class="flex flex-wrap items-end gap-2"
            >
              <UFormField
                :label="f.l"
                class="min-w-0 flex-1"
              >
                <USelect
                  v-model="salinDari"
                  size="lg"
                  :items="[{ value: '__pilih', label: 'Pilih event…' }, ...events.filter(e => e.id !== ev.id).map(e => ({ value: e.id, label: `${e.nama} · ${e.tanggal ?? ''}` }))]"
                  value-key="value"
                  label-key="label"
                  class="w-full"
                />
              </UFormField>
              <UButton
                label="Salin"
                color="neutral"
                variant="outline"
                :disabled="salinDari === '__pilih'"
                @click="salinLayout"
              />
            </div>
            <p
              v-if="f.help"
              class="mt-1.5 text-xs text-muted"
            >
              {{ f.help }}
            </p>
          </div>
        </template>
      </div>
    </AppPanel>
  </div>
</template>
