<!--
  Event Detail — banner, basic info, 8-phase timeline, then the briefing
  (owner request, Dec 2026): a Ringkasan Pengisian card over four tabs —
  Briefing (E.1–E.4), Hari-H (E.5–E.10 with the live rundown and tasks),
  Finance (vendors, budget, sponsors) and Overview (the printable briefing
  paper). Everything lives in one `eventDetails` document; the briefing sits
  under `briefing` and is edited as a draft saved with one button.

  Rules: Event Done locks every field (`:6376`); a new rundown row starts at
  the last row's end time (F.17); budget variance = actual − budget (F.18);
  legacy status values stay selectable (`selStatus :6497`).
-->
<script setup lang="ts">
import type { DetailAcara, OrderTiket, Refund } from '~/composables/useEvent'
import { getDetail, getEvent, patchEvent, putDetail, removeEvent, useDaftarEvent } from '~/composables/useEvent'
import { refundGantung } from '~/utils/event-refund'
import { EVT_STATUS, TIMELINE_PHASES, jamWIB } from '~/utils/event-hitung'
import { apiErrorMessage } from '~/composables/useApi'
import { bolehUbahEvent, peranEvent } from '~/utils/layar/event'
import { angka, rupiah } from '~/utils/format'
import { tanganiKonflik, versiDari } from '~/utils/versi'
import type { BriefingEvent, SeksiBrief } from '~/utils/event-briefing'
import { bacaBriefing, progresBriefing, seksiBriefing } from '~/utils/event-briefing'

definePageMeta({ access: ['event'] })

const route = useRoute()
const toast = useToast()
const me = useMe()
const namaSaya = computed(() => me.value?.name ?? '')
const id = computed(() => String(route.params.id ?? ''))
const bolehUbah = computed(() => bolehUbahEvent('events', peranEvent(me.value)))

const { data: envAcara, refresh: refreshAcara, error } = useAsyncData(`event-acara-${id.value}`, () => getEvent('events', id.value))
const { data: envDetail, refresh: refreshDetail, status: statusDetail } = useAsyncData(`event-detail-${id.value}`, () => getDetail(id.value).catch(() => null))

/** First-load skeleton for the budget cards below: skeleton cells stand in
 *  until the first detail lands. Refetch keeps old numbers, so saving a row
 *  never blanks the cards. */
const statMemuat = computed(() => !envDetail.value && (statusDetail.value === 'pending' || statusDetail.value === 'idle'))
const acara = computed(() => (envAcara.value?.data ?? null) as Record<string, unknown> | null)
const versiAcara = computed(() => versiDari(envAcara.value))
const versiDetail = computed(() => versiDari(envDetail.value))
const terkunci = computed(() => String(acara.value?.status ?? '') === 'Event Done')

const detail = computed<DetailAcara>(() => (envDetail.value?.data ?? {
  rundown: [],
  vendors: [],
  budget: [],
  sponsors: [],
  tasks: [],
  timeline: {},
}) as DetailAcara)

// --- header actions ---
async function setStatus(st: string) {
  if (!acara.value || String(acara.value.status) === st) return
  try {
    await patchEvent('events', id.value, { status: st, statusAt: Date.now(), updatedAt: Date.now() }, versiAcara.value)
    toast.add({ title: `Status → ${st}`, color: 'success' })
    await refreshAcara()
  }
  catch (e) {
    if (!(await tanganiKonflik(e, refreshAcara))) toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
}
const sheetEdit = ref(false)
async function simpanEdit(body: Record<string, unknown>) {
  sheetEdit.value = false
  if (!acara.value) return
  try {
    await patchEvent('events', id.value, { ...body, pic: acara.value.pic }, versiAcara.value)
    toast.add({ title: 'Event disimpan', color: 'success' })
    await refreshAcara()
  }
  catch (e) {
    if (!(await tanganiKonflik(e, refreshAcara))) toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
}
const sheetHapus = ref(false)
// Paid orders block deletion (`hapusEvent :3024`): removing them would erase
// the trail of money that really came in. A hanging refund is named when it
// is the reason.
const { data: daftarOrder } = useDaftarEvent<OrderTiket>('orders', { event_id: id.value }, `event-rinci-orders-${id.value}`)
const { data: daftarKelas } = useDaftarEvent('ticket-classes', { event_id: id.value }, `event-rinci-kelas-${id.value}`)
const terjual = computed(() => daftarKelas.value.rows.reduce((t, c) => t + (Number(c.sold) || 0), 0))
const { data: daftarRefund } = useDaftarEvent<Refund>('refunds', {}, `event-rinci-refunds-${id.value}`)
const infoHapus = computed(() => {
  const orderIds = new Set(daftarOrder.value.rows.map(o => o.id))
  const refunds = daftarRefund.value.rows.filter(r => r.event_id === id.value || orderIds.has(r.order_id ?? ''))
  const lunas = daftarOrder.value.rows.filter(o => o.payment_status === 'Paid')
  const gantungN = lunas.filter(o => refunds.some(r => r.order_id === o.id && refundGantung(r, o))).length
  return { lunas: lunas.length, gantung: gantungN }
})
async function hapus() {
  sheetHapus.value = false
  if (infoHapus.value.lunas) return
  try {
    await removeEvent('events', id.value, versiAcara.value)
    toast.add({ title: 'Event dihapus', color: 'success' })
    await navigateTo('/event/events')
  }
  catch (e) {
    if (!(await tanganiKonflik(e, refreshAcara))) toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
}

// --- detail writes (one document, versioned) ---
const menyimpan = ref(false)
async function simpanDetail(mut: (d: DetailAcara) => void, pesan: string): Promise<boolean> {
  menyimpan.value = true
  try {
    const d = structuredClone(detail.value)
    mut(d)
    await putDetail(id.value, d, versiDetail.value)
    toast.add({ title: pesan, color: 'success' })
    await refreshDetail()
    return true
  }
  catch (e) {
    if (!(await tanganiKonflik(e, refreshDetail))) toast.add({ title: apiErrorMessage(e), color: 'error' })
    return false
  }
  finally {
    menyimpan.value = false
  }
}

// --- timeline checklist ---
function toggleFase(fase: string) {
  if (!bolehUbah.value || terkunci.value) return
  simpanDetail((d) => {
    d.timeline = { ...(d.timeline ?? {}), [fase]: !(d.timeline ?? {})[fase] }
  }, 'Timeline diperbarui')
}

// --- generic section rows ---
type Seksi = 'rundown' | 'vendors' | 'budget' | 'sponsors' | 'tasks'
const SEKSI_JUDUL: Record<Seksi, { judul: string, ikon: string }> = {
  rundown: { judul: 'Rundown', ikon: 'i-lucide-list-ordered' },
  vendors: { judul: 'Vendor', ikon: 'i-lucide-handshake' },
  budget: { judul: 'Budget', ikon: 'i-lucide-wallet' },
  sponsors: { judul: 'Sponsor', ikon: 'i-lucide-badge-dollar-sign' },
  tasks: { judul: 'Task internal', ikon: 'i-lucide-list-checks' },
}
function tambahBaris(s: Seksi) {
  if (!bolehUbah.value || terkunci.value) return
  simpanDetail((d) => {
    if (s === 'rundown') {
      const rs = d.rundown ?? []
      const mulai = rs.length ? (rs[rs.length - 1]!.endtime || jamWIB(acara.value?.start_datetime)) : jamWIB(acara.value?.start_datetime)
      d.rundown = [...rs, { time: mulai === '—' ? '' : mulai, endtime: '', activity: '', pic: '', notes: '' }]
    }
    else if (s === 'vendors') d.vendors = [...(d.vendors ?? []), { name: '', pic: '', phone: '', cost: 0, status: 'Pending' }]
    else if (s === 'budget') d.budget = [...(d.budget ?? []), { item: '', type: 'Expense', budget: 0, actual: 0 }]
    else if (s === 'sponsors') d.sponsors = [...(d.sponsors ?? []), { name: '', package: '', nominal: 0, agreement: '', status: 'Pending' }]
    else d.tasks = [...(d.tasks ?? []), { title: '', assignee: '', due: '', done: false }]
  }, 'Baris ditambahkan')
}
function hapusBaris(s: Seksi, i: number) {
  simpanDetail((d) => {
    const l = d[s] as unknown[]
    if (i >= 0 && i < l.length) l.splice(i, 1)
  }, 'Baris dihapus')
}

// --- budget stats (`budgetStatHTML :6683`, F.18) ---
const statBudget = computed(() => {
  const rows = detail.value.budget ?? []
  const income = rows.filter(r => r.type === 'Income').reduce((a, r) => a + (Number(r.actual) || 0), 0)
  const expense = rows.filter(r => r.type !== 'Income').reduce((a, r) => a + (Number(r.actual) || 0), 0)
  return { income, expense, profit: income - expense }
})
const totalSponsor = computed(() => (detail.value.sponsors ?? [])
  .filter(s => (s.status ?? '') !== 'Cancelled')
  .reduce((a, s) => a + (Number(s.nominal) || 0), 0))
const varians = (budget: number, actual: number) => actual - budget

const STATUS_SEKSI = ['Pending', 'Confirmed', 'Paid']

// --- briefing draft (E.1–E.10) ---
const bisaUbah = computed(() => bolehUbah.value && !terkunci.value)
const salin = (b: BriefingEvent): BriefingEvent => JSON.parse(JSON.stringify(b))
const draf = ref<BriefingEvent>(bacaBriefing(undefined))
const drafAwal = ref('')
const berubah = computed(() => drafAwal.value !== '' && JSON.stringify(draf.value) !== drafAwal.value)
// A refetch (another section saved, a conflict reload) must not wipe what is
// still being typed: the draft only follows the server while it is clean.
watch(() => envDetail.value?.data, (d) => {
  if (berubah.value) return
  draf.value = bacaBriefing((d as Record<string, unknown> | undefined)?.briefing)
  drafAwal.value = JSON.stringify(draf.value)
}, { immediate: true })
async function simpanBriefing() {
  const isi = salin(draf.value)
  const ok = await simpanDetail((d) => {
    d.briefing = isi
  }, 'Briefing disimpan')
  if (ok) drafAwal.value = JSON.stringify(isi)
}
function batalBriefing() {
  draf.value = bacaBriefing(detail.value.briefing)
  drafAwal.value = JSON.stringify(draf.value)
}
onBeforeRouteLeave(() => {
  if (berubah.value && !confirm('Briefing belum disimpan. Tinggalkan halaman ini?')) return false
})

// --- tabs + Ringkasan Pengisian ---
type TabRinci = 'briefing' | 'harih' | 'finance' | 'overview'
const TAB_RINCI: { value: TabRinci, label: string }[] = [
  { value: 'briefing', label: '1. Briefing' },
  { value: 'harih', label: '2. Hari-H' },
  { value: 'finance', label: '3. Finance' },
  { value: 'overview', label: '4. Overview' },
]
const tab = ref<TabRinci>('briefing')
const seksi = computed(() => seksiBriefing(draf.value))
const seksiTab = (t: TabRinci) => seksi.value.filter(s => s.tab === t)
const ringkas = computed(() => {
  const a = acara.value
  if (!a) return null
  const secs = seksi.value.map(s => ({ ...s, ...progresBriefing(s.id, draf.value, a, detail.value.rundown ?? []) }))
  const isi = secs.reduce((x, s) => x + s.isi, 0)
  const total = secs.reduce((x, s) => x + s.total, 0)
  return { secs, isi, total, pct: total ? Math.round(isi / total * 100) : 0, kurang: secs.filter(s => s.isi < s.total).length }
})
/** A chip opens its tab, scrolls to the section and rings it for a moment. */
async function lompatSeksi(s: SeksiBrief) {
  tab.value = s.tab
  await nextTick()
  await new Promise(r => requestAnimationFrame(() => r(null)))
  const el = document.getElementById(`seksi-${s.id}`)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  el.classList.add('ring-2', 'ring-gold', 'shadow-lg')
  setTimeout(() => el.classList.remove('ring-2', 'ring-gold', 'shadow-lg'), 1600)
}
const cetak = () => window.print()
</script>

<template>
  <EventGerbang lihat="events">
    <AppPage
      title="Rincian event"
      cetak-isi-saja
      :description="String(acara?.title ?? '')"
      :back="{ label: 'Event', to: '/event/events' }"
    >
      <template
        v-if="acara"
        #actions
      >
        <AppSeg
          v-if="bolehUbah && !terkunci"
          :model-value="String(acara.status)"
          :options="[...new Set([...EVT_STATUS, String(acara.status)])].map(s => ({ value: s, label: s }))"
          @update:model-value="(v?: string) => setStatus(String(v ?? ''))"
        />
        <UButton
          v-if="bolehUbah && !terkunci"
          color="neutral"
          variant="outline"
          icon="i-lucide-pencil"
          @click="sheetEdit = true"
        >
          Edit
        </UButton>
        <UButton
          v-if="bolehUbah && !terkunci"
          color="error"
          variant="outline"
          icon="i-lucide-trash-2"
          @click="sheetHapus = true"
        >
          Hapus
        </UButton>
      </template>

      <UAlert
        v-if="error"
        color="error"
        variant="soft"
        :title="apiErrorMessage(error)"
        class="mb-4"
      />

      <template v-if="acara">
        <div class="print:hidden">
          <EventInfoDasar
            :acara="acara"
            :terjual="terjual"
          />

          <AppPanel
            v-if="acara.is_ticketed"
            title="Ticketing"
            class="mb-4"
            icon="i-lucide-ticket"
          >
            <UButton
              :to="`/event/ticketing/${id}`"
              color="primary"
              icon="i-lucide-arrow-right"
            >
              Kelola ticketing
            </UButton>
          </AppPanel>

          <AppPanel
            title="Timeline event"
            icon="i-lucide-timer"
            class="mb-4"
          >
            <ul class="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
              <li
                v-for="fase in TIMELINE_PHASES"
                :key="fase"
              >
                <label class="flex cursor-pointer items-center gap-2 rounded-field border border-default px-2.5 py-1.5 text-sm">
                  <UCheckbox
                    :model-value="!!(detail.timeline ?? {})[fase]"
                    :disabled="!bolehUbah || terkunci"
                    @update:model-value="toggleFase(fase)"
                  />
                  <span :class="(detail.timeline ?? {})[fase] ? 'text-highlighted' : 'text-muted'">{{ fase }}</span>
                </label>
              </li>
            </ul>
          </AppPanel>
        </div>

        <AppPanel
          v-if="ringkas"
          class="mb-4 print:hidden"
        >
          <div class="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p class="text-xs font-bold uppercase tracking-wider text-primary-700">
                Ringkasan pengisian
              </p>
              <p class="mt-1 num">
                <b class="text-3xl text-highlighted">{{ ringkas.isi }}</b><span class="text-muted">/{{ ringkas.total }}</span>
                <span class="ml-2 text-sm font-semibold text-primary-700">{{ ringkas.pct }}%</span>
              </p>
            </div>
            <p class="text-sm text-muted">
              {{ ringkas.kurang ? `${ringkas.kurang} seksi masih ada yang kosong` : 'Semua isian sudah lengkap' }}
            </p>
          </div>
          <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-elevated">
            <div
              class="h-full rounded-full bg-primary-400"
              :style="{ width: `${ringkas.pct}%` }"
            />
          </div>
          <div class="mt-3 flex flex-wrap gap-2">
            <button
              v-for="s in ringkas.secs"
              :key="s.id"
              type="button"
              class="group flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-left text-[13px] transition-[transform,box-shadow,filter] duration-150 hover:-translate-y-px hover:shadow-md hover:brightness-[0.97] focus-visible:outline-2 focus-visible:outline-primary"
              :class="[
                s.isi >= s.total ? 'border-success/40 bg-teal-light' : s.isi === 0 ? 'border-error/40 bg-coral-light' : 'border-warning/40 bg-yellow-light',
                s.tab === tab ? 'ring-2 ring-gold/70' : '',
              ]"
              :title="`Buka ${s.n} ${s.title} — ${s.isi} dari ${s.total} isian terisi`"
              @click="lompatSeksi(s)"
            >
              <span
                class="font-bold num"
                :class="s.isi >= s.total ? 'text-success' : s.isi === 0 ? 'text-error' : 'text-warning'"
              >{{ s.n }}</span>
              <span class="text-highlighted">{{ s.title }}</span>
              <span
                class="num"
                :class="s.isi >= s.total ? 'text-success' : s.isi === 0 ? 'text-error' : 'text-warning'"
              >{{ s.isi }}/{{ s.total }}</span>
              <UIcon
                name="i-lucide-arrow-down-right"
                class="size-3.5 shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100"
              />
            </button>
          </div>
        </AppPanel>

        <div class="sticky top-[52px] z-[5] -mx-4 mb-5 flex flex-wrap items-center gap-2 bg-default/95 px-4 py-2 backdrop-blur-sm lg:-mx-6 lg:top-[60px] lg:px-6 2xl:-mx-10 2xl:px-10 print:hidden">
          <AppSeg
            v-model="tab"
            :options="TAB_RINCI"
          />
          <div
            v-if="berubah"
            class="ml-auto flex items-center gap-2"
          >
            <span class="hidden text-xs font-semibold text-warning sm:inline">Briefing belum disimpan</span>
            <UButton
              color="neutral"
              variant="outline"
              size="sm"
              @click="batalBriefing()"
            >
              Batal
            </UButton>
            <UButton
              color="primary"
              size="sm"
              icon="i-lucide-save"
              :loading="menyimpan"
              @click="simpanBriefing()"
            >
              Simpan briefing
            </UButton>
          </div>
        </div>

        <template v-if="tab === 'briefing' || tab === 'harih'">
          <template
            v-for="s in seksiTab(tab)"
            :key="s.id"
          >
            <AppPanel
              v-if="s.id !== 'rundown'"
              :id="`seksi-${s.id}`"
              :title="`${s.n} ${s.title}`"
              :icon="s.ikon"
              class="mb-4 scroll-mt-32 transition-shadow"
            >
              <EventBriefingSeksi
                v-model="draf"
                :seksi="s.id"
                :acara="acara"
                :bisa-ubah="bisaUbah"
              />
            </AppPanel>
            <AppPanel
              v-else
              id="seksi-rundown"
              :title="`${s.n} ${s.title}`"
              :icon="s.ikon"
              flush
              class="mb-4 scroll-mt-32 transition-shadow"
            >
              <template #actions>
                <UButton
                  v-if="bolehUbah && !terkunci"
                  color="neutral"
                  variant="outline"
                  size="sm"
                  icon="i-lucide-plus"
                  @click="tambahBaris('rundown')"
                >
                  Baris
                </UButton>
              </template>
              <UTable
                :columns="[{ id: 'jam', header: 'Jam' }, { id: 'acara', header: 'Kegiatan' }, { id: 'pic', header: 'PIC' }, { id: 'cat', header: 'Catatan' }, ...(bolehUbah && !terkunci ? [{ id: 'aksi', header: '' }] : [])]"
                :data="detail.rundown ?? []"
                class="hidden lg:block"
              >
                <template #jam-cell="{ row }">
                  <span class="flex items-center gap-1">
                    <AppJam
                      v-model="row.original.time"
                      size="sm"
                      :disabled="!bolehUbah || terkunci"
                      class="w-24"
                      @update:model-value="simpanDetail(() => {}, 'Rundown disimpan')"
                    />
                    <span class="text-muted">–</span>
                    <AppJam
                      v-model="row.original.endtime"
                      size="sm"
                      :disabled="!bolehUbah || terkunci"
                      class="w-24"
                      @update:model-value="simpanDetail(() => {}, 'Rundown disimpan')"
                    />
                  </span>
                </template>
                <template #acara-cell="{ row }">
                  <UInput
                    v-model="row.original.activity"
                    size="sm"
                    :disabled="!bolehUbah || terkunci"
                    class="w-full"
                    @change="simpanDetail(() => {}, 'Rundown disimpan')"
                  />
                </template>
                <template #pic-cell="{ row }">
                  <UInput
                    v-model="row.original.pic"
                    size="sm"
                    :disabled="!bolehUbah || terkunci"
                    @change="simpanDetail(() => {}, 'Rundown disimpan')"
                  />
                </template>
                <template #cat-cell="{ row }">
                  <UInput
                    v-model="row.original.notes"
                    size="sm"
                    :disabled="!bolehUbah || terkunci"
                    class="w-full"
                    @change="simpanDetail(() => {}, 'Rundown disimpan')"
                  />
                </template>
                <template #aksi-cell="{ row }">
                  <UButton
                    color="error"
                    variant="ghost"
                    size="sm"
                    icon="i-lucide-trash-2"
                    @click="hapusBaris('rundown', row.index)"
                  />
                </template>
              </UTable>
              <ul class="divide-y divide-default lg:hidden">
                <li
                  v-for="(r, i) in (detail.rundown ?? [])"
                  :key="i"
                  class="px-4 py-2.5 text-sm"
                >
                  <b class="text-highlighted">{{ r.time }}{{ r.endtime ? `–${r.endtime}` : '' }}</b> {{ r.activity }}
                  <span class="block text-xs text-muted">{{ r.pic }}{{ r.notes ? ` · ${r.notes}` : '' }}</span>
                </li>
              </ul>
            </AppPanel>
          </template>
          <template v-if="tab === 'harih'">
            <AppPanel
              :title="SEKSI_JUDUL.tasks.judul"
              :icon="SEKSI_JUDUL.tasks.ikon"
              class="mb-4"
            >
              <template #actions>
                <UButton
                  v-if="bolehUbah && !terkunci"
                  color="neutral"
                  variant="outline"
                  size="sm"
                  icon="i-lucide-plus"
                  @click="tambahBaris('tasks')"
                >
                  Task
                </UButton>
              </template>
              <ul class="space-y-1.5">
                <li
                  v-for="(t, i) in (detail.tasks ?? [])"
                  :key="i"
                  class="flex items-center gap-2 rounded-field border border-default px-2.5 py-1.5 text-sm"
                >
                  <UCheckbox
                    v-model="t.done"
                    :disabled="!bolehUbah || terkunci"
                    @update:model-value="simpanDetail(() => {}, 'Task diperbarui')"
                  />
                  <UInput
                    v-model="t.title"
                    size="sm"
                    placeholder="Judul task"
                    :disabled="!bolehUbah || terkunci"
                    class="flex-1"
                    @change="simpanDetail(() => {}, 'Task diperbarui')"
                  />
                  <UInput
                    v-model="t.assignee"
                    size="sm"
                    placeholder="Penanggung jawab"
                    :disabled="!bolehUbah || terkunci"
                    class="hidden w-36 sm:block"
                    @change="simpanDetail(() => {}, 'Task diperbarui')"
                  />
                  <AppTanggal
                    v-model="t.due"
                    size="sm"
                    :disabled="!bolehUbah || terkunci"
                    class="hidden w-36 md:block"
                    @update:model-value="simpanDetail(() => {}, 'Task diperbarui')"
                  />
                  <UButton
                    v-if="bolehUbah && !terkunci"
                    color="error"
                    variant="ghost"
                    size="sm"
                    icon="i-lucide-trash-2"
                    @click="hapusBaris('tasks', i)"
                  />
                </li>
              </ul>
              <p
                v-if="!(detail.tasks ?? []).length"
                class="py-4 text-center text-sm text-dimmed"
              >
                Belum ada task.
              </p>
            </AppPanel>
          </template>
        </template>

        <template v-else-if="tab === 'finance'">
          <AppPanel
            :title="SEKSI_JUDUL.vendors.judul"
            :icon="SEKSI_JUDUL.vendors.ikon"
            flush
            class="mb-4"
          >
            <template #actions>
              <UButton
                v-if="bolehUbah && !terkunci"
                color="neutral"
                variant="outline"
                size="sm"
                icon="i-lucide-plus"
                @click="tambahBaris('vendors')"
              >
                Vendor
              </UButton>
            </template>
            <UTable
              :columns="[{ id: 'nama', header: 'Vendor' }, { id: 'pic', header: 'PIC' }, { id: 'hp', header: 'Telepon' }, { id: 'biaya', header: 'Biaya' }, { id: 'st', header: 'Status' }, ...(bolehUbah && !terkunci ? [{ id: 'aksi', header: '' }] : [])]"
              :data="detail.vendors ?? []"
              class="hidden lg:block"
            >
              <template #nama-cell="{ row }">
                <UInput
                  v-model="row.original.name"
                  size="sm"
                  :disabled="!bolehUbah || terkunci"
                  @change="simpanDetail(() => {}, 'Vendor disimpan')"
                />
              </template>
              <template #pic-cell="{ row }">
                <UInput
                  v-model="row.original.pic"
                  size="sm"
                  :disabled="!bolehUbah || terkunci"
                  @change="simpanDetail(() => {}, 'Vendor disimpan')"
                />
              </template>
              <template #hp-cell="{ row }">
                <UInput
                  v-model="row.original.phone"
                  size="sm"
                  :disabled="!bolehUbah || terkunci"
                  @change="simpanDetail(() => {}, 'Vendor disimpan')"
                />
              </template>
              <template #biaya-cell="{ row }">
                <UInput
                  v-model.number="row.original.cost"
                  type="number"
                  min="0"
                  size="sm"
                  :disabled="!bolehUbah || terkunci"
                  @change="simpanDetail(() => {}, 'Vendor disimpan')"
                />
              </template>
              <template #st-cell="{ row }">
                <USelect
                  v-model="row.original.status"
                  :items="STATUS_SEKSI.map(s => ({ value: s, label: s }))"
                  size="sm"
                  :disabled="!bolehUbah || terkunci"
                  @update:model-value="simpanDetail(() => {}, 'Vendor disimpan')"
                />
              </template>
              <template #aksi-cell="{ row }">
                <UButton
                  color="error"
                  variant="ghost"
                  size="sm"
                  icon="i-lucide-trash-2"
                  @click="hapusBaris('vendors', row.index)"
                />
              </template>
            </UTable>
            <ul class="divide-y divide-default lg:hidden">
              <li
                v-for="(v, i) in (detail.vendors ?? [])"
                :key="i"
                class="px-4 py-2.5 text-sm"
              >
                <b class="text-highlighted">{{ v.name || 'Tanpa nama' }}</b> · <span class="num">{{ rupiah(Number(v.cost) || 0) }}</span>
                <span class="block text-xs text-muted">{{ v.status }} · {{ v.pic }}</span>
              </li>
            </ul>
          </AppPanel>

          <AppPanel
            :title="SEKSI_JUDUL.budget.judul"
            :icon="SEKSI_JUDUL.budget.ikon"
            class="mb-4"
          >
            <template #actions>
              <UButton
                v-if="bolehUbah && !terkunci"
                color="neutral"
                variant="outline"
                size="sm"
                icon="i-lucide-plus"
                @click="tambahBaris('budget')"
              >
                Baris
              </UButton>
            </template>
            <AppStatGrid
              class="mb-3"
              :loading="statMemuat"
              :count="3"
            >
              <AppStat
                label="Income (actual)"
                :value="rupiah(statBudget.income)"
                icon="i-lucide-trending-up"
                tone="success"
              />
              <AppStat
                label="Expense (actual)"
                :value="rupiah(statBudget.expense)"
                icon="i-lucide-trending-down"
                tone="error"
              />
              <AppStat
                label="Profit"
                :value="rupiah(statBudget.profit)"
                icon="i-lucide-wallet"
                :tone="statBudget.profit >= 0 ? 'success' : 'error'"
              />
            </AppStatGrid>
            <UTable
              :columns="[{ id: 'item', header: 'Item' }, { id: 'tipe', header: 'Tipe' }, { id: 'anggaran', header: 'Budget' }, { id: 'aktual', header: 'Actual' }, { id: 'var', header: 'Var' }, ...(bolehUbah && !terkunci ? [{ id: 'aksi', header: '' }] : [])]"
              :data="detail.budget ?? []"
              class="hidden lg:block"
            >
              <template #item-cell="{ row }">
                <UInput
                  v-model="row.original.item"
                  size="sm"
                  :disabled="!bolehUbah || terkunci"
                  @change="simpanDetail(() => {}, 'Budget disimpan')"
                />
              </template>
              <template #tipe-cell="{ row }">
                <USelect
                  v-model="row.original.type"
                  :items="[{ value: 'Expense', label: 'Expense' }, { value: 'Income', label: 'Income' }]"
                  size="sm"
                  :disabled="!bolehUbah || terkunci"
                  @update:model-value="simpanDetail(() => {}, 'Budget disimpan')"
                />
              </template>
              <template #anggaran-cell="{ row }">
                <UInput
                  v-model.number="row.original.budget"
                  type="number"
                  size="sm"
                  :disabled="!bolehUbah || terkunci"
                  @change="simpanDetail(() => {}, 'Budget disimpan')"
                />
              </template>
              <template #aktual-cell="{ row }">
                <UInput
                  v-model.number="row.original.actual"
                  type="number"
                  size="sm"
                  :disabled="!bolehUbah || terkunci"
                  @change="simpanDetail(() => {}, 'Budget disimpan')"
                />
              </template>
              <template #var-cell="{ row }">
                <b
                  class="num"
                  :class="varians(Number(row.original.budget) || 0, Number(row.original.actual) || 0) > 0 ? 'text-error' : 'text-success'"
                >{{ rupiah(varians(Number(row.original.budget) || 0, Number(row.original.actual) || 0)) }}</b>
              </template>
              <template #aksi-cell="{ row }">
                <UButton
                  color="error"
                  variant="ghost"
                  size="sm"
                  icon="i-lucide-trash-2"
                  @click="hapusBaris('budget', row.index)"
                />
              </template>
            </UTable>
            <ul class="divide-y divide-default lg:hidden">
              <li
                v-for="(b, i) in (detail.budget ?? [])"
                :key="i"
                class="px-4 py-2.5 text-sm"
              >
                <b class="text-highlighted">{{ b.item || 'Tanpa nama' }}</b> · {{ b.type }} · <span class="num">{{ rupiah(Number(b.actual) || 0) }}</span>
              </li>
            </ul>
          </AppPanel>

          <AppPanel
            :title="SEKSI_JUDUL.sponsors.judul"
            :icon="SEKSI_JUDUL.sponsors.ikon"
            flush
            class="mb-4"
          >
            <template #actions>
              <UButton
                v-if="bolehUbah && !terkunci"
                color="neutral"
                variant="outline"
                size="sm"
                icon="i-lucide-plus"
                @click="tambahBaris('sponsors')"
              >
                Sponsor
              </UButton>
            </template>
            <UTable
              :columns="[{ id: 'nama', header: 'Sponsor' }, { id: 'paket', header: 'Paket' }, { id: 'nom', header: 'Nominal' }, { id: 'agr', header: 'Agreement' }, { id: 'st', header: 'Status' }, ...(bolehUbah && !terkunci ? [{ id: 'aksi', header: '' }] : [])]"
              :data="detail.sponsors ?? []"
              class="hidden lg:block"
            >
              <template #nama-cell="{ row }">
                <UInput
                  v-model="row.original.name"
                  size="sm"
                  :disabled="!bolehUbah || terkunci"
                  @change="simpanDetail(() => {}, 'Sponsor disimpan')"
                />
              </template>
              <template #paket-cell="{ row }">
                <UInput
                  v-model="row.original.package"
                  size="sm"
                  :disabled="!bolehUbah || terkunci"
                  @change="simpanDetail(() => {}, 'Sponsor disimpan')"
                />
              </template>
              <template #nom-cell="{ row }">
                <UInput
                  v-model.number="row.original.nominal"
                  type="number"
                  min="0"
                  size="sm"
                  :disabled="!bolehUbah || terkunci"
                  @change="simpanDetail(() => {}, 'Sponsor disimpan')"
                />
              </template>
              <template #agr-cell="{ row }">
                <UInput
                  v-model="row.original.agreement"
                  size="sm"
                  :disabled="!bolehUbah || terkunci"
                  @change="simpanDetail(() => {}, 'Sponsor disimpan')"
                />
              </template>
              <template #st-cell="{ row }">
                <USelect
                  v-model="row.original.status"
                  :items="STATUS_SEKSI.map(s => ({ value: s, label: s }))"
                  size="sm"
                  :disabled="!bolehUbah || terkunci"
                  @update:model-value="simpanDetail(() => {}, 'Sponsor disimpan')"
                />
              </template>
              <template #aksi-cell="{ row }">
                <UButton
                  color="error"
                  variant="ghost"
                  size="sm"
                  icon="i-lucide-trash-2"
                  @click="hapusBaris('sponsors', row.index)"
                />
              </template>
            </UTable>
            <ul class="divide-y divide-default lg:hidden">
              <li
                v-for="(sp, i) in (detail.sponsors ?? [])"
                :key="i"
                class="space-y-1.5 px-4 py-3"
              >
                <UInput
                  v-model="sp.name"
                  size="sm"
                  placeholder="Sponsor"
                  :disabled="!bolehUbah || terkunci"
                  @change="simpanDetail(() => {}, 'Sponsor disimpan')"
                />
                <div class="grid grid-cols-2 gap-1.5">
                  <UInput
                    v-model="sp.package"
                    size="sm"
                    placeholder="Paket"
                    :disabled="!bolehUbah || terkunci"
                    @change="simpanDetail(() => {}, 'Sponsor disimpan')"
                  />
                  <UInput
                    v-model.number="sp.nominal"
                    type="number"
                    min="0"
                    size="sm"
                    placeholder="Nominal"
                    :disabled="!bolehUbah || terkunci"
                    @change="simpanDetail(() => {}, 'Sponsor disimpan')"
                  />
                  <UInput
                    v-model="sp.agreement"
                    size="sm"
                    placeholder="Agreement"
                    :disabled="!bolehUbah || terkunci"
                    @change="simpanDetail(() => {}, 'Sponsor disimpan')"
                  />
                  <USelect
                    v-model="sp.status"
                    :items="STATUS_SEKSI.map(s => ({ value: s, label: s }))"
                    size="sm"
                    :disabled="!bolehUbah || terkunci"
                    @update:model-value="simpanDetail(() => {}, 'Sponsor disimpan')"
                  />
                </div>
                <UButton
                  v-if="bolehUbah && !terkunci"
                  color="error"
                  variant="ghost"
                  size="sm"
                  icon="i-lucide-trash-2"
                  label="Hapus"
                  @click="hapusBaris('sponsors', i)"
                />
              </li>
              <li
                v-if="!(detail.sponsors ?? []).length"
                class="px-4 py-4 text-center text-sm text-dimmed"
              >
                Belum ada sponsor.
              </li>
            </ul>
            <p class="px-4 py-2.5 text-right text-sm">
              Total sponsor masuk: <b class="text-highlighted num">{{ rupiah(totalSponsor) }}</b>
            </p>
          </AppPanel>
        </template>

        <template v-else>
          <div class="mb-4 flex flex-wrap items-center gap-2 print:hidden">
            <UButton
              color="primary"
              icon="i-lucide-printer"
              @click="cetak()"
            >
              Cetak / simpan PDF
            </UButton>
            <p
              v-if="berubah"
              class="text-xs font-semibold text-warning"
            >
              Ada isian yang belum disimpan — Overview sudah memakainya, tapi simpan dulu sebelum dibagikan.
            </p>
          </div>
          <EventBriefingOverview
            :acara="acara"
            :b="draf"
            :rundown="detail.rundown ?? []"
          />
        </template>
      </template>

      <ResponsiveSheet
        v-model:open="sheetEdit"
        title="Edit event"
      >
        <EventForm
          v-if="acara"
          :awal="acara as never"
          :pic-terkunci="namaSaya"
          @simpan="simpanEdit($event)"
          @batal="sheetEdit = false"
        />
      </ResponsiveSheet>

      <ResponsiveSheet
        v-model:open="sheetHapus"
        title="Hapus event?"
      >
        <p
          v-if="infoHapus.lunas"
          class="text-sm text-muted"
        >
          Event <b class="text-highlighted">{{ String(acara?.title ?? '') }}</b> sudah punya
          <b class="text-highlighted num">{{ angka(infoHapus.lunas) }} pesanan lunas</b>.
          Menghapusnya berarti menghapus jejak uang yang benar-benar masuk.
        </p>
        <p
          v-if="infoHapus.gantung"
          class="mt-2 text-sm text-muted"
        >
          <b class="text-highlighted num">{{ angka(infoHapus.gantung) }}</b> di antaranya refundnya sudah
          disetujui tapi belum diselesaikan — buka Ticketing › Penjualan lalu tekan Selesaikan refund (manajemen).
        </p>
        <p
          v-if="infoHapus.lunas"
          class="mt-2 text-sm text-muted"
        >
          Kalau acaranya batal, selesaikan lewat refund pada pesanan itu dulu. Kalau cuma ingin
          menyembunyikannya dari daftar aktif, ubah statusnya jadi Event Done.
        </p>
        <p
          v-else
          class="text-sm text-muted"
        >
          Event ini dihapus. Rincian (rundown, vendor, budget, sponsor, task) ikut terhapus.
        </p>
        <template #footer>
          <UButton
            v-if="!infoHapus.lunas"
            color="error"
            loading-auto
            @click="hapus()"
          >
            Ya, hapus
          </UButton>
          <UButton
            color="neutral"
            variant="outline"
            @click="sheetHapus = false"
          >
            {{ infoHapus.lunas ? 'Tutup' : 'Batal' }}
          </UButton>
        </template>
      </ResponsiveSheet>
    </AppPage>
  </EventGerbang>
</template>
