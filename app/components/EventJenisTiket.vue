<!--
  What the guest gets with the ticket, so the floor team knows what to serve:
  a set menu, the ticket alone, or an open bill. Every case is written out.
-->
<script setup lang="ts">
import { jenisPesanan, JENIS_PESANAN, ringkasVoucher } from '~/utils/event-denah'
import type { VoucherSnack } from '~/utils/event-denah'

const props = defineProps<{ ticketOnly: boolean, openBill?: boolean, voucherMakan?: boolean, vouchers?: VoucherSnack[], size?: 'sm' | 'md' | 'lg' }>()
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
      v-for="(v, i) in vouchers ?? []"
      :key="i"
      color="info"
      icon="i-lucide-cookie"
      :size="size ?? 'md'"
    >
      Voucher {{ ringkasVoucher([v]) }}
    </AppStatus>
  </span>
</template>
