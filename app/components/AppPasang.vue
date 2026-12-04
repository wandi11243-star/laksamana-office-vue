<!--
  "Pasang aplikasi" (owner, 4 Dec 2026). Banner: on the dashboard only (Beranda,
  Management Compass › Laba Rugi), on a phone (Android / iPhone) that has not
  installed the app yet — opened from the installed app it is gone; "Nanti"
  hides it for 30 days. Button (`tombol`): a
  plain button for Profil. Android: the system install dialog. iPhone, or an
  Android browser without the dialog: the steps, in a sheet.
-->
<script setup lang="ts">
const props = withDefaults(defineProps<{ tombol?: boolean }>(), { tombol: false })

const { iPhone, android, terpasang, bisaLangsung, pasang } = usePasangApp()
const nama = diDomainInvestor() ? 'Management Compass' : 'Laksamana Office'
const toast = useToast()
const bukaLangkah = ref(false)

const KUNCI = 'lm-pasang-nanti'
const nanti = ref(false)
onMounted(() => {
  try {
    nanti.value = Date.now() < Number(localStorage.getItem(KUNCI) || 0)
  }
  catch {
    // storage blocked: just show it
  }
})
function tunda() {
  nanti.value = true
  try {
    localStorage.setItem(KUNCI, String(Date.now() + 30 * 86400_000))
  }
  catch {
    // storage blocked: hidden for this visit only
  }
}

// banner: phones only, and never inside the installed app
const tampil = computed(() => props.tombol || ((iPhone || android) && !terpasang.value && !nanti.value))

async function klik() {
  if (!bisaLangsung.value) {
    bukaLangkah.value = true
    return
  }
  try {
    const ok = await pasang()
    if (ok === null) bukaLangkah.value = true
    else if (ok) toast.add({ title: `${nama} dipasang`, description: 'Buka dari ikonnya di layar utama.', color: 'success' })
  }
  catch {
    bukaLangkah.value = true
  }
}
</script>

<template>
  <template v-if="tampil">
    <UButton
      v-if="tombol"
      :label="terpasang ? 'Sudah terpasang di perangkat ini' : 'Pasang aplikasi'"
      icon="i-lucide-smartphone"
      :disabled="terpasang"
      class="min-h-11"
      @click="klik"
    />
    <UAlert
      v-else
      color="neutral"
      variant="subtle"
      icon="i-lucide-smartphone"
      class="mb-4"
      :title="`Pasang ${nama} di HP`"
      description="Buka langsung dari layar utama seperti aplikasi, tanpa Play Store atau App Store."
      :actions="[
        { label: 'Pasang aplikasi', icon: 'i-lucide-download', color: 'primary', onClick: klik },
        { label: 'Nanti', color: 'neutral', variant: 'ghost', onClick: tunda },
      ]"
    />
  </template>

  <ResponsiveSheet
    v-model:open="bukaLangkah"
    :title="`Pasang ${nama}`"
    :description="iPhone ? 'Di iPhone dan iPad, lewat Safari.' : 'Lewat menu peramban.'"
  >
    <ol
      v-if="iPhone"
      class="list-decimal space-y-3 pl-5 text-base"
    >
      <li>Buka halaman ini di <b>Safari</b> (di Chrome iPhone juga bisa, lewat tombol Bagikan di kanan atas).</li>
      <li>
        Tekan tombol <b>Bagikan</b> <UIcon
          name="i-lucide-share"
          class="inline size-4 align-[-2px]"
        /> di bagian bawah layar.
      </li>
      <li>
        Gulir ke bawah, pilih <b>Tambahkan ke Layar Utama</b> <UIcon
          name="i-lucide-square-plus"
          class="inline size-4 align-[-2px]"
        />.
      </li>
      <li>Tekan <b>Tambah</b> di kanan atas. Ikon {{ nama }} muncul di layar utama.</li>
    </ol>
    <ol
      v-else
      class="list-decimal space-y-3 pl-5 text-base"
    >
      <li>Buka halaman ini di <b>Chrome</b>.</li>
      <li>Tekan menu <b>⋮</b> di kanan atas.</li>
      <li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</li>
      <li>Tekan <b>Instal</b>. Ikon {{ nama }} muncul di layar utama.</li>
    </ol>
    <p class="mt-4 text-sm text-muted">
      Setelah terpasang, buka {{ nama }} dari ikon itu. Login cukup sekali.
    </p>
  </ResponsiveSheet>
</template>
