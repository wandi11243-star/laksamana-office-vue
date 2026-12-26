<!--
  Reservasi › Tiket event: the same seat map and order list as Event › Ticketing,
  for the crew at the front desk, who need no Event module. Class prices, promos,
  layout and the money recap stay in Event and Finance.
-->
<script setup lang="ts">
import type { Envelope } from '~/composables/useApi'
import { apiErrorMessage } from '~/composables/useApi'
import { bolehAksi, roleReservasi } from '~/utils/layar/reservasi'
import { fmtTglEms } from '~/utils/event-hitung'

definePageMeta({ access: ['reservasi'] })

const api = useApi()
const me = useMe()
const route = useRoute()
const router = useRouter()

const { data: acara, error, status, refresh } = useAsyncData('reservasi-tiket-acara', () =>
  api<Envelope<{ id: string, title: string, start: string }[]>>('/event/ticketed-events').then(r => r.data))

const pilihan = computed(() => (acara.value ?? []).map(e => ({ value: e.id, label: `${e.title} · ${fmtTglEms(e.start)}` })))
const eventId = computed({
  get: () => {
    const q = String(route.query.event ?? '')
    return acara.value?.some(e => e.id === q) ? q : (acara.value?.[0]?.id ?? '')
  },
  set: (v: string) => {
    void router.replace({ query: { event: v } })
  },
})
const tab = ref<'denah' | 'pesanan'>(route.query.tab === 'pesanan' ? 'pesanan' : 'denah')
watch(tab, t => router.replace({ query: { ...route.query, tab: t === 'denah' ? undefined : t } }))
const bolehUbah = computed(() => bolehAksi('input', roleReservasi(me.value)))
</script>

<template>
  <AppPage
    title="Tiket event"
    description="Booking kursi dan terima bayar untuk acara bertiket"
  >
    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      :title="apiErrorMessage(error)"
    >
      <template #actions>
        <UButton
          color="neutral"
          variant="outline"
          @click="refresh()"
        >
          Coba lagi
        </UButton>
      </template>
    </UAlert>
    <USkeleton
      v-else-if="!acara && status !== 'success'"
      class="h-64 w-full"
    />
    <p
      v-else-if="!pilihan.length"
      class="rounded-panel border border-default bg-elevated p-8 text-center text-sm text-muted"
    >
      Belum ada acara bertiket yang dibuka.
    </p>
    <template v-else>
      <div class="mb-4 flex flex-wrap items-center gap-2">
        <USelect
          v-model="eventId"
          :items="pilihan"
          aria-label="Acara"
          class="w-full sm:w-96"
        />
        <AppSeg
          v-model="tab"
          :options="[{ value: 'denah', label: 'Denah & booking' }, { value: 'pesanan', label: 'Pesanan' }]"
        />
      </div>
      <EventDenahTiket
        v-if="tab === 'denah'"
        :key="`d-${eventId}`"
        :event-id="eventId"
        :boleh-ubah="bolehUbah"
        kasir
        boleh-kunci
      />
      <EventPesanan
        v-else
        :key="`p-${eventId}`"
        :event-id="eventId"
        :boleh-ubah="bolehUbah"
      />
    </template>
  </AppPage>
</template>
