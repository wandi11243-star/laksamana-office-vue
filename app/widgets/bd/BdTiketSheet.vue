<!--
  Task Management › Tiket Sistem: the form (new ticket, or a correction while
  `bolehUbah`) and the read-only detail of one ticket. An admin moves the
  status here too: on a phone this is the only way, the board drags with a mouse.
-->
<script setup lang="ts">
import type { BdLampiran, BdTiket, StatusTiket } from '~/composables/useBd'
import {
  LAMPIRAN_TERIMA, STATUS_TIKET, buatTiketBd, lampiranSah, tolakLampiran, ubahTiketBd, unggahLampiranBd,
} from '~/composables/useBd'
import BdLampiranChip from '~/widgets/bd/BdLampiranChip.vue'
import { tanganiKonflik } from '~/utils/versi'
import { WARNA_TIKET, waktuTiket } from '~/utils/bd-tiket'

const props = defineProps<{ tiket: BdTiket | null, admin: boolean }>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ berubah: [], status: [t: BdTiket, st: StatusTiket], hapus: [t: BdTiket] }>()

const MAKS_LAMPIRAN = 10
const toast = useToast()
const ubah = ref(false)
const judul = ref('')
const deskripsi = ref('')
const files = ref<BdLampiran[]>([])
const mengunggah = ref(0)
const salah = ref('')

function isi() {
  judul.value = props.tiket?.judul ?? ''
  deskripsi.value = props.tiket?.deskripsi ?? ''
  files.value = lampiranSah(props.tiket?.files)
  salah.value = ''
}
watch(open, (v) => {
  if (!v) return
  ubah.value = !props.tiket
  isi()
})

async function tambah(daftar: FileList | null) {
  for (const f of Array.from(daftar ?? [])) {
    const alasan = files.value.length + mengunggah.value >= MAKS_LAMPIRAN ? `${f.name}: paling banyak ${MAKS_LAMPIRAN} lampiran.` : tolakLampiran(f)
    if (alasan) {
      toast.add({ title: alasan, color: 'warning' })
      continue
    }
    mengunggah.value++
    try {
      files.value.push(await unggahLampiranBd(f, true))
    }
    catch (e) {
      const pesan = e instanceof Error && e.name !== 'FetchError' ? e.message : apiErrorMessage(e)
      toast.add({ title: `Gagal mengunggah ${f.name}`, description: pesan, color: 'error' })
    }
    finally {
      mengunggah.value--
    }
  }
}

async function simpan() {
  if (!judul.value.trim()) {
    salah.value = 'Isi judulnya dulu.'
    return
  }
  const data = { judul: judul.value.trim(), deskripsi: deskripsi.value.trim(), files: files.value }
  try {
    if (props.tiket) await ubahTiketBd(props.tiket, data)
    else await buatTiketBd(data)
    toast.add({ title: props.tiket ? 'Tiket disimpan' : 'Tiket terkirim', color: 'success' })
    open.value = false
    emit('berubah')
  }
  catch (e) {
    // On a conflict the typed text stays; the reload brings the version the next save needs.
    if (!(await tanganiKonflik(e, async () => emit('berubah')))) salah.value = apiErrorMessage(e)
  }
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    :title="tiket ? (ubah ? 'Ubah tiket' : tiket.judul) : 'Buat tiket'"
    :description="tiket ? `${tiket.pelaporNama} · ${waktuTiket(tiket.createdAt)}` : 'Ceritakan keluhan atau perubahan sistem yang kamu butuhkan.'"
    lebar="sedang"
  >
    <div
      v-if="ubah"
      class="grid gap-4"
    >
      <UFormField
        label="Judul"
        required
      >
        <UInput
          v-model="judul"
          maxlength="160"
          placeholder="mis. Tombol simpan di Reservasi VIP tidak jalan"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Deskripsi">
        <UTextarea
          v-model="deskripsi"
          :rows="5"
          :maxlength="10000"
          autoresize
          placeholder="Di halaman mana, apa yang terjadi, dan seharusnya bagaimana."
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Lampiran"
        help="Gambar, PDF, Word, Excel, PowerPoint, TXT, atau CSV. Maksimal 8 MB per berkas."
      >
        <div
          v-if="files.length"
          class="mb-2 flex flex-wrap gap-2"
        >
          <BdLampiranChip
            v-for="(f, i) in files"
            :key="f.key"
            :file="f"
            hapus
            @hapus="files.splice(i, 1)"
          />
        </div>
        <UInput
          type="file"
          multiple
          :accept="LAMPIRAN_TERIMA"
          :disabled="mengunggah > 0"
          class="w-full"
          @change="tambah(($event.target as HTMLInputElement).files); ($event.target as HTMLInputElement).value = ''"
        />
        <p
          v-if="mengunggah"
          class="mt-1 text-xs text-muted"
        >
          Mengunggah lampiran…
        </p>
      </UFormField>
      <p
        v-if="salah"
        class="text-sm text-error"
        role="alert"
      >
        {{ salah }}
      </p>
    </div>

    <div
      v-else-if="tiket"
      class="grid gap-4"
    >
      <UFormField
        v-if="admin"
        label="Status"
      >
        <USelect
          :model-value="tiket.status"
          :items="[...STATUS_TIKET]"
          class="w-full sm:w-56"
          @update:model-value="emit('status', tiket, $event as StatusTiket)"
        />
      </UFormField>
      <div v-else>
        <AppStatus
          :color="WARNA_TIKET[tiket.status].warna"
          :icon="WARNA_TIKET[tiket.status].ikon"
        >
          {{ tiket.status }}
        </AppStatus>
      </div>
      <p class="whitespace-pre-wrap break-words text-sm">
        {{ tiket.deskripsi || 'Tanpa deskripsi.' }}
      </p>
      <div
        v-if="tiket.files.length"
        class="flex flex-wrap gap-2"
      >
        <BdLampiranChip
          v-for="f in lampiranSah(tiket.files)"
          :key="f.key"
          :file="f"
        />
      </div>
    </div>

    <template #footer>
      <template v-if="ubah">
        <UButton
          :label="tiket ? 'Simpan' : 'Kirim tiket'"
          loading-auto
          :disabled="mengunggah > 0"
          @click="simpan"
        />
        <UButton
          label="Batal"
          color="neutral"
          variant="outline"
          @click="tiket ? (ubah = false, isi()) : (open = false)"
        />
      </template>
      <template v-else-if="tiket">
        <UButton
          v-if="tiket.bolehUbah"
          label="Ubah"
          icon="i-lucide-pencil"
          color="neutral"
          variant="outline"
          @click="ubah = true"
        />
        <UButton
          v-if="tiket.bolehUbah"
          label="Hapus"
          icon="i-lucide-trash-2"
          color="error"
          variant="outline"
          @click="emit('hapus', tiket)"
        />
        <UButton
          label="Tutup"
          color="neutral"
          variant="ghost"
          @click="open = false"
        />
      </template>
    </template>
  </ResponsiveSheet>
</template>
