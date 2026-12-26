<!--
  Proofs of payment of one order: photos or PDF of the transfer / QRIS slip.
  Images show as thumbnails; both open full size in a new tab.
-->
<script setup lang="ts">
import type { BuktiFile } from '~/utils/event-denah'

const props = defineProps<{ orderId: string, eventId: string, daftar: BuktiFile[], bolehUbah?: boolean, segarkan: () => unknown }>()

const loket = useLoketTiket(() => props.eventId)
const toast = useToast()
const sibuk = ref('')
const input = useTemplateRef<HTMLInputElement>('input')
const url = ref<Record<string, string>>({})

const pdf = (b: BuktiFile) => /\.pdf$/i.test(b.key)
watch(() => props.daftar.map(b => b.key).join(), async () => {
  for (const b of props.daftar) {
    if (url.value[b.key]) continue
    try {
      url.value[b.key] = URL.createObjectURL(await loket.bukti(props.orderId, b.key))
    }
    catch (e) {
      toast.add({ title: `Bukti tidak bisa dibuka: ${apiErrorMessage(e)}`, color: 'error' })
    }
  }
}, { immediate: true })
onBeforeUnmount(() => Object.values(url.value).forEach(u => URL.revokeObjectURL(u)))

async function jalankan(nama: string, aksi: () => Promise<unknown>, pesan: string) {
  if (sibuk.value) return
  sibuk.value = nama
  try {
    await aksi()
    await props.segarkan()
    toast.add({ title: pesan, color: 'success' })
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    sibuk.value = ''
  }
}
function pilih(e: Event) {
  const el = e.target as HTMLInputElement
  const file = el.files?.[0]
  el.value = ''
  if (!file) return
  const salah = tolakBukti(file)
  if (salah) return toast.add({ title: salah, color: 'error' })
  jalankan('unggah', () => loket.unggahBukti(props.orderId, file), 'Bukti bayar tersimpan.')
}
const hapus = (b: BuktiFile) => jalankan(b.key, () => loket.hapusBukti(props.orderId, b.key), 'Bukti dihapus.')
</script>

<template>
  <section class="min-w-0">
    <AppSectionTitle title="Bukti bayar" />
    <ul
      v-if="daftar.length"
      class="mb-2 grid grid-cols-1 gap-2"
    >
      <li
        v-for="b in daftar"
        :key="b.key"
        class="flex min-w-0 items-center gap-3 rounded-panel bg-muted p-3"
      >
        <a
          :href="url[b.key]"
          target="_blank"
          rel="noopener"
          class="flex min-w-0 flex-1 items-center gap-3"
        >
          <img
            v-if="url[b.key] && !pdf(b)"
            :src="url[b.key]"
            alt=""
            class="size-14 shrink-0 rounded-md object-cover"
          >
          <span
            v-else
            class="flex size-14 shrink-0 items-center justify-center rounded-md bg-default text-muted"
          >
            <UIcon
              :name="pdf(b) ? 'i-lucide-file-text' : 'i-lucide-image'"
              class="size-5"
            />
          </span>
          <span class="min-w-0">
            <b class="block truncate text-highlighted">{{ b.name }}</b>
            <span class="block text-xs text-muted">{{ waktuWib(b.at) }} · {{ b.by }}</span>
          </span>
        </a>
        <UButton
          v-if="bolehUbah"
          color="error"
          variant="ghost"
          icon="i-lucide-trash-2"
          aria-label="Hapus bukti"
          class="min-h-11"
          :loading="sibuk === b.key"
          :disabled="Boolean(sibuk)"
          @click="hapus(b)"
        />
      </li>
    </ul>
    <template v-if="bolehUbah">
      <input
        ref="input"
        type="file"
        accept="image/*,application/pdf"
        class="hidden"
        @change="pilih"
      >
      <UButton
        color="neutral"
        variant="outline"
        icon="i-lucide-upload"
        class="min-h-11 w-full justify-center"
        :loading="sibuk === 'unggah'"
        :disabled="Boolean(sibuk)"
        @click="input?.click()"
      >
        {{ sibuk === 'unggah' ? 'Memproses…' : 'Upload bukti bayar' }}
      </UButton>
    </template>
    <p
      v-else-if="!daftar.length"
      class="text-sm text-muted"
    >
      Belum ada bukti bayar.
    </p>
  </section>
</template>
