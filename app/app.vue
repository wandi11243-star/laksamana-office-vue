<script setup lang="ts">
// Explicit import: a long-running dev server does not always pick up a newly added component.
import AppKonfirm from '~/components/AppKonfirm.vue'

// management.laksamanamuda.id (Dec 2026): its own name in the tab and on the
// home screen, and its own manifest (public/management.webmanifest) so the
// installed app is "Management Compass" and opens on /investor.
const management = diDomainInvestor()
if (management) {
  useHead({
    title: 'Management Compass',
    meta: [{ name: 'apple-mobile-web-app-title', content: 'Management' }],
    link: [{ rel: 'manifest', href: '/management.webmanifest' }],
  })
}
else {
  useHead({ meta: [{ name: 'apple-mobile-web-app-title', content: 'Office' }] })
}
</script>

<template>
  <UApp :toaster="{ position: 'top-center', max: 3 }">
    <NuxtPwaManifest v-if="!management" />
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
