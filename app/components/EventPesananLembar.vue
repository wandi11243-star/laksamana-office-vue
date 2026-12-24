<!--
  One ticket order: money, seats and payment history first; taking a payment,
  e-tickets, moving seats, refund and cancelling are each their own step. Used
  by the seat map and by the order list.
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { METODE_TIKET, kelompokKursi, labelMetode, labelSumber, ringkasKursi, sudahDibayar, tautanWa, waktuWib } from '~/utils/event-denah'
import type { BuktiBayar, PesananTiket } from '~/utils/event-denah'
import { rupiah } from '~/utils/format'

const props = defineProps<{ pesanan?: PesananTiket, eventId: string, bolehUbah: boolean, langsungBayar?: boolean }>()
const emit = defineEmits<{ tutup: [], selesai: [] }>()

const toast = useToast()
const loket = useLoketTiket(() => props.eventId)
/** '' = the order itself; the others are one action each. */
const langkah = ref<'' | 'bayar' | 'batal' | 'refund' | 'pindah' | 'tiket'>('')
/** The seat map and the e-tickets open in their own sheet, in place of this one. */
const lain = computed(() => langkah.value === 'pindah' || langkah.value === 'tiket')
/** The seat map takes the whole sheet's place while seats are being moved. */
const buka = computed({ get: () => Boolean(props.pesanan) && !lain.value, set: (v) => {
  // closing to make way for another sheet is not the user closing the order
  if (!v && !lain.value) emit('tutup')
} })

const terima = ref({ metode: 'qris_bri', nominal: '', izin: '', alasan: '', batal: '', hangus: false })
const refund = ref({ nominal: '', metode: 'transfer_uob', alasan: '' })
const METODE_KEMBALI = METODE_TIKET.filter(m => m.value !== 'compliment')
/** shown after the order sheet closed */
const bukti = ref<BuktiBayar>()
/** One key per opened order: pressing again after a lost answer cannot pay twice. */
let kunci = ''
watch(() => props.pesanan?.id, () => {
  langkah.value = props.langsungBayar ? 'bayar' : ''
  terima.value = { metode: 'qris_bri', nominal: '', izin: '', alasan: '', batal: '', hangus: false }
  refund.value = { nominal: '', metode: 'transfer_uob', alasan: '' }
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
const dp = computed(() => Boolean(belum.value && props.pesanan?.paid))
const status = computed(() => (dp.value
  ? { label: 'DP', color: 'info' as const, icon: 'i-lucide-circle-dashed' }
  : STATUS[props.pesanan?.status as keyof typeof STATUS] ?? { label: props.pesanan?.status ?? '', color: 'neutral' as const, icon: 'i-lucide-circle' }))
const riwayat = computed(() => props.pesanan?.payments ?? [])

const kursi = computed(() => kelompokKursi(props.pesanan?.seats ?? []))
/** A reminder while money is still owed, a confirmation once it is paid. */
const wa = computed(() => {
  const p = props.pesanan
  if (!p || (!belum.value && p.status !== 'Paid')) return ''
  const tempat = [ringkasKursi(p.seats), p.standing ? `${p.standing} tiket standing` : ''].filter(Boolean).join(' · ')
  return tautanWa(p.phone, belum.value
    ? [
        `Halo ${p.name}, pesanan tiket Anda di Laksamana Muda belum lunas.`,
        `Total: ${rupiah(p.total)}`,
        ...(p.paid ? [`Sudah dibayar: ${rupiah(p.paid)}`, `Sisa: ${rupiah(p.remaining)}`] : []),
        ...(p.due_at ? [`Batas bayar: ${waktuWib(p.due_at)} WIB`] : []),
        'Mohon segera diselesaikan ya. Terima kasih 🙏',
      ]
    : [
        `Halo ${p.name}, tiket Anda di Laksamana Muda sudah lunas.`,
        tempat,
        `Total: ${rupiah(p.total)}`,
        'Sampai jumpa 🙏',
      ])
})
/** A counter sale is paid in one go; only a booking ahead may pay a part. */
const bolehDp = computed(() => props.pesanan?.channel !== 'on_the_spot')
const akanDibayar = computed(() => (terima.value.metode === 'compliment' ? 0 : Number(terima.value.nominal) || (props.pesanan?.remaining ?? 0)))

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
async function bayar() {
  const t = terima.value
  const p = props.pesanan!
  if (t.metode === 'compliment' && (!t.izin.trim() || !t.alasan.trim())) return toast.add({ title: 'Compliment wajib mencantumkan pemberi izin dan alasan.', color: 'error' })
  if (akanDibayar.value > p.remaining) return toast.add({ title: `Nominal melebihi sisa ${rupiah(p.remaining)}.`, color: 'error' })
  const before = p.paid
  let hasil: BuktiBayar | undefined
  await jalankan('bayar', async () => {
    const o = await loket.bayar(p.id, { key: kunci, method: t.metode, amount: Number(t.nominal) || undefined, approver: t.izin.trim(), reason: t.alasan.trim() })
    const paid = sudahDibayar(o)
    hasil = { nama: p.name, hp: p.phone, dibayar: paid - before, sisa: o.payment_status === 'Paid' ? 0 : o.total - paid }
  }, 'Pembayaran tersimpan.')
  bukti.value = hasil
}
/** asked and not yet carried out: nothing else may touch the money */
const menunggu = computed(() => Boolean(props.pesanan?.refund) && props.pesanan?.status !== 'Refunded')
const bisaRefund = computed(() => props.bolehUbah && Boolean(props.pesanan?.paid) && !menunggu.value
  && (props.pesanan?.status === 'Paid' || belum.value))
const nominalRefund = computed({
  get: () => refund.value.nominal || String(props.pesanan?.paid ?? 0),
  set: (v: string) => (refund.value.nominal = v),
})
function ajukan() {
  const r = refund.value
  const jumlah = Number(nominalRefund.value) || 0
  if (jumlah < 1 || jumlah > (props.pesanan?.paid ?? 0)) return toast.add({ title: `Nominal harus antara Rp1 dan ${rupiah(props.pesanan?.paid ?? 0)}.`, color: 'error' })
  if (!r.alasan.trim()) return toast.add({ title: 'Isi alasan refund.', color: 'error' })
  const id = props.pesanan!.id
  return jalankan('refund', () => loket.ajukanRefund(id, { amount: jumlah, method: r.metode, reason: r.alasan.trim() }), 'Refund diajukan. Menunggu persetujuan Manajemen di Approval.')
}
/** whether the footer has a main button; without one a phone shows Tutup there */
const adaAksi = computed(() => langkah.value === 'refund'
  || (belum.value && props.bolehUbah && (langkah.value !== '' || !menunggu.value)))
const bisaPindah = computed(() => props.bolehUbah && Boolean(props.pesanan?.seats.some(k => k.id))
  && (props.pesanan?.status === 'Paid' || belum.value))
function selesaiPindah() {
  emit('selesai')
  langkah.value = ''
}
function batalkan() {
  const alasan = terima.value.batal.trim()
  if (!alasan) return toast.add({ title: 'Isi alasan pembatalan.', color: 'error' })
  const id = props.pesanan!.id
  if (props.pesanan!.paid && !terima.value.hangus) return toast.add({ title: 'Centang "DP hangus", atau pakai Refund kalau DP dikembalikan.', color: 'error' })
  return jalankan('batal', () => loket.batal(id, alasan, terima.value.hangus), 'Pesanan dibatalkan, kursinya kosong lagi.')
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="buka"
    :title="pesanan?.name || 'Pesanan'"
    :description="pesanan ? `${pesanan.phone || 'Tanpa nomor HP'} · ${labelSumber(pesanan.channel)}` : undefined"
    detail
  >
    <div
      v-if="pesanan"
      class="grid gap-4 text-sm"
    >
      <UButton
        v-if="langkah"
        color="neutral"
        variant="link"
        icon="i-lucide-arrow-left"
        class="min-h-11 justify-self-start px-0"
        @click="langkah = ''"
      >
        Kembali ke pesanan
      </UButton>
      <div
        v-else
        class="flex flex-wrap items-center gap-2"
      >
        <AppStatus
          :color="status.color"
          :icon="status.icon"
        >
          {{ status.label }}
        </AppStatus>
        <AppStatus v-if="pesanan.ticket_only">
          Ticket Only
        </AppStatus>
        <AppStatus
          v-if="menunggu"
          color="warning"
          icon="i-lucide-hourglass"
        >
          Refund diajukan
        </AppStatus>
        <span
          v-if="belum && pesanan.due_at"
          class="text-xs"
          :class="lewat ? 'font-semibold text-error' : 'text-muted'"
        >Batas bayar {{ waktuWib(pesanan.due_at) }} WIB<template v-if="lewat">
          — sudah lewat
        </template></span>
      </div>

      <dl class="grid grid-cols-3 gap-2 rounded-panel border border-default p-3 text-center">
        <div>
          <dt class="text-xs text-muted">
            Total
          </dt>
          <dd class="font-semibold text-highlighted num">
            {{ rupiah(pesanan.total) }}
          </dd>
        </div>
        <div>
          <dt class="text-xs text-muted">
            Dibayar
          </dt>
          <dd class="font-semibold text-highlighted num">
            {{ rupiah(pesanan.paid) }}
          </dd>
        </div>
        <div>
          <dt class="text-xs text-muted">
            Sisa
          </dt>
          <dd :class="belum && pesanan.remaining ? 'font-semibold text-error num' : 'font-semibold text-highlighted num'">
            {{ belum ? rupiah(pesanan.remaining) : '—' }}
          </dd>
        </div>
      </dl>

      <template v-if="!langkah">
        <UAlert
          v-if="pesanan.refund && (menunggu || pesanan.status === 'Refunded')"
          :color="menunggu ? 'warning' : 'neutral'"
          variant="soft"
          icon="i-lucide-undo-2"
          :title="`${menunggu ? 'Refund diajukan' : 'Direfund'} ${rupiah(pesanan.refund.amount)}${pesanan.refund.method ? ` lewat ${labelMetode(pesanan.refund.method)}` : ''}`"
          :description="`${pesanan.refund.reason || 'Tanpa alasan'}${menunggu ? ' — menunggu keputusan Manajemen di Approval.' : ''}`"
        />
        <section v-if="kursi.length || pesanan.standing">
          <AppSectionTitle title="Kursi" />
          <ul class="divide-y divide-default">
            <li
              v-for="g in kursi"
              :key="`${g.floor}|${g.meja}`"
              class="flex gap-3 py-1.5"
            >
              <span class="w-28 shrink-0 text-muted">Lt.{{ g.floor }} · {{ g.nama }}</span>
              <span class="min-w-0 font-semibold text-highlighted num">{{ g.nomor.join(', ') }}</span>
            </li>
            <li
              v-if="pesanan.standing"
              class="flex gap-3 py-1.5"
            >
              <span class="w-28 shrink-0 text-muted">Standing</span>
              <span class="font-semibold text-highlighted num">{{ pesanan.standing }} tiket</span>
            </li>
          </ul>
        </section>

        <section v-if="riwayat.length">
          <AppSectionTitle title="Pembayaran" />
          <ul class="divide-y divide-default text-xs">
            <li
              v-for="r in riwayat"
              :key="r.key"
              class="flex items-center justify-between gap-3 py-1.5"
            >
              <span
                class="min-w-0 text-muted"
                :class="r.void ? 'line-through' : ''"
              >{{ r.at ? waktuWib(r.at) : '—' }} · {{ labelMetode(r.method) }}<template v-if="r.by"> · {{ r.by }}</template><template v-if="r.void"> · dibatalkan</template></span>
              <b
                class="shrink-0 num"
                :class="r.void ? 'text-muted line-through' : 'text-highlighted'"
              >{{ rupiah(r.amount) }}</b>
            </li>
          </ul>
        </section>

        <div
          v-if="wa || bisaPindah || bisaRefund || pesanan.status === 'Paid' || (belum && bolehUbah)"
          class="grid grid-cols-2 gap-2 border-t border-default pt-3 sm:flex sm:flex-wrap"
        >
          <UButton
            v-if="pesanan.status === 'Paid'"
            color="neutral"
            variant="outline"
            icon="i-lucide-qr-code"
            class="min-h-11 justify-center"
            @click="langkah = 'tiket'"
          >
            E-ticket
          </UButton>
          <UButton
            v-if="bisaPindah"
            color="neutral"
            variant="outline"
            icon="i-lucide-arrow-left-right"
            class="min-h-11 justify-center"
            @click="langkah = 'pindah'"
          >
            Pindah kursi
          </UButton>
          <UButton
            v-if="wa"
            :to="wa"
            target="_blank"
            color="success"
            variant="outline"
            icon="i-lucide-message-circle"
            class="min-h-11 justify-center"
          >
            WhatsApp
          </UButton>
          <UButton
            v-if="bisaRefund"
            color="neutral"
            variant="outline"
            icon="i-lucide-undo-2"
            class="min-h-11 justify-center"
            @click="langkah = 'refund'"
          >
            Refund
          </UButton>
          <UButton
            v-if="belum && bolehUbah && !menunggu"
            color="error"
            variant="outline"
            icon="i-lucide-x"
            class="min-h-11 justify-center"
            @click="langkah = 'batal'"
          >
            Batalkan
          </UButton>
        </div>
      </template>

      <EventBayarPilih
        v-else-if="langkah === 'bayar'"
        v-model:metode="terima.metode"
        v-model:nominal="terima.nominal"
        v-model:izin="terima.izin"
        v-model:alasan="terima.alasan"
        :sisa="pesanan.remaining"
        :boleh-dp="bolehDp"
      />

      <div
        v-else-if="langkah === 'refund'"
        class="grid gap-3"
      >
        <p class="text-muted">
          Untuk seluruh pesanan. Sesudah disetujui Manajemen, tiketnya tidak berlaku dan kursinya kosong lagi.
        </p>
        <UFormField
          label="Nominal dikembalikan"
          :help="`Uang masuk ${rupiah(pesanan.paid)}. Boleh dikurangi.`"
        >
          <AppNominal
            v-model="nominalRefund"
            size="xl"
            class="w-full"
          />
        </UFormField>
        <div>
          <p class="mb-1.5 font-semibold text-highlighted">
            Dikembalikan lewat
          </p>
          <div
            class="grid grid-cols-3 gap-2"
            role="radiogroup"
            aria-label="Metode pengembalian"
          >
            <UButton
              v-for="m in METODE_KEMBALI"
              :key="m.value"
              :color="refund.metode === m.value ? 'primary' : 'neutral'"
              :variant="refund.metode === m.value ? 'solid' : 'outline'"
              role="radio"
              :aria-checked="refund.metode === m.value"
              class="min-h-12 justify-center px-2 text-center text-xs whitespace-normal sm:text-sm"
              @click="refund.metode = m.value"
            >
              {{ m.label }}
            </UButton>
          </div>
        </div>
        <UFormField
          label="Alasan refund"
          required
        >
          <UInput
            v-model="refund.alasan"
            class="w-full"
          />
        </UFormField>
      </div>

      <div
        v-else-if="langkah === 'batal'"
        class="grid gap-3"
      >
        <p class="text-muted">
          Kursinya kosong lagi dan bisa dijual ke tamu lain.
        </p>
        <UFormField
          label="Alasan batal"
          required
        >
          <UInput
            v-model="terima.batal"
            class="w-full"
          />
        </UFormField>
        <UCheckbox
          v-if="pesanan.paid"
          v-model="terima.hangus"
          label="DP hangus (hanya Manajemen)"
          description="Kalau DP dikembalikan ke tamu, pakai Refund."
          class="min-h-11 items-center"
        />
      </div>
    </div>
    <template #footer>
      <UButton
        v-if="belum && bolehUbah && !menunggu && langkah === ''"
        color="primary"
        class="col-span-2 min-h-12 justify-center"
        @click="langkah = 'bayar'"
      >
        Terima bayar {{ rupiah(pesanan?.remaining ?? 0) }}
      </UButton>
      <UButton
        v-else-if="belum && bolehUbah && langkah === 'bayar'"
        color="primary"
        class="col-span-2 min-h-12 justify-center"
        :loading="sibuk === 'bayar'"
        :disabled="Boolean(sibuk)"
        @click="bayar"
      >
        {{ sibuk === 'bayar' ? 'Memproses…' : terima.metode === 'compliment' ? 'Simpan compliment' : `${akanDibayar < (pesanan?.remaining ?? 0) ? 'Terima DP' : 'Terima lunas'} ${rupiah(akanDibayar)}` }}
      </UButton>
      <UButton
        v-else-if="belum && bolehUbah && langkah === 'batal'"
        color="error"
        class="col-span-2 min-h-12 justify-center"
        :loading="sibuk === 'batal'"
        :disabled="Boolean(sibuk)"
        @click="batalkan"
      >
        {{ sibuk === 'batal' ? 'Memproses…' : 'Batalkan pesanan' }}
      </UButton>
      <UButton
        v-else-if="langkah === 'refund'"
        color="primary"
        class="col-span-2 min-h-12 justify-center"
        :loading="sibuk === 'refund'"
        :disabled="Boolean(sibuk)"
        @click="ajukan"
      >
        {{ sibuk === 'refund' ? 'Memproses…' : `Ajukan refund ${rupiah(Number(nominalRefund) || 0)}` }}
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        :class="adaAksi ? 'max-lg:hidden' : 'col-span-2'"
        @click="emit('tutup')"
      >
        Tutup
      </UButton>
    </template>
  </ResponsiveSheet>
  <EventPindahKursi
    v-if="pesanan && langkah === 'pindah'"
    :pesanan="pesanan"
    :event-id="eventId"
    @tutup="langkah = ''"
    @selesai="selesaiPindah"
  />
  <EventETiket
    v-if="pesanan && langkah === 'tiket'"
    :pesanan="pesanan"
    :event-id="eventId"
    @tutup="langkah = ''"
  />
  <EventBayarSelesai
    :bukti="bukti"
    @tutup="bukti = undefined"
  />
</template>
