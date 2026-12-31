<!--
  "Tandai masuk": guests of a paid order who have no QR at hand are let in by
  name. One person left goes straight in; a group is asked how many came. Used
  by the order list, the order sheet and the guests of a table. With `batal` it
  is the way back, for guests marked by mistake.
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
const props = defineProps<{ pesanan: PesananTiket, eventId: string, segarkan: () => unknown, batal?: boolean }>()

const loket = useLoketTiket(() => props.eventId)
const me = useMe()
const toast = useToast()
const semua = computed(() => props.pesanan.tickets ?? props.pesanan.seats.length + props.pesanan.standing)
const masuk = computed(() => props.pesanan.arrived ?? 0)
/** how many this button can still move: in, or with `batal` back out */
const sisa = computed(() => (props.batal ? masuk.value - (props.pesanan.left ?? 0) : semua.value - masuk.value))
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
  datang.value = props.batal ? 1 : sisa.value
  tanya.value = true
}
async function tandai(orang: number) {
  if (sibuk.value) return
  sibuk.value = true
  const nama = props.pesanan.name
  try {
    const batal = props.batal
    const r = await (batal ? loket.batalMasuk(props.pesanan.id, masuk.value - orang) : loket.masuk(props.pesanan.id, masuk.value + orang))
    await props.segarkan()
    tanya.value = false
    emit('selesai')
    toast.add({ title: batal ? `Masuk ${nama} dibatalkan, sekarang ${angka(r.arrived)}/${angka(r.tickets)}` : `✓ ${nama} masuk ${angka(r.arrived)}/${angka(r.tickets)}`, color: 'success' })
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
    :color="batal ? 'neutral' : 'success'"
    :variant="batal ? 'outline' : 'solid'"
    :icon="batal ? 'i-lucide-undo-2' : 'i-lucide-door-open'"
    :loading="sibuk"
    :disabled="sibuk"
    @click.stop="tekan"
  >
    {{ batal ? 'Batalkan masuk' : 'Tandai masuk' }}
  </UButton>
  <ResponsiveSheet
    v-model:open="tanya"
    :title="batal ? 'Batalkan masuk' : 'Tandai masuk'"
    :description="`${pesanan.name} · ${angka(sisa)} dari ${angka(semua)} ${batal ? 'sudah' : 'belum'} masuk`"
  >
    <UFormField :label="batal ? 'Berapa orang yang dibatalkan masuknya?' : 'Berapa orang yang datang sekarang?'">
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
        :color="batal ? 'warning' : 'success'"
        class="min-h-12 justify-center"
        :loading="sibuk"
        :disabled="sibuk"
        @click="tandai(datang || 1)"
      >
        {{ sibuk ? 'Memproses…' : batal ? `Batalkan ${angka(datang || 1)} orang` : `${angka(datang || 1)} orang masuk` }}
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        @click="tanya = false"
      >
        Tutup
      </UButton>
    </template>
  </ResponsiveSheet>
</template>
