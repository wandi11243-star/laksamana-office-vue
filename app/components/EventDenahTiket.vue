<!--
  Tab "Denah & booking" of a ticketed event: what is left, search, the plan,
  and the counter (book ahead, On The Spot, take payment, cancel, lock).
  The server decides what is free; this screen only asks and redraws.
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { METODE_TIKET, STATUS_KURSI, cocokKursi, denahDisaring } from '~/utils/event-denah'
import type { ObjekDenah, SaringDenah, StatusKursi } from '~/utils/event-denah'
import { angka, rupiah } from '~/utils/format'

const props = defineProps<{ eventId: string, bolehUbah: boolean, kasir: boolean }>()
const emit = defineEmits<{ berubah: [] }>()

const toast = useToast()
const loket = useLoketTiket(() => props.eventId)
const { data, error, status, refresh } = useAsyncData(`event-tix-denah-${props.eventId}`, () => loket.denah())

const objek = computed(() => data.value?.objects ?? [])
const semuaKursi = computed(() => objek.value.filter(o => o.kind !== 'area' && o.kind !== 'table'))
const bookingById = computed(() => new Map((data.value?.bookings ?? []).map(b => [b.id, b])))
const kelasById = computed(() => new Map((data.value?.classes ?? []).map(k => [k.id, k])))
const kelasBerdiri = computed(() => (data.value?.classes ?? []).filter(k => !k.seated))
/** Unpaid bookings without a seat have nowhere on the plan, so they are listed. */
const berdiriBelumBayar = computed(() => (data.value?.bookings ?? []).filter(b => b.status === 'Pending' && b.standing > 0 && !semuaKursi.value.some(k => k.order_id === b.id)))

// ── floor, search, filters ──
const lantaiAda = computed(() => [...new Set(objek.value.map(o => o.floor))].sort())
const lantai = ref('1')
watch(lantaiAda, (l) => {
  if (l.length && !l.includes(lantai.value)) lantai.value = l[0]!
})
const saring = reactive<SaringDenah>({ q: '', kolom: 'semua', area: '', status: '' })
const KOLOM = [
  { value: 'semua', label: 'Semua kolom' },
  { value: 'meja', label: 'Meja' },
  { value: 'kursi', label: 'Nomor kursi' },
  { value: 'nama', label: 'Nama' },
  { value: 'hp', label: 'Nomor HP' },
]
const pilihanArea = computed(() => [{ value: 'semua', label: 'Semua area' }, ...[...new Set(semuaKursi.value.map(k => k.area).filter(Boolean))].map(a => ({ value: a, label: a }))])
const pilihanStatus = [{ value: 'semua', label: 'Semua status' }, ...Object.entries(STATUS_KURSI).map(([value, s]) => ({ value, label: s.label }))]
const areaPilih = computed({ get: () => saring.area || 'semua', set: v => (saring.area = v === 'semua' ? '' : v) })
const statusPilih = computed({ get: () => saring.status || 'semua', set: v => (saring.status = v === 'semua' ? '' : v as StatusKursi) })
const hasil = computed(() => (denahDisaring(saring) ? semuaKursi.value.filter(k => cocokKursi(k, saring, bookingById.value.get(k.order_id ?? ''))) : null))
const cocok = computed(() => (hasil.value ? new Set(hasil.value.map(k => k.id)) : null))
const peta = ref<{ keObjek: (o: ObjekDenah) => void }>()
/** Jump to the first match, on this floor if it has one. */
async function keHasil() {
  const k = hasil.value?.find(x => x.floor === lantai.value) ?? hasil.value?.[0]
  if (!k) return
  lantai.value = k.floor
  await nextTick()
  peta.value?.keObjek(k)
}
let tunda: ReturnType<typeof setTimeout> | undefined
watch(saring, () => {
  clearTimeout(tunda)
  tunda = setTimeout(keHasil, 400)
})

// ── picking seats ──
const dipilih = ref(new Set<string>())
const kursiDipilih = computed(() => semuaKursi.value.filter(k => dipilih.value.has(k.id)))
// a refetch can show a picked seat as taken: it leaves the selection
watch(semuaKursi, (ks) => {
  const bebas = new Set(ks.filter(k => k.status === 'free').map(k => k.id))
  dipilih.value = new Set([...dipilih.value].filter(id => bebas.has(id)))
})
const lihatBooking = ref('')
const lihatKunci = ref<ObjekDenah>()
function tekanKursi(k: ObjekDenah) {
  if (k.status === 'free') {
    if (!props.bolehUbah) return
    const s = new Set(dipilih.value)
    if (!s.delete(k.id)) s.add(k.id)
    dipilih.value = s
  }
  else if (k.order_id && bookingById.value.has(k.order_id)) bukaBooking(k.order_id)
  else if (k.status === 'locked') lihatKunci.value = k
  else toast.add({ title: `Kursi ${k.label}: ${STATUS_KURSI[k.status!].label}.` })
}
function tekanMeja(bebas: ObjekDenah[]) {
  if (!props.bolehUbah) return
  const s = new Set(dipilih.value)
  const semua = bebas.every(k => s.has(k.id))
  for (const k of bebas) {
    if (semua) s.delete(k.id)
    else s.add(k.id)
  }
  dipilih.value = s
}
const hargaKursi = (k: ObjekDenah) => kelasById.value.get(k.class_id ?? '')?.price ?? 0
const totalDipilih = computed(() => kursiDipilih.value.reduce((a, k) => a + hargaKursi(k), 0))

// ── the booking form ──
const baru = () => ({ channel: 'on_the_spot', nama: '', hp: '', tiketOnly: false, metode: 'belum', izin: '', alasanBayar: '', harga: {} as Record<string, string>, alasanHarga: '', berdiri: 1, hargaBerdiri: '' })
const form = ref(baru())
const lembar = ref<'' | 'kursi' | 'berdiri'>('')
const lembarBuka = computed({ get: () => lembar.value !== '', set: v => (lembar.value = v ? lembar.value : '') })
/** One key per booking attempt: pressing again after a lost answer cannot book twice. */
let kunciKirim = ''
const kunciBaru = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
const kelasStanding = computed(() => kelasBerdiri.value[0])
function bukaForm(jenis: 'kursi' | 'berdiri') {
  form.value = baru()
  for (const k of kursiDipilih.value) form.value.harga[k.id] = String(hargaKursi(k))
  form.value.hargaBerdiri = String(kelasStanding.value?.price ?? 0)
  kunciKirim = kunciBaru()
  lembar.value = jenis
}
const gratis = computed(() => form.value.metode === 'compliment')
const qtyBerdiri = computed(() => Math.max(1, Math.floor(Number(form.value.berdiri) || 1)))
const totalForm = computed(() => {
  if (gratis.value) return 0
  return lembar.value === 'berdiri'
    ? (Number(form.value.hargaBerdiri) || 0) * qtyBerdiri.value
    : kursiDipilih.value.reduce((a, k) => a + (Number(form.value.harga[k.id]) || 0), 0)
})
const hargaDiubah = computed(() => !gratis.value && (lembar.value === 'berdiri'
  ? (Number(form.value.hargaBerdiri) || 0) !== (kelasStanding.value?.price ?? 0)
  : kursiDipilih.value.some(k => (Number(form.value.harga[k.id]) || 0) !== hargaKursi(k))))
const pilihanBayar = [{ value: 'belum', label: 'Belum bayar' }, ...METODE_TIKET]

const sibuk = ref('')
/** Run one write; the button stays busy until the plan has been read again. */
async function jalankan(nama: string, aksi: () => Promise<unknown>, pesan: string) {
  if (sibuk.value) return false
  sibuk.value = nama
  try {
    await aksi()
    await refresh()
    emit('berubah')
    toast.add({ title: pesan, color: 'success' })
    return true
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
    await refresh()
    return false
  }
  finally {
    sibuk.value = ''
  }
}

async function simpan() {
  const f = form.value
  const salah = !f.nama.trim()
    ? 'Nama pemesan wajib diisi.'
    : gratis.value && (!f.izin.trim() || !f.alasanBayar.trim())
      ? 'Compliment wajib mencantumkan pemberi izin dan alasan.'
      : hargaDiubah.value && !f.alasanHarga.trim() ? 'Harga diubah: alasan wajib diisi.' : ''
  if (salah) return toast.add({ title: salah, color: 'error' })

  const berdiri = lembar.value === 'berdiri'
  const harga = (nilai: number, asal: number) => (!gratis.value && nilai !== asal ? { price: nilai, reason: f.alasanHarga.trim() } : {})
  const ok = await jalankan('simpan', () => loket.booking({
    key: kunciKirim,
    channel: f.channel,
    name: f.nama.trim(),
    phone: f.hp.trim(),
    ticket_only: f.tiketOnly,
    seats: berdiri ? [] : kursiDipilih.value.map(k => ({ id: k.id, ...harga(Number(f.harga[k.id]) || 0, hargaKursi(k)) })),
    general: berdiri && kelasStanding.value
      ? [{ class_id: kelasStanding.value.id, qty: qtyBerdiri.value, ...harga(Number(f.hargaBerdiri) || 0, kelasStanding.value.price) }]
      : [],
    ...(f.metode === 'belum' ? {} : { payment: { method: f.metode, approver: f.izin.trim(), reason: f.alasanBayar.trim() } }),
  }), f.metode === 'belum' ? 'Kursi ditahan — belum bayar.' : 'Tersimpan dan lunas. Tiket sudah terbit.')
  if (ok) {
    lembar.value = ''
    dipilih.value = new Set()
  }
}

const alasanKunci = ref('')
async function kunci() {
  if (!alasanKunci.value.trim()) return toast.add({ title: 'Isi alasan mengunci kursi.', color: 'error' })
  const ids = kursiDipilih.value.map(k => k.id)
  if (await jalankan('kunci', () => loket.kunci(ids, true, alasanKunci.value.trim()), `${ids.length} kursi dikunci.`)) {
    lembar.value = ''
    alasanKunci.value = ''
    dipilih.value = new Set()
  }
}
const kunciBuka = computed({ get: () => Boolean(lihatKunci.value), set: (v) => {
  if (!v) lihatKunci.value = undefined
} })
async function bukaKunci() {
  const k = lihatKunci.value
  if (k && await jalankan('buka', () => loket.kunci([k.id], false, ''), `Kursi ${k.label} dibuka lagi.`)) lihatKunci.value = undefined
}

// ── an existing booking ──
const booking = computed(() => bookingById.value.get(lihatBooking.value))
const bookingBuka = computed({ get: () => Boolean(booking.value), set: (v) => {
  if (!v) lihatBooking.value = ''
} })
const kursiBooking = computed(() => semuaKursi.value.filter(k => k.order_id === lihatBooking.value))
const terima = ref({ metode: 'qris_bri', izin: '', alasan: '', batal: '' })
let kunciBayar = ''
function bukaBooking(id: string) {
  terima.value = { metode: 'qris_bri', izin: '', alasan: '', batal: '' }
  kunciBayar = kunciBaru()
  lihatBooking.value = id
}
async function terimaBayar() {
  const t = terima.value
  if (t.metode === 'compliment' && (!t.izin.trim() || !t.alasan.trim())) return toast.add({ title: 'Compliment wajib mencantumkan pemberi izin dan alasan.', color: 'error' })
  const id = lihatBooking.value
  if (await jalankan('bayar', () => loket.bayar(id, { key: kunciBayar, method: t.metode, approver: t.izin.trim(), reason: t.alasan.trim() }), 'Pembayaran diterima. Tiket sudah terbit.')) lihatBooking.value = ''
}
async function batalkan() {
  if (!terima.value.batal.trim()) return toast.add({ title: 'Isi alasan pembatalan.', color: 'error' })
  const id = lihatBooking.value
  if (await jalankan('batal', () => loket.batal(id, terima.value.batal.trim()), 'Pesanan dibatalkan, kursinya kosong lagi.')) lihatBooking.value = ''
}

const pasang = () => jalankan('denah', () => loket.pasangDenah(), 'Denah Lantai 1 dan 2 terpasang. Isi harga di tab Kelas tiket.')
const waktu = (s: string) => new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
const labelMetode = (m: string) => METODE_TIKET.find(x => x.value === m)?.label ?? m
</script>

<template>
  <div>
    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      :title="apiErrorMessage(error)"
      class="mb-4"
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
      v-else-if="!data && status !== 'success'"
      class="h-96 w-full"
    />

    <AppPanel
      v-else-if="!semuaKursi.length"
      title="Denah & booking"
      icon="i-lucide-armchair"
    >
      <p class="text-sm text-muted">
        Event ini belum punya denah. Denah bawaan berisi Lantai 1 (kursi VIP) dan Lantai 2 (kursi Reguler+), dengan Reguler tanpa kursi.
      </p>
      <UButton
        v-if="bolehUbah && !kasir"
        color="primary"
        icon="i-lucide-layout-grid"
        class="mt-3 min-h-11"
        :loading="sibuk === 'denah'"
        @click="pasang"
      >
        {{ sibuk === 'denah' ? 'Memproses…' : 'Pasang denah bawaan' }}
      </UButton>
    </AppPanel>

    <template v-else>
      <AppStatGrid class="mb-4">
        <AppStat
          v-for="k in data!.classes"
          :key="k.id"
          :label="k.seated ? `${k.name} kosong` : `${k.name} (standing) sisa`"
          :value="angka(k.free)"
          :sub="`dari ${angka(k.total)} ${k.seated ? 'kursi' : 'tiket'} · ${rupiah(k.price)}`"
          :icon="k.seated ? 'i-lucide-armchair' : 'i-lucide-users'"
          :tone="k.free ? 'success' : 'error'"
        />
        <AppStat
          label="Belum bayar"
          :value="angka(data!.unpaid.count)"
          satuan="pesanan"
          :sub="rupiah(data!.unpaid.amount)"
          icon="i-lucide-clock"
          tone="warning"
        />
      </AppStatGrid>

      <AppPanel
        title="Denah & booking"
        icon="i-lucide-armchair"
      >
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <AppSeg
            v-model="lantai"
            :options="lantaiAda.map(l => ({ value: l, label: `Lantai ${l}` }))"
          />
          <UButton
            v-if="bolehUbah && kelasStanding"
            color="neutral"
            variant="outline"
            icon="i-lucide-plus"
            class="min-h-11"
            @click="bukaForm('berdiri')"
          >
            {{ kelasStanding.name }} standing
          </UButton>
        </div>
        <div class="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-[10rem_minmax(0,1fr)_12rem_12rem]">
          <USelect
            v-model="saring.kolom"
            :items="KOLOM"
            aria-label="Cari di kolom"
            class="w-full"
          />
          <UInput
            v-model="saring.q"
            icon="i-lucide-search"
            placeholder="Cari meja, kursi, nama, atau nomor HP"
            class="w-full"
            @keyup.enter="keHasil"
          />
          <USelect
            v-model="areaPilih"
            :items="pilihanArea"
            aria-label="Area"
            class="w-full"
          />
          <USelect
            v-model="statusPilih"
            :items="pilihanStatus"
            aria-label="Status"
            class="w-full"
          />
        </div>
        <p
          v-if="hasil"
          class="mb-2 text-xs text-muted num"
          role="status"
        >
          {{ hasil.length ? `${angka(hasil.length)} kursi cocok` : 'Tidak ada kursi yang cocok.' }}<template v-if="hasil.length">
            · {{ lantaiAda.map(l => `Lantai ${l}: ${hasil!.filter(k => k.floor === l).length}`).join(', ') }}
          </template>
        </p>
        <EventDenahPeta
          ref="peta"
          :objek="objek.filter(o => o.floor === lantai)"
          :dipilih="dipilih"
          :cocok="cocok"
          @kursi="tekanKursi"
          @meja="tekanMeja"
        />

        <div
          v-if="berdiriBelumBayar.length"
          class="mt-4"
        >
          <AppSectionTitle title="Standing belum bayar" />
          <ul class="divide-y divide-default">
            <li
              v-for="b in berdiriBelumBayar"
              :key="b.id"
            >
              <button
                type="button"
                class="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left text-sm"
                @click="bukaBooking(b.id)"
              >
                <span class="min-w-0 truncate"><b class="text-highlighted">{{ b.name }}</b> · {{ b.standing }} tiket</span>
                <span class="num shrink-0">{{ rupiah(b.total) }}</span>
              </button>
            </li>
          </ul>
        </div>
      </AppPanel>

      <div
        v-if="kursiDipilih.length"
        class="sticky bottom-20 z-10 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-panel border border-default bg-default p-3 shadow-lg lg:bottom-4"
      >
        <span class="text-sm"><b class="text-highlighted num">{{ kursiDipilih.length }} kursi</b> · <span class="num">{{ rupiah(totalDipilih) }}</span></span>
        <span class="flex gap-2">
          <UButton
            color="neutral"
            variant="outline"
            class="min-h-11"
            @click="dipilih = new Set()"
          >
            Batal
          </UButton>
          <UButton
            color="primary"
            class="min-h-11"
            @click="bukaForm('kursi')"
          >
            Booking
          </UButton>
        </span>
      </div>
    </template>

    <ResponsiveSheet
      v-model:open="lembarBuka"
      :title="lembar === 'berdiri' ? 'Tiket standing' : `Booking ${kursiDipilih.length} kursi`"
      detail
    >
      <div class="grid gap-3">
        <AppSeg
          v-model="form.channel"
          :options="[{ value: 'on_the_spot', label: 'On The Spot' }, { value: 'pesan_dulu', label: 'Pesan dulu' }]"
        />
        <div class="grid gap-3 sm:grid-cols-2">
          <UFormField
            label="Nama"
            required
          >
            <UInput
              v-model="form.nama"
              class="w-full"
            />
          </UFormField>
          <UFormField label="No. HP">
            <UInput
              v-model="form.hp"
              type="tel"
              inputmode="tel"
              class="w-full"
            />
          </UFormField>
        </div>

        <template v-if="lembar === 'berdiri'">
          <div class="grid gap-3 sm:grid-cols-2">
            <UFormField :label="`Jumlah tiket (sisa ${kelasStanding?.free ?? 0})`">
              <UInput
                v-model.number="form.berdiri"
                type="number"
                min="1"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Harga per tiket">
              <AppNominal
                v-model="form.hargaBerdiri"
                :disabled="gratis"
              />
            </UFormField>
          </div>
        </template>
        <div
          v-else
          class="grid gap-2 sm:grid-cols-2"
        >
          <UFormField
            v-for="k in kursiDipilih"
            :key="k.id"
            :label="`Lt.${k.floor}${k.meja ? ` · ${k.meja}` : ''} · Kursi ${k.label} (${kelasById.get(k.class_id ?? '')?.name ?? '-'})`"
          >
            <AppNominal
              v-model="form.harga[k.id]"
              :disabled="gratis"
            />
          </UFormField>
        </div>
        <UFormField
          v-if="hargaDiubah"
          label="Alasan harga diubah"
          required
        >
          <UInput
            v-model="form.alasanHarga"
            class="w-full"
          />
        </UFormField>

        <UCheckbox
          v-model="form.tiketOnly"
          label="Ticket Only (tanpa makanan/minuman)"
          class="min-h-11 items-center"
        />
        <UFormField label="Pembayaran">
          <USelect
            v-model="form.metode"
            :items="pilihanBayar"
            class="w-full"
          />
        </UFormField>
        <div
          v-if="gratis"
          class="grid gap-3 sm:grid-cols-2"
        >
          <UFormField
            label="Pemberi izin"
            required
          >
            <UInput
              v-model="form.izin"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Alasan compliment"
            required
          >
            <UInput
              v-model="form.alasanBayar"
              class="w-full"
            />
          </UFormField>
        </div>
        <p class="text-sm">
          Total <b class="text-base text-highlighted num">{{ rupiah(totalForm) }}</b>
        </p>

        <div
          v-if="lembar === 'kursi' && !kasir"
          class="flex flex-wrap items-end gap-2 border-t border-default pt-3"
        >
          <UFormField
            label="Atau kunci kursi (tidak dijual)"
            class="min-w-48 flex-1"
          >
            <UInput
              v-model="alasanKunci"
              placeholder="Alasan, mis. sponsor"
              class="w-full"
            />
          </UFormField>
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-lock"
            :loading="sibuk === 'kunci'"
            :disabled="Boolean(sibuk)"
            @click="kunci"
          >
            Kunci
          </UButton>
        </div>
      </div>
      <template #footer>
        <UButton
          color="primary"
          :loading="sibuk === 'simpan'"
          :disabled="Boolean(sibuk)"
          @click="simpan"
        >
          {{ sibuk === 'simpan' ? 'Memproses…' : form.metode === 'belum' ? 'Tahan kursi (belum bayar)' : 'Simpan & lunas' }}
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          @click="lembar = ''"
        >
          Batal
        </UButton>
      </template>
    </ResponsiveSheet>

    <ResponsiveSheet
      v-model:open="bookingBuka"
      :title="booking?.name ?? 'Pesanan'"
      :description="booking?.phone"
      detail
    >
      <div
        v-if="booking"
        class="grid gap-3 text-sm"
      >
        <div class="flex flex-wrap items-center gap-2">
          <AppStatus
            :color="booking.status === 'Paid' ? 'success' : 'warning'"
            :icon="booking.status === 'Paid' ? 'i-lucide-check' : 'i-lucide-clock'"
          >
            {{ booking.status === 'Paid' ? 'Lunas' : 'Belum bayar' }}
          </AppStatus>
          <AppStatus v-if="booking.ticket_only">
            Ticket Only
          </AppStatus>
          <b class="ms-auto text-base text-highlighted num">{{ rupiah(booking.total) }}</b>
        </div>
        <p class="text-muted">
          <template v-if="kursiBooking.length">
            Kursi {{ kursiBooking.map(k => `${k.label} (Lt.${k.floor})`).join(', ') }}
          </template>
          <template v-if="booking.standing">
            {{ booking.standing }} tiket standing
          </template>
          · {{ booking.channel === 'on_the_spot' ? 'On The Spot' : booking.channel === 'pesan_dulu' ? 'Pesan dulu' : 'Online' }}<template v-if="booking.status === 'Paid' && booking.method">
            · {{ labelMetode(booking.method) }}
          </template>
        </p>
        <template v-if="booking.status === 'Pending' && bolehUbah">
          <p
            v-if="booking.due_at"
            :class="Date.parse(booking.due_at) < Date.now() ? 'font-semibold text-error' : 'text-muted'"
          >
            Batas bayar {{ waktu(booking.due_at) }} WIB<template v-if="Date.parse(booking.due_at) < Date.now()">
              — sudah lewat
            </template>
          </p>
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
      </div>
      <template #footer>
        <UButton
          v-if="booking?.status === 'Pending' && bolehUbah"
          color="primary"
          :loading="sibuk === 'bayar'"
          :disabled="Boolean(sibuk)"
          @click="terimaBayar"
        >
          {{ sibuk === 'bayar' ? 'Memproses…' : 'Terima bayar' }}
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          @click="lihatBooking = ''"
        >
          Tutup
        </UButton>
      </template>
    </ResponsiveSheet>

    <ResponsiveSheet
      v-model:open="kunciBuka"
      :title="`Kursi ${lihatKunci?.label ?? ''} dikunci`"
      :description="lihatKunci?.lock_reason || 'Tidak dijual.'"
    >
      <template #footer>
        <UButton
          v-if="bolehUbah && !kasir"
          color="primary"
          :loading="sibuk === 'buka'"
          :disabled="Boolean(sibuk)"
          @click="bukaKunci"
        >
          Buka kunci
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          @click="lihatKunci = undefined"
        >
          Tutup
        </UButton>
      </template>
    </ResponsiveSheet>
  </div>
</template>
