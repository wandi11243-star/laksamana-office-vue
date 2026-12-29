<!--
  Database Klien › the period choice of Analitik and Analisa klien: "Bulan terakhir" (with 12 … 1 bulan beside it),
  "Per tahun" (with the year beside it, newest first) or "Semua waktu". The model is one string: '1'…'12',
  'semua' or 'YYYY' (utils/klien-periode.ts). Picking a segment again returns to the count or year chosen last.
-->
<script setup lang="ts">
import { PILIHAN_BULAN_MKT, bulanPeriodeMkt, tahunPeriodeMkt } from '~/utils/klien-periode'

const props = defineProps<{ tahun: string[] }>()
const model = defineModel<string>({ required: true })

const tahunTerakhir = ref(tahunPeriodeMkt(model.value) ? model.value : '')
const bulanTerakhir = ref(bulanPeriodeMkt(model.value) ? model.value : '12')
watch(model, (v) => {
  if (tahunPeriodeMkt(v)) tahunTerakhir.value = v
  if (bulanPeriodeMkt(v)) bulanTerakhir.value = v
})
const mode = computed({
  get: () => (tahunPeriodeMkt(model.value) ? 'tahun' : bulanPeriodeMkt(model.value) ? 'bulan' : 'semua'),
  set: (v: string) => {
    model.value = v === 'tahun' ? (tahunTerakhir.value || props.tahun[0] || '') : v === 'bulan' ? bulanTerakhir.value : v
  },
})
const opsiBulan = PILIHAN_BULAN_MKT.map(n => ({ value: n, label: `${n} bulan` }))
const opsiTahun = computed(() => {
  const ada = props.tahun.map(y => ({ value: y, label: `Tahun ${y}` }))
  // A year from an address that has no data yet still shows as chosen.
  if (tahunPeriodeMkt(model.value) && !props.tahun.includes(model.value)) ada.unshift({ value: model.value, label: `Tahun ${model.value}` })
  return ada
})
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <AppSeg
      v-model="mode"
      :options="[
        { value: 'bulan', label: 'Bulan terakhir' },
        { value: 'tahun', label: 'Per tahun' },
        { value: 'semua', label: 'Semua waktu' },
      ]"
      aria-label="Periode"
    />
    <USelect
      v-if="mode === 'bulan'"
      v-model="model"
      :items="opsiBulan"
      class="w-32"
      aria-label="Jumlah bulan"
    />
    <USelect
      v-else-if="mode === 'tahun'"
      v-model="model"
      :items="opsiTahun"
      class="w-36"
      aria-label="Tahun"
    />
  </div>
</template>
