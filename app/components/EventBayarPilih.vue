<!--
  How much and how: the amount (all that is left, or a DP) and the method as
  big buttons, so a payment on a phone is a few taps with one thumb.
-->
<script setup lang="ts">
import { METODE_TIKET } from '~/utils/event-denah'
import { rupiah } from '~/utils/format'

const props = defineProps<{
  /** rupiah still to pay */
  sisa: number
  /** a part payment is allowed (booking ahead) */
  bolehDp?: boolean
  /** "not paid yet" is allowed (a new booking ahead) */
  bolehBelum?: boolean
}>()

const metode = defineModel<string>('metode', { required: true })
/** bare digits; '' = all that is left */
const nominal = defineModel<string>('nominal', { required: true })
const izin = defineModel<string>('izin', { required: true })
const alasan = defineModel<string>('alasan', { required: true })
/** the slip to file with this payment, optional */
const berkas = defineModel<File | null>('berkas', { default: null })

const toast = useToast()
function pilihBerkas(e: Event) {
  const el = e.target as HTMLInputElement
  const f = el.files?.[0] ?? null
  const salah = f ? tolakBukti(f) : ''
  if (salah) {
    toast.add({ title: salah, color: 'error' })
    el.value = ''
  }
  berkas.value = salah ? null : f
}

const pilihan = computed(() => (props.bolehBelum ? [{ value: 'belum', label: 'Belum bayar' }, ...METODE_TIKET] : METODE_TIKET))
const bayar = computed(() => !['belum', 'compliment'].includes(metode.value))
const isi = computed({
  get: () => nominal.value || String(props.sisa),
  set: (v: string) => (nominal.value = v === String(props.sisa) ? '' : v),
})
const dibayar = computed(() => Number(isi.value) || 0)
</script>

<template>
  <div class="grid gap-3">
    <div v-if="bayar && bolehDp">
      <UFormField label="Nominal diterima">
        <AppNominal
          v-model="isi"
          size="xl"
          class="w-full"
        />
      </UFormField>
      <div class="mt-2 grid grid-cols-2 gap-2">
        <UButton
          :color="dibayar === sisa ? 'primary' : 'neutral'"
          variant="outline"
          class="min-h-11 justify-center"
          @click="isi = String(sisa)"
        >
          Lunas
        </UButton>
        <UButton
          :color="dibayar === Math.round(sisa / 2) ? 'primary' : 'neutral'"
          variant="outline"
          class="min-h-11 justify-center"
          @click="isi = String(Math.round(sisa / 2))"
        >
          DP 50%
        </UButton>
      </div>
      <p
        v-if="dibayar > 0 && dibayar < sisa"
        class="mt-1.5 text-xs text-muted num"
      >
        DP — sisa sesudahnya {{ rupiah(sisa - dibayar) }}. E-ticket terbit setelah lunas.
      </p>
      <p
        v-else-if="dibayar > sisa"
        class="mt-1.5 text-xs font-semibold text-error num"
      >
        Melebihi tagihan {{ rupiah(sisa) }}.
      </p>
    </div>

    <div>
      <p class="mb-1.5 text-sm font-semibold text-highlighted">
        {{ bolehBelum ? 'Pembayaran' : 'Bayar pakai' }}
      </p>
      <div
        class="grid grid-cols-3 gap-2 sm:grid-cols-4"
        role="radiogroup"
        aria-label="Metode pembayaran"
      >
        <UButton
          v-for="m in pilihan"
          :key="m.value"
          :color="metode === m.value ? 'primary' : 'neutral'"
          :variant="metode === m.value ? 'solid' : 'outline'"
          role="radio"
          :aria-checked="metode === m.value"
          class="min-h-12 justify-center px-2 text-center text-xs whitespace-normal sm:text-sm"
          @click="metode = m.value"
        >
          {{ m.label }}
        </UButton>
      </div>
    </div>

    <UFormField
      v-if="bayar"
      label="Bukti bayar (opsional)"
      help="Foto atau PDF bukti transfer / QRIS."
    >
      <input
        type="file"
        accept="image/*,application/pdf"
        class="block w-full min-w-0 text-sm file:me-3 file:min-h-11 file:rounded-[10px] file:border file:border-default file:bg-default file:px-3 file:font-semibold"
        @change="pilihBerkas"
      >
    </UFormField>

    <div
      v-if="metode === 'compliment'"
      class="grid gap-3 sm:grid-cols-2"
    >
      <UFormField
        label="Pemberi izin"
        required
      >
        <UInput
          v-model="izin"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Alasan compliment"
        required
      >
        <UInput
          v-model="alasan"
          class="w-full"
        />
      </UFormField>
    </div>
  </div>
</template>
