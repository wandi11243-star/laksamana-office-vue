<!--
  Tab "Pesanan" of a ticketed event: every order, searched and paged by the
  server, with the search kept in the address. Opening one takes the payment.
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { METODE_TIKET, labelMetode, labelSumber, waktuWib } from '~/utils/event-denah'
import type { PesananTiket } from '~/utils/event-denah'
import type { UrutKolom } from '~/utils/urut-tabel'
import { angka, rupiah } from '~/utils/format'

const props = defineProps<{ eventId: string, bolehUbah: boolean }>()
const emit = defineEmits<{ berubah: [] }>()

const route = useRoute()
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
const area = diAlamat('area', 'semua')
const metode = diAlamat('metode', 'semua')
const halQ = diAlamat('hal', '1')
const hal = computed({ get: () => Number(halQ.value) || 1, set: v => (halQ.value = String(v)) })

// Column headers sort on the server: the plugin's own sort would only order this page.
const URUT = ['name', 'seats', 'total', 'status', 'channel']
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
  q: q.value || undefined, kolom: kolom.value, status: pilih(status.value), area: pilih(area.value), method: pilih(metode.value), sort: sort.value, dir: dir.value, page: hal.value, perPage: per.value,
}))
const { data, error, status: muat, refresh } = useAsyncData(`event-tix-pesanan-${props.eventId}`, () => loket.pesanan(query.value), { watch: [query] })

const baris = computed(() => data.value?.data ?? [])
const total = computed(() => Number(data.value?.meta?.total ?? 0))
const pilihanArea = computed(() => [{ value: 'semua', label: 'Semua area' }, ...((data.value?.meta?.areas ?? []) as string[]).map(a => ({ value: a, label: a }))])
const KOLOM = [
  { value: 'semua', label: 'Semua kolom' },
  { value: 'meja', label: 'Meja' },
  { value: 'kursi', label: 'Nomor kursi' },
  { value: 'nama', label: 'Nama' },
  { value: 'hp', label: 'Nomor HP' },
]
const STATUS = [{ value: 'semua', label: 'Semua status' }, { value: 'belum', label: 'Belum bayar' }, { value: 'dp', label: 'DP' }, { value: 'lunas', label: 'Lunas' }, { value: 'batal', label: 'Dibatalkan' }]
const METODE = [{ value: 'semua', label: 'Semua metode' }, ...METODE_TIKET]

const lihat = ref('')
const pesanan = computed(() => baris.value.find(b => b.id === lihat.value))
async function sesudahUbah() {
  await refresh()
  emit('berubah')
}

const lewat = (p: PesananTiket) => p.status === 'Pending' && Boolean(p.due_at && Date.parse(p.due_at) < Date.now())
const tampilStatus = (p: PesananTiket) => p.status === 'Paid'
  ? { teks: 'Lunas', color: 'success' as const, icon: 'i-lucide-check' }
  : p.status === 'Pending'
    ? lewat(p)
      ? { teks: 'Lewat batas', color: 'error' as const, icon: 'i-lucide-alarm-clock' }
      : p.paid
        ? { teks: 'DP', color: 'info' as const, icon: 'i-lucide-circle-dashed' }
        : { teks: 'Belum bayar', color: 'warning' as const, icon: 'i-lucide-clock' }
    : { teks: p.status === 'Refunded' ? 'Direfund' : 'Dibatalkan', color: 'neutral' as const, icon: 'i-lucide-x' }
const tempat = (p: PesananTiket) => [
  p.seats.map(k => `${k.meja ? `${k.meja} · ` : ''}${k.label} (Lt.${k.floor})`).join(', '),
  p.standing ? `${p.standing} standing` : '',
].filter(Boolean).join(', ') || '—'
</script>

<template>
  <AppPanel
    title="Daftar pesanan"
    icon="i-lucide-receipt-text"
    :count="total"
  >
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
        v-model="area"
        :items="pilihanArea"
        aria-label="Area"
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
      <table
        class="hidden w-full text-sm lg:table"
        @urut-kolom="urutkan"
      >
        <thead class="text-left text-xs text-muted">
          <tr class="border-b border-default">
            <th class="py-2 pe-3 font-semibold">
              Pemesan
            </th>
            <th class="py-2 pe-3 font-semibold">
              Kursi
            </th>
            <th class="py-2 pe-3 text-right font-semibold">
              Total
            </th>
            <th class="py-2 pe-3 font-semibold">
              Status
            </th>
            <th class="py-2 pe-3 font-semibold">
              Sumber & metode
            </th>
            <th class="py-2" />
          </tr>
        </thead>
        <tbody class="divide-y divide-default">
          <tr
            v-for="p in baris"
            :key="p.id"
          >
            <td class="py-2 pe-3">
              <b class="text-highlighted">{{ p.name }}</b>
              <span class="block text-xs text-muted">{{ p.phone || '—' }}<template v-if="p.created"> · {{ waktuWib(p.created) }}</template></span>
            </td>
            <td class="py-2 pe-3 text-xs">
              {{ tempat(p) }}
            </td>
            <td class="py-2 pe-3 text-right font-semibold num">
              {{ rupiah(p.total) }}
              <span
                v-if="p.paid && p.remaining"
                class="block text-xs font-normal text-muted"
              >sisa {{ rupiah(p.remaining) }}</span>
            </td>
            <td class="py-2 pe-3">
              <AppStatus
                :color="tampilStatus(p).color"
                :icon="tampilStatus(p).icon"
                size="sm"
              >
                {{ tampilStatus(p).teks }}
              </AppStatus>
            </td>
            <td class="py-2 pe-3 text-xs text-muted">
              {{ labelSumber(p.channel) }}<template v-if="p.method">
                · {{ labelMetode(p.method) }}
              </template><template v-if="p.ticket_only">
                · Ticket Only
              </template>
            </td>
            <td class="py-2 text-right">
              <UButton
                :color="p.status === 'Pending' && p.box_office ? 'primary' : 'neutral'"
                :variant="p.status === 'Pending' && p.box_office ? 'solid' : 'ghost'"
                size="sm"
                @click="lihat = p.id"
              >
                {{ p.status === 'Pending' && p.box_office && bolehUbah ? 'Terima bayar' : 'Rincian' }}
              </UButton>
            </td>
          </tr>
        </tbody>
      </table>
      <ul class="divide-y divide-default lg:hidden">
        <li
          v-for="p in baris"
          :key="p.id"
        >
          <button
            type="button"
            class="grid w-full gap-1 py-3 text-left text-sm"
            @click="lihat = p.id"
          >
            <span class="flex items-start justify-between gap-2">
              <b class="min-w-0 truncate text-highlighted">{{ p.name }}</b>
              <b class="shrink-0 num">{{ rupiah(p.total) }}</b>
            </span>
            <span class="truncate text-xs text-muted">{{ tempat(p) }}</span>
            <span
              v-if="p.paid && p.remaining"
              class="text-xs text-muted num"
            >Dibayar {{ rupiah(p.paid) }} · sisa {{ rupiah(p.remaining) }}</span>
            <AppStatus
              :color="tampilStatus(p).color"
              :icon="tampilStatus(p).icon"
              size="sm"
              class="justify-self-start"
            >
              {{ tampilStatus(p).teks }}
            </AppStatus>
          </button>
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
      @tutup="lihat = ''"
      @selesai="sesudahUbah"
    />
  </AppPanel>
</template>
