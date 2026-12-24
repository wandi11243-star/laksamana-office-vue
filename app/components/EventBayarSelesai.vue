<!--
  After money was received: what came in, what is left, and one tap to tell the
  guest on WhatsApp.
-->
<script setup lang="ts">
import { tautanWa } from '~/utils/event-denah'
import type { BuktiBayar } from '~/utils/event-denah'
import { rupiah } from '~/utils/format'

const props = defineProps<{ bukti?: BuktiBayar }>()
const emit = defineEmits<{ tutup: [] }>()

const buka = computed({ get: () => Boolean(props.bukti), set: (v) => {
  if (!v) emit('tutup')
} })
const wa = computed(() => {
  const b = props.bukti
  if (!b) return ''
  return tautanWa(b.hp, [
    `Halo ${b.nama}, pembayaran tiket Laksamana Muda sebesar ${rupiah(b.dibayar)} sudah kami terima.`,
    b.sisa ? `Sisa tagihan: ${rupiah(b.sisa)}. E-ticket kami kirim setelah lunas.` : 'Status: LUNAS.',
    'Terima kasih 🙏',
  ])
})
</script>

<template>
  <ResponsiveSheet
    v-model:open="buka"
    :title="bukti?.sisa ? 'DP diterima' : 'Lunas'"
    :description="bukti?.nama"
  >
    <dl
      v-if="bukti"
      class="grid grid-cols-2 gap-y-1.5 text-sm"
    >
      <dt class="text-muted">
        Diterima
      </dt>
      <dd class="text-right text-base font-semibold text-highlighted num">
        {{ rupiah(bukti.dibayar) }}
      </dd>
      <dt class="text-muted">
        Sisa tagihan
      </dt>
      <dd class="text-right font-semibold num">
        {{ rupiah(bukti.sisa) }}
      </dd>
    </dl>
    <template #footer>
      <UButton
        v-if="wa"
        :to="wa"
        target="_blank"
        color="success"
        icon="i-lucide-message-circle"
        class="min-h-12 justify-center"
        @click="emit('tutup')"
      >
        Kirim WhatsApp
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        class="min-h-12 justify-center"
        @click="emit('tutup')"
      >
        Selesai
      </UButton>
    </template>
  </ResponsiveSheet>
</template>
