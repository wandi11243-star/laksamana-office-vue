<!--
  Ticket detail — four tabs: ticket classes, seat map & booking, orders, money.

  The Denah tab is EventDenahTiket (seat map + counter); editing the plan
  itself (drag, add seats) is not built yet.
-->
<script setup lang="ts">
import type { KelasTiket, Kursi } from '~/composables/useEvent'
import { createEvent, getEvent, patchEvent, removeEvent, useDaftarEvent } from '~/composables/useEvent'
import { fmtTglEms, tglWIB } from '~/utils/event-hitung'
import { apiErrorMessage } from '~/composables/useApi'
import { bolehSetujui, bolehUbahEvent, peranEvent } from '~/utils/layar/event'
import { angka, hariIni, rupiah } from '~/utils/format'
import { tanganiKonflik } from '~/utils/versi'

definePageMeta({ access: ['event'] })

const route = useRoute()
const toast = useToast()
const me = useMe()
const id = computed(() => String(route.params.id ?? ''))
const bolehUbah = computed(() => bolehUbahEvent('ticketing', peranEvent(me.value)))
const manajemen = computed(() => bolehSetujui(peranEvent(me.value)))

type Tab = 'kelas' | 'denah' | 'pesanan' | 'rekap'
// the tab is in the address, so a reload keeps it
/** old addresses of the two tabs that were folded away */
const TAB_LAMA: Record<string, Tab> = { jual: 'denah', sales: 'pesanan' }
const tab = ref<Tab>(TAB_LAMA[String(route.query.tab)] ?? (['denah', 'pesanan', 'rekap'] as const).find(t => t === route.query.tab) ?? 'kelas')
const TABS = [
  { value: 'kelas', label: 'Kelas Tiket' },
  { value: 'denah', label: 'Denah & Booking' },
  { value: 'pesanan', label: 'Pesanan' },
  { value: 'rekap', label: 'Rekap Uang' },
] as { value: Tab, label: string }[]
const router = useRouter()
watch(tab, t => router.replace({ query: { tab: t === 'kelas' ? undefined : t } }))
const bolehBatalBayar = computed(() => manajemen.value || Boolean(me.value?.modules.includes('finance')))

const { data: envAcara, error } = useAsyncData(`event-tix-acara-${id.value}`, () => getEvent('events', id.value))
const acara = computed(() => envAcara.value?.data as Record<string, unknown> | undefined)

const q = computed<Record<string, string>>(() => ({ event_id: id.value }))
const { data: daftarKelas, status, refresh: refreshKelas } = useDaftarEvent<KelasTiket>('ticket-classes', q, `event-tix-kelas-${id.value}`)
const { data: daftarKursi, refresh: refreshKursi } = useDaftarEvent<Kursi>('seats', q, `event-tix-kursi-${id.value}`)
/** after the counter or the order list changed something: sold, quota and seats move */
const muatUlang = () => Promise.all([refreshKelas(), refreshKursi()])

// stored order, like `renderTicketDetail` (:6922) — it never sorts
const kelas = computed(() => daftarKelas.value.rows)

// --- class form ---
const sheetKelas = ref(false)
const kelasId = ref('')
const fk = ref({ name: '', benefit: '', description: '', price: 100000, quota: 100, sale_start: '', sale_end: '', is_seated: false })
// sale dates are stored as ISO instants; the form edits the WIB calendar day
const keTgl = (x: unknown) => (x ? tglWIB(x) : '')
function bukaKelasBaru() {
  kelasId.value = ''
  fk.value = { name: '', benefit: '', description: '', price: 100000, quota: 100, sale_start: hariIni(), sale_end: '', is_seated: false }
  sheetKelas.value = true
}
function bukaKelasSunting(k: KelasTiket) {
  kelasId.value = k.id
  fk.value = {
    name: k.name ?? '',
    benefit: k.benefit ?? '',
    description: String(k.description ?? ''),
    price: Number(k.price) || 0,
    quota: Number(k.quota) || 0,
    sale_start: keTgl(k.sale_start),
    sale_end: keTgl(k.sale_end),
    is_seated: Boolean(k.is_seated),
  }
  sheetKelas.value = true
}
/** Seats drawn for the class being edited: when there are any, the plan sets the quota. */
const kursiDenah = computed(() => (kelasId.value
  ? daftarKursi.value.rows.filter(s => s.ticket_class_id === kelasId.value && (s.kind ?? 'seat') === 'seat').length
  : 0))
async function simpanKelas() {
  // saveTicketClass (:9789): the same checks, in the same order
  const f = fk.value
  const salah = !f.name.trim()
    ? 'Nama wajib.'
    : !f.sale_start
        ? 'Sale Start wajib diisi.'
        : !f.sale_end
            ? 'Sale End wajib diisi.'
            : f.sale_end < f.sale_start
              ? `Sale End (${f.sale_end}) tidak boleh sebelum Sale Start (${f.sale_start}).`
              : f.price < 0
                ? 'Harga tidak boleh minus.'
                : !f.is_seated && f.quota < 1 ? 'Kuota minimal 1.' : ''
  if (salah) {
    toast.add({ title: salah, color: 'error' })
    return
  }
  const lama = kelasId.value ? daftarKelas.value.rows.find(k => k.id === kelasId.value) : undefined
  // the quota may not drop below what is already sold — "remaining" would go negative
  if (lama && !kursiDenah.value && !f.is_seated && f.quota < (Number(lama.sold) || 0)) {
    toast.add({ title: `Sudah terjual ${Number(lama.sold) || 0} tiket — kuota tidak boleh di bawah itu.`, color: 'error' })
    return
  }
  const isi = {
    name: f.name.trim(),
    price: f.price,
    // left out when the plan sets it: the server refuses another number
    ...(kursiDenah.value ? {} : { quota: f.is_seated && !kelasId.value ? 0 : f.quota }),
    benefit: f.benefit,
    description: f.description,
    is_seated: f.is_seated,
    sale_start: new Date(`${f.sale_start}T00:00:00+07:00`).toISOString(),
    sale_end: new Date(`${f.sale_end}T23:59:59+07:00`).toISOString(),
  }
  sheetKelas.value = false
  try {
    if (kelasId.value) {
      await patchEvent('ticket-classes', kelasId.value, { ...isi, updatedAt: Date.now() }, daftarKelas.value.versions[kelasId.value])
      toast.add({ title: 'Kelas tiket diperbarui.', color: 'success' })
    }
    else {
      await createEvent('ticket-classes', {
        ...isi,
        event_id: id.value,
        sold: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      })
      toast.add({ title: 'Kelas tiket dibuat.', color: 'success' })
    }
    await refreshKelas()
  }
  catch (e) {
    if (!(await tanganiKonflik(e, refreshKelas))) toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
}
const hapusKelasId = ref('')
const sheetHapusKelas = computed({ get: () => hapusKelasId.value !== '', set: v => (hapusKelasId.value = v ? hapusKelasId.value : '') })
async function hapusKelas() {
  const kid = hapusKelasId.value
  sheetHapusKelas.value = false
  if (!kid) return
  try {
    await removeEvent('ticket-classes', kid, daftarKelas.value.versions[kid])
    toast.add({ title: 'Kelas tiket dihapus', color: 'success' })
    await refreshKelas()
  }
  catch (e) {
    if (!(await tanganiKonflik(e, refreshKelas))) toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
}
</script>

<template>
  <EventGerbang lihat="ticketing">
    <AppPage
      :title="String(acara?.title ?? 'Ticketing')"
      description="Kelas, denah, pesanan, rekap uang"
      :back="{ label: 'Ticketing', to: '/event/ticketing' }"
    >
      <UAlert
        v-if="error"
        color="error"
        variant="soft"
        :title="apiErrorMessage(error)"
        class="mb-4"
      />
      <div class="mb-4">
        <AppSeg
          v-model="tab"
          :options="TABS"
        />
      </div>

      <template v-if="tab === 'kelas'">
        <AppPanel
          title="Kelas tiket"
          icon="i-lucide-ticket"
          flush
        >
          <template #actions>
            <UButton
              v-if="bolehUbah"
              color="primary"
              size="sm"
              icon="i-lucide-plus"
              @click="bukaKelasBaru()"
            >
              Kelas tiket baru
            </UButton>
          </template>
          <AppTabel
            :halaman="false"
            :columns="[{ id: 'nama', header: 'Kelas tiket' }, { id: 'harga', header: 'Harga' }, { id: 'kuota', header: 'Kuota' }, { id: 'laku', header: 'Terjual' }, { id: 'masa', header: 'Masa jual' }, { id: 'duduk', header: 'Tempat duduk' }, ...(bolehUbah ? [{ id: 'aksi', header: '' }] : [])]"
            :data="kelas"
            :loading="status === 'pending'"
            class="hidden lg:block"
          >
            <template #nama-cell="{ row }">
              <ULink
                :to="`/event/ticketing/${id}/${row.original.id}`"
                class="font-semibold text-highlighted hover:text-primary-700"
              >
                {{ row.original.name }}
              </ULink>
              <span
                v-if="row.original.benefit"
                class="block text-xs text-muted"
              >{{ row.original.benefit }}</span>
            </template>
            <template #harga-cell="{ row }">
              <span class="num">{{ rupiah(Number(row.original.price) || 0) }}</span>
            </template>
            <template #kuota-cell="{ row }">
              <span
                v-if="row.original.is_seated && !Number(row.original.quota)"
                class="text-xs text-muted"
              >Belum ada kursi</span>
              <span
                v-else
                class="num"
              >{{ angka(Number(row.original.quota) || 0) }}</span>
            </template>
            <template #laku-cell="{ row }">
              <span class="num">{{ angka(Number(row.original.sold) || 0) }}</span>
              <AppStatus
                v-if="Number(row.original.quota) && (Number(row.original.sold) || 0) >= Number(row.original.quota)"
                color="error"
                size="sm"
                class="ms-1.5"
              >
                Sold
              </AppStatus>
            </template>
            <template #masa-cell="{ row }">
              <span class="text-xs">{{ fmtTglEms(row.original.sale_start) }} – {{ fmtTglEms(row.original.sale_end) }}</span>
            </template>
            <template #duduk-cell="{ row }">
              <AppStatus
                :color="row.original.is_seated ? 'vip' : 'info'"
                size="sm"
              >
                {{ row.original.is_seated ? 'Kursi bernomor' : 'Bebas berdiri' }}
              </AppStatus>
            </template>
            <template #aksi-cell="{ row }">
              <span class="flex gap-1">
                <UButton
                  color="neutral"
                  variant="outline"
                  size="sm"
                  icon="i-lucide-pencil"
                  @click="bukaKelasSunting(row.original)"
                />
                <UButton
                  color="error"
                  variant="outline"
                  size="sm"
                  icon="i-lucide-x"
                  @click="hapusKelasId = row.original.id"
                />
              </span>
            </template>
          </AppTabel>
          <ul class="divide-y divide-default lg:hidden">
            <li
              v-for="k in kelas"
              :key="k.id"
            >
              <ULink
                :to="`/event/ticketing/${id}/${k.id}`"
                class="block px-4 py-3"
              >
                <b class="block text-sm text-highlighted">{{ k.name }}</b>
                <span class="mt-0.5 block text-xs text-muted num">{{ rupiah(Number(k.price) || 0) }} · {{ angka(Number(k.sold) || 0) }}/{{ angka(Number(k.quota) || 0) }} terjual</span>
              </ULink>
            </li>
          </ul>
        </AppPanel>
        <p class="mt-3 text-xs text-muted">
          Untuk menjual atau memesankan kursi, buka tab <b>Denah & Booking</b>.
        </p>
      </template>

      <template v-else-if="tab === 'denah'">
        <EventDenahTiket
          :event-id="id"
          :boleh-ubah="bolehUbah"
          :kasir="peranEvent(me) === 'kasir'"
          @berubah="muatUlang"
        />
      </template>

      <template v-else-if="tab === 'pesanan'">
        <EventPesanan
          :event-id="id"
          :boleh-ubah="bolehUbah"
          @berubah="muatUlang"
        />
      </template>

      <template v-else-if="tab === 'rekap'">
        <EventTiketRekap
          :event-id="id"
          :boleh-batal="bolehBatalBayar"
          @berubah="muatUlang"
        />
      </template>

      <ResponsiveSheet
        v-model:open="sheetKelas"
        :title="kelasId ? 'Edit kelas tiket' : 'Kelas tiket baru'"
        lebar="sedang"
      >
        <div class="grid grid-cols-1 gap-3">
          <UFormField
            label="Nama"
            required
          >
            <UInput
              v-model="fk.name"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Benefit">
            <UInput
              v-model="fk.benefit"
              placeholder="Free drink, seat, dll"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Keterangan"
            help="Tampil ke pembeli di situs ticketing."
          >
            <UInput
              v-model="fk.description"
              placeholder="Penjelasan singkat kelas ini"
              class="w-full"
            />
          </UFormField>
          <div class="grid grid-cols-2 gap-3">
            <UFormField label="Harga">
              <AppNominal
                :model-value="fk.price"
                class="w-full"
                @update:model-value="fk.price = Number($event)"
              />
            </UFormField>
            <UFormField
              label="Kuota"
              :help="fk.is_seated ? 'Sebanyak kursinya di denah.' : undefined"
            >
              <UInput
                v-model.number="fk.quota"
                type="number"
                min="0"
                :disabled="fk.is_seated"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Mulai jual">
              <AppTanggal
                v-model="fk.sale_start"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Akhir jual">
              <AppTanggal
                v-model="fk.sale_end"
                :min="fk.sale_start || undefined"
                class="w-full"
              />
            </UFormField>
          </div>
          <UCheckbox
            v-model="fk.is_seated"
            label="Seated (pilih kursi)"
            :disabled="kursiDenah > 0"
          />
          <p
            v-if="!fk.is_seated && kelasId && (Number(daftarKelas.rows.find(k => k.id === kelasId)?.sold) || 0) > 0"
            class="text-xs text-muted"
          >
            Sudah {{ Number(daftarKelas.rows.find(k => k.id === kelasId)?.sold) || 0 }} tiket terjual — kuota tidak bisa diturunkan di bawah angka itu.
          </p>
        </div>
        <template #footer>
          <UButton
            color="primary"
            loading-auto
            @click="simpanKelas()"
          >
            Simpan kelas
          </UButton>
          <UButton
            color="neutral"
            variant="outline"
            @click="sheetKelas = false"
          >
            Batal
          </UButton>
        </template>
      </ResponsiveSheet>

      <ResponsiveSheet
        v-model:open="sheetHapusKelas"
        title="Hapus kelas tiket?"
      >
        <p class="text-sm text-muted">
          Kelas ini dihapus. Tiket yang sudah terjual tidak ikut terhapus.
        </p>
        <template #footer>
          <UButton
            color="error"
            loading-auto
            @click="hapusKelas()"
          >
            Ya, hapus
          </UButton>
          <UButton
            color="neutral"
            variant="outline"
            @click="sheetHapusKelas = false"
          >
            Batal
          </UButton>
        </template>
      </ResponsiveSheet>
    </AppPage>
  </EventGerbang>
</template>
