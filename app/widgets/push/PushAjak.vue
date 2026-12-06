<script setup lang="ts">
/**
 * Banner that asks a phone user to turn on notifications — on Beranda only
 * (owner, Dec 2026: "not inside Task Management, right on the home page"),
 * since one subscription carries every module's pushes: BD task & agenda,
 * Stock orders for Purchasing, orders waiting for a head's ACC.
 * iPhone and Android phones (desktop not yet). Hidden once active or dismissed
 * (30 days). An iPhone that has not installed the app is left to AppPasang,
 * which sits right above it: push only works from the home-screen app there.
 */
const { keadaan, sibuk, cek, aktifkan, iPhone } = usePush()
const toast = useToast()
const tutup = useCookie<string | null>('lm_push_tutup', { maxAge: 60 * 60 * 24 * 30 })
const tampil = computed(() => !tutup.value && (keadaan.value === 'mati' || keadaan.value === 'ditolak'))

onMounted(() => {
  if (iPhone() || /android/i.test(navigator.userAgent)) cek().catch(() => {})
})

async function nyalakan() {
  try {
    await aktifkan()
    if (keadaan.value === 'aktif') toast.add({ title: 'Notifikasi aktif di perangkat ini', color: 'success', icon: 'i-lucide-bell-ring' })
  }
  catch (e) {
    toast.add({ title: 'Gagal mengaktifkan notifikasi', description: String((e as Error)?.message || e), color: 'error' })
  }
}
</script>

<template>
  <UAlert
    v-if="tampil"
    color="info"
    variant="subtle"
    icon="i-lucide-bell"
    class="mb-4"
    :title="keadaan === 'ditolak' ? 'Notifikasi diblokir' : 'Aktifkan notifikasi di HP ini'"
    :description="keadaan === 'ditolak'
      ? (iPhone() ? 'Izinkan lagi lewat Pengaturan iPhone → Notifikasi → Laksamana Office.' : 'Izinkan lagi lewat ikon gembok di samping alamat → Notifikasi, atau Setelan HP → Aplikasi → Laksamana Office → Notifikasi.')
      : 'Order Stock, approval, task dan agenda yang menyangkut kamu akan muncul sebagai notifikasi. Tekan notifikasinya, halamannya langsung terbuka.'"
    :actions="keadaan === 'mati' ? [{ label: 'Aktifkan', icon: 'i-lucide-bell-ring', color: 'primary', loading: sibuk, onClick: nyalakan }] : []"
    close
    @update:open="(v: boolean) => { if (!v) tutup = '1' }"
  />
</template>
