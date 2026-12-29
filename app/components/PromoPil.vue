<!-- A row of choice pills; several may be on at once, so the caller says which and handles the click. -->
<script setup lang="ts" generic="T extends string | number">
defineProps<{ options: { value: T, label: string }[], aktif: (v: T) => boolean }>()
defineEmits<{ pilih: [value: T] }>()
</script>

<template>
  <div class="flex flex-wrap gap-1.5">
    <UButton
      v-for="o in options"
      :key="o.value"
      size="sm"
      class="min-h-11 normal-case lg:min-h-8"
      :color="aktif(o.value) ? 'primary' : 'neutral'"
      :variant="aktif(o.value) ? 'solid' : 'outline'"
      :aria-pressed="aktif(o.value)"
      @click="$emit('pilih', o.value)"
    >
      {{ o.label }}
    </UButton>
  </div>
</template>
