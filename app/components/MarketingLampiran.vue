<!--
  Marketing › supporting documents (MoU, archive, Word/Excel): several files on
  one record, for a VIP reservation and beside an offer letter (owner request,
  Dec 2026). Files upload at once into the archive folder of the API (no
  clean-up there); the list itself is saved by the parent.
-->
<script setup lang="ts">
import type { LampiranMkt } from '~/utils/marketing'
import { MAKS_PDF_PENAWARAN_MKT } from '~/utils/marketing-event'
import { bukaBerkasMkt, unggahBertahapMkt } from '~/composables/useMarketing'

const props = defineProps<{ bisaUbah?: boolean, oleh?: string }>()
const model = defineModel<LampiranMkt[]>({ default: () => [] })
/** True while a file is on its way: the parent holds its Simpan button. */
const sibuk = defineModel<boolean>('sibuk', { default: false })

const TERIMA = '.pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx'
const EKSTENSI = /\.(pdf|jpe?g|png|webp|docx?|xlsx?)$/i
const toast = useToast()
const persen = ref(0)
const namaKirim = ref('')

const ikon = (n: string) => (/\.(png|jpe?g|webp)$/i.test(n) ? 'i-lucide-image' : /\.xlsx?$/i.test(n) ? 'i-lucide-file-spreadsheet' : 'i-lucide-file-text')
const ukuran = (b?: number) => (!b ? '' : b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1)} MB`)

async function tambah(files: FileList | null) {
  const pilih = Array.from(files ?? [])
  const tolak = pilih.filter(x => !EKSTENSI.test(x.name) || x.size > MAKS_PDF_PENAWARAN_MKT || !x.size)
  if (tolak.length) {
    toast.add({ title: 'Sebagian berkas tidak diunggah', description: `${tolak.map(x => x.name).join(', ')}. Yang diterima: PDF, gambar, Word, Excel, maksimal 40 MB per berkas.`, color: 'error' })
  }
  const kirim = pilih.filter(x => !tolak.includes(x))
  if (!kirim.length) return
  sibuk.value = true
  const jadi: LampiranMkt[] = []
  try {
    for (const x of kirim) {
      namaKirim.value = x.name
      persen.value = 0
      const r = await unggahBertahapMkt(x, p => (persen.value = Math.round(p.persen * 100)), true)
      if (!r.key) throw new Error('unggah gagal')
      jadi.push({ key: r.key, name: x.name, size: x.size, at: new Date().toISOString(), by: props.oleh ?? '' })
    }
  }
  catch (e) {
    toast.add({ title: `Gagal mengunggah ${namaKirim.value}`, description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    sibuk.value = false
    // Files that did arrive are kept even when a later one failed.
    if (jadi.length) model.value = [...model.value, ...jadi]
  }
}
</script>

<template>
  <div class="grid grid-cols-1 gap-2">
    <ul
      v-if="model.length"
      class="divide-y divide-default rounded-xl border border-default"
    >
      <li
        v-for="b in model"
        :key="b.key"
        class="flex items-center gap-2 px-2.5 py-1.5"
      >
        <UIcon
          :name="ikon(b.name)"
          class="size-4 flex-none text-muted"
        />
        <button
          type="button"
          class="min-h-9 min-w-0 flex-1 truncate text-left text-sm text-primary-700 underline"
          :title="b.name"
          @click="bukaBerkasMkt(b.key, b.name)"
        >
          {{ b.name }}
        </button>
        <span class="num flex-none text-xs text-muted">{{ ukuran(b.size) }}</span>
        <UButton
          v-if="bisaUbah"
          icon="i-lucide-x"
          color="neutral"
          variant="ghost"
          size="sm"
          :aria-label="`Hapus ${b.name}`"
          :disabled="sibuk"
          @click="model = model.filter(x => x.key !== b.key)"
        />
      </li>
    </ul>
    <p
      v-else-if="!bisaUbah"
      class="text-sm text-muted"
    >
      Belum ada dokumen.
    </p>
    <template v-if="bisaUbah">
      <UInput
        type="file"
        multiple
        :accept="TERIMA"
        :disabled="sibuk"
        aria-label="Tambah dokumen"
        class="w-full"
        @change="tambah(($event.target as HTMLInputElement).files); ($event.target as HTMLInputElement).value = ''"
      />
      <p class="text-xs text-muted">
        <template v-if="sibuk">
          Mengunggah {{ namaKirim }}… {{ persen }}%
        </template>
        <template v-else>
          PDF, gambar, Word, atau Excel. Bisa pilih beberapa sekaligus, maksimal 40 MB per berkas.
        </template>
      </p>
    </template>
  </div>
</template>
