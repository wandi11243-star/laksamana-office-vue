<!--
  Two or three big choice buttons side by side (old .toggle-row: Sudah DP / Belum
  DP, Ya / Tidak). The chosen one is a canary tint with a deep-yellow edge. A radio group
  underneath, so keyboard and screen readers get the real semantics.
  `bisa-kosong`: a second click on the chosen option clears the answer.
-->
<script setup lang="ts" generic="T extends string | number | boolean">
const props = defineProps<{
  options: { value: T, label: string, icon?: string, disabled?: boolean }[]
  name: string
  /** A second click on the chosen option clears it again (Ya / Tidak answers can be undone). */
  bisaKosong?: boolean
}>()
const model = defineModel<T>()
/** A checked radio fires no change when clicked again, so the click clears it. */
function klik(v: T) {
  if (props.bisaKosong && model.value === v) model.value = undefined
}
</script>

<template>
  <div
    class="grid auto-cols-fr grid-flow-col gap-2.5"
    role="radiogroup"
  >
    <label
      v-for="o in options"
      :key="String(o.value)"
      class="flex min-h-11 items-center justify-center gap-1.5 rounded-field border-[1.5px] px-3 py-2.5 text-sm font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-primary"
      :class="[
        model === o.value
          ? 'border-gold bg-gold-soft text-highlighted'
          : 'border-default bg-default text-muted',
        o.disabled ? 'cursor-not-allowed opacity-50' : ['cursor-pointer', model !== o.value && 'hover:border-accented'],
      ]"
    >
      <input
        v-model="model"
        type="radio"
        :name="name"
        :value="o.value"
        :disabled="o.disabled"
        class="sr-only"
        @click="klik(o.value)"
      >
      <UIcon
        v-if="o.icon"
        :name="o.icon"
        class="size-4"
      />
      {{ o.label }}
    </label>
  </div>
</template>
