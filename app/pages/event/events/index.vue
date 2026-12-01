<!--
  Event › Event Management: Tabel and Kanban (owner request, Dec 2026 — the
  Perencanaan and Riwayat event tabs were removed). "Tambah Event" opens the
  event form here; a new event starts as Planning, like the old "Rencana
  baru". ?baru (dashboard "Event Baru", Idea Bank "Buat event", the old
  /event/planning?baru=1 links) opens the form on arrival.
-->
<script setup lang="ts">
import type { Acara } from '~/composables/useEvent'
import EventDaftar from '~/components/EventDaftar.vue'
import EventKanban from '~/components/EventKanban.vue'
import { bolehBukaEvent, bolehUbahEvent, peranEvent } from '~/utils/layar/event'

definePageMeta({ access: ['event'] })

const me = useMe()
const route = useRoute()
const peran = computed(() => peranEvent(me.value))
const bolehEvents = computed(() => bolehBukaEvent('events', peran.value) || bolehBukaEvent('planning', peran.value))
const bolehBuat = computed(() => bolehUbahEvent('planning', peran.value) || bolehUbahEvent('events', peran.value))
const pilihan = [{ value: 'events', label: 'Tabel' }, { value: 'kanban', label: 'Kanban' }]
const tab = computed({
  get: () => pilihan.find(p => p.value === route.query.tab)?.value ?? 'events',
  set: (value) => {
    const { baru: _baru, ...query } = route.query
    void navigateTo({ query: { ...query, tab: value } })
  },
})

// ---- Tambah Event ----
const sheetBaru = ref(false)
watch(() => route.query.baru, (v) => {
  if (v !== undefined && bolehBuat.value) sheetBaru.value = true
}, { immediate: true })
// prefill handed over by the Idea Bank's "Buat event"
const dariIde = useState<Record<string, unknown> | null>('event-dari-ide', () => null)
const awalIde = computed(() => (dariIde.value ?? undefined) as Partial<Acara> | undefined)
watch(sheetBaru, (v) => {
  if (v) return
  dariIde.value = null
  if (route.query.baru !== undefined) {
    const { baru: _baru, ...query } = route.query
    void navigateTo({ query }, { replace: true })
  }
})
// Tabel and Kanban read their own lists; refresh every cached one after a create.
const eventBaru = useRencanaBaru(() => refreshNuxtData())
async function simpanBaru(body: Record<string, unknown>) {
  const ideaId = dariIde.value?.idea_id ?? null
  sheetBaru.value = false
  await eventBaru.simpan(body, ideaId)
}
</script>

<template>
  <EventGerbang :lihat="['planning', 'events']">
    <AppPage title="Event management">
      <template
        v-if="bolehBuat"
        #actions
      >
        <UButton
          color="primary"
          icon="i-lucide-plus"
          @click="sheetBaru = true"
        >
          Tambah event
        </UButton>
      </template>

      <template v-if="bolehEvents">
        <AppSeg
          v-model="tab"
          :options="pilihan"
          class="mb-4"
        />
        <EventDaftar v-if="tab === 'events'" />
        <EventKanban v-else />
      </template>

      <ResponsiveSheet
        v-model:open="sheetBaru"
        title="Tambah event"
        description="Event baru masuk sebagai Planning."
      >
        <EventForm
          :key="String(dariIde?.title ?? 'baru')"
          :awal="awalIde"
          :pic-terkunci="me?.name ?? ''"
          @simpan="simpanBaru($event)"
          @batal="sheetBaru = false"
        />
      </ResponsiveSheet>
    </AppPage>
  </EventGerbang>
</template>
