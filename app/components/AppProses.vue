<!--
  The one "busy" screen of Office (owner request, Nov 2026): the boot splash
  (spa-loading-template.html) — icon, sliding bar, a line of text — over a
  blurred page, so the page stays visible behind it. Shown for:
    - a page change that takes a while (useLoadingIndicator),
    - writes still running (useProses),
    - Konten writes (konten-api-pending).
  Waits 300 ms first, so quick work never flashes it.
-->
<script setup lang="ts">
const { daftar } = useProses()
const { isLoading: pindahHalaman } = useLoadingIndicator()
const kontenAktif = useState('konten-api-pending', () => ({ baca: 0, tulis: 0 }))
const route = useRoute()

// Stock: the data of a screen loads AFTER the page change, which left the page
// empty for a moment (owner, Dec 2026). Reads right after opening a Stock screen
// show the busy screen too; background refreshes later do not (no flashing).
const barusPindah = ref(false)
let jendela: ReturnType<typeof setTimeout> | undefined
watch(() => route.path, (p) => {
  clearTimeout(jendela)
  barusPindah.value = p.startsWith('/stock')
  if (barusPindah.value) jendela = setTimeout(() => (barusPindah.value = false), 15_000)
}, { immediate: true })
watch(() => kontenAktif.value.baca, (n) => {
  if (n === 0) barusPindah.value = false
})
onBeforeUnmount(() => clearTimeout(jendela))

const teks = computed(() => {
  const proses = daftar.value[daftar.value.length - 1]
  // A load names itself ("Memuat …"); a write reads "Memproses… <what>".
  if (proses) return `${/^Memuat/.test(proses.teks) ? '' : 'Memproses… '}${proses.teks}${daftar.value.length > 1 ? ` (+${daftar.value.length - 1} lagi)` : ''}`
  if (kontenAktif.value.tulis) return 'Memproses perubahan…'
  if (barusPindah.value && route.path.startsWith('/stock') && kontenAktif.value.baca > 0) return 'Memuat data…'
  if (pindahHalaman.value) return 'Membuka halaman…'
  return ''
})

const tampil = ref(false)
let tunda: ReturnType<typeof setTimeout> | undefined
watch(teks, (t) => {
  clearTimeout(tunda)
  if (!t) {
    tampil.value = false
    return
  }
  if (!tampil.value) {
    tunda = setTimeout(() => {
      tampil.value = true
    }, 300)
  }
})
onBeforeUnmount(() => clearTimeout(tunda))
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="opacity-0"
    >
      <div
        v-if="tampil && teks"
        role="status"
        aria-live="polite"
        class="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-3.5 bg-default/40 backdrop-blur-sm print:hidden"
      >
        <img
          src="/icon-192.png"
          alt=""
          width="72"
          height="72"
          class="rounded-[24%] shadow-panel"
        >
        <div
          class="muat-bar"
          aria-hidden="true"
        />
        <p class="max-w-xs px-4 text-center text-[13px] text-muted">
          {{ teks }}
        </p>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.muat-bar {
  position: relative;
  width: 64px;
  height: 3px;
  overflow: hidden;
  border-radius: 9999px;
  background-color: var(--ui-border-accented);
}
.muat-bar::after {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: -50%;
  width: 50%;
  border-radius: 9999px;
  background-color: var(--ui-text-muted);
  animation: muat-geser 1.2s ease-in-out infinite;
}
@keyframes muat-geser {
  0% { left: -50%; }
  100% { left: 100%; }
}
@media (prefers-reduced-motion: reduce) {
  .muat-bar::after {
    animation: none;
    left: 25%;
  }
}
</style>
