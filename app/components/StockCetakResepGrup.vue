<!-- Group bar of the printed recipe sheet (the spreadsheet's "BASE (PRODUCTION BASE)" row). -->
<script setup lang="ts">
defineProps<{ label: string }>()
</script>

<template>
  <div class="rounded-[3px] bg-gold px-3 py-1 text-center font-bold uppercase tracking-wide text-white">
    {{ label }}
  </div>
</template>
