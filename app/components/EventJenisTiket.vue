<!--
  What the guest gets with the ticket, so the floor team knows what to serve:
  a set menu, the ticket alone, or an open bill. Every case is written out.
-->
<script setup lang="ts">
import { jenisPesanan, JENIS_PESANAN } from '~/utils/event-denah'

const props = defineProps<{ ticketOnly: boolean, openBill?: boolean, size?: 'sm' | 'md' | 'lg' }>()
const jenis = computed(() => JENIS_PESANAN.find(j => j.value === jenisPesanan({ ticket_only: props.ticketOnly, open_bill: props.openBill }))!)
</script>

<template>
  <AppStatus
    :color="jenis.color"
    :icon="jenis.icon"
    :size="size ?? 'md'"
  >
    {{ jenis.label }}
  </AppStatus>
</template>
