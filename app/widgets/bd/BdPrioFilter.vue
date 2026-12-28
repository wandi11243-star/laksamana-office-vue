<!-- Priority filter of the task lists; nothing picked = every priority. -->
<script setup lang="ts">
import { PRIORITAS } from '~/utils/bd-rumus'
import { IKON_PRIO } from '~/utils/status-bd'

const pilih = defineModel<string[]>({ required: true })
const opsi = PRIORITAS.map(p => ({ value: p, label: p, icon: IKON_PRIO[p] }))
</script>

<template>
  <USelectMenu
    v-model="pilih"
    :items="opsi"
    value-key="value"
    multiple
    :search-input="false"
    icon="i-lucide-flag"
    placeholder="Semua prioritas"
    aria-label="Saring task berdasarkan prioritas"
  />
</template>
