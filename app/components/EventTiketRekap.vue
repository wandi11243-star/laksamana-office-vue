<!--
  Ticket money, per payment date: by method, class and source, plus the lines
  behind it and a CSV. For reconciliation only — this money is already part of
  the cashier's daily omset. Used by the event's tab and by Finance.
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { METODE_TIKET, labelMetode, labelSumber, waktuWib } from '~/utils/event-denah'
import type { BarisRekap } from '~/utils/event-denah'
import { angka, rupiah } from '~/utils/format'

const props = defineProps<{
  /** one event; empty = every ticketed event, with a picker */
  eventId?: string
  /** Manajemen or Finance */
  bolehBatal: boolean
}>()
const emit = defineEmits<{ berubah: [] }>()

const toast = useToast()
const loket = useLoketTiket(() => props.eventId ?? '')

const acara = ref('semua')
const dari = ref('')
const sampai = ref('')
const metode = ref('semua')
const hal = ref(1)
const per = ref(20)
const saring = computed(() => ({
  event_id: props.eventId || (acara.value === 'semua' ? undefined : acara.value),
  dari: dari.value || undefined,
  sampai: sampai.value || undefined,
  method: metode.value === 'semua' ? undefined : metode.value,
}))
watch(saring, () => (hal.value = 1))
const query = computed(() => ({ ...saring.value, page: hal.value, perPage: per.value }))
const { data, error, status, refresh } = useAsyncData(`event-tix-rekap-${props.eventId ?? 'semua'}`, () => loket.rekap(query.value), { watch: [query] })

const s = computed(() => data.value?.data.summary)
const baris = computed(() => data.value?.data.rows ?? [])
const total = computed(() => Number(data.value?.meta?.total ?? 0))
const pilihanAcara = computed(() => [{ value: 'semua', label: 'Semua event' }, ...(data.value?.data.events ?? []).map(e => ({ value: e.id, label: e.title }))])
const METODE = [{ value: 'semua', label: 'Semua metode' }, ...METODE_TIKET, { value: 'xendit', label: 'Online (Xendit)' }]
const kelompok = computed(() => s.value
  ? [
      { judul: 'Uang masuk per metode', baris: s.value.methods.map(m => ({ ...m, nama: labelMetode(m.key) })) },
      { judul: 'Per kelas', baris: s.value.classes.map(m => ({ ...m, nama: m.key })) },
      { judul: 'Per sumber', baris: s.value.channels.map(m => ({ ...m, nama: labelSumber(m.key) })) },
    ]
  : [])

const mengunduh = ref(false)
async function unduh() {
  mengunduh.value = true
  try {
    const blob = await loket.rekapCsv(saring.value)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'rekap-tiket.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    mengunduh.value = false
  }
}

const dibatalkan = ref<BarisRekap>()
const alasan = ref('')
const sibuk = ref(false)
const bukaBatal = computed({ get: () => Boolean(dibatalkan.value), set: (v) => {
  if (!v) dibatalkan.value = undefined
} })
function mauBatal(b: BarisRekap) {
  dibatalkan.value = b
  alasan.value = ''
}
async function batalkan() {
  const b = dibatalkan.value
  if (!b || sibuk.value) return
  if (!alasan.value.trim()) return toast.add({ title: 'Isi alasan pembatalan.', color: 'error' })
  sibuk.value = true
  try {
    await loket.batalBayar(b.order_id, alasan.value.trim(), b.key || undefined)
    await refresh()
    emit('berubah')
    dibatalkan.value = undefined
    toast.add({ title: 'Pembayaran dibatalkan.', color: 'success' })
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
  <div>
    <UAlert
      color="info"
      variant="soft"
      icon="i-lucide-info"
      title="Pencatatan khusus event"
      description="Uang tiket dicatat terpisah, tidak digabung dengan omset kasir harian. Tanggalnya adalah tanggal uang diterima."
      class="mb-4"
    />
    <div class="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      <USelect
        v-if="!eventId"
        v-model="acara"
        :items="pilihanAcara"
        aria-label="Event"
        class="w-full"
      />
      <AppTanggal
        v-model="dari"
        aria-label="Dari tanggal"
        class="w-full"
      />
      <AppTanggal
        v-model="sampai"
        :min="dari || undefined"
        aria-label="Sampai tanggal"
        class="w-full"
      />
      <USelect
        v-model="metode"
        :items="METODE"
        aria-label="Metode bayar"
        class="w-full"
      />
      <div class="flex gap-2">
        <UButton
          v-if="dari || sampai"
          color="neutral"
          variant="outline"
          class="min-h-11"
          @click="dari = ''; sampai = ''"
        >
          Semua tanggal
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-download"
          class="min-h-11"
          :loading="mengunduh"
          :disabled="!total"
          @click="unduh"
        >
          Unduh CSV
        </UButton>
      </div>
    </div>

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
      v-else-if="!s && status !== 'success'"
      class="h-64 w-full"
    />
    <template v-else-if="s">
      <AppStatGrid class="mb-4">
        <AppStat
          label="Uang masuk"
          :value="rupiah(s.total.amount)"
          :sub="`${angka(s.total.tickets)} tiket · ${angka(s.total.count)} pembayaran`"
          icon="i-lucide-banknote"
          tone="gold"
        />
        <AppStat
          label="Refund"
          :value="rupiah(s.refund.amount)"
          :sub="`${angka(s.refund.count)} pesanan, uang keluar`"
          icon="i-lucide-undo-2"
          tone="error"
        />
        <AppStat
          label="Bersih"
          :value="rupiah(s.net)"
          sub="uang masuk dikurangi refund"
          icon="i-lucide-wallet"
          tone="success"
        />
        <AppStat
          label="Sisa tagihan (saat ini)"
          :value="rupiah(s.unpaid.amount)"
          :sub="`${angka(s.unpaid.count)} pesanan`"
          icon="i-lucide-clock"
          tone="warning"
        />
        <AppStat
          label="Ticket Only"
          :value="rupiah(s.ticket_only.amount)"
          :sub="`${angka(s.ticket_only.tickets)} tiket`"
          icon="i-lucide-ticket"
          tone="info"
        />
        <AppStat
          label="Compliment"
          :value="angka(s.compliment.tickets)"
          satuan="tiket"
          sub="tanpa uang masuk"
          icon="i-lucide-gift"
          tone="vip"
        />
        <AppStat
          v-if="s.voucher_snack"
          label="Voucher snack dibagikan"
          :value="angka(s.voucher_snack.count)"
          satuan="voucher"
          :sub="`${angka(s.voucher_snack.orders)} pesanan`"
          icon="i-lucide-cookie"
          tone="gold"
        />
        <AppStat
          v-if="s.voucher_makan"
          label="Voucher Makan"
          :value="angka(s.voucher_makan.tickets)"
          satuan="tiket"
          :sub="`${angka(s.voucher_makan.orders)} pesanan · ${rupiah(s.voucher_makan.amount)}`"
          icon="i-lucide-utensils"
          tone="info"
        />
      </AppStatGrid>

      <div class="mb-4 grid gap-4 lg:grid-cols-3">
        <AppPanel
          v-for="g in kelompok"
          :key="g.judul"
          :title="g.judul"
        >
          <p
            v-if="!g.baris.length"
            class="text-sm text-muted"
          >
            Belum ada.
          </p>
          <ul class="divide-y divide-default text-sm">
            <li
              v-for="m in g.baris"
              :key="m.key"
              class="flex items-center justify-between gap-3 py-2"
            >
              <span class="min-w-0">{{ m.nama }}<span class="ms-1.5 text-xs text-muted num">{{ angka(m.tickets) }} tiket</span></span>
              <span
                v-if="m.key === 'compliment' && s.compliment.value"
                class="shrink-0 text-right"
              >
                <b class="block text-muted num">{{ rupiah(s.compliment.value) }}</b>
                <span class="block text-xs text-muted">nilai tiket, bukan uang masuk</span>
              </span>
              <b
                v-else
                class="shrink-0 num"
              >{{ rupiah(m.amount) }}</b>
            </li>
          </ul>
        </AppPanel>
      </div>

      <AppPanel
        v-if="s.voucher_snack"
        title="Voucher snack"
        icon="i-lucide-cookie"
        :count="s.voucher_snack.count"
        class="mb-4"
      >
        <p
          v-if="!s.voucher_snack.rows.length"
          class="py-4 text-center text-sm text-muted"
        >
          Belum ada nomor voucher yang diisi. Isi di form booking, atau lewat Ubah data pesanan.
        </p>
        <ul
          v-else
          class="max-h-96 divide-y divide-default overflow-y-auto text-sm"
        >
          <li
            v-for="v in s.voucher_snack.rows"
            :key="v.order_id"
            class="flex items-center justify-between gap-4 py-2.5"
          >
            <span class="min-w-0">
              <b class="break-words text-highlighted">{{ v.name }}</b>
              <span class="block text-xs break-words text-muted num">{{ v.voucher }} · {{ angka(v.tickets) }} tiket<template v-if="!eventId"> · {{ v.event }}</template></span>
            </span>
            <b class="shrink-0 num">{{ angka(v.count) }} voucher</b>
          </li>
        </ul>
      </AppPanel>

      <AppPanel
        title="Pembayaran"
        icon="i-lucide-list"
        :count="total"
      >
        <p
          v-if="!baris.length"
          class="py-4 text-center text-sm text-muted"
        >
          Tidak ada pembayaran pada saringan ini.
        </p>
        <ul class="divide-y divide-default text-sm">
          <li
            v-for="b in baris"
            :key="`${b.order_id}-${b.key || b.at}`"
            class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5"
          >
            <span class="min-w-0 flex-1 basis-56">
              <b class="text-highlighted">{{ b.name }}</b>
              <span class="block text-xs text-muted">
                {{ b.at ? waktuWib(b.at) : '—' }}<template v-if="!eventId"> · {{ b.event }}</template> · {{ labelMetode(b.method) }}<template v-if="b.kind !== 'Lunas'"> · {{ b.kind }}</template><template v-if="b.out && b.reason"> · {{ b.reason }}</template><template v-if="b.remaining"> · sisa {{ rupiah(b.remaining) }}</template><template v-if="b.tickets"> · {{ angka(b.tickets) }} tiket</template><template v-if="b.by"> · {{ b.by }}</template><template v-if="b.approver"> · izin {{ b.approver }}: {{ b.reason }}</template><template v-if="b.refunded && !b.out"> · direfund</template>
              </span>
            </span>
            <b
              class="num"
              :class="b.out ? 'text-error' : ''"
            >{{ b.out ? '−' : '' }}{{ rupiah(b.amount) }}</b>
            <UButton
              v-if="bolehBatal && b.box_office && !b.refunded && !b.cancelled"
              color="error"
              variant="outline"
              size="sm"
              @click="mauBatal(b)"
            >
              Batalkan
            </UButton>
          </li>
        </ul>
        <AppPager
          v-model:page="hal"
          v-model:per="per"
          :total="total"
          :sizes="[20, 50, 100]"
          satuan="pembayaran"
        />
      </AppPanel>
      <p
        v-if="s.voided.count"
        class="mt-2 text-xs text-muted num"
      >
        {{ angka(s.voided.count) }} pembayaran dibatalkan ({{ rupiah(s.voided.amount) }}) tidak dihitung.
      </p>
    </template>

    <ResponsiveSheet
      v-model:open="bukaBatal"
      title="Batalkan pembayaran?"
      :description="dibatalkan ? `${dibatalkan.name} · ${rupiah(dibatalkan.amount)} · ${labelMetode(dibatalkan.method)}` : ''"
    >
      <p class="mb-3 text-sm text-muted">
        Uang ini tidak lagi dihitung. Kalau pesanannya sudah lunas, tiketnya jadi tidak berlaku sampai dilunasi lagi; kursinya tetap ditahan untuk pemesan ini.
      </p>
      <UFormField
        label="Alasan"
        required
      >
        <UInput
          v-model="alasan"
          placeholder="mis. salah pilih metode"
          class="w-full"
        />
      </UFormField>
      <template #footer>
        <UButton
          color="error"
          :loading="sibuk"
          :disabled="sibuk"
          @click="batalkan"
        >
          {{ sibuk ? 'Memproses…' : 'Batalkan pembayaran' }}
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          @click="dibatalkan = undefined"
        >
          Kembali
        </UButton>
      </template>
    </ResponsiveSheet>
  </div>
</template>
