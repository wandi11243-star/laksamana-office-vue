<!--
  A task's priority on its card or row. Tap it to change the priority right
  there, without opening the form; it shows at once and saves behind.
-->
<script setup lang="ts">
import type { BdTask } from '~/composables/useBd'
import { bdLangsung, tambalLangsung } from '~/composables/useBd'
import { PRIORITAS } from '~/utils/bd-rumus'
import { IKON_PRIO, WARNA_PRIO } from '~/utils/status-bd'

const props = defineProps<{ task: BdTask }>()
const kini = computed(() => (PRIORITAS.includes(props.task.priority) ? props.task.priority : 'Medium'))
const pilihan = computed(() => PRIORITAS.map(p => ({
  label: p,
  icon: IKON_PRIO[p],
  type: 'checkbox' as const,
  checked: p === kini.value,
  onSelect: () => ganti(p),
})))
function ganti(p: string) {
  if (p !== props.task.priority) void bdLangsung(() => tambalLangsung('tasks', props.task, { priority: p }))
}
</script>

<template>
  <UDropdownMenu :items="pilihan">
    <button
      type="button"
      draggable="false"
      class="inline-flex rounded-full focus-visible:outline-2 focus-visible:outline-primary"
      :title="`Prioritas ${kini} — ketuk untuk mengganti`"
      :aria-label="`Prioritas ${kini}, ganti`"
      data-prioritas
      @click.stop
      @keydown.stop
    >
      <AppStatus
        size="sm"
        :color="WARNA_PRIO[kini]"
        :icon="IKON_PRIO[kini]"
      >
        {{ kini }}
      </AppStatus>
    </button>
  </UDropdownMenu>
</template>
