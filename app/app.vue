<script setup lang="ts">
// Explicit import: a long-running dev server does not always pick up a newly added component.
import AppKonfirm from '~/components/AppKonfirm.vue'
</script>

<template>
  <UApp :toaster="{ position: 'top-center', max: 3 }">
    <NuxtPwaManifest />
    <NuxtLoadingIndicator
      color="var(--color-gold)"
      :height="3"
    />
    <AppModeUji />
    <AppProses />
    <AppKonfirm />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
