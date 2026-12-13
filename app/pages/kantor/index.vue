<!--
  Kantor Virtual inside the Office: kantor.laksamanamuda.id in a frame.

  Who may open it: admin of any module (MODUL[].boleh, checked in auth.global.ts). Kantor checks
  the same rule itself, so the frame needs no second login: when it asks (postMessage
  `kantor:need-token`), this page answers with the token of the signed-in session, and only to
  the Kantor origin, only when the question comes from the frame we put on this page.
  Kantor verifies the token with the API (GET /me) and never revokes it.
-->
<script setup lang="ts">
const bingkai = useTemplateRef<HTMLIFrameElement>('bingkai')
const token = useToken()

function dengar(e: MessageEvent) {
  if (e.origin !== URL_KANTOR || e.source !== bingkai.value?.contentWindow) return
  const data = e.data as { type?: unknown } | null
  if (data?.type !== 'kantor:need-token' || !token.value) return
  bingkai.value.contentWindow?.postMessage({ type: 'kantor:token', token: token.value }, URL_KANTOR)
}

onMounted(() => window.addEventListener('message', dengar))
onBeforeUnmount(() => window.removeEventListener('message', dengar))
</script>

<template>
  <AppPage
    title="Kantor Virtual"
    description="Workflow n8n sebagai karyawan: siapa yang sedang bekerja, jadwal, dan pemakaian token AI."
  >
    <template #actions>
      <UButton
        label="Buka di tab baru"
        icon="i-lucide-external-link"
        color="neutral"
        variant="outline"
        :to="URL_KANTOR"
        target="_blank"
        rel="noopener"
      />
    </template>
    <div class="overflow-hidden rounded-2xl bg-default shadow-sm">
      <iframe
        ref="bingkai"
        :src="URL_KANTOR"
        title="Kantor Virtual"
        class="block h-[calc(100dvh-13rem)] min-h-[560px] w-full border-0"
        allow="fullscreen"
        referrerpolicy="strict-origin"
      />
    </div>
  </AppPage>
</template>
