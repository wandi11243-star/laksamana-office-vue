<!--
  Radar › supporting documents of a VIP reservation in the detail panel: names
  only, each file is fetched when it is clicked. Images and PDF open in a tab,
  Word and Excel are downloaded.
-->
<script setup lang="ts">
import type { Lampiran } from '~/utils/radar'
import { lampiranGambar } from '~/utils/radar'

defineProps<{ berkas: Lampiran[] }>()

const toast = useToast()
const { jalan, lagi } = useSibuk()

async function buka(l: Lampiran) {
  try {
    const url = await getRadarFileUrl(l.key)
    const a = document.createElement('a')
    a.href = url
    if (/\.(pdf|png|jpe?g|webp|gif)$/i.test(l.key)) {
      a.target = '_blank'
      a.rel = 'noopener'
    }
    else {
      a.download = l.name
    }
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }
  catch (e) {
    toast.add({ title: `Berkas tidak bisa dibuka: ${apiErrorMessage(e)}`, color: 'error' })
  }
}
</script>

<template>
  <ul class="divide-y divide-default overflow-hidden rounded-xl border border-default">
    <li
      v-for="l in berkas"
      :key="l.key"
    >
      <button
        type="button"
        class="flex min-h-11 w-full items-center gap-2 px-3 py-2 text-left text-sm font-semibold text-highlighted hover:bg-elevated/50"
        :disabled="lagi(l.key)"
        :title="l.name"
        @click="jalan(l.key, () => buka(l))"
      >
        <UIcon
          :name="lagi(l.key) ? 'i-lucide-loader-circle' : lampiranGambar(l.name) ? 'i-lucide-image' : 'i-lucide-file-text'"
          class="size-4 shrink-0 text-muted"
          :class="lagi(l.key) && 'animate-spin'"
        />
        <span class="min-w-0 truncate">{{ l.name }}</span>
      </button>
    </li>
  </ul>
</template>
