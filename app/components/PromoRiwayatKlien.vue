<!--
  On a client's card (Database Klien): the promos and vouchers redeemed with this phone number. Read from Promo &
  Voucher, never copied here. Stays out of the way when there is nothing to show or the server has no such module.
-->
<script setup lang="ts">
import { tglPromo } from '~/utils/promo-voucher'

const props = defineProps<{ hp: string }>()

type Baris = { w: string, nama: string, kode: string, potong: number, sub: number }
const rows = shallowRef<Baris[]>([])
watch(() => props.hp, async (hp) => {
  rows.value = []
  if (hp.replace(/\D/g, '').length < 10) return
  try {
    const { data } = await useApi(true)<Envelope<Baris[]>>('/promo/riwayat-klien', { query: { hp } })
    if (hp === props.hp) rows.value = data
  }
  catch {
    // no access or no such module on this server: the card simply has no voucher section
  }
}, { immediate: true })
</script>

<template>
  <AppPanel
    v-if="rows.length"
    title="Promo & voucher dipakai"
    icon="i-lucide-ticket-percent"
    :count="rows.length"
    class="last:mb-0"
  >
    <ul class="divide-y divide-default">
      <li
        v-for="(x, i) in rows"
        :key="i"
        class="flex items-start justify-between gap-3 py-2 text-sm"
      >
        <span class="min-w-0">
          <b class="block truncate">{{ x.nama }}</b>
          <span class="text-xs text-muted">{{ tglPromo(x.w) }} · {{ x.kode }}{{ x.sub ? ` · bill ${rupiah(x.sub)}` : '' }}</span>
        </span>
        <span class="num shrink-0 font-semibold">{{ x.potong ? rupiah(x.potong) : 'Gratis' }}</span>
      </li>
    </ul>
  </AppPanel>
</template>
