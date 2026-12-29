<!-- How much of a program's quota is used: a bar with its words. -->
<script setup lang="ts">
import type { PromoProgram } from '~/utils/promo-voucher'

const props = defineProps<{ p: PromoProgram, ingat?: number }>()

const angkaId = (n: number) => n.toLocaleString('id-ID')
const isi = computed(() => {
  const { kuota, hitung } = props.p
  if (kuota.total) {
    const persen = Math.round((hitung.n / kuota.total) * 100)
    return { persen, teks: `${angkaId(hitung.n)} dari ${angkaId(kuota.total)} terpakai`, panas: 100 - persen <= (props.ingat ?? 20) }
  }
  if (kuota.hari) return { persen: (hitung.hariIni / kuota.hari) * 100, teks: `Hari ini ${angkaId(hitung.hariIni)} dari ${angkaId(kuota.hari)}`, panas: false }
  return { persen: null, teks: `${angkaId(hitung.n)} kali dipakai, tanpa batas`, panas: false }
})
</script>

<template>
  <div class="min-w-0 flex-1">
    <div
      v-if="isi.persen !== null"
      class="h-1.5 overflow-hidden rounded-full bg-shell"
      aria-hidden="true"
    >
      <div
        class="h-full rounded-full"
        :class="isi.panas ? 'bg-error' : 'bg-gold'"
        :style="{ width: `${Math.min(100, isi.persen)}%` }"
      />
    </div>
    <p class="mt-1 text-xs text-muted num">
      {{ isi.teks }}
    </p>
  </div>
</template>
