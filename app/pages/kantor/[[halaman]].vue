<!--
  Kantor Virtual inside the Office: kantor.laksamanamuda.id in a frame, one frame for every tab.

  The tabs (Kantor, Karyawan, Jadwal …) are this module's sidebar (utils/layar/kantor.ts); Kantor
  hides its own menu when it is framed. One page component serves every /kantor/<halaman>, so
  moving between tabs only changes the frame's #hash and never reloads it.

  Who may open it: admin of any module (MODUL[].boleh, checked in auth.global.ts). Kantor checks the
  same rule itself, so the frame needs no second login: when it asks (postMessage
  `kantor:need-token`) this page answers with the session token, only to the Kantor origin and only
  for the frame on this page. Kantor verifies it with the API (GET /me) and never revokes it.
  Kantor also says which tab is open (`kantor:page`), so the sidebar follows clicks inside the frame.
-->
<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const token = useToken()
const bingkai = useTemplateRef<HTMLIFrameElement>('bingkai')

const layar = computed(() => LAYAR_KANTOR.find(l => l.to === route.path) ?? LAYAR_KANTOR[0]!)
const alamat = (kantor: string) => `${URL_KANTOR}/#/${kantor}`
// The frame starts on the tab opened first; later tabs only change its #hash (no reload).
const awal = alamat(layar.value.kantor)
let terbuka = layar.value.kantor
watch(layar, (l) => {
  if (l.kantor === terbuka || !bingkai.value) return
  terbuka = l.kantor
  bingkai.value.src = alamat(l.kantor)
})

function dengar(e: MessageEvent) {
  const jendela = bingkai.value?.contentWindow
  if (e.origin !== URL_KANTOR || !jendela || e.source !== jendela) return
  const data = e.data as { type?: unknown, page?: unknown } | null
  if (data?.type === 'kantor:need-token') {
    if (token.value) jendela.postMessage({ type: 'kantor:token', token: token.value }, URL_KANTOR)
    return
  }
  if (data?.type === 'kantor:page' && typeof data.page === 'string') {
    const l = LAYAR_KANTOR.find(x => x.kantor === data.page)
    if (l) {
      terbuka = l.kantor // the frame is already there: do not set its address again
      if (l.to !== route.path) void router.replace(l.to)
    }
  }
}

onMounted(() => window.addEventListener('message', dengar))
onBeforeUnmount(() => window.removeEventListener('message', dengar))

useHead({ title: computed(() => `${layar.value.label} · Kantor Virtual`) })
</script>

<template>
  <div class="mx-auto w-full max-w-[1600px]">
    <h1 class="sr-only">
      Kantor Virtual: {{ layar.label }}
    </h1>
    <div class="overflow-hidden rounded-2xl bg-default shadow-sm">
      <iframe
        ref="bingkai"
        :src="awal"
        title="Kantor Virtual"
        class="block h-[calc(100dvh-9rem)] min-h-[520px] w-full border-0 lg:h-[calc(100dvh-7rem)]"
        allow="fullscreen"
        referrerpolicy="strict-origin"
      />
    </div>
  </div>
</template>
