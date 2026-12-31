<!--
  Tab "Pesanan" of a ticketed event: every order, searched and paged by the
  server, with the search kept in the address. Opening one takes the payment.
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { METODE_TIKET, judulEkstra, labelMetode, kelompokKursi, labelSumber, waktuWib } from '~/utils/event-denah'
import type { PesananTiket } from '~/utils/event-denah'
import type { UrutKolom } from '~/utils/urut-tabel'
import { angka, rupiah } from '~/utils/format'

const props = defineProps<{ eventId: string, bolehUbah: boolean }>()
const emit = defineEmits<{ berubah: [] }>()

const route = useRoute()
const me = useMe()
const router = useRouter()
const loket = useLoketTiket(() => props.eventId)

/** A filter kept in the address; changing it goes back to page 1. */
const diAlamat = (kunci: string, bawaan: string) => computed({
  get: () => String(route.query[kunci] ?? bawaan),
  set: (v: string) => {
    void router.replace({ query: { ...route.query, [kunci]: v === bawaan ? undefined : v, hal: kunci === 'hal' && v !== bawaan ? v : undefined } })
  },
})
const q = diAlamat('q', '')
const kolom = diAlamat('kolom', 'semua')
const status = diAlamat('status', 'semua')
const kelas = diAlamat('kelas', 'semua')
const metode = diAlamat('metode', 'semua')
const halQ = diAlamat('hal', '1')
const hal = computed({ get: () => Number(halQ.value) || 1, set: v => (halQ.value = String(v)) })

// Column headers sort on the server: the plugin's own sort would only order this page.
const URUT = ['name', 'seats', 'tickets', 'total', 'paid', 'remaining', 'status']
const sort = computed(() => (URUT.includes(String(route.query.sort)) ? String(route.query.sort) : undefined))
const dir = computed(() => (sort.value ? (route.query.dir === 'desc' ? 'desc' : 'asc') : undefined))
function urutkan(e: Event) {
  const d = (e as CustomEvent<UrutKolom>).detail
  e.preventDefault()
  const kunci = d.arah ? URUT[d.indeks] : undefined
  void router.replace({ query: { ...route.query, sort: kunci, dir: kunci && d.arah === 'desc' ? 'desc' : undefined, hal: undefined } })
}
const per = ref(20)

const ketik = ref(q.value)
let tunda: ReturnType<typeof setTimeout> | undefined
watch(ketik, (v) => {
  clearTimeout(tunda)
  tunda = setTimeout(() => (q.value = v.trim()), 400)
})
onBeforeUnmount(() => clearTimeout(tunda))

const pilih = (v: string) => (v === 'semua' ? undefined : v)
const query = computed(() => ({
  q: q.value || undefined, kolom: kolom.value, status: pilih(status.value), category: pilih(kelas.value), method: pilih(metode.value), sort: sort.value, dir: dir.value, page: hal.value, perPage: per.value,
}))
const { data, error, status: muat, refresh } = useAsyncData(`event-tix-pesanan-${props.eventId}`, () => loket.pesanan(query.value), { watch: [query] })

const baris = computed(() => data.value?.data ?? [])
const total = computed(() => Number(data.value?.meta?.total ?? 0))
const kategori = computed(() => (data.value?.meta?.categories ?? []) as { key: string, name: string, tickets: number, arrived: number }[])
const totalTiket = computed(() => kategori.value.reduce((a, k) => a + k.tickets, 0))
const totalMasuk = computed(() => kategori.value.reduce((a, k) => a + k.arrived, 0))
const pilihanKelas = computed(() => [{ value: 'semua', label: 'Semua kategori tiket' }, ...kategori.value.map(k => ({ value: k.key, label: k.name }))])
const KOLOM = [
  { value: 'semua', label: 'Semua kolom' },
  { value: 'meja', label: 'Meja' },
  { value: 'kursi', label: 'Nomor kursi' },
  { value: 'nama', label: 'Nama' },
  { value: 'hp', label: 'Nomor HP' },
]
const STATUS = [{ value: 'semua', label: 'Pesanan aktif' }, { value: 'belum', label: 'Belum bayar' }, { value: 'dp', label: 'DP' }, { value: 'lunas', label: 'Lunas' }, { value: 'batal', label: 'Dibatalkan' }, { value: 'refund', label: 'Direfund' }]
const METODE = [{ value: 'semua', label: 'Semua metode' }, ...METODE_TIKET]

const lihat = ref('')
/** The row's "Terima bayar" opens the sheet straight on the payment. */
const langsungBayar = ref(false)
const bisaBayar = (p: PesananTiket) => p.status === 'Pending' && p.box_office && props.bolehUbah && !p.refund
function buka(p: PesananTiket, bayar = false) {
  langsungBayar.value = bayar
  lihat.value = p.id
}
const pesanan = computed(() => baris.value.find(b => b.id === lihat.value))
async function sesudahUbah() {
  await refresh()
  emit('berubah')
}

const lewat = (p: PesananTiket) => p.status === 'Pending' && Boolean(p.due_at && Date.parse(p.due_at) < Date.now())
const tampilStatus = (p: PesananTiket) => p.refund && p.status !== 'Refunded'
  ? { teks: 'Refund diajukan', color: 'warning' as const, icon: 'i-lucide-hourglass' }
  : p.status === 'Paid'
    ? { teks: 'Lunas', color: 'success' as const, icon: 'i-lucide-check' }
    : p.status === 'Pending'
      ? lewat(p)
        ? { teks: 'Lewat batas', color: 'error' as const, icon: 'i-lucide-alarm-clock' }
        : p.paid
          ? { teks: 'DP', color: 'info' as const, icon: 'i-lucide-circle-dashed' }
          : { teks: 'Belum bayar', color: 'warning' as const, icon: 'i-lucide-clock' }
      : { teks: p.status === 'Refunded' ? 'Direfund' : 'Dibatalkan', color: 'neutral' as const, icon: 'i-lucide-x' }
/** One label per table (or loose chairs) with every chair number, then the people without a chair. */
const tempat = (p: PesananTiket) => [
  ...kelompokKursi(p.seats).map(g => ({
    lantai: `Lt.${g.floor}`,
    teks: `${g.meja ? `${g.nama} · kursi` : 'Kursi'} ${g.nomor.join(', ')}`,
  })),
  ...(p.standing ? [{ lantai: '', teks: `Tanpa kursi · ${angka(p.standing)} orang` }] : []),
  ...(p.extras ?? []).map(e => ({ lantai: '', teks: `${judulEkstra(e)} · ${angka(e.qty)} orang${e.price ? '' : ' (free)'}` })),
]
const jumlahTiket = (p: PesananTiket) => p.tickets ?? p.seats.length + p.standing

const belumMasuk = (p: PesananTiket) => jumlahTiket(p) - (p.arrived ?? 0)
</script>

<template>
  <AppPanel
    title="Daftar pesanan"
    icon="i-lucide-receipt-text"
    :count="total"
  >
    <div
      v-if="kategori.length"
      class="mb-3 grid grid-cols-2 gap-3 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none"
    >
      <AppStat
        label="Total tiket"
        :value="angka(totalTiket)"
        satuan="tiket"
        :sub="`${angka(totalMasuk)} sudah masuk`"
      />
      <AppStat
        v-for="k in kategori"
        :key="k.key"
        :label="k.name"
        :value="angka(k.tickets)"
        satuan="tiket"
        :sub="`${angka(k.arrived)} sudah masuk`"
        tone="info"
      />
    </div>
    <UButton
      v-if="me?.modules.includes('event')"
      to="/event/checkin"
      color="neutral"
      variant="outline"
      icon="i-lucide-scan-line"
      class="mb-3 min-h-11"
    >
      Check-in tamu
    </UButton>

    <div class="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      <UInput
        v-model="ketik"
        icon="i-lucide-search"
        placeholder="Cari meja, kursi, nama, HP"
        aria-label="Cari pesanan"
        class="w-full sm:col-span-2 lg:col-span-1"
      />
      <USelect
        v-model="kolom"
        :items="KOLOM"
        aria-label="Cari di kolom"
        class="w-full"
      />
      <USelect
        v-model="status"
        :items="STATUS"
        aria-label="Status"
        class="w-full"
      />
      <USelect
        v-model="kelas"
        :items="pilihanKelas"
        aria-label="Kategori tiket"
        class="w-full"
      />
      <USelect
        v-model="metode"
        :items="METODE"
        aria-label="Metode bayar"
        class="w-full"
      />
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
      v-else-if="!data && muat !== 'success'"
      class="h-64 w-full"
    />
    <p
      v-else-if="!baris.length"
      class="py-6 text-center text-sm text-muted"
    >
      Tidak ada pesanan yang cocok.
    </p>
    <template v-else>
      <div class="hidden overflow-hidden rounded-panel border border-default xl:block">
        <table
          class="w-full table-fixed text-sm"
          @urut-kolom="urutkan"
        >
          <colgroup>
            <col class="w-44">
            <col>
            <col class="w-16">
            <col class="w-28">
            <col class="w-28">
            <col class="w-28">
            <col class="w-36">
            <col class="w-36">
          </colgroup>
          <thead class="bg-muted text-left text-xs text-muted">
            <tr class="border-b border-default">
              <th class="px-3 py-3 font-semibold">
                Pemesan
              </th>
              <th class="px-3 py-3 font-semibold">
                Kursi
              </th>
              <th class="px-3 py-3 text-right font-semibold">
                Tiket
              </th>
              <th class="px-3 py-3 text-right font-semibold">
                Total
              </th>
              <th class="px-3 py-3 text-right font-semibold">
                Dibayar
              </th>
              <th class="px-3 py-3 text-right font-semibold">
                Sisa
              </th>
              <th class="px-3 py-3 font-semibold">
                Status
              </th>
              <th class="px-3 py-3" />
            </tr>
          </thead>
          <tbody class="divide-y divide-default">
            <tr
              v-for="p in baris"
              :key="p.id"
              class="cursor-pointer hover:bg-muted"
              tabindex="0"
              @click="buka(p)"
              @keydown.enter="buka(p)"
            >
              <td class="px-3 py-3">
                <b class="block truncate text-highlighted">{{ p.name }}</b>
                <span class="block truncate text-xs text-muted">{{ p.phone || 'Tanpa nomor HP' }}</span>
                <span
                  v-if="p.created"
                  class="block truncate text-xs text-muted"
                >{{ waktuWib(p.created) }}</span>
                <EventJenisTiket
                  :ticket-only="p.ticket_only"
                  :open-bill="p.open_bill"
                  :voucher="p.voucher"
                  :voucher-makan="p.voucher_makan"
                  size="sm"
                  class="mt-1"
                />
              </td>
              <td class="px-3 py-3">
                <span class="flex flex-wrap gap-1.5">
                  <span
                    v-for="(t, i) in tempat(p)"
                    :key="i"
                    class="rounded-md border border-default bg-elevated px-2 py-1 text-xs"
                  ><b
                    v-if="t.lantai"
                    class="me-1 text-muted"
                  >{{ t.lantai }}</b>{{ t.teks }}</span>
                </span>
              </td>
              <td class="px-3 py-3 text-right font-bold text-highlighted num">
                {{ angka(jumlahTiket(p)) }}
              </td>
              <td class="px-3 py-3 text-right font-semibold text-highlighted num">
                {{ rupiah(p.free_value || p.total) }}
                <span
                  v-if="p.free_value"
                  class="block text-xs font-normal text-muted"
                >Compliment</span>
              </td>
              <td class="px-3 py-3 text-right text-highlighted num">
                {{ rupiah(p.paid) }}
              </td>
              <td class="px-3 py-3 text-right num">
                <b :class="p.remaining ? 'text-error' : 'font-normal text-muted'">{{ rupiah(p.remaining) }}</b>
              </td>
              <td class="px-3 py-3">
                <AppStatus
                  :color="tampilStatus(p).color"
                  :icon="tampilStatus(p).icon"
                  size="sm"
                >
                  {{ tampilStatus(p).teks }}
                </AppStatus>
                <span class="mt-1 block text-xs text-muted">{{ labelSumber(p.channel) }}<template v-if="p.method">
                  · {{ labelMetode(p.method) }}
                </template></span>
                <AppStatus
                  v-if="p.arrived"
                  :color="belumMasuk(p) > 0 ? 'info' : 'success'"
                  icon="i-lucide-door-open"
                  size="sm"
                  class="mt-1"
                >
                  {{ belumMasuk(p) > 0 ? `Masuk ${angka(p.arrived)}/${angka(jumlahTiket(p))}` : 'Sudah masuk' }}
                </AppStatus>
                <AppStatus
                  v-if="p.left"
                  color="neutral"
                  icon="i-lucide-log-out"
                  size="sm"
                  class="mt-1"
                >
                  Pulang {{ angka(p.left) }}/{{ angka(jumlahTiket(p)) }}
                </AppStatus>
              </td>
              <td class="space-y-1.5 px-3 py-3 text-right">
                <EventTandaiMasuk
                  :pesanan="p"
                  :event-id="eventId"
                  :segarkan="sesudahUbah"
                  size="sm"
                  class="whitespace-nowrap"
                />
                <EventTamuPulang
                  :pesanan="p"
                  :event-id="eventId"
                  :segarkan="sesudahUbah"
                  size="sm"
                  class="whitespace-nowrap"
                />
                <EventTamuPulang
                  balik
                  :pesanan="p"
                  :event-id="eventId"
                  :segarkan="sesudahUbah"
                  size="sm"
                  class="whitespace-nowrap"
                />
                <UButton
                  v-if="bisaBayar(p)"
                  color="primary"
                  size="sm"
                  class="whitespace-nowrap"
                  @click.stop="buka(p, true)"
                >
                  Terima bayar
                </UButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:hidden">
        <li
          v-for="p in baris"
          :key="p.id"
          class="grid min-w-0 cursor-pointer grid-cols-1 content-between gap-3 rounded-panel border border-default p-3 text-sm"
          tabindex="0"
          @click="buka(p)"
          @keydown.enter.self="buka(p)"
        >
          <div class="grid min-w-0 grid-cols-1 gap-2">
            <span class="flex items-start justify-between gap-2">
              <b class="min-w-0 truncate text-highlighted">{{ p.name }}</b>
              <AppStatus
                :color="tampilStatus(p).color"
                :icon="tampilStatus(p).icon"
                size="sm"
                class="shrink-0"
              >
                {{ tampilStatus(p).teks }}
              </AppStatus>
            </span>
            <EventJenisTiket
              :ticket-only="p.ticket_only"
              :open-bill="p.open_bill"
              :voucher="p.voucher"
              :voucher-makan="p.voucher_makan"
              class="justify-self-start"
            />
            <span class="flex flex-wrap gap-1.5">
              <span
                v-for="(t, i) in tempat(p)"
                :key="i"
                class="rounded-md border border-default bg-elevated px-2 py-1 text-xs"
              ><b
                v-if="t.lantai"
                class="me-1 text-muted"
              >{{ t.lantai }}</b>{{ t.teks }}</span>
            </span>
            <dl class="grid grid-cols-2 gap-x-3 gap-y-1 text-xs num">
              <div>
                <dt class="text-muted">
                  Jumlah tiket
                </dt>
                <dd class="text-sm font-bold text-highlighted">
                  {{ angka(jumlahTiket(p)) }}
                </dd>
              </div>
              <div>
                <dt class="text-muted">
                  Total
                </dt>
                <dd class="text-sm font-bold text-highlighted">
                  {{ rupiah(p.free_value || p.total) }}<span
                    v-if="p.free_value"
                    class="block text-xs font-normal text-muted"
                  >Compliment</span>
                </dd>
              </div>
              <div>
                <dt class="text-muted">
                  Dibayar
                </dt>
                <dd class="text-sm text-highlighted">
                  {{ rupiah(p.paid) }}
                </dd>
              </div>
              <div>
                <dt class="text-muted">
                  Sisa
                </dt>
                <dd
                  class="text-sm"
                  :class="p.remaining ? 'font-bold text-error' : 'text-muted'"
                >
                  {{ rupiah(p.remaining) }}
                </dd>
              </div>
            </dl>
            <AppStatus
              v-if="p.arrived"
              :color="belumMasuk(p) > 0 ? 'info' : 'success'"
              icon="i-lucide-door-open"
              size="sm"
              class="justify-self-start"
            >
              {{ belumMasuk(p) > 0 ? `Masuk ${angka(p.arrived)}/${angka(jumlahTiket(p))}` : 'Sudah masuk' }}
            </AppStatus>
            <AppStatus
              v-if="p.left"
              color="neutral"
              icon="i-lucide-log-out"
              size="sm"
              class="justify-self-start"
            >
              Pulang {{ angka(p.left) }}/{{ angka(jumlahTiket(p)) }}
            </AppStatus>
          </div>
          <div class="grid gap-2">
            <EventTandaiMasuk
              :pesanan="p"
              :event-id="eventId"
              :segarkan="sesudahUbah"
              class="min-h-11 justify-center"
            />
            <EventTamuPulang
              :pesanan="p"
              :event-id="eventId"
              :segarkan="sesudahUbah"
              class="min-h-11 justify-center"
            />
            <EventTamuPulang
              balik
              :pesanan="p"
              :event-id="eventId"
              :segarkan="sesudahUbah"
              class="min-h-11 justify-center"
            />
            <UButton
              v-if="bisaBayar(p)"
              color="primary"
              class="min-h-11 justify-center"
              @click.stop="buka(p, true)"
            >
              Terima bayar
            </UButton>
          </div>
        </li>
      </ul>
      <AppPager
        v-model:page="hal"
        v-model:per="per"
        :total="total"
        :sizes="[20, 50, 100]"
        satuan="pesanan"
      />
      <p
        v-if="total <= 20"
        class="mt-2 text-xs text-muted num"
      >
        {{ angka(total) }} pesanan
      </p>
    </template>

    <EventPesananLembar
      :pesanan="pesanan"
      :event-id="eventId"
      :boleh-ubah="bolehUbah"
      :langsung-bayar="langsungBayar"
      @tutup="lihat = ''"
      @selesai="sesudahUbah"
    />
  </AppPanel>
</template>
