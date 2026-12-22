<!--
  Database Klien inside the Office: the owner's CRM prototype (public/database-klien/app.html, one
  self-contained file) in a frame, one frame for every screen. Nothing here reads or writes the
  API: sample data, kept in this browser's IndexedDB. Superadmin only (MODUL[].boleh, checked in
  auth.global.ts).

  Its screens are this module's sidebar (utils/layar/klien.ts); the file's own sidebar is off. The
  two keep each other in step with messages, same origin only:
    to the frame    klien:buka      open this screen (a click in the sidebar, Back)
    from the frame  klien:halaman   this screen is open; `diminta` when it answers klien:buka
    from the frame  klien:menu      the screens its current role may open, with their red counts
-->
<script setup lang="ts">
import type { BarisMenuKlien } from '~/composables/useKlien'

// One key for every screen: the default key follows the parameter, so each click in the sidebar
// would rebuild this page and load the frame again.
definePageMeta({ key: 'klien' })

const route = useRoute()
const router = useRouter()
const menu = useMenuKlien()
const bingkai = useTemplateRef<HTMLIFrameElement>('bingkai')

const layar = computed(() => LAYAR_KLIEN.find(l => l.to === route.path) ?? LAYAR_KLIEN[0]!)
const awal = `/database-klien/app.html#${layar.value.key}`
/** The screen the frame shows, or was last asked to show. */
let terbuka = layar.value.key

watch(layar, (l) => {
  if (l.key === terbuka) return
  terbuka = l.key
  bingkai.value?.contentWindow?.postMessage({ type: 'klien:buka', halaman: l.key }, location.origin)
})

function dengar(e: MessageEvent) {
  if (e.origin !== location.origin || !bingkai.value || e.source !== bingkai.value.contentWindow) return
  const data = e.data as { type?: unknown, menu?: BarisMenuKlien[], halaman?: unknown, diminta?: unknown } | null
  if (data?.type === 'klien:menu') {
    menu.value = data.menu ?? null
    return
  }
  if (data?.type !== 'klien:halaman') return
  const jawaban = data.diminta !== undefined
  // The answer to an older click, or the user is already leaving the module: not ours to follow.
  if ((jawaban && data.diminta !== terbuka) || router.currentRoute.value.path.split('/')[1] !== 'klien') return
  const l = LAYAR_KLIEN.find(x => x.key === data.halaman)
  if (!l) return
  terbuka = l.key
  if (l.to === route.path) return
  // Asked for one screen and got another: its role may not open that one. Replace, or Back would
  // ask for it again and never get past it.
  void (jawaban ? router.replace(l.to) : router.push(l.to))
}

onMounted(() => window.addEventListener('message', dengar))
onBeforeUnmount(() => window.removeEventListener('message', dengar))

useHead({ title: computed(() => `${layar.value.label} · Database Klien`) })
</script>

<!--
  Edge to edge: the negative margins cancel the layout's padding, so the page scrolls inside the
  frame only. Height = the screen minus the top bar (and, on a phone, the bottom menu).
-->
<template>
  <div class="-mx-4 -mb-[calc(6rem+env(safe-area-inset-bottom))] -mt-5 lg:-mx-8 lg:-mb-12 lg:-mt-4 2xl:-mx-10">
    <iframe
      ref="bingkai"
      :src="awal"
      title="Database Klien"
      class="block h-[calc(100dvh-7.375rem-max(0.625rem,env(safe-area-inset-top))-env(safe-area-inset-bottom))] w-full border-0 lg:h-[calc(100dvh-4rem)]"
    />
  </div>
</template>
