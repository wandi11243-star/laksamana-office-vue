<!--
  The greetings everyone sends (Marketing's settings), with a preview: the birthday text (`pesanUltah`)
  and, since Dec 2026, the company anniversary text (`pesanHut`). One sheet, a switch on top picks which
  text is shown; Simpan saves both, so switching does not lose what was typed. Per client the text can
  still be changed in WhatsApp before it is sent.
-->
<script setup lang="ts">
import { PESAN_HUT_BAWAAN, PESAN_ULTAH_BAWAAN, isiPesanHut, isiPesanUltah } from '~/utils/ulang-tahun'

const props = defineProps<{
  pesan: string
  pesanHut: string
  simpan: (ubah: { pesanUltah?: string, pesanHut?: string }) => Promise<boolean>
}>()
const open = defineModel<boolean>('open', { default: false })

type Jenis = 'ultah' | 'hut'
const jenis = ref<Jenis>('ultah')
const teks = ref({ ultah: '', hut: '' })
const sibuk = ref(false)
watch(open, (o) => {
  if (o) teks.value = { ultah: props.pesan, hut: props.pesanHut }
}, { immediate: true })

const awal = computed(() => ({ ultah: props.pesan, hut: props.pesanHut }))
const bawaan = { ultah: PESAN_ULTAH_BAWAAN, hut: PESAN_HUT_BAWAAN }
const berubah = (j: Jenis) => !!teks.value[j].trim() && teks.value[j].trim() !== awal.value[j]
const opsiJenis = computed(() => [
  { value: 'ultah' as const, label: 'Ulang tahun klien', icon: 'i-lucide-cake', title: berubah('ultah') ? 'Ada perubahan belum disimpan' : undefined },
  { value: 'hut' as const, label: 'HUT perusahaan', icon: 'i-lucide-party-popper', title: berubah('hut') ? 'Ada perubahan belum disimpan' : undefined },
])
const bantuan = computed(() => (jenis.value === 'ultah'
  ? '{panggilan} diganti nama depan klien, {nama} diganti nama lengkapnya.'
  : '{perusahaan} diganti nama perusahaan, {panggilan} diganti nama depan PIC-nya.'))
const contohUntuk = computed(() => (jenis.value === 'ultah' ? 'Bu Rina Wijaya' : 'PT Maju Bersama (PIC Bu Rina Wijaya)'))
const contoh = computed(() => (jenis.value === 'ultah'
  ? isiPesanUltah(teks.value.ultah, 'Bu Rina Wijaya')
  : isiPesanHut(teks.value.hut, { nama: 'Bu Rina Wijaya', perusahaan: 'PT Maju Bersama' })))

async function kirim() {
  const ubah: { pesanUltah?: string, pesanHut?: string } = {}
  if (berubah('ultah')) ubah.pesanUltah = teks.value.ultah.trim()
  if (berubah('hut')) ubah.pesanHut = teks.value.hut.trim()
  sibuk.value = true
  const ok = await props.simpan(ubah)
  sibuk.value = false
  if (ok) open.value = false
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    title="Pesan ucapan"
    description="Dipakai semua kru saat menekan Ucapkan."
    lebar="sedang"
  >
    <AppSeg
      v-model="jenis"
      :options="opsiJenis"
      class="mb-4"
    />
    <UFormField
      label="Isi pesan"
      :help="bantuan"
    >
      <UTextarea
        v-model="teks[jenis]"
        :rows="9"
        class="w-full"
      />
    </UFormField>
    <p class="mt-4 mb-1.5 text-sm font-semibold text-muted">
      Contoh untuk {{ contohUntuk }}
    </p>
    <p class="rounded-xl bg-success/10 p-4 text-sm break-words whitespace-pre-wrap">
      {{ contoh }}
    </p>
    <template #footer>
      <UButton
        label="Simpan"
        icon="i-lucide-check"
        :disabled="!berubah('ultah') && !berubah('hut')"
        :loading="sibuk"
        @click="kirim"
      />
      <UButton
        v-if="teks[jenis] !== bawaan[jenis]"
        label="Kembalikan pesan awal"
        icon="i-lucide-rotate-ccw"
        color="neutral"
        variant="outline"
        @click="teks[jenis] = bawaan[jenis]"
      />
    </template>
  </ResponsiveSheet>
</template>
