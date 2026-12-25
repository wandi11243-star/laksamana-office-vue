<!-- Radar home: the ticket sales of one Event-module agenda item; nothing when it sells no tickets. -->
<script setup lang="ts">
import type { RadarAgenda } from '~/composables/useRadar'
import { getRadarDetail } from '~/composables/useRadar'
import { fTgl } from '~/utils/format'

const props = defineProps<{ a: RadarAgenda }>()
const { data, error, refresh } = useAsyncData(`radar-tiket-${props.a.id}`, () => getRadarDetail('evt', props.a.id))
// with the board's own silent refresh
useSegarSenyap(refresh)
</script>

<template>
  <AppPanel
    v-if="data?.tiket"
    :title="`Tiket · ${a.judul}`"
    icon="i-lucide-ticket"
    :description="fTgl(a.tgl)"
  >
    <RadarTiket :tiket="data.tiket" />
  </AppPanel>
  <p
    v-else-if="error"
    class="mb-4 rounded-field border border-error/30 bg-error/10 p-3 text-sm"
  >
    <b>Tiket {{ a.judul }} tidak terbaca:</b> {{ apiErrorMessage(error) }}
  </p>
</template>
