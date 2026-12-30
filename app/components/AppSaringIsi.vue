<!--
  The body of AppSaring's panel: one section per filter, its choices as buttons (a dropdown when there are many).
  `ringkas` (owner, 29 Dec 2026: the list needed too much scrolling) shrinks it: the dropdowns come first, two to a
  row, then the short filters as small buttons.
-->
<script setup lang="ts">
import type { SaringItem } from '~/components/AppSaring.vue'

const props = defineProps<{ saring: SaringItem[], pilihan: Record<string, string>, maksTombol: number, ringkas?: boolean }>()
const emit = defineEmits<{ pilih: [key: string, v: string] }>()

const panjang = (s: SaringItem) => s.items.length > props.maksTombol
const urut = computed(() => (props.ringkas
  ? [...props.saring].sort((a, b) => Number(panjang(b)) - Number(panjang(a)))
  : props.saring))
</script>

<template>
  <div :class="ringkas ? 'grid grid-cols-2 gap-x-3 gap-y-2.5' : 'divide-y divide-default'">
    <section
      v-for="s in urut"
      :key="s.key"
      :class="ringkas ? ['min-w-0', !panjang(s) && 'col-span-2'] : 'py-4 first:pt-0 last:pb-0'"
    >
      <h3
        class="font-semibold text-highlighted"
        :class="ringkas ? 'mb-1 text-[13px]' : 'mb-2 text-sm'"
      >
        {{ s.label }}
      </h3>
      <div
        v-if="!panjang(s)"
        class="flex flex-wrap gap-1.5"
        role="group"
        :aria-label="s.label"
      >
        <button
          v-for="i in s.items"
          :key="i.value"
          type="button"
          class="rounded-field border text-left font-semibold transition-[color,background-color,border-color,transform] duration-150 ease-laks active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-primary"
          :class="[ringkas ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-[13px]', pilihan[s.key] === i.value
            ? 'border-gold bg-gold-soft text-gold-deep'
            : 'border-default bg-muted text-muted hover:border-accented hover:text-highlighted']"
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
        :size="ringkas ? 'sm' : 'md'"
        :aria-label="s.label"
        class="w-full"
        @update:model-value="emit('pilih', s.key, $event)"
      />
    </section>
  </div>
</template>
