<!--
  The client card with its two sheets (edit, follow up), for the Database Klien screens that list clients
  (Ringkasan, Cocok ditawari, Perusahaan, Kategori, Analitik). Open it with `lihat(id)` on a template ref.
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'

const detailId = ref<string | null>(null)
const detailBuka = ref(false)
const formBuka = ref(false)
const formClient = ref<ClientMkt | null>(null)
const fuBuka = ref(false)
const fuClient = ref<string | null>(null)

function lihat(id: string) {
  detailId.value = id
  detailBuka.value = true
}
function edit(c: ClientMkt) {
  formClient.value = c
  formBuka.value = true
}
function followUp(id: string) {
  fuClient.value = id
  fuBuka.value = true
}
defineExpose({ lihat })
</script>

<template>
  <MarketingClientDetail
    v-model:open="detailBuka"
    :client-id="detailId"
    @edit="edit"
    @follow-up="followUp"
  />
  <MarketingClientForm
    v-model:open="formBuka"
    :client="formClient"
  />
  <MarketingFollowUp
    v-model:open="fuBuka"
    :client-id="fuClient"
  />
</template>
