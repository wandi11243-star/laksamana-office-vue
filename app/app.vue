<template>
  <UApp :toaster="{ position: 'top-center', max: 3 }">
    <NuxtPwaManifest />
    <NuxtLoadingIndicator
      color="var(--color-gold)"
      :height="3"
    />
    <AppModeUji />
    <AppProses />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
