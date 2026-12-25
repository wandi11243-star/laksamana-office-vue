<!--
  "Tandai masuk": guests of a paid order who have no QR at hand are let in by
  name. One person left goes straight in; a group is asked how many came. Used
  by the order list, the order sheet and the guests of a table.
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { bolehUbahEvent, peranEvent } from '~/utils/layar/event'
import { bolehAksi, roleReservasi } from '~/utils/layar/reservasi'
import type { PesananTiket } from '~/utils/event-denah'
import { angka } from '~/utils/format'

defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ selesai: [] }>()
/** `segarkan` reads the screen again; the button stays busy until it has. */
const props = defineProps<{ pesanan: PesananTiket, eventId: string, segarkan: () => unknown }>()

const loket = useLoketTiket(() => props.eventId)
const me = useMe()
const toast = useToast()
const semua = computed(() => props.pesanan.tickets ?? props.pesanan.seats.length + props.pesanan.standing)
const sisa = computed(() => semua.value - (props.pesanan.arrived ?? 0))
/** The front desk works from Reservasi and may not hold the Event module. */
const berhak = computed(() => (me.value?.modules.includes('event')
  ? bolehUbahEvent('checkin', peranEvent(me.value))
  : bolehAksi('input', roleReservasi(me.value))))
const boleh = computed(() => berhak.value && props.pesanan.status === 'Paid' && sisa.value > 0)

const tanya = ref(false)
const datang = ref(1)
const sibuk = ref(false)
function tekan() {
  if (sisa.value === 1) return tandai(1)
  datang.value = sisa.value
  tanya.value = true
}
async function tandai(orang: number) {
  if (sibuk.value) return
  sibuk.value = true
  const nama = props.pesanan.name
  try {
    const r = await loket.masuk(props.pesanan.id, (props.pesanan.arrived ?? 0) + orang)
    await props.segarkan()
    tanya.value = false
    emit('selesai')
    toast.add({ title: `✓ ${nama} masuk ${angka(r.arrived)}/${angka(r.tickets)}`, color: 'success' })
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    sibuk.value = false
  }
}
</script>

<template>
  <UButton
    v-if="boleh"
    v-bind="$attrs"
    color="success"
    icon="i-lucide-door-open"
    :loading="sibuk"
    :disabled="sibuk"
    @click.stop="tekan"
  >
    Tandai masuk
  </UButton>
  <ResponsiveSheet
    v-model:open="tanya"
    title="Tandai masuk"
    :description="`${pesanan.name} · ${angka(sisa)} dari ${angka(semua)} belum masuk`"
  >
    <UFormField label="Berapa orang yang datang sekarang?">
      <UInputNumber
        v-model="datang"
        :min="1"
        :max="sisa"
        size="xl"
        class="w-full"
      />
    </UFormField>
    <template #footer>
      <UButton
        color="success"
        class="min-h-12 justify-center"
        :loading="sibuk"
        :disabled="sibuk"
        @click="tandai(datang || 1)"
      >
        {{ sibuk ? 'Memproses…' : `${angka(datang || 1)} orang masuk` }}
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        @click="tanya = false"
      >
        Batal
      </UButton>
    </template>
  </ResponsiveSheet>
</template>
