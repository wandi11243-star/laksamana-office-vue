<!--
  App shell, laid out like the old Office (DESIGN.md › Shell):
  a 248px sidebar on the left and a top bar over the content; the hamburger
  collapses the sidebar to an icon rail. Beranda (`/`) has no sidebar on
  desktop — its launcher grid already lists every module. Below lg the sidebar
  gives way to a bottom bar (AppNavBawah). Inside a module with its own chrome
  (utils/modul-shell.ts) the top bar carries the module's search, "+" pill
  and bell.
-->
<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'

const route = useRoute()
const router = useRouter()
const { key, shell } = useModulShell()

const desktop = useMediaQuery('(min-width: 1024px)')
const sembunyi = ref(false)
const aktivitasKonten = useState('konten-api-pending', () => ({ baca: 0, tulis: 0 }))
const { isLoading: pindahHalaman } = useLoadingIndicator()
// Every module shows the page-change pill (owner request, Nov 2026);
// Konten also shows its own read/write activity.
const statusKonten = computed(() => {
  if (pindahHalaman.value) return 'Membuka halaman...'
  if (key.value !== 'konten') return ''
  if (aktivitasKonten.value.tulis) return 'Memproses perubahan...'
  return aktivitasKonten.value.baca ? 'Memuat data...' : ''
})

// Beranda (the launcher) drops the sidebar on desktop: the page already lists
// every module the viewer holds, so the extra column only repeats it. Module
// screens keep the sidebar exactly as before.
const beranda = computed(() => route.path === '/')

const q = ref('')
watch(() => route.query.q, (v) => {
  q.value = typeof v === 'string' ? v : ''
}, { immediate: true })
function cari() {
  const c = shell.value?.cari
  if (!c) return
  router.push({ path: c.to, query: q.value.trim() ? { q: q.value.trim() } : {} })
}

// Live search for shells that ask for it (Help): the old page searched as you
// typed with a 180 ms debounce, updating the results in place.
let tundaCari: ReturnType<typeof setTimeout> | null = null
watch(q, (v) => {
  const c = shell.value?.cari
  if (!c?.realtime) return
  const kata = v.trim()
  if (route.path === c.to && String(route.query.q ?? '') === kata) return
  if (tundaCari) clearTimeout(tundaCari)
  tundaCari = setTimeout(() => {
    router.replace({ path: c.to, query: kata ? { q: kata } : {} })
  }, 180)
})
onBeforeUnmount(() => {
  if (tundaCari) clearTimeout(tundaCari)
})
</script>

<template>
  <div
    class="min-h-dvh transition-[grid-template-columns] duration-200 lg:grid print:block"
    :class="beranda ? 'lg:grid-cols-[1fr]' : sembunyi ? 'lg:grid-cols-[76px_1fr]' : 'lg:grid-cols-[248px_1fr]'"
  >
    <aside
      v-if="desktop && !beranda"
      class="sticky top-0 h-dvh overflow-hidden bg-shell print:hidden"
    >
      <AppSidebar
        :key="key"
        :mini="sembunyi"
      />
    </aside>

    <div class="min-w-0">
      <!-- Beranda draws its own brand header (BerandaKop), so the bar is skipped there. -->
      <header
        v-if="!beranda"
        class="sticky top-0 z-10 flex print:hidden items-center gap-2.5 bg-muted/90 px-3 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] backdrop-blur-sm lg:gap-3 lg:px-8 lg:pb-3 lg:pt-4"
      >
        <NuxtLink
          to="/"
          class="grid size-11 shrink-0 place-items-center rounded-field lg:hidden"
          aria-label="Kembali ke Beranda Office"
        >
          <img
            src="/app-icon.png"
            alt=""
            class="size-8"
          >
        </NuxtLink>
        <UButton
          icon="i-lucide-menu"
          color="neutral"
          variant="ghost"
          size="lg"
          class="hidden lg:inline-flex"
          aria-label="Tampilkan atau sembunyikan menu"
          @click="sembunyi = !sembunyi"
        />

        <form
          v-if="shell?.cari"
          class="min-w-0 max-w-[520px] flex-1"
          role="search"
          @submit.prevent="cari"
        >
          <UInput
            v-model="q"
            type="search"
            icon="i-lucide-search"
            :placeholder="shell.cari.placeholder"
            size="lg"
            class="w-full"
            :ui="{ base: 'rounded-field bg-shell ring-0 focus:bg-default focus:ring-1' }"
          />
        </form>
        <div class="flex-1" />
        <AppTopAksi :key="key" />
      </header>

      <div
        v-if="statusKonten"
        role="status"
        aria-live="polite"
        class="fixed inset-x-0 bottom-24 pointer-events-none z-[100] flex justify-center px-4 print:hidden lg:bottom-6 lg:ps-64"
      >
        <div class="flex items-center gap-2 rounded-full bg-inverted px-4 py-2 text-sm text-inverted shadow-panel">
          <UIcon
            name="i-lucide-loader-circle"
            class="size-4 shrink-0 animate-spin motion-reduce:animate-none"
          />
          {{ statusKonten }}
        </div>
      </div>
      <main
        :aria-busy="!!statusKonten"
        :inert="key === 'konten' && (pindahHalaman || aktivitasKonten.tulis > 0)"
        class="px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5 lg:px-8 lg:pb-12 lg:pt-4 2xl:px-10"
        :class="{ 'modul-cashier': route.path.startsWith('/cashier') || route.path.startsWith('/finance/omset') }"
      >
        <AppHrisBanner
          v-if="key === 'hr' || (key === 'jadwal' && route.path !== '/jadwal/pengaturan')"
          :modul="key === 'hr' ? 'hr' : 'jadwal'"
          class="mb-5"
        />
        <AppTabKelompok />
        <slot />
      </main>
    </div>

    <AppNavBawah
      v-if="!desktop"
      :key="key"
      class="print:hidden"
    />
  </div>
</template>
