<!--
  Marketing › Antrian Follow Up. Not in the old Office: added Dec 2026 (owner: develop the CRM).
  Three lists over the Marketing state, each row with WhatsApp and "Catat hasil":
    - Jadwal follow up: the planned dates that are overdue, due today, due in the coming 7 days, or up to 30 days
      (owner, 24 Dec 2026: "ngecek yang 30 hari ke depan"), grouped as Acara tahunan is.
    - Lead belum di-follow up: open opportunities with no next date (new leads nobody has called).
    - Acara tahunan: clients whose event of last year comes round again (Ramadan by the Hijri date),
      plus what their profile says: company anniversary (HUT) and the recurring events whose
      reminder is switched on in the client form (an event without a season on the month picked there).
      Grouped as Jadwal follow up is (owner, 23 Dec 2026): Terlambat, 7 hari, 30 hari, and the weeks after.
  Opened with the client data's right (layar crm, Database Klien); writing goes through the existing follow-up sheet,
  which stays on this page after saving so the queue can be worked from top to bottom.
  One list card for all three tabs (28 Dec 2026, the user: "masih bisa dipadatkan"): tabs, search and the PIC pill on
  top, the groups as chips with counts ("Semua" keeps the urgency order with a thin line per group), ten rows a page,
  and every row with the client's level tags (Loyal, VIP, Aktif…).
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import type { BarisFuMkt, KelompokTahunanMkt, LeadTanpaJadwalMkt, SaranTahunanMkt, TandaAntrianMkt } from '~/utils/marketing-antrian'
import {
  acaraTahunanMkt, antrianFuMkt, jenisPeluangTahunanMkt, judulFuKlienMkt, kelompokTahunanMkt, laluHariMkt, leadTanpaJadwalMkt, namaPeluangTahunanMkt, ringkasFuMkt, tanggalPeluangTahunanMkt,
  teksWaFuMkt, teksWaTahunanMkt, tulisUlangMkt, waktuFuMkt, waktuLeadMkt, waktuTahunanMkt,
} from '~/utils/marketing-antrian'
import { PER_HAL_MKT, tglMkt } from '~/utils/marketing'
import { eventFinance } from '~/utils/marketing-uang'
import { hariIni, rupiah } from '~/utils/format'
import { ULTAH_ACARA_MKT, bacaPaxMkt, bulanHariLahirMkt, orangMkt, perusahaanMkt, tulisHutMkt } from '~/utils/marketing-profil'

definePageMeta({ access: ['marketing'] })

const route = useRoute()
const router = useRouter()
const { data: st, error } = useStateMkt()
const { saya, can } = useAksesMkt()
const hari = hariIni()
// The level tags of every row, worked out once for the whole page.
const tandaKlien = useTandaKlienMkt()
const bolehCatat = computed(() => can('edit_client'))
const pengirim = computed(() => String(saya.value?.user.name ?? ''))
const namaUser = (id?: string) => (id ? st.value.users.find(u => u.id === id)?.name ?? '' : '')
const judulKlien = (c?: ClientMkt) => perusahaanMkt(c) || c?.nama || 'Klien tidak ditemukan'
// The person under the company, as Database Klien shows it (the PIC when Nama only repeats the company).
const orangKlien = (c?: ClientMkt) => (perusahaanMkt(c) ? orangMkt(c) : '')

// ---- whose queue: a marketing person starts on their own, everyone else on all ----
const SEMUA = '__semua__'
const pilihPic = ref<string | null>(null)
const pic = computed<string>({
  get: () => pilihPic.value ?? (saya.value?.user.role === 'marketing' ? saya.value.user.id : SEMUA),
  set: (v) => {
    pilihPic.value = v
  },
})
const milik = (id?: string) => pic.value === SEMUA || id === pic.value
const q = ref('')
const cocok = (...teks: (string | undefined)[]) => {
  const k = q.value.trim().toLowerCase()
  return !k || teks.some(t => String(t ?? '').toLowerCase().includes(k))
}

// ---- the three lists, PIC first (the stat cards), then the search ----
const semuaFu = computed(() => antrianFuMkt(st.value.events, st.value.clients, st.value.followups, hari))
const semuaLead = computed(() => leadTanpaJadwalMkt(st.value.events, st.value.clients, st.value.followups, hari))
const semuaTahunan = computed(() => acaraTahunanMkt(st.value.events, st.value.clients, st.value.followups, hari))

const { jenis, cocokJenis } = useJenisKlienMkt()
const fuPic = computed(() => semuaFu.value.filter(b => milik(b.pic) && cocokJenis(b.klien)))
const leadPic = computed(() => semuaLead.value.filter(r => milik(r.event.mktPIC) && cocokJenis(r.klien)))
const tahunanPic = computed(() => semuaTahunan.value.filter(s => milik(s.pic) && cocokJenis(s.klien)))
const fu = computed(() => fuPic.value.filter(b => cocok(b.klien?.nama, b.klien?.perusahaan, b.event?.nama)))
const lead = computed(() => leadPic.value.filter(r => cocok(r.klien?.nama, r.klien?.perusahaan, r.event.nama)))
const tahunan = computed(() => tahunanPic.value.filter(s => cocok(s.klien?.nama, s.klien?.perusahaan, s.sumber?.nama, s.acara)))

const n = computed(() => ({
  telat: fuPic.value.filter(b => b.kelompok === 'telat').length,
  hari: fuPic.value.filter(b => b.kelompok === 'hari').length,
  belumDihubungi: tahunanPic.value.filter(s => !s.dihubungi).length,
}))
// The Dashboard's daily target (settings.fuTarget) is per person, so it shows only for one person.
const dicatat = computed(() => st.value.followups.filter(f => String(f.at ?? '').slice(0, 10) === hari && milik(f.by)).length)
const target = computed(() => (pic.value === SEMUA ? 0 : +st.value.settings.fuTarget || 0))

const opsiPic = computed(() => {
  const ids = new Set<string>([...semuaFu.value.map(b => b.pic), ...semuaLead.value.map(r => r.event.mktPIC), ...semuaTahunan.value.map(s => s.pic)].filter((x): x is string => !!x))
  if (saya.value) ids.add(saya.value.user.id)
  const orang = [...ids].map(id => ({ value: id, label: namaUser(id) || (id === saya.value?.user.id ? pengirim.value : id) }))
    .sort((a, b) => a.label.localeCompare(b.label))
  return [{ value: SEMUA, label: 'Semua marketing' }, ...orang]
})

// ---- tabs ----
type Tab = 'jadwal' | 'lead' | 'tahunan'
const tab = computed<Tab>({
  get: () => (route.query.tab === 'lead' || route.query.tab === 'tahunan' ? route.query.tab : 'jadwal'),
  set: v => void router.replace({ query: { ...route.query, tab: v === 'jadwal' ? undefined : v } }),
})
const opsiTab = computed(() => [
  { value: 'jadwal' as const, label: 'Jadwal follow up', icon: 'i-lucide-phone-call', badge: (n.value.telat + n.value.hari) || undefined },
  { value: 'lead' as const, label: 'Lead belum di-follow up', icon: 'i-lucide-user-plus', jumlah: leadPic.value.length },
  { value: 'tahunan' as const, label: 'Acara tahunan', icon: 'i-lucide-calendar-sync', jumlah: tahunanPic.value.length },
])

// ---- groups: shown as chips over the one list, "Semua" first ----
interface GrupAntrian<T> {
  key: string
  judul: string
  isi: T[]
  /** What the group holds: the chip's and the group line's hover text. */
  ket?: string
  /** Said in the list while this chip is picked and has no rows. */
  kosong: string
}

// ---- Jadwal follow up ----
const kelompok = computed<GrupAntrian<BarisFuMkt>[]>(() => {
  const isi = (k: BarisFuMkt['kelompok']) => fu.value.filter(b => b.kelompok === k)
  return [
    { key: 'telat', judul: 'Terlambat', isi: isi('telat'), ket: 'Sudah lewat tanggal follow up-nya. Yang paling baru terlambat ada di atas.', kosong: 'Tidak ada follow up yang terlambat.' },
    { key: 'hari', judul: 'Hari ini', isi: isi('hari'), ket: undefined, kosong: 'Tidak ada jadwal follow up hari ini.' },
    { key: 'pekan', judul: '7 hari ke depan', isi: isi('pekan'), ket: 'Mulai besok.', kosong: 'Belum ada jadwal follow up minggu ini.' },
    { key: 'bulan', judul: '30 hari ke depan', isi: isi('bulan'), ket: 'Hari ke-8 sampai ke-30. Yang lebih jauh muncul begitu waktunya mendekat.', kosong: 'Belum ada jadwal follow up dalam 30 hari ke depan.' },
  ]
})

// ---- Acara tahunan: the same groups, then 60 and 90 days (the user keeps these here) ----
const kelompokTahunan = computed<GrupAntrian<SaranTahunanMkt>[]>(() => {
  const isi = (k: KelompokTahunanMkt) => tahunan.value.filter(s => kelompokTahunanMkt(s) === k)
  // The most recently passed first, as in Jadwal follow up.
  const telat = isi('telat').sort((a, b) => (b.akhir ?? b.perkiraan).localeCompare(a.akhir ?? a.perkiraan))
  const tepatHariIni = (s: SaranTahunanMkt) => !s.akhir && s.selisih === 0
  return [
    { key: 'telat', judul: 'Terlambat', isi: telat, ket: 'Tanggal acaranya sudah lewat; tetap tampil sampai 7 hari setelahnya. Yang sudah dihubungi bertanda Dihubungi.', kosong: 'Tidak ada acara tahunan yang terlambat.' },
    { key: 'hari', judul: 'Hari ini', isi: isi('pekan').filter(tepatHariIni), kosong: 'Tidak ada acara tahunan hari ini.' },
    { key: 'pekan', judul: '7 hari ke depan', isi: isi('pekan').filter(s => !tepatHariIni(s)), ket: 'Mulai besok.', kosong: 'Tidak ada acara tahunan dalam 7 hari ke depan.' },
    { key: 'bulan', judul: '30 hari ke depan', isi: isi('bulan'), ket: 'Hari ke-8 sampai ke-30.', kosong: 'Tidak ada acara tahunan dalam 30 hari ke depan.' },
    { key: 'dua', judul: '60 hari ke depan', isi: isi('dua'), ket: 'Hari ke-31 sampai ke-60.', kosong: 'Tidak ada acara tahunan di hari ke-31 sampai ke-60.' },
    { key: 'tiga', judul: '90 hari ke depan', isi: isi('tiga'), ket: 'Hari ke-61 sampai ke-90, termasuk bukber dan halal bihalal.', kosong: 'Tidak ada acara tahunan di hari ke-61 sampai ke-90.' },
  ]
})

// ---- chip & page: a new tab starts on "Semua"; any change of tab, chip, search or PIC goes back to page 1 ----
const SEMUA_GRUP = 'semua'
const grup = ref(SEMUA_GRUP)
const hal = ref(1)
watch(tab, () => {
  grup.value = SEMUA_GRUP
})
watch([tab, grup, q, pic, jenis], () => {
  hal.value = 1
})
const grupTab = computed<GrupAntrian<unknown>[]>(() => (tab.value === 'jadwal' ? kelompok.value : tab.value === 'tahunan' ? kelompokTahunan.value : []))
// Only the groups that have rows (and the picked one, so it can be seen and undone); none while the tab is empty.
const opsiGrup = computed(() => {
  const total = grupTab.value.reduce((s, g) => s + g.isi.length, 0)
  if (!grupTab.value.length) return []
  return [
    { value: SEMUA_GRUP, label: 'Semua', jumlah: total },
    ...grupTab.value.filter(g => g.isi.length || g.key === grup.value || ['hari', 'pekan', 'bulan'].includes(g.key)).map(g => ({ value: g.key, label: g.judul, jumlah: g.isi.length, title: g.ket })),
  ]
})

/** The rows of the current page (ten), the page clamped when the list shrank under it (a row saved away). */
function potong<T>(rows: T[]): T[] {
  const kini = Math.min(Math.max(1, hal.value), Math.max(1, Math.ceil(rows.length / PER_HAL_MKT)))
  return rows.slice((kini - 1) * PER_HAL_MKT, kini * PER_HAL_MKT)
}
/**
 * The picked group's rows, or under "Semua" every group in order (the urgency order); a group line (`kepala`) goes
 * before the first row of each group on the page, also when the group carries on from the page before.
 */
function halaman<T>(daftar: GrupAntrian<T>[]) {
  const semua = grup.value === SEMUA_GRUP
  const rows = (semua ? daftar : daftar.filter(g => g.key === grup.value)).flatMap(g => g.isi.map((x, i) => ({ x, i, g })))
  return {
    total: rows.length,
    baris: potong(rows).map((r, j) => ({ x: r.x, kepala: semua && (j === 0 || r.i === 0) ? r.g : undefined })),
  }
}
const halFu = computed(() => halaman(kelompok.value))
const halTahunan = computed(() => halaman(kelompokTahunan.value))
const halLead = computed(() => potong(lead.value))
const total = computed(() => (tab.value === 'jadwal' ? halFu.value.total : tab.value === 'tahunan' ? halTahunan.value.total : lead.value.length))
// A page past the end (the last rows saved away) falls back to the last page for good, so the list does not jump
// back to the old page number when a row comes in again.
watch(total, (t) => {
  const maks = Math.max(1, Math.ceil(t / PER_HAL_MKT))
  if (hal.value > maks) hal.value = maks
})
// One short line in the card when nothing shows: the picked group's own words, else the tab's.
const kosong = computed(() => {
  if (total.value) return ''
  const g = grupTab.value.find(x => x.key === grup.value)
  if (g) return g.kosong
  if (tab.value === 'jadwal') return 'Tidak ada follow up yang terlambat, hari ini, atau dalam 30 hari ke depan.'
  if (tab.value === 'lead') return 'Semua peluang terbuka sudah punya jadwal follow up.'
  return 'Tidak ada klien yang acara tahunannya jatuh dalam 90 hari ke depan. Kapan seorang klien muncul di sini terlihat di kartu klien, baris Pengingat.'
})
// What the tab holds, in one short line (it was a panel description, or a paragraph on Acara tahunan).
const ketTab = computed(() => ({
  jadwal: 'Terlambat, hari ini, dan sampai 30 hari ke depan; jadwal yang lebih jauh muncul begitu waktunya mendekat.',
  lead: 'Peluang terbuka tanpa jadwal follow up, acara terdekat di atas. Begitu hasilnya dicatat, peluang pindah ke Jadwal follow up.',
  tahunan: 'Acara klien tahun lalu di sekitar tanggal ini, HUT perusahaan, dan acara rutin yang pengingatnya dinyalakan di profil klien. Bukber mengikuti kalender Hijriah.',
})[tab.value])

// ---- row contents ----
// Every row says the event first (big) and who it is for second (small): company · person.
const siapaKlien = (c?: ClientMkt) => [judulKlien(c), orangKlien(c)].filter(Boolean).join(' · ')
const judulFu = (b: BarisFuMkt) => (b.event ? b.event.nama : judulFuKlienMkt(st.value.events, b.clientId, hari))
function subFu(b: BarisFuMkt) {
  return [siapaKlien(b.klien), b.event?.status].filter(Boolean).join(' · ')
}
function subLead(r: LeadTanpaJadwalMkt) {
  return [siapaKlien(r.klien), r.event.status].filter(Boolean).join(' · ')
}
function catatanLead(r: LeadTanpaJadwalMkt) {
  const masuk = r.umur === null ? '' : r.umur <= 0 ? 'Masuk hari ini' : `Masuk ${r.umur} hari lalu`
  return [masuk, ringkasFuMkt(r.terakhir, hari, 'Belum pernah di-follow up')].filter(Boolean).join(' · ')
}
function judulTahunan(s: SaranTahunanMkt) {
  const e = s.sumber
  if (e) return e.nama || 'Acara tahun lalu'
  const rutin = String(s.acara ?? '').split(', ').filter(a => a && a !== 'HUT perusahaan')
    .map(a => (a === ULTAH_ACARA_MKT ? [a, tulisHutMkt(bulanHariLahirMkt(s.klien?.birthday))].filter(Boolean).join(' ') : a))
  return [s.hut && `HUT perusahaan ${tulisHutMkt(s.klien?.hut)}`, rutin.length && `Acara rutin: ${rutin.join(', ')}`].filter(Boolean).join(' · ') || 'Acara dari profil klien'
}
function subTahunan(s: SaranTahunanMkt) {
  const e = s.sumber
  const siapa = siapaKlien(s.klien)
  if (!e) {
    // From the profile: say where it comes from, so nobody looks for last year's event.
    const pax = bacaPaxMkt(s.klien?.paxBiasa)
    return [siapa, '(dari profil klien)', pax ? `±\u00A0${pax} orang` : ''].filter(Boolean).join(' · ')
  }
  const pax = +(e.pax ?? 0) || 0
  const nilai = eventFinance(e, st.value.settings).grand
  return [siapa, tglMkt(e.tanggal), pax ? `${pax} pax` : '', nilai ? rupiah(nilai) : ''].filter(Boolean).join(' · ')
}
function tandaTahunan(s: SaranTahunanMkt): TandaAntrianMkt[] {
  const t: TandaAntrianMkt[] = []
  if (s.hut) t.push({ label: 'HUT perusahaan', color: 'gold', icon: 'i-lucide-party-popper', title: `HUT ${tulisHutMkt(s.klien?.hut)}` })
  if (s.ramadan) t.push({ label: 'Ramadan', color: 'vip', icon: 'i-lucide-moon-star', title: s.awalRamadan ? `Ramadan diperkirakan mulai ${tglMkt(s.awalRamadan)}` : 'Mengikuti kalender Hijriah' })
  if (s.ulang) t.push({ label: tulisUlangMkt(s.ulang), color: 'gold', icon: 'i-lucide-repeat' })
  if (s.kali > 1) t.push({ label: `Rutin ${s.kali} tahun`, color: 'gold', icon: 'i-lucide-repeat' })
  if (s.dihubungi) t.push({ label: `Dihubungi ${laluHariMkt(s.dihubungi.at, hari)}`, color: 'success', icon: 'i-lucide-check' })
  return t
}
function catatanTahunan(s: SaranTahunanMkt) {
  const status = s.dihubungi ? ringkasFuMkt(s.dihubungi, hari) : s.ulang ? 'Belum dihubungi untuk giliran ini' : 'Belum dihubungi untuk tahun ini'
  return [s.catatanAcara, status].filter(Boolean).join(' · ')
}

// ---- one row's content, for the list and for the board's card ----
function propsFu(b: BarisFuMkt) {
  return {
    judul: judulFu(b), klien: judulKlien(b.klien), sub: subFu(b), catatan: ringkasFuMkt(b.terakhir, hari), waktu: waktuFuMkt(b),
    tandaKlien: tandaKlien(b.clientId), pic: namaUser(b.pic), hp: b.klien?.hp, teksWa: teksWaFuMkt(b, pengirim.value), bolehCatat: bolehCatat.value,
  }
}
function propsLead(r: LeadTanpaJadwalMkt) {
  return {
    judul: r.event.nama, klien: judulKlien(r.klien), sub: subLead(r), catatan: catatanLead(r), waktu: waktuLeadMkt(r),
    tandaKlien: tandaKlien(r.event.clientId), pic: namaUser(r.event.mktPIC), hp: r.klien?.hp, teksWa: teksWaFuMkt(r, pengirim.value), bolehCatat: bolehCatat.value,
  }
}
function propsTahunan(s: SaranTahunanMkt) {
  return {
    judul: judulTahunan(s), klien: judulKlien(s.klien), sub: subTahunan(s), catatan: catatanTahunan(s), waktu: waktuTahunanMkt(s),
    tanda: tandaTahunan(s), tandaKlien: tandaKlien(s.clientId), pic: namaUser(s.pic), hp: s.klien?.hp, teksWa: teksWaTahunanMkt(s, pengirim.value), bolehCatat: bolehCatat.value,
  }
}
const bukaFu = (b: BarisFuMkt) => buka(b.event?.id, b.clientId)
const catatFu = (b: BarisFuMkt) => catat(b.clientId, b.event ? { eventId: b.event.id } : { umum: true })
const bukaLead = (r: LeadTanpaJadwalMkt) => buka(r.event.id, r.event.clientId)
const catatLead = (r: LeadTanpaJadwalMkt) => catat(r.event.clientId, { eventId: r.event.id })

// ---- Kanban: the same rows as columns by how far away they are ----
const tampilan = useTampilanMkt('followup')
interface KartuFu { id: string, props: ReturnType<typeof propsFu> & { tanda?: TandaAntrianMkt[] }, buka: () => void, catat: () => void }
const kartuFu = (b: BarisFuMkt): KartuFu => ({ id: b.kunci, props: propsFu(b), buka: () => bukaFu(b), catat: () => catatFu(b) })
const kartuLead = (r: LeadTanpaJadwalMkt): KartuFu => ({ id: r.event.id, props: propsLead(r), buka: () => bukaLead(r), catat: () => catatLead(r) })
const kartuTahunan = (s: SaranTahunanMkt): KartuFu => ({ id: s.kunci, props: propsTahunan(s), buka: () => lihatKlien(s.clientId), catat: () => catatTahunan(s) })
/** "Terlambat" only takes a column when something is in it. */
const kolomKanban = computed(() => {
  const kolom = (id: string, title: string, items: KartuFu[]) => ({ id, title, items })
  if (tab.value === 'lead') {
    const di = (cocokHari: (h: number | null) => boolean) => lead.value.filter(r => cocokHari(r.hMin)).map(kartuLead)
    const antara = (dari: number, sampai: number) => di(h => h !== null && h >= dari && h <= sampai)
    return [
      kolom('lewat', 'Tanggal acara lewat', di(h => h !== null && h < 0)),
      kolom('hari', 'Acara hari ini', antara(0, 0)),
      kolom('pekan', 'Acara 7 hari lagi', antara(1, 7)),
      kolom('bulan', 'Acara 30 hari lagi', antara(8, 30)),
      kolom('jauh', 'Lebih dari 30 hari / belum bertanggal', di(h => h === null || h > 30)),
    ].filter(k => k.items.length || !['lewat', 'jauh'].includes(k.id))
  }
  const grupan = tab.value === 'jadwal'
    ? kelompok.value.map(g => ({ key: g.key, judul: g.judul, items: g.isi.map(kartuFu) }))
    : kelompokTahunan.value.map(g => ({ key: g.key, judul: g.judul, items: g.isi.map(kartuTahunan) }))
  return grupan.filter(g => g.key !== 'telat' || g.items.length).map(g => kolom(g.key, g.judul, g.items))
})

// ---- sheets ----
const detailId = ref<string | null>(null)
const detailBuka = ref(false)
const formBuka = ref(false)
const formClient = ref<ClientMkt | null>(null)
const fuBuka = ref(false)
const fuKlien = ref<string | null>(null)
const fuEvent = ref<string | null>(null)
const fuUmum = ref(false)
const fuSaran = ref<{ nama: string, jenis?: string, tanggal?: string } | null>(null)

function lihatKlien(id: string) {
  detailId.value = id
  detailBuka.value = true
}
function buka(eventId: string | undefined, clientId: string) {
  if (eventId) router.push(`/marketing/event/${eventId}`)
  else lihatKlien(clientId)
}
function catat(clientId: string, opsi: { eventId?: string, umum?: boolean, saran?: { nama: string, jenis?: string, tanggal?: string } } = {}) {
  fuKlien.value = clientId
  fuEvent.value = opsi.eventId ?? null
  fuUmum.value = !!opsi.umum
  fuSaran.value = opsi.saran ?? null
  fuBuka.value = true
}
const catatTahunan = (s: SaranTahunanMkt) =>
  catat(s.clientId, { saran: { nama: namaPeluangTahunanMkt(s), jenis: jenisPeluangTahunanMkt(s), tanggal: tanggalPeluangTahunanMkt(s) } })
function edit(c: ClientMkt) {
  detailBuka.value = false
  formClient.value = c
  formBuka.value = true
}
function followUpDariDetail(id: string) {
  detailBuka.value = false
  catat(id)
}
</script>

<template>
  <AppPage
    title="Antrian Follow Up"
    description="Siapa yang harus dihubungi hari ini, yang terlambat, lead yang belum disentuh, dan klien yang biasanya mengadakan acara di minggu-minggu depan."
  >
    <MarketingGerbang
      layar="crm"
      tetap
    >
      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :title="`Gagal memuat data marketing: ${apiErrorMessage(error)}`"
        class="mb-5"
      />

      <AppSeg
        v-model="jenis"
        :options="OPSI_JENIS_KLIEN_MKT"
        size="sm"
        aria-label="Jenis klien"
        class="mb-4"
      />

      <AppStatGrid
        :count="4"
        ringkas
      >
        <AppStat
          label="Terlambat"
          :value="n.telat"
          icon="i-lucide-alarm-clock"
          tone="error"
          :sub="n.telat ? 'lewat tanggal follow up' : 'tidak ada yang terlambat'"
        />
        <AppStat
          label="Hari ini"
          :value="n.hari"
          icon="i-lucide-phone-call"
          :sub="target ? `${dicatat} dari target ${target} follow up sudah dicatat` : `${dicatat} follow up sudah dicatat hari ini`"
          :badge="target ? `${dicatat}/${target}` : undefined"
          :badge-tone="target && dicatat >= target ? 'success' : 'neutral'"
        />
        <AppStat
          label="Lead belum di-follow up"
          :value="leadPic.length"
          icon="i-lucide-user-plus"
          tone="warning"
          sub="peluang terbuka tanpa jadwal"
        />
        <AppStat
          label="Acara tahunan"
          :value="tahunanPic.length"
          icon="i-lucide-calendar-sync"
          tone="info"
          :sub="tahunanPic.length ? `${n.belumDihubungi} belum dihubungi` : 'tidak ada dalam 90 hari ke depan'"
        />
      </AppStatGrid>

      <!-- One list card for all three tabs (28 Dec 2026, compact queue): tabs, then the search and the PIC pill, then
        the groups as chips, the tab's one-line explanation, the rows, and the pager. -->
      <AppPanel flush>
        <div class="space-y-3 border-b border-default p-4 lg:px-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <AppSeg
              v-model="tab"
              :options="opsiTab"
            />
            <AppSeg
              v-model="tampilan"
              :options="OPSI_TAMPILAN_MKT"
              size="sm"
              aria-label="Tampilan"
            />
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <UInput
              v-model="q"
              type="search"
              icon="i-lucide-search"
              placeholder="Cari klien, perusahaan, event..."
              aria-label="Cari klien, perusahaan, event"
              class="w-full min-w-0 sm:w-auto sm:flex-1"
            />
            <AppSaringBaris>
              <AppSaringPil
                v-model="pic"
                label="Marketing PIC"
                :items="opsiPic"
              />
            </AppSaringBaris>
          </div>
          <AppSeg
            v-if="opsiGrup.length && tampilan === 'daftar'"
            v-model="grup"
            :options="opsiGrup"
            size="sm"
            aria-label="Kelompok"
          />
          <p class="text-xs text-muted">
            {{ ketTab }}
          </p>
        </div>

        <template v-if="tampilan === 'daftar'">
          <p
            v-if="kosong"
            class="px-4 py-5 text-sm text-muted lg:px-5"
          >
            {{ kosong }}
          </p>

          <MarketingAntrianDaftar v-else-if="tab === 'jadwal'">
            <template
              v-for="r in halFu.baris"
              :key="r.x.kunci"
            >
              <MarketingAntrianKepala
                v-if="r.kepala"
                :judul="r.kepala.judul"
                :jumlah="r.kepala.isi.length"
                :ket="r.kepala.ket"
              />
              <MarketingAntrianBaris
                v-bind="propsFu(r.x)"
                @buka="bukaFu(r.x)"
                @catat="catatFu(r.x)"
              />
            </template>
          </MarketingAntrianDaftar>

          <MarketingAntrianDaftar v-else-if="tab === 'lead'">
            <MarketingAntrianBaris
              v-for="r in halLead"
              :key="r.event.id"
              v-bind="propsLead(r)"
              @buka="bukaLead(r)"
              @catat="catatLead(r)"
            />
          </MarketingAntrianDaftar>

          <MarketingAntrianDaftar v-else>
            <template
              v-for="r in halTahunan.baris"
              :key="r.x.kunci"
            >
              <MarketingAntrianKepala
                v-if="r.kepala"
                :judul="r.kepala.judul"
                :jumlah="r.kepala.isi.length"
                :ket="r.kepala.ket"
              />
              <MarketingAntrianBaris
                v-bind="propsTahunan(r.x)"
                @buka="lihatKlien(r.x.clientId)"
                @catat="catatTahunan(r.x)"
              />
            </template>
          </MarketingAntrianDaftar>

          <MarketingPager
            v-model="hal"
            :total="total"
          />
        </template>
      </AppPanel>

      <AppKanban
        v-if="tampilan === 'kanban'"
        :columns="kolomKanban"
        :can-drag="false"
        list-class="lg:max-h-[72dvh]"
        class="mb-6 lg:auto-cols-[minmax(230px,1fr)]!"
      >
        <template #card="{ item }">
          <MarketingAntrianBaris
            v-bind="item.props"
            kartu
            @buka="item.buka()"
            @catat="item.catat()"
          />
        </template>
      </AppKanban>
    </MarketingGerbang>

    <MarketingClientDetail
      v-model:open="detailBuka"
      :client-id="detailId"
      @edit="edit"
      @follow-up="followUpDariDetail"
    />
    <MarketingClientForm
      v-model:open="formBuka"
      :client="formClient"
    />
    <MarketingFollowUp
      v-model:open="fuBuka"
      :client-id="fuKlien"
      :event-id="fuEvent"
      :umum="fuUmum"
      :saran="fuSaran"
      tetap
    />
  </AppPage>
</template>
