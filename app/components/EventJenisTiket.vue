<!--
  Whether an order is the ticket alone or comes with food/drink, so the floor
  team knows what to serve. Both cases are written out.
-->
<script setup lang="ts">
defineProps<{ ticketOnly: boolean, size?: 'sm' | 'md' | 'lg' }>()
</script>

<template>
  <AppStatus
    :color="ticketOnly ? 'warning' : 'neutral'"
    :icon="ticketOnly ? 'i-lucide-ticket' : 'i-lucide-utensils'"
    :size="size ?? 'md'"
  >
    {{ ticketOnly ? 'Ticket Only' : 'Dengan F&B' }}
  </AppStatus>
</template>
