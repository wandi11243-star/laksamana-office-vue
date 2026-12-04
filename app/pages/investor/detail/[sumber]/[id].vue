<!--
  Management Compass › Upcoming Event › Detail Lengkap (owner, 4 Dec 2026): the
  Radar detail document through /kompas/investor/agenda, opened by whoever has
  the `eventdetail` page (level 2 = with money figures). The API checks again.
-->
<script setup lang="ts">
import { useInvestorIzin } from '~/composables/useInvestor'

definePageMeta({ access: ['investor'] })

const izin = useInvestorIzin()
</script>

<template>
  <RadarDetailLengkap
    v-if="!izin.siap.value || izin.lihat('eventdetail')"
    asal="investor"
  />
  <AppPage
    v-else
    title="Detail Event"
  >
    <UAlert
      color="warning"
      variant="subtle"
      icon="i-lucide-lock"
      title="Belum ada akses detail event"
      description="Minta admin Management Compass membuka Detail event untuk peranmu di Kelola Akses."
    />
  </AppPage>
</template>
