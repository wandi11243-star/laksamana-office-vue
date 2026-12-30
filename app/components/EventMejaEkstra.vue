<!--
  Say at which table an extra chair stands, so it shows on the seat map. Money
  and tickets do not change.
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { daftarMeja, judulEkstra, kunciMeja, tanpaKursiNonaktif } from '~/utils/event-denah'
import type { KursiEkstra, PesananTiket } from '~/utils/event-denah'

const props = defineProps<{ pesanan: PesananTiket, ekstra: KursiEkstra, eventId: string }>()
const emit = defineEmits<{ tutup: [], selesai: [] }>()

const toast = useToast()
const loket = useLoketTiket(() => props.eventId)
const { data: denah, error, refresh } = useAsyncData(`event-tix-ekstra-${props.eventId}`, () => loket.denah())
// a table switched off takes no extra chair
const pilihan = computed(() => daftarMeja(tanpaKursiNonaktif(denah.value?.objects ?? [])))
const buka = computed({ get: () => true, set: (v) => {
  if (!v) emit('tutup')
} })
const meja = ref(props.ekstra.meja ? kunciMeja(props.ekstra) : undefined)

const sibuk = ref(false)
async function simpan() {
  if (sibuk.value || !meja.value) return
  sibuk.value = true
  const batas = meja.value.indexOf('|')
  try {
    await loket.mejaEkstra(props.pesanan.id, props.ekstra.line, meja.value.slice(batas + 1), meja.value.slice(0, batas))
    toast.add({ title: 'Meja kursi ekstra tersimpan.', color: 'success' })
    emit('selesai')
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    sibuk.value = false
  }
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="buka"
    title="Meja kursi ekstra"
    :description="`${pesanan.name} · ${judulEkstra(ekstra)}`"
  >
    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      :title="apiErrorMessage(error)"
    >
      <template #actions>
        <UButton
          color="neutral"
          variant="outline"
          @click="refresh()"
        >
          Coba lagi
        </UButton>
      </template>
    </UAlert>
    <UFormField
      v-else
      label="Di meja"
    >
      <USelectMenu
        v-model="meja"
        :items="pilihan"
        value-key="value"
        :loading="!denah"
        placeholder="Pilih meja"
        :search-input="{ placeholder: 'Cari meja' }"
        class="w-full"
      />
    </UFormField>
    <template #footer>
      <UButton
        color="primary"
        class="min-h-12 justify-center"
        :loading="sibuk"
        :disabled="sibuk || !meja"
        @click="simpan"
      >
        {{ sibuk ? 'Memproses…' : 'Simpan meja' }}
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        @click="emit('tutup')"
      >
        Batal
      </UButton>
    </template>
  </ResponsiveSheet>
</template>
