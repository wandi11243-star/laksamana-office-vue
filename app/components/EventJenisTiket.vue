<!--
  What the guest gets with the ticket, so the floor team knows what to serve:
  a set menu, the ticket alone, or an open bill. Every case is written out.
-->
<script setup lang="ts">
import { jenisPesanan, JENIS_PESANAN } from '~/utils/event-denah'

const props = defineProps<{ ticketOnly: boolean, openBill?: boolean, voucherMakan?: boolean, voucher?: string, size?: 'sm' | 'md' | 'lg' }>()
const jenis = computed(() => JENIS_PESANAN.find(j => j.value === jenisPesanan({ ticket_only: props.ticketOnly, open_bill: props.openBill, voucher_makan: props.voucherMakan }))!)
</script>

<template>
  <span class="flex min-w-0 flex-wrap items-center gap-1.5">
    <AppStatus
      :color="jenis.color"
      :icon="jenis.icon"
      :size="size ?? 'md'"
    >
      {{ jenis.label }}
    </AppStatus>
    <AppStatus
      v-if="voucher"
      color="info"
      icon="i-lucide-cookie"
      :size="size ?? 'md'"
      class="min-w-0 break-all whitespace-normal!"
    >
      Voucher {{ voucher }}
    </AppStatus>
  </span>
</template>
