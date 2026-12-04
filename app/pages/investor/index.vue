<!--
  Management Compass › Laba Rugi (Nov 2026: Ringkasan + Laporan Laba Rugi merged).
  Exactly Analytics › Laba Rugi, nothing added (owner): the shared
  LabaRugiLaporan component. The monthly accounting PDFs were dropped (owner).
  No Refresh here: Analytics refreshes the report. No depresiasi or EBIT here
  (owner, Nov 2026).
-->
<script setup lang="ts">
import { useInvestorIzin } from '~/composables/useInvestor'

definePageMeta({ access: ['investor'] })

const izin = useInvestorIzin()
const me = useMe()
const bolehLihat = computed(() => izin.lihat('labarugi'))

// This is the Management Compass landing page. A role without Laba Rugi (owner, 5 Dec 2026)
// is not shown a lock: it goes straight to the first page it may open (`awal` keeps
// the "Pasang aplikasi" banner on that first page).
const halamanAwal = computed(() => LAYAR_INVESTOR.find(l => l.to !== '/investor' && (!l.boleh || (!!me.value && l.boleh(me.value))))?.to ?? null)
const pindah = computed(() => izin.siap.value && !bolehLihat.value && !!halamanAwal.value)
watch(pindah, (v) => {
  if (v) void navigateTo({ path: halamanAwal.value!, query: { awal: '1' } }, { replace: true })
}, { immediate: true })
/** Refresh lives in Analytics only (owner, 28 Nov 2026): this page reads what Analytics refreshed. */
const bolehRefresh = false
const lap = useTemplateRef('lap')
</script>

<template>
  <AppPage
    title="Laba Rugi"
    description="Omset, dana keluar, dan EBITDA dari laporan Laba Rugi ESB"
  >
    <template
      v-if="izin.siap.value && bolehLihat"
      #actions
    >
      <UButton
        label="Unduh CSV"
        icon="i-lucide-download"
        color="neutral"
        variant="outline"
        size="lg"
        :disabled="!lap?.adaData || !lap?.rentang.length"
        @click="lap?.unduhCsv()"
      />
    </template>

    <AppPasang class="print:hidden" />
    <!-- until the role is known, or while moving on to the first page it may open -->
    <USkeleton
      v-if="!izin.siap.value || pindah"
      class="h-40 w-full rounded-panel"
    />
    <UAlert
      v-else-if="!bolehLihat"
      color="warning"
      variant="subtle"
      icon="i-lucide-lock"
      title="Halaman ini tidak boleh dibuka"
      description="Minta admin investor membuka akses Laba Rugi untukmu di Kelola Akses."
    />
    <template v-else>
      <LabaRugiLaporan
        ref="lap"
        kunci="investor-labarugi"
        :boleh-refresh="bolehRefresh"
        tanpa-depresiasi
      />
    </template>
  </AppPage>
</template>
