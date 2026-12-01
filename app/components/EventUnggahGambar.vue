<!--
  Several pictures (or PDFs) attached to the event briefing — layout, menu
  poster, wristbands. Each file is uploaded at once through POST /event/files
  (8 MB, images/PDF) and kept as {key,name,ket}; pictures show right away, a
  tap opens them full size. `ket` is an optional caption (e.g. "Gelang VIP").
-->
<script setup lang="ts">
import type { BerkasBrief } from '~/utils/event-briefing'
import { bukaBerkasEvent, uploadFileEvent } from '~/composables/useEvent'
import { apiErrorMessage } from '~/composables/useApi'

const props = defineProps<{
  disabled?: boolean
  /** Placeholder of the caption box; without it there is no caption. */
  keterangan?: string
}>()
const daftar = defineModel<BerkasBrief[]>({ required: true })
const toast = useToast()
const mengunggah = ref(false)
const masukan = ref<HTMLInputElement | null>(null)

const gambar = (n: string) => /\.(jpe?g|png|webp|gif)$/i.test(n)

async function pilih(e: Event) {
  const files = [...((e.target as HTMLInputElement).files ?? [])]
  if (!files.length) return
  mengunggah.value = true
  try {
    for (const f of files) {
      if (f.size > 8 * 1024 * 1024) {
        toast.add({ title: `${f.name} lebih dari 8 MB.`, color: 'error' })
        continue
      }
      const bytes = new Uint8Array(await f.arrayBuffer())
      let bin = ''
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!)
      const up = await uploadFileEvent({ dataBase64: btoa(bin), fileName: f.name, mimeType: f.type })
      daftar.value.push({ key: up.data.key, name: f.name, ket: '' })
    }
  }
  catch (err) {
    toast.add({ title: apiErrorMessage(err), color: 'error' })
  }
  finally {
    mengunggah.value = false
    if (masukan.value) masukan.value.value = ''
  }
}
</script>

<template>
  <div class="space-y-2">
    <div
      v-if="daftar.length"
      class="grid grid-cols-2 gap-2 sm:grid-cols-3"
    >
      <div
        v-for="(b, i) in daftar"
        :key="b.key"
        class="overflow-hidden rounded-field border border-default"
      >
        <button
          type="button"
          class="block w-full cursor-zoom-in"
          :title="`Buka ${b.name}`"
          @click="bukaBerkasEvent(b.key)"
        >
          <EventGambar
            v-if="gambar(b.name)"
            :file-key="b.key"
            :alt="b.ket || b.name"
            img-class="h-32 w-full bg-elevated object-contain"
          />
          <span
            v-else
            class="flex h-32 items-center justify-center gap-1.5 bg-elevated px-2 text-xs text-muted"
          >
            <UIcon
              name="i-lucide-file-text"
              class="size-5"
            />{{ b.name }}
          </span>
        </button>
        <div class="flex items-center gap-1 p-1.5">
          <UInput
            v-if="props.keterangan"
            v-model="b.ket"
            size="xs"
            :placeholder="props.keterangan"
            :disabled="disabled"
            class="min-w-0 flex-1"
          />
          <span
            v-else
            class="min-w-0 flex-1 truncate px-1 text-xs text-muted"
          >{{ b.name }}</span>
          <UButton
            v-if="!disabled"
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            size="xs"
            aria-label="Hapus berkas"
            @click="daftar.splice(i, 1)"
          />
        </div>
      </div>
    </div>
    <template v-if="!disabled">
      <input
        ref="masukan"
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,.gif,.pdf"
        class="hidden"
        @change="pilih"
      >
      <UButton
        color="neutral"
        variant="outline"
        size="sm"
        icon="i-lucide-upload"
        :loading="mengunggah"
        @click="masukan?.click()"
      >
        Upload gambar
      </UButton>
    </template>
    <p
      v-else-if="!daftar.length"
      class="text-sm text-dimmed"
    >
      Belum ada berkas.
    </p>
  </div>
</template>
