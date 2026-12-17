<!-- The labels of one ticket (Tiket Sistem), the same chips on the card, the list, the detail and the PDF. -->
<script setup lang="ts">
import type { LabelTiket } from '~/composables/useBd'
import { WARNA_LABEL_TIKET } from '~/utils/bd-tiket'

defineProps<{ label?: LabelTiket[] }>()
</script>

<template>
  <span
    v-if="label?.length"
    class="flex flex-wrap gap-1"
  >
    <AppStatus
      v-for="l in label"
      :key="l"
      :color="WARNA_LABEL_TIKET[l]"
      size="sm"
    >
      {{ l }}
    </AppStatus>
  </span>
</template>
