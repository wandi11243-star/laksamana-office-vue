<!--
  Event detail › E.4 Design & Marketing Content: send a design/video request
  straight from here to Konten's queues (owner request, Dec 2026) — no
  second form. The brief starts from the E.4 answers above; attachments go
  to Konten's file store one by one with an upload percentage and travel in
  the request as {t:'file', v:key, n:name}. Stored like Event › Request Design
  & Content (asal=event); a request belongs to this event when its "Untuk
  acara" text starts with the event's title.
-->
<script setup lang="ts">
import type { RequestDesainMkt } from '~/utils/marketing'
import type { ProgDesainMkt } from '~/utils/marketing-vip'
import { MATERI_DESAIN } from '~/utils/event-briefing'
import { DR_JENIS_MKT, DR_PRIO_MKT, drStatusMkt } from '~/utils/marketing-vip'
import { bukaFileKonten, buatDesainEvent, listDesainEvent, unggahFileKonten } from '~/composables/useEvent'
import { apiErrorMessage } from '~/composables/useApi'
import { tglWIB } from '~/utils/event-hitung'
import { bolehUbahEvent, peranEvent } from '~/utils/layar/event'

const props = defineProps<{ acara: Record<string, unknown> }>()
const toast = useToast()
const me = useMe()
const bisaMinta = computed(() => bolehUbahEvent('designreq', peranEvent(me.value)))

const judulEvent = computed(() => String(props.acara.title ?? ''))
const tgl = computed(() => tglWIB(props.acara.start_datetime as string))
/** The same "Nama · tanggal" text the shared form offers for this event. */
const labelAcara = computed(() => `${judulEvent.value}${tgl.value ? ` · ${tgl.value}` : ''}`)

const { data: hasil, status, error, refresh } = useAsyncData(`event-desain-${String(props.acara.id)}`, () => listDesainEvent(), { default: (): Awaited<ReturnType<typeof listDesainEvent>> => ({ data: [] }) })
const prog = computed<ProgDesainMkt>(() => hasil.value?.meta?.prog ?? {})
const milik = computed(() => (hasil.value?.data ?? [])
  .filter(r => !!judulEvent.value && String(r.acara ?? '').startsWith(judulEvent.value))
  .sort((a, b) => String(b.at ?? '').localeCompare(String(a.at ?? ''))))

// ---- the inline request form ----
// The materials belong to ONE request: after sending, the form (chips
// included) starts empty, so the next request never repeats the last one.
const kosongForm = () => ({ jenis: 'design', prioritas: 'medium', judul: '', deadline: '', brief: '', materi: [] as string[], materiLain: '' })
const f = reactive(kosongForm())
/** Materials offered follow the request type: design pieces or video pieces. */
const MATERI_VIDEO = ['Teaser', 'Aftermovie', 'Highlight', 'Reels / TikTok', 'Video LED', 'Opener / Bumper', 'Lainnya']
const opsiMateri = computed(() => (f.jenis === 'edit' ? MATERI_VIDEO : MATERI_DESAIN.filter(m => m !== 'Video')))
watch(() => f.jenis, () => {
  f.materi = []
  f.materiLain = ''
})
function toggleMateri(m: string) {
  const i = f.materi.indexOf(m)
  if (i >= 0) f.materi.splice(i, 1)
  else f.materi.push(m)
}
/** The picked materials, the starting line of the brief. */
function materiTeks(): string {
  return [...f.materi.filter(m => m !== 'Lainnya'), f.materi.includes('Lainnya') ? f.materiLain.trim() : ''].filter(Boolean).join(', ')
}

type Lampiran = { id: string, name: string, persen: number, key: string, galat: string }
const lampiran = ref<Lampiran[]>([])
const masukan = ref<HTMLInputElement | null>(null)
const sedangUnggah = computed(() => lampiran.value.some(l => !l.key && !l.galat))

async function pilihFile(e: Event) {
  const files = [...((e.target as HTMLInputElement).files ?? [])]
  if (masukan.value) masukan.value.value = ''
  // Each file uploads on its own and shows its own percentage.
  await Promise.all(files.map(async (file) => {
    const l = reactive<Lampiran>({ id: `${Date.now()}-${Math.random()}`, name: file.name, persen: 0, key: '', galat: '' })
    lampiran.value.push(l)
    if (file.size > 8 * 1024 * 1024) {
      l.galat = 'Lebih dari 8 MB'
      return
    }
    if (!/^image\//.test(file.type) && file.type !== 'application/pdf') {
      l.galat = 'Hanya gambar atau PDF'
      return
    }
    try {
      const r = await unggahFileKonten(file, (p) => {
        l.persen = p
      })
      l.key = r.key
    }
    catch (err) {
      l.galat = err instanceof Error ? err.message : 'Gagal diunggah'
    }
  }))
}
const hapusLampiran = (id: string) => {
  lampiran.value = lampiran.value.filter(l => l.id !== id)
}

const mengirim = ref(false)
async function kirim() {
  if (!f.judul.trim()) {
    toast.add({ title: 'Judul request wajib diisi.', color: 'error' })
    return
  }
  const materi = materiTeks()
  if (!materi) {
    toast.add({ title: 'Pilih minimal satu materi.', color: 'error' })
    return
  }
  const isi = f.brief.trim()
  if (!isi) {
    toast.add({ title: 'Brief wajib diisi — tim Konten mengerjakannya dari brief ini.', color: 'error' })
    return
  }
  if (sedangUnggah.value) {
    toast.add({ title: 'Tunggu lampiran selesai diunggah.', color: 'warning' })
    return
  }
  mengirim.value = true
  try {
    // requester, time and asal=event are stamped by the server
    await buatDesainEvent({
      id: `dre${Date.now().toString(36)}`,
      jenis: f.jenis, prioritas: f.prioritas, judul: f.judul.trim(), deadline: f.deadline,
      acara: labelAcara.value, brief: materi ? `Materi: ${materi}\n\n${isi}` : isi, platforms: [],
      refs: lampiran.value.filter(l => l.key).map(l => ({ t: 'file', v: l.key, n: l.name })),
    } as RequestDesainMkt)
    toast.add({ title: `Request terkirim ke ${DR_JENIS_MKT[f.jenis as keyof typeof DR_JENIS_MKT]?.q ?? 'antrian'} modul Konten`, color: 'success' })
    Object.assign(f, kosongForm(), { materi: [] })
    lampiran.value = []
    await refresh()
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    mengirim.value = false
  }
}
const warna = (s: string) => (s === 'Selesai' ? 'success' : s === 'Dibatalkan' ? 'neutral' : 'warning')
const fileRefs = (r: RequestDesainMkt) => (r.refs ?? []).filter(x => x.t === 'file')
</script>

<template>
  <div class="space-y-4 rounded-field border border-default p-3 sm:p-4">
    <!-- one request per send; the form empties after "Kirim ke Konten" -->
    <div>
      <p class="text-sm font-bold text-highlighted">
        Request ke modul Konten
      </p>
      <p class="text-xs text-muted">
        Langsung masuk ke Design / Editing Queue sebagai "Request Event".
      </p>
    </div>

    <div
      v-if="bisaMinta"
      class="space-y-3"
    >
      <UFormField label="Jenis">
        <AppSeg
          v-model="f.jenis"
          :options="[{ value: 'design', label: 'Desain' }, { value: 'edit', label: 'Video / Editing' }]"
          size="sm"
        />
      </UFormField>
      <UFormField
        :label="f.jenis === 'edit' ? 'Materi video' : 'Materi desain'"
        required
      >
        <div class="flex flex-wrap gap-1.5">
          <UButton
            v-for="m in opsiMateri"
            :key="m"
            size="sm"
            :color="f.materi.includes(m) ? 'primary' : 'neutral'"
            :variant="f.materi.includes(m) ? 'soft' : 'outline'"
            class="normal-case"
            @click="toggleMateri(m)"
          >
            {{ m }}
          </UButton>
        </div>
        <UInput
          v-if="f.materi.includes('Lainnya')"
          v-model="f.materiLain"
          placeholder="Materi lain"
          class="mt-2 w-full"
        />
      </UFormField>
      <div class="grid gap-3 sm:grid-cols-2">
        <UFormField label="Prioritas">
          <AppSeg
            v-model="f.prioritas"
            :options="DR_PRIO_MKT.map(x => ({ value: x[0] as string, label: x[1] as string }))"
            size="sm"
          />
        </UFormField>
        <UFormField
          label="Judul request"
          required
        >
          <UInput
            v-model="f.judul"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Deadline">
          <AppTanggal
            v-model="f.deadline"
            class="w-full"
          />
        </UFormField>
      </div>
      <UFormField
        label="Brief"
        required
        :help="materiTeks() ? `Materi (${materiTeks()}) ikut terkirim bersama brief ini.` : 'Pilih materi di atas, lalu tulis brief-nya di sini.'"
      >
        <UTextarea
          v-model="f.brief"
          :rows="5"
          placeholder="Tulis brief lengkap: nama resmi & tagline, konsep/tema, ukuran, isi teks, izin posting & tag akun, hashtag, referensi…"
          class="w-full"
        />
      </UFormField>

      <UFormField
        label="Lampiran"
        help="Gambar atau PDF, maks. 8 MB per file."
      >
        <ul
          v-if="lampiran.length"
          class="mb-2 space-y-1.5"
        >
          <li
            v-for="l in lampiran"
            :key="l.id"
            class="rounded-field border border-default px-2.5 py-1.5 text-sm"
          >
            <div class="flex items-center gap-2">
              <UIcon
                :name="l.galat ? 'i-lucide-circle-alert' : l.key ? 'i-lucide-circle-check' : 'i-lucide-loader-circle'"
                class="size-4 shrink-0"
                :class="l.galat ? 'text-error' : l.key ? 'text-success' : 'animate-spin text-muted'"
              />
              <span class="min-w-0 flex-1 truncate">{{ l.name }}</span>
              <span
                class="text-xs font-semibold num"
                :class="l.galat ? 'text-error' : 'text-muted'"
              >{{ l.galat || `${l.persen}%` }}</span>
              <UButton
                icon="i-lucide-x"
                color="neutral"
                variant="ghost"
                size="xs"
                aria-label="Hapus lampiran"
                @click="hapusLampiran(l.id)"
              />
            </div>
            <div
              v-if="!l.galat"
              class="mt-1 h-1.5 overflow-hidden rounded-full bg-elevated"
            >
              <div
                class="h-full rounded-full transition-[width] duration-200"
                :class="l.key ? 'bg-success' : 'bg-primary-400'"
                :style="{ width: `${l.persen}%` }"
              />
            </div>
          </li>
        </ul>
        <input
          ref="masukan"
          type="file"
          multiple
          accept="image/*,.pdf"
          class="hidden"
          @change="pilihFile"
        >
        <UButton
          color="neutral"
          variant="outline"
          size="sm"
          icon="i-lucide-paperclip"
          @click="masukan?.click()"
        >
          Tambah lampiran
        </UButton>
      </UFormField>

      <div class="flex justify-end">
        <UButton
          color="primary"
          icon="i-lucide-send"
          :loading="mengirim"
          :disabled="sedangUnggah"
          @click="kirim()"
        >
          Kirim ke Konten
        </UButton>
      </div>
    </div>

    <div class="border-t border-default pt-3">
      <p class="mb-1 text-xs font-bold uppercase tracking-wide text-muted">
        Request event ini
      </p>
      <UAlert
        v-if="error"
        color="error"
        variant="soft"
        :title="apiErrorMessage(error)"
      />
      <ul
        v-else-if="milik.length"
        class="divide-y divide-default"
      >
        <li
          v-for="r in milik"
          :key="r.id"
          class="py-2 text-sm"
        >
          <div class="flex flex-wrap items-center gap-2">
            <UBadge
              :label="DR_JENIS_MKT[(r.jenis ?? 'design') as keyof typeof DR_JENIS_MKT]?.t ?? r.jenis"
              color="neutral"
              variant="soft"
              size="sm"
            />
            <span class="min-w-0 flex-1 truncate font-semibold text-highlighted">{{ r.judul || '(tanpa judul)' }}</span>
            <span
              v-if="r.deadline"
              class="text-xs text-muted num"
            >deadline {{ r.deadline }}</span>
            <UBadge
              :label="drStatusMkt(r, prog)"
              :color="warna(drStatusMkt(r, prog))"
              variant="soft"
              size="sm"
            />
          </div>
          <div
            v-if="fileRefs(r).length"
            class="mt-1 flex flex-wrap gap-1.5"
          >
            <UButton
              v-for="x in fileRefs(r)"
              :key="x.v"
              :label="x.n || 'Lampiran'"
              icon="i-lucide-paperclip"
              color="neutral"
              variant="outline"
              size="xs"
              class="normal-case"
              @click="bukaFileKonten(x.v)"
            />
          </div>
        </li>
      </ul>
      <p
        v-else
        class="text-sm text-dimmed"
      >
        {{ status === 'pending' ? 'Memuat…' : 'Belum ada request untuk event ini.' }}
      </p>
      <ULink
        to="/event/designreq"
        class="mt-1 inline-block text-xs font-semibold text-primary-700"
      >
        Lihat semua di Request Design & Content →
      </ULink>
    </div>
  </div>
</template>
