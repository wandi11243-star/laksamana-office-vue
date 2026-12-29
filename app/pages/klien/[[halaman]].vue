<!--
  Database Klien: the one page of client data (owner, 23 Dec 2026: "data klien di satu halaman ... acuan semua datanya
  tetap ada di kartu database klien"). Marketing's clients, individuals and companies, in one table. Marketing keeps
  the features that use them: Antrian Follow Up, Broadcast WhatsApp, Ulang tahun klien, Sales Pipeline & Event.

  This was Marketing › Database Client (pages/marketing/crm.vue, old renderCRM + export/import,
  deploy/marketing/index.html:5543-5948; marketing.md D.2), moved here as it was except for:
  - the Perorangan / Perusahaan switch (owner: "filterisasi antara ini perorangan atau perusahaan"), in place of the
    company page of its own the owner's file had, with the number of clients behind each choice;
  - the person under a company's name: the PIC when Nama only repeats the company (orangMkt), so the row reads
    "CV Melati Jaya / Bu Melati" and not the company twice; the search reads the PIC too.
  /marketing/crm comes here. So do the card's screens of 21-23 Dec 2026, when it showed the owner's CRM file in a
  frame (/klien/<screen>), or Marketing's screen for the ones Marketing has.

  Search (nama, perusahaan, PIC, hp, email, ig), the relation filter and the Source filter (SOURCES + any typed source
  in use), then Industri, Jumlah orang and Acara rutin (Dec 2026), each option with its number of clients, and Tanggal lahir (only
  "belum diisi": who is coming up is Marketing › Ulang tahun klien, so it is not repeated here — 24 Dec 2026).
  Columns KOL. Under the name: the next birthday (a line, not a column: one more column pushed Next FU out of sight
  at 1366px), then the client's level and activity (utils/marketing-tingkat.ts,
  owner 25 Dec 2026), each with its own filter; under Next FU: the last contact. The limits are changed on
  Database Klien › Pengaturan (pages/klien/pengaturan).

  On top (owner request, Nov 2026 — "kasih seperti di dashboard"): stat cards for the filtered list and two
  rankings, Top omset (spending on finished events, with the average per event) and Top jumlah event (events won:
  Confirmed / Deal / Event Done). The company name leads each row — one company can have several client PICs. The
  rankings are MONTHLY by default (event date in the picked month); clearing the month = all time. The plain list
  ("Semua client") and the total cards are always all time.

  Export follows the CURRENT filter, as before. Import reads the file into a preview first — nothing changes until
  "Terapkan"; rows match by ID, then phone, then name. Each change is its own versioned write; a refusal stops the
  run and the screen reloads what was stored.

  Who may open it: Marketing's access key (MODUL), then Marketing's Database Klien right (MarketingGerbang `crm`,
  Kelola Akses); a change needs its edit level (`edit_client`).
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { ClientMkt, EventMkt, KolomMkt, RencanaImporMkt } from '~/utils/marketing'
import {
  KOLOM_CSV_CLIENT, OPSI_RELASI_MKT, SOURCE_CLIENT_MKT, TAHAP_TERBUKA_MKT, bacaCsvMkt, csvTeksMkt,
  eventsClientMkt, menangClientMkt, peluangClientMkt, rencanaImporClient, selesaiClientMkt, tglMkt,
} from '~/utils/marketing'
import { belanjaClientMkt, eventFinance } from '~/utils/marketing-uang'
import { ikonStatusMkt, warnaStatusMkt } from '~/utils/status-marketing'
import { fTglP, hariIni, rupiah } from '~/utils/format'
import { unduhCsv } from '~/utils/riwayat'
import { opsiSaringAcaraMkt, opsiSaringIndustriMkt, opsiSaringRombonganMkt, orangMkt, perusahaanMkt } from '~/utils/marketing-profil'
import type { SaringUltah } from '~/utils/ulang-tahun'
import { OPSI_SARING_ULTAH, sisaUltah, ultahBerikut } from '~/utils/ulang-tahun'
import {
  KEAKTIFAN_MKT, TINGKAT_MKT, opsiSaringKeaktifanMkt, opsiSaringTingkatMkt, tandaKlienMkt,
  syaratTingkatMkt,
} from '~/utils/marketing-tingkat'
import { bacaBedaKlienMkt, cariDobelMkt } from '~/utils/marketing-gabung'
import type { SaringKlienMkt } from '~/utils/marketing-segmen'
import { SARING_KLIEN_KOSONG, saringKlienMkt } from '~/utils/marketing-segmen'
import { opsiSaringKemitraanMkt } from '~/utils/klien-kemitraan'
import type { SaringItem } from '~/components/AppSaring.vue'
import { kodeBaruMkt, kodeKlienMkt } from '~/utils/klien-kode'

definePageMeta({
  access: ['marketing'],
  // The card's screens of 21-23 Dec 2026 (/klien/semua, /klien/ulang-tahun ...): the client list is this page, the
  // features are Marketing's.
  middleware: (to) => {
    const lama = String(to.params.halaman ?? '')
    if (!lama) return
    const ke: Record<string, string> = { 'ulang-tahun': '/marketing/ultah', 'follow-up': '/marketing/followup', 'broadcast': '/marketing/broadcast' }
    return navigateTo(ke[lama] ?? '/klien', { replace: true })
  },
})

const toast = useToast()
const { data: st, error } = useStateMkt()
const { saya, can } = useAksesMkt()
const { aturan, ringkas: tingkatKlien } = useTingkatKlienMkt()

const SEMUA = '__semua'
/** Perorangan = no company (perusahaanMkt reads a typed "Perorangan" as none); '' = both. */
type JenisKlien = '' | 'perorangan' | 'perusahaan'
const f = useState<SaringKlienMkt>('klien-filter', () => ({ ...SARING_KLIEN_KOSONG }))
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
const fAcara = computed({ get: () => f.value.acara || SEMUA, set: (v: string) => {
  f.value.acara = v === SEMUA ? '' : v
} })
const fTingkat = computed({ get: () => f.value.tingkat || SEMUA, set: (v: string) => {
  f.value.tingkat = v === SEMUA ? '' : v
} })
const fKeaktifan = computed({ get: () => f.value.keaktifan || SEMUA, set: (v: string) => {
  f.value.keaktifan = v === SEMUA ? '' : v
} })
const fKemitraan = computed({ get: () => f.value.kemitraan || SEMUA, set: (v: string) => {
  f.value.kemitraan = v === SEMUA ? '' : v
} })
const fUltah = computed({ get: () => f.value.ultah || SEMUA, set: (v: string) => {
  f.value.ultah = (v === SEMUA ? '' : v) as SaringUltah
} })
const keSemua = (o: { value: string, label: string }) => ({ ...o, value: o.value || SEMUA })
const opsiUltah = OPSI_SARING_ULTAH.map(keSemua)
/** A segment may hold a value no client has any more: it stays in its select, so the filter is never invisible. */
const denganTerpilih = (opsi: { value: string, label: string }[], v: string) =>
  (!v || opsi.some(o => o.value === v) ? opsi : [...opsi, { value: v, label: `${v} (0)` }])
const opsiIndustri = computed(() => denganTerpilih(opsiSaringIndustriMkt(st.value.clients).map(keSemua), f.value.industri))
const opsiRombongan = computed(() => opsiSaringRombonganMkt(st.value.clients).map(keSemua))
const opsiAcara = computed(() => denganTerpilih(opsiSaringAcaraMkt(st.value.clients).map(keSemua), f.value.acara))
const opsiKemitraan = computed(() => opsiSaringKemitraanMkt(st.value.clients).map(keSemua))
const idKlien = computed(() => st.value.clients.map(c => c.id))
const opsiTingkat = computed(() => opsiSaringTingkatMkt(idKlien.value, tingkatKlien).map(keSemua))
const opsiKeaktifan = computed(() => opsiSaringKeaktifanMkt(idKlien.value, tingkatKlien).map(keSemua))
const opsiRel = [{ value: SEMUA, label: 'Semua Client' }, ...OPSI_RELASI_MKT]
const opsiSource = computed(() => [
  { value: SEMUA, label: 'Semua Source' },
  ...[...new Set([...SOURCE_CLIENT_MKT, ...st.value.clients.map(c => c.source), f.value.source].filter((s): s is string => !!s))].map(s => ({ value: s, label: s })),
])

const saringPanel = computed<SaringItem[]>(() => [
  { key: 'rel', label: 'Relasi', items: opsiRel, nilai: fRel.value, ubah: x => fRel.value = x },
  { key: 'source', label: 'Source', items: opsiSource.value, nilai: fSource.value, ubah: x => fSource.value = x },
  { key: 'kemitraan', label: 'Kerja sama', items: opsiKemitraan.value, nilai: fKemitraan.value, ubah: x => fKemitraan.value = x },
  { key: 'industri', label: 'Industri', items: opsiIndustri.value, nilai: fIndustri.value, ubah: x => fIndustri.value = x },
  { key: 'rombongan', label: 'Jumlah orang', items: opsiRombongan.value, nilai: fRombongan.value, ubah: x => fRombongan.value = x },
  { key: 'acara', label: 'Acara rutin', items: opsiAcara.value, nilai: fAcara.value, ubah: x => fAcara.value = x },
  { key: 'ultah', label: 'Tanggal lahir', items: opsiUltah, nilai: fUltah.value, ubah: x => fUltah.value = x },
  { key: 'tingkat', label: 'Tingkat', items: opsiTingkat.value, nilai: fTingkat.value, ubah: x => fTingkat.value = x },
  { key: 'keaktifan', label: 'Keaktifan', items: opsiKeaktifan.value, nilai: fKeaktifan.value, ubah: x => fKeaktifan.value = x },
])
/** What the panel's choices would show, the search and Perorangan / Perusahaan included. */
const hitungSaring = (p: Record<string, string>) => saringKlienMkt(st.value.clients, st.value.events,
  { ...f.value, ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v === SEMUA ? '' : v])) }, tingkatKlien, hari).length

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
const bulan = useState('klien-bulan', () => hariIni().slice(0, 7))
/** Rankings per month, or over every event the client ever made with us. */
const rentang = useState<'bulan' | 'semua'>('klien-rentang', () => 'bulan')
/** The month the rankings actually use ('' = all time). */
const bulanTop = computed(() => (rentang.value === 'bulan' ? bulan.value : ''))
const NAMA_BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const namaPeriode = (p: string) => (p ? `${NAMA_BULAN[Number(p.slice(5, 7)) - 1] ?? ''} ${p.slice(0, 4)}` : 'selama buat event')
const labelBulan = computed(() => namaPeriode(bulanTop.value))
const diPeriode = (p: string) => (e: EventMkt) => !p || String(e.tanggal ?? '').startsWith(p)

// ---- the list & rankings ----
type ModeUrut = 'semua' | 'omset' | 'jumlah'
/** The table's ordering, kept apart from the stored sort so `periode` can read it. */
const urutTop = useState<ModeUrut>('klien-mode', () => 'semua')
/** The period the TABLE shows: all time for the plain list, the picked month for a Top ranking. */
const periode = computed(() => (urutTop.value === 'omset' || urutTop.value === 'jumlah' ? bulanTop.value : ''))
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

// ---- birthdays (from the old card's client list) ----
const hari = hariIni()
/** Days to the next birthday; null without a usable birth date (sorted last). */
const sisa = (c: ClientMkt) => sisaUltah(c.birthday, hari)
/** "14 Jan" over "12 hari lagi"; null when there is no usable date. */
function ultah(c: ClientMkt): { tgl: string, kapan: string, dekat: boolean } | null {
  const n = sisa(c)
  const tgl = ultahBerikut(c.birthday, hari)
  if (n === null || !tgl) return null
  return { tgl: fTglP(tgl), kapan: n === 0 ? 'Hari ini' : n === 1 ? 'Besok' : `${n} hari lagi`, dekat: n <= 7 }
}
/**
 * The tags under a client's name: the level (not "Baru", which most clients are) and the activity, "Aktif"
 * included (owner, 25 Dec 2026), but not "Belum pernah event": there is no activity to tell. Hovering tells why.
 */
const tandaKlien = (c: ClientMkt) => tandaKlienMkt(tingkatKlien(c.id), tglMkt)
/** Last contact as "12 Des", with the year when it is not this year's. */
const kontakAkhir = (d: string) => fTglP(d) + (d.slice(0, 4) === hari.slice(0, 4) ? '' : ` ${d.slice(0, 4)}`)

const KOL: KolomMkt<ClientMkt>[] = [
  // Sorted by what the row shows first: the company for a company client.
  { k: 'nama', t: 'Client', v: c => perusahaanMkt(c) || c.nama, def: true },
  { k: 'kontak', t: 'Kontak', v: c => c.hp },
  { k: 'source', t: 'Source', v: c => c.source },
  { k: 'pic', t: 'Marketing PIC', v: c => namaUser(c.mktPIC) },
  { k: 'peluang', t: 'Peluang', v: c => peluangClientMkt(st.value.events, c.id).length, turun: true },
  { k: 'spend', t: 'Omset', v: c => omsetP(c.id), turun: true },
  { k: 'jml', t: 'Jumlah Event', v: c => jmlEvent(c.id), turun: true },
  { k: 'fu', t: 'Next FU', v: c => c.nextFU },
]
const tbl = useTabelMkt('klien', KOL, () => `${f.value.q}|${f.value.rel}|${f.value.source}|${f.value.industri}|${f.value.rombongan}|${f.value.acara}|${f.value.ultah}|${f.value.jenis}|${f.value.tingkat}|${f.value.keaktifan}|${periode.value}`)
const jenisKlien = (c: ClientMkt): JenisKlien => (perusahaanMkt(c) ? 'perusahaan' : 'perorangan')
/** Every filter but Perorangan / Perusahaan, so the switch can count what each of its choices shows. */
const dasar = computed(() => saringKlienMkt(st.value.clients, st.value.events, { ...f.value, jenis: '' }, tingkatKlien, hari))
const data = computed(() => (f.value.jenis ? dasar.value.filter(c => jenisKlien(c) === f.value.jenis) : dasar.value))
const opsiJenis = computed(() => {
  const n = (j: JenisKlien) => dasar.value.filter(c => jenisKlien(c) === j).length
  return [
    // No count on Semua: the other two add up to it, and without it the three fit one line at 390px.
    { value: '' as JenisKlien, label: 'Semua' },
    { value: 'perorangan' as JenisKlien, label: 'Perorangan', jumlah: n('perorangan') },
    { value: 'perusahaan' as JenisKlien, label: 'Perusahaan', jumlah: n('perusahaan') },
  ]
})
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
  if (mode.value !== 'omset' && mode.value !== 'jumlah') return m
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
  return { total: rows.length, pt: pt.size, perorangan, dariPt: rows.length - perorangan, omset, nSelesai, pernahDeal, topOmset, topJml, topOmsetN, topJmlN }
})
/** "Company · person" for a company client, the name for a person. */
const namaTampil = (c: ClientMkt | null) => {
  if (!c) return ''
  const pt = perusahaanMkt(c)
  return pt ? [pt, orangMkt(c)].filter(Boolean).join(' · ') : c.nama
}
/** The line under a client's name: the person to talk to at a company, or "Perorangan". */
const barisDua = (c: ClientMkt) => (perusahaanMkt(c) ? orangMkt(c) || 'PIC belum diisi' : 'Perorangan')
/** Under Total Client: individuals, then companies, and how many clients they are when a company has several. */
const subTotal = computed(() => {
  const r = ringkas.value
  const pt = r.dariPt === r.pt ? `${r.pt} perusahaan` : `${r.dariPt} klien dari ${r.pt} perusahaan`
  return [r.perorangan ? `${r.perorangan} perorangan` : '', r.pt ? pt : ''].filter(Boolean).join(' · ')
})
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

// ---- duplicates (only for whoever may delete a client, since merging deletes one) ----
const dobelBuka = ref(false)
const jumlahDobel = computed(() => (can('del_client')
  ? cariDobelMkt(st.value.clients, bacaBedaKlienMkt(st.value.settings.bedaKlien)).pasangan.length
  : 0))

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
      if (kol.k === 'Tingkat') return TINGKAT_MKT[tingkatKlien(c.id).tingkat].label
      if (kol.k === 'Keaktifan') return KEAKTIFAN_MKT[tingkatKlien(c.id).keaktifan].label
      return kol.b ? (c[kol.b] ?? '') : ''
    }))
  }
  unduhCsv(`database_klien_${hariIni()}.csv`, csvTeksMkt(baris))
  logDenganCobaLagi(() => logMkt('client', '-', 'Database Klien diekspor', `${rows.length} baris · oleh ${saya.value?.user.name ?? ''}`))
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
  // New clients get codes in file order, after the highest in use (utils/klien-kode.ts).
  const kode = kodeBaruMkt(st.value.clients, R.baru.length)
  const ok = await mktSimpan(async () => {
    for (const x of R.ubah) await tambalMkt<ClientMkt>('clients', x.c.id, x.nilai, x.c.updatedAt)
    for (const [i, x] of R.baru.entries()) await buatMkt<ClientMkt>('clients', { ...x.c, kode: kode[i], createdAt: hari, lastContact: hari })
  }, `${R.baru.length} client baru, ${R.ubah.length} diperbarui.`, {
    refType: 'client', action: 'Impor Database Klien dari Excel',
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
    title="Database Klien"
    description="Semua klien, perorangan dan perusahaan, dalam satu tabel. Fitur Marketing memakai data dari sini."
  >
    <template #actions>
      <UButton
        v-if="can('del_client')"
        :label="jumlahDobel ? `Data dobel (${jumlahDobel})` : 'Data dobel'"
        icon="i-lucide-merge"
        color="neutral"
        variant="outline"
        @click="dobelBuka = true"
      />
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

      <AppStatGrid
        :count="4"
        ringkas
      >
        <AppStat
          label="Total Client"
          :value="ringkas.total"
          icon="i-lucide-users"
          :sub="subTotal"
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

      <!-- The filters sit on top of the table in one card (28 Dec 2026, the user: the filter block took too much
        room): the list mode, saved segments (only when there are some or a filter is on), Perorangan / Perusahaan
        with the search, then the filters as pills that are as wide as their words. -->
      <AppPanel flush>
        <div class="space-y-3 border-b border-default p-4 lg:px-5">
          <div class="flex flex-wrap items-center gap-3">
            <AppSeg
              v-model="mode"
              :options="[
                { value: 'semua', label: 'Semua client', icon: 'i-lucide-list' },
                { value: 'omset', label: 'Top omset', icon: 'i-lucide-trophy' },
                { value: 'jumlah', label: 'Top jumlah event', icon: 'i-lucide-calendar-heart' },
              ]"
            />
            <!-- The period only steers the Top rankings; the plain list is all time. -->
            <template v-if="mode === 'omset' || mode === 'jumlah'">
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
            >{{ mode === 'omset' ? `Omset event selesai terbesar · ${labelPeriode}.`
              : `Event terbanyak (Confirmed, Deal, Event Done) · ${labelPeriode}.` }}</span>
          </div>
          <MarketingSegmen
            v-model="f"
            :jumlah="data.length"
          />
          <div class="flex flex-wrap items-center gap-3">
            <!-- Small and without icons, so the three choices stay on one line on a 390px phone. -->
            <AppSeg
              v-model="f.jenis"
              :options="opsiJenis"
              size="sm"
              aria-label="Jenis klien"
            />
            <UInput
              v-model="f.q"
              type="search"
              icon="i-lucide-search"
              placeholder="Cari nama, kode, perusahaan, PIC, kontak..."
              class="w-full min-w-0 sm:w-auto sm:flex-1"
            />
          </div>
          <AppSaring
            :saring="saringPanel"
            :hitung="hitungSaring"
            satuan="klien"
          />
        </div>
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
                  <p class="text-base font-bold break-words text-highlighted [overflow-wrap:anywhere]">
                    {{ perusahaanMkt(row.original) || row.original.nama }}
                  </p>
                  <p class="text-xs break-words text-muted [overflow-wrap:anywhere]">
                    <span
                      v-if="kodeKlienMkt(row.original)"
                      class="num"
                    >{{ kodeKlienMkt(row.original) }} · </span>
                    <span :class="perusahaanMkt(row.original) && !orangMkt(row.original) ? 'italic' : ''">{{ barisDua(row.original) }}</span>
                  </p>
                  <p
                    v-if="ultah(row.original)"
                    class="mt-0.5 flex items-center gap-1 text-xs"
                    :class="ultah(row.original)!.dekat ? 'font-semibold text-gold-deep' : 'text-muted'"
                    :title="`Ulang tahun berikutnya ${ultah(row.original)!.tgl}`"
                  >
                    <UIcon
                      name="i-lucide-cake"
                      class="size-3.5 shrink-0"
                    />
                    <span class="num">{{ ultah(row.original)!.tgl }} · {{ ultah(row.original)!.kapan }}</span>
                  </p>
                  <div
                    v-if="tandaKlien(row.original).length"
                    class="mt-1 flex flex-wrap gap-1"
                  >
                    <AppStatus
                      v-for="t in tandaKlien(row.original)"
                      :key="t.label"
                      :color="t.warna"
                      :icon="t.icon"
                      :title="t.kenapa"
                      size="sm"
                    >
                      {{ t.label }}
                    </AppStatus>
                  </div>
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
              <span class="num block whitespace-nowrap">{{ row.original.nextFU ? tglMkt(row.original.nextFU) : '—' }}</span>
              <span
                v-if="row.original.lastContact"
                class="num block text-xs whitespace-nowrap text-muted"
              >Dihubungi {{ kontakAkhir(row.original.lastContact) }}</span>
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
                  </span>
                  <span class="block text-xs text-muted">{{ [kodeKlienMkt(c), barisDua(c), c.hp].filter(Boolean).join(' · ') }}</span>
                  <span class="block text-xs text-muted">{{ [c.source, namaUser(c.mktPIC)].filter(Boolean).join(' · ') }}</span>
                  <span
                    v-if="ultah(c)"
                    class="flex items-center gap-1 text-xs"
                    :class="ultah(c)!.dekat ? 'font-semibold text-gold-deep' : 'text-muted'"
                  >
                    <UIcon
                      name="i-lucide-cake"
                      class="size-3.5 shrink-0"
                    />
                    <span class="num">{{ ultah(c)!.tgl }} · {{ ultah(c)!.kapan }}</span>
                  </span>
                  <span class="mt-1 flex flex-wrap gap-1">
                    <AppStatus
                      v-for="t in tandaKlien(c)"
                      :key="t.label"
                      :color="t.warna"
                      :icon="t.icon"
                      size="sm"
                    >{{ t.label }}</AppStatus>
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
          dan <em>Lost</em> tidak dihitung sebagai peluang. <em>Tingkat</em> dihitung dari event selesai 12 bulan terakhir:
          VIP = {{ syaratTingkatMkt(aturan, 'vip') }}, Loyal = {{ syaratTingkatMkt(aturan, 'loyal') }},
          Regular = {{ syaratTingkatMkt(aturan, 'regular') || 'tidak dipakai' }}; selain itu Baru.
          <em>Mulai jarang</em> = terakhir datang lebih dari {{ aturan.aktif }} hari lalu, <em>Klien tidur</em> = lebih dari
          {{ aturan.tidur }} hari, selama belum ada event berikutnya.
        </span>
      </p>
    </MarketingGerbang>

    <MarketingGabungKlien v-model:open="dobelBuka" />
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
      title="Import Database Klien"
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
