<script setup lang="ts">
/**
 * Banner that asks an iPhone user to turn on notifications, so review reminders
 * open the home-screen app straight at the task (links from WhatsApp always open Safari on iOS).
 * Shown on iPhone only for now (owner request, Nov 2026). Hidden once active or dismissed.
 */
const { keadaan, sibuk, cek, aktifkan, iPhone } = usePush()
const toast = useToast()
const tutup = useCookie<string | null>('lm_push_tutup', { maxAge: 60 * 60 * 24 * 30 })
const tampil = computed(() => !tutup.value && !!keadaan.value && keadaan.value !== 'aktif' && keadaan.value !== 'tidak-didukung')

onMounted(() => {
  if (iPhone()) cek().catch(() => {})
})

async function nyalakan() {
  try {
    await aktifkan()
    if (keadaan.value === 'aktif') toast.add({ title: 'Notifikasi aktif di iPhone ini', color: 'success', icon: 'i-lucide-bell-ring' })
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
    :title="keadaan === 'perlu-pasang' ? 'Buka dari aplikasi di layar utama' : keadaan === 'ditolak' ? 'Notifikasi diblokir' : 'Aktifkan notifikasi review'"
    :description="keadaan === 'perlu-pasang'
      ? 'Notifikasi hanya bisa di aplikasi Laksamana Office yang dipasang lewat Bagikan → Tambahkan ke Layar Utama. Buka dari ikon itu, lalu aktifkan di sini.'
      : keadaan === 'ditolak'
        ? 'Izinkan lagi lewat Pengaturan iPhone → Notifikasi → Laksamana Office.'
        : 'Task yang menunggu review kamu akan muncul sebagai notifikasi. Tekan notifikasinya, task langsung terbuka di aplikasi.'"
    :actions="keadaan === 'mati' ? [{ label: 'Aktifkan', icon: 'i-lucide-bell-ring', color: 'primary', loading: sibuk, onClick: nyalakan }] : []"
    close
    @update:open="(v: boolean) => { if (!v) tutup = '1' }"
  />
</template>
