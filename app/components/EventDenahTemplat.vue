<!--
  Floor plan templates of the ticket counter: keep this event's plan, lay one on
  this event (only while nothing is booked or locked), delete a saved one.
  A template is a copy: changing an event never changes it.
-->
<script setup lang="ts">
import type { Envelope } from '~/composables/useApi'
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import type { TemplatDenah } from '~/utils/event-denah'
import { angka } from '~/utils/format'

const props = defineProps<{
  eventId: string
  /** the event already has a plan */
  adaDenah: boolean
  /** some chair is booked, sold or locked: the plan can no longer be swapped */
  adaTerpakai: boolean
}>()
const emit = defineEmits<{ selesai: [] }>()
const buka = defineModel<boolean>('open', { default: false })

const toast = useToast()
const loket = useLoketTiket(() => props.eventId)
const { data, error, status, refresh } = useAsyncData('event-tix-templat', () => loket.templat().then((r: Envelope<TemplatDenah[]>) => r.data), { immediate: false })
watch(buka, (v) => {
  if (v) void refresh()
}, { immediate: true })

const nama = ref('')
const yakin = ref('')
const sibuk = ref('')
async function jalankan(kunci: string, aksi: () => Promise<unknown>, pesan: string) {
  if (sibuk.value) return false
  sibuk.value = kunci
  try {
    await aksi()
    toast.add({ title: pesan, color: 'success' })
    return true
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
    return false
  }
  finally {
    await refresh()
    yakin.value = ''
    sibuk.value = ''
  }
}
// ── bring the plan up to the house plan: first what would change, then do it ──
const ringkasan = ref<PerbaruanDenah>()
watch(buka, () => (ringkasan.value = undefined))
const periksa = () => jalankan('periksa', async () => (ringkasan.value = await loket.perbaruiDenah()), 'Sudah diperiksa.')
async function perbarui() {
  if (await jalankan('perbarui', () => loket.perbaruiDenah(ringkasan.value!.version), 'Denah diperbarui.')) {
    buka.value = false
    emit('selesai')
  }
}
async function simpan() {
  if (!nama.value.trim()) return toast.add({ title: 'Isi nama template.', color: 'error' })
  if (await jalankan('simpan', () => loket.simpanTemplat(nama.value.trim()), 'Template tersimpan.')) nama.value = ''
}
/** Swapping a plan and deleting a template take a second tap. */
async function pakai(t: TemplatDenah) {
  if (props.adaDenah && yakin.value !== `pakai-${t.id}`) return (yakin.value = `pakai-${t.id}`)
  if (await jalankan(`pakai-${t.id}`, () => loket.pasangDenah(t.id, props.adaDenah), `Denah "${t.name}" terpasang. Cek harga di tab Kelas tiket.`)) {
    buka.value = false
    emit('selesai')
  }
}
function hapus(t: TemplatDenah) {
  if (yakin.value !== `hapus-${t.id}`) return (yakin.value = `hapus-${t.id}`)
  return jalankan(`hapus-${t.id}`, () => loket.hapusTemplat(t.id), 'Template dihapus.')
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="buka"
    title="Template denah"
    detail
  >
    <div class="grid gap-4 text-sm">
      <div v-if="adaDenah">
        <UFormField label="Simpan denah event ini sebagai template">
          <div class="flex flex-wrap gap-2">
            <UInput
              v-model="nama"
              placeholder="mis. Konser dengan panggung besar"
              maxlength="60"
              class="min-w-48 flex-1"
              @keyup.enter="simpan"
            />
            <UButton
              color="primary"
              class="min-h-11"
              :loading="sibuk === 'simpan'"
              :disabled="Boolean(sibuk)"
              @click="simpan"
            >
              Simpan template
            </UButton>
          </div>
        </UFormField>
      </div>
      <div
        v-if="adaDenah"
        class="rounded-panel border border-default p-3"
      >
        <b class="text-highlighted">Perbarui dari denah bawaan</b>
        <p class="mt-1 text-muted">
          Meja, kursi, dan area disamakan dengan denah bawaan terbaru. Nomor kursi yang sudah ada dan pesanan tidak berubah.
        </p>
        <p
          v-if="ringkasan"
          class="mt-2 num"
          role="status"
        >
          <template v-if="ringkasan.moved || ringkasan.added || ringkasan.removed">
            {{ angka(ringkasan.moved) }} benda digeser, {{ angka(ringkasan.added) }} ditambah, {{ angka(ringkasan.removed) }} dihapus<template v-if="ringkasan.removed_tables.length">
              (meja {{ ringkasan.removed_tables.join(', ') }})
            </template>.
          </template>
          <template v-else>
            Denah ini sudah sama dengan denah bawaan.
          </template>
        </p>
        <UButton
          v-if="!ringkasan"
          color="neutral"
          variant="outline"
          icon="i-lucide-refresh-cw"
          class="mt-2 min-h-11"
          :loading="sibuk === 'periksa'"
          :disabled="Boolean(sibuk)"
          @click="periksa"
        >
          Lihat perubahannya
        </UButton>
        <UButton
          v-else-if="ringkasan.moved || ringkasan.added || ringkasan.removed"
          color="primary"
          class="mt-2 min-h-11"
          :loading="sibuk === 'perbarui'"
          :disabled="Boolean(sibuk)"
          @click="perbarui"
        >
          {{ sibuk === 'perbarui' ? 'Memproses…' : 'Perbarui sekarang' }}
        </UButton>
      </div>
      <p
        v-if="adaDenah && adaTerpakai"
        class="text-muted"
      >
        Sudah ada kursi yang dipesan atau dikunci, jadi denah event ini tidak bisa diganti lagi. Ubah yang perlu lewat Ubah denah.
      </p>

      <UAlert
        v-if="error"
        color="error"
        variant="soft"
        :title="apiErrorMessage(error)"
      />
      <USkeleton
        v-else-if="!data && status !== 'success'"
        class="h-24 w-full"
      />
      <ul
        v-else
        class="divide-y divide-default"
      >
        <li
          v-for="t in data"
          :key="t.id"
          class="flex flex-wrap items-center gap-2 py-2.5"
        >
          <span class="min-w-0 flex-1 basis-48">
            <b class="text-highlighted">{{ t.name }}</b>
            <span class="block text-xs text-muted num">{{ angka(t.tables) }} meja · {{ angka(t.seats) }} kursi · Lantai {{ t.floors.join(' & ') }}<template v-if="t.by"> · {{ t.by }}</template></span>
          </span>
          <UButton
            v-if="!adaTerpakai"
            :color="yakin === `pakai-${t.id}` ? 'error' : 'neutral'"
            variant="outline"
            class="min-h-11"
            :loading="sibuk === `pakai-${t.id}`"
            :disabled="Boolean(sibuk)"
            @click="pakai(t)"
          >
            {{ yakin === `pakai-${t.id}` ? 'Ya, ganti denah' : adaDenah ? 'Ganti dengan ini' : 'Pasang' }}
          </UButton>
          <UButton
            v-if="!t.builtin"
            color="error"
            variant="ghost"
            class="min-h-11"
            :loading="sibuk === `hapus-${t.id}`"
            :disabled="Boolean(sibuk)"
            @click="hapus(t)"
          >
            {{ yakin === `hapus-${t.id}` ? 'Ya, hapus' : 'Hapus' }}
          </UButton>
        </li>
      </ul>
    </div>
  </ResponsiveSheet>
</template>
