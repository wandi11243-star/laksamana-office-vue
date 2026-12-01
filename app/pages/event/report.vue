<!--
  Event › Report & Analytics (owner request, Dec 2026): one screen with three
  tabs, like Marketing's Reporting —
    Ringkasan  the old dashboard (period filter, status, stat & insight cards,
               attention list, money chart, nearest events);
    Laporan    omzet, tickets & attendance (the old Report page);
    Performa   event & talent results (the old Event Performance page).
  Each tab keeps its own gate; /event/performa now opens the Performa tab.
-->
<script setup lang="ts">
import EventTabLaporan from '~/widgets/event/EventTabLaporan.vue'
import EventTabPerforma from '~/widgets/event/EventTabPerforma.vue'
import EventTabRingkasan from '~/widgets/event/EventTabRingkasan.vue'
import { bolehBukaEvent, peranEvent } from '~/utils/layar/event'

definePageMeta({ access: ['event'] })

const me = useMe()
const route = useRoute()
const peran = computed(() => peranEvent(me.value))
const pilihan = computed(() => {
  const out: { value: string, label: string, icon: string }[] = []
  if (bolehBukaEvent('report', peran.value)) {
    out.push({ value: 'ringkasan', label: 'Ringkasan', icon: 'i-lucide-layout-dashboard' })
    out.push({ value: 'laporan', label: 'Laporan', icon: 'i-lucide-file-chart-column' })
  }
  if (bolehBukaEvent('performa', peran.value)) out.push({ value: 'performa', label: 'Performa', icon: 'i-lucide-chart-column' })
  return out
})
const tab = computed({
  get: () => pilihan.value.find(p => p.value === route.query.tab)?.value ?? pilihan.value[0]?.value,
  set: (value) => {
    void navigateTo({ query: { ...route.query, tab: value } })
  },
})
</script>

<template>
  <EventGerbang :lihat="['report', 'performa']">
    <AppPage
      title="Report & analytics"
      description="Ringkasan operasional, laporan omzet, tiket & kehadiran, dan performa event & talent"
    >
      <AppSeg
        v-if="pilihan.length > 1"
        v-model="tab"
        :options="pilihan"
        class="mb-4"
      />
      <PenyediaTanpaKepala>
        <EventTabRingkasan v-if="tab === 'ringkasan'" />
        <EventTabLaporan v-else-if="tab === 'laporan'" />
        <EventTabPerforma v-else-if="tab === 'performa'" />
      </PenyediaTanpaKepala>
    </AppPage>
  </EventGerbang>
</template>
