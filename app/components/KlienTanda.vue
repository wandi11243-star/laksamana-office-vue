<!--
  A client's level and activity tags (Loyal, VIP, Aktif, Klien tidur…), the same everywhere a client is listed
  (28 Dec 2026, the user: show the levels in Antrian Follow Up, Acara tahunan, Broadcast and the rest too). The page
  works the tags out once with useTandaKlienMkt() and passes them in: <KlienTanda :tanda="tandaKlien(c.id)" />.
  Hovering a tag tells why the client has it. Renders nothing when there are no tags.
-->
<script setup lang="ts">
import type { TandaKlienMkt } from '~/utils/marketing-tingkat'

defineProps<{ tanda: TandaKlienMkt[] }>()
</script>

<template>
  <span
    v-if="tanda.length"
    class="inline-flex flex-wrap items-center gap-1"
  >
    <AppStatus
      v-for="t in tanda"
      :key="t.label"
      :color="t.warna"
      :icon="t.icon"
      :title="t.kenapa"
      size="sm"
    >
      {{ t.label }}
    </AppStatus>
  </span>
</template>
