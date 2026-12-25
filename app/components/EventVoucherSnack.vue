<!--
  Snack vouchers handed to the guest as a bonus: optional, recorded only, never
  part of the bill. One row per value, with how many of it.
-->
<script setup lang="ts">
import type { VoucherIsian } from '~/utils/event-denah'
import { isiVoucher, ringkasVoucher } from '~/utils/event-denah'

const baris = defineModel<VoucherIsian[]>({ required: true })
const ringkas = computed(() => ringkasVoucher(isiVoucher(baris.value)))
</script>

<template>
  <div class="grid gap-2">
    <p class="text-sm font-semibold text-highlighted">
      Voucher snack <span class="font-normal text-muted">(bonus, tidak menambah tagihan)</span>
    </p>
    <div
      v-for="(v, i) in baris"
      :key="i"
      class="flex items-end gap-2"
    >
      <UFormField
        label="Nominal"
        class="min-w-0 flex-1"
      >
        <AppNominal
          v-model="v.nominal"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Jumlah"
        class="w-20 shrink-0"
      >
        <UInput
          v-model="v.qty"
          type="number"
          inputmode="numeric"
          min="1"
          max="100"
          class="w-full"
        />
      </UFormField>
      <UButton
        color="neutral"
        variant="outline"
        icon="i-lucide-trash-2"
        class="size-11 shrink-0 justify-center"
        :aria-label="`Hapus voucher baris ${i + 1}`"
        @click="baris = baris.filter((_, j) => j !== i)"
      />
    </div>
    <UButton
      color="neutral"
      variant="outline"
      icon="i-lucide-plus"
      class="min-h-11 justify-center"
      :disabled="baris.length >= 10"
      @click="baris = [...baris, { nominal: '', qty: 1 }]"
    >
      {{ baris.length ? 'Tambah nominal lain' : 'Tambah voucher snack' }}
    </UButton>
    <p
      v-if="ringkas"
      class="text-sm num"
      role="status"
    >
      {{ ringkas }}
    </p>
  </div>
</template>
