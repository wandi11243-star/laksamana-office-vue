<!--
  Database Klien › Analisa klien (28 Dec 2026; BD task "Marketing Page (CRM) All CUSTOMER": "Client analisa (nama
  client, total buat acara di LM, omset, PIC)" and "Bisa filter client event (by frekuensi, omset, berapa event,
  detail event)"; the user chose a tab next to Ringkasan and Analitik). One row per client: events held, omset and
  the average in the period; the last event and how often a year over all time; filters for each; sorted by any
  column; exported to Excel or sent a broadcast as it is filtered. A row opens the client card. Under each name the
  client's level and activity tags (KlienTanda), as in every client list.
  Omset counts Event Done only, like the client table's Total Spending. Rules: utils/klien-analisa.ts.
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { BarisAnalisaMkt, SaringAnalisaMkt } from '~/utils/klien-analisa'
import {
  KOSONG_PIC_ANALISA, OPSI_ACARA_ANALISA, OPSI_FREKUENSI_ANALISA, OPSI_OMSET_ANALISA, OPSI_POTENSI_ANALISA, OPSI_TERAKHIR_ANALISA,
  SARING_ANALISA_AWAL, URUT_POTENSI_ANALISA, barisAnalisaMkt, barisCsvAnalisaMkt, opsiJenisAnalisaMkt,
  ringkasAnalisaMkt, saringAnalisaMkt, teksFrekuensiMkt,
} from '~/utils/klien-analisa'
import { kodeKlienMkt } from '~/utils/klien-kode'
import type { SaringItem } from '~/components/AppSaring.vue'
import { opsiSaringKemitraanMkt } from '~/utils/klien-kemitraan'
import { bacaPotensiMkt, potensiSemuaMkt } from '~/utils/klien-analitik'
import type { EventMkt, KolomMkt } from '~/utils/marketing'
import { csvTeksMkt, hariAntaraMkt, tglMkt } from '~/utils/marketing'
import { orangMkt, perusahaanMkt } from '~/utils/marketing-profil'
import { eventFinance } from '~/utils/marketing-uang'
import { unduhCsv } from '~/utils/riwayat'
import { fTglP, hariIni, rupiah } from '~/utils/format'
import { periodeSahMkt, rentangKlienMkt, tahunAdaMkt } from '~/utils/klien-periode'

definePageMeta({ access: ['marketing'] })

const toast = useToast()
const { data: st, error } = useStateMkt()
const { saya, can } = useAksesMkt()
const hari = hariIni()
const kartu = useTemplateRef<{ lihat: (id: string) => void }>('kartu')
const nilai = (e: EventMkt) => eventFinance(e, st.value.settings).grand
const namaUser = (id?: string) => (id ? st.value.users.find(u => u.id === id)?.name ?? '—' : '—')
// Level and activity tags under each name, worked out once for the whole list.
const tandaKlien = useTandaKlienMkt()

// ---- period ----
// '12', 'semua' or a year 'YYYY', the same choice as Analitik (utils/klien-periode.ts).
const periode = useState<string>('klien-analisa-periode', () => 'semua')
if (!periodeSahMkt(periode.value)) periode.value = 'semua'
const tahun = computed(() => tahunAdaMkt(st.value.clients, st.value.events, hari))
const rentang = computed(() => rentangKlienMkt(periode.value, hari))
const labelPeriode = computed(() => rentang.value.label)

// ---- rows & filters ----
const semua = computed(() => barisAnalisaMkt(st.value.clients, st.value.events, nilai, rentang.value.dari, hari, rentang.value.sampai))
// Each client's potential group and its reasons, the same as Analitik's (always today, 12 months of spending).
const potensi = computed(() => potensiSemuaMkt(st.value.clients, st.value.events, bacaPotensiMkt(st.value.settings.potensiKlien), nilai, hari).daftar)
const petaPotensi = computed(() => new Map(potensi.value.map(x => [x.c.id, x])))
const petaKuadran = computed(() => new Map(potensi.value.map(x => [x.c.id, x.kuadran as string])))
const f = useState<SaringAnalisaMkt>('klien-analisa-saring', () => ({ ...SARING_ANALISA_AWAL }))
// Select items cannot hold '', so "any" is SEMUA on screen and '' in the filter.
const SEMUA = '__semua'
const pilih = (k: keyof SaringAnalisaMkt) => computed({
  get: () => f.value[k] || SEMUA,
  set: (v: string) => {
    f.value[k] = v === SEMUA ? '' : v
  },
})
const keSemua = (o: { value: string, label: string }) => ({ value: o.value || SEMUA, label: o.label })
const fAcara = pilih('acara')
const fOmset = pilih('omset')
const fJenisAcara = pilih('jenisAcara')
const fTerakhir = pilih('terakhir')
const fFrekuensi = pilih('frekuensi')
const fPic = pilih('pic')
const fPotensi = pilih('potensi')
const fKemitraan = pilih('kemitraan')
const opsiKemitraan = computed(() => opsiSaringKemitraanMkt(st.value.clients).map(keSemua))
const opsiAcara = OPSI_ACARA_ANALISA.map(keSemua)
const opsiOmset = OPSI_OMSET_ANALISA.map(keSemua)
const opsiTerakhir = OPSI_TERAKHIR_ANALISA.map(keSemua)
const opsiFrekuensi = OPSI_FREKUENSI_ANALISA.map(keSemua)
const opsiJenisAcara = computed(() => {
  const isi = opsiJenisAnalisaMkt(semua.value).map(o => ({ value: o.value, label: o.label }))
  // A type nobody holds in this period any more stays visible, so the filter never hides itself.
  if (f.value.jenisAcara && !isi.some(o => o.value === f.value.jenisAcara)) isi.push({ value: f.value.jenisAcara, label: `${f.value.jenisAcara} (0)` })
  return [{ value: SEMUA, label: 'Semua jenis acara' }, ...isi]
})
const opsiPotensi = computed(() => OPSI_POTENSI_ANALISA.map(o => o.value
  ? { value: o.value, label: `${o.label} (${potensi.value.filter(x => x.kuadran === o.value).length})` }
  : { value: SEMUA, label: o.label }))
const opsiPic = computed(() => {
  const ada = new Set(st.value.clients.map(c => c.mktPIC).filter((x): x is string => !!x))
  const isi = st.value.users.filter(u => ada.has(u.id)).map(u => ({ value: u.id, label: u.name })).sort((a, b) => a.label.localeCompare(b.label, 'id'))
  return [{ value: SEMUA, label: 'Semua marketing PIC' }, ...isi, { value: KOSONG_PIC_ANALISA, label: 'Tanpa marketing PIC' }]
})

/** Every filter but Perorangan / Perusahaan, so the switch can count what each of its choices shows. */
const dasar = computed(() => saringAnalisaMkt(semua.value, { ...f.value, jenisKlien: '' }, hari, petaKuadran.value))
const jenisKlien = (r: BarisAnalisaMkt) => (perusahaanMkt(r.c) ? 'perusahaan' : 'perorangan')
const data = computed(() => (f.value.jenisKlien ? dasar.value.filter(r => jenisKlien(r) === f.value.jenisKlien) : dasar.value))
const opsiJenisKlien = computed(() => {
  const n = (j: string) => dasar.value.filter(r => jenisKlien(r) === j).length
  return [
    { value: '', label: 'Semua' },
    { value: 'perorangan', label: 'Perorangan', jumlah: n('perorangan') },
    { value: 'perusahaan', label: 'Perusahaan', jumlah: n('perusahaan') },
  ]
})
const saringPanel = computed<SaringItem[]>(() => [
  { key: 'kemitraan', label: 'Kerja sama', items: opsiKemitraan.value, nilai: fKemitraan.value, ubah: x => fKemitraan.value = x },
  { key: 'acara', label: 'Jumlah acara', items: opsiAcara, nilai: fAcara.value, bawaan: SARING_ANALISA_AWAL.acara, ubah: x => fAcara.value = x },
  { key: 'omset', label: 'Omset', items: opsiOmset, nilai: fOmset.value, ubah: x => fOmset.value = x },
  { key: 'jenisAcara', label: 'Jenis acara', items: opsiJenisAcara.value, nilai: fJenisAcara.value, ubah: x => fJenisAcara.value = x },
  { key: 'terakhir', label: 'Acara terakhir', items: opsiTerakhir, nilai: fTerakhir.value, ubah: x => fTerakhir.value = x },
  { key: 'frekuensi', label: 'Frekuensi', items: opsiFrekuensi, nilai: fFrekuensi.value, ubah: x => fFrekuensi.value = x },
  { key: 'pic', label: 'Marketing PIC', items: opsiPic.value, nilai: fPic.value, ubah: x => fPic.value = x },
  { key: 'potensi', label: 'Potensi', items: opsiPotensi.value, nilai: fPotensi.value, ubah: x => fPotensi.value = x },
])
/** What the panel's choices would show, the search and Perorangan / Perusahaan included. */
const hitungSaring = (p: Record<string, string>) => saringAnalisaMkt(semua.value,
  { ...f.value, ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v === SEMUA ? '' : v])) }, hari, petaKuadran.value).length
// A sponsor may never have held an event: picking Kerja sama lifts the page's opening "Minimal 1 acara".
const sesuaikanSaring = (p: Record<string, string>, key: string) => (
  key === 'kemitraan' && p.kemitraan !== SEMUA && p.acara === SARING_ANALISA_AWAL.acara ? { ...p, acara: SEMUA } : p)
const ringkas = computed(() => ringkasAnalisaMkt(data.value))

// ---- table ----
const KOL: KolomMkt<BarisAnalisaMkt>[] = [
  // Sorted by what the row shows first: the company for a company client.
  { k: 'klien', t: 'Klien', v: r => perusahaanMkt(r.c) || r.c.nama },
  { k: 'pic', t: 'Marketing PIC', v: r => (r.c.mktPIC ? namaUser(r.c.mktPIC) : '') },
  { k: 'acara', t: 'Acara selesai', v: r => r.acara, turun: true },
  { k: 'nilai', t: 'Omset', v: r => r.nilai, turun: true, def: true },
  { k: 'rata', t: 'Rata-rata', v: r => r.rata || null, turun: true },
  { k: 'terakhir', t: 'Terakhir', v: r => r.terakhir, turun: true },
  // One event has no rhythm yet: after every client that has one, before those with none.
  { k: 'frek', t: 'Frekuensi', v: r => r.perTahun ?? (r.total === 1 ? 0 : null), turun: true },
]
const tbl = useTabelMkt('klien-analisa', KOL, () => `${JSON.stringify(f.value)}|${periode.value}`)
const urut = computed(() => tbl.susun(data.value))

// Opened from Analitik: `?potensi=kembangkan` (a group card: every client of it, events or not), `?periode=12&urut=nilai`
// (Belanja terbesar › Lihat semua). Applied once, then the address is cleaned so it never disagrees with the filters.
const route = useRoute()
{
  const q = route.query
  const pot = typeof q.potensi === 'string' && (URUT_POTENSI_ANALISA as readonly string[]).includes(q.potensi) ? q.potensi : ''
  const per = periodeSahMkt(q.periode) ? q.periode : null
  if (pot || per || q.urut === 'nilai') {
    f.value = { ...SARING_ANALISA_AWAL, ...(pot ? { potensi: pot, acara: '' } : {}) }
    if (per) periode.value = per
    if (q.urut === 'nilai') tbl.urut.value = { k: 'nilai', arah: -1 }
    navigateTo({ path: route.path }, { replace: true })
  }
}
/** Why the client is in its potential group, shown while that filter is on. */
const alasanPotensi = (r: BarisAnalisaMkt) => {
  const p = petaPotensi.value.get(r.c.id)
  return f.value.potensi && p ? [`Skor ${p.skor}`, ...p.alasan].join(' · ') : ''
}
const hal = computed(() => tbl.potong(urut.value))
const kolom: TableColumn<BarisAnalisaMkt>[] = [
  { id: 'klien', header: tbl.kepala('klien', 'Klien'), meta: { class: { th: 'min-w-[180px]', td: 'min-w-[180px] max-w-[260px]' } } },
  { id: 'pic', header: tbl.kepala('pic', 'Marketing PIC'), meta: { class: { th: 'w-28', td: 'w-28' } } },
  { id: 'acara', header: tbl.kepala('acara', 'Acara selesai'), meta: { class: { th: 'w-32', td: 'w-32' } } },
  { id: 'nilai', header: tbl.kepala('nilai', 'Omset'), meta: { class: { th: 'w-32', td: 'w-32 whitespace-nowrap' } } },
  { id: 'rata', header: tbl.kepala('rata', 'Rata-rata'), meta: { class: { th: 'w-32', td: 'w-32 whitespace-nowrap' } } },
  { id: 'terakhir', header: tbl.kepala('terakhir', 'Terakhir'), meta: { class: { th: 'w-36', td: 'w-36' } } },
  { id: 'frek', header: tbl.kepala('frek', 'Frekuensi'), meta: { class: { th: 'w-32', td: 'w-32' } } },
  { id: 'buka', header: '', meta: { class: { th: 'w-10', td: 'w-10' } } },
]

// ---- words ----
/** "2 Nov 2026"; '—' without a date. */
const tgl = (d: string) => (d ? `${fTglP(d)} ${d.slice(0, 4)}` : '—')
/** The line under a client's name: code, then the person to talk to at a company, or "Perorangan". */
const barisDua = (r: BarisAnalisaMkt) => [kodeKlienMkt(r.c), perusahaanMkt(r.c) ? orangMkt(r.c) || 'PIC belum diisi' : 'Perorangan'].filter(Boolean).join(' · ')
function lalu(d: string): string {
  if (!d) return ''
  const n = hariAntaraMkt(d, hari)
  return n <= 0 ? 'hari ini' : n < 31 ? `${n} hari lalu` : n < 365 ? `${Math.floor(n / 30)} bulan lalu` : `${Math.floor(n / 365)} tahun lalu`
}
const ketAcara = (r: BarisAnalisaMkt) => [r.jenis.slice(0, 2).join(', ') + (r.jenis.length > 2 ? ` +${r.jenis.length - 2}` : '')].filter(Boolean)
const ketFrek = (r: BarisAnalisaMkt) => (r.total && r.pertama ? `${r.total} acara sejak ${r.pertama.slice(0, 4)}` : '')

// ---- export & broadcast ----
function ekspor() {
  const rows = urut.value
  if (!rows.length) return toast.add({ title: 'Tidak ada yang diekspor', description: 'Saringan saat ini tidak memulangkan satu klien pun. Longgarkan dulu saringannya.', color: 'error' })
  unduhCsv(`analisa_klien_${hari}.csv`, csvTeksMkt(barisCsvAnalisaMkt(rows, namaUser)))
  logDenganCobaLagi(() => logMkt('client', '-', 'Analisa klien diekspor', `${rows.length} baris · ${labelPeriode.value} · oleh ${saya.value?.user.name ?? ''}`))
  toast.add({ title: 'Export selesai', description: `${rows.length} klien diunduh, urut seperti di layar.`, color: 'success' })
}
const siaranBuka = ref(false)
const awalSiaran = shallowRef<{ nama: string, ids: string[], ket: string } | null>(null)
function buatSiaran() {
  if (!data.value.length) return
  awalSiaran.value = { nama: `Analisa klien ${tglMkt(hari)}`, ids: data.value.map(r => r.c.id), ket: `Analisa klien (${labelPeriode.value})` }
  siaranBuka.value = true
}
</script>

<template>
  <AppPage
    title="Analisa klien"
    description="Berapa kali tiap klien buat acara di Laksamana Muda, omsetnya, dan kapan terakhir. Saring, urutkan, lalu export atau kirimi broadcast."
  >
    <template #actions>
      <UButton
        label="Export Excel"
        icon="i-lucide-download"
        color="neutral"
        variant="outline"
        @click="ekspor"
      />
    </template>
    <MarketingGerbang
      layar="crm"
      tetap
    >
      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :title="`Gagal memuat data Marketing: ${apiErrorMessage(error)}`"
        class="mb-5"
      />
      <template v-else>
        <div class="mb-4">
          <KlienPeriode
            v-model="periode"
            :tahun="tahun"
          />
        </div>
        <AppStatGrid
          :count="4"
          ringkas
        >
          <AppStat
            label="Klien"
            :value="ringkas.klien"
            icon="i-lucide-users"
            :sub="`${ringkas.klienAcara} punya acara selesai`"
          />
          <AppStat
            label="Acara selesai"
            :value="ringkas.acara"
            icon="i-lucide-calendar-check"
            tone="info"
            :sub="labelPeriode"
          />
          <AppStat
            label="Omset"
            :value="rupiah(ringkas.nilai)"
            icon="i-lucide-wallet"
            tone="success"
            sub="dari event selesai"
          />
          <AppStat
            label="Rata-rata per klien"
            :value="ringkas.klienAcara ? rupiah(ringkas.rataKlien) : '—'"
            icon="i-lucide-calculator"
            tone="gold"
            :sub="ringkas.acara ? `±${rupiah(ringkas.rataAcara)} per acara` : undefined"
          />
        </AppStatGrid>

        <!-- The filters sit on top of the list in one card, as pills as wide as their words (28 Dec 2026, the user:
          the filter block took too much room). -->
        <AppPanel
          flush
          title="Daftar klien"
          :count="data.length"
        >
          <template
            v-if="can('edit_client') && data.length"
            #actions
          >
            <UButton
              label="Broadcast ke daftar ini"
              icon="i-lucide-megaphone"
              color="neutral"
              variant="outline"
              @click="buatSiaran"
            />
          </template>
          <div class="space-y-3 border-b border-default p-4 lg:px-5">
            <div class="flex flex-wrap items-center gap-3">
              <AppSeg
                v-model="f.jenisKlien"
                :options="opsiJenisKlien"
                size="sm"
                aria-label="Jenis klien"
              />
              <UInput
                v-model="f.q"
                type="search"
                icon="i-lucide-search"
                placeholder="Cari nama, kode, perusahaan, PIC..."
                aria-label="Cari klien"
                class="w-full min-w-0 sm:w-auto sm:flex-1"
              />
              <AppSaring
                :saring="saringPanel"
                :hitung="hitungSaring"
                :sesuaikan="sesuaikanSaring"
                satuan="klien"
              />
            </div>
          </div>
          <p
            v-if="!data.length"
            class="p-8 text-center text-sm text-muted"
          >
            <b class="block text-base text-highlighted">Tidak ada klien</b>
            Ubah periode atau saringannya.
          </p>
          <template v-else>
            <AppTabel
              :halaman="false"
              :data="hal"
              :columns="kolom"
              class="hidden lg:block"
              :ui="{ root: 'overflow-x-auto', base: 'w-full table-auto', thead: 'bg-table-head', th: 'px-3 py-2.5 text-[11px] whitespace-nowrap text-table-head-text', td: 'px-3 py-2.5 text-xs whitespace-normal align-top', tr: 'cursor-pointer' }"
              @select="(_e: Event, r: { original: BarisAnalisaMkt }) => kartu?.lihat(r.original.c.id)"
            >
              <template #klien-cell="{ row }">
                <p class="text-base font-bold break-words text-highlighted [overflow-wrap:anywhere]">
                  {{ perusahaanMkt(row.original.c) || row.original.c.nama }}
                </p>
                <p class="num text-xs break-words text-muted [overflow-wrap:anywhere]">
                  {{ barisDua(row.original) }}
                </p>
                <KlienTanda
                  :tanda="tandaKlien(row.original.c.id)"
                  class="mt-1"
                />
                <p
                  v-if="alasanPotensi(row.original)"
                  class="mt-0.5 text-xs break-words text-gold-deep"
                >
                  {{ alasanPotensi(row.original) }}
                </p>
              </template>
              <template #pic-cell="{ row }">
                <span class="block min-w-0 break-words [overflow-wrap:anywhere]">{{ namaUser(row.original.c.mktPIC) }}</span>
              </template>
              <template #acara-cell="{ row }">
                <span class="num block text-sm font-semibold text-highlighted">{{ row.original.acara || '—' }}</span>
                <span
                  v-for="k in ketAcara(row.original)"
                  :key="k"
                  class="block text-xs break-words text-muted"
                >{{ k }}</span>
                <span
                  v-if="row.original.akan"
                  class="block text-xs font-semibold text-gold-deep"
                >{{ row.original.akan }} akan datang</span>
              </template>
              <template #nilai-cell="{ row }">
                <span class="num block font-semibold">{{ row.original.nilai ? rupiah(row.original.nilai) : '—' }}</span>
              </template>
              <template #rata-cell="{ row }">
                <span class="num block">{{ row.original.rata ? rupiah(row.original.rata) : '—' }}</span>
              </template>
              <template #terakhir-cell="{ row }">
                <span class="num block whitespace-nowrap">{{ tgl(row.original.terakhir) }}</span>
                <span
                  v-if="row.original.terakhir"
                  class="block text-xs break-words text-muted"
                >{{ [row.original.jenisTerakhir, lalu(row.original.terakhir)].filter(Boolean).join(' · ') }}</span>
              </template>
              <template #frek-cell="{ row }">
                <span class="num block">{{ teksFrekuensiMkt(row.original) || '—' }}</span>
                <span
                  v-if="ketFrek(row.original)"
                  class="num block text-xs text-muted"
                >{{ ketFrek(row.original) }}</span>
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
                v-for="r in hal"
                :key="r.c.id"
              >
                <button
                  type="button"
                  class="flex w-full items-start justify-between gap-3 p-4 text-left hover:bg-muted"
                  @click="kartu?.lihat(r.c.id)"
                >
                  <span class="min-w-0">
                    <span class="block text-base font-bold break-words text-highlighted">{{ perusahaanMkt(r.c) || r.c.nama }}</span>
                    <span class="num block text-xs text-muted">{{ barisDua(r) }}</span>
                    <KlienTanda
                      :tanda="tandaKlien(r.c.id)"
                      class="my-0.5"
                    />
                    <span
                      v-if="alasanPotensi(r)"
                      class="block text-xs text-gold-deep"
                    >{{ alasanPotensi(r) }}</span>
                    <span class="block text-xs text-muted">{{ [r.c.mktPIC ? `PIC ${namaUser(r.c.mktPIC)}` : '', r.jenis[0]].filter(Boolean).join(' · ') }}</span>
                    <span
                      v-if="r.terakhir"
                      class="num block text-xs text-muted"
                    >Terakhir {{ tgl(r.terakhir) }}{{ teksFrekuensiMkt(r) ? ` · ${teksFrekuensiMkt(r)}` : '' }}</span>
                  </span>
                  <span class="shrink-0 text-right text-xs">
                    <span class="num block font-semibold">{{ r.nilai ? rupiah(r.nilai) : '—' }}</span>
                    <span class="num block text-muted">{{ r.acara }} acara</span>
                    <span
                      v-if="r.akan"
                      class="block font-semibold text-gold-deep"
                    >{{ r.akan }} akan datang</span>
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
            <em>Acara selesai</em>, omset, dan rata-rata dihitung dari event berstatus Event Done pada periode yang dipilih, sama dengan Total Spending di tabel Klien.
            <em>Terakhir</em> dan <em>frekuensi</em> dihitung dari semua waktu; frekuensi muncul setelah klien punya dua acara selesai.
            <em>Akan datang</em> = event Confirmed atau Deal mulai hari ini.
          </span>
        </p>
      </template>
    </MarketingGerbang>

    <KlienKartu ref="kartu" />
    <MarketingSiaranForm
      v-model:open="siaranBuka"
      :awal="awalSiaran"
      @tersimpan="(id) => navigateTo({ path: '/marketing/broadcast', query: { k: id } })"
    />
  </AppPage>
</template>
