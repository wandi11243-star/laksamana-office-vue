<!--
  The event form, shared by Perencanaan (new plan) and Event Management
  (edit). Fields, defaults and validation messages follow `eventForm :6284`
  and `saveEvent :6313` exactly. PIC is locked to the creating account
  (`fieldPicEvent :6271`, F.7); `createdBy`/`createdById` are never rewritten
  on edit (`:6352`).
-->
<script setup lang="ts">
import type { Acara } from '~/composables/useEvent'
import { uploadFileEvent } from '~/composables/useEvent'
import { EVT_CATS, dtLokalInput, instanDariLokal } from '~/utils/event-hitung'
import { apiErrorMessage } from '~/composables/useApi'
import { BAYAR_EVENT, BAYAR_KOSONG, bayarEvent } from '~/utils/event-briefing'
import type { BayarEvent } from '~/utils/event-briefing'

const props = defineProps<{
  awal?: Partial<Acara>
  picTerkunci: string
  statusBaru?: string
  /** `YYYY-MM-DD` to prefill Mulai at 19:00 (a click on an empty calendar day). Ignored when `awal` has a start. */
  tanggalAwal?: string
}>()
const emit = defineEmits<{
  simpan: [body: Record<string, unknown>]
  batal: []
}>()

const form = ref({
  title: String(props.awal?.title ?? ''),
  category: String(props.awal?.category ?? EVT_CATS[0]),
  theme: String(props.awal?.theme ?? ''),
  venue: String(props.awal?.venue ?? ''),
  capacity: Number(props.awal?.capacity ?? 100),
  // The box reads LOCAL time (`dtLokalInput :6148`): a raw UTC instant shows
  // an empty box in the browser, and reading it back as local once shifted
  // every Edit → Simpan 7 hours back.
  start_datetime: dtLokalInput(props.awal?.start_datetime) || (props.tanggalAwal ? `${props.tanggalAwal}T19:00` : ''),
  end_datetime: dtLokalInput(props.awal?.end_datetime),
  description: String(props.awal?.description ?? ''),
  // Free / Berbayar (owner request, Dec 2026): required and EMPTY for a new
  // event; an existing row reads its old is_ticketed so editing never blanks it.
  bayar: (props.awal?.id ? bayarEvent(props.awal as Record<string, unknown>) : '') as BayarEvent,
})
// The stored poster is kept AS IS when no new file is picked: new rows hold
// {key,name,size,type}, old rows may hold a bare key string. Stringifying the
// object once wrote "[object Object]" on every edit.
const posterLama = ref<unknown>(props.awal?.poster_img ?? '')
const posterAda = computed(() => {
  const p = posterLama.value
  if (typeof p === 'string') return p !== ''
  return !!p && typeof p === 'object' && 'key' in p && !!(p as { key: unknown }).key
})
const posterBaru = ref<File | null>(null)
const menyimpan = ref(false)
const toast = useToast()

async function simpan() {
  if (!form.value.title.trim()) {
    toast.add({ title: 'Judul wajib.', color: 'error' })
    return
  }
  if (!form.value.bayar) {
    toast.add({ title: 'Pilih Free atau Berbayar.', description: BAYAR_KOSONG, color: 'error' })
    return
  }
  if (!form.value.start_datetime) {
    toast.add({ title: 'Tanggal & jam mulai wajib diisi.', color: 'error' })
    return
  }
  if (form.value.end_datetime && form.value.end_datetime < form.value.start_datetime) {
    toast.add({ title: 'Waktu selesai tidak boleh sebelum waktu mulai.', color: 'error' })
    return
  }
  // Save back as the UTC instant `saveEvent() :6425` writes — the same rule
  // that filled the box, so Edit → Simpan round-trips without shifting.
  const mulai = instanDariLokal(form.value.start_datetime)
  if (!mulai) {
    toast.add({ title: 'Tanggal & jam mulai tidak valid.', color: 'error' })
    return
  }
  const selesai = instanDariLokal(form.value.end_datetime)
  if (form.value.end_datetime && !selesai) {
    toast.add({ title: 'Tanggal & jam selesai tidak valid.', color: 'error' })
    return
  }
  menyimpan.value = true
  try {
    let poster: unknown = posterLama.value
    if (posterBaru.value) {
      const f = posterBaru.value
      if (!/^image\//.test(f.type)) {
        toast.add({ title: 'Poster harus berupa gambar (jpg/png/webp/gif).', color: 'error' })
        menyimpan.value = false
        return
      }
      const buf = await f.arrayBuffer()
      let bin = ''
      const bytes = new Uint8Array(buf)
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!)
      const up = await uploadFileEvent({ dataBase64: btoa(bin), fileName: f.name, mimeType: f.type })
      // {key,...}: the shape HomepageEvents::hasPoster and TicketShop read.
      poster = { key: up.data.key, name: f.name, size: f.size, type: f.type }
    }
    emit('simpan', {
      ...form.value,
      // Berbayar switches the Ticketing module on, Free switches it off.
      is_ticketed: form.value.bayar === 'berbayar',
      title: form.value.title.trim(),
      start_datetime: mulai,
      end_datetime: selesai,
      poster_img: poster,
      pic: props.awal?.pic || props.picTerkunci,
      ...(props.statusBaru ? { status: props.statusBaru } : {}),
      updatedAt: Date.now(),
    })
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    menyimpan.value = false
  }
}
</script>

<template>
  <div class="grid gap-3 lg:grid-cols-2">
    <UFormField
      label="Judul"
      required
      class="lg:col-span-2"
    >
      <UInput
        v-model="form.title"
        class="w-full"
      />
    </UFormField>
    <UFormField label="Gambar poster">
      <input
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.gif"
        class="text-sm"
        @change="posterBaru = ($event.target as HTMLInputElement).files?.[0] ?? null"
      >
      <p
        v-if="posterAda && !posterBaru"
        class="mt-1 text-xs text-muted"
      >
        Poster lama dipertahankan.
      </p>
    </UFormField>
    <UFormField label="Kategori">
      <USelect
        v-model="form.category"
        :items="EVT_CATS.map(c => ({ value: c, label: c }))"
        class="w-full"
      />
    </UFormField>
    <UFormField label="Theme">
      <UInput
        v-model="form.theme"
        class="w-full"
      />
    </UFormField>
    <UFormField label="Venue">
      <UInput
        v-model="form.venue"
        class="w-full"
      />
    </UFormField>
    <UFormField label="Kapasitas">
      <UInput
        v-model.number="form.capacity"
        type="number"
        min="0"
        class="w-full"
      />
    </UFormField>
    <UFormField
      label="Mulai"
      required
    >
      <AppTanggalJam
        v-model="form.start_datetime"
        jam-awal="19:00"
      />
    </UFormField>
    <UFormField label="Selesai">
      <AppTanggalJam
        v-model="form.end_datetime"
        jam-awal="23:00"
        :min="form.start_datetime.slice(0, 10) || undefined"
      />
    </UFormField>
    <UFormField label="PIC (terkunci ke pembuat)">
      <UInput
        :model-value="awal?.pic || picTerkunci"
        disabled
        class="w-full"
      />
    </UFormField>
    <UFormField
      label="Free / Berbayar"
      required
      class="lg:col-span-2"
    >
      <!-- Two choice cards like Marketing's Pengakuan Omset; ringed in warning until one is picked. -->
      <div
        class="rounded-xl p-2 transition-colors"
        :class="form.bayar ? '' : 'bg-warning/5 ring-2 ring-warning/50'"
      >
        <p
          v-if="!form.bayar"
          class="mb-2 flex items-center gap-1.5 px-1 text-xs font-semibold text-warning"
        >
          <UIcon
            name="i-lucide-alert-triangle"
            class="size-4"
          />
          Wajib dipilih — {{ BAYAR_KOSONG }}
        </p>
        <div class="grid gap-2 sm:grid-cols-2">
          <button
            v-for="x in BAYAR_EVENT"
            :key="x.v"
            type="button"
            class="flex items-start gap-2.5 rounded-xl border-2 bg-default p-3 text-left transition-colors"
            :class="form.bayar === x.v ? 'border-gold bg-gold-soft/40' : 'border-default hover:border-accented'"
            :aria-pressed="form.bayar === x.v"
            @click="form.bayar = x.v"
          >
            <span
              class="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2"
              :class="form.bayar === x.v ? 'border-gold-deep bg-gold-deep' : 'border-accented'"
            >
              <span
                v-if="form.bayar === x.v"
                class="size-2 rounded-full bg-white"
              />
            </span>
            <span>
              <b class="block text-sm text-highlighted">{{ x.t }}</b>
              <span class="text-xs text-muted">{{ x.d }}</span>
            </span>
          </button>
        </div>
      </div>
    </UFormField>
    <UFormField
      label="Deskripsi"
      class="lg:col-span-2"
    >
      <UTextarea
        v-model="form.description"
        class="w-full"
      />
    </UFormField>
  </div>
  <div class="mt-4 flex gap-2">
    <UButton
      color="primary"
      :loading="menyimpan"
      @click="simpan()"
    >
      Simpan event
    </UButton>
    <UButton
      color="neutral"
      variant="outline"
      @click="emit('batal')"
    >
      Batal
    </UButton>
  </div>
</template>
