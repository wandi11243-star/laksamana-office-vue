<!--
  One ticket order: money, seats and payment history first; taking a payment,
  e-tickets, moving seats, refund and cancelling are each their own step. Used
  by the seat map and by the order list.
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { JENIS_PESANAN, METODE_TIKET, jenisPesanan, isiCatatan, judulEkstra, kelompokKursi, labelAksi, labelMetode, labelSumber, ringkasKursi, sudahDibayar, tautanWa, waktuWib } from '~/utils/event-denah'
import type { BuktiBayar, JenisPesanan, KursiEkstra, PembayaranTiket, PesananTiket, TambahanTiket } from '~/utils/event-denah'
import { manajemenEvent } from '~/utils/layar/event'
import { rupiah } from '~/utils/format'

const props = defineProps<{
  pesanan?: PesananTiket
  eventId: string
  bolehUbah: boolean
  langsungBayar?: boolean
  /** the plan can show the stage from a seat (3D) */
  bisaView?: boolean
}>()
const emit = defineEmits<{
  tutup: []
  selesai: []
  /** the stage from this order's seats, only to look */
  view: [ids: string[]]
}>()

const toast = useToast()
const loket = useLoketTiket(() => props.eventId)
/** '' = the order itself; the others are one action each. */
const langkah = ref<'' | 'bayar' | 'batal' | 'refund' | 'pindah' | 'tambah' | 'tukar' | 'tiket' | 'ubahBayar' | 'hapusBayar' | 'harga' | 'hapus' | 'kontak' | 'batalTambah' | 'mejaEkstra' | 'hapusKursi'>('')
/** The seat map and the e-tickets open in their own sheet, in place of this one. */
const lain = computed(() => ['pindah', 'tambah', 'tukar', 'tiket', 'mejaEkstra', 'hapusKursi'].includes(langkah.value))
/** The seat map takes the whole sheet's place while seats are being moved. */
const buka = computed({ get: () => Boolean(props.pesanan) && !lain.value, set: (v) => {
  // closing to make way for another sheet is not the user closing the order
  if (!v && !lain.value) emit('tutup')
} })

const berkas = ref<File | null>(null)
const terima = ref({ metode: 'qris_bri', nominal: '', izin: '', alasan: '', batal: '', hangus: false })
const refund = ref({ nominal: '', metode: 'transfer_uob', alasan: '' })
/** an action as a tile: icon above the word, easy to hit with a thumb */
const KOTAK = 'min-h-16 flex-col justify-center gap-1.5 text-center'
const METODE_KEMBALI = METODE_TIKET.filter(m => m.value !== 'compliment')
/** shown after the order sheet closed */
const bukti = ref<BuktiBayar>()
/** One key per opened order: pressing again after a lost answer cannot pay twice. */
let kunci = ''
watch(() => props.pesanan?.id, () => {
  langkah.value = props.langsungBayar ? 'bayar' : ''
  terima.value = { metode: 'qris_bri', nominal: '', izin: '', alasan: '', batal: '', hangus: false }
  berkas.value = null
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
/** the summary card and the seat numbers take the colour of the order's state */
const RUPA: Record<string, { kartu: string, ikon: string, kursi: string }> = {
  success: { kartu: 'border-success/30 bg-success/10', ikon: 'bg-success text-white', kursi: 'bg-meja-confirmed text-white' },
  info: { kartu: 'border-info/30 bg-info/10', ikon: 'bg-info text-white', kursi: 'bg-meja-dp text-white' },
  warning: { kartu: 'border-warning/30 bg-warning/10', ikon: 'bg-warning text-white', kursi: 'bg-meja-pending text-meja-pending-ink' },
  neutral: { kartu: 'border-default bg-muted', ikon: 'bg-elevated text-muted', kursi: 'bg-elevated text-muted' },
}
const rupa = computed(() => RUPA[status.value.color] ?? RUPA.neutral!)
const jumlahTiket = computed(() => props.pesanan?.tickets ?? (props.pesanan?.seats.length ?? 0) + (props.pesanan?.standing ?? 0))
const masuk = computed(() => props.pesanan?.arrived ?? 0)
const persen = computed(() => (props.pesanan?.total ? Math.min(100, Math.round((props.pesanan.paid / props.pesanan.total) * 100)) : 0))
const riwayat = computed(() => props.pesanan?.payments ?? [])

const kursi = computed(() => kelompokKursi(props.pesanan?.seats ?? []))
/** A reminder while money is still owed, a confirmation once it is paid. */
const wa = computed(() => {
  const p = props.pesanan
  if (!p || (!belum.value && p.status !== 'Paid')) return ''
  const tempat = [ringkasKursi(p.seats), p.standing ? `${p.standing} tiket tanpa kursi` : ''].filter(Boolean).join(' · ')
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
    const slip = t.metode === 'compliment' ? null : berkas.value
    if (slip) {
      await loket.unggahBukti(p.id, slip).catch((e) => {
        toast.add({ title: `Pembayaran tersimpan, tapi bukti bayar gagal diunggah: ${apiErrorMessage(e)}`, color: 'warning', duration: 10000 })
      })
    }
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
const adaAksi = computed(() => langkah.value === 'refund' || langkah.value === 'kontak' || langkah.value === 'batalTambah' || bisaPulih.value || Boolean(langkahKoreksi.value)
  || (belum.value && props.bolehUbah && (langkah.value !== '' || !menunggu.value)))
const bisaPindah = computed(() => props.bolehUbah && Boolean(props.pesanan?.seats.some(k => k.id))
  && (props.pesanan?.status === 'Paid' || belum.value))
/** A guest who paid, or still has to, may see the stage from their seats again. */
const kursiView = computed(() => (props.pesanan?.seats ?? []).filter(k => k.id)
  .sort((a, b) => a.floor.localeCompare(b.floor) || a.label.localeCompare(b.label, 'id', { numeric: true }))
  .map(k => k.id))
const bisaLihat = computed(() => Boolean(props.bisaView) && kursiView.value.length > 0
  && props.pesanan?.status !== 'Failed' && props.pesanan?.status !== 'Refunded')
/** more seats for a group that grew; only orders the crew made */
const bisaTambah = computed(() => props.bolehUbah && Boolean(props.pesanan?.box_office) && !menunggu.value
  && (props.pesanan?.status === 'Paid' || belum.value))
function selesaiPindah() {
  emit('selesai')
  langkah.value = ''
}
// ── corrections: Manajemen, Finance or Reservasi, the server checks again ──
const me = useMe()
/** A live office order with no refund waiting: its money can still be put right. */
const bisaDikoreksi = computed(() => Boolean(props.pesanan?.box_office) && !menunggu.value && ['Paid', 'Pending'].includes(props.pesanan?.status ?? ''))
const bolehKoreksi = computed(() => bisaDikoreksi.value && (manajemenEvent(me.value) || Boolean(me.value?.modules.includes('finance'))
  || Boolean(props.bolehUbah && me.value?.modules.includes('reservasi'))))
const koreksi = ref({ key: '', metode: '', nominal: '', total: '', alasan: '' })
function mulai(ke: 'ubahBayar' | 'hapusBayar' | 'harga' | 'hapus', r?: PembayaranTiket) {
  koreksi.value = { key: r?.key ?? '', metode: r?.method ?? '', nominal: String(r?.amount ?? ''), total: String(props.pesanan?.total ?? ''), alasan: 'Salah input' }
  langkah.value = ke
}
const TOMBOL = { ubahBayar: 'Simpan pembayaran', hapusBayar: 'Hapus pembayaran', harga: 'Simpan harga', hapus: 'Hapus pesanan' }
const langkahKoreksi = computed(() => (langkah.value in TOMBOL ? langkah.value as keyof typeof TOMBOL : undefined))
function simpanKoreksi() {
  const k = koreksi.value
  const jenis = langkahKoreksi.value
  const reason = k.alasan.trim()
  if (!jenis) return
  if (!reason) return toast.add({ title: 'Isi alasannya.', color: 'error' })
  const id = props.pesanan!.id
  const nominal = Number(k.nominal) || 0
  const total = Number(k.total) || 0
  if (jenis === 'ubahBayar' && nominal < 1) return toast.add({ title: 'Isi nominalnya.', color: 'error' })
  if (jenis === 'harga' && total < 1) return toast.add({ title: 'Isi harganya.', color: 'error' })
  return jalankan(jenis, () => jenis === 'hapusBayar'
    ? loket.batalBayar(id, reason, k.key || undefined)
    : loket.koreksi(id, jenis === 'hapus'
        ? { reason, remove: true }
        : jenis === 'harga' ? { reason, total } : { reason, payment: { key: k.key, method: k.metode, amount: nominal } }),
  jenis === 'hapus' ? 'Pesanan dihapus, kursinya kosong lagi.' : 'Koreksi tersimpan.')
}
const kontak = ref({ nama: '', hp: '', jenis: 'paket' as JenisPesanan, voucher: '' })
function mulaiKontak() {
  kontak.value = { nama: props.pesanan?.name ?? '', hp: props.pesanan?.phone ?? '', jenis: jenisPesanan(props.pesanan ?? {}),
    voucher: props.pesanan?.voucher ?? '' }
  langkah.value = 'kontak'
}
function simpanKontak() {
  const nama = kontak.value.nama.trim()
  if (!nama) return toast.add({ title: 'Nama pemesan wajib diisi.', color: 'error' })
  const id = props.pesanan!.id
  return jalankan('kontak', () => loket.kontak(id, { name: nama, phone: kontak.value.hp.trim(), jenis: kontak.value.jenis, voucher: kontak.value.voucher.trim() }), 'Data pesanan tersimpan.')
}
// ── taking an action back; the server refuses once a seat went to someone else ──
const bisaPulih = computed(() => props.bolehUbah && Boolean(props.pesanan?.box_office) && props.pesanan?.status === 'Failed')
function pulihkan() {
  const id = props.pesanan!.id
  return jalankan('pulih', () => loket.pulihkan(id), 'Pesanan dipulihkan.')
}
const ekstraDipilih = ref<KursiEkstra>()
function mulaiMeja(e: KursiEkstra) {
  ekstraDipilih.value = e
  langkah.value = 'mejaEkstra'
}
const tambahan = ref<TambahanTiket>()
function mintaBatalTambah(t: TambahanTiket) {
  tambahan.value = t
  langkah.value = 'batalTambah'
}
function batalTambah() {
  const id = props.pesanan!.id
  const key = tambahan.value!.key
  return jalankan('batalTambah', () => loket.batalTambah(id, key), 'Tambahan dibatalkan, kursinya kosong lagi.')
}
/** newest first */
const catatan = computed(() => [...(props.pesanan?.log ?? [])].reverse())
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
        variant="outline"
        icon="i-lucide-arrow-left"
        class="min-h-11 justify-self-start"
        @click="langkah = ''"
      >
        Kembali ke pesanan
      </UButton>

      <div
        class="rounded-panel border p-4"
        :class="rupa.kartu"
      >
        <div class="flex items-center gap-3">
          <span
            class="flex size-11 shrink-0 items-center justify-center rounded-full"
            :class="rupa.ikon"
          >
            <UIcon
              :name="status.icon"
              class="size-5"
            />
          </span>
          <div class="min-w-0">
            <p class="text-sm font-semibold text-highlighted">
              {{ status.label }} · {{ jumlahTiket }} tiket<template v-if="pesanan.promo">
                · Promo {{ pesanan.promo }}
              </template>
            </p>
            <p class="text-2xl font-bold text-highlighted num">
              {{ rupiah(pesanan.free_value || pesanan.total) }}
            </p>
            <p
              v-if="pesanan.free_value"
              class="text-sm text-muted"
            >
              Compliment · tamu tidak membayar
            </p>
            <EventJenisTiket
              :ticket-only="pesanan.ticket_only"
              :open-bill="pesanan.open_bill"
              :voucher="pesanan.voucher"
              :voucher-makan="pesanan.voucher_makan"
              size="lg"
              class="mt-1"
            />
          </div>
        </div>
        <template v-if="belum">
          <div
            class="mt-3 h-2 overflow-hidden rounded-full bg-default"
            aria-hidden="true"
          >
            <div
              class="h-full rounded-full bg-success"
              :style="{ width: `${persen}%` }"
            />
          </div>
          <div class="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 num">
            <span class="text-muted">Dibayar <b class="text-highlighted">{{ rupiah(pesanan.paid) }}</b></span>
            <span class="text-muted">Sisa <b class="text-error">{{ rupiah(pesanan.remaining) }}</b></span>
          </div>
          <p
            v-if="pesanan.due_at"
            class="mt-1 text-xs"
            :class="lewat ? 'font-semibold text-error' : 'text-muted'"
          >
            Batas bayar {{ waktuWib(pesanan.due_at) }} WIB<template v-if="lewat">
              — sudah lewat
            </template>
          </p>
        </template>
        <AppStatus
          v-if="masuk"
          :color="masuk < jumlahTiket ? 'info' : 'success'"
          icon="i-lucide-door-open"
          class="mt-3"
        >
          {{ masuk < jumlahTiket ? `Masuk ${masuk}/${jumlahTiket}` : 'Sudah masuk' }}
        </AppStatus>
        <AppStatus
          v-if="menunggu"
          color="warning"
          icon="i-lucide-hourglass"
          class="mt-3"
        >
          Refund diajukan
        </AppStatus>
      </div>

      <template v-if="!langkah">
        <UAlert
          v-if="pesanan.refund && (menunggu || pesanan.status === 'Refunded')"
          :color="menunggu ? 'warning' : 'neutral'"
          variant="soft"
          icon="i-lucide-undo-2"
          :title="`${menunggu ? 'Refund diajukan' : 'Direfund'} ${rupiah(pesanan.refund.amount)}${pesanan.refund.method ? ` lewat ${labelMetode(pesanan.refund.method)}` : ''}`"
          :description="`${pesanan.refund.reason || 'Tanpa alasan'}${menunggu ? ' — menunggu keputusan Manajemen di Approval.' : ''}`"
        />
        <section v-if="kursi.length || pesanan.standing || pesanan.extras?.length">
          <AppSectionTitle title="Kursi" />
          <ul class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <li
              v-for="g in kursi"
              :key="`${g.floor}|${g.meja}`"
              class="min-w-0 rounded-panel border border-default p-3"
            >
              <p class="mb-2 flex items-center justify-between gap-2">
                <b class="min-w-0 truncate text-highlighted">{{ g.nama }}</b>
                <span class="shrink-0 rounded-md bg-muted px-2 py-0.5 text-xs text-muted">Lantai {{ g.floor }} · {{ g.nomor.length }} kursi</span>
              </p>
              <span class="flex flex-wrap gap-1.5">
                <span
                  v-for="n in g.nomor"
                  :key="n"
                  class="flex size-9 items-center justify-center rounded-full text-xs font-bold num"
                  :class="rupa.kursi"
                >{{ n }}</span>
              </span>
            </li>
            <li
              v-if="pesanan.standing"
              class="rounded-panel border border-default p-3"
            >
              <b class="block text-highlighted">Tanpa kursi</b>
              <span class="num">{{ pesanan.standing }} orang</span>
            </li>
            <li
              v-for="e in pesanan.extras ?? []"
              :key="e.line"
              class="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-panel border border-default p-3"
            >
              <span class="min-w-0">
                <b class="block break-words text-highlighted">{{ judulEkstra(e) }}</b>
                <span class="num">{{ e.qty }} orang · {{ e.tier }} · {{ e.price ? rupiah(e.price) : 'Free' }}</span>
              </span>
              <UButton
                v-if="bisaTambah"
                :color="e.meja ? 'neutral' : 'primary'"
                variant="outline"
                icon="i-lucide-map-pin"
                class="min-h-11"
                @click="mulaiMeja(e)"
              >
                {{ e.meja ? 'Ganti meja' : 'Pilih meja' }}
              </UButton>
            </li>
          </ul>
        </section>

        <section v-if="pesanan.additions?.length && bisaTambah">
          <AppSectionTitle title="Tambahan" />
          <ul class="grid gap-2">
            <li
              v-for="t in pesanan.additions"
              :key="t.key"
              class="flex items-center justify-between gap-3 rounded-panel bg-muted p-3"
            >
              <span class="min-w-0">
                <b class="block break-words text-highlighted">{{ t.note }}</b>
                <span class="block text-xs text-muted num">{{ rupiah(t.amount) }} · {{ waktuWib(t.at) }} · {{ t.by }}</span>
              </span>
              <UButton
                color="neutral"
                variant="outline"
                icon="i-lucide-undo-2"
                class="min-h-11 shrink-0"
                @click="mintaBatalTambah(t)"
              >
                Batalkan
              </UButton>
            </li>
          </ul>
        </section>

        <section v-if="riwayat.length">
          <AppSectionTitle title="Pembayaran" />
          <ul class="grid gap-2">
            <li
              v-for="r in riwayat"
              :key="r.key"
              class="flex items-center gap-3 rounded-panel bg-muted p-3"
            >
              <span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-default text-muted">
                <UIcon
                  :name="r.void ? 'i-lucide-ban' : 'i-lucide-banknote'"
                  class="size-4"
                />
              </span>
              <span class="min-w-0 flex-1">
                <b
                  class="block text-highlighted"
                  :class="r.void ? 'line-through' : ''"
                >{{ r.amount < 0 ? 'Uang kembali · ' : '' }}{{ labelMetode(r.method) }}</b>
                <span class="block text-xs text-muted">{{ r.at ? waktuWib(r.at) : '—' }}<template v-if="r.by"> · {{ r.by }}</template><template v-if="r.void"> · dibatalkan</template></span>
              </span>
              <b
                class="shrink-0 num"
                :class="r.void ? 'text-muted line-through' : 'text-highlighted'"
              >{{ rupiah(r.amount) }}</b>
              <span
                v-if="bolehKoreksi && !r.void && r.amount >= 0"
                class="flex shrink-0 gap-1"
              >
                <UButton
                  v-if="r.method !== 'compliment'"
                  color="neutral"
                  variant="outline"
                  icon="i-lucide-pencil"
                  aria-label="Ubah pembayaran"
                  class="size-11 justify-center"
                  @click="mulai('ubahBayar', r)"
                />
                <UButton
                  color="error"
                  variant="outline"
                  icon="i-lucide-trash-2"
                  aria-label="Hapus pembayaran"
                  class="size-11 justify-center"
                  @click="mulai('hapusBayar', r)"
                />
              </span>
            </li>
          </ul>
        </section>

        <EventBukti
          v-if="pesanan.box_office && (pesanan.proofs?.length || (bolehUbah && riwayat.length))"
          :key="pesanan.id"
          :order-id="pesanan.id"
          :event-id="eventId"
          :daftar="pesanan.proofs ?? []"
          :boleh-ubah="bolehUbah"
          :segarkan="() => emit('selesai')"
        />

        <div
          v-if="wa || bisaPindah || bisaRefund || bolehKoreksi || bisaLihat || pesanan.status === 'Paid' || (pesanan.box_office && bolehUbah)"
          class="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]"
        >
          <UButton
            v-if="bisaLihat"
            color="neutral"
            variant="soft"
            icon="i-lucide-eye"
            :class="KOTAK"
            @click="emit('view', kursiView)"
          >
            View dari kursi
          </UButton>
          <UButton
            v-if="pesanan.box_office && bolehUbah"
            color="neutral"
            variant="soft"
            icon="i-lucide-user-pen"
            :class="KOTAK"
            @click="mulaiKontak"
          >
            Ubah data pesanan
          </UButton>
          <UButton
            v-if="pesanan.status === 'Paid'"
            color="primary"
            variant="soft"
            icon="i-lucide-qr-code"
            :class="KOTAK"
            @click="langkah = 'tiket'"
          >
            E-ticket
          </UButton>
          <UButton
            v-if="bisaTambah"
            color="primary"
            variant="soft"
            icon="i-lucide-armchair"
            :class="KOTAK"
            @click="langkah = 'tambah'"
          >
            Tambah meja
          </UButton>
          <UButton
            v-if="bisaTambah"
            color="info"
            variant="soft"
            icon="i-lucide-arrow-up-down"
            :class="KOTAK"
            @click="langkah = 'tukar'"
          >
            Upgrade / downgrade
          </UButton>
          <UButton
            v-if="bisaPindah"
            color="info"
            variant="soft"
            icon="i-lucide-arrow-left-right"
            :class="KOTAK"
            @click="langkah = 'pindah'"
          >
            Pindah kursi
          </UButton>
          <UButton
            v-if="bisaTambah"
            color="error"
            variant="soft"
            icon="i-lucide-eraser"
            :class="KOTAK"
            @click="langkah = 'hapusKursi'"
          >
            Hapus kursi
          </UButton>
          <UButton
            v-if="wa"
            :to="wa"
            target="_blank"
            color="success"
            variant="soft"
            icon="i-lucide-message-circle"
            :class="KOTAK"
          >
            WhatsApp
          </UButton>
          <UButton
            v-if="bisaRefund"
            color="warning"
            variant="soft"
            icon="i-lucide-undo-2"
            :class="KOTAK"
            @click="langkah = 'refund'"
          >
            Refund
          </UButton>
          <UButton
            v-if="belum && bolehUbah && !menunggu"
            color="error"
            variant="soft"
            icon="i-lucide-x"
            :class="KOTAK"
            @click="langkah = 'batal'"
          >
            Batalkan
          </UButton>
          <UButton
            v-if="bolehKoreksi"
            color="neutral"
            variant="soft"
            icon="i-lucide-pencil"
            :class="KOTAK"
            @click="mulai('harga')"
          >
            Ubah harga
          </UButton>
          <UButton
            v-if="bolehKoreksi"
            color="error"
            variant="soft"
            icon="i-lucide-trash-2"
            :class="KOTAK"
            @click="mulai('hapus')"
          >
            Hapus pesanan
          </UButton>
        </div>

        <section v-if="catatan.length">
          <AppSectionTitle title="Riwayat aktivitas" />
          <ol class="grid gap-2">
            <li
              v-for="(c, i) in catatan"
              :key="i"
              class="min-w-0 border-s-2 border-accented ps-3"
            >
              <b class="block text-highlighted">{{ labelAksi(c.action) }}</b>
              <span
                v-if="c.note"
                class="block break-words text-toned"
              >{{ isiCatatan(c.note) }}</span>
              <span class="block text-xs text-muted">{{ c.at ? waktuWib(c.at) : '—' }}<template v-if="c.by"> · {{ c.by }}</template></span>
            </li>
          </ol>
        </section>
      </template>

      <EventBayarPilih
        v-else-if="langkah === 'bayar'"
        v-model:metode="terima.metode"
        v-model:nominal="terima.nominal"
        v-model:izin="terima.izin"
        v-model:alasan="terima.alasan"
        v-model:berkas="berkas"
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
        v-else-if="langkah === 'kontak'"
        class="grid gap-3"
      >
        <UFormField
          label="Nama"
          required
        >
          <UInput
            v-model="kontak.nama"
            class="w-full"
          />
        </UFormField>
        <UFormField label="No. HP">
          <UInput
            v-model="kontak.hp"
            type="tel"
            inputmode="tel"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Menu tamu">
          <USelect
            v-model="kontak.jenis"
            :items="JENIS_PESANAN.map(j => ({ value: j.value, label: j.label }))"
            class="w-full"
          />
        </UFormField>
        <UFormField
          label="Nomor voucher snack"
          help="Boleh dikosongkan. Bonus, tidak menambah tagihan."
        >
          <UInput
            v-model="kontak.voucher"
            maxlength="200"
            placeholder="Misalnya 001, 002, 003"
            class="w-full"
          />
        </UFormField>
        <UButton
          v-if="bisaTambah"
          color="neutral"
          variant="outline"
          icon="i-lucide-armchair"
          class="min-h-12 justify-center"
          @click="langkah = 'tambah'"
        >
          Tambah meja atau kursi
        </UButton>
      </div>

      <div
        v-else-if="langkahKoreksi"
        class="grid gap-3"
      >
        <template v-if="langkah === 'ubahBayar'">
          <UFormField label="Nominal yang diterima">
            <AppNominal
              v-model="koreksi.nominal"
              size="xl"
              class="w-full"
            />
          </UFormField>
          <div
            class="grid grid-cols-3 gap-2"
            role="radiogroup"
            aria-label="Metode bayar"
          >
            <UButton
              v-for="m in METODE_KEMBALI"
              :key="m.value"
              :color="koreksi.metode === m.value ? 'primary' : 'neutral'"
              :variant="koreksi.metode === m.value ? 'solid' : 'outline'"
              role="radio"
              :aria-checked="koreksi.metode === m.value"
              class="min-h-12 justify-center px-2 text-center text-xs whitespace-normal sm:text-sm"
              @click="koreksi.metode = m.value"
            >
              {{ m.label }}
            </UButton>
          </div>
          <p class="text-muted">
            Kalau jadi kurang dari total, pesanan kembali belum lunas dan e-ticket lamanya tidak berlaku.
          </p>
        </template>
        <UFormField
          v-else-if="langkah === 'harga'"
          label="Harga seluruh pesanan"
          help="Tidak boleh di bawah uang yang sudah diterima. Kalau jadi kurang bayar, e-ticket lamanya tidak berlaku."
        >
          <AppNominal
            v-model="koreksi.total"
            size="xl"
            class="w-full"
          />
        </UFormField>
        <p
          v-else-if="langkah === 'hapusBayar'"
          class="text-muted"
        >
          Catatan uang ini dicoret. Pesanan yang tadinya lunas kembali belum lunas; kursinya tetap dipegang.
        </p>
        <p
          v-else
          class="text-muted"
        >
          Semua pembayarannya dicoret, tiketnya tidak berlaku, dan kursinya kosong lagi. Bisa dipulihkan selama kursinya belum diambil orang lain.
        </p>
        <UFormField
          label="Alasan"
          required
        >
          <UInput
            v-model="koreksi.alasan"
            class="w-full"
          />
        </UFormField>
      </div>

      <p
        v-else-if="langkah === 'batalTambah' && tambahan"
        class="text-toned"
      >
        <b class="text-highlighted">{{ tambahan.note }}</b> dilepas dari pesanan ini dan kursinya kosong lagi. Kalau tambahannya sudah dibayar, pembayaran {{ rupiah(tambahan.amount) }} itu ikut dicoret.
      </p>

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
      <EventTandaiMasuk
        v-if="pesanan && !langkah"
        :pesanan="pesanan"
        :event-id="eventId"
        :segarkan="() => emit('selesai')"
        class="col-span-2 min-h-12 justify-center"
        @selesai="emit('tutup')"
      />
      <EventTandaiMasuk
        v-if="pesanan && !langkah"
        batal
        :pesanan="pesanan"
        :event-id="eventId"
        :segarkan="() => emit('selesai')"
        class="col-span-2 min-h-12 justify-center"
        @selesai="emit('tutup')"
      />
      <EventTamuPulang
        v-if="pesanan && !langkah"
        :pesanan="pesanan"
        :event-id="eventId"
        :segarkan="() => emit('selesai')"
        class="col-span-2 min-h-12 justify-center"
        @selesai="emit('tutup')"
      />
      <EventTamuPulang
        v-if="pesanan && !langkah"
        balik
        :pesanan="pesanan"
        :event-id="eventId"
        :segarkan="() => emit('selesai')"
        class="col-span-2 min-h-12 justify-center"
        @selesai="emit('tutup')"
      />
      <UButton
        v-if="bisaPulih && !langkah"
        color="primary"
        icon="i-lucide-undo-2"
        class="col-span-2 min-h-12 justify-center"
        :loading="sibuk === 'pulih'"
        :disabled="Boolean(sibuk)"
        @click="pulihkan"
      >
        {{ sibuk === 'pulih' ? 'Memproses…' : 'Pulihkan pesanan' }}
      </UButton>
      <UButton
        v-if="langkah === 'batalTambah'"
        color="error"
        class="col-span-2 min-h-12 justify-center"
        :loading="sibuk === 'batalTambah'"
        :disabled="Boolean(sibuk)"
        @click="batalTambah"
      >
        {{ sibuk === 'batalTambah' ? 'Memproses…' : 'Batalkan tambahan' }}
      </UButton>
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
        v-if="langkah === 'kontak'"
        color="primary"
        class="col-span-2 min-h-12 justify-center"
        :loading="sibuk === 'kontak'"
        :disabled="Boolean(sibuk)"
        @click="simpanKontak"
      >
        {{ sibuk === 'kontak' ? 'Memproses…' : 'Simpan data' }}
      </UButton>
      <UButton
        v-if="langkahKoreksi"
        :color="langkah === 'hapus' || langkah === 'hapusBayar' ? 'error' : 'primary'"
        class="col-span-2 min-h-12 justify-center"
        :loading="sibuk === langkah"
        :disabled="Boolean(sibuk)"
        @click="simpanKoreksi"
      >
        {{ sibuk === langkah ? 'Memproses…' : TOMBOL[langkahKoreksi] }}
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
  <EventTambahKursi
    v-if="pesanan && langkah === 'tambah'"
    :pesanan="pesanan"
    :event-id="eventId"
    @tutup="langkah = ''"
    @selesai="selesaiPindah"
  />
  <EventHapusKursi
    v-if="pesanan && langkah === 'hapusKursi'"
    :pesanan="pesanan"
    :event-id="eventId"
    @tutup="langkah = ''"
    @selesai="selesaiPindah"
    @semua="belum && !pesanan.paid ? langkah = 'batal' : mulai('hapus')"
  />
  <EventMejaEkstra
    v-if="pesanan && ekstraDipilih && langkah === 'mejaEkstra'"
    :pesanan="pesanan"
    :ekstra="ekstraDipilih"
    :event-id="eventId"
    @tutup="langkah = ''"
    @selesai="selesaiPindah"
  />
  <EventTukarTiket
    v-if="pesanan && langkah === 'tukar'"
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
