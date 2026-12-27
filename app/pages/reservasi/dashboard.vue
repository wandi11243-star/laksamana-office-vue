<!--
  Dashboard & Recap — one page, three tabs (the waiting list tab was dropped, owner request Nov 2026), one filter row (`:5205-5290`).
  The old screen split this into two pages (Dashboard + Recap) with the same
  filters and the same data, so filtering in one and switching lost it. Kept as
  one page here.

  Counting rules are the old ones, unchanged (`:5336-5355`):
    - No-show never counts towards pax — the guest did not come.
    - Pax that DID arrive is summed from the arrival waves, because a party may
      arrive in stages.
    - Capacity is always for ONE date (the map's date), never for the selected
      period: comparing a month of pax with a day's capacity produces "3400/512",
      which looks like a wildly overbooked venue.
    - Cancelled rows are dropped AFTER the other filters and their count is shown,
      because someone searching a name needs to be able to tell "not here" from
      "here but cancelled".

  The table pages from the server when the filter set is server-expressible
  (G-08, `pakaiServer` below: one status + name/phone/table search); richer
  filters and custom sorting fall back to the loaded window, like the old
  screen's local fallback (`tblPageSrv`).
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { useMediaQuery } from '@vueuse/core'
import type { Reservasi } from '~/composables/useReservasi'
import { usePollReservasi } from '~/composables/usePollReservasi'
import { exportReservationsCsv, listReservationsHalaman, patchReservation, postAudit, putSection, useDaftarReservasi, useDenah, useRingkasanTamu, useSection, useSectionVersi } from '~/composables/useReservasi'
import { bolehAksi, roleReservasi } from '~/utils/layar/reservasi'
import { profilTamuGabung, kelompokBarisTamu, normStatus, unduhBlob } from '~/utils/riwayat'
import { arrivedPax, bookingBerikut, buatIzinTumpang, canAddArrival, fmtMenit, harihOccupancy, isSeated, mepetKah, menitMenuju, occupiedMap, partiesAt, remainingPax, sedangDialihkan, tableFill, tablesOf } from '~/utils/kunci-meja'
import { bankDariMetode, dpTotal, normPhone, rekeningDp, tampilPhone } from '~/utils/dp-reservasi'
import {
  capMax, cariMeja, dayTypeLayout, dayTypeLayout2, getLayout, jejakDenah, kapasitasTanggal,
  lantaiMap, layoutName,
} from '~/utils/venue-layouts'
import { angka, fmtRupiah, hariIni, normTime, rupiah, tglPanjang, tglPendek, tambahHari } from '~/utils/format'
import { tanganiKonflik, versiDari } from '~/utils/versi'
import { waKirim, waSalin } from '~/utils/wa'

definePageMeta({ access: ['reservasi'] })

const me = useMe()
const toast = useToast()
const { master, status: statusDenah, layouts: denahLayouts, layoutOverrides: denahOv1, layoutOverrides2: denahOv2, layoutTanggal: denahTanggal } = useDenah()
const namaSaya = computed(() => me.value?.name ?? '')
const role = computed(() => roleReservasi(me.value))
const bolehEdit = computed(() => bolehAksi('input', role.value))
const bolehFinance = computed(() => bolehAksi('finance', role.value))
const bolehMaster = computed(() => bolehAksi('master', role.value))
const bolehHapus = computed(() => bolehAksi('deleteReservation', role.value))

// Every Reservasi user may open/close for the public (owner, Nov 2026), not only admins.
const kelolaPenutupan = computed(() => true)
const sheetTutupUmum = ref(false)
const sheetAturan = ref(false)
type Penutupan = { from: string, to: string }
const jadwalTutup = useSectionVersi<Penutupan[]>('publicClosures')
const penutupan = computed(() => jadwalTutup.data.value?.data ?? [])
const waktuTutup = reactive({ tanggal: hariIni(), dari: '', sampai: '' })
const simpanTutup = ref(false)

async function ubahPenutupan(indeks?: number) {
  const data = jadwalTutup.data.value
  if (!data || simpanTutup.value || !kelolaPenutupan.value) return
  let berikut = [...penutupan.value]
  if (indeks === undefined) {
    const { tanggal, dari, sampai } = waktuTutup
    if (!tanggal || !dari || !sampai || dari === sampai) {
      toast.add({ title: 'Isi tanggal dan dua jam yang berbeda.', color: 'error' })
      return
    }
    const akhir = sampai < dari ? tambahHari(tanggal, 1) : tanggal
    berikut.push({ from: tanggal + 'T' + dari, to: akhir + 'T' + sampai })
    berikut.sort((a, b) => a.from.localeCompare(b.from))
  }
  else {
    berikut = berikut.filter((_, i) => i !== indeks)
  }
  simpanTutup.value = true
  try {
    await putSection('publicClosures', berikut, versiDari(data))
    await jadwalTutup.refresh()
    toast.add({ title: 'Jadwal penutupan disimpan.', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => jadwalTutup.refresh()))) toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    simpanTutup.value = false
  }
}

// --- the window ---------------------------------------------------------------
// The dashboard always draws the day-of map, so that date has to be inside the
// loaded window whatever period the table is filtered on.
/**
 * Reka UI forbids SelectItem value '' (the page crashes with "A <SelectItem />
 * must have a value prop that is not an empty string"), so "Semua" is the
 * non-empty sentinel 'semua'. Every consumer maps it back to "no filter".
 */
const SEMUA = 'semua'
const saringAktif = (v: string) => !!v && v !== SEMUA
const filter = reactive({
  mode: 'day' as 'day' | 'month' | 'year' | 'range' | 'all',
  date: hariIni(),
  month: hariIni().slice(0, 7),
  year: new Date().getFullYear(),
  from: hariIni(),
  to: hariIni(),
  fromHour: '',
  toHour: '',
  status: SEMUA,
  category: SEMUA,
  lantai: SEMUA,
  kursi: SEMUA,
  dp: SEMUA,
  pic: SEMUA,
  ctype: SEMUA,
  q: '',
})
const cari = ref('')
/** The map and the waiting list can only ever show ONE date. */
const tglDenah = ref(hariIni())
const waktuWib = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})
const slotSekarangWib = computed(() => waktuWib.format(sekarang.value).replace(' ', 'T'))
const riwayatPenutupan = computed(() => penutupan.value.map((jadwal, indeks) => {
  const [tanggalMulai = '', jamMulai = ''] = jadwal.from.split('T')
  const [tanggalSelesai = '', jamSelesai = ''] = jadwal.to.split('T')
  const waktu = slotSekarangWib.value
  return {
    ...jadwal,
    indeks,
    tanggal: tglPendek(tanggalMulai),
    jam: tanggalMulai === tanggalSelesai
      ? jamMulai + ' – ' + jamSelesai + ' WIB'
      : jamMulai + ' – ' + tglPendek(tanggalSelesai) + ', ' + jamSelesai + ' WIB',
    status: waktu < jadwal.from ? 'Terjadwal' : waktu < jadwal.to ? 'Berlangsung' : 'Selesai',
  }
}).sort((a, b) => b.from.localeCompare(a.from)))
const penutupanTanggal = computed(() => {
  const tanggal = tglDenah.value
  const mulai = tanggal + 'T00:00'
  const selesai = tambahHari(tanggal, 1) + 'T00:00'
  const waktu = slotSekarangWib.value
  const batas = waktu.startsWith(tanggal) ? waktu : mulai
  return penutupan.value.filter(jadwal => jadwal.from < selesai && jadwal.to > batas)
})
// In Daily mode the map's date IS the filter's date (the "Tanggal denah" field is
// hidden then). Without this, picking Besok / another day moved the list but left
// the map, and so the plan shown (Weekday vs Weekend), on the old date.
watch(() => [filter.mode, filter.date] as const, ([mode, date]) => {
  if (mode === 'day') tglDenah.value = date
})
const tab = ref<'list' | 'calendar' | 'map'>('list')
const perTanggal = computed(() => tab.value === 'map')

/** The calendar tab reads a whole month, so its first day joins the window while
 *  that tab is open — otherwise most of the grid would be empty (`:5296`). */
const dari = computed(() => {
  if (tab.value === 'calendar') return bulan.value ? `${bulan.value}-01` : hariIni()
  const dasar = filter.mode === 'month'
    ? `${filter.month}-01`
    : filter.mode === 'year'
      ? `${filter.year}-01-01`
      : filter.mode === 'range' && filter.from
        ? filter.from
        : filter.date
  return tambahHari(dasar, -1)
})
const sampai = computed(() => {
  if (tab.value === 'calendar') return bulan.value ? jumlahHariBulan(bulan.value) : hariIni()
  const akhir = filter.mode === 'month'
    ? jumlahHariBulan(filter.month)
    : filter.mode === 'year'
      ? `${filter.year}-12-31`
      : filter.mode === 'range' && filter.to
        ? filter.to
        : filter.date
  return tambahHari(akhir, 1)
})

// Table-only narrowing (G-08): both search boxes share one server `q`
// (first non-empty wins when both are filled; `saringan` still intersects both).
const saring = computed<{ q?: string, status?: string }>(() => ({
  q: filter.q.trim() || cari.value.trim() || undefined,
  status: saringAktif(filter.status) ? normStatus(filter.status) : undefined,
}))

// Only query the filtered slot when server-side filter is active
const adaSaring = computed(() => !!(saring.value.q || saring.value.status))

const { data: dataTersaring, refresh: refreshTersaring, status: statusTersaring } = useDaftarReservasi(
  dari,
  sampai,
  'reservasi-dashboard',
  saring,
  adaSaring,
)
// Day-level reads (map, badges, calendar, PIC options) need the whole window.
const { data: semuaHari, refresh: muatHari, status: statusHari } = useDaftarReservasi(dari, sampai, 'reservasi-dashboard-hari')

// Read semuaHari when no filter is active to eliminate duplicate dashboard fetch
const semua = computed(() => (adaSaring.value ? dataTersaring.value : semuaHari.value))
const status = computed(() => (adaSaring.value ? statusTersaring.value : statusHari.value))
const refresh = () => (adaSaring.value ? refreshTersaring() : muatHari())
/** Writes and polls refresh both slots: when filtering, both the filtered table and day views update. */
const muatUlang = () => (adaSaring.value ? Promise.all([refreshTersaring(), muatHari()]) : muatHari())

/** The six stat cards below read three async sources (booking window, floor
 *  plan, queue): until the first load lands they would all read as 0, so the
 *  grid shows skeleton cells instead. Old rows stay visible on refetch, so a
 *  filter change never blanks the cards. */
const statMemuat = computed(() => !((semua.value?.length) || (semuaHari.value?.length))
  && [status.value, statusHari.value, statusDenah.value].some(s => s === 'pending' || s === 'idle'))

/** Whole-history guest map for the guest-type filter, before the loaded window (`dari`). */
const { data: ringkasan } = useRingkasanTamu(dari, 'reservasi-tamu-dashboard')

/** Rows grouped by phone once per window (not filtered per row): the guest-type filter reads this. */
const kelompokTamu = computed(() => kelompokBarisTamu(semuaHari.value ?? []))

/** One row's whole-history profile, for the guest-type filter. */
const profilBaris = (phone: string) => profilTamuGabung(ringkasan.value ?? new Map(), kelompokTamu.value, phone, dari.value)

// --- filtering (`:5080-5104`, `:5793-5826`) ----------------------------------

const cariLower = computed(() => cari.value.trim().toLowerCase())

const kunciPIC = (nama?: string | null) => (nama ?? '').trim().toLocaleLowerCase('id')

const saringan = computed(() => {
  const F = filter
  let r = [...(semua.value ?? [])]
  if (tab.value !== 'calendar') {
    if (F.mode === 'day') r = r.filter(x => x.date === F.date)
    else if (F.mode === 'month') r = r.filter(x => x.date.slice(0, 7) === F.month)
    else if (F.mode === 'year') r = r.filter(x => x.date.slice(0, 4) === String(F.year))
    else if (F.mode === 'range' && F.from && F.to) r = r.filter(x => x.date >= F.from && x.date <= F.to)
  }
  if (F.fromHour) r = r.filter(x => (x.time || '') >= F.fromHour)
  if (F.toHour) r = r.filter(x => (x.time || '') <= F.toHour)
  if (saringAktif(F.status)) r = r.filter(x => normStatus(x.status) === F.status)
  if (saringAktif(F.category)) r = r.filter(x => (x.category || '') === F.category)
  if (saringAktif(F.dp)) r = r.filter(x => x.dpStatus === F.dp)
  if (saringAktif(F.pic)) r = r.filter(x => kunciPIC(x.picName) === kunciPIC(F.pic))
  if (saringAktif(F.ctype)) r = r.filter((x) => {
    const p = profilBaris(x.phone)
    return F.ctype === 'Baru' ? p.kunjungan === 0 : F.ctype === 'Loyal' ? (p.tipe === 'Loyal' || p.tipe === 'Repeat') : F.ctype === 'Member' ? p.member : true
  })
  if (F.q) {
    const q = F.q.toLowerCase()
    r = r.filter(x => String(x.name ?? '').toLowerCase().includes(q) || String(x.phone ?? '').includes(q))
  }
  // This tab's search also matches the TABLE NUMBER — on the floor that is what
  // gets typed most (`:5797-5801`).
  if (cariLower.value) {
    r = r.filter(x => String(x.name ?? '').toLowerCase().includes(cariLower.value)
      || String(x.phone ?? '').includes(cariLower.value)
      || tablesOf(x).some(t => t.toLowerCase().includes(cariLower.value)))
  }
  // Floor LAST: it is the only filter that has to look at the table->floor map,
  // so let the cheap field comparisons drop rows first. A booking with no table
  // (floor unknown) never passes — forcing it into a floor would show it in a
  // place that is not necessarily right.
  if (saringAktif(F.lantai)) {
    const peta = lantaiMap()
    const mau = Number(F.lantai)
    r = r.filter((x) => {
      const lantais = new Set<number>()
      for (const id of tablesOf(x)) {
        const f = peta.get(id)
        if (f) lantais.add(f)
      }
      return lantais.has(mau)
    })
  }
  // Free seats need the occupancy map, so they filter last too (`:5821-5826`).
  if (saringAktif(F.kursi)) {
    r = r.filter((x) => {
      const s = sisaKursiRes(x) ?? 0
      return F.kursi === 'ada' ? s > 0 : !(s > 0)
    })
  }
  return r.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
})

/** Cancelled is dropped after the other filters, and counted (`:5807-5816`). */
const batal = computed(() => (filter.status !== 'Cancelled' ? saringan.value.filter(r => normStatus(r.status) === 'Cancelled').length : 0))
const list = computed(() => (filter.status !== 'Cancelled' ? saringan.value.filter(r => normStatus(r.status) !== 'Cancelled') : saringan.value))

/** The map and the queue only ever describe one day. */
const dayList = computed(() => list.value.filter(r => r.date === tglDenah.value))
const basis = computed(() => (perTanggal.value ? dayList.value : list.value))

// --- the six numbers (`:5336-5355`) ------------------------------------------

const totalPax = computed(() => basis.value.filter(r => normStatus(r.status) !== 'No-show').reduce((a, r) => a + (Number(r.pax) || 0), 0))
const paxDatang = computed(() => basis.value.filter(r => normStatus(r.status) === 'Datang').reduce((a, r) => a + arrivedPax(r), 0))
const dpYes = computed(() => basis.value.filter(r => r.dpStatus === 'Sudah').length)

/** Only unconfirmed bookings need chasing: once it is "Confirmed" (or the guest
 *  has arrived) the host has already spoken to them (`:3871-3876`). */
const perluFollowUp = computed(() => (semuaHari.value ?? []).filter(r => r.date === hariIni() && normStatus(r.status) === 'Pending').length)

const { data: categories } = useSection<string[]>('categories')

const kap = computed(() => kapasitasTanggal(master.value, tglDenah.value))
const paxTgl = computed(() => (semuaHari.value ?? [])
  .filter(r => r.date === tglDenah.value && !['Cancelled', 'No-show'].includes(normStatus(r.status)))
  .reduce((a, r) => a + (Number(r.pax) || 0), 0))
const pctKap = computed(() => (kap.value.pax ? Math.round(paxTgl.value / kap.value.pax * 100) : 0))

const namaPIC = computed(() => [...new Set((semuaHari.value ?? []).map(r => r.picName?.trim() ?? '').filter(Boolean))].sort((a, b) => a.localeCompare(b)))

const labelPeriode = computed(() => {
  if (filter.mode === 'day') return tglPendek(filter.date)
  if (filter.mode === 'month') return new Date(`${filter.month}-01T00:00:00`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
  if (filter.mode === 'year') return String(filter.year)
  if (filter.mode === 'range') return `${tglPendek(filter.from)} – ${tglPendek(filter.to)}`
  return 'semua tanggal'
})

// --- pills (`:5458-5463`) ----------------------------------------------------

function setHari(n: number) {
  filter.mode = 'day'
  filter.date = tambahHari(hariIni(), n)
}
function set7Hari() {
  filter.mode = 'range'
  filter.from = hariIni()
  filter.to = tambahHari(hariIni(), 6)
}
function setBulanIni() {
  filter.mode = 'month'
  filter.month = hariIni().slice(0, 7)
}
/** Which quick pill matches the current filter, if any (old `.pill.active`). */
const pilJalan = computed(() => {
  if (filter.mode === 'day') {
    if (filter.date === hariIni()) return 'hari'
    if (filter.date === tambahHari(hariIni(), 1)) return 'besok'
    if (filter.date === tambahHari(hariIni(), 2)) return 'lusa'
  }
  if (filter.mode === 'range' && filter.from === hariIni() && filter.to === tambahHari(hariIni(), 6)) return '7hari'
  if (filter.mode === 'month' && filter.month === hariIni().slice(0, 7)) return 'bulan'
  return null
})
function pilih(v: string | null | undefined) {
  if (v === 'hari') setHari(0)
  else if (v === 'besok') setHari(1)
  else if (v === 'lusa') setHari(2)
  else if (v === '7hari') set7Hari()
  else if (v === 'bulan') setBulanIni()
}

// The top bar's search (`?q=`) and bell (`?tab=denah`, old `bukaKedatangan` :3830).
const route = useRoute()
watch(() => route.query, (q) => {
  if (typeof q.q === 'string') cari.value = q.q
  if (q.tab === 'denah') {
    setHari(0)
    tab.value = 'map'
  }
}, { immediate: true })
const filterAktif = computed(() => filter.mode !== 'day' || filter.date !== hariIni() || !!filter.fromHour || !!filter.toHour
  || saringAktif(filter.status) || saringAktif(filter.category) || saringAktif(filter.lantai) || saringAktif(filter.kursi) || saringAktif(filter.dp) || saringAktif(filter.pic) || saringAktif(filter.ctype) || !!filter.q || !!cari.value)
function resetFilter() {
  Object.assign(filter, { mode: 'day', date: hariIni(), month: hariIni().slice(0, 7), year: new Date().getFullYear(), from: hariIni(), to: hariIni(), fromHour: '', toHour: '', status: SEMUA, category: SEMUA, lantai: SEMUA, kursi: SEMUA, dp: SEMUA, pic: SEMUA, ctype: SEMUA, q: '' })
  cari.value = ''
  // The map and the queue only ever describe one day: resetting leaves them
  // on today too, like the old `recapReset` (`:5714-5718`).
  tglDenah.value = hariIni()
}

// --- the table (`:5467+`) -----------------------------------------------------

type Urut = keyof Reservasi | 'paxDatang' | 'dp'
const urut = ref<{ kolom: Urut, naik: boolean }>({ kolom: 'date', naik: true })
const hal = ref(1)
const perHal = ref(10)

const kolomUrut: { key: Urut, label: string, ambil: (r: Reservasi) => string | number }[] = [
  { key: 'table', label: 'Meja', ambil: r => r.table },
  { key: 'date', label: 'Tanggal', ambil: r => `${r.date}${r.time}` },
  { key: 'time', label: 'Jam', ambil: r => r.time },
  { key: 'name', label: 'Tamu', ambil: r => r.name },
  { key: 'pax', label: 'Pax', ambil: r => r.pax },
  { key: 'dp', label: 'DP', ambil: r => dpTotal(r) },
  { key: 'picName', label: 'PIC', ambil: r => r.picName },
  { key: 'status', label: 'Status', ambil: r => r.status },
]

const terurut = computed(() => {
  const k = kolomUrut.find(c => c.key === urut.value.kolom) ?? kolomUrut[1]!
  const arah = urut.value.naik ? 1 : -1
  return [...list.value].sort((a, b) => {
    const x = k.ambil(a)
    const y = k.ambil(b)
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * arah
  })
})
const halaman = computed(() => terurut.value.slice((hal.value - 1) * perHal.value, hal.value * perHal.value))

// --- the table from the server (G-08) ------------------------------------------
// The API pages name/phone/table search + ONE status (`GET /reservations`
// with page/perPage/q/status + meta.total). A chosen status is required: the
// screen's default view hides Cancelled with a count, which the server only
// does when a status is sent. Richer filters (hours, category, floor, seats
// left, DP, PIC, guest type, the second search box) and custom sorting stay on
// the loaded window — the old screen fell back the same way (`tblPageSrv`).
const urutBawaan = computed(() => urut.value.kolom === 'date' && urut.value.naik)
/** The two search boxes cannot intersect server-side: both filled means the window. */
const qServer = computed(() => {
  const a = filter.q.trim()
  const b = cari.value.trim()
  if (a && b) return null
  return a || b || undefined
})
const pakaiServer = computed(() => tab.value === 'list' && urutBawaan.value
  && saringAktif(filter.status) && !saringAktif(filter.category) && !saringAktif(filter.dp)
  && !saringAktif(filter.pic) && !filter.fromHour && !filter.toHour && !saringAktif(filter.lantai)
  && !saringAktif(filter.kursi) && !saringAktif(filter.ctype) && qServer.value !== null)

/** The table's period as plain bounds — the server has no day/month/year modes. */
const rentangServer = computed(() => {
  if (filter.mode === 'day') return { from: filter.date, to: filter.date }
  if (filter.mode === 'month') return { from: `${filter.month}-01`, to: jumlahHariBulan(filter.month) }
  if (filter.mode === 'year') return { from: `${filter.year}-01-01`, to: `${filter.year}-12-31` }
  if (filter.mode === 'range' && filter.from && filter.to) return { from: filter.from, to: filter.to }
  return {}
})

/** Typing fires one request, 300 ms after the last key (old `srvpgMuat`). */
const qTunda = ref('')
let tundaQ: ReturnType<typeof setTimeout> | undefined
watch(qServer, (v) => {
  clearTimeout(tundaQ)
  tundaQ = setTimeout(() => {
    qTunda.value = v ?? ''
  }, 300)
}, { immediate: true })

const paramServer = computed(() => ({
  ...rentangServer.value,
  q: qTunda.value || undefined,
  status: filter.status,
  page: hal.value,
  perPage: perHal.value,
}))
const { data: halServer, status: statusServer } = useAsyncData(
  'reservasi-dashboard-hal',
  () => pakaiServer.value ? listReservationsHalaman(paramServer.value) : Promise.resolve(null),
  { watch: [paramServer, pakaiServer] },
)
const barisServer = computed(() => halServer.value?.data ?? [])
const totalServer = computed(() => Number(halServer.value?.meta?.total ?? 0))
const batalServer = computed(() => Number(halServer.value?.meta?.batal ?? 0))
/** The server clamps a page past the end to the last one — follow it. */
watch(() => halServer.value?.meta?.page, (p) => {
  if (p && p !== hal.value) hal.value = p
})

/** What the table shows: the server page, or the window slice. The pager below never hides. */
const barisTampil = computed(() => pakaiServer.value ? barisServer.value : halaman.value)
const totalTampil = computed(() => pakaiServer.value ? totalServer.value : terurut.value.length)
const batalTampil = computed(() => pakaiServer.value ? batalServer.value : batal.value)
const maxHalTampil = computed(() => Math.max(1, Math.ceil(totalTampil.value / perHal.value)))
watch([barisTampil, perHal], () => {
  hal.value = Math.min(hal.value, maxHalTampil.value)
})

/** CSV: the server file in server mode, the rows on screen otherwise (K-05: CSV dulu). */
async function eksporServer() {
  try {
    const blob = await exportReservationsCsv({
      ...rentangServer.value,
      q: qTunda.value || undefined,
      status: filter.status,
    })
    unduhBlob(`reservasi_laksamana_${hariIni()}.csv`, blob)
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
}

function urutkan(kolom: Urut) {
  urut.value = urut.value.kolom === kolom
    ? { kolom, naik: !urut.value.naik }
    : { kolom, naik: true }
}

const statusWarna = STATUS_WARNA
const statusIkon = STATUS_IKON

// --- per-row cells of the old recap table (`:5507-5557`) ------------------------

/** Minutes since midnight, ticking per minute, for the late / soon marks and seat timers. */
const sekarang = ref(Date.now())
const nowMin = computed(() => {
  const d = new Date(sekarang.value)
  return d.getHours() * 60 + d.getMinutes()
})
const belumDatang = (r: Reservasi) => ['Pending', 'Confirmed'].includes(normStatus(r.status))
/** Today, still expected, and past its time: the yellow row (`:5520-5522`). */
const telat = (r: Reservasi) => r.date === hariIni() && belumDatang(r) && menitDari(r.time) < nowMin.value
/** Today, still expected, due within 30 minutes: the pale row and "segera". */
const segera = (r: Reservasi) => r.date === hariIni() && belumDatang(r) && menitDari(r.time) >= nowMin.value && menitDari(r.time) - nowMin.value <= 30
/** Booking time as epoch ms, for the per-row <LamaTimer> (NaN when the row has no usable time). */
const milisBooking = (r: Reservasi) => new Date(`${r.date}T${r.time || '00:00'}:00`).getTime()
// The whole page re-renders on this tick, so it runs once a minute: the
// per-second "late 1:05" chips own their interval inside <LamaTimer>.
const menit = setInterval(() => {
  sekarang.value = Date.now()
}, 60000)
onBeforeUnmount(() => clearInterval(menit))
function lamaDuduk(r: Reservasi) {
  if (!r.checkinAt) return ''
  const m = Math.max(0, Math.floor((sekarang.value - r.checkinAt) / 60000))
  return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` : `${m}m`
}
const jamDari = (ts?: number | null) => (ts ? new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '')

/** Floors of a booking's tables (`lantaiRes`, `:1851`). */
const petaLantai = computed(() => lantaiMap(master.value))
function lantaiRes(r: Reservasi): number[] {
  const set = new Set<number>()
  for (const id of tablesOf(r)) {
    const f = petaLantai.value.get(id)
    if (f) set.add(f)
  }
  return [...set].sort((a, b) => a - b)
}

/** Seats still free at a booking's tables, on its own date; null = not applicable (`sisaKursiRes`, `:1878`). */
const okupasiPerTanggal = computed(() => {
  const m = new Map<string, Map<string, Reservasi[]>>()
  for (const d of new Set(list.value.map(r => r.date))) {
    m.set(d, occupiedMap(semuaHari.value ?? [], { date: d, dineEst: dineEst.value }))
  }
  return m
})
const kapMeja = (id: string) => capMax(cariMeja(master.value, id)?.t.cap)
function sisaKursiRes(r: Reservasi): number | null {
  if (['Cancelled', 'No-show', 'Completed'].includes(r.status) || r.leftAt) return null
  const occ = okupasiPerTanggal.value.get(r.date)
  let total = 0
  let ketemu = false
  for (const id of tablesOf(r)) {
    const t = cariMeja(master.value, id)?.t
    if (!t) continue
    ketemu = true
    total += tableFill(t, occ?.get(id) ?? [], kapMeja).sisaMax
  }
  return ketemu ? total : null
}

/** The table and the phone list read the same rows (DESIGN.md). Headers sort, like the old `thead th`. */
const kolomTabel: { id: string, label: string, urut?: Urut }[] = [
  { id: 'table', label: 'Meja', urut: 'table' },
  { id: 'lantai', label: 'Lantai' },
  { id: 'date', label: 'Tanggal', urut: 'date' },
  { id: 'time', label: 'Jam', urut: 'time' },
  { id: 'name', label: 'Tamu', urut: 'name' },
  { id: 'pax', label: 'Pax', urut: 'pax' },
  { id: 'sisa', label: 'Sisa kursi' },
  { id: 'dp', label: 'DP', urut: 'dp' },
  { id: 'rekening', label: 'Rekening' },
  { id: 'pic', label: 'PIC', urut: 'picName' },
  { id: 'status', label: 'Status', urut: 'status' },
  { id: 'aksi', label: 'Aksi' },
]
const UButtonC = resolveComponent('UButton')
const kolom = computed<TableColumn<Reservasi>[]>(() => kolomTabel.map(k => ({
  id: k.id,
  header: () => k.urut
    ? h(UButtonC, {
        label: k.label,
        variant: 'link',
        color: 'neutral',
        class: '-mx-1 px-1 text-xs font-semibold uppercase tracking-wide text-muted hover:text-default',
        trailingIcon: urut.value.kolom === k.urut ? (urut.value.naik ? 'i-lucide-arrow-up' : 'i-lucide-arrow-down') : undefined,
        onClick: () => urutkan(k.urut!),
      })
    : k.label,
})))
/** Below 1536px the floor rides under the table and the account under the DP, so
 *  every column of the old table still fits without a sideways scroll. */
const lebar = useMediaQuery('(min-width: 1536px)')
/** The day-of plan is drawn whole on a desktop. */
const desktopDenah = useMediaQuery('(min-width: 1024px)')
const kolomTampil = computed(() => ({ lantai: lebar.value, rekening: lebar.value }))
/** "29 Sep" — the old table's date, without the weekday so the column stays narrow. */
const tglTabel = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
const kelasBaris = (r: Reservasi) => (telat(r) ? 'bg-warning/15 hover:bg-warning/20' : segera(r) ? 'bg-primary-50' : '')

// --- follow up and no-show (`:7577-7622`) ---------------------------------------

const sheetFU = ref(false)
const teksFU = ref('')

/**
 * Follow up = a message to the guest (owner request, Nov 2026): a sheet with the
 * prefilled, editable text, to copy or to open straight in the guest's chat.
 * Nothing is asked afterwards — the crew no longer logs the guest's reply.
 */
function followUp(r: Reservasi) {
  aksiId.value = r.id
  sheetAksi.value = false
  teksFU.value = `Halo Kak ${r.name} 👋

Kami dari *Laksamana Muda* ingin mengonfirmasi reservasi Anda hari ini:
📅 ${tglPanjang(r.date)}
🕗 Jam ${r.time} WIB
👥 ${r.pax} pax${r.table
  ? `
🪑 ${r.table}`
  : ''}

Apakah Kakak jadi hadir? Ditunggu kedatangannya ya ⚓

_Sail to Good Taste, Stay for the Vibes_`
  sheetFU.value = true
}
const fuAdaNomor = computed(() => normPhone(aksi.value?.phone ?? '').length >= 8)
async function kirimFU() {
  if (!aksi.value) return
  await waKirim(aksi.value.phone, teksFU.value)
  sheetFU.value = false
}
async function salinFU() {
  const ok = await waSalin(teksFU.value)
  toast.add({ title: ok ? 'Pesan follow up disalin' : 'Gagal menyalin — salin manual dari kotak pesan', color: ok ? 'success' : 'error' })
}

const sheetNoShow = ref(false)
function bukaNoShow(r: Reservasi) {
  aksiId.value = r.id
  sheetAksi.value = false
  sheetNoShow.value = true
}
async function simpanNoShow() {
  const r = baris(aksiId.value)
  sheetNoShow.value = false
  if (!r) return
  const ok = await patch(r, { status: 'No-show' }, 'Ditandai no-show')
  if (ok) await catat(`${r.name} (${tglPendek(r.date)} ${r.time}, ${r.pax} pax)`, r.id, 'No-show')
}

/** CSV of the rows on screen (old `exportCSV`), built in the browser (G-08, K-05). */
function eksporCSV() {
  const sel = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const head = ['Tanggal', 'Jam', 'Nama', 'HP', 'Pax', 'Meja', 'Jenis', 'Status', 'DP', 'Nominal DP', 'Rekening', 'PIC', 'Catatan']
  const rows = terurut.value.map(r => [r.date, r.time, r.name, r.phone, r.pax, r.table, r.category, r.status, r.dpStatus, dpTotal(r) || r.dpAmount || 0, rekeningDp(r).join(' / '), r.picName, r.notes])
  const csv = [head, ...rows].map(x => x.map(sel).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
  a.download = `reservasi-${hariIni()}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

// --- the calendar (`:5573-5630`) ------------------------------------------------

/** "2026-09" -> "2026-09-30". Month arithmetic goes through Date because
 *  new Date('2026-02-30') silently rolls into March. */
function jumlahHariBulan(ym: string): string {
  const [y, m] = ym.split('-').map(Number)
  return `${ym}-${String(new Date(y!, m!, 0).getDate()).padStart(2, '0')}`
}

const bulan = ref(hariIni().slice(0, 7))

/** Left/right a month, without the Date rollover trap. */
function geserBulan(n: number) {
  const [y, m] = bulan.value.split('-').map(Number)
  const d = new Date(y!, m! - 1 + n, 1)
  bulan.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const labelBulan = computed(() => new Date(`${bulan.value}-01T00:00:00`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }))

/** Reservations grouped by date, with the calendar's own status legend. Cancelled
 *  rows are left out when no status is chosen — the same as the table. */
const kalenderPerTanggal = computed(() => {
  const map = new Map<string, Reservasi[]>()
  for (const r of saringan.value) {
    if (!r.date) continue
    if (filter.status !== SEMUA) {
      if (normStatus(r.status) !== filter.status) continue
    }
    else if (normStatus(r.status) === 'Cancelled') continue
    const list = map.get(r.date) ?? []
    list.push(r)
    map.set(r.date, list)
  }
  for (const list of map.values()) list.sort((a, b) => (a.time || '').localeCompare(b.time || ''))
  return map
})

const kalenderDibatalkan = computed(() => (filter.status !== SEMUA ? 0 : saringan.value.filter(r => normStatus(r.status) === 'Cancelled').length))

/** The month's cells, Monday first, with the leading and trailing days of the
 *  neighbouring months greyed out (`:5578-5581`, `:5624-5628`). */
const selBulan = computed(() => {
  const [y, m] = bulan.value.split('-').map(Number)
  // `m` is 1-based ("09"); Date months are 0-based — `new Date(y, m, 1)` would
  // draw October with September numbers, and no chip would ever match.
  const pertama = new Date(y!, m! - 1, 1)
  const mundur = (pertama.getDay() + 6) % 7 // Monday is the first column
  const jumlah = new Date(y!, m!, 0).getDate()
  const sel: { tgl: string, num: number, dalam: boolean, list: Reservasi[] }[] = []
  const tambah = (t: Date, dalam: boolean) => {
    const tgl = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
    sel.push({ tgl, num: t.getDate(), dalam, list: kalenderPerTanggal.value.get(tgl) ?? [] })
  }
  for (let i = mundur; i > 0; i--) {
    const d = new Date(y!, m! - 1, 0)
    d.setDate(d.getDate() - i + 1)
    tambah(d, false)
  }
  for (let d = 1; d <= jumlah; d++) tambah(new Date(y!, m! - 1, d), true)
  const sisa = (7 - (sel.length % 7)) % 7
  for (let d = 1; d <= sisa; d++) tambah(new Date(y!, m!, d), false)
  return sel
})

const paxHari = (list: Reservasi[]) => list.filter(r => normStatus(r.status) !== 'No-show').reduce((a, r) => a + (Number(r.pax) || 0), 0)

/** A click on a day switches to Daily for that date AND moves the map's date, so
 *  the map does not stay on the previous day (`:5608-5611`). */
function pilihTanggal(tgl: string) {
  filter.mode = 'day'
  filter.date = tgl
  tglDenah.value = tgl
  tab.value = 'list'
}

const DOW = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

// --- the day-of map, its quick actions, and the poll (`:2045-2242`, `:3089-3156`) ---

const { data: dineEstMin } = useSection<number>('dineEstMin')
const { data: clashLeadMin } = useSection<number>('clashLeadMin')

/** The master bits the seat rules need — never the 180/10 default by accident. */
const masterKunci = computed(() => ({
  ...master.value,
  dineEstMin: Number(dineEstMin.value) > 0 ? Number(dineEstMin.value) : undefined,
  clashLeadMin: Number(clashLeadMin.value) > 0 ? Number(clashLeadMin.value) : undefined,
}))
const dineEst = computed(() => (Number(dineEstMin.value) > 0 ? Number(dineEstMin.value) : 180))

const hariIniMap = computed(() => tglDenah.value === hariIni())
const layerMap = ref<1 | 2>(1)
const kunciL1 = computed(() => dayTypeLayout(master.value, tglDenah.value))
const kunciL2 = computed(() => dayTypeLayout2(master.value, tglDenah.value))
const denahTerpilih = computed(() => getLayout(master.value, layerMap.value === 2 ? kunciL2.value : kunciL1.value))

/**
 * A filter that hides part of the rows must not be used to add guests or move
 * tables. The two search boxes are not such a filter (owner, Dec 2026: "klik
 * denahnya malah ga bisa ditekan"): the map keeps every booking and only lights
 * up the matches, so its tables stay clickable.
 */
const saringBerlaku = computed(() => !!(filter.fromHour || filter.toHour || saringAktif(filter.status) || saringAktif(filter.category)
  || saringAktif(filter.lantai) || saringAktif(filter.kursi) || saringAktif(filter.dp) || saringAktif(filter.pic) || saringAktif(filter.ctype) || filter.mode !== 'day'))
const reservasiDenah = computed(() => saringBerlaku.value ? dayList.value : semuaHari.value ?? [])

/**
 * The search boxes on the map tab (owner, Nov 2026): the tables of the matching
 * guests (name / phone) or a matching table number light up, the rest dim.
 * null = no search, so the map draws as usual. The same tables keep the same
 * array: a data refresh must not jump floors or scroll the map again.
 */
const sorotDenah = computed<string[] | null>((lama) => {
  const kata = [cariLower.value, filter.q.trim().toLowerCase()].filter(Boolean)
  if (!kata.length) return null
  const ids = new Set<string>()
  for (const r of reservasiDenah.value) {
    if (['Cancelled', 'No-show'].includes(normStatus(r.status))) continue
    if (kata.every(q => String(r.name ?? '').toLowerCase().includes(q) || String(r.phone ?? '').includes(q))) tablesOf(r).forEach(t => ids.add(t))
  }
  for (const k of [kunciL1.value, kunciL2.value]) {
    for (const t of getLayout(master.value, k)?.tables ?? []) {
      if (kata.every(q => String(t.id).toLowerCase() === q)) ids.add(String(t.id))
    }
  }
  const baru = [...ids]
  return lama && lama.join() === baru.join() ? lama : baru
})

/** Jump to the floor that holds the match when the current one has none. */
watch(sorotDenah, (ids) => {
  if (!ids?.length || tab.value !== 'map') return
  const di = (lt: 1 | 2) => new Set((getLayout(master.value, lt === 2 ? kunciL2.value : kunciL1.value)?.tables ?? []).map(t => String(t.id)))
  if (ids.some(id => di(layerMap.value).has(id))) return
  const lain: 1 | 2 = layerMap.value === 1 ? 2 : 1
  if (ids.some(id => di(lain).has(id))) layerMap.value = lain
})
/**
 * The plan for MOVING a booking follows that booking's own date, not the date
 * the map is showing (old b11b48a, 22 Oct 2026): a Wednesday booking opened from
 * the list while the map shows Saturday must pick from Wednesday's plan.
 */
/**
 * Its floor is picked inside the move sheet (owner request, Nov 2026: a guest
 * can move between Lantai 1 and Lantai 2), and the plan is the one in force on
 * that date — a plan edited for that date only wins (dayTypeLayoutLt).
 */
const lantaiPindah = ref<1 | 2>(1)
const denahPindah = computed(() => {
  const d = aksi.value?.date || tglDenah.value
  return getLayout(master.value, lantaiPindah.value === 2 ? dayTypeLayout2(master.value, d) : dayTypeLayout(master.value, d))
})
const namaDenahPindah = computed(() => {
  const d = aksi.value?.date || tglDenah.value
  return layoutName(master.value, lantaiPindah.value === 2 ? dayTypeLayout2(master.value, d) : dayTypeLayout(master.value, d))
})
const namaDenah = computed(() => layoutName(master.value, layerMap.value === 2 ? kunciL2.value : kunciL1.value))

/** What is really taken now, and what is merely booked later (`:2129-2183`). */
const petaHari = computed(() => harihOccupancy(semuaHari.value ?? [], { date: tglDenah.value, hariIni: hariIniMap.value, dineEst: dineEst.value }))
/** A row's own version is its `updatedAt` (the list sends no meta.version). */
const versiBaris = (r: Reservasi) => r.updatedAt
const baris = (id: string) => (semuaHari.value ?? []).find(r => r.id === id) ?? null

/** Every write from the map is a shallow merge of one row, with that row's version. */
const sedangSimpan = ref(false)
const { mulai: mulaiProses } = useProses()

/** What the "Memproses…" pill says while a row write runs, read from what is being written. */
function teksProses(r: Reservasi, f: Partial<Reservasi>): string {
  if (f.status === 'Datang' || f.arrivals) return `Mencatat kedatangan ${r.name}`
  if (f.status) return `Mengubah status ${r.name} jadi ${f.status}`
  if (f.leftAt) return `Menandai ${r.name} selesai`
  if (f.table !== undefined) {
    const lama = tablesOf(r)
    const baru = String(f.table).split(',').map(s => s.trim()).filter(Boolean)
    return baru.length > lama.length && lama.every(m => baru.includes(m))
      ? `Menambah meja ${r.name} → ${f.table}`
      : `Memindah meja ${r.name} → ${f.table}`
  }
  if (f.sharing !== undefined) return f.sharing ? `Menjadikan meja ${r.name} sharing` : `Membatalkan sharing ${r.name}`
  if (f.followups) return `Menyimpan catatan follow up ${r.name}`
  return `Menyimpan perubahan ${r.name}`
}

async function patch(r: Reservasi, fields: Partial<Reservasi>, pesan: string) {
  sedangSimpan.value = true
  const selesaiProses = mulaiProses(teksProses(r, fields))
  try {
    await patchReservation(r.id, { ...fields, updatedAt: Date.now() }, versiBaris(r))
    await muatUlang()
    toast.add({ title: pesan, color: 'success' })
    return true
  }
  catch (e) {
    if (!(await tanganiKonflik(e, muatUlang))) toast.add({ title: apiErrorMessage(e), color: 'error' })
    return false
  }
  finally {
    selesaiProses()
    sedangSimpan.value = false
  }
}

// --- quick actions on one booking (`:6432-6465`) --------------------------------

const aksiId = ref('')
const sheetAksi = ref(false)
const sheetTambahDp = ref(false)
const sheetHapus = ref(false)
const sheetEditCepat = ref(false)
const sheetKirimWa = ref(false)
const aksi = computed(() => baris(aksiId.value))
const aksiDuduk = computed(() => !!aksi.value && isSeated(aksi.value))
/** Whole-history guest profile of the open booking, for the "Tipe tamu" row (old `customerProfile`). */
const aksiProfil = computed(() => (aksi.value ? profilBaris(aksi.value.phone) : null))

/** Past the arrival time and not here yet — the shortcut to a follow-up message. */
const aksiTelat = computed(() => {
  const r = aksi.value
  if (!r || !['Pending', 'Confirmed'].includes(normStatus(r.status))) return false
  return new Date(`${r.date}T${(r.time || '00:00')}:00`).getTime() < Date.now()
})

/** Free seats on one of this booking's tables — the old `sisaMeja` (`:6449`). */
const sisaMejaAksi = computed(() => {
  const r = aksi.value
  if (!r) return null
  let terbaik: { id: string, sisa: number } | null = null
  for (const id of tablesOf(r)) {
    const me = cariMeja(master.value, id)
    if (!me) continue
    const terisi = (petaHari.value.occ.get(id) ?? []).reduce((a, x) => a + (Number(x.pax) || 0), 0)
    const sisa = Math.max(0, capMax(me.t.cap) - terisi)
    if (sisa > 0 && (!terbaik || sisa > terbaik.sisa)) terbaik = { id, sisa }
  }
  return terbaik
})

/** The table the booking was opened FROM on the map ('' from the list). */
const aksiMeja = ref('')

function bukaAksi(r: Reservasi, meja = '') {
  aksiId.value = r.id
  aksiMeja.value = meja
  sheetAksi.value = true
}

/**
 * A seated party on several tables can leave one table at a time (owner, Dec
 * 2026: an event spread over 20 tables frees them as the guests thin out). The
 * table is dropped from the booking; the party stays seated on the rest. The
 * last table is never dropped this way — that is the whole booking's "Selesai".
 */
const mejaSelesaiAksi = computed(() => {
  const r = aksi.value
  if (!r || !aksiDuduk.value) return []
  const ts = tablesOf(r)
  if (ts.length < 2) return []
  // The table the crew clicked comes first.
  return aksiMeja.value && ts.includes(aksiMeja.value) ? [aksiMeja.value, ...ts.filter(t => t !== aksiMeja.value)] : ts
})

async function selesaiSatuMeja(r: Reservasi, meja: string) {
  const sisa = tablesOf(r).filter(t => t !== meja)
  if (!sisa.length) return
  sheetAksi.value = false
  const ok = await patch(r, { table: sisa.join(', ') }, `Meja ${meja} selesai — ${r.name} masih di ${sisa.length > 3 ? `${sisa.length} meja lain` : `meja ${sisa.join(', ')}`}`)
  if (ok) await catat(`${r.name}: meja ${meja} selesai, sisa ${sisa.join(', ')}`, r.id, 'Kurangi Meja')
}

/** The trash icon in a table row: the same confirm sheet as the detail's Hapus button. */
function bukaHapus(r: Reservasi) {
  aksiId.value = r.id
  sheetHapus.value = true
}

/** Arrival waves. The upper bound sits ABOVE the whole venue (453 seats) on
 *  purpose: a number that high is never a big party, it is a mistyped phone
 *  number — and once it got through, the "pax datang" card read 81 billion (`:7448-7465`). */
const MAKS_PAX_GELOMBANG = 500
const sheetDatang = ref(false)
const datangPertama = ref(true)
const paxDatangBaru = ref(1)

function bukaDatang(r: Reservasi, pertama: boolean) {
  aksiId.value = r.id
  sheetAksi.value = false
  datangPertama.value = pertama
  paxDatangBaru.value = Math.max(1, remainingPax(r) || 1)
  sheetDatang.value = true
}

async function simpanDatang() {
  const target = baris(aksiId.value)
  if (!target) return
  const n = Number(paxDatangBaru.value) || 0
  if (n < 1) {
    toast.add({ title: 'Jumlah orang yang masuk minimal 1', color: 'error' })
    return
  }
  if (n > MAKS_PAX_GELOMBANG) {
    toast.add({
      title: String(n).length >= 8
        ? `${n} bukan jumlah orang — sepertinya nomor HP yang tertempel di kotak ini.`
        : `Jumlah orang maksimal ${MAKS_PAX_GELOMBANG} per catatan.`,
      color: 'error',
    })
    return
  }
  const now = Date.now()
  // A guest who had already gone home and is marked as arriving again is a NEW
  // visit: the new wave used to be stacked onto the old notes (so "5/4") and the
  // old leftAt was kept because the status was already "Datang" — the table then
  // read as free while the guest was sitting there (26 September 2026).
  const kunjunganBaru = !!target.leftAt
  const gelombang = kunjunganBaru ? [] : [...(target.arrivals ?? [])]
  const total = gelombang.reduce((a, x) => a + (Number(x.pax) || 0), 0) + n
  if (total > Number(target.pax || 0)
    && !window.confirm(`Total tamu yang masuk jadi ${total} orang, lebih banyak dari booking (${target.pax} pax).\nTetap catat?`)) {
    return
  }
  gelombang.push({ ts: now, pax: n, by: namaSaya.value })
  sheetDatang.value = false
  const sisa = Math.max(0, (Number(target.pax) || 0) - total)
  const ok = await patch(target, {
    arrivals: gelombang,
    actualPax: total,
    status: 'Datang',
    leftAt: 0,
    checkinAt: kunjunganBaru ? now : (target.checkinAt || now),
    datangDiasumsikan: kunjunganBaru ? 0 : target.datangDiasumsikan,
  }, `${target.name}: ${total}/${target.pax} pax masuk${sisa ? ` — sisa ${sisa} masih ditunggu` : ' — rombongan lengkap'}`)
  if (ok) await catat(`${target.name}, ${n} pax masuk (total ${total}/${target.pax})`, target.id, datangPertama.value ? 'Datang' : 'Datang Susulan')
}

/** Who "Tandai semua pulang" closes (old pulangSemua): seated guests, and Confirmed
 *  bookings whose time has passed. A later booking must keep its table. */
const calonPulang = computed(() => dayList.value.filter((r) => {
  if (r.leftAt) return false
  const st = normStatus(r.status)
  return st === 'Datang' || (st === 'Confirmed' && !!r.time && milisBooking(r) <= sekarang.value)
}))

async function pulangSemua() {
  if (!bolehEdit.value || sedangSimpan.value) return
  sekarang.value = Date.now() // judge "time has passed" at the click, not at the last tick
  const target = calonPulang.value
  if (!target.length) return
  const belum = target.filter(r => normStatus(r.status) === 'Confirmed').length
  const catatanBelum = belum ? `\n${belum} di antaranya belum ditandai datang, jadi akan dicatat datang penuh.` : ''
  if (!window.confirm(`Tandai pulang ${target.length} reservasi pada ${tglPanjangLama(tglDenah.value)} yang sesuai filter?${catatanBelum}`)) return

  sedangSimpan.value = true
  const berhenti = mulaiProses('Tandai semua pulang')
  const waktu = Date.now()
  let berhasil = 0
  let galat = ''
  try {
    for (const r of target) {
      let fields: Partial<Reservasi>
      if (normStatus(r.status) === 'Confirmed') {
        // Never marked in: the full party, flagged as assumed. checkinAt stays
        // empty, so no made-up seating duration or lateness reaches Analitik.
        const arrivals = r.arrivals?.length ? r.arrivals : [{ ts: waktu, pax: Number(r.pax) || 0, by: namaSaya.value }]
        fields = {
          status: 'Datang', arrivals, actualPax: arrivals.reduce((a, x) => a + (Number(x.pax) || 0), 0),
          datangDiasumsikan: 1, leftAt: waktu,
        }
      }
      else {
        fields = { checkinAt: r.checkinAt || (r.datangDiasumsikan ? 0 : waktu), leftAt: waktu }
      }
      try {
        await patchReservation(r.id, { ...fields, updatedAt: waktu }, versiBaris(r))
        berhasil++
        await catat(r.name, r.id, 'Selesai Duduk')
      }
      catch (e) {
        galat ||= apiErrorMessage(e)
      }
    }
    await muatUlang()
    const gagal = target.length - berhasil
    toast.add({
      title: `Tandai pulang: ${berhasil} berhasil${gagal ? `, ${gagal} gagal` : ''}`,
      description: galat || undefined,
      color: gagal ? 'warning' : 'success',
    })
  }
  finally {
    berhenti()
    sedangSimpan.value = false
  }
}

async function selesai(r: Reservasi) {
  if (normStatus(r.status) !== 'Datang') {
    toast.add({ title: 'Hanya tamu yang sudah datang bisa ditandai selesai', color: 'error' })
    return
  }
  sheetAksi.value = false
  const durasi = r.checkinAt ? Math.round((Date.now() - r.checkinAt) / 60000) : null
  const ok = await patch(r, { checkinAt: r.checkinAt || Date.now(), leftAt: Date.now() },
    `${r.name} selesai${durasi != null ? ` — duduk ${fmtMenit(durasi)}` : ''}, meja bebas`)
  if (ok) await catat(`${r.name}${durasi != null ? `, duduk ${fmtMenit(durasi)}` : ''}`, r.id, 'Selesai Duduk')
}

async function toggleSharing(r: Reservasi) {
  const berikut = !r.sharing
  sheetAksi.value = false
  const ok = await patch(r, { sharing: berikut }, berikut ? 'Meja dijadikan sharing' : 'Sharing dibatalkan')
  if (ok) await catat(`${r.name}, meja ${r.table || '-'}`, r.id, berikut ? 'Set Sharing' : 'Batal Sharing')
}

/** Back to the table the guest was moved off, once it is free (`:6446`). */
async function kembaliKeAsli(r: Reservasi) {
  const asal = r.tableAsli || ''
  if (!asal) return
  sheetAksi.value = false
  const bentrok = petaHari.value.occ.get(asal)?.[0]
  if (bentrok) {
    toast.add({ title: `Meja ${asal} masih dipakai ${bentrok.name}`, color: 'error' })
    return
  }
  const ok = await patch(r, { table: asal, tableAsli: '' }, `Kembali ke meja ${asal}`)
  if (ok) await catat(`${r.name} dikembalikan ke meja ${asal}`, r.id, 'Kembali ke Meja Asli')
}

const sheetBatal = ref(false)
const alasanBatal = ref('')

function bukaBatal(r: Reservasi) {
  aksiId.value = r.id
  sheetAksi.value = false
  alasanBatal.value = ''
  sheetBatal.value = true
}

async function simpanBatal() {
  const r = baris(aksiId.value)
  if (!r) return
  sheetBatal.value = false
  const ok = await patch(r, { status: 'Cancelled', cancelReason: alasanBatal.value.trim() }, `${r.name} dibatalkan — meja kembali tersedia`)
  if (ok) await catat(`${r.name} dibatalkan${alasanBatal.value ? `: ${alasanBatal.value}` : ''}`, r.id, 'Batalkan Reservasi')
}

/** Back to a not-arrived status: the old `changeStatus` to Pending/Confirmed
 *  first strips the whole sitting trace (`bersihkanKunjungan`), and asks first
 *  when the guest is seated or any arrival trace would be erased. */
async function ubahStatus(r: Reservasi, ns: 'Pending' | 'Confirmed') {
  if (!r || r.status === ns) return
  const masuk = (r.arrivals ?? []).reduce((a, x) => a + (Number(x.pax) || 0), 0)
  const duduk = r.status === 'Datang' && !r.leftAt
  const hapusJejak = !!(r.checkinAt || masuk > 0 || r.leftAt)
  if ((duduk || hapusJejak) && !window.confirm(
    `Ubah status ${r.name} jadi ${ns}?`
    + (duduk ? ` Tamu ini sedang duduk di meja ${r.table || '-'}. Sesudah diubah, mejanya tampil kosong di denah.` : '')
    + (hapusJejak ? ` Catatan kedatangan (${masuk} pax) akan dihapus dari reservasi ini.` : ''),
  )) return
  sheetAksi.value = false
  const ok = await patch(r, {
    status: ns,
    arrivals: [],
    actualPax: null,
    checkinAt: null,
    leftAt: 0,
    datangDiasumsikan: 0,
  }, `${r.name} diubah jadi ${ns}`)
  if (ok) await catat(`${r.name} → ${ns}`, r.id, 'Ubah Status')
}

/** Audit is appended by the server for reservation writes; these lines are for
 *  the actions the row itself does not record. */
async function catat(detail: string, res: string | undefined, action: string) {
  try {
    await postAudit({ action, detail, res })
  }
  catch {
    // The action itself already succeeded; a missing audit line must not be
    // reported as a failure of the write.
  }
}

// --- moving or adding a table (`:6805-6823`) -----------------------------------

const sheetPindah = ref(false)
const pindahSels = ref<string[]>([])
/** Approval lasts one opening of the picker only — it is not kept. */
const dipaksaPindah = ref<string[]>([])
const tanyaPindah = ref<{ meja: string, pesan: string, kunci: boolean } | null>(null)

/** "Atur meja": one picker to move, add or drop tables (owner, Nov 2026). */
function bukaPindah(r: Reservasi) {
  aksiId.value = r.id
  sheetAksi.value = false
  // Both modes start with the booking's own tables picked (owner, Nov 2026):
  // click one to drop it (cancel one table), click a free one to add it.
  pindahSels.value = tablesOf(r)
  dipaksaPindah.value = []
  // Start on the floor of the booking's own table; else the floor the map shows.
  const lt = tablesOf(r).map(id => petaLantai.value.get(id)).find(Boolean)
  lantaiPindah.value = lt === 2 ? 2 : lt === 1 ? 1 : layerMap.value
  sheetPindah.value = true
  // The plan may have been edited for this date since the page loaded: pull the
  // latest before the crew picks, so the move follows the newest tables.
  segarkanDenah()
}

function onTumpangPindah(p: { meja: string, pesan: string, kunci: boolean }) {
  if (p.kunci) {
    toast.add({ title: p.pesan, color: 'error' })
    return
  }
  tanyaPindah.value = p
}

function closePindah() {
  sheetPindah.value = false
  tanyaPindah.value = null
}

function izinkanPindah() {
  const m = tanyaPindah.value?.meja
  tanyaPindah.value = null
  if (m && !dipaksaPindah.value.includes(m)) dipaksaPindah.value = [...dipaksaPindah.value, m]
  if (m) pilihPindah(m)
}

function pilihPindah(mejaId: string) {
  pindahSels.value = pindahSels.value.includes(mejaId)
    ? pindahSels.value.filter(m => m !== mejaId)
    : [...pindahSels.value, mejaId]
}

async function simpanPindah() {
  const r = baris(aksiId.value)
  if (!r || !pindahSels.value.length) return
  const meja = pindahSels.value.join(', ')
  // The crew's approval travels with the row and covers exactly this table,
  // date and time (F6).
  const izin = dipaksaPindah.value.length
    ? buatIzinTumpang(meja, r.date, normTime(r.time), null, namaSaya.value)
    : (r.izinTumpang ?? null)
  sheetPindah.value = false
  const ok = await patch(r, { table: meja, izinTumpang: izin }, `Meja ${r.name} → ${meja}`)
  // The audit word follows what actually changed: only added, only dropped, or a move.
  const lama = tablesOf(r)
  const tambah = pindahSels.value.filter(m => !lama.includes(m)).length
  const lepas = lama.filter(m => !pindahSels.value.includes(m)).length
  const jenis = tambah && !lepas ? 'Tambah Meja' : lepas && !tambah ? 'Kurangi Meja' : 'Pindah Meja'
  if (ok) await catat(`${r.name}: meja ${r.table || '-'} → ${meja}`, r.id, jenis)
}

// --- walk-in at a free table (`:1944-1975`) -------------------------------------

const sheetWalkin = ref(false)
const walkinInit = reactive({ meja: '', sharing: false, pax: 0 })
/**
 * The walk-in form (old walkInSeat). `sharing` + `pax` come prefilled when a guest
 * is added to a sharing table; otherwise the head count starts empty and must be
 * typed (owner request, Nov 2026).
 */
function bukaWalkin(mejaId: string, sharing = false, pax = 0) {
  if (!bolehEdit.value) {
    toast.add({ title: 'Anda tidak punya akses menambah reservasi.', color: 'error' })
    return
  }
  if (saringBerlaku.value) return
  Object.assign(walkinInit, { meja: mejaId, sharing, pax: Number(pax) > 0 ? Number(pax) : 0 })
  sheetWalkin.value = true
}

// --- clicking a table on the day-of map (old seatEmptyClick, :6695-6846) ---------------

/** The booking waiting for a table — the same one the map, the form ribbon and the note name. */
const berikutDi = (meja: string) => bookingBerikut(semuaHari.value ?? [], meja, { date: tglDenah.value, hariIni: hariIniMap.value, dineEst: dineEst.value })
const sisaWaktu = (m: number) => (m > 0 ? `${fmtMenit(m)} lagi` : `jamnya sudah lewat ${fmtMenit(-m)}`)
/** "19:00", or "02:10 (27 Sep)" when the booking is on another day than the map. */

/**
 * A free table booked for LATER: two ways out, not one yes/no question (old
 * pilihMejaDipesan, 26 Sep 2026: "pilihan, masukin tamu walk-in baru atau buka
 * detail reservasi di jam terdekat"). Before, the only way from this table was a
 * walk-in, and a booker who arrived early had to be looked up in the list first.
 */
const sheetDipesan = ref(false)
const mejaDipesan = ref<{ meja: string, res: Reservasi, lain: number, menit: number } | null>(null)

function onMejaDipesan(p: { meja: string, res: Reservasi, lain: number }) {
  const nx = berikutDi(p.meja)
  const res = nx?.res ?? p.res
  mejaDipesan.value = { meja: p.meja, res, lain: nx?.lain ?? p.lain, menit: nx?.menit ?? menitMenuju(res) }
  sheetDipesan.value = true
}

function bukaPemesan(resId: string) {
  const r = baris(resId)
  sheetDipesan.value = false
  if (r) bukaAksi(r)
}

function walkinDariDipesan(meja: string) {
  sheetDipesan.value = false
  if (meja) lanjutWalkin(meja)
}

/**
 * The real walk-in path (old lanjutWalkIn) — straight from a free table, and from
 * "Walk-in baru" above. The H-1h guard stays HERE: the choice can sit open for
 * minutes and the time can slip into the lock window before the button is pressed.
 */
function lanjutWalkin(meja: string) {
  if (!bolehEdit.value) {
    toast.add({ title: 'Anda tidak punya akses menambah reservasi.', color: 'error' })
    return
  }
  if (saringBerlaku.value) return
  const nx = berikutDi(meja)
  if (nx && mepetKah(nx.menit)) {
    toast.add({ title: `Meja ${meja} terkunci — ${nx.res.name} ${tglPendek(nx.res.date)} jam ${nx.res.time} (${sisaWaktu(nx.menit)})`, color: 'error' })
    return
  }
  bukaWalkin(meja)
}

/** A sharing table: its parties, and adding one more (old sharingTableAction, :7031-7063). */
const sheetSharing = ref(false)
const mejaSharing = ref('')
const partaiSharing = computed(() => mejaSharing.value
  ? partiesAt(occupiedMap(reservasiDenah.value, { date: tglDenah.value, realita: hariIniMap.value, dineEst: dineEst.value }), mejaSharing.value)
  : [])

function onMejaSharing(meja: string) {
  mejaSharing.value = meja
  if (!partaiSharing.value.length) {
    if (!saringBerlaku.value) bukaWalkin(meja, true)
    return
  }
  sheetSharing.value = true
}

function kelolaPartai(r: Reservasi) {
  sheetSharing.value = false
  bukaAksi(r)
}

function tambahKeSharing(meja: string, sisa: number) {
  sheetSharing.value = false
  bukaWalkin(meja, true, sisa || 1)
}

// --- the plan for one date ---------------------------------------------------------

// Editing the plan (template per date, editor) lives in /reservasi/denah now —
// the dashboard only reads it (owner request, Nov 2026).
const jejakPlan = computed(() => jejakDenah(getLayout(master.value, layerMap.value === 2 ? kunciL2.value : kunciL1.value)))

// --- WA coordination (`:7640-7712`, `:7762-7770`) --------------------------------

const sheetWA = ref(false)
const coordDari = ref(SEMUA)
const coordSampai = ref(SEMUA)

/** 30-minute steps, the old dropdown's granularity (`:4033-4036`). */
const opsiJam = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)
const jamOpsi = [{ value: SEMUA, label: 'Semua jam' }, ...opsiJam.map(j => ({ value: j, label: j }))]

const menitDari = (jam?: string) => {
  const [h, m] = String(jam || '00:00').split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

/** The day, minus cancelled and no-show, minus the chosen shift (`:7645-7656`).
 *  `semua` is the same list the map draws, so what is coordinated is what is seen. */
const daftarKoord = computed(() => {
  const lo = saringAktif(coordDari.value) ? menitDari(coordDari.value) : null
  const hi = saringAktif(coordSampai.value) ? menitDari(coordSampai.value) : null
  return (semuaHari.value ?? [])
    .filter(r => r.date === tglDenah.value && !['Cancelled', 'No-show'].includes(normStatus(r.status)))
    .filter((r) => {
      const t = menitDari(r.time)
      return (lo === null || t >= lo) && (hi === null || t <= hi)
    })
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''))
})

const labelRentang = computed(() => {
  if (!saringAktif(coordDari.value) && !saringAktif(coordSampai.value)) return ''
  if (saringAktif(coordDari.value) && saringAktif(coordSampai.value)) return `Jam ${coordDari.value}–${coordSampai.value}`
  return saringAktif(coordDari.value) ? `Jam ${coordDari.value} ke atas` : `Sampai jam ${coordSampai.value}`
})

const GARIS = '─────────────────'
const mejaTeks = (r: Reservasi) => (r.table && String(r.table).trim() ? String(r.table).trim() : 'belum diatur')

/**
 * One guest per LINE, not a three-line block, so a broadcast is not full of
 * gaps; the totals sit at the TOP, not below (`:7669-7671`).
 */
const teksKoordinasi = computed(() => {
  const list = daftarKoord.value
  const pax = list.reduce((a, r) => a + (Number(r.pax) || 0), 0)
  const meja = list.reduce((a, r) => a + tablesOf(r).length, 0)
  const baris = list.map((r, i) => {
    const dp = r.dpStatus === 'Sudah' && Number(r.dpAmount) > 0 ? `💰${fmtRupiah(Number(r.dpAmount))}` : '⭕ Belum DP'
    return `${i + 1}. *${(r.name || '-').toUpperCase()}* · ${r.time || '-'} · 🪑${mejaTeks(r)} · 👥${Number(r.pax) || 0} · ${dp}`
  })
  return [
    '⚓ *KOORDINASI KEDATANGAN*',
    `Laksamana Muda · ${tglPanjangLama(tglDenah.value)}${labelRentang.value ? ` · ${labelRentang.value}` : ''}`,
    `👥 Total: ${pax} pax · 📋 ${list.length} reservasi · 🪑 ${meja} meja`,
    GARIS,
    baris.length ? baris.join('\n') : '_(tidak ada reservasi)_',
  ].join('\n')
})

const teksKasir = computed(() => {
  const list = daftarKoord.value
  const bayar = list.filter(r => r.dpStatus === 'Sudah' && Number(r.dpAmount) > 0)
  const totalDP = bayar.reduce((a, r) => a + (Number(r.dpAmount) || 0), 0)
  const pax = list.reduce((a, r) => a + (Number(r.pax) || 0), 0)
  const baris = list.map((r, i) => {
    const dp = r.dpStatus === 'Sudah' && Number(r.dpAmount) > 0
      ? `💳 ${fmtRupiah(Number(r.dpAmount))}${dpMethodPendek(r) !== '-' ? ` (${dpMethodPendek(r)})` : ''}`
      : '⭕ Belum DP'
    return `${i + 1}. *${(r.name || '-').toUpperCase()}* · ${r.time || '-'} · 🪑${mejaTeks(r)} · 👥${Number(r.pax) || 0} · ${dp}`
  })
  return [
    '💰 *REKAP DP — KASIR*',
    `⚓ Laksamana Muda · ${tglPanjangLama(tglDenah.value)}${labelRentang.value ? ` · ${labelRentang.value}` : ''}`,
    `💰 Total DP: *${fmtRupiah(totalDP)}*  ·  ✅ ${bayar.length}  ⭕ ${list.length - bayar.length}  ·  👥 ${pax} pax (${list.length})`,
    GARIS,
    baris.length ? baris.join('\n') : '_(tidak ada reservasi)_',
  ].join('\n')
})

/** "Transfer UOB BRI" reads as "UOB BRI" in a 1-line message (`:7636-7639`). */
const dpMethodPendek = (r: Reservasi) =>
  (r.dpStatus !== 'Sudah' || !r.dpMethod ? '-' : bankDariMetode(r.dpMethod))

/** The two recaps, always drawn — like the old screen, which hard-coded both cards.
 *  They used to hang off `master.waTargets`, so an empty list left the sheet with no recap at all. */
const kartuKoord = computed(() => [
  { id: 'koord', nama: 'Grup Koordinasi', ket: 'Fokus seating dan jumlah tamu, untuk tim floor/host.', teks: teksKoordinasi.value },
  { id: 'kasir', nama: 'Grup Kasir', ket: 'Fokus DP dan metode bayar, total DP otomatis dijumlah.', teks: teksKasir.value },
])

async function kirimKoord(t: { nama: string, teks: string }) {
  sedangSimpan.value = true
  const selesaiProses = mulaiProses(`Mencatat koordinasi ke ${t.nama}`)
  try {
    await catat(`${t.nama}${labelRentang.value ? `, ${labelRentang.value}` : ''}`, undefined, 'Kirim Koordinasi')
  }
  finally {
    selesaiProses()
    sedangSimpan.value = false
  }
  // A group has no number: the text goes to the clipboard and wa.me opens so the
  // coordinator picks the group and pastes — the same limitation the old client
  // worked around with saved invite links (:7762-7770).
  await waKirim(null, t.teks)
}

// --- the poll (`:3089-3156`) ------------------------------------------------------
// Denah polls every 5 s and Daftar every 10 s via usePollReservasi. Auto-closing at 04:00 is deliberately
// NOT built (F9, AUTO_TUTUP_AKTIF=false since 26 September 2026).

/** Skip a poll tick while the user is mid-edit: an open sheet/confirm owns the
 *  data, a save is in flight, or focus sits in an editable field. */
function pollDitunda() {
  if (sheetFU.value || sheetNoShow.value
    || sheetAksi.value || sheetTambahDp.value || sheetEditCepat.value || sheetKirimWa.value
    || sheetDatang.value || sheetBatal.value || sheetPindah.value || sheetWalkin.value
    || sheetDipesan.value || sheetSharing.value
    || sheetWA.value || tanyaPindah.value) return true
  if (sedangSimpan.value) return true
  const el = document.activeElement as HTMLElement | null
  if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return true
  return false
}

const pollDenah = usePollReservasi(muatHari, {
  jeda: 5000,
  aktif: () => tab.value === 'map',
  tunda: pollDitunda,
})
const pollDaftar = usePollReservasi(refresh, {
  jeda: 10000,
  aktif: () => tab.value === 'list',
  tunda: pollDitunda,
})

watch([dari, sampai, saring], () => {
  pollDenah.setel()
  pollDaftar.setel()
})

/** A plan edited for one date (Master Data / Denah) shows on the map without a page reload. */
function segarkanDenah() {
  void Promise.all([denahLayouts.refresh(), denahOv1.refresh(), denahOv2.refresh(), denahTanggal.refresh()])
}
watch([tab, tglDenah], ([t]) => {
  if (t === 'map') segarkanDenah()
})

watch(tab, (baru, lama) => {
  // The map-tab interval only pulls the day slot, so the table slot freezes
  // while the map is open — refresh it on return, not on every tick.
  if (baru === 'list' && lama === 'map') refresh()
})

const tglPanjangLama = (tgl: string) => new Date(`${tgl}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })

const statusPax = (r: Reservasi) => (normStatus(r.status) === 'Datang' ? `${arrivedPax(r)}/${r.pax} · sisa ${remainingPax(r)}` : String(r.pax || 0))
</script>

<template>
  <AppPage
    title="Dashboard & recap"
    description="Satu halaman: data reservasi dan denah meja. Klik meja untuk aksi cepat."
  >
    <template #actions>
      <div
        v-if="kelolaPenutupan || jadwalTutup.data.value"
        class="flex max-w-full flex-wrap items-center gap-2"
      >
        <UButton
          v-if="kelolaPenutupan"
          label="Tutup untuk umum"
          icon="i-lucide-clock"
          color="warning"
          variant="solid"
          size="md"
          class="shrink-0 whitespace-nowrap"
          @click="waktuTutup.tanggal = tglDenah; sheetTutupUmum = true"
        />
        <AppStatus
          v-if="jadwalTutup.data.value && !jadwalTutup.error.value"
          :color="penutupanTanggal.length ? 'warning' : 'success'"
          :title="penutupanTanggal.map(jadwal => jadwal.from.replace('T', ' ') + ' - ' + jadwal.to.replace('T', ' ') + ' WIB').join(', ')"
          role="status"
        >
          {{ penutupanTanggal.length ? 'Close for Public' : 'Open' }}
        </AppStatus>
      </div>
      <UButton
        v-if="bolehMaster"
        label="Aturan reservasi"
        icon="i-lucide-settings-2"
        color="neutral"
        variant="outline"
        @click="sheetAturan = true"
      />
      <UButton
        v-if="bolehEdit"
        label="WA koordinasi"
        icon="i-lucide-message-circle"
        color="success"
        @click="sheetWA = true"
      />
      <UButton
        v-if="bolehEdit"
        label="Reservasi"
        icon="i-lucide-plus"
        to="/reservasi/input"
      />
    </template>

    <!-- The old recap row (:5380-5391): six cards, each one question the desk asks. -->
    <AppStatGrid
      :loading="statMemuat"
      :count="6"
    >
      <AppStat
        label="Total reservasi"
        icon="i-lucide-clipboard-list"
        :value="angka(basis.length)"
        :sub="labelPeriode"
      />
      <AppStat
        label="Pax datang / dipesan"
        icon="i-lucide-users"
        tone="info"
        :value="angka(paxDatang)"
        :satuan="`/ ${angka(totalPax)}`"
        :sub="totalPax ? `${Math.round(paxDatang / totalPax * 100)}% realisasi` : 'belum ada pax dipesan'"
      />
      <AppStat
        label="Kapasitas terisi"
        icon="i-lucide-armchair"
        tone="info"
        :value="angka(paxTgl)"
        :satuan="`/ ${angka(kap.pax)}`"
        :sub="`${pctKap}% dari ${kap.meja} meja · ${tglPendek(tglDenah)}`"
      />
      <AppStat
        label="Sudah DP"
        icon="i-lucide-wallet"
        tone="success"
        :value="angka(dpYes)"
        :satuan="`/ ${angka(basis.length - dpYes)} belum`"
        sub="reservasi ber-DP"
      />
      <AppStat
        label="Perlu follow up"
        icon="i-lucide-phone-call"
        :tone="perluFollowUp ? 'error' : 'gold'"
        :value="angka(perluFollowUp)"
        sub="belum konfirmasi hari ini"
      />
    </AppStatGrid>

    <AppPanel>
      <template #head>
        <div class="flex w-full flex-wrap items-center gap-3">
          <AppSeg
            v-model="tab"
            :options="[
              { value: 'list', label: 'Tabel', icon: 'i-lucide-table' },
              { value: 'calendar', label: 'Kalender', icon: 'i-lucide-calendar-days' },
              { value: 'map', label: 'Denah meja', icon: 'i-lucide-map' },
            ]"
          />
          <UInput
            v-model="cari"
            type="search"
            icon="i-lucide-search"
            placeholder="Cari nama tamu, nomor HP, atau meja…"
            class="min-w-0 flex-1 sm:max-w-md"
            :ui="{ base: 'rounded-full' }"
          />
        </div>
      </template>

      <AppFilterGrid>
        <UFormField label="Periode">
          <USelect
            v-model="filter.mode"
            :items="[
              { value: 'day', label: 'Harian' },
              { value: 'month', label: 'Bulanan' },
              { value: 'year', label: 'Tahunan' },
              { value: 'range', label: 'Rentang' },
              { value: 'all', label: 'Semua' },
            ]"
            class="w-full"
          />
        </UFormField>
        <UFormField
          v-if="filter.mode === 'day'"
          label="Tanggal"
        >
          <AppTanggal
            v-model="filter.date"
            class="w-full"
          />
        </UFormField>
        <UFormField
          v-if="filter.mode === 'month'"
          label="Bulan"
        >
          <AppBulan
            v-model="filter.month"
            class="w-full"
          />
        </UFormField>
        <UFormField
          v-if="filter.mode === 'year'"
          label="Tahun"
        >
          <UInput
            v-model.number="filter.year"
            type="number"
            class="w-full"
          />
        </UFormField>
        <template v-if="filter.mode === 'range'">
          <UFormField label="Dari">
            <AppTanggal
              v-model="filter.from"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Sampai">
            <AppTanggal
              v-model="filter.to"
              class="w-full"
            />
          </UFormField>
        </template>
        <!-- The map's date only appears when the period is more than one day. In
             Daily mode it is always the filter's date, and showing it invites
             the two to drift apart unnoticed. -->
        <UFormField
          v-if="filter.mode !== 'day'"
          label="Tanggal denah"
        >
          <AppTanggal
            v-model="tglDenah"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Jam dari">
          <AppJam
            v-model="filter.fromHour"
            placeholder="00:00"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Jam sampai">
          <AppJam
            v-model="filter.toHour"
            placeholder="23:59"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Status">
          <USelect
            v-model="filter.status"
            :items="[{ value: SEMUA, label: 'Semua (tanpa cancelled)' }, 'Pending', 'Confirmed', 'Datang', 'Cancelled', 'No-show']"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Jenis reservasi">
          <USelect
            v-model="filter.category"
            :items="[{ value: SEMUA, label: 'Semua' }, ...(categories ?? []).filter(c => c).map(c => ({ value: c, label: c }))]"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Lantai">
          <USelect
            v-model="filter.lantai"
            :items="[{ value: SEMUA, label: 'Semua' }, { value: '1', label: 'Lantai 1' }, { value: '2', label: 'Lantai 2' }]"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Sisa kursi">
          <USelect
            v-model="filter.kursi"
            :items="[{ value: SEMUA, label: 'Semua' }, { value: 'ada', label: 'Masih ada kursi kosong' }, { value: 'penuh', label: 'Kursi sudah penuh' }]"
            class="w-full"
          />
        </UFormField>
        <UFormField label="DP">
          <USelect
            v-model="filter.dp"
            :items="[{ value: SEMUA, label: 'Semua' }, 'Sudah', 'Belum']"
            class="w-full"
          />
        </UFormField>
        <UFormField label="PIC">
          <USelect
            v-model="filter.pic"
            :items="[{ value: SEMUA, label: 'Semua' }, ...namaPIC]"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Tipe tamu">
          <USelect
            v-model="filter.ctype"
            :items="[{ value: SEMUA, label: 'Semua' }, { value: 'Baru', label: 'Baru' }, { value: 'Loyal', label: 'Loyal atau repeat' }, { value: 'Member', label: 'Member' }]"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Cari nama/HP">
          <UInput
            v-model="filter.q"
            type="search"
            placeholder="Nama / No. HP"
            icon="i-lucide-search"
            class="w-full"
          />
        </UFormField>
      </AppFilterGrid>

      <div class="mt-4 flex flex-wrap items-center gap-3">
        <AppChips
          :model-value="pilJalan"
          :options="[
            { value: 'hari', label: 'Hari ini' },
            { value: 'besok', label: 'Besok' },
            { value: 'lusa', label: 'Lusa' },
            { value: '7hari', label: '7 hari' },
            { value: 'bulan', label: 'Bulan ini' },
          ]"
          @update:model-value="pilih"
        />
        <UButton
          v-if="filterAktif"
          label="Reset filter"
          icon="i-lucide-x"
          color="error"
          variant="soft"
          size="sm"
          @click="resetFilter"
        />
        <span class="text-sm text-muted">
          <b class="text-highlighted num">{{ angka(totalTampil) }}</b> reservasi · {{ labelPeriode }}
          <template v-if="batalTampil">
            · <b>{{ angka(batalTampil) }}</b> dibatalkan tidak ditampilkan
          </template>
        </span>
      </div>
    </AppPanel>

    <AppPanel
      v-if="tab === 'list'"
      title="Daftar reservasi"
      :count="totalTampil"
      flush
    >
      <template #actions>
        <div class="flex flex-wrap items-center justify-end gap-2">
          <UButton
            label="Export CSV"
            icon="i-lucide-download"
            color="neutral"
            variant="outline"
            size="sm"
            :disabled="!totalTampil"
            @click="pakaiServer ? eksporServer() : eksporCSV()"
          />
          <!-- One day only: a month or a range would close many nights at once. -->
          <template v-if="bolehEdit">
            <span
              v-if="filter.mode !== 'day'"
              class="text-sm text-muted"
            >Pilih filter Harian untuk tandai pulang</span>
            <UButton
              icon="i-lucide-log-out"
              :label="filter.mode === 'day' ? `Tandai semua pulang (${calonPulang.length})` : 'Tandai semua pulang'"
              color="primary"
              size="lg"
              :disabled="sedangSimpan || filter.mode !== 'day' || !calonPulang.length"
              @click="pulangSemua"
            />
          </template>
        </div>
      </template>

      <!-- Phone: the same rows as cards -->
      <div class="divide-y divide-default lg:hidden">
        <button
          v-for="r in barisTampil"
          :key="r.id"
          type="button"
          class="block w-full px-4 py-3 text-start hover:bg-muted/60"
          :class="kelasBaris(r)"
          @click="bukaAksi(r)"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="truncate font-semibold text-highlighted">
                {{ r.name }}
                <AppStatus
                  v-if="r.vip"
                  color="vip"
                  size="sm"
                  icon="i-lucide-crown"
                >
                  VIP
                </AppStatus>
              </p>
              <p class="text-sm text-muted num">
                {{ tglPendek(r.date) }} · <b class="text-highlighted">{{ r.time }}</b> · meja {{ r.table || '—' }} · {{ statusPax(r) }} pax
              </p>
            </div>
            <AppStatus
              :color="statusWarna[r.status]"
              :icon="statusIkon[r.status]"
            >
              {{ r.status }}
            </AppStatus>
          </div>
          <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
            <AppStatus
              v-if="telat(r)"
              color="gold"
              size="sm"
              icon="i-lucide-alarm-clock"
            >
              telat <LamaTimer :sejak="milisBooking(r)" />
            </AppStatus>
            <AppStatus
              v-else-if="segera(r)"
              color="warning"
              size="sm"
            >
              segera
            </AppStatus>
            <AppStatus
              :color="r.dpStatus === 'Sudah' ? 'success' : 'neutral'"
              size="sm"
            >
              {{ r.dpStatus === 'Sudah' ? (dpTotal(r) || r.dpAmount ? rupiah(dpTotal(r) || r.dpAmount) : 'DP') : 'Belum DP' }}
            </AppStatus>
            <span class="text-xs text-muted">{{ r.picName || '—' }}</span>
          </div>
        </button>
        <p
          v-if="!barisTampil.length"
          class="px-4 py-6 text-center text-muted"
        >
          Tidak ada reservasi untuk saringan ini.
        </p>
      </div>

      <!-- Desktop: the old recap table -->
      <AppTabel
        :halaman="false"
        class="hidden lg:block"
        :data="barisTampil"
        :columns="kolom"
        :column-visibility="kolomTampil"
        :ui="{ th: 'px-2 whitespace-normal leading-tight', td: 'px-2 text-[13px]' }"
        :loading="pakaiServer ? statusServer === 'pending' : status === 'pending'"
        :meta="{ class: { tr: (row: { original: Reservasi }) => `cursor-pointer ${kelasBaris(row.original)}` } }"
        empty="Tidak ada reservasi untuk saringan ini."
        @select="(_e: Event, row: { original: Reservasi }) => bukaAksi(row.original)"
      >
        <template #table-cell="{ row }">
          <b class="text-highlighted">{{ row.original.table || '—' }}</b>
          <span
            v-if="!lebar && lantaiRes(row.original).length"
            class="mt-1 flex gap-1"
          >
            <AppStatus
              v-for="f in lantaiRes(row.original)"
              :key="f"
              size="sm"
            >Lt {{ f }}</AppStatus>
          </span>
        </template>
        <template #lantai-cell="{ row }">
          <span
            v-if="lantaiRes(row.original).length"
            class="flex gap-1"
          >
            <AppStatus
              v-for="f in lantaiRes(row.original)"
              :key="f"
              size="sm"
            >Lt {{ f }}</AppStatus>
          </span>
          <span
            v-else
            class="text-dimmed"
          >—</span>
        </template>
        <template #date-cell="{ row }">
          <b class="whitespace-nowrap text-highlighted">{{ tglTabel(row.original.date) }}</b>
        </template>
        <template #time-cell="{ row }">
          <b class="text-highlighted">{{ row.original.time }}</b>
          <div
            v-if="telat(row.original)"
            class="mt-1"
          >
            <AppStatus
              color="gold"
              size="sm"
              icon="i-lucide-alarm-clock"
            >
              telat <LamaTimer :sejak="milisBooking(row.original)" />
            </AppStatus>
          </div>
          <div
            v-else-if="segera(row.original)"
            class="mt-1"
          >
            <AppStatus
              color="warning"
              size="sm"
            >
              segera
            </AppStatus>
          </div>
        </template>
        <template #name-cell="{ row }">
          <p class="font-semibold text-highlighted">
            {{ row.original.name }}
            <AppStatus
              v-if="row.original.vip"
              color="vip"
              size="sm"
              icon="i-lucide-crown"
            >
              VIP
            </AppStatus>
            <AppStatus
              v-if="row.original.sharing"
              color="vip"
              size="sm"
              icon="i-lucide-handshake"
            >
              sharing
            </AppStatus>
          </p>
          <p class="text-[13px] text-muted num">
            {{ tampilPhone(row.original.phone) }}
          </p>
          <AppStatus
            v-if="row.original.category"
            color="gold"
            size="sm"
            class="mt-1"
          >
            {{ row.original.category }}
          </AppStatus>
          <p
            v-if="isSeated(row.original)"
            class="mt-1 text-xs font-bold text-success num"
          >
            <UIcon
              name="i-lucide-utensils"
              class="size-3"
            /> duduk {{ lamaDuduk(row.original) }} <span class="font-medium text-muted">· sejak {{ jamDari(row.original.checkinAt) }}</span>
          </p>
          <p
            v-else-if="row.original.leftAt"
            class="mt-1 text-xs text-muted"
          >
            selesai duduk (pulang {{ jamDari(row.original.leftAt) }})
          </p>
        </template>
        <template #pax-cell="{ row }">
          <template v-if="normStatus(row.original.status) === 'Datang'">
            <b class="text-highlighted">{{ arrivedPax(row.original) }}</b><span class="text-muted">/{{ row.original.pax }}</span>
            <div class="mt-1">
              <AppStatus
                :color="remainingPax(row.original) ? 'warning' : 'success'"
                size="sm"
              >
                {{ remainingPax(row.original) ? `kurang ${remainingPax(row.original)}` : 'penuh' }}
              </AppStatus>
            </div>
          </template>
          <template v-else>
            {{ row.original.pax }}
          </template>
        </template>
        <template #sisa-cell="{ row }">
          <b
            v-if="(sisaKursiRes(row.original) ?? 0) > 0"
            class="text-highlighted"
          >{{ sisaKursiRes(row.original) }}</b>
          <span
            v-else
            class="text-dimmed"
          >{{ sisaKursiRes(row.original) === 0 ? '0' : '—' }}</span>
        </template>
        <template #dp-cell="{ row }">
          <AppStatus
            v-if="row.original.dpStatus !== 'Sudah'"
            color="gold"
            size="sm"
          >
            Belum
          </AppStatus>
          <template v-else>
            <AppStatus
              color="success"
              size="sm"
              icon="i-lucide-check"
            >
              {{ dpTotal(row.original) || row.original.dpAmount ? rupiah(dpTotal(row.original) || row.original.dpAmount) : 'DP (nominal belum diisi)' }}
            </AppStatus>
            <p
              v-if="(row.original.dps?.length ?? 0) > 1"
              class="mt-0.5 text-[11px] text-muted"
            >
              total {{ row.original.dps.length }}× transfer
            </p>
            <p
              v-if="!lebar"
              class="mt-1 text-[11px] text-muted"
            >
              {{ rekeningDp(row.original).join(' · ') || 'rekening belum diisi' }}
            </p>
          </template>
        </template>
        <template #rekening-cell="{ row }">
          <span
            v-if="row.original.dpStatus !== 'Sudah'"
            class="text-dimmed"
          >—</span>
          <span
            v-else-if="!rekeningDp(row.original).length"
            title="DP-nya tercatat masuk tapi rekening tujuannya belum diisi"
          >
            <AppStatus
              color="error"
              size="sm"
            >belum diisi</AppStatus>
          </span>
          <span
            v-else
            class="flex flex-wrap gap-1"
          >
            <AppStatus
              v-for="v in rekeningDp(row.original)"
              :key="v"
              size="sm"
            >{{ v }}</AppStatus>
          </span>
        </template>
        <template #pic-cell="{ row }">
          <span class="text-muted">{{ row.original.picName || '—' }}</span>
        </template>
        <template #status-cell="{ row }">
          <AppStatus
            :color="statusWarna[row.original.status]"
            :icon="statusIkon[row.original.status]"
          >
            {{ row.original.status }}
          </AppStatus>
        </template>
        <template #aksi-cell="{ row }">
          <div
            class="flex w-max flex-nowrap items-center gap-1"
            @click.stop
          >
            <template v-if="bolehEdit && belumDatang(row.original)">
              <UButton
                label="Datang"
                icon="i-lucide-check"
                color="success"
                size="xs"
                @click="bukaDatang(row.original, true)"
              />
              <UButton
                icon="i-lucide-phone"
                color="success"
                variant="soft"
                size="xs"
                loading-auto
                aria-label="Follow up tamu"
                title="Follow up tamu"
                @click="followUp(row.original)"
              />
              <UButton
                icon="i-lucide-user-x"
                color="error"
                size="xs"
                aria-label="Tandai no-show"
                title="Tandai no-show"
                @click="bukaNoShow(row.original)"
              />
            </template>
            <UButton
              v-if="bolehEdit && canAddArrival(row.original)"
              :label="`${remainingPax(row.original)} lagi`"
              icon="i-lucide-plus"
              color="success"
              size="xs"
              title="Rombongan datang bertahap — catat tamu yang baru masuk"
              @click="bukaDatang(row.original, false)"
            />
            <UButton
              v-if="bolehEdit && isSeated(row.original)"
              label="Selesai"
              icon="i-lucide-utensils"
              size="xs"
              loading-auto
              @click="selesai(row.original)"
            />
            <UButton
              v-if="bolehEdit"
              icon="i-lucide-pencil"
              color="neutral"
              variant="outline"
              size="xs"
              aria-label="Sunting reservasi"
              title="Sunting reservasi"
              :to="`/reservasi/input?id=${row.original.id}`"
            />
            <UButton
              v-if="bolehHapus"
              icon="i-lucide-trash-2"
              color="error"
              variant="soft"
              size="xs"
              aria-label="Hapus reservasi"
              title="Hapus reservasi"
              @click="bukaHapus(row.original)"
            />
            <AppStatus
              v-if="row.original.followups?.length"
              size="sm"
            >
              {{ row.original.followups.length }} FU
            </AppStatus>
          </div>
        </template>
      </AppTabel>

      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-default px-4 py-3 text-sm text-muted">
        <div class="flex items-center gap-2">
          <span class="num">{{ totalTampil ? (hal - 1) * perHal + 1 : 0 }}–{{ Math.min(hal * perHal, totalTampil) }} dari {{ angka(totalTampil) }}</span>
          <USelect
            v-model.number="perHal"
            :items="[{ value: 10, label: '10 / hal' }, { value: 25, label: '25 / hal' }, { value: 50, label: '50 / hal' }]"
            size="sm"
            class="w-28"
          />
        </div>
        <div class="flex items-center gap-2">
          <UButton
            icon="i-lucide-chevron-left"
            color="neutral"
            variant="outline"
            size="sm"
            aria-label="Halaman sebelumnya"
            :disabled="hal <= 1"
            @click="hal--"
          />
          <span class="num">Hal {{ hal }} / {{ maxHalTampil }}</span>
          <UButton
            icon="i-lucide-chevron-right"
            color="neutral"
            variant="outline"
            size="sm"
            aria-label="Halaman berikutnya"
            :disabled="hal >= maxHalTampil"
            @click="hal++"
          />
        </div>
      </div>
    </AppPanel>

    <template v-if="tab === 'calendar'">
      <div class="mb-5 flex flex-wrap items-center gap-2">
        <UButton
          label="‹"
          color="neutral"
          variant="ghost"
          size="sm"
          @click="geserBulan(-1)"
        />
        <span class="min-w-40 text-center text-lg font-bold text-highlighted">{{ labelBulan }}</span>
        <UButton
          label="›"
          color="neutral"
          variant="ghost"
          size="sm"
          @click="geserBulan(1)"
        />
        <UButton
          label="Bulan ini"
          color="neutral"
          variant="ghost"
          size="sm"
          @click="bulan = hariIni().slice(0, 7)"
        />
        <USelect
          v-model="filter.status"
          :items="[{ value: SEMUA, label: 'Semua (kecuali dibatalkan)' }, 'Pending', 'Confirmed', 'Datang', 'Cancelled', 'No-show']"
          class="max-w-52"
        />
      </div>

      <p
        v-if="kalenderDibatalkan"
        class="mb-3 text-sm text-muted"
      >
        <b>{{ kalenderDibatalkan }} reservasi dibatalkan</b> tidak ikut digambar — sama seperti
        tabel. Pilih “Cancelled” di atas untuk melihatnya.
      </p>

      <!-- Desktop: the month grid. -->
      <div class="mb-7 hidden overflow-hidden rounded-panel border border-default bg-default shadow-panel lg:block">
        <div class="grid grid-cols-7 divide-x divide-y divide-default border-b border-default">
          <div
            v-for="d in DOW"
            :key="d"
            class="px-2 py-1.5 text-xs font-semibold text-muted"
          >
            {{ d }}
          </div>
        </div>
        <div class="grid grid-cols-7">
          <button
            v-for="c in selBulan"
            :key="c.tgl"
            type="button"
            class="min-h-24 border-r border-b border-default p-2 text-start align-top"
            :class="c.dalam ? 'hover:bg-elevated/60' : 'bg-muted'"
            :disabled="!c.dalam"
            @click="pilihTanggal(c.tgl)"
          >
            <span
              class="num text-sm font-semibold"
              :class="c.tgl === tglDenah ? 'tgl-bulat' : c.tgl === hariIni() ? 'tgl-cincin' : (c.dalam ? '' : 'text-dimmed')"
            >{{ c.num }}</span>
            <span
              v-for="r in c.list.slice(0, 3)"
              :key="r.id"
              class="mt-1 block truncate rounded-sm bg-default px-1 py-0.5 text-xs"
            >
              <b class="num">{{ r.time }}</b> {{ r.name }}
            </span>
            <span
              v-if="c.list.length > 3"
              class="mt-1 block text-xs text-dimmed"
            >
              +{{ c.list.length - 3 }} lagi
            </span>
          </button>
        </div>
      </div>

      <!-- Phone: a list of the days that have bookings, so nothing is clipped. -->
      <AppList class="lg:hidden">
        <AppListRow
          v-for="c in selBulan.filter(x => x.dalam && x.list.length)"
          :key="c.tgl"
          :title="tglPanjangLama(c.tgl)"
          :description="`${c.list.length} reservasi · ${paxHari(c.list)} pax`"
          :icon="c.tgl === hariIni() ? 'i-lucide-calendar-check-2' : 'i-lucide-calendar-days'"
          @click="pilihTanggal(c.tgl)"
        />
        <p
          v-if="!selBulan.some(x => x.dalam && x.list.length)"
          class="px-4 py-3 text-muted"
        >
          Belum ada reservasi di bulan ini.
        </p>
      </AppList>
    </template>

    <div
      v-else-if="tab === 'map'"
    >
      <div class="mb-3 flex flex-wrap items-center gap-2">
        <UButton
          v-for="l in ([1, 2] as const)"
          :key="l"
          :label="`Lantai ${l}`"
          color="neutral"
          :variant="layerMap === l ? 'soft' : 'ghost'"
          size="sm"
          @click="layerMap = l"
        />
        <span class="text-sm text-muted">
          {{ tglPanjangLama(tglDenah) }} · {{ namaDenah }}
        </span>
        <UButton
          v-if="bolehEdit"
          icon="i-lucide-log-out"
          :label="`Tandai semua pulang (${calonPulang.length})`"
          color="primary"
          size="lg"
          class="ms-auto"
          :disabled="sedangSimpan || !calonPulang.length"
          @click="pulangSemua"
        />
      </div>
      <p
        v-if="jejakPlan"
        class="mb-2 text-sm text-muted"
      >
        {{ jejakPlan }}
      </p>
      <p
        v-if="saringBerlaku"
        class="mb-3 rounded-lg border border-default bg-default p-3 text-sm text-muted"
      >
        <UIcon
          name="i-lucide-search"
          class="mr-1 inline size-4 align-text-bottom"
        />Mode melihat — denah sedang disaring, jadi sebagian reservasi disembunyikan dan
        meja yang terpakai bisa terlihat kosong. Karena itu
        <b>input dikunci</b> selama filter aktif: bersihkan filter dulu untuk menambah tamu
        atau pindah meja.
      </p>
      <DenahPeta
        v-if="denahTerpilih"
        :fit="desktopDenah"
        :layout="denahTerpilih"
        :reservasi="reservasiDenah"
        :tanggal="tglDenah"
        :hari-ini="hariIniMap"
        :timer="true"
        :saring-aktif="saringBerlaku"
        :sorot="sorotDenah"
        :master="masterKunci"
        @buka="(resId: string, meja: string) => { const r = baris(resId); if (r) bukaAksi(r, meja) }"
        @pilih="lanjutWalkin"
        @dipesan="onMejaDipesan"
        @sharing="onMejaSharing"
      />
    </div>

    <ReservasiAturan
      v-if="bolehMaster"
      v-model:open="sheetAturan"
    />

    <ResponsiveSheet
      v-model:open="sheetTutupUmum"
      title="Tutup untuk umum"
      description="Jam dalam WIB. Jika jam selesai lebih awal, penutupan berakhir besok."
    >
      <UAlert
        v-if="jadwalTutup.error.value"
        color="error"
        variant="subtle"
        title="Jadwal penutupan gagal dimuat."
      />
      <div class="grid grid-cols-2 items-end gap-2.5">
        <UFormField
          label="Tanggal"
          class="col-span-2"
        >
          <AppTanggal
            v-model="waktuTutup.tanggal"
            size="sm"
            :clearable="false"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Mulai">
          <AppJam
            v-model="waktuTutup.dari"
            size="sm"
            aria-label="Jam mulai penutupan"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Selesai">
          <AppJam
            v-model="waktuTutup.sampai"
            size="sm"
            aria-label="Jam selesai penutupan"
            class="w-full"
          />
        </UFormField>
        <UButton
          label="Tambah jadwal"
          icon="i-lucide-plus"
          size="sm"
          class="col-span-2 justify-self-end whitespace-nowrap"
          :disabled="!jadwalTutup.data.value"
          :loading="simpanTutup"
          @click="ubahPenutupan()"
        />
      </div>
      <section
        v-if="riwayatPenutupan.length"
        class="mt-5 border-t border-default pt-4"
        aria-labelledby="judul-riwayat-penutupan"
      >
        <h3
          id="judul-riwayat-penutupan"
          class="mb-2 text-sm font-semibold text-highlighted"
        >
          Riwayat penutupan
        </h3>
        <ul class="max-h-60 divide-y divide-default overflow-y-auto rounded-lg border border-default">
          <li
            v-for="jadwal in riwayatPenutupan"
            :key="jadwal.indeks"
            class="flex items-center gap-3 px-3 py-2.5"
          >
            <UIcon
              name="i-lucide-calendar-clock"
              class="size-4 shrink-0 text-muted"
            />
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-sm font-semibold text-highlighted">{{ jadwal.tanggal }}</span>
                <AppStatus
                  size="sm"
                  :color="jadwal.status === 'Berlangsung' ? 'warning' : jadwal.status === 'Terjadwal' ? 'info' : 'neutral'"
                >
                  {{ jadwal.status }}
                </AppStatus>
              </div>
              <p class="num mt-0.5 text-xs text-muted">
                {{ jadwal.jam }}
              </p>
            </div>
            <UButton
              icon="i-lucide-trash-2"
              :aria-label="'Hapus jadwal ' + jadwal.tanggal + ', ' + jadwal.jam"
              title="Hapus jadwal"
              color="error"
              variant="ghost"
              size="sm"
              class="size-9 shrink-0 justify-center"
              :disabled="simpanTutup"
              @click="ubahPenutupan(jadwal.indeks)"
            />
          </li>
        </ul>
      </section>
    </ResponsiveSheet>

    <ResponsiveSheet
      v-model:open="sheetWA"
      title="Kirim koordinasi kedatangan"
      :description="`${tglPanjangLama(tglDenah)} · ${daftarKoord.length} reservasi · ${angka(daftarKoord.reduce((a, r) => a + (Number(r.pax) || 0), 0))} pax`"
    >
      <div class="space-y-3">
        <div class="flex flex-wrap items-end gap-2 rounded-lg border bg-muted border-default p-3">
          <UFormField
            label="Dari"
            class="max-w-28"
          >
            <USelect
              v-model="coordDari"
              :items="jamOpsi"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Sampai"
            class="max-w-28"
          >
            <USelect
              v-model="coordSampai"
              :items="jamOpsi"
              class="w-full"
            />
          </UFormField>
          <UButton
            v-if="saringAktif(coordDari) || saringAktif(coordSampai)"
            label="Semua jam"
            color="neutral"
            variant="ghost"
            size="sm"
            @click="coordDari = SEMUA; coordSampai = SEMUA"
          />
        </div>
        <p class="text-sm text-muted">
          Kosongkan rentang untuk merekap seluruh hari. Pakai rentang kalau hanya mau rekap satu
          shift, misalnya 18:00–23:30.
        </p>
        <p
          v-if="!daftarKoord.length"
          class="rounded-lg border border-default bg-default p-3 text-sm text-muted"
        >
          Tidak ada reservasi pada rentang jam ini — longgarkan rentangnya.
        </p>
        <div
          v-for="t in kartuKoord"
          :key="t.id"
          class="rounded-lg border border-default p-3"
        >
          <p class="font-semibold text-highlighted">
            {{ t.nama }}
          </p>
          <p class="text-sm text-muted">
            {{ t.ket }} Grup tidak punya nomor: salin pesan lalu tempel di grupnya.
          </p>
          <pre class="my-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-2 text-xs">{{ t.teks }}</pre>
          <div class="flex flex-wrap gap-2">
            <UButton
              label="Salin pesan"
              color="neutral"
              variant="soft"
              size="sm"
              @click="(async () => {
                const ok = await waSalin(t.teks)
                toast.add({ title: ok ? 'Pesan disalin' : 'Gagal menyalin — pakai “Buka WhatsApp”', color: ok ? 'success' : 'error' })
              })()"
            />
            <UButton
              label="Buka WhatsApp"
              color="neutral"
              variant="soft"
              size="sm"
              :disabled="!daftarKoord.length"
              @click="kirimKoord(t)"
            />
          </div>
        </div>
      </div>
      <template #footer>
        <UButton
          label="Tutup"
          color="neutral"
          variant="soft"
          size="xl"
          @click="sheetWA = false"
        />
      </template>
    </ResponsiveSheet>

    <ResponsiveSheet
      v-model:open="sheetAksi"
      detail
      :title="aksi?.name ?? 'Detail reservasi'"
      :description="aksi ? `${tglPendek(aksi.date)} · ${aksi.time} · ${aksi.pax} pax` : ''"
    >
      <template #title>
        <!-- Name and status big enough to read the current state at a glance (owner, Nov 2026). -->
        <span class="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span class="font-display text-xl font-bold text-highlighted sm:text-2xl">{{ aksi?.name ?? 'Detail reservasi' }}</span>
          <AppStatus
            v-if="aksi"
            :color="statusWarna[aksi.status] ?? 'neutral'"
            :icon="statusIkon[aksi.status]"
            size="lg"
          >
            {{ aksi.status }}
          </AppStatus>
          <!-- The table number, big and solid: the first thing staff look for (owner, Nov 2026). -->
          <span
            v-if="aksi"
            class="inline-flex items-center gap-1.5 rounded-md bg-ink-900 px-2.5 py-0.5 text-sm font-bold text-white"
          >
            <UIcon
              name="i-lucide-armchair"
              class="size-4"
            />
            Meja {{ aksi.table || '—' }}
          </span>
        </span>
      </template>
      <div
        v-if="aksi"
        class="space-y-4"
      >
        <!-- Actions first (owner request, Nov 2026): reachable without scrolling. -->
        <div>
          <AppSectionTitle
            title="Aksi operasional"
            icon="i-lucide-zap"
          />
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <UButton
              v-if="bolehEdit && ['Pending', 'Confirmed'].includes(aksi.status)"
              :label="aksiTelat ? 'Follow up tamu (telat)' : 'Follow up tamu'"
              icon="i-lucide-phone"
              color="error"
              variant="solid"
              :ui="{ label: 'whitespace-normal text-left' }"
              size="lg"
              class="min-h-12 text-base justify-start whitespace-normal"
              loading-auto
              @click="followUp(aksi)"
            />
            <UButton
              v-if="bolehEdit && canAddArrival(aksi)"
              :label="`Tamu datang lagi (sisa ${remainingPax(aksi)})`"
              icon="i-lucide-user-plus"
              color="success"
              variant="solid"
              :ui="{ label: 'whitespace-normal text-left' }"
              size="lg"
              class="min-h-12 text-base justify-start whitespace-normal"
              @click="bukaDatang(aksi, false)"
            />
            <UButton
              v-if="bolehEdit && aksiDuduk"
              :label="mejaSelesaiAksi.length ? 'Selesai semua meja (tamu pulang)' : 'Selesai (tamu pulang)'"
              icon="i-lucide-check"
              color="success"
              variant="solid"
              :ui="{ label: 'whitespace-normal text-left' }"
              size="lg"
              class="min-h-12 text-base justify-start whitespace-normal"
              loading-auto
              @click="selesai(aksi)"
            />
            <UButton
              v-if="bolehEdit && sedangDialihkan(aksi)"
              :label="`Kembali ke meja asli (${aksi.tableAsli})`"
              color="neutral"
              variant="outline"
              :ui="{ leadingIcon: 'text-warning', label: 'whitespace-normal text-left' }"
              size="lg"
              class="min-h-12 text-base justify-start whitespace-normal"
              loading-auto
              @click="kembaliKeAsli(aksi)"
            />
            <UButton
              v-if="bolehEdit"
              :label="aksi.sharing ? 'Batalkan sharing' : 'Jadikan sharing'"
              icon="i-lucide-handshake"
              color="neutral"
              variant="outline"
              :ui="{ leadingIcon: 'text-vip', label: 'whitespace-normal text-left' }"
              size="lg"
              class="min-h-12 text-base justify-start whitespace-normal"
              loading-auto
              @click="toggleSharing(aksi)"
            />
            <UButton
              v-if="bolehEdit && aksi.table"
              label="Atur meja (pindah / tambah / kurangi)"
              icon="i-lucide-arrow-right-left"
              color="neutral"
              variant="outline"
              :ui="{ leadingIcon: 'text-info', label: 'whitespace-normal text-left' }"
              size="lg"
              class="min-h-12 text-base justify-start whitespace-normal"
              @click="bukaPindah(aksi)"
            />
            <UButton
              label="Buka & sunting"
              icon="i-lucide-square-pen"
              color="neutral"
              variant="outline"
              :ui="{ leadingIcon: 'text-primary', label: 'whitespace-normal text-left' }"
              size="lg"
              class="min-h-12 text-base justify-start whitespace-normal"
              :to="`/reservasi/input?id=${aksi.id}`"
            />
          </div>
          <div
            v-if="bolehEdit && mejaSelesaiAksi.length"
            class="mt-3 rounded-lg border border-default p-3"
          >
            <p class="text-sm font-semibold text-highlighted">
              Selesaikan 1 meja saja
            </p>
            <p class="mb-2 text-xs text-muted">
              Mejanya jadi kosong, tamu lain tetap duduk di meja sisanya.
            </p>
            <div class="flex flex-wrap gap-1.5">
              <UButton
                v-for="(m, i) in mejaSelesaiAksi"
                :key="m"
                :label="i === 0 && m === aksiMeja ? `Meja ${m} selesai` : `Meja ${m}`"
                icon="i-lucide-check"
                color="success"
                :variant="i === 0 && m === aksiMeja ? 'solid' : 'outline'"
                size="md"
                loading-auto
                @click="selesaiSatuMeja(aksi, m)"
              />
            </div>
          </div>
          <p
            v-if="sisaMejaAksi"
            class="mt-2 text-sm text-muted"
          >
            Meja {{ sisaMejaAksi.id }} masih punya {{ sisaMejaAksi.sisa }} kursi kosong.
          </p>
        </div>

        <div v-if="bolehEdit">
          <AppSectionTitle
            title="Ubah status"
            icon="i-lucide-arrow-left-right"
          />
          <div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <UButton
              v-if="aksi.status !== 'Pending'"
              label="Pending"
              :icon="statusIkon['Pending']"
              color="neutral"
              variant="outline"
              :ui="{ leadingIcon: 'text-warning', label: 'whitespace-normal text-left' }"
              size="lg"
              class="min-h-12 text-base justify-center whitespace-normal"
              loading-auto
              @click="ubahStatus(aksi, 'Pending')"
            />
            <UButton
              v-if="aksi.status !== 'Confirmed'"
              label="Confirmed"
              :icon="statusIkon['Confirmed']"
              color="neutral"
              variant="outline"
              :ui="{ leadingIcon: 'text-info', label: 'whitespace-normal text-left' }"
              size="lg"
              class="min-h-12 text-base justify-center whitespace-normal"
              loading-auto
              @click="ubahStatus(aksi, 'Confirmed')"
            />
            <UButton
              v-if="aksi.status !== 'Datang'"
              label="Datang"
              :icon="statusIkon['Datang']"
              color="success"
              variant="solid"
              :ui="{ label: 'whitespace-normal text-left' }"
              size="lg"
              class="min-h-12 text-base justify-center whitespace-normal"
              @click="bukaDatang(aksi, true)"
            />
            <UButton
              v-if="aksi.status !== 'Cancelled'"
              label="Cancelled"
              :icon="statusIkon['Cancelled']"
              color="error"
              variant="solid"
              :ui="{ label: 'whitespace-normal text-left' }"
              size="lg"
              class="min-h-12 text-base justify-center whitespace-normal"
              @click="bukaBatal(aksi)"
            />
            <UButton
              v-if="aksi.status !== 'No-show'"
              label="No-show"
              :icon="statusIkon['No-show']"
              color="error"
              variant="solid"
              :ui="{ label: 'whitespace-normal text-left' }"
              size="lg"
              class="min-h-12 text-base justify-center whitespace-normal"
              @click="bukaNoShow(aksi)"
            />
          </div>
        </div>

        <ReservasiDetailInfo
          :r="aksi"
          :profil="aksiProfil"
          :boleh-minta-kwitansi="bolehFinance"
          :boleh-langsung-kwitansi="bolehMaster"
          :boleh-ubah-gelombang="bolehEdit"
          :boleh-tambah-dp="bolehEdit"
          :show-reservation-status="false"
          @berubah="refresh"
          @tambah-dp="sheetAksi = false; sheetTambahDp = true"
        />
      </div>
      <template #footer>
        <UButton
          v-if="bolehEdit || bolehFinance"
          label="Tambah DP"
          icon="i-lucide-plus"
          size="xl"
          title="Tamu bayar DP lagi — upload bukti transfernya"
          @click="sheetAksi = false; sheetTambahDp = true"
        />
        <UButton
          label="Kirim WA ke tamu"
          icon="i-lucide-message-circle"
          color="success"
          size="xl"
          @click="sheetKirimWa = true"
        />
        <UButton
          v-if="bolehEdit"
          label="Edit cepat"
          icon="i-lucide-zap"
          color="info"
          variant="soft"
          size="xl"
          @click="sheetEditCepat = true"
        />
        <UButton
          v-if="bolehHapus"
          label="Hapus"
          icon="i-lucide-trash-2"
          color="error"
          variant="soft"
          size="xl"
          @click="sheetAksi = false; sheetHapus = true"
        />
        <UButton
          label="Tutup"
          color="neutral"
          variant="soft"
          size="xl"
          @click="sheetAksi = false"
        />
      </template>
    </ResponsiveSheet>

    <ReservasiHapus
      v-model:open="sheetHapus"
      :r="aksi"
      @terhapus="refresh"
      @konflik="refresh"
    />
    <ReservasiTambahDp
      v-model:open="sheetTambahDp"
      :r="aksi"
      :boleh-simpan="bolehEdit || bolehFinance"
      @tersimpan="refresh"
      @konflik="refresh"
    />
    <ReservasiEditCepat
      v-model:open="sheetEditCepat"
      :r="aksi"
      :boleh-simpan="bolehEdit"
      @tersimpan="refresh"
      @konflik="refresh"
    />
    <ReservasiKirimWa
      v-model:open="sheetKirimWa"
      :r="aksi"
    />

    <ResponsiveSheet
      v-model:open="sheetDatang"
      :title="datangPertama ? 'Tamu datang' : 'Tamu datang lagi'"
      :description="aksi ? `${aksi.name} — dipesan ${aksi.pax} pax, sudah masuk ${arrivedPax(aksi)}` : ''"
    >
      <UFormField
        label="Jumlah orang yang masuk"
        required
      >
        <UInput
          v-model.number="paxDatangBaru"
          type="number"
          :min="1"
          size="xl"
          class="w-full"
        />
      </UFormField>
      <p class="mt-2 text-sm text-muted">
        Batas atas {{ MAKS_PAX_GELOMBANG }} per catatan. Di atas itu bukan rombongan besar,
        tapi nomor HP yang tertempel.
      </p>
      <template #footer>
        <UButton
          label="Catat kedatangan"
          size="xl"
          loading-auto
          @click="simpanDatang"
        />
        <UButton
          label="Batal"
          color="neutral"
          variant="soft"
          size="xl"
          @click="sheetDatang = false"
        />
      </template>
    </ResponsiveSheet>

    <ResponsiveSheet
      v-model:open="sheetPindah"
      lebar="besar"
      title="Atur meja"
      :description="aksi ? `${aksi.name} — ${pindahSels.length ? pindahSels.join(', ') : 'pilih meja tujuan'}` : ''"
    >
      <div class="space-y-3">
        <p
          v-if="saringBerlaku"
          class="text-sm text-muted"
        >
          Bersihkan filter dulu: meja tujuan dipilih dari denah, dan denah tersaring bisa
          menampilkan meja terpakai sebagai kosong.
        </p>
        <div
          v-if="!saringBerlaku"
          class="flex flex-wrap items-center gap-2"
        >
          <UButton
            v-for="l in ([1, 2] as const)"
            :key="l"
            :label="`Lantai ${l}`"
            :color="lantaiPindah === l ? 'primary' : 'neutral'"
            :variant="lantaiPindah === l ? 'solid' : 'outline'"
            size="lg"
            @click="lantaiPindah = l"
          />
          <span class="text-sm text-muted">{{ namaDenahPindah }}</span>
        </div>
        <div
          v-if="pindahSels.length"
          class="flex flex-wrap items-center gap-2"
        >
          <span class="text-sm text-muted">Meja terpilih:</span>
          <UButton
            v-for="m in pindahSels"
            :key="m"
            :label="m"
            trailing-icon="i-lucide-x"
            color="neutral"
            variant="solid"
            size="sm"
            class="normal-case"
            :title="`Lepas meja ${m}`"
            @click="pilihPindah(m)"
          />
        </div>
        <p class="text-sm text-muted">
          Klik meja di denah untuk menambah, klik lagi (atau ✕ di atas) untuk melepas — misalnya tamu batal pakai satu meja.
        </p>
        <DenahPeta
          v-if="!saringBerlaku && denahPindah"
          :layout="denahPindah"
          :reservasi="semuaHari ?? []"
          :tanggal="aksi?.date ?? tglDenah"
          :jam="normTime(aksi?.time ?? '')"
          mode="pilih"
          :terpilih="pindahSels"
          :dipaksa="dipaksaPindah"
          :kecuali-id="aksiId"
          :master="masterKunci"
          :legenda="false"
          @pilih="pilihPindah"
          @tumpang="onTumpangPindah"
        />
        <p
          v-if="tanyaPindah"
          class="rounded-lg border border-default bg-default p-3 text-sm whitespace-pre-line text-default"
        >
          {{ tanyaPindah.pesan }}
        </p>
      </div>
      <template #footer>
        <UButton
          v-if="tanyaPindah"
          label="Tetap pakai meja"
          size="xl"
          @click="izinkanPindah"
        />
        <UButton
          v-else
          label="Simpan"
          size="xl"
          :disabled="!pindahSels.length"
          @click="simpanPindah"
        />
        <UButton
          label="Batal"
          color="neutral"
          variant="soft"
          size="xl"
          @click="closePindah"
        />
      </template>
    </ResponsiveSheet>

    <ReservasiDenahAksiSheets
      v-model:open-dipesan="sheetDipesan"
      v-model:open-sharing="sheetSharing"
      :meja-dipesan="mejaDipesan"
      :meja-sharing="mejaSharing"
      :partai-sharing="partaiSharing"
      :master="master"
      :boleh-edit="bolehEdit"
      :saring-aktif="saringBerlaku"
      @buka-pemesan="bukaPemesan"
      @walkin-dari-dipesan="walkinDariDipesan"
      @kelola-partai="kelolaPartai"
      @tambah-ke-sharing="tambahKeSharing"
    />

    <ReservasiWalkinSheet
      v-model:open="sheetWalkin"
      :meja="walkinInit.meja"
      :initial-sharing="walkinInit.sharing"
      :initial-pax="walkinInit.pax"
      :tgl-denah="tglDenah"
      :hari-ini-map="hariIniMap"
      :dine-est="dineEst"
      :denah-terpilih="denahTerpilih"
      :denah-lain="getLayout(master, layerMap === 2 ? kunciL1 : kunciL2)"
      :lantai="layerMap === 2 ? 2 : 1"
      :semua-hari="semuaHari ?? []"
      :master="master"
      :master-kunci="masterKunci"
      :saring-aktif="saringBerlaku"
      :nama-saya="namaSaya"
      @tersimpan="muatUlang"
      @konflik="muatUlang"
    />

    <ResponsiveSheet
      v-model:open="sheetFU"
      title="Follow up tamu"
      :description="aksi ? (fuAdaNomor ? `Ke ${aksi.name} · ${tampilPhone(aksi.phone)} — pesan bisa diubah dulu.` : `Nomor ${aksi.name} belum diisi — salin pesannya lalu kirim manual.`) : ''"
    >
      <UTextarea
        v-model="teksFU"
        :rows="10"
        autoresize
        class="w-full"
      />
      <template #footer>
        <UButton
          label="Kirim ke WhatsApp tamu"
          icon="i-lucide-send"
          color="success"
          size="xl"
          :disabled="!fuAdaNomor"
          loading-auto
          @click="kirimFU"
        />
        <UButton
          label="Salin pesan"
          icon="i-lucide-copy"
          color="neutral"
          variant="soft"
          size="xl"
          loading-auto
          @click="salinFU"
        />
        <UButton
          label="Tutup"
          color="neutral"
          variant="outline"
          size="xl"
          @click="sheetFU = false"
        />
      </template>
    </ResponsiveSheet>

    <ResponsiveSheet
      v-model:open="sheetNoShow"
      title="Tandai no-show?"
      :description="aksi ? `${aksi.name} · ${tglPendek(aksi.date)} ${aksi.time} · ${aksi.pax} pax. Mejanya kembali tersedia.` : ''"
    >
      <template #footer>
        <UButton
          label="Batal"
          color="neutral"
          variant="outline"
          @click="sheetNoShow = false"
        />
        <UButton
          label="Tandai no-show"
          color="error"
          loading-auto
          @click="simpanNoShow"
        />
      </template>
    </ResponsiveSheet>

    <ResponsiveSheet
      v-model:open="sheetBatal"
      title="Batalkan reservasi?"
      :description="aksi ? `${aksi.name} — ${aksi.date} ${aksi.time}. Meja kembali tersedia.` : ''"
    >
      <UFormField
        label="Alasan (opsional, tapi selalu dicatat)"
      >
        <UTextarea
          v-model="alasanBatal"
          class="w-full"
          :rows="2"
          placeholder="mis. tamu membatalkan"
        />
      </UFormField>
      <template #footer>
        <UButton
          label="Ya, batalkan"
          color="error"
          size="xl"
          loading-auto
          @click="simpanBatal"
        />
        <UButton
          label="Batal"
          color="neutral"
          variant="soft"
          size="xl"
          @click="sheetBatal = false"
        />
      </template>
    </ResponsiveSheet>
  </AppPage>
</template>
