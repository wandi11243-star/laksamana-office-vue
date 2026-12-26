<!--
  AppChips for several answers at once (Acara rutin: Bukber + Gathering akhir tahun). Same look as
  AppChips: chosen = border-gold bg-gold-soft text-gold-deep, with a check so the choice is not told
  by colour alone. Values outside `options` that are already in the model stay visible and chosen,
  so text from an import is never dropped by opening the form.
-->
<script setup lang="ts">
const props = defineProps<{ options: string[] }>()
const model = defineModel<string[]>({ default: () => [] })

const semua = computed(() => [...props.options, ...model.value.filter(v => !props.options.some(o => o.toLowerCase() === v.toLowerCase()))])
const dipilih = (o: string) => model.value.some(v => v.toLowerCase() === o.toLowerCase())
function balik(o: string) {
  model.value = dipilih(o) ? model.value.filter(v => v.toLowerCase() !== o.toLowerCase()) : [...model.value, o]
}
</script>

<template>
  <div
    class="flex flex-wrap items-center gap-1.5"
    role="group"
  >
    <button
      v-for="o in semua"
      :key="o"
      type="button"
      class="chip-btn inline-flex items-center gap-1 rounded-field border px-3 py-1.5 text-[13px] font-semibold transition-[color,background-color,border-color,transform] duration-150 ease-laks active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-primary"
      :class="dipilih(o)
        ? 'border-gold bg-gold-soft text-gold-deep'
        : 'border-default bg-muted text-muted hover:border-accented hover:text-highlighted'"
      :aria-pressed="dipilih(o)"
      @click="balik(o)"
    >
      <UIcon
        v-if="dipilih(o)"
        name="i-lucide-check"
        class="size-3.5"
      />
      {{ o }}
    </button>
    <slot />
  </div>
</template>
