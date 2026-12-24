<!--
  The e-tickets of one order: pick a ticket, show its QR, download it or send it
  on WhatsApp.
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { getEvent } from '~/composables/useEvent'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { tautanWa, waktuWib } from '~/utils/event-denah'
import type { PesananTiket, TiketPesanan } from '~/utils/event-denah'
import { qrSvg } from '~/utils/qr'

const props = defineProps<{ pesanan: PesananTiket, eventId: string }>()
const emit = defineEmits<{ tutup: [] }>()

const toast = useToast()
const loket = useLoketTiket(() => props.eventId)
const { data: tiket, error, refresh } = useAsyncData(`event-tix-etiket-${props.pesanan.id}`, () => loket.tiket(props.pesanan.id))
const { data: env } = useAsyncData(`event-tix-etiket-acara-${props.eventId}`, () => getEvent('events', props.eventId))
const acara = computed(() => (env.value?.data ?? {}) as Record<string, unknown>)
const buka = computed({ get: () => true, set: (v) => {
  if (!v) emit('tutup')
} })

const dipilih = ref('')
const t = computed(() => tiket.value?.find(x => x.id === dipilih.value) ?? tiket.value?.[0])
const tempat = (x: TiketPesanan) => (x.seat ? `Kursi ${x.seat}${x.table ? ` · meja ${x.table}` : ''} (Lt.${x.floor})` : 'Standing')
const qr = computed(() => {
  try {
    return t.value ? qrSvg(t.value.qr, 240) : ''
  }
  catch {
    return ''
  }
})

const wa = computed(() => (t.value
  ? tautanWa(props.pesanan.phone, [
      `Halo ${props.pesanan.name}, berikut e-ticket Anda:`,
      '',
      `Acara: ${String(acara.value.title ?? '-')}`,
      `Nomor tiket: ${t.value.number}`,
      `Kategori: ${t.value.class || '-'}`,
      `Tempat: ${tempat(t.value)}`,
      ...(acara.value.start_datetime ? [`Waktu: ${waktuWib(String(acara.value.start_datetime))} WIB`] : []),
      `Venue: ${String(acara.value.venue ?? '-')}`,
      '',
      'Tunjukkan QR code (gambar terlampir) saat check-in. QR berlaku sekali pakai.',
      'Laksamana Muda Coffee & Live Space',
    ])
  : ''))

/** A 600px PNG, easy to attach on WhatsApp. */
function unduh() {
  const x = t.value
  if (!x) return
  const img = new Image()
  img.onload = () => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 600
    const cx = cv.getContext('2d')
    if (!cx) return
    cx.fillStyle = '#fff'
    cx.fillRect(0, 0, 600, 600)
    cx.drawImage(img, 0, 0)
    cv.toBlob((b) => {
      if (!b) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(b)
      a.download = `QR-${x.number || x.id}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 4000)
      toast.add({ title: `QR tersimpan sebagai ${a.download}`, color: 'success' })
    })
  }
  img.onerror = () => toast.add({ title: 'Gagal menyiapkan gambar QR.', color: 'error' })
  img.src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(qrSvg(x.qr, 600))))}`
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="buka"
    :title="`E-ticket · ${pesanan.name}`"
    :description="pesanan.email || undefined"
    detail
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
    <USkeleton
      v-else-if="!tiket"
      class="h-72 w-full"
    />
    <p
      v-else-if="!t"
      class="py-6 text-center text-sm text-muted"
    >
      Belum ada tiket. E-ticket terbit setelah lunas.
    </p>
    <div
      v-else
      class="grid gap-3 text-center text-sm"
    >
      <div
        v-if="tiket.length > 1"
        class="flex flex-wrap justify-center gap-2"
        role="radiogroup"
        aria-label="Pilih tiket"
      >
        <UButton
          v-for="x in tiket"
          :key="x.id"
          :color="x.id === t.id ? 'primary' : 'neutral'"
          :variant="x.id === t.id ? 'solid' : 'outline'"
          role="radio"
          :aria-checked="x.id === t.id"
          class="min-h-11 min-w-11 justify-center"
          @click="dipilih = x.id"
        >
          {{ x.seat || x.number }}
        </UButton>
      </div>
      <!-- eslint-disable vue/no-v-html — built here by qrSvg(), not user input -->
      <div
        v-if="qr"
        class="justify-self-center overflow-hidden rounded-lg border border-default bg-white p-2"
        v-html="qr"
      />
      <!-- eslint-enable vue/no-v-html -->
      <div>
        <b class="block text-highlighted">{{ t.class }} · {{ tempat(t) }}</b>
        <span class="block text-xs text-muted num">{{ t.number }}</span>
        <AppStatus
          v-if="t.status === 'Checked-In'"
          color="success"
          size="sm"
          class="mt-1"
        >
          Sudah masuk
        </AppStatus>
      </div>
    </div>
    <template #footer>
      <UButton
        v-if="wa"
        :to="wa"
        target="_blank"
        color="success"
        icon="i-lucide-message-circle"
        class="min-h-11 justify-center"
      >
        Kirim WA
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        icon="i-lucide-download"
        class="min-h-11 justify-center"
        :disabled="!t"
        @click="unduh"
      >
        Unduh QR
      </UButton>
      <UButton
        color="neutral"
        variant="soft"
        class="col-span-2 min-h-11 justify-center"
        @click="emit('tutup')"
      >
        Kembali
      </UButton>
    </template>
  </ResponsiveSheet>
</template>
