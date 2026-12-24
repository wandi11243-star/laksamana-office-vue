<!-- Finance › Kas Kecil › Rekap Tiket Event: ticket money of every ticketed event. -->
<script setup lang="ts">
definePageMeta({ access: ['finance'] })
</script>

<template>
  <AppPage
    title="Rekap tiket event"
    description="Uang tiket per metode, kelas, dan tanggal terima"
  >
    <EventTiketRekap boleh-batal />
  </AppPage>
</template>
