<!--
  Old address redirect (Dec 2026): Daily Task left the menu (owner request) — it
  only held one-off tasks without a project, which My Task already shows. Old
  rows keep their `daily` flag; the file stays so a bookmark lands on My Task.
-->
<script setup lang="ts">
definePageMeta({ access: ['bd'] })

await navigateTo('/bd/mytask', { replace: true })
</script>

<template>
  <div />
</template>
