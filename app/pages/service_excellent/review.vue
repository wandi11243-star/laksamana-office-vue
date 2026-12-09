<!--
  Google Review — invitations to guests, claims, and their verification.
  Two panels: guests not yet asked (from arrived reservations in the period),
  and the review list (mine, unless the reader may see everyone's).

  Item writes go to PUT /master/reviews/{id} with the LOADED section version;
  after a conflict the section reloads and the open sheet re-snapshots.
  Photos travel as data URIs in the record; the server moves them to
  rv:<id> / rv2:<id> and leaves @f: references behind.
  Source: laksamana-office/deploy/service_excellent/index.html:7718-8835.
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { Reservasi } from '~/composables/useReservasi'
import {
  deleteSectionItem, listReservations, postAudit, putSectionItem,
  useSectionVersi,
} from '~/composables/useReservasi'
import type { Review } from '~/composables/useServiceExcellent'
import { usePeriodeReview, useReviewCfg, useSeCrew } from '~/composables/useServiceExcellent'
import { useCekGoogle } from '~/composables/useCekGoogle'
import type { KelompokCek } from '~/utils/cek-google'
import { googleDipakai, kelompokCek } from '~/utils/cek-google'
import { TABEL_PANEL_UI } from '~/utils/tabel-panel'
import { apiErrorMessage } from '~/composables/useApi'
import { tanganiKonflik, versiDari } from '~/utils/versi'
import {
  bolehAksiSe, bolehBukaSe, tingkatSe,
} from '~/utils/layar/service_excellent'
import { DIVISI_MINTA_REVIEW, dalamRentang, divisiCocok, hostDari, labelRentang, layakDiminta, rentangReview } from '~/utils/service-excellent'
import { normPhone, tampilPhone, uid } from '~/utils/dp-reservasi'
import { angka, hariIni, tglPanjang, tglPendek } from '~/utils/format'
import { waKirim, waSalin } from '~/utils/wa'

definePageMeta({ access: ['service_excellent'] })

const me = useMe()
const toast = useToast()
const tingkat = computed(() => tingkatSe(me.value))
const namaSaya = computed(() => me.value?.name ?? '')

const periode = usePeriodeReview()
const rentang = computed(() => rentangReview(periode.value.mode, periode.value.date, periode.value.month))
const labelPeriode = computed(() => labelRentang(
  periode.value.mode, rentang.value,
  tglPanjang, tglPendek,
  new Date(`${periode.value.month}-01T00:00:00`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
))

// --- reads ---------------------------------------------------------------------

const reviews = useSectionVersi<Review[]>('reviews')
const daftarReview = computed(() => reviews.data.value?.data ?? [])
const versiReviews = computed(() => versiDari(reviews.data.value))
const { data: cfg } = useReviewCfg()

const { data: reservasi, status: statusReservasi } = useAsyncData(
  'se-review-reservasi',
  () => listReservations(rentang.value.from, rentang.value.to).then(r => r.data),
  { watch: [rentang], default: () => [] },
)

// --- permissions -----------------------------------------------------------------
// The ask panel is division work, not role work: kitchen may manage, but
// chasing Google reviews is not their job (`:7720-7738`).

const waAktif = computed(() => cfg.value?.waAktif !== false)
const adminSe = computed(() => tingkat.value === 'admin')
const divisiSaya = computed(() => me.value?.keterangan ?? '')
const lihatPanelMinta = computed(() => adminSe.value || divisiCocok(divisiSaya.value, DIVISI_MINTA_REVIEW))
const panelMintaTampil = computed(() => waAktif.value && lihatPanelMinta.value)

const bolehMinta = computed(() => bolehAksiSe('mintaReview', tingkat.value))
const bolehCatat = computed(() => bolehAksiSe('catatReview', tingkat.value))
const bolehVerif = computed(() => bolehAksiSe('master', tingkat.value))
const bolehHapus = computed(() => bolehAksiSe('deleteReview', tingkat.value))

/** Admin, office, or a claim verifier sees everyone's list — otherwise the verifier's button could never be pressed (`:7780-7798`). */
const lihatSemua = computed(() => adminSe.value || divisiCocok(divisiSaya.value, ['office']) || bolehVerif.value)

// --- cek Google (admin) ----------------------------------------------------------
// Runs by itself when the page opens (owner request, Nov 2026); the result is a
// suggestion, verifying stays a person's decision.

const { status: statusCrew } = useSeCrew()
const google = useCekGoogle({
  aktif: adminSe,
  siap: computed(() => reviews.status.value === 'success' && statusCrew.value === 'success'),
  daftar: daftarReview,
  versi: versiReviews,
  muatUlang: () => reviews.refresh(),
  nama: namaSaya,
})
const waktuPendek = (ms: number) => new Date(ms).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

async function cekUlang() {
  const n = await google.cek(true)
  if (n !== null) toast.add({ title: n ? `Cek Google selesai: ${n} klaim diperbarui` : 'Cek Google selesai: tidak ada yang berubah', color: 'success' })
}

// --- eligible guests ---------------------------------------------------------------

const target = computed(() => layakDiminta(
  (reservasi.value ?? []),
  rentang.value,
  new Set(daftarReview.value.map(x => x.resId).filter(Boolean)),
  normPhone,
))

const cariBelum = ref('')
const belumTampil = computed(() => {
  const q = cariBelum.value.trim().toLowerCase()
  return target.value.belum.filter(r => !q || [r.name, r.phone, r.table].some(v => String(v || '').toLowerCase().includes(q)))
})

/** First-load skeleton for the three recap cards below: skeleton cells stand
 *  in until the first review and reservation lists land. Refetch (period
 *  change) keeps old numbers, so the cards never blank. */
const statMemuat = computed(() => !daftarReview.value.length && !(reservasi.value ?? []).length
  && (reviews.status.value === 'pending' || reviews.status.value === 'idle'
    || statusReservasi.value === 'pending' || statusReservasi.value === 'idle'))

// --- the review list -------------------------------------------------------------------

const saya = computed(() => String(namaSaya.value).trim().toLowerCase())
const milikSaya = (x: Review) => [x.host, x.claimedBy, x.by].some(v => String(v || '').trim().toLowerCase() === saya.value)

const cariDaftar = ref('')
/** Period + search; the chips below narrow this further. */
const dasarDaftar = computed(() => {
  const dasar = lihatSemua.value ? daftarReview.value : daftarReview.value.filter(milikSaya)
  const q = cariDaftar.value.trim().toLowerCase()
  return dasar
    .filter(x => dalamRentang(x.date, rentang.value))
    .filter(x => !q || [x.name, x.reviewerName, x.phone, x.claimedBy, x.by].some(v => String(v || '').toLowerCase().includes(q)))
})

type Saring = '' | 'perlu' | KelompokCek
const saring = ref<Saring>('')
const KELOMPOK_LABEL: [KelompokCek, string][] = [
  ['cocok', 'Ada di Google'], ['mirip', 'Nama mirip'], ['tidak', 'Tidak ditemukan'], ['manual', 'Belum bisa dicek'],
]
/** Review queue: the Google buckets count the claims still waiting. */
const opsiSaring = computed<{ value: Saring, label: string }[]>(() => {
  const perlu = dasarDaftar.value.filter(x => x.status === 'diklaim')
  return [
    { value: '', label: `Semua (${dasarDaftar.value.length})` },
    { value: 'perlu', label: `Perlu verifikasi (${perlu.length})` },
    ...(adminSe.value ? KELOMPOK_LABEL.map(([k, l]) => ({ value: k as Saring, label: `${l} (${perlu.filter(x => kelompokCek(x) === k).length})` })) : []),
  ]
})
const daftarTampil = computed(() => dasarDaftar.value
  .filter(x => !saring.value || (x.status === 'diklaim' && (saring.value === 'perlu' || kelompokCek(x) === saring.value)))
  .sort((a, b) => (b.claimedAt || b.at || 0) - (a.claimedAt || a.at || 0)))

const halDaftar = ref(1)
const perHal = ref(10)
const maxHalDaftar = computed(() => Math.max(1, Math.ceil(daftarTampil.value.length / perHal.value)))
const urutDaftar = useUrutTabel(() => kolomDaftar.value)
watch(urutDaftar.versi, () => {
  halDaftar.value = 1
})
const halamanDaftar = computed(() => urutDaftar.terapkan(daftarTampil.value).slice((halDaftar.value - 1) * perHal.value, halDaftar.value * perHal.value))
watch([daftarTampil, perHal], () => {
  halDaftar.value = Math.min(halDaftar.value, maxHalDaftar.value)
})

watch([saring, cariDaftar], () => {
  halDaftar.value = 1
})

const halBelum = ref(1)
const perBelum = ref(10)
const maxHalBelum = computed(() => Math.max(1, Math.ceil(belumTampil.value.length / perBelum.value)))
const urutBelum = useUrutTabel(() => kolomBelum.value)
watch(urutBelum.versi, () => {
  halBelum.value = 1
})
const halamanBelum = computed(() => urutBelum.terapkan(belumTampil.value).slice((halBelum.value - 1) * perBelum.value, halBelum.value * perBelum.value))
watch([belumTampil, perBelum], () => {
  halBelum.value = Math.min(halBelum.value, maxHalBelum.value)
})

const warnaStatus: Record<string, 'success' | 'warning' | 'error' | 'neutral'> = {
  diminta: 'neutral',
  diklaim: 'warning',
  terverifikasi: 'success',
  ditolak: 'error',
}
const labelStatus: Record<string, string> = {
  diminta: 'Diminta',
  diklaim: 'Perlu verifikasi',
  terverifikasi: 'Terverifikasi',
  ditolak: 'Ditolak',
}

const kolomBelum = computed<TableColumn<Reservasi>[]>(() => [
  { accessorKey: 'date', header: 'Tanggal' },
  { accessorKey: 'time', header: 'Jam' },
  { accessorKey: 'name', header: 'Tamu' },
  { accessorKey: 'pax', header: 'Pax' },
  { accessorKey: 'table', header: 'Meja' },
  { accessorKey: 'aksi', header: 'Aksi' },
])

const kolomDaftar = computed<TableColumn<Review>[]>(() => [
  { accessorKey: 'name', header: 'Tamu' },
  { accessorKey: 'reviewerName', header: 'Akun Google' },
  { accessorKey: 'status', header: 'Status' },
  ...(adminSe.value ? [{ accessorKey: 'googleCek', header: 'Cek Google' }] : []),
  { accessorKey: 'aksi', header: 'Aksi' },
])

// --- ask ---------------------------------------------------------------------------
// The note exists the moment the invitation goes out — its presence IS the
// proof of asking. `askedAt` is its own field: `date` later becomes the REVIEW
// date on claim (`:7987-8000`).

const teksAjakan = (nama: string) =>
  `Halo Kak ${nama} 👋\n\nTerima kasih sudah mampir ke *Laksamana Muda* ⚓\nKalau berkenan, boleh bantu kami dengan ulasan Google-nya? Cukup 1 menit 🙏\n\n${cfg.value?.link ?? ''}\n\nUlasan Kakak sangat berarti buat kami 🌟`

async function mintaReview(r: Reservasi) {
  if (!waAktif.value) {
    toast.add({ title: 'Ajakan review lewat WhatsApp sedang dimatikan di Setelan', color: 'error' })
    return
  }
  if (!bolehMinta.value) {
    toast.add({ title: 'Role kamu tidak berhak mengirim ajakan review', color: 'error' })
    return
  }
  if (!cfg.value?.link) {
    toast.add({ title: 'Link Google Review belum diatur — isi dulu di halaman Setelan', color: 'error' })
    return
  }
  try {
    const ada = daftarReview.value.find(x => x.resId === r.id)
    const kini = Date.now()
    const rv: Review = ada
      ? { ...ada, at: kini, askedAt: kini, by: namaSaya.value, askedBy: namaSaya.value }
      : {
          id: uid(), resId: r.id, name: r.name, phone: r.phone, date: r.date || hariIni(),
          status: 'diminta', reviewerName: '', host: '', tableNo: '',
          proofData: '', proofName: '', proof2Data: '', proof2Name: '',
          by: namaSaya.value, at: kini, askedAt: kini, askedBy: namaSaya.value,
          claimedBy: '', claimedAt: 0, verifiedBy: '', verifiedAt: 0, rejectNote: '',
        }
    await putSectionItem('reviews', rv.id, rv, versiReviews.value)
    await reviews.refresh()
    await postAudit({ action: 'Google Review', detail: `Ajakan review dikirim ke ${r.name}` })
    if (r.phone) await waKirim(r.phone, teksAjakan(r.name))
    else toast.add({ title: 'Nomor HP tamu kosong — kirim manual', color: 'error' })
    toast.add({ title: 'Dicatat: ajakan review terkirim', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => reviews.refresh()))) toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
}

async function salinLink() {
  if (!cfg.value?.link) {
    toast.add({ title: 'Link belum diatur', color: 'error' })
    return
  }
  const ok = await waSalin(cfg.value.link)
  toast.add({ title: ok ? 'Link review disalin' : 'Gagal menyalin', color: ok ? 'success' : 'error' })
}

// --- claim form ----------------------------------------------------------------------
// Foto 1 now, Foto 2 may follow (usually H+1) — but nothing verifies without
// Foto 2. Same-account and same-phone guards run across time (`:8098-8123`).

const sheetKlaim = ref(false)
const klaim = reactive({
  id: '', resId: '', nama: '', phone: '', reviewer: '', meja: '', tanggal: hariIni(),
  foto1: null as File | null, namaFoto1: '', foto1Lama: '', namaFoto1Lama: '',
  foto2: null as File | null, namaFoto2: '', foto2Lama: '', namaFoto2Lama: '',
  host: '',
})

function bukaKlaim(rvId = '', resId = '') {
  const semua = daftarReview.value
  const rv = rvId ? semua.find(x => x.id === rvId) : (resId ? semua.find(x => x.resId === resId) : null)
  const r = resId ? (reservasi.value ?? []).find(x => x.id === resId) : null
  Object.assign(klaim, {
    id: rv?.id ?? '', resId: resId || rv?.resId || '',
    nama: rv?.name || r?.name || '', phone: rv?.phone ? tampilPhone(rv.phone) : (r?.phone ? tampilPhone(r.phone) : ''),
    reviewer: rv?.reviewerName || '', meja: rv?.tableNo || '', tanggal: rv?.date || hariIni(),
    foto1: null, namaFoto1: '', foto1Lama: rv?.proofData || '', namaFoto1Lama: rv?.proofName || '',
    foto2: null, namaFoto2: '', foto2Lama: rv?.proof2Data || '', namaFoto2Lama: rv?.proof2Name || '',
    host: rv?.host || namaSaya.value,
  })
  sheetKlaim.value = true
}

function pilihFoto(f: File | null | undefined, mana: 1 | 2) {
  if (f && f.size > 5 * 1024 * 1024) {
    toast.add({ title: 'Foto melebihi 5 MB — kecilkan dulu', color: 'error' })
    return
  }
  if (mana === 1) {
    klaim.foto1 = f ?? null
    klaim.namaFoto1 = f ? f.name : ''
  }
  else {
    klaim.foto2 = f ?? null
    klaim.namaFoto2 = f ? f.name : ''
  }
}

const bacaBerkas = (f: File): Promise<string> => new Promise((resolve, reject) => {
  const fr = new FileReader()
  fr.onload = () => resolve(String(fr.result))
  fr.onerror = () => reject(fr.error)
  fr.readAsDataURL(f)
})

/** Reload the open claim from the newest section after a conflict. */
// The top bar's gold "+" (`?catat=1`) opens the claim form straight away.
const routeRv = useRoute()
onMounted(() => {
  if (routeRv.query.catat === '1') bukaKlaim()
})

async function muatUlangKlaim() {
  await reviews.refresh()
  if (!klaim.id) return
  const rv = daftarReview.value.find(x => x.id === klaim.id)
  if (rv) bukaKlaim(rv.id, rv.resId)
}

async function simpanKlaim() {
  if (!bolehCatat.value) return
  const nama = klaim.nama.trim()
  const reviewer = klaim.reviewer.trim()
  if (!nama) {
    toast.add({ title: 'Nama tamu wajib diisi', color: 'error' })
    return
  }
  if (!reviewer) {
    toast.add({ title: 'Nama akun Google (reviewer) wajib diisi — ini kunci verifikasinya', color: 'error' })
    return
  }
  const adaFoto1 = klaim.foto1 || klaim.foto1Lama
  if (!adaFoto1) {
    toast.add({ title: 'Foto 1 (screenshot review tamu) wajib dilampirkan', color: 'error' })
    return
  }
  const telp = normPhone(klaim.phone)
  const kembar = daftarReview.value.find(x =>
    x.id !== klaim.id
    && ['diklaim', 'terverifikasi'].includes(x.status) && (
      (reviewer && String(x.reviewerName || '').trim().toLowerCase() === reviewer.toLowerCase())
      || (telp && normPhone(x.phone || '') === telp)
    ))
  if (kembar) {
    const samaAkun = reviewer && String(kembar.reviewerName || '').trim().toLowerCase() === reviewer.toLowerCase()
    toast.add({
      title: samaAkun
        ? `Akun Google "${kembar.reviewerName}" sudah pernah diklaim (${kembar.name}, ${tglPendek(kembar.date)}). Satu akun hanya bisa satu review.`
        : `Nomor HP ini sudah pernah mengklaim review (${kembar.name}, ${tglPendek(kembar.date)}).`,
      color: 'error',
    })
    return
  }
  try {
    const lama = klaim.id ? daftarReview.value.find(x => x.id === klaim.id) : null
    const host = lama?.host ? lama.host : namaSaya.value
    const rv: Review = {
      ...lama,
      id: klaim.id || uid(),
      resId: klaim.resId,
      name: nama,
      phone: telp,
      reviewerName: reviewer,
      host,
      tableNo: klaim.meja.trim(),
      date: klaim.tanggal || hariIni(),
      status: 'diklaim',
      proofData: klaim.foto1 ? await bacaBerkas(klaim.foto1) : (lama?.proofData || ''),
      proofName: klaim.foto1 ? klaim.foto1.name : (lama?.proofName || ''),
      proof2Data: klaim.foto2 ? await bacaBerkas(klaim.foto2) : (lama?.proof2Data || ''),
      proof2Name: klaim.foto2 ? klaim.foto2.name : (lama?.proof2Name || ''),
      by: lama?.by || namaSaya.value,
      at: lama?.at || Date.now(),
      askedAt: lama?.askedAt,
      askedBy: lama?.askedBy,
      claimedBy: namaSaya.value,
      claimedAt: Date.now(),
      verifiedBy: '',
      verifiedAt: 0,
      rejectNote: '',
    }
    await putSectionItem('reviews', rv.id, rv, versiReviews.value)
    await reviews.refresh()
    await postAudit({ action: 'Google Review', detail: `Klaim review dicatat: ${nama} (akun: ${reviewer}, host: ${host}, meja: ${rv.tableNo})` })
    sheetKlaim.value = false
    toast.add({ title: 'Klaim dicatat — menunggu manager memverifikasi', color: 'success' })
    void google.cek()
  }
  catch (e) {
    if (!(await tanganiKonflik(e, muatUlangKlaim))) toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
}

// --- verify / reject / delete ----------------------------------------------------------

const sheetVerif = ref(false)
const verifId = ref('')
const verifReview = computed(() => daftarReview.value.find(x => x.id === verifId.value))

/** The review sheet: any claim can be looked at; the buttons follow the rights. */
function bukaVerif(id: string) {
  if (!daftarReview.value.some(x => x.id === id)) return
  verifId.value = id
  sheetVerif.value = true
}

function tolakDariTinjau() {
  sheetVerif.value = false
  bukaTolak(verifId.value)
}
function ubahDariTinjau() {
  const rv = verifReview.value
  if (!rv) return
  sheetVerif.value = false
  bukaKlaim(rv.id, rv.resId)
}
/** A phone row has no buttons: it opens the review sheet when there is something to judge, else the form. */
function ketukBaris(x: Review) {
  if (x.status !== 'diklaim' && x.status !== 'terverifikasi' && bolehCatat.value) bukaKlaim(x.id, x.resId)
  else bukaVerif(x.id)
}

async function verifGo() {
  const id = verifId.value
  sheetVerif.value = false
  if (!id) return
  try {
    const lama = daftarReview.value.find(x => x.id === id)
    if (!lama) {
      toast.add({ title: 'Catatannya tidak ketemu — daftar dimuat ulang', color: 'error' })
      await reviews.refresh()
      return
    }
    if (!lama.proof2Data) {
      toast.add({ title: 'Belum bisa diverifikasi — Foto 2 (bukti poin bertambah) belum dilampirkan.', color: 'error' })
      return
    }
    await putSectionItem('reviews', id, {
      ...lama, ...(lama.googleCek?.jenis === 'cocok' ? { googleReviewId: lama.googleCek.id, googleRating: lama.googleCek.rating } : {}), status: 'terverifikasi', verifiedBy: namaSaya.value, verifiedAt: Date.now(), rejectNote: '',
    }, versiReviews.value)
    await reviews.refresh()
    await postAudit({ action: 'Google Review', detail: `Review ${lama.name} (${lama.reviewerName}) TERVERIFIKASI` })
    toast.add({ title: 'Review terverifikasi', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => reviews.refresh()))) toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
}

const sheetTolak = ref(false)
const tolak = reactive({ id: '', nama: '', alasan: '' })

function bukaTolak(id: string) {
  const rv = daftarReview.value.find(x => x.id === id)
  if (!rv) return
  Object.assign(tolak, { id, nama: rv.name, alasan: '' })
  sheetTolak.value = true
}

async function tolakGo() {
  const id = tolak.id
  sheetTolak.value = false
  if (!id) return
  try {
    const lama = daftarReview.value.find(x => x.id === id)
    if (!lama) {
      toast.add({ title: 'Catatannya tidak ketemu — daftar dimuat ulang', color: 'error' })
      await reviews.refresh()
      return
    }
    await putSectionItem('reviews', id, {
      ...lama, status: 'ditolak', rejectNote: tolak.alasan.trim(), verifiedBy: namaSaya.value, verifiedAt: Date.now(),
    }, versiReviews.value)
    await reviews.refresh()
    await postAudit({ action: 'Google Review', detail: `Review ${lama.name} DITOLAK: ${tolak.alasan.trim()}` })
    toast.add({ title: 'Review ditolak' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => reviews.refresh()))) toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
}

const sheetHapus = ref(false)
const hapusId = ref('')

async function hapusGo() {
  const id = hapusId.value
  sheetHapus.value = false
  if (!id) return
  try {
    const lama = daftarReview.value.find(x => x.id === id)
    await deleteSectionItem('reviews', id, versiReviews.value)
    await reviews.refresh()
    if (lama) await postAudit({ action: 'Google Review', detail: `Catatan review ${lama.name} dihapus` })
    toast.add({ title: 'Dihapus' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => reviews.refresh()))) toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
}
</script>

<template>
  <AppPage
    title="Google review"
    description="Ajakan review ke tamu, klaim, dan verifikasinya."
  >
    <template v-if="bolehBukaSe('review', tingkat)">
      <div class="mb-5 flex flex-wrap items-center gap-3">
        <AppSeg
          v-model="periode.mode"
          size="sm"
          :options="[
            { value: 'hari', label: 'Harian' },
            { value: 'minggu', label: 'Mingguan' },
            { value: 'bulan', label: 'Bulanan' },
          ]"
        />
        <UFormField
          v-if="periode.mode === 'bulan'"
          label="Bulan"
          class="max-w-44 [&_label]:sr-only"
        >
          <AppBulan
            v-model="periode.month"
            class="w-full"
          />
        </UFormField>
        <UFormField
          v-else
          label="Tanggal acuan"
          class="max-w-44 [&_label]:sr-only"
        >
          <AppTanggal
            v-model="periode.date"
            class="w-full"
          />
        </UFormField>
        <span class="text-sm text-muted">Menampilkan data <b>{{ labelPeriode }}</b>{{ periode.mode === 'minggu' ? ' (Senin–Minggu)' : '' }}</span>
        <div class="ms-auto flex gap-2">
          <UButton
            v-if="cfg?.link"
            label="Salin link review"
            color="neutral"
            variant="soft"
            size="sm"
            loading-auto
            @click="salinLink"
          />
          <UButton
            v-if="bolehCatat"
            label="Catat review"
            size="sm"
            @click="bukaKlaim()"
          />
        </div>
      </div>

      <template v-if="panelMintaTampil">
        <AppStatGrid
          :loading="statMemuat"
          :count="3"
        >
          <AppStat
            label="Belum diminta"
            icon="i-lucide-user-round-search"
            :tone="target.belum.length ? 'warning' : 'success'"
            :value="angka(target.belum.length)"
            satuan="tamu"
            sub="datang, belum diajak review"
          />
          <AppStat
            label="Sudah diminta"
            icon="i-lucide-send"
            tone="success"
            :value="angka(target.sudah.length)"
            satuan="tamu"
            sub="ajakan terkirim / klaim tercatat"
          />
          <AppStat
            label="Cakupan"
            icon="i-lucide-scan"
            tone="info"
            :value="angka(target.layak.length ? Math.round(target.sudah.length / target.layak.length * 100) : 0)"
            satuan="%"
            :sub="`${angka(target.sudah.length)} dari ${angka(target.layak.length)} tamu ber-nomor`"
          />
        </AppStatGrid>

        <AppPanel
          title="Tamu belum diminta review"
          :count="belumTampil.length"
          flush
        >
          <div class="px-5 py-4 lg:px-7">
            <UInput
              v-model="cariBelum"
              type="search"
              icon="i-lucide-search"
              placeholder="Cari nama, no. HP, atau meja…"
              aria-label="Cari nama, no. HP, atau meja"
              class="w-full sm:max-w-md"
            />
          </div>
          <div class="hidden border-t border-default lg:block">
            <AppTabel
              :halaman="false"
              :data="halamanBelum"
              :columns="kolomBelum"
              :ui="TABEL_PANEL_UI"
              empty="Semua tamu yang datang sudah diminta review."
              @urut-kolom="urutBelum.tangkap"
            >
              <template #date-cell="{ row }">
                {{ tglPendek(row.original.date) }}
              </template>
              <template #name-cell="{ row }">
                <div class="font-semibold">
                  {{ row.original.name }}
                </div>
                <div class="text-muted">
                  {{ row.original.phone }}
                </div>
              </template>
              <template #aksi-cell="{ row }">
                <UButton
                  v-if="waAktif && bolehMinta"
                  label="Minta review"
                  size="xs"
                  loading-auto
                  @click="mintaReview(row.original)"
                />
                <span
                  v-else
                  class="text-xs text-dimmed"
                >—</span>
              </template>
            </AppTabel>
          </div>
          <div class="divide-y divide-default border-t border-default lg:hidden">
            <AppListRow
              v-for="r in halamanBelum"
              :key="r.id"
              :title="`${r.name} · ${r.pax} pax`"
              :description="`${tglPendek(r.date)} ${r.time} · ${r.table || 'tanpa meja'}`"
              icon="i-lucide-send"
              class="px-5"
            >
              <template #trailing>
                <UButton
                  v-if="waAktif && bolehMinta"
                  label="Minta"
                  size="xs"
                  loading-auto
                  @click="mintaReview(r)"
                />
              </template>
            </AppListRow>
            <p
              v-if="!halamanBelum.length"
              class="px-5 py-5 text-center text-sm text-muted"
            >
              Semua tamu yang datang sudah diminta review.
            </p>
          </div>
          <div
            v-if="belumTampil.length > 10"
            class="border-t border-default px-5 pb-4 pt-1 lg:px-7"
          >
            <AppPager
              v-model:page="halBelum"
              v-model:per="perBelum"
              :total="belumTampil.length"
              :sizes="[10, 25, 50]"
              satuan="tamu"
            />
          </div>
        </AppPanel>
      </template>

      <AppPanel
        :title="`Daftar review${lihatSemua ? '' : ' saya'} — ${labelPeriode}`"
        :count="daftarTampil.length"
        :description="lihatSemua ? undefined : 'Hanya review atas nama Anda sendiri.'"
        flush
      >
        <div class="space-y-4 px-5 py-4 lg:px-7">
          <!-- Cek Google: runs by itself; this strip says what it used and when. -->
          <div
            v-if="adminSe"
            class="flex flex-wrap items-start gap-3 rounded-xl p-4"
            :class="google.galat.value ? 'bg-warning/10' : 'bg-muted'"
            aria-live="polite"
          >
            <UIcon
              :name="google.memuat.value ? 'i-lucide-loader-circle' : google.galat.value ? 'i-lucide-triangle-alert' : 'i-lucide-search-check'"
              class="mt-0.5 size-5 shrink-0"
              :class="[google.memuat.value ? 'animate-spin text-gold-deep' : google.galat.value ? 'text-warning' : 'text-gold-deep']"
            />
            <div class="min-w-0 flex-1 basis-60 text-sm">
              <p class="font-semibold text-highlighted">
                <template v-if="google.memuat.value">
                  Mencocokkan klaim dengan Google Review…
                </template>
                <template v-else-if="google.galat.value">
                  Cek Google belum bisa dijalankan
                </template>
                <template v-else>
                  Cek Google otomatis
                </template>
              </p>
              <p
                v-if="google.galat.value"
                class="text-muted"
              >
                {{ google.galat.value }} Hasil sebelumnya tetap tampil; verifikasi tetap bisa manual.
              </p>
              <template v-else-if="google.info.value">
                <p class="text-muted">
                  {{ google.info.value.syncAt ? `Data Google ditarik ${waktuPendek(google.info.value.syncAt)}` : 'Data Google belum pernah ditarik' }}
                  · diperiksa {{ waktuPendek(google.info.value.pada) }} · ulasan 30 hari terakhir. Hasilnya saran, keputusan tetap lewat <b>Tinjau</b>.
                </p>
                <p
                  v-if="google.info.value.lemah"
                  class="mt-1.5 text-warning"
                >
                  Sumbernya baru Places API (hanya beberapa ulasan per tempat), jadi “Tidak ditemukan” belum berarti palsu. Sambungkan Google Business Profile di modul Konten supaya semua ulasan terbaca.
                </p>
              </template>
              <p
                v-else
                class="text-muted"
              >
                Berjalan sendiri setiap halaman ini dibuka.
              </p>
            </div>
            <UButton
              label="Cek ulang"
              icon="i-lucide-refresh-cw"
              color="neutral"
              variant="outline"
              size="sm"
              :loading="google.memuat.value"
              @click="cekUlang"
            />
          </div>
          <UInput
            v-model="cariDaftar"
            type="search"
            icon="i-lucide-search"
            placeholder="Cari nama tamu, akun Google, atau pencatat…"
            aria-label="Cari nama tamu, akun Google, atau pencatat"
            class="w-full sm:max-w-md"
          />
          <AppChips
            v-model="saring"
            :options="opsiSaring"
          />
        </div>
        <div class="hidden border-t border-default lg:block">
          <AppTabel
            :halaman="false"
            :data="halamanDaftar"
            :columns="kolomDaftar"
            :ui="{ ...TABEL_PANEL_UI, td: `${TABEL_PANEL_UI.td} align-top` }"
            empty="Belum ada catatan review."
            @urut-kolom="urutDaftar.tangkap"
          >
            <template #name-cell="{ row }">
              <div class="max-w-44 whitespace-normal">
                <div class="font-semibold text-highlighted">
                  {{ row.original.name }}
                </div>
                <div class="text-[13px] text-muted">
                  {{ row.original.phone || '-' }}
                </div>
              </div>
            </template>
            <template #reviewerName-cell="{ row }">
              <div class="max-w-52 whitespace-normal">
                <div class="break-words font-semibold text-highlighted">
                  {{ row.original.reviewerName || '—' }}
                </div>
                <div class="text-[13px] text-muted">
                  {{ tglPendek(row.original.date) }}
                </div>
              </div>
            </template>
            <template #status-cell="{ row }">
              <div class="max-w-44 space-y-1 whitespace-normal">
                <AppStatus :color="warnaStatus[row.original.status] ?? 'neutral'">
                  {{ labelStatus[row.original.status] ?? row.original.status }}
                </AppStatus>
                <div class="text-[13px] text-muted">
                  Pencatat: {{ hostDari(row.original) }}
                </div>
                <div
                  v-if="row.original.rejectNote"
                  class="text-xs text-muted"
                >
                  {{ row.original.rejectNote }}
                </div>
                <div
                  v-if="row.original.status === 'diklaim' && !row.original.proof2Data"
                  class="text-xs font-semibold text-warning"
                >
                  Menunggu foto 2
                </div>
              </div>
            </template>
            <template #googleCek-cell="{ row }">
              <div class="w-64">
                <SeCekGoogle
                  v-if="['diklaim', 'terverifikasi'].includes(row.original.status)"
                  :rv="row.original"
                  :dipakai="googleDipakai(daftarReview, row.original)?.name"
                />
                <span
                  v-else
                  class="text-dimmed"
                >—</span>
              </div>
            </template>
            <template #aksi-cell="{ row }">
              <div class="flex flex-nowrap items-center gap-1">
                <UButton
                  v-if="row.original.status === 'diklaim' && bolehVerif"
                  label="Tinjau"
                  icon="i-lucide-search-check"
                  size="xs"
                  @click="bukaVerif(row.original.id)"
                />
                <UButton
                  v-else
                  icon="i-lucide-eye"
                  color="neutral"
                  variant="ghost"
                  size="xs"
                  aria-label="Lihat detail & bukti"
                  title="Lihat detail & bukti"
                  @click="bukaVerif(row.original.id)"
                />
                <UButton
                  v-if="row.original.status !== 'terverifikasi' && bolehCatat"
                  icon="i-lucide-pencil"
                  color="neutral"
                  variant="ghost"
                  size="xs"
                  aria-label="Ubah"
                  title="Ubah"
                  @click="bukaKlaim(row.original.id, row.original.resId)"
                />
                <UButton
                  v-if="bolehHapus"
                  icon="i-lucide-trash-2"
                  color="error"
                  variant="ghost"
                  size="xs"
                  aria-label="Hapus"
                  title="Hapus"
                  @click="hapusId = row.original.id; sheetHapus = true"
                />
              </div>
            </template>
          </AppTabel>
        </div>
        <div class="divide-y divide-default border-t border-default lg:hidden">
          <button
            v-for="x in halamanDaftar"
            :key="x.id"
            type="button"
            class="block w-full px-5 py-4 text-start transition-colors active:bg-elevated"
            @click="ketukBaris(x)"
          >
            <span class="flex items-start justify-between gap-3">
              <span class="min-w-0">
                <span class="block font-semibold text-highlighted">{{ x.name }}</span>
                <span class="block break-words text-sm text-muted">{{ x.reviewerName || 'tanpa akun' }}</span>
                <span class="block text-sm text-muted">{{ tglPendek(x.date) }} · {{ hostDari(x) }}</span>
              </span>
              <AppStatus
                :color="warnaStatus[x.status] ?? 'neutral'"
                size="sm"
              >
                {{ labelStatus[x.status] ?? x.status }}
              </AppStatus>
            </span>
            <SeCekGoogle
              v-if="adminSe && ['diklaim', 'terverifikasi'].includes(x.status)"
              :rv="x"
              :dipakai="googleDipakai(daftarReview, x)?.name"
              class="mt-3"
            />
          </button>
          <p
            v-if="!halamanDaftar.length"
            class="px-5 py-5 text-center text-sm text-muted"
          >
            Belum ada catatan review.
          </p>
        </div>
        <div
          v-if="daftarTampil.length > 10"
          class="border-t border-default px-5 pb-4 pt-1 lg:px-7"
        >
          <AppPager
            v-model:page="halDaftar"
            v-model:per="perHal"
            :total="daftarTampil.length"
            :sizes="[10, 25, 50]"
            satuan="catatan"
          />
        </div>
      </AppPanel>
    </template>
    <p
      v-else
      class="text-muted"
    >
      Tidak ada akses.
    </p>

    <ResponsiveSheet
      v-model:open="sheetKlaim"
      title="Catat Google Review"
      description="Isi sesuai screenshot review tamu. Baru dihitung ke target setelah diverifikasi manager."
    >
      <div class="space-y-3">
        <p class="rounded-lg border border-default bg-default p-3 text-sm text-muted">
          Nama: <b>{{ klaim.host }}</b> — poin masuk ke akun ini.
        </p>
        <UFormField
          label="Nama tamu"
          required
        >
          <UInput
            v-model="klaim.nama"
            size="xl"
            class="w-full"
          />
        </UFormField>
        <UFormField label="No. WhatsApp">
          <UInput
            v-model="klaim.phone"
            inputmode="numeric"
            size="xl"
            class="w-full"
          />
        </UFormField>
        <UFormField
          label="Nama akun Google (reviewer)"
          required
        >
          <UInput
            v-model="klaim.reviewer"
            placeholder="Nama yang tampil di review"
            size="xl"
            class="w-full"
          />
        </UFormField>
        <UFormField label="No. meja / bill (opsional)">
          <UInput
            v-model="klaim.meja"
            placeholder="mis. 12 atau B-0345"
            size="xl"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Tanggal review">
          <AppTanggal
            v-model="klaim.tanggal"
            size="xl"
            class="w-full"
          />
        </UFormField>
        <UFormField label="1) Screenshot review tamu (wajib)">
          <UFileUpload
            :model-value="klaim.foto1"
            accept="image/*"
            label="Pilih foto"
            description="Gambar, maks 5 MB"
            @update:model-value="(f) => pilihFoto(f, 1)"
          >
            <p class="mt-1 text-xs text-muted">
              {{ klaim.namaFoto1 || klaim.namaFoto1Lama || 'belum ada' }}
            </p>
          </ufileupload>
        </UFormField>
        <UFormField label="2) Bukti poin bertambah (menyusul)">
          <UFileUpload
            :model-value="klaim.foto2"
            accept="image/*"
            label="Pilih foto"
            description="Gambar, maks 5 MB"
            @update:model-value="(f) => pilihFoto(f, 2)"
          >
            <p class="mt-1 text-xs text-muted">
              {{ klaim.namaFoto2 || klaim.namaFoto2Lama || 'belum ada' }}. Layar Google “poin bertambah” biasanya baru muncul H+1. Klaim belum bisa diverifikasi sebelum Foto 2 dilampirkan.
            </p>
          </ufileupload>
        </UFormField>
      </div>
      <template #footer>
        <UButton
          label="Simpan klaim"
          size="xl"
          loading-auto
          @click="simpanKlaim"
        />
        <UButton
          label="Batal"
          color="neutral"
          variant="ghost"
          size="xl"
          @click="sheetKlaim = false"
        />
      </template>
    </ResponsiveSheet>

    <SeTinjauReview
      v-model:open="sheetVerif"
      :rv="verifReview"
      :pencatat="verifReview ? hostDari(verifReview) : ''"
      :dipakai="verifReview ? googleDipakai(daftarReview, verifReview)?.name : undefined"
      :boleh-verif="bolehVerif && verifReview?.status === 'diklaim'"
      :boleh-ubah="bolehCatat && verifReview?.status !== 'terverifikasi'"
      @verifikasi="verifGo"
      @tolak="tolakDariTinjau"
      @ubah="ubahDariTinjau"
    />

    <ResponsiveSheet
      v-model:open="sheetTolak"
      :title="`Tolak review — ${tolak.nama}`"
    >
      <UFormField label="Alasan (mis. tidak ditemukan di Google)">
        <UTextarea
          v-model="tolak.alasan"
          :rows="3"
          size="xl"
          class="w-full"
        />
      </UFormField>
      <template #footer>
        <UButton
          label="Tolak review"
          color="error"
          size="xl"
          loading-auto
          @click="tolakGo"
        />
        <UButton
          label="Batal"
          color="neutral"
          variant="ghost"
          size="xl"
          @click="sheetTolak = false"
        />
      </template>
    </ResponsiveSheet>

    <ResponsiveSheet
      v-model:open="sheetHapus"
      title="Hapus catatan review"
    >
      <p class="text-sm text-muted">
        Hapus catatan ini? Tindakan ini tercatat di Log Activity.
      </p>
      <template #footer>
        <UButton
          label="Hapus"
          color="error"
          size="xl"
          loading-auto
          @click="hapusGo"
        />
        <UButton
          label="Batal"
          color="neutral"
          variant="ghost"
          size="xl"
          @click="sheetHapus = false"
        />
      </template>
    </ResponsiveSheet>
  </AppPage>
</template>
