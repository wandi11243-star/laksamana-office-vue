<!-- The body of AppSaring's panel: one section per filter, its choices as buttons (a dropdown when there are many). -->
<script setup lang="ts">
import type { SaringItem } from '~/components/AppSaring.vue'

defineProps<{ saring: SaringItem[], pilihan: Record<string, string>, maksTombol: number }>()
const emit = defineEmits<{ pilih: [key: string, v: string] }>()
</script>

<template>
  <div class="divide-y divide-default">
    <section
      v-for="s in saring"
      :key="s.key"
      class="py-4 first:pt-0 last:pb-0"
    >
      <h3 class="mb-2 text-sm font-semibold text-highlighted">
        {{ s.label }}
      </h3>
      <div
        v-if="s.items.length <= maksTombol"
        class="flex flex-wrap gap-1.5"
        role="group"
        :aria-label="s.label"
      >
        <button
          v-for="i in s.items"
          :key="i.value"
          type="button"
          class="rounded-field border px-3 py-1.5 text-left text-[13px] font-semibold transition-[color,background-color,border-color,transform] duration-150 ease-laks active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-primary"
          :class="pilihan[s.key] === i.value
            ? 'border-gold bg-gold-soft text-gold-deep'
            : 'border-default bg-muted text-muted hover:border-accented hover:text-highlighted'"
          :aria-pressed="pilihan[s.key] === i.value"
          @click="emit('pilih', s.key, i.value)"
        >
          {{ i.label }}
        </button>
      </div>
      <USelect
        v-else
        :model-value="pilihan[s.key]"
        :items="s.items"
        :aria-label="s.label"
        class="w-full"
        @update:model-value="emit('pilih', s.key, $event)"
      />
    </section>
  </div>
</template>
