<!--
  Quantity field: "1.250,5" while typing (owner request, Dec 2026), with the
  parent receiving the bare number string ("1250.5", or "" when emptied). Money
  uses AppNominal. `desimal` = digits after the comma (0 = whole numbers);
  `negatif` lets the number start with a minus.
    <AppAngka v-model="f.qty" :desimal="3" class="w-full" />
  Every other attribute (size, class, placeholder, disabled, :ui) and listener
  passes through to the UInput.
-->
<script setup lang="ts">
import { bacaKetik, tulisAngka } from '~/utils/angka'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{ modelValue?: string | number | null, desimal?: number, negatif?: boolean }>(), { desimal: 2 })
const emit = defineEmits<{ 'update:modelValue': [string] }>()

const teks = ref(tulisAngka(props.modelValue, props.desimal))
// Follow the parent, but never rewrite an unfinished "12," it already agrees with.
watch(() => props.modelValue, (v) => {
  const punyaSaya = bacaKetik(teks.value, teks.value, props.desimal, props.negatif).nilai
  // an emptied box stays empty when the parent turns "" into the number 0
  const sama = punyaSaya === ''
    ? String(v ?? '') === '' || v === 0
    : Number(v) === Number(punyaSaya) && String(v ?? '') !== ''
  if (!sama) teks.value = tulisAngka(v, props.desimal)
})

async function ketik(v: unknown) {
  const mentah = String(v ?? '')
  const hasil = bacaKetik(mentah, teks.value, props.desimal, props.negatif)
  // Through the raw text first, so the box is redrawn even when the formatted
  // text did not change (a letter typed into "12").
  teks.value = mentah
  await nextTick()
  teks.value = hasil.teks
  emit('update:modelValue', hasil.nilai)
}
</script>

<template>
  <UInput
    v-bind="$attrs"
    :model-value="teks"
    :inputmode="negatif ? 'text' : 'decimal'"
    autocomplete="off"
    @update:model-value="ketik"
  />
</template>
