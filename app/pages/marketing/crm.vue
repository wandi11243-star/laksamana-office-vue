<!--
  Marketing › Database Client (old renderCRM + export/import, deploy/marketing/index.html:5543-5948;
  marketing.md D.2). Search (nama, perusahaan, hp, email, ig), the relation
  filter and the Source filter (SOURCES + any typed source in use), then the grouping filters added
  Dec 2026: Industri and Jumlah orang, each option with its number of clients. Columns
  KOL_CRM; a star marks a VIP client (spending on finished events above Rp20 juta).

  On top (owner request, Nov 2026 — "kasih seperti di dashboard"): stat cards
  for the filtered list and two rankings, Top omset (spending on finished
  events, with the average per event) and Top jumlah event (events won:
  Confirmed / Deal / Event Done). The company name leads each row — one
  company can have several client PICs. The rankings are MONTHLY by default
  (event date in the picked month); clearing the month = all time. The plain
  list ("Semua client") and the total cards are always all time.

  Export follows the CURRENT filter, as before. Import reads the file into a
  preview first — nothing changes until "Terapkan"; rows match by ID, then
  phone, then name. Each change is its own versioned write; a refusal stops the
  run and the screen reloads what was stored.
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { ClientMkt, EventMkt, KolomMkt, RencanaImporMkt } from '~/utils/marketing'
import {
  BATAS_VIP_MKT, KOLOM_CSV_CLIENT, OPSI_RELASI_MKT, SOURCE_CLIENT_MKT, TAHAP_TERBUKA_MKT, bacaCsvMkt, csvTeksMkt,
  eventsClientMkt, menangClientMkt, peluangClientMkt, rencanaImporClient, saringClientMkt, selesaiClientMkt, tglMkt,
} from '~/utils/marketing'
import { belanjaClientMkt, eventFinance } from '~/utils/marketing-uang'
import { ikonStatusMkt, warnaStatusMkt } from '~/utils/status-marketing'
import { hariIni, rupiah } from '~/utils/format'
import { unduhCsv } from '~/utils/riwayat'
import { cocokProfilMkt, opsiSaringIndustriMkt, opsiSaringRombonganMkt, perusahaanMkt } from '~/utils/marketing-profil'

definePageMeta({ access: ['marketing'] })

const toast = useToast()
const { data: st, error } = useStateMkt()
const { saya, can } = useAksesMkt()

const SEMUA = '__semua'
const f = useState('mkt-crm-filter', () => ({ q: '', rel: '', source: '', industri: '', rombongan: '' }))
const fRel = computed({ get: () => f.value.rel || SEMUA, set: (v: string) => {
  f.value.rel = v === SEMUA ? '' : v
} })
const fSource = computed({ get: () => f.value.source || SEMUA, set: (v: string) => {
  f.value.source = v === SEMUA ? '' : v
} })
// Select items cannot hold '', so "everyone" is SEMUA on screen and '' in the filter.
const fIndustri = computed({ get: () => f.value.industri || SEMUA, set: (v: string) => {
  f.value.industri = v === SEMUA ? '' : v
} })
const fRombongan = computed({ get: () => f.value.rombongan || SEMUA, set: (v: string) => {
  f.value.rombongan = v === SEMUA ? '' : v
} })
const keSemua = (o: { value: string, label: string }) => ({ ...o, value: o.value || SEMUA })
const opsiIndustri = computed(() => opsiSaringIndustriMkt(st.value.clients).map(keSemua))
const opsiRombongan = computed(() => opsiSaringRombonganMkt(st.value.clients).map(keSemua))
const opsiRel = [{ value: SEMUA, label: 'Semua Client' }, ...OPSI_RELASI_MKT]
const opsiSource = computed(() => [
  { value: SEMUA, label: 'Semua Source' },
  ...[...new Set([...SOURCE_CLIENT_MKT, ...st.value.clients.map(c => c.source).filter((s): s is string => !!s)])].map(s => ({ value: s, label: s })),
])

const belanja = (id: string) => belanjaClientMkt(st.value.events, st.value.settings, id)
const namaUser = (id?: string) => st.value.users.find(u => u.id === id)?.name ?? '—'
const tags = (id: string) => ({
  open: peluangClientMkt(st.value.events, id),
  repeat: selesaiClientMkt(st.value.events, id).length > 1,
  deal: menangClientMkt(st.value.events, id).length > 0,
})

/**
 * The month the Top rankings look at (YYYY-MM); '' = all time. Default: this
 * month. The plain client list ("Semua client") ignores it and is always all
 * time (owner request, Nov 2026: "database client semua tanpa filter bulan").
 */
const bulan = useState('mkt-crm-bulan', () => hariIni().slice(0, 7))
/** Rankings per month, or over every event the client ever made with us. */
const rentang = useState<'bulan' | 'semua'>('mkt-crm-rentang', () => 'bulan')
/** The month the rankings actually use ('' = all time). */
const bulanTop = computed(() => (rentang.value === 'bulan' ? bulan.value : ''))
const NAMA_BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const namaPeriode = (p: string) => (p ? `${NAMA_BULAN[Number(p.slice(5, 7)) - 1] ?? ''} ${p.slice(0, 4)}` : 'selama buat event')
const labelBulan = computed(() => namaPeriode(bulanTop.value))
const diPeriode = (p: string) => (e: EventMkt) => !p || String(e.tanggal ?? '').startsWith(p)

// ---- the list & rankings ----
type ModeUrut = 'semua' | 'omset' | 'jumlah'
/** The table's ordering, kept apart from the stored sort so `periode` can read it. */
const urutTop = useState<ModeUrut>('mkt-crm-mode', () => 'semua')
/** The period the TABLE shows: all time for the plain list, the picked month for a Top ranking. */
const periode = computed(() => (urutTop.value === 'semua' ? '' : bulanTop.value))
const labelPeriode = computed(() => namaPeriode(periode.value))

/** Omset of the client's FINISHED events in the period (all time = Total Spending). */
const omsetP = (id: string, p = periode.value) => (p
  ? selesaiClientMkt(st.value.events, id).filter(diPeriode(p)).reduce((a, e) => a + eventFinance(e, st.value.settings).grand, 0)
  : belanja(id))
/** Events this client made with us in the period (won: Confirmed / Deal / Event Done). */
const jmlEvent = (id: string, p = periode.value) => menangClientMkt(st.value.events, id).filter(diPeriode(p)).length
/** Omset per finished event in the period. */
const rataEvent = (id: string) => {
  const n = selesaiClientMkt(st.value.events, id).filter(diPeriode(periode.value)).length
  return n ? Math.round(omsetP(id) / n) : 0
}

const KOL: KolomMkt<ClientMkt>[] = [
  { k: 'nama', t: 'Client', v: c => c.nama, def: true },
  { k: 'kontak', t: 'Kontak', v: c => c.hp },
  { k: 'source', t: 'Source', v: c => c.source },
  { k: 'pic', t: 'Marketing PIC', v: c => namaUser(c.mktPIC) },
  { k: 'peluang', t: 'Peluang', v: c => peluangClientMkt(st.value.events, c.id).length, turun: true },
  { k: 'spend', t: 'Omset', v: c => omsetP(c.id), turun: true },
  { k: 'jml', t: 'Jumlah Event', v: c => jmlEvent(c.id), turun: true },
  { k: 'fu', t: 'Next FU', v: c => c.nextFU },
]
const tbl = useTabelMkt('crm', KOL, () => `${f.value.q}|${f.value.rel}|${f.value.source}|${f.value.industri}|${f.value.rombongan}|${periode.value}`)
const data = computed(() => saringClientMkt(st.value.clients, st.value.events, f.value).filter(c => cocokProfilMkt(c, f.value)))
const urut = computed(() => tbl.susun(data.value))
const hal = computed(() => tbl.potong(urut.value))

// Follow a sort picked by clicking a column header too.
watch(() => tbl.urut.value, (u) => {
  urutTop.value = u?.arah === -1 && u.k === 'spend' ? 'omset' : u?.arah === -1 && u.k === 'jml' ? 'jumlah' : 'semua'
}, { immediate: true })
const mode = computed<ModeUrut>({
  get: () => urutTop.value,
  set: (v) => {
    urutTop.value = v
    tbl.urut.value = v === 'omset' ? { k: 'spend', arah: -1 } : v === 'jumlah' ? { k: 'jml', arah: -1 } : { k: 'nama', arah: 1 }
    tbl.hal.value = 1
  },
})
/** The rank in front of a name while a Top ordering is on (only clients that score). */
const peringkat = computed(() => {
  const m = new Map<string, number>()
  if (mode.value === 'semua') return m
  urut.value.forEach((c, i) => {
    if ((mode.value === 'omset' ? omsetP(c.id) : jmlEvent(c.id)) > 0) m.set(c.id, i + 1)
  })
  return m
})
const ringkas = computed(() => {
  const rows = data.value
  const pt = new Set(rows.map(c => perusahaanMkt(c).toLowerCase()).filter(Boolean))
  let omset = 0
  let nSelesai = 0
  let pernahDeal = 0
  let topOmset: ClientMkt | null = null
  let topJml: ClientMkt | null = null
  let topOmsetN = 0
  let topJmlN = 0
  // Totals are all time (the client database); the two Top cards follow the picked month.
  for (const c of rows) {
    omset += omsetP(c.id, '')
    nSelesai += selesaiClientMkt(st.value.events, c.id).length
    if (jmlEvent(c.id, '')) pernahDeal++
    const b = omsetP(c.id, bulanTop.value)
    const j = jmlEvent(c.id, bulanTop.value)
    if (b > topOmsetN) [topOmset, topOmsetN] = [c, b]
    if (j > topJmlN) [topJml, topJmlN] = [c, j]
  }
  const perorangan = rows.filter(c => !perusahaanMkt(c)).length
  return { total: rows.length, pt: pt.size, perorangan, omset, nSelesai, pernahDeal, topOmset, topJml, topOmsetN, topJmlN }
})
const namaTampil = (c: ClientMkt | null) => (c ? (perusahaanMkt(c) ? `${perusahaanMkt(c)} · ${c.nama}` : c.nama) : '')
const kolom: TableColumn<ClientMkt>[] = [
  { id: 'nama', header: tbl.kepala('nama', 'Client'), meta: { class: { th: 'min-w-[160px]', td: 'min-w-[160px] max-w-[240px]' } } },
  { id: 'kontak', header: tbl.kepala('kontak', 'Kontak'), meta: { class: { th: 'w-32', td: 'w-32' } } },
  { id: 'source', header: tbl.kepala('source', 'Source'), meta: { class: { th: 'w-24', td: 'w-24' } } },
  { id: 'pic', header: tbl.kepala('pic', 'Marketing PIC'), meta: { class: { th: 'w-28', td: 'w-28' } } },
  { id: 'peluang', header: tbl.kepala('peluang', 'Peluang'), meta: { class: { th: 'min-w-[140px]', td: 'min-w-[140px] max-w-[200px]' } } },
  // Omset of the picked month (all time = Total Spending), with the event count under it.
  { id: 'spend', header: () => tbl.kepala('spend', periode.value ? `Omset ${labelPeriode.value}` : 'Total Spending')(), meta: { class: { th: 'w-40', td: 'w-40 whitespace-nowrap' } } },
  { id: 'fu', header: tbl.kepala('fu', 'Next FU'), meta: { class: { th: 'w-24', td: 'w-24 whitespace-nowrap' } } },
  { id: 'buka', header: '', meta: { class: { th: 'w-10', td: 'w-10' } } },
]

// ---- sheets ----
const detailId = ref<string | null>(null)
const detailBuka = ref(false)
const formBuka = ref(false)
const formClient = ref<ClientMkt | null>(null)
const fuBuka = ref(false)
const fuClient = ref<string | null>(null)
function lihat(c: ClientMkt) {
  detailId.value = c.id
  detailBuka.value = true
}
function baru() {
  formClient.value = null
  formBuka.value = true
}
function edit(c: ClientMkt) {
  formClient.value = c
  formBuka.value = true
}
function followUp(id: string) {
  fuClient.value = id
  fuBuka.value = true
}

// ---- export ----
function ekspor() {
  const rows = data.value
  if (!rows.length) return toast.add({ title: 'Tidak ada yang diekspor', description: 'Saringan saat ini tidak memulangkan satu client pun. Longgarkan dulu saringannya.', color: 'error' })
  const baris: unknown[][] = [KOLOM_CSV_CLIENT.map(k => k.k)]
  for (const c of rows) {
    baris.push(KOLOM_CSV_CLIENT.map((kol) => {
      if (kol.tulis) return kol.tulis(c)
      if (kol.k === 'Marketing PIC') return c.mktPIC ? namaUser(c.mktPIC) : ''
      if (kol.k === 'Jumlah Event') return eventsClientMkt(st.value.events, c.id).length
      if (kol.k === 'Peluang Aktif') return peluangClientMkt(st.value.events, c.id).length
      if (kol.k === 'Total Spending') return belanja(c.id)
      return kol.b ? (c[kol.b] ?? '') : ''
    }))
  }
  unduhCsv(`database_client_${hariIni()}.csv`, csvTeksMkt(baris))
  logDenganCobaLagi(() => logMkt('client', '-', 'Database Client diekspor', `${rows.length} baris · oleh ${saya.value?.user.name ?? ''}`))
  toast.add({ title: 'Export selesai', description: `${rows.length} client diunduh. Buka langsung di Excel, sunting, lalu Import Excel untuk mengembalikannya.`, color: 'success' })
}

// ---- import ----
const berkas = ref<HTMLInputElement | null>(null)
const rencana = ref<(RencanaImporMkt & { berkas: string }) | null>(null)
const imporBuka = ref(false)
const sibuk = ref(false)
function pilihBerkas() {
  if (!can('edit_client')) return toast.add({ title: 'Akses ditolak', description: 'Kamu tidak punya izin mengubah data client.', color: 'error' })
  berkas.value?.click()
}
function bacaBerkas(ev: Event) {
  const inp = ev.target as HTMLInputElement
  const file = inp.files?.[0]
  inp.value = ''
  if (!file) return
  const fr = new FileReader()
  fr.onerror = () => toast.add({ title: 'Gagal membaca berkas', description: 'Berkasnya tidak bisa dibuka. Dari Excel: Save As → CSV UTF-8.', color: 'error' })
  fr.onload = () => {
    const r = rencanaImporClient(bacaCsvMkt(String(fr.result ?? '')), st.value.clients, st.value.users, saya.value?.user.id ?? '')
    if ('judul' in r) return toast.add({ title: r.judul, description: r.pesan, color: 'error' })
    rencana.value = { ...r, berkas: file.name }
    imporBuka.value = true
  }
  fr.readAsText(file, 'utf-8')
}
const labelKolom = (b: string) => KOLOM_CSV_CLIENT.find(k => k.b === b)?.k ?? b
async function terapkan() {
  const R = rencana.value
  if (!R || !can('edit_client')) return
  const hari = hariIni()
  sibuk.value = true
  const ok = await mktSimpan(async () => {
    for (const x of R.ubah) await tambalMkt<ClientMkt>('clients', x.c.id, { ...x.nilai, lastContact: hari }, x.c.updatedAt)
    for (const x of R.baru) await buatMkt<ClientMkt>('clients', { ...x.c, createdAt: hari, lastContact: hari })
  }, `${R.baru.length} client baru, ${R.ubah.length} diperbarui.`, {
    refType: 'client', action: 'Impor Database Client dari Excel',
    detail: `${R.baru.length} baru · ${R.ubah.length} diperbarui · ${R.lewat.length} dilewati · berkas ${R.berkas || '-'} · oleh ${saya.value?.user.name ?? ''}`,
  })
  sibuk.value = false
  if (!ok) return
  imporBuka.value = false
  rencana.value = null
}
</script>

<template>
  <AppPage
    title="Database Client"
    description="Semua klien dalam satu tempat — riwayat komunikasi & event tersimpan permanen."
  >
    <template #actions>
      <UButton
        label="Export Excel"
        icon="i-lucide-download"
        color="neutral"
        variant="outline"
        @click="ekspor"
      />
      <UButton
        v-if="can('edit_client')"
        label="Import Excel"
        icon="i-lucide-upload"
        color="neutral"
        variant="outline"
        @click="pilihBerkas"
      />
      <UButton
        v-if="can('edit_client')"
        label="Client Baru"
        icon="i-lucide-plus"
        @click="baru"
      />
    </template>
    <input
      ref="berkas"
      type="file"
      accept=".csv,.txt,text/csv"
      class="hidden"
      @change="bacaBerkas"
    >

    <MarketingGerbang layar="crm">
      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :title="`Gagal memuat data Marketing: ${apiErrorMessage(error)}`"
        class="mb-5"
      />

      <AppStatGrid :count="4">
        <AppStat
          label="Total Client"
          :value="ringkas.total"
          icon="i-lucide-users"
          :sub="`${ringkas.pt} perusahaan · ${ringkas.perorangan} perorangan`"
        />
        <AppStat
          label="Total Omset Client"
          :value="rupiah(ringkas.omset)"
          icon="i-lucide-wallet"
          tone="success"
          :sub="`dari ${ringkas.nSelesai} event selesai · ${ringkas.pernahDeal} client buat event`"
        />
        <AppStat
          :label="`Top Omset · ${labelBulan}`"
          :value="ringkas.topOmset ? rupiah(ringkas.topOmsetN) : '—'"
          icon="i-lucide-trophy"
          tone="gold"
          :sub="ringkas.topOmset ? namaTampil(ringkas.topOmset) : `Belum ada event selesai di ${labelBulan}`"
          wrap
        />
        <AppStat
          :label="`Top Jumlah Event · ${labelBulan}`"
          :value="ringkas.topJml ? ringkas.topJmlN : '—'"
          :satuan="ringkas.topJml ? 'event' : undefined"
          icon="i-lucide-calendar-heart"
          tone="info"
          :sub="ringkas.topJml ? namaTampil(ringkas.topJml) : `Belum ada event di ${labelBulan}`"
          wrap
        />
      </AppStatGrid>

      <AppPanel>
        <div class="mb-3 flex flex-wrap items-center gap-3">
          <AppSeg
            v-model="mode"
            :options="[
              { value: 'semua', label: 'Semua client', icon: 'i-lucide-list' },
              { value: 'omset', label: 'Top omset', icon: 'i-lucide-trophy' },
              { value: 'jumlah', label: 'Top jumlah event', icon: 'i-lucide-calendar-heart' },
            ]"
          />
          <!-- The period only steers the Top rankings; the plain list is all time. -->
          <template v-if="mode !== 'semua'">
            <AppSeg
              v-model="rentang"
              :options="[
                { value: 'bulan', label: 'Bulanan', icon: 'i-lucide-calendar' },
                { value: 'semua', label: 'Selama buat event', icon: 'i-lucide-infinity' },
              ]"
            />
            <div
              v-if="rentang === 'bulan'"
              class="w-48"
            >
              <AppBulan
                v-model="bulan"
                aria-label="Bulan peringkat"
              />
            </div>
          </template>
          <span
            v-if="mode !== 'semua'"
            class="text-sm text-muted"
          >{{ mode === 'omset' ? `Omset event selesai terbesar · ${labelPeriode}.` : `Event terbanyak (Confirmed, Deal, Event Done) · ${labelPeriode}.` }}</span>
        </div>
        <!-- Search across the top, the four filters in even columns under it (two on a tablet, stacked on a phone). -->
        <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <UInput
            v-model="f.q"
            type="search"
            icon="i-lucide-search"
            placeholder="Cari nama, perusahaan, kontak..."
            class="w-full sm:col-span-2 xl:col-span-4"
          />
          <USelect
            v-model="fRel"
            :items="opsiRel"
            class="w-full"
            aria-label="Relasi"
          />
          <USelect
            v-model="fSource"
            :items="opsiSource"
            class="w-full"
            aria-label="Source"
          />
          <USelect
            v-model="fIndustri"
            :items="opsiIndustri"
            class="w-full"
            aria-label="Industri"
          />
          <USelect
            v-model="fRombongan"
            :items="opsiRombongan"
            class="w-full"
            aria-label="Jumlah orang"
          />
        </div>
      </AppPanel>

      <AppPanel flush>
        <p
          v-if="!data.length"
          class="p-8 text-center text-sm text-muted"
        >
          <b class="block text-base text-highlighted">Tidak ada client</b>
          Ubah filter atau tambah client baru.
        </p>
        <template v-else>
          <AppTabel
            :halaman="false"
            :data="hal"
            :columns="kolom"
            class="hidden lg:block"
            :ui="{ root: 'overflow-x-auto', base: 'w-full table-auto', thead: 'bg-table-head', th: 'px-3 py-2.5 text-[11px] whitespace-nowrap text-table-head-text', td: 'px-3 py-2.5 text-xs whitespace-normal align-top', tr: 'cursor-pointer' }"
            @select="(_e: Event, r: { original: ClientMkt }) => lihat(r.original)"
          >
            <template #nama-cell="{ row }">
              <!-- Long names wrap down to the next line, never truncated. -->
              <!-- The company leads (bigger), the client PIC under it. Long names wrap, never truncated. -->
              <div class="flex min-w-0 items-start gap-2">
                <span
                  v-if="peringkat.get(row.original.id)"
                  class="num mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold"
                  :class="peringkat.get(row.original.id)! <= 3 ? 'bg-primary text-white' : 'bg-muted text-highlighted'"
                >{{ peringkat.get(row.original.id) }}</span>
                <div class="min-w-0">
                  <p class="flex items-center gap-1 text-base font-bold break-words text-highlighted [overflow-wrap:anywhere]">
                    {{ perusahaanMkt(row.original) || row.original.nama }}
                    <UIcon
                      v-if="belanja(row.original.id) > BATAS_VIP_MKT"
                      name="i-lucide-star"
                      class="size-3.5 shrink-0 text-primary-500"
                      title="Klien VIP — total belanja di atas Rp20 juta"
                    />
                  </p>
                  <p class="text-xs break-words text-muted [overflow-wrap:anywhere]">
                    {{ perusahaanMkt(row.original) ? row.original.nama : 'Perorangan' }}
                  </p>
                </div>
              </div>
            </template>
            <template #kontak-cell="{ row }">
              <div class="min-w-0">
                <p class="text-xs break-words [overflow-wrap:anywhere]">
                  {{ row.original.hp }}
                </p>
                <p class="text-xs break-words text-muted [overflow-wrap:anywhere]">
                  {{ row.original.email || row.original.ig || '' }}
                </p>
              </div>
            </template>
            <template #source-cell="{ row }">
              <UBadge
                v-if="row.original.source"
                :label="row.original.source"
                color="neutral"
                variant="soft"
              />
            </template>
            <template #pic-cell="{ row }">
              <span class="block min-w-0 break-words [overflow-wrap:anywhere]">{{ namaUser(row.original.mktPIC) }}</span>
            </template>
            <template #peluang-cell="{ row }">
              <div class="flex min-w-0 flex-wrap gap-1">
                <AppStatus
                  v-for="e in tags(row.original.id).open.slice(0, 3)"
                  :key="e.id"
                  :color="warnaStatusMkt(e.status)"
                  :icon="ikonStatusMkt(e.status)"
                  size="sm"
                >
                  {{ e.status }}
                </AppStatus>
                <UBadge
                  v-if="tags(row.original.id).open.length > 3"
                  :label="`+${tags(row.original.id).open.length - 3}`"
                  color="neutral"
                  variant="soft"
                />
                <AppStatus
                  v-if="tags(row.original.id).repeat"
                  color="gold"
                  icon="i-lucide-repeat"
                  size="sm"
                >
                  Repeat
                </AppStatus>
                <AppStatus
                  v-else-if="tags(row.original.id).deal"
                  color="success"
                  icon="i-lucide-handshake"
                  size="sm"
                >
                  Pernah deal
                </AppStatus>
                <span
                  v-if="!tags(row.original.id).open.length && !tags(row.original.id).deal"
                  class="text-muted"
                >—</span>
              </div>
            </template>
            <template #spend-cell="{ row }">
              <span class="num block whitespace-nowrap">{{ omsetP(row.original.id) ? rupiah(omsetP(row.original.id)) : '—' }}</span>
              <span
                v-if="jmlEvent(row.original.id)"
                class="num block text-xs whitespace-nowrap text-muted"
              >{{ jmlEvent(row.original.id) }} event<template v-if="rataEvent(row.original.id)"> · ±{{ rupiah(rataEvent(row.original.id)) }}/event</template></span>
            </template>
            <template #fu-cell="{ row }">
              <span class="num whitespace-nowrap">{{ row.original.nextFU ? tglMkt(row.original.nextFU) : '—' }}</span>
            </template>
            <template #buka-cell>
              <UIcon
                name="i-lucide-chevron-right"
                class="size-4 text-muted"
              />
            </template>
          </AppTabel>
          <ul class="divide-y divide-default lg:hidden">
            <li
              v-for="c in hal"
              :key="c.id"
            >
              <button
                type="button"
                class="flex w-full items-start justify-between gap-3 p-4 text-left hover:bg-muted"
                @click="lihat(c)"
              >
                <span class="min-w-0">
                  <span class="flex items-center gap-1 text-base font-bold text-highlighted">
                    <span
                      v-if="peringkat.get(c.id)"
                      class="num text-gold-deep"
                    >#{{ peringkat.get(c.id) }}</span>
                    {{ perusahaanMkt(c) || c.nama }}
                    <UIcon
                      v-if="belanja(c.id) > BATAS_VIP_MKT"
                      name="i-lucide-star"
                      class="size-3.5 text-primary-500"
                    />
                  </span>
                  <span class="block text-xs text-muted">{{ perusahaanMkt(c) ? c.nama : 'Perorangan' }} · {{ c.hp }}</span>
                  <span class="block text-xs text-muted">{{ [c.source, namaUser(c.mktPIC)].filter(Boolean).join(' · ') }}</span>
                  <span class="mt-1 flex flex-wrap gap-1">
                    <AppStatus
                      v-for="e in tags(c.id).open.slice(0, 3)"
                      :key="e.id"
                      :color="warnaStatusMkt(e.status)"
                      :icon="ikonStatusMkt(e.status)"
                      size="sm"
                    >{{ e.status }}</AppStatus>
                  </span>
                </span>
                <span class="shrink-0 text-right text-xs">
                  <span class="num block font-semibold">{{ omsetP(c.id) ? rupiah(omsetP(c.id)) : '—' }}</span>
                  <span
                    v-if="jmlEvent(c.id)"
                    class="num block text-muted"
                  >{{ jmlEvent(c.id) }} event</span>
                  <span
                    v-if="c.nextFU"
                    class="block text-muted"
                  >FU {{ tglMkt(c.nextFU) }}</span>
                </span>
              </button>
            </li>
          </ul>
          <MarketingPager
            v-model="tbl.hal.value"
            :total="data.length"
          />
        </template>
      </AppPanel>
      <p class="flex gap-2 px-1 text-xs text-muted">
        <UIcon
          name="i-lucide-info"
          class="mt-0.5 size-4 shrink-0"
        />
        <span>
          <em>Peluang aktif</em> = event yang tahapnya masih {{ TAHAP_TERBUKA_MKT.join(' / ') }}. Event <em>Deal</em>, <em>Event Done</em>,
          dan <em>Lost</em> tidak dihitung sebagai peluang. Ikon bintang = <em>klien VIP</em> — total belanjanya di atas Rp20 juta.
        </span>
      </p>
    </MarketingGerbang>

    <MarketingClientDetail
      v-model:open="detailBuka"
      :client-id="detailId"
      @edit="edit"
      @follow-up="followUp"
    />
    <MarketingClientForm
      v-model:open="formBuka"
      :client="formClient"
    />
    <MarketingFollowUp
      v-model:open="fuBuka"
      :client-id="fuClient"
    />

    <ResponsiveSheet
      v-model:open="imporBuka"
      title="Import Database Client"
      description="Periksa dulu sebelum diterapkan"
      lebar
    >
      <template v-if="rencana">
        <UAlert
          color="neutral"
          variant="subtle"
          icon="i-lucide-info"
          :title="`Berkas ${rencana.berkas}`"
          description="Perubahan di bawah belum disimpan — tidak ada yang berubah sampai tombol Terapkan ditekan, dan sesudah itu tidak bisa dibatalkan."
        />
        <div class="my-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <p class="text-xs text-muted">
              Client baru
            </p>
            <b class="num text-xl text-success">{{ rencana.baru.length }}</b>
          </div>
          <div>
            <p class="text-xs text-muted">
              Diperbarui
            </p>
            <b class="num text-xl text-primary-700">{{ rencana.ubah.length }}</b>
          </div>
          <div>
            <p class="text-xs text-muted">
              Tidak berubah
            </p>
            <b class="num text-xl">{{ rencana.sama.length }}</b>
          </div>
          <div>
            <p class="text-xs text-muted">
              Dilewati
            </p>
            <b
              class="num text-xl"
              :class="rencana.lewat.length ? 'text-error' : ''"
            >{{ rencana.lewat.length }}</b>
          </div>
        </div>
        <div
          v-if="rencana.ubah.length"
          class="mb-4"
        >
          <p class="mb-1 text-sm font-semibold">
            Yang diperbarui (10 pertama)
          </p>
          <ul class="divide-y divide-default text-sm">
            <li
              v-for="x in rencana.ubah.slice(0, 10)"
              :key="x.c.id"
              class="py-1.5"
            >
              <b>{{ x.c.nama }}</b>
              <span class="block text-xs text-muted">{{ x.beda.map(labelKolom).join(', ') }}</span>
            </li>
          </ul>
          <p
            v-if="rencana.ubah.length > 10"
            class="text-xs text-muted"
          >
            …dan {{ rencana.ubah.length - 10 }} client lagi.
          </p>
        </div>
        <div
          v-if="rencana.baru.length"
          class="mb-4"
        >
          <p class="mb-1 text-sm font-semibold">
            Client baru (10 pertama)
          </p>
          <div class="flex flex-wrap gap-1">
            <UBadge
              v-for="x in rencana.baru.slice(0, 10)"
              :key="x.n"
              :label="x.c.nama"
              color="neutral"
              variant="soft"
            />
            <span
              v-if="rencana.baru.length > 10"
              class="text-xs text-muted"
            >+{{ rencana.baru.length - 10 }} lagi</span>
          </div>
        </div>
        <UAlert
          v-if="rencana.lewat.length"
          color="error"
          variant="subtle"
          icon="i-lucide-triangle-alert"
          :title="`${rencana.lewat.length} baris dilewati.`"
          :description="rencana.lewat.slice(0, 6).map(x => `baris ${x.n} (${x.sebab})`).join(' · ') + (rencana.lewat.length > 6 ? ' …' : '')"
          class="mb-3"
        />
        <UAlert
          v-if="rencana.ingat.length"
          color="warning"
          variant="subtle"
          icon="i-lucide-triangle-alert"
          :description="rencana.ingat.slice(0, 6).join('\n') + (rencana.ingat.length > 6 ? `\n…dan ${rencana.ingat.length - 6} lagi.` : '')"
          :ui="{ description: 'whitespace-pre-line' }"
        />
      </template>
      <template #footer>
        <UButton
          :label="`Terapkan ${rencana ? rencana.baru.length + rencana.ubah.length : 0} perubahan`"
          icon="i-lucide-check"
          :disabled="!rencana || !(rencana.baru.length + rencana.ubah.length)"
          :loading="sibuk"
          @click="terapkan"
        />
        <UButton
          label="Batal"
          color="neutral"
          variant="outline"
          @click="imporBuka = false; rencana = null"
        />
      </template>
    </ResponsiveSheet>
  </AppPage>
</template>
