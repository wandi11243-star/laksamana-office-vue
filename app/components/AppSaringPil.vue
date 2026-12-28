<!--
  One filter as a small pill that opens its choices (28 Dec 2026, the user: the filters "terlalu banyak makan
  tempat", like a shop's filter bar instead). It is as wide as its words: the filter's name while nothing is
  chosen, the chosen choice in gold once something is. The first item (or `kosong`) means "no filter"; picking it
  clears the pill. Put several in one wrapping row, after the search:
    <AppSaringPil v-model="fSource" label="Source" :items="opsiSource" />
  On a phone wrap the row in `flex-nowrap overflow-x-auto` so the pills scroll sideways on one line.
-->
<script setup lang="ts">
const props = defineProps<{
  /** The filter's name, shown while nothing is chosen. */
  label: string
  items: { value: string, label: string }[]
  /** The value meaning "no filter"; default the first item's. */
  kosong?: string
}>()
const model = defineModel<string>({ required: true })

const nilaiKosong = computed(() => props.kosong ?? props.items[0]?.value ?? '')
const aktif = computed(() => model.value !== nilaiKosong.value)
// A sub-choice is listed as "↳ tahap X"; the pill shows just its words.
const dipilih = computed(() => (props.items.find(i => i.value === model.value)?.label ?? model.value).replace(/^↳\s*/, ''))
</script>

<template>
  <USelect
    v-model="model"
    :items="items"
    variant="none"
    size="sm"
    :aria-label="label"
    class="shrink-0"
    :ui="{
      base: [
        'h-8 max-w-64 rounded-full border px-3 text-[13px] transition-colors',
        aktif ? 'border-gold bg-gold-soft font-semibold text-gold-deep' : 'border-default bg-default text-default hover:border-accented',
      ].join(' '),
      trailingIcon: aktif ? 'text-gold-deep' : 'text-muted',
      content: 'min-w-60',
    }"
  >
    <span class="block truncate">{{ aktif ? dipilih : label }}</span>
  </USelect>
</template>
