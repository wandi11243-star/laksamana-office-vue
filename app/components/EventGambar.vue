<!--
  A `/event/files/{key}` image fetched with the Bearer token (gambarBerkasEvent),
  since a plain <img src> gets 401. A missing file shows a quiet box.
-->
<script setup lang="ts">
import { gambarBerkasEvent } from '~/composables/useEvent'

const props = defineProps<{ fileKey: string, alt?: string, imgClass?: string }>()
const url = ref('')
const gagal = ref(false)
watch(() => props.fileKey, async (k) => {
  url.value = ''
  gagal.value = false
  if (!k) return
  try {
    url.value = await gambarBerkasEvent(k)
  }
  catch {
    gagal.value = true
  }
}, { immediate: true })
</script>

<template>
  <img
    v-if="url"
    :src="url"
    :alt="alt ?? ''"
    :class="imgClass"
  >
  <div
    v-else
    class="flex h-32 items-center justify-center bg-elevated text-xs text-dimmed"
    :class="imgClass"
  >
    {{ gagal ? 'Gambar tidak bisa dimuat' : 'Memuat…' }}
  </div>
</template>
