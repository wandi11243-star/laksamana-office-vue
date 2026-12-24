<!--
  One ticket order: what was booked, take the payment, cancel an unpaid one,
  send a WhatsApp reminder. Used by the seat map and by the order list.
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { METODE_TIKET, labelMetode, labelSumber, waktuWib } from '~/utils/event-denah'
import type { DenahTiket, PesananTiket } from '~/utils/event-denah'
import { rupiah } from '~/utils/format'

const props = defineProps<{ pesanan?: PesananTiket, eventId: string, bolehUbah: boolean }>()
const emit = defineEmits<{ tutup: [], selesai: [] }>()

const toast = useToast()
const loket = useLoketTiket(() => props.eventId)
const buka = computed({ get: () => Boolean(props.pesanan), set: (v) => {
  if (!v) emit('tutup')
} })

const terima = ref({ metode: 'qris_bri', izin: '', alasan: '', batal: '' })
// ── moving a guest to another seat of the same class ──
const pindah = ref({ buka: false, dari: '', ke: '' })
const denah = ref<DenahTiket>()
const memuatKursi = ref(false)
/** One key per opened order: pressing again after a lost answer cannot pay twice. */
let kunci = ''
watch(() => props.pesanan?.id, () => {
  pindah.value = { buka: false, dari: '', ke: '' }
  terima.value = { metode: 'qris_bri', izin: '', alasan: '', batal: '' }
  kunci = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}, { immediate: true })

const belum = computed(() => props.pesanan?.status === 'Pending' && props.pesanan.box_office)
const lewat = computed(() => Boolean(props.pesanan?.due_at && Date.parse(props.pesanan.due_at) < Date.now()))
const STATUS = {
  Paid: { label: 'Lunas', color: 'success' as const, icon: 'i-lucide-check' },
  Pending: { label: 'Belum bayar', color: 'warning' as const, icon: 'i-lucide-clock' },
  Failed: { label: 'Dibatalkan', color: 'neutral' as const, icon: 'i-lucide-x' },
  Refunded: { label: 'Direfund', color: 'neutral' as const, icon: 'i-lucide-undo-2' },
}
const status = computed(() => STATUS[props.pesanan?.status as keyof typeof STATUS] ?? { label: props.pesanan?.status ?? '', color: 'neutral' as const, icon: 'i-lucide-circle' })

const wa = computed(() => {
  const p = props.pesanan
  const nomor = (p?.phone ?? '').replace(/\D/g, '').replace(/^0/, '62')
  if (!p || nomor.length < 9) return ''
  const isi = [
    `Halo ${p.name}, pesanan tiket Anda di Laksamana Muda belum dibayar.`,
    `Total: ${rupiah(p.total)}`,
    ...(p.due_at ? [`Batas bayar: ${waktuWib(p.due_at)} WIB`] : []),
    'Mohon segera diselesaikan ya. Terima kasih 🙏',
  ].join('\n')
  return `https://wa.me/${nomor}?text=${encodeURIComponent(isi)}`
})

const sibuk = ref('')
async function jalankan(nama: string, aksi: () => Promise<unknown>, pesan: string) {
  if (sibuk.value) return
  sibuk.value = nama
  try {
    await aksi()
    toast.add({ title: pesan, color: 'success' })
    emit('tutup')
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    emit('selesai')
    sibuk.value = ''
  }
}
function bayar() {
  const t = terima.value
  if (t.metode === 'compliment' && (!t.izin.trim() || !t.alasan.trim())) return toast.add({ title: 'Compliment wajib mencantumkan pemberi izin dan alasan.', color: 'error' })
  const id = props.pesanan!.id
  return jalankan('bayar', () => loket.bayar(id, { key: kunci, method: t.metode, approver: t.izin.trim(), reason: t.alasan.trim() }), 'Pembayaran diterima. Tiket sudah terbit.')
}
const bisaPindah = computed(() => props.bolehUbah && Boolean(props.pesanan?.seats.some(k => k.id))
  && (props.pesanan?.status === 'Paid' || belum.value))
const kursiSaya = computed(() => (props.pesanan?.seats ?? []).filter(k => k.id).map(k => ({ value: k.id, label: `${k.label} (Lt.${k.floor})` })))
/** Free seats of the class of the seat being moved. */
const tujuan = computed(() => {
  const semua = denah.value?.objects ?? []
  const asal = semua.find(o => o.id === pindah.value.dari)
  return semua.filter(o => o.kind === 'seat' && o.status === 'free' && o.class_id === asal?.class_id)
    .sort((a, b) => a.floor.localeCompare(b.floor) || a.label.localeCompare(b.label, 'id', { numeric: true }))
    .map(o => ({ value: o.id, label: `Kursi ${o.label}${o.meja ? ` · meja ${o.meja}` : ''} (Lt.${o.floor})` }))
})
async function bukaPindah() {
  pindah.value = { buka: true, dari: kursiSaya.value[0]?.value ?? '', ke: '' }
  memuatKursi.value = true
  try {
    denah.value = await loket.denah()
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    memuatKursi.value = false
  }
}
function simpanPindah() {
  const { dari, ke } = pindah.value
  if (!ke) return toast.add({ title: 'Pilih kursi tujuan.', color: 'error' })
  const id = props.pesanan!.id
  return jalankan('pindah', () => loket.pindah(id, dari, ke), 'Kursi dipindahkan. QR tiketnya tetap sama.')
}
function batalkan() {
  const alasan = terima.value.batal.trim()
  if (!alasan) return toast.add({ title: 'Isi alasan pembatalan.', color: 'error' })
  const id = props.pesanan!.id
  return jalankan('batal', () => loket.batal(id, alasan), 'Pesanan dibatalkan, kursinya kosong lagi.')
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="buka"
    :title="pesanan?.name || 'Pesanan'"
    :description="pesanan?.phone"
    detail
  >
    <div
      v-if="pesanan"
      class="grid gap-3 text-sm"
    >
      <div class="flex flex-wrap items-center gap-2">
        <AppStatus
          :color="status.color"
          :icon="status.icon"
        >
          {{ status.label }}
        </AppStatus>
        <AppStatus v-if="pesanan.ticket_only">
          Ticket Only
        </AppStatus>
        <b class="ms-auto text-base text-highlighted num">{{ rupiah(pesanan.total) }}</b>
      </div>
      <p class="text-muted">
        <template v-if="pesanan.seats.length">
          Kursi {{ pesanan.seats.map(k => `${k.label} (Lt.${k.floor})`).join(', ') }}
        </template>
        <template v-if="pesanan.standing">
          {{ pesanan.standing }} tiket standing
        </template>
        · {{ labelSumber(pesanan.channel) }}<template v-if="pesanan.status === 'Paid' && pesanan.method">
          · {{ labelMetode(pesanan.method) }}
        </template>
      </p>
      <template v-if="belum">
        <p
          v-if="pesanan.due_at"
          :class="lewat ? 'font-semibold text-error' : 'text-muted'"
        >
          Batas bayar {{ waktuWib(pesanan.due_at) }} WIB<template v-if="lewat">
            — sudah lewat
          </template>
        </p>
        <UButton
          v-if="wa"
          :to="wa"
          target="_blank"
          color="success"
          variant="outline"
          icon="i-lucide-message-circle"
          class="min-h-11 justify-self-start"
        >
          Ingatkan lewat WhatsApp
        </UButton>
        <template v-if="bolehUbah">
          <UFormField label="Metode pembayaran">
            <USelect
              v-model="terima.metode"
              :items="METODE_TIKET"
              class="w-full"
            />
          </UFormField>
          <div
            v-if="terima.metode === 'compliment'"
            class="grid gap-3 sm:grid-cols-2"
          >
            <UFormField label="Pemberi izin">
              <UInput
                v-model="terima.izin"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Alasan compliment">
              <UInput
                v-model="terima.alasan"
                class="w-full"
              />
            </UFormField>
          </div>
          <div class="flex flex-wrap items-end gap-2 border-t border-default pt-3">
            <UFormField
              label="Batalkan pesanan"
              class="min-w-48 flex-1"
            >
              <UInput
                v-model="terima.batal"
                placeholder="Alasan batal"
                class="w-full"
              />
            </UFormField>
            <UButton
              color="error"
              variant="outline"
              :loading="sibuk === 'batal'"
              :disabled="Boolean(sibuk)"
              @click="batalkan"
            >
              Batalkan
            </UButton>
          </div>
        </template>
      </template>
      <template v-if="bisaPindah">
        <UButton
          v-if="!pindah.buka"
          color="neutral"
          variant="outline"
          icon="i-lucide-arrow-left-right"
          class="min-h-11 justify-self-start"
          @click="bukaPindah"
        >
          Pindah kursi
        </UButton>
        <div
          v-else
          class="grid gap-3 border-t border-default pt-3"
        >
          <div class="grid gap-3 sm:grid-cols-2">
            <UFormField label="Dari kursi">
              <USelect
                v-model="pindah.dari"
                :items="kursiSaya"
                class="w-full"
                @update:model-value="pindah.ke = ''"
              />
            </UFormField>
            <UFormField
              label="Ke kursi kosong"
              help="Hanya kelas yang sama."
            >
              <USelectMenu
                v-model="pindah.ke"
                :items="tujuan"
                value-key="value"
                :loading="memuatKursi"
                placeholder="Cari nomor kursi"
                class="w-full"
              />
            </UFormField>
          </div>
          <UButton
            color="primary"
            variant="soft"
            class="min-h-11 justify-self-start"
            :loading="sibuk === 'pindah'"
            :disabled="Boolean(sibuk)"
            @click="simpanPindah"
          >
            {{ sibuk === 'pindah' ? 'Memproses…' : 'Pindahkan' }}
          </UButton>
        </div>
      </template>
    </div>
    <template #footer>
      <UButton
        v-if="belum && bolehUbah"
        color="primary"
        :loading="sibuk === 'bayar'"
        :disabled="Boolean(sibuk)"
        @click="bayar"
      >
        {{ sibuk === 'bayar' ? 'Memproses…' : 'Terima bayar' }}
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        @click="emit('tutup')"
      >
        Tutup
      </UButton>
    </template>
  </ResponsiveSheet>
</template>
