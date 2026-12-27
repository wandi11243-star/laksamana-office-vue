<!--
  Tab "Denah & booking" of a ticketed event: what is left, search, the plan,
  and the counter (book, pay now or later, take payment, cancel, lock).
  The server decides what is free; this screen only asks and redraws.
-->
<script setup lang="ts">
import { useEventListener, useLocalStorage, useScrollLock } from '@vueuse/core'
import { apiErrorMessage } from '~/composables/useApi'
import { createEvent, getEvent, patchEvent, removeEvent } from '~/composables/useEvent'
import type { KelasTiket } from '~/composables/useEvent'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { cocokGedung } from '~/utils/event-3d/ruang'
import { JENIS_PESANAN, catatanEkstra, daftarMeja, ekstraKosong, ekstraPerMeja, kunciMeja, isiEkstra, STATUS_KURSI, cocokKursi, denahDisaring, isiMeja, namaMeja, sudahDibayar } from '~/utils/event-denah'
import { tempatRombongan } from '~/utils/event-rombongan'
import type { TempatRombongan } from '~/utils/event-rombongan'
import type { JenisPesanan, BuktiBayar, ObjekDenah, PesananTiket, SaringDenah, SaringStatus } from '~/utils/event-denah'
import { JUMLAH_KURSI_REGULER, JUMLAH_MEJA_REGULER, KELAS_REGULER_MEJA, bisaMejaReguler, pasangMejaReguler, sisaTanpaKursi } from '~/utils/event-reguler'
import { angka, rupiah } from '~/utils/format'
import { versiDari } from '~/utils/versi'

const props = defineProps<{ eventId: string, bolehUbah: boolean, kasir: boolean, bolehKunci?: boolean }>()
const emit = defineEmits<{ berubah: [] }>()

const toast = useToast()
const loket = useLoketTiket(() => props.eventId)
const { data, error, status, refresh } = useAsyncData(`event-tix-denah-${props.eventId}`, () => loket.denah())

const objek = computed(() => data.value?.objects ?? [])
const semuaKursi = computed(() => objek.value.filter(o => o.kind !== 'area' && o.kind !== 'table'))
const bookingById = computed(() => new Map((data.value?.bookings ?? []).map(b => [b.id, b])))
// ── extra chairs, shown at the table they stand at ──
const ekstraMeja = computed(() => ekstraPerMeja(data.value?.bookings ?? []))
const jumlahEkstra = computed(() => new Map([...ekstraMeja.value].map(([k, isi]) =>
  [k, isi.reduce((n, x) => n + x.ekstra.reduce((t, e) => t + e.qty, 0), 0)])))
const pilihanMeja = computed(() => daftarMeja(objek.value))
const kelasById = computed(() => new Map((data.value?.classes ?? []).map(k => [k.id, k])))
const kelasBerdiri = computed(() => (data.value?.classes ?? []).filter(k => !k.seated))
/** Unpaid bookings without a seat have nowhere on the plan, so they are listed. */

// ── floor, search, filters ──
const lantaiAda = computed(() => [...new Set(objek.value.map(o => o.floor))].sort())
const lantai = ref('1')
watch(lantaiAda, (l) => {
  if (l.length && !l.includes(lantai.value)) lantai.value = l[0]!
})
const saring = reactive<SaringDenah>({ q: '', kolom: 'semua', area: '', status: '' })
const KOLOM: { value: SaringDenah['kolom'], label: string }[] = [
  { value: 'semua', label: 'Semua kolom' },
  { value: 'meja', label: 'Meja' },
  { value: 'kursi', label: 'Nomor kursi' },
  { value: 'nama', label: 'Nama' },
  { value: 'hp', label: 'Nomor HP' },
]
const pilihanArea = computed(() => [{ value: 'semua', label: 'Semua area' }, ...[...new Set(semuaKursi.value.map(k => k.area).filter(Boolean))].map(a => ({ value: a, label: a }))])
const pilihanStatus = [{ value: 'semua', label: 'Semua status' }, { value: 'penuh', label: 'Kursi penuh' }, ...Object.entries(STATUS_KURSI).map(([value, s]) => ({ value, label: s.label }))]
const areaPilih = computed({ get: () => saring.area || 'semua', set: v => (saring.area = v === 'semua' ? '' : v) })
const statusPilih = computed({ get: () => saring.status || 'semua', set: v => (saring.status = v === 'semua' ? '' : v as SaringStatus) })
const hasil = computed(() => (denahDisaring(saring) ? semuaKursi.value.filter(k => cocokKursi(k, saring, bookingById.value.get(k.order_id ?? ''))) : null))
const cocok = computed(() => {
  const h = hasil.value && new Set(hasil.value.map(k => k.id))
  if (!butuhB.value) return h
  // the free seats of every place the group fits in, on each floor
  return new Set([...tempatLantai.value.values()].flat().flatMap(t => t.kosong).map(k => k.id).filter(id => !h || h.has(id)))
})
// ── version A (as it was) or B (the redesign), side by side for the owner to compare; remembered on this device. A stays the default until they choose. ──
const versi = useLocalStorage<'a' | 'b'>('lm-denah-versi', 'a')
const versiB = computed(() => versi.value === 'b')
/** "Butuh berapa kursi?"; 0 = not asked. */
const butuh = ref(0)
const butuhB = computed(() => (versiB.value ? butuh.value : 0))
const objekArea = computed(() => (saring.area ? objek.value.filter(o => o.kind === 'area' || o.area === saring.area) : objek.value))
const tempatLantai = computed(() => new Map(lantaiAda.value.map(l => [l, tempatRombongan(objekArea.value.filter(o => o.floor === l), butuhB.value)])))
const tempat = computed(() => tempatLantai.value.get(lantai.value) ?? [])
// one question at a time: a status and a group size would hide each other's answer
watch(butuh, (n) => {
  if (n) saring.status = ''
})
watch(() => saring.status, (s) => {
  if (s) butuh.value = 0
})
/** Take the offered seats; the same place again lets them go. */
function pilihTempat(t: TempatRombongan) {
  if (props.bolehUbah) {
    const sama = dipilih.value.size === t.kursi.length && t.kursi.every(k => dipilih.value.has(k.id))
    dipilih.value = new Set(sama ? [] : t.kursi.map(k => k.id))
  }
  ;(mode3d.value ? tiga : peta).value?.keObjek(t.kursi[0]!)
}
const penuh = ref(false)
const kunciGulir = useScrollLock(import.meta.client ? document.body : null)
const penuhB = computed(() => penuh.value && versiB.value && !mode3d.value)
watch(penuhB, (p) => {
  kunciGulir.value = p
  if (!p) penuh.value = false
})
onBeforeUnmount(() => (kunciGulir.value = false))
useEventListener(window, 'keydown', (e) => {
  if (e.key === 'Escape' && penuhB.value && !viewBuka.value && !document.querySelector('[role="dialog"], [role="menu"], [role="listbox"]')) penuh.value = false
})
// the line with the answers takes its room from the plan, not from the screen
watch(() => [Boolean(butuhB.value), Boolean(saring.q.trim())], () => {
  if (penuhB.value) peta.value?.paskan()
}, { flush: 'post' })

const peta = ref<{ paskan: () => void, keObjek: (o: ObjekDenah) => void, letakKursi: (id: string) => { x: number, y: number, px: number } | undefined }>()
const tiga = ref<{ keObjek: (o: ObjekDenah) => void, selesai: () => void, lihat: () => void, siap: boolean, sedangView: boolean }>()
// ── 2D or 3D, remembered on this device; 3D only for a plan that fits the building ──
const tampilanDenah = useLocalStorage<'2d' | '3d'>('lm-denah-tampilan', '2d')
const bisa3d = computed(() => cocokGedung(objek.value))
const mode3d = computed(() => bisa3d.value && tampilanDenah.value === '3d')
/** Jump to the first match, on this floor if it has one. */
async function keHasil() {
  const k = hasil.value?.find(x => x.floor === lantai.value) ?? hasil.value?.[0]
  if (!k) return
  lantai.value = k.floor
  await nextTick()
  ;(mode3d.value ? tiga : peta).value?.keObjek(k)
}
let tunda: ReturnType<typeof setTimeout> | undefined
watch(saring, () => {
  clearTimeout(tunda)
  // in 3D a status only lights its seats up; the camera moves for a search
  if (mode3d.value && !saring.q.trim()) return
  tunda = setTimeout(keHasil, 400)
})

// ── picking seats ──
const dipilih = ref(new Set<string>())
const kursiDipilih = computed(() => semuaKursi.value.filter(k => dipilih.value.has(k.id)))
// a refetch can show a picked seat as taken: it leaves the selection
watch(semuaKursi, (ks) => {
  const bebas = new Set(ks.filter(k => k.status === 'free').map(k => k.id))
  dipilih.value = new Set([...dipilih.value].filter(id => bebas.has(id)))
})
const lihatBooking = ref('')
const lihatKunci = ref<ObjekDenah>()
function tekanKursi(k: ObjekDenah) {
  if (k.status === 'free') {
    if (!props.bolehUbah) return
    const s = new Set(dipilih.value)
    if (!s.delete(k.id)) s.add(k.id)
    dipilih.value = s
  }
  else if (k.order_id && bookingById.value.has(k.order_id)) bukaBooking(k.order_id)
  else if (k.status === 'locked') lihatKunci.value = k
  else toast.add({ title: `Kursi ${k.label}: ${STATUS_KURSI[k.status!].label}.` })
}
/** An empty table picks all its seats; a used one first shows who sits there. */
function tekanMeja(kursi: ObjekDenah[]) {
  const cocokMeja = butuhB.value ? tempat.value.find(t => t.id === kunciMeja(kursi[0]!)) : undefined
  if (cocokMeja) return pilihTempat(cocokMeja)
  if (kursi.some(k => k.status !== 'free') || ekstraMeja.value.has(kunciMeja(kursi[0]!))) lihatMeja.value = { floor: kursi[0]!.floor, meja: kursi[0]!.meja }
  else pilihKursi(kursi)
}
const lihatMeja = ref<{ floor: string, meja: string }>()
const mejaBuka = computed({ get: () => Boolean(lihatMeja.value), set: (v) => {
  if (!v) lihatMeja.value = undefined
} })
const kursiMeja = computed(() => semuaKursi.value.filter(k => k.floor === lihatMeja.value?.floor && k.meja === lihatMeja.value.meja))
const ekstraDiMeja = computed(() => (lihatMeja.value ? ekstraMeja.value.get(kunciMeja(lihatMeja.value)) ?? [] : []))
const tamuMeja = computed(() => isiMeja(kursiMeja.value, ekstraDiMeja.value))
const orangEkstra = computed(() => ekstraDiMeja.value.reduce((n, x) => n + x.ekstra.reduce((t, e) => t + e.qty, 0), 0))
/** One more chair at this table: for a group that sits there, or for a new guest. */
const tambahEkstra = ref<{ pesanan: PesananTiket, meja: { floor: string, meja: string, kelas: string } }>()
const bisaEkstra = (orderId: string) => {
  const b = bookingById.value.get(orderId)
  return Boolean(props.bolehUbah && b?.channel && ['Paid', 'Pending'].includes(b.status) && !(b.refund && b.status !== 'Refunded'))
}
function ekstraKeGrup(orderId: string) {
  const p = pesananDari(orderId)
  if (!p || !lihatMeja.value) return
  tambahEkstra.value = { pesanan: p, meja: { ...lihatMeja.value, kelas: kursiMeja.value[0]?.class_id ?? '' } }
  lihatMeja.value = undefined
}
function ekstraTamuBaru() {
  if (!lihatMeja.value) return
  const isian = { ...ekstraKosong(kunciMeja(lihatMeja.value), kursiMeja.value[0]?.class_id ?? ''), qty: 1 }
  dipilih.value = new Set()
  lihatMeja.value = undefined
  bukaForm('kursi')
  form.value.ekstra = isian
}
async function ekstraTersimpan() {
  tambahEkstra.value = undefined
  await sesudahUbah()
}
const kosongMeja = computed(() => kursiMeja.value.filter(k => k.status === 'free'))
function bukaDariMeja(orderId: string) {
  lihatMeja.value = undefined
  bukaBooking(orderId)
}
function pilihDariMeja() {
  pilihKursi(kosongMeja.value)
  lihatMeja.value = undefined
}
function pilihKursi(bebas: ObjekDenah[]) {
  if (!props.bolehUbah) return
  const s = new Set(dipilih.value)
  const semua = bebas.every(k => s.has(k.id))
  for (const k of bebas) {
    if (semua) s.delete(k.id)
    else s.add(k.id)
  }
  dipilih.value = s
}
// ── "View": the stage from the picked seats, over the 2D plan or inside the 3D one ──
/** The 3D scene is there, seen or not; it stays once it was loaded. */
const muat3d = ref(false)
const viewBuka = ref(false)
watch(mode3d, (m) => {
  if (m) muat3d.value = true
}, { immediate: true })
function view() {
  if (mode3d.value) return tiga.value?.lihat()
  muat3d.value = true
  viewBuka.value = true
}
// get the hall ready once the crew stops clicking: building it takes a moment, and must not hold up the next click
let siapkan: ReturnType<typeof setTimeout> | undefined
watch(() => dipilih.value.size, (n) => {
  clearTimeout(siapkan)
  if (n && bisa3d.value && !muat3d.value) siapkan = setTimeout(() => (muat3d.value = true), 1200)
})
onBeforeUnmount(() => clearTimeout(siapkan))

const hargaKursi = (k: ObjekDenah) => kelasById.value.get(k.class_id ?? '')?.price ?? 0
const totalDipilih = computed(() => kursiDipilih.value.reduce((a, k) => a + hargaKursi(k), 0))

// ── the booking form ──
const baru = () => ({ channel: 'on_the_spot', nama: '', hp: '', email: '', jenis: 'paket' as JenisPesanan, voucher: '', ekstra: ekstraKosong(), metode: 'qris_bri', nominal: '', izin: '', alasanBayar: '', harga: {} as Record<string, string>, alasanHarga: '', berdiri: 1, hargaBerdiri: '', promo: 'tanpa', bukti: null as File | null })
const form = ref(baru())
const lembar = ref<'' | 'kursi' | 'berdiri'>('')
const lembarBuka = computed({ get: () => lembar.value !== '', set: v => (lembar.value = v ? lembar.value : '') })
/** One key per booking attempt: pressing again after a lost answer cannot book twice. */
let kunciKirim = ''
const kunciBaru = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
const kelasDipilih = ref('')
const kelasStanding = computed(() => kelasBerdiri.value.find(k => k.id === kelasDipilih.value)
  ?? kelasBerdiri.value.find(k => k.free > 0) ?? kelasBerdiri.value[0])
const tombolStanding = computed(() => (kelasBerdiri.value.length > 1 ? 'Tiket standing' : `${kelasStanding.value?.name} standing`))
function gantiKelas(id: string) {
  kelasDipilih.value = id
  form.value.hargaBerdiri = String(kelasStanding.value?.price ?? 0)
}
function bukaForm(jenis: 'kursi' | 'berdiri') {
  form.value = baru()
  hargaSpesial.value = ''
  for (const k of kursiDipilih.value) form.value.harga[k.id] = String(hargaKursi(k))
  // picked at one table: an extra chair goes there too
  const [satu, ...lainnya] = new Set(kursiDipilih.value.filter(k => k.meja).map(kunciMeja))
  if (satu && !lainnya.length) form.value.ekstra = ekstraKosong(satu, kursiDipilih.value[0]?.class_id ?? '')
  form.value.hargaBerdiri = String(kelasStanding.value?.price ?? 0)
  kunciKirim = kunciBaru()
  lembar.value = jenis
}
const gratis = computed(() => form.value.metode === 'compliment')
/** one special price for every ticket of a meal-voucher booking */
const hargaSpesial = ref('')
function isiHargaSpesial(v: string) {
  hargaSpesial.value = v
  form.value.promo = 'tanpa'
  for (const id of Object.keys(form.value.harga)) form.value.harga[id] = v
  form.value.hargaBerdiri = v
}
const qtyBerdiri = computed(() => Math.max(1, Math.floor(Number(form.value.berdiri) || 1)))
// ── promo: picked in the form, priced by the server; this is the preview ──
const promoBuka = ref(false)
const promoAktif = computed(() => (data.value?.promos ?? []).filter(p => p.active))
const promo = computed(() => (gratis.value ? undefined : promoAktif.value.find(p => p.id === form.value.promo)))
/** One line per seat, or the single standing line. */
const hitungPromo = computed(() => promo.value
  ? hargaPromo(promo.value, lembar.value === 'berdiri'
      ? [{ classId: kelasStanding.value?.id ?? '', list: kelasStanding.value?.price ?? 0, qty: qtyBerdiri.value }]
      : kursiDipilih.value.map(k => ({ classId: k.class_id ?? '', list: hargaKursi(k), qty: 1 })))
  : undefined)
const promoKursi = computed(() => new Map(kursiDipilih.value.flatMap((k, i) => {
  const h = lembar.value === 'kursi' ? hitungPromo.value?.harga[i] : null
  return h == null ? [] : [[k.id, h] as const]
})))
const promoBerdiri = computed(() => (lembar.value === 'berdiri' ? hitungPromo.value?.harga[0] ?? null : null))
const nilaiKursi = (k: ObjekDenah) => promoKursi.value.get(k.id) ?? (Number(form.value.harga[k.id]) || 0)
const isianEkstra = computed(() => isiEkstra(form.value.ekstra, data.value?.classes ?? [], gratis.value))
const totalForm = computed(() => {
  if (gratis.value) return 0
  const ekstra = (isianEkstra.value?.qty ?? 0) * (isianEkstra.value?.price ?? 0)
  return ekstra + (lembar.value === 'berdiri'
    ? promoBerdiri.value ?? (Number(form.value.hargaBerdiri) || 0) * qtyBerdiri.value
    : kursiDipilih.value.reduce((a, k) => a + nilaiKursi(k), 0))
})
// a promo price is not a price typed over: it needs no reason
const hargaDiubah = computed(() => !gratis.value && (lembar.value === 'berdiri'
  ? promoBerdiri.value === null && (Number(form.value.hargaBerdiri) || 0) !== (kelasStanding.value?.price ?? 0)
  : kursiDipilih.value.some(k => !promoKursi.value.has(k.id) && (Number(form.value.harga[k.id]) || 0) !== hargaKursi(k))))
// unticked = a counter sale, paid in full now; ticked = may wait or pay a part
const pesanDulu = computed({ get: () => form.value.channel === 'pesan_dulu', set: (v: boolean) => (form.value.channel = v ? 'pesan_dulu' : 'on_the_spot') })
watch(() => form.value.channel, (c) => {
  form.value.metode = c === 'pesan_dulu' ? 'belum' : 'qris_bri'
  form.value.nominal = ''
})
const dibayar = computed(() => (['belum', 'compliment'].includes(form.value.metode) ? 0 : Number(form.value.nominal) || totalForm.value))
/** shown after a booking that took money */
const bukti = ref<BuktiBayar>()

const sibuk = ref('')
/** Run one write; the button stays busy until the plan has been read again. */
async function jalankan(nama: string, aksi: () => Promise<unknown>, pesan: string) {
  if (sibuk.value) return false
  sibuk.value = nama
  try {
    await aksi()
    await refresh()
    emit('berubah')
    toast.add({ title: pesan, color: 'success' })
    return true
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
    await refresh()
    return false
  }
  finally {
    sibuk.value = ''
  }
}

async function simpan() {
  const f = form.value
  const salah = !f.nama.trim()
    ? 'Nama pemesan wajib diisi.'
    : lembar.value === 'kursi' && !kursiDipilih.value.length && !isianEkstra.value
      ? 'Isi jumlah orang di kursi ekstra.'
      : isianEkstra.value && !isianEkstra.value.note
        ? 'Pilih meja atau isi catatan kursi ekstra.'
        : gratis.value && (!f.izin.trim() || !f.alasanBayar.trim())
          ? 'Compliment wajib mencantumkan pemberi izin dan alasan.'
          : hargaDiubah.value && !f.alasanHarga.trim()
            ? 'Harga diubah: alasan wajib diisi.'
            : promo.value?.type === 'gratis' && hitungPromo.value?.pesan
              ? hitungPromo.value.pesan
              : dibayar.value > totalForm.value ? `Nominal melebihi total ${rupiah(totalForm.value)}.` : ''
  if (salah) return toast.add({ title: salah, color: 'error' })

  const berdiri = lembar.value === 'berdiri'
  const harga = (nilai: number, asal: number) => (!gratis.value && nilai !== asal ? { price: nilai, reason: f.alasanHarga.trim() } : {})
  let hasil: BuktiBayar | undefined
  const kirim = () => loket.booking({
    key: kunciKirim,
    channel: f.channel,
    name: f.nama.trim(),
    phone: f.hp.trim(),
    email: f.email.trim() || undefined,
    ticket_only: f.jenis === 'tiket_saja',
    open_bill: f.jenis === 'open_bill',
    voucher_makan: f.jenis === 'voucher_makan',
    voucher: f.voucher.trim() || undefined,
    extra: isianEkstra.value ? [isianEkstra.value] : [],
    promo_id: promo.value?.id,
    seats: berdiri ? [] : kursiDipilih.value.map(k => ({ id: k.id, ...(promoKursi.value.has(k.id) ? {} : harga(Number(f.harga[k.id]) || 0, hargaKursi(k))) })),
    general: berdiri && kelasStanding.value
      ? [{ class_id: kelasStanding.value.id, qty: qtyBerdiri.value, ...(promoBerdiri.value === null ? harga(Number(f.hargaBerdiri) || 0, kelasStanding.value.price) : {}) }]
      : [],
    ...(f.metode === 'belum' ? {} : { payment: { method: f.metode, amount: pesanDulu.value && f.nominal ? Number(f.nominal) : undefined, approver: f.izin.trim(), reason: f.alasanBayar.trim() } }),
  })
  const berkas = ['belum', 'compliment'].includes(f.metode) ? null : f.bukti
  const ok = await jalankan('simpan', async () => {
    const o = await kirim()
    // the booking stands even when the slip does not arrive: it can be added from the order
    if (berkas) {
      await loket.unggahBukti(o.id, berkas).catch((e) => {
        toast.add({ title: `Pesanan tersimpan, tapi bukti bayar gagal diunggah: ${apiErrorMessage(e)} Unggah lagi dari rincian pesanan.`, color: 'warning', duration: 10000 })
      })
    }
    const paid = sudahDibayar(o)
    if (paid) hasil = { nama: f.nama.trim(), hp: f.hp.trim(), dibayar: paid, sisa: o.payment_status === 'Paid' ? 0 : o.total - paid }
  }, f.metode === 'belum' ? 'Kursi ditahan — belum bayar.' : 'Tersimpan.')
  if (ok) {
    bukti.value = hasil
    lembar.value = ''
    dipilih.value = new Set()
    butuh.value = 0
    tiga.value?.selesai()
  }
}

/** Version B keeps what the counter rarely needs in one menu. */
const menuB = computed(() => [
  [
    ...(props.bolehUbah && kelasStanding.value ? [{ label: tombolStanding.value, icon: 'i-lucide-plus', onSelect: () => bukaForm('berdiri') }] : []),
    ...(props.bolehUbah && !kursiDipilih.value.length ? [{ label: 'Kursi ekstra', icon: 'i-lucide-armchair', onSelect: () => bukaForm('kursi') }] : []),
    ...(bolehAturDenah.value ? [{ label: `Promo${promoAktif.value.length ? ` (${promoAktif.value.length})` : ''}`, icon: 'i-lucide-tag', onSelect: () => { promoBuka.value = true } }] : []),
  ],
  bolehAturDenah.value
    ? [
        ...(bisaReguler.value ? [{ label: 'Pasang meja Reguler', icon: 'i-lucide-armchair', onSelect: () => { regulerBuka.value = true } }] : []),
        { label: 'Ubah denah', icon: 'i-lucide-pencil-ruler', onSelect: () => { void bukaEditor() } },
        { label: 'Template', icon: 'i-lucide-copy', onSelect: () => { templatBuka.value = true } },
      ]
    : [],
].filter(g => g.length))

const alasanKunci = ref('')
async function kunci() {
  if (!alasanKunci.value.trim()) return toast.add({ title: 'Isi alasan mengunci kursi.', color: 'error' })
  const ids = kursiDipilih.value.map(k => k.id)
  if (await jalankan('kunci', () => loket.kunci(ids, true, alasanKunci.value.trim()), `${ids.length} kursi dikunci.`)) {
    lembar.value = ''
    alasanKunci.value = ''
    dipilih.value = new Set()
  }
}
const kunciBuka = computed({ get: () => Boolean(lihatKunci.value), set: (v) => {
  if (!v) lihatKunci.value = undefined
} })
async function bukaKunci() {
  const k = lihatKunci.value
  if (k && await jalankan('buka', () => loket.kunci([k.id], false, ''), `Kursi ${k.label} dibuka lagi.`)) lihatKunci.value = undefined
}
/** Reservasi sells like a cashier but may lock and unlock too. */
const bisaKunci = computed(() => props.bolehUbah && (props.bolehKunci || !props.kasir))
/** Every locked seat of the opened table, released in one go. */
const terkunciMeja = computed(() => kursiMeja.value.filter(k => k.status === 'locked'))
const alasanTerkunci = computed(() => [...new Set(terkunciMeja.value.map(k => k.lock_reason).filter(Boolean))].join(', '))
async function bukaKunciMeja() {
  const ids = terkunciMeja.value.map(k => k.id)
  if (ids.length && await jalankan('buka', () => loket.kunci(ids, false, ''), `${angka(ids.length)} kursi dibuka lagi.`)) lihatMeja.value = undefined
}

// ── an existing booking ──
function pesananDari(id: string): PesananTiket | undefined {
  const b = bookingById.value.get(id)
  if (!b) return undefined
  return { ...b, box_office: b.channel !== '', seats: semuaKursi.value.filter(k => k.order_id === b.id) }
}
const pesanan = computed(() => pesananDari(lihatBooking.value))
const bukaBooking = (id: string) => (lihatBooking.value = id)
async function sesudahUbah() {
  await refresh()
  emit('berubah')
}

// the door scan and other counters change seats: read again while the tab is being looked at
let detak: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  detak = setInterval(() => {
    if (document.visibilityState === 'visible' && !sibuk.value && !lembar.value && !ubahDenah.value && !lihatBooking.value) void refresh()
  }, 20000)
})
onBeforeUnmount(() => clearInterval(detak))

const pasang = () => jalankan('denah', () => loket.pasangDenah(), 'Denah Lantai 1 dan 2 terpasang. Isi harga di tab Kelas tiket.')

// ── the plan itself (planners only) ──
const bolehAturDenah = computed(() => props.bolehUbah && !props.kasir)
const templatBuka = ref(false)
const ubahDenah = ref(false)
const adaTerpakai = computed(() => semuaKursi.value.some(k => k.status !== 'free'))
/** Drawn before this feature: seats are not tied to a table, so tables cannot be clicked. */
const denahLama = computed(() => semuaKursi.value.length > 0 && semuaKursi.value.every(k => !k.meja))
const pesanDenahLama = computed(() => {
  const terpakai = semuaKursi.value.filter(k => k.status !== 'free').length
  if (terpakai) return `Denah ini hanya bisa diganti selama belum ada kursi terpakai, padahal ${angka(terpakai)} kursi sudah terjual, dipesan, atau dikunci. Acara ini tetap memakai denah lama.`
  return bolehAturDenah.value
    ? 'Denah tiket berisi Lantai 1 dan Lantai 2, dengan meja yang bisa diklik. Tekan Ganti denah lalu pilih Denah bawaan.'
    : 'Denah tiket berisi Lantai 1 dan Lantai 2. Gantinya lewat menu Event, Ticketing, oleh tim Event.'
})
// ── Regular of Lantai 2: drawn chairs become tables with numbered seats ──
const kelasReguler = computed(() => kelasBerdiri.value.find(k => /^regul/i.test(k.name)))
const bisaReguler = computed(() => bolehAturDenah.value && Boolean(kelasReguler.value) && bisaMejaReguler(objek.value))
const regulerBuka = ref(false)
async function pasangReguler() {
  const k = kelasReguler.value
  if (!k) return
  let kuotaGagal = ''
  const ok = await jalankan('reguler', async () => {
    // from what the server has now: the plan and what is left of the class
    const [kini, lama] = await Promise.all([loket.denah(), getEvent<KelasTiket>('ticket-classes', k.id)])
    const sisa = kini.classes.find(c => c.id === k.id) ?? k
    const ada = kini.classes.find(c => c.seated && c.name === KELAS_REGULER_MEJA)
    const { price, benefit, description, sale_start, sale_end } = lama.data
    const baru = ada
      ? null
      : await createEvent<KelasTiket>('ticket-classes', {
          event_id: props.eventId, name: KELAS_REGULER_MEJA, price, quota: 0, sold: 0, is_seated: true, benefit, description, sale_start, sale_end, createdAt: Date.now(), updatedAt: Date.now(),
        })
    try {
      await loket.simpanDenah(kini.version, pasangMejaReguler(kini.objects, ada?.id ?? baru!.data.id))
    }
    catch (e) {
      // no seats, no class: leave nothing half done
      if (baru) await removeEvent('ticket-classes', baru.data.id, versiDari(baru)).catch(() => {})
      throw e
    }
    // the seats now count for the class, so fewer tickets go without one
    await patchEvent('ticket-classes', k.id, { quota: sisaTanpaKursi(sisa), updatedAt: Date.now() }, versiDari(lama))
      .catch(e => (kuotaGagal = apiErrorMessage(e)))
  }, `${angka(JUMLAH_KURSI_REGULER)} kursi Reguler di Lantai 2 siap dipesan.`)
  if (!ok) return
  regulerBuka.value = false
  lantai.value = '2'
  if (kuotaGagal) toast.add({ title: `Kuota ${k.name} tanpa kursi belum dikurangi: ${kuotaGagal} Ubah di tab Kelas tiket.`, color: 'warning', duration: 12000 })
}

/** The editor starts from what the server has now, not from a screen left open. */
async function bukaEditor() {
  await refresh()
  if (!error.value) {
    dipilih.value = new Set()
    ubahDenah.value = true
  }
}
async function sesudahDenah() {
  await sesudahUbah()
  ubahDenah.value = false
}
</script>

<template>
  <div>
    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      :title="apiErrorMessage(error)"
      class="mb-4"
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
      v-else-if="!data && status !== 'success'"
      class="h-96 w-full"
    />

    <AppPanel
      v-else-if="!semuaKursi.length"
      title="Denah & booking"
      icon="i-lucide-armchair"
    >
      <p class="text-sm text-muted">
        Event ini belum punya denah. Denah bawaan berisi Lantai 1 (kursi VIP) dan Lantai 2 (kursi Regular+), dengan Regular tanpa kursi.
      </p>
      <UButton
        v-if="bolehUbah && !kasir"
        color="primary"
        icon="i-lucide-layout-grid"
        class="mt-3 min-h-11"
        :loading="sibuk === 'denah'"
        @click="pasang"
      >
        {{ sibuk === 'denah' ? 'Memproses…' : 'Pasang denah bawaan' }}
      </UButton>
      <UButton
        v-if="bolehUbah && kelasStanding"
        color="neutral"
        variant="outline"
        icon="i-lucide-plus"
        class="ms-2 mt-3 min-h-11"
        @click="bukaForm('berdiri')"
      >
        {{ tombolStanding }}
      </UButton>
      <UButton
        v-if="bolehAturDenah"
        color="neutral"
        variant="outline"
        icon="i-lucide-copy"
        class="ms-2 mt-3 min-h-11"
        @click="templatBuka = true"
      >
        Pakai template lain
      </UButton>
    </AppPanel>

    <template v-else>
      <UAlert
        v-if="data!.reservations.length"
        color="warning"
        variant="soft"
        icon="i-lucide-triangle-alert"
        :title="`${angka(data!.reservations.length)} reservasi meja ada di lantai yang dijual acara ini`"
        class="mb-4"
      >
        <template #description>
          Pindahkan di Reservasi supaya meja tidak terpakai dua kali:
          {{ data!.reservations.slice(0, 8).map(r => `${r.name} (${r.time}, meja ${r.table || '—'}, ${r.pax} orang)`).join('; ') }}<template v-if="data!.reservations.length > 8">
            ; dan {{ angka(data!.reservations.length - 8) }} lagi
          </template>.
        </template>
      </UAlert>
      <UAlert
        v-if="denahLama"
        color="warning"
        variant="soft"
        icon="i-lucide-layout-grid"
        title="Event ini masih memakai denah lama"
        :description="pesanDenahLama"
        :actions="bolehAturDenah && !adaTerpakai ? [{ label: 'Ganti denah', color: 'primary', onClick: () => { templatBuka = true } }] : []"
        class="mb-4"
      />
      <div class="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <dl
          v-if="versiB"
          class="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm text-muted max-sm:order-last"
        >
          <div
            v-for="k in data!.categories"
            :key="k.key"
            :title="`${k.price_min === k.price_max ? '' : 'Mulai '}${rupiah(k.price_min)}`"
            class="flex items-baseline gap-1.5"
          >
            <dt>{{ k.name }}</dt>
            <dd class="num">
              <b :class="k.free ? 'text-highlighted' : 'text-error'">{{ angka(k.free) }}</b> / {{ angka(k.total) }} kosong
            </dd>
          </div>
          <div class="flex items-baseline gap-1.5">
            <dt>Belum lunas</dt>
            <dd class="num">
              <b class="text-highlighted">{{ angka(data!.unpaid.count) }} pesanan</b> · {{ rupiah(data!.unpaid.amount) }}
            </dd>
          </div>
        </dl>
        <AppSeg
          v-model="versi"
          class="ms-auto"
          :options="[{ value: 'a', label: 'Versi A', title: 'Tampilan denah yang sekarang' }, { value: 'b', label: 'Versi B', title: 'Usulan tampilan baru' }]"
        />
      </div>
      <div
        v-if="!versiB"
        class="mb-4 grid grid-cols-2 gap-3 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none"
      >
        <AppStat
          v-for="k in data!.categories"
          :key="k.key"
          :label="`${k.name} tersedia`"
          :value="angka(k.free)"
          :sub="`dari ${angka(k.total)} · ${k.price_min === k.price_max ? '' : 'mulai '}${rupiah(k.price_min)}`"
          :tone="k.free ? 'success' : 'error'"
        />
        <AppStat
          label="Belum lunas"
          :value="angka(data!.unpaid.count)"
          satuan="pesanan"
          :sub="rupiah(data!.unpaid.amount)"
          tone="warning"
        />
      </div>

      <!-- one box for the plan and the booking bar: version B can put both on the whole screen -->
      <div :class="penuhB ? 'fixed inset-0 z-30 overflow-auto bg-default [&>section]:mb-0 [&>section]:rounded-none [&>section]:shadow-none' : 'contents'">
        <AppPanel
          :title="versiB ? undefined : 'Denah & booking'"
          :icon="versiB ? undefined : 'i-lucide-armchair'"
        >
          <EventDenahKop
            v-if="versiB"
            v-model:lantai="lantai"
            v-model:tampilan="tampilanDenah"
            v-model:area="areaPilih"
            v-model:butuh="butuh"
            v-model:saring="saring"
            :objek="objekArea"
            :lantai-ada="lantaiAda"
            :pilihan-area="pilihanArea"
            :kolom="KOLOM"
            :bisa3d="bisa3d"
            :dipilih="dipilih"
            :tempat="tempat"
            :cocok="hasil?.length ?? null"
            :menu="menuB"
            :penuh="penuhB"
            @cari="keHasil"
            @pilih="pilihTempat"
            @penuh="penuh = !penuh"
          />
          <div
            v-if="!versiB"
            class="mb-3 flex flex-wrap items-center gap-2"
          >
            <AppSeg
              v-model="lantai"
              :options="lantaiAda.map(l => ({ value: l, label: `Lantai ${l}` }))"
            />
            <AppSeg
              v-if="bisa3d"
              v-model="tampilanDenah"
              :options="[{ value: '2d', label: '2D', icon: 'i-lucide-map' }, { value: '3d', label: '3D', icon: 'i-lucide-box' }]"
            />
            <UButton
              v-if="bolehUbah && kelasStanding"
              color="neutral"
              variant="outline"
              icon="i-lucide-plus"
              class="min-h-11"
              @click="bukaForm('berdiri')"
            >
              {{ tombolStanding }}
            </UButton>
            <UButton
              v-if="bolehUbah && !kursiDipilih.length"
              color="neutral"
              variant="outline"
              icon="i-lucide-armchair"
              class="min-h-11"
              @click="bukaForm('kursi')"
            >
              Kursi ekstra
            </UButton>
            <UButton
              v-if="bolehAturDenah"
              color="neutral"
              variant="outline"
              icon="i-lucide-tag"
              class="min-h-11"
              @click="promoBuka = true"
            >
              Promo{{ promoAktif.length ? ` (${promoAktif.length})` : '' }}
            </UButton>
            <template v-if="bolehAturDenah">
              <UButton
                v-if="bisaReguler"
                color="neutral"
                variant="outline"
                icon="i-lucide-armchair"
                class="min-h-11"
                @click="regulerBuka = true"
              >
                Pasang meja Reguler
              </UButton>
              <UButton
                color="neutral"
                variant="outline"
                icon="i-lucide-pencil-ruler"
                class="min-h-11 lg:ms-auto"
                @click="bukaEditor"
              >
                Ubah denah
              </UButton>
              <UButton
                color="neutral"
                variant="outline"
                icon="i-lucide-copy"
                class="min-h-11"
                @click="templatBuka = true"
              >
                Template
              </UButton>
            </template>
          </div>
          <div
            v-if="!versiB"
            class="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-[10rem_minmax(0,1fr)_12rem_12rem]"
          >
            <USelect
              v-model="saring.kolom"
              :items="KOLOM"
              aria-label="Cari di kolom"
              class="w-full"
            />
            <UInput
              v-model="saring.q"
              icon="i-lucide-search"
              placeholder="Cari meja, kursi, nama, atau nomor HP"
              class="w-full"
              @keyup.enter="keHasil"
            />
            <USelect
              v-model="areaPilih"
              :items="pilihanArea"
              aria-label="Area"
              class="w-full"
            />
            <USelect
              v-if="!mode3d"
              v-model="statusPilih"
              :items="pilihanStatus"
              aria-label="Status"
              class="w-full"
            />
          </div>
          <p
            v-if="!versiB && hasil && !(mode3d && !saring.q.trim() && !saring.area)"
            class="mb-2 text-xs text-muted num"
            role="status"
          >
            {{ hasil.length ? `${angka(hasil.length)} kursi cocok` : 'Tidak ada kursi yang cocok.' }}<template v-if="hasil.length">
              · {{ lantaiAda.map(l => `Lantai ${l}: ${hasil!.filter(k => k.floor === l).length}`).join(', ') }}
            </template>
          </p>
          <EventDenahPeta
            v-if="!mode3d"
            ref="peta"
            :objek="objek.filter(o => o.floor === lantai)"
            :dipilih="dipilih"
            :cocok="cocok"
            :ekstra="jumlahEkstra"
            :baru="versiB"
            :penuh="penuhB"
            @kursi="tekanKursi"
            @meja="tekanMeja"
          />
          <LazyEventDenah3D
            v-if="mode3d || (bisa3d && muat3d)"
            ref="tiga"
            v-model:terbuka="viewBuka"
            v-model:lantai="lantai"
            v-model:status="saring.status"
            :view="!mode3d"
            :letak="id => peta?.letakKursi(id)"
            :objek="objek"
            :dipilih="dipilih"
            :cocok="cocok"
            :ekstra="jumlahEkstra"
            :kelas="data!.classes"
            :area="saring.area"
            :boleh-pilih="bolehUbah"
            @kursi="tekanKursi"
            @meja="tekanMeja"
            @pilih="pilihKursi"
            @booking="bukaForm('kursi')"
            @ke2d="tampilanDenah = '2d'"
            @hilang="muat3d = false"
          >
            <template #pilihan>
              <span
                v-if="kursiDipilih.length"
                class="flex flex-wrap items-center gap-2 rounded-panel bg-default p-2.5 shadow-xl"
              >
                <span class="px-1 text-sm max-sm:w-full"><b class="text-highlighted num">{{ kursiDipilih.length }} kursi</b> · <span class="num">{{ rupiah(totalDipilih) }}</span></span>
                <UButton
                  color="neutral"
                  variant="outline"
                  icon="i-lucide-eye"
                  class="min-h-11"
                  @click="view"
                >
                  View
                </UButton>
                <UButton
                  color="neutral"
                  variant="outline"
                  class="min-h-11"
                  @click="dipilih = new Set()"
                >
                  Batal
                </UButton>
                <UButton
                  color="primary"
                  class="min-h-11"
                  @click="bukaForm('kursi')"
                >
                  Booking
                </UButton>
              </span>
            </template>
          </LazyEventDenah3D>
        </AppPanel>

        <div
          v-if="kursiDipilih.length"
          :class="penuhB ? 'mx-3 max-lg:bottom-3! lg:bottom-1.5!' : ''"
          class="sticky bottom-20 z-10 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-panel border border-default bg-default p-3 shadow-lg lg:bottom-4"
        >
          <span class="text-sm"><b class="text-highlighted num">{{ kursiDipilih.length }} kursi</b> · <span class="num">{{ rupiah(totalDipilih) }}</span></span>
          <span class="flex gap-2">
            <UButton
              v-if="bisa3d"
              color="neutral"
              variant="outline"
              icon="i-lucide-eye"
              class="min-h-11"
              :loading="viewBuka && !tiga?.siap"
              :disabled="viewBuka || tiga?.sedangView"
              @click="view"
            >
              View
            </UButton>
            <UButton
              color="neutral"
              variant="outline"
              class="min-h-11"
              @click="dipilih = new Set()"
            >
              Batal
            </UButton>
            <UButton
              color="primary"
              class="min-h-11"
              @click="bukaForm('kursi')"
            >
              Booking
            </UButton>
          </span>
        </div>
      </div>
    </template>

    <ResponsiveSheet
      v-model:open="lembarBuka"
      :title="lembar === 'berdiri' ? 'Tiket standing' : kursiDipilih.length ? `Booking ${kursiDipilih.length} kursi` : 'Booking kursi ekstra'"
      detail
    >
      <div class="grid gap-3">
        <div class="grid gap-3 sm:grid-cols-2">
          <UFormField
            label="Nama"
            required
          >
            <UInput
              v-model="form.nama"
              class="w-full"
            />
          </UFormField>
          <UFormField label="No. HP">
            <UInput
              v-model="form.hp"
              type="tel"
              inputmode="tel"
              class="w-full"
            />
          </UFormField>
        </div>

        <UFormField
          label="Email (opsional)"
          help="Kalau diisi, pembeli bisa membuka tiketnya di situs tiket dengan email ini."
        >
          <UInput
            v-model="form.email"
            type="email"
            inputmode="email"
            class="w-full"
          />
        </UFormField>

        <UFormField
          v-if="promoAktif.length && !gratis"
          class="min-w-0"
          label="Promo"
          :help="promo ? hitungPromo?.pesan || ringkasPromo(promo) : undefined"
        >
          <USelect
            v-model="form.promo"
            :items="[{ value: 'tanpa', label: 'Tanpa promo' }, ...promoAktif.map(p => ({ value: p.id, label: p.name }))]"
            class="w-full"
          />
        </UFormField>

        <template v-if="lembar === 'berdiri'">
          <UFormField
            v-if="kelasBerdiri.length > 1"
            label="Kelas tiket"
          >
            <USelect
              :model-value="kelasStanding?.id"
              :items="kelasBerdiri.map(k => ({ value: k.id, label: `${k.name} — ${rupiah(k.price)} (sisa ${k.free})` }))"
              class="w-full"
              @update:model-value="gantiKelas"
            />
          </UFormField>
          <div class="grid gap-3 sm:grid-cols-2">
            <UFormField :label="`Jumlah tiket (sisa ${kelasStanding?.free ?? 0})`">
              <UInput
                v-model.number="form.berdiri"
                type="number"
                min="1"
                class="w-full"
              />
            </UFormField>
            <UFormField :label="promoBerdiri === null ? 'Harga per tiket' : 'Harga promo (total)'">
              <AppNominal
                :model-value="promoBerdiri === null ? form.hargaBerdiri : promoBerdiri"
                :disabled="gratis || promoBerdiri !== null"
                @update:model-value="form.hargaBerdiri = $event"
              />
            </UFormField>
          </div>
        </template>
        <div
          v-else
          class="grid gap-2 sm:grid-cols-2"
        >
          <UFormField
            v-for="k in kursiDipilih"
            :key="k.id"
            :label="`Lt.${k.floor}${k.meja ? ` · ${k.meja}` : ''} · Kursi ${k.label} (${kelasById.get(k.class_id ?? '')?.name ?? '-'})`"
          >
            <AppNominal
              :model-value="promoKursi.get(k.id) ?? form.harga[k.id]"
              :disabled="gratis || promoKursi.has(k.id)"
              @update:model-value="form.harga[k.id] = $event"
            />
          </UFormField>
        </div>
        <UFormField
          v-if="hargaDiubah"
          label="Alasan harga diubah"
          required
        >
          <UInput
            v-model="form.alasanHarga"
            class="w-full"
          />
        </UFormField>

        <div>
          <p class="mb-1.5 text-sm font-semibold text-highlighted">
            Menu tamu
          </p>
          <div
            class="grid grid-cols-2 gap-2 sm:grid-cols-4"
            role="radiogroup"
            aria-label="Menu tamu"
          >
            <UButton
              v-for="j in JENIS_PESANAN"
              :key="j.value"
              :color="form.jenis === j.value ? 'primary' : 'neutral'"
              :variant="form.jenis === j.value ? 'solid' : 'outline'"
              role="radio"
              :aria-checked="form.jenis === j.value"
              class="min-h-12 justify-center px-2 text-center text-xs whitespace-normal sm:text-sm"
              @click="form.jenis = j.value as JenisPesanan"
            >
              {{ j.label }}
            </UButton>
          </div>
        </div>
        <UFormField
          v-if="form.jenis === 'voucher_makan' && !gratis"
          label="Harga spesial per tiket"
          help="Mengisi harga semua tiket pesanan ini. Harga bebas."
        >
          <AppNominal
            :model-value="hargaSpesial"
            class="w-full"
            @update:model-value="isiHargaSpesial"
          />
        </UFormField>
        <EventKursiEkstra
          v-model="form.ekstra"
          :kelas="data?.classes ?? []"
          :meja="pilihanMeja"
          :gratis="gratis"
        />
        <UFormField
          label="Nomor voucher snack"
          help="Boleh dikosongkan. Bonus, tidak menambah tagihan."
        >
          <UInput
            v-model="form.voucher"
            maxlength="200"
            placeholder="Misalnya 001, 002, 003"
            class="w-full"
          />
        </UFormField>
        <UCheckbox
          v-model="pesanDulu"
          label="Booking, belum bayar"
          description="Tamu bayar nanti. Kalau sudah kasih DP, pilih metodenya lalu isi nominal."
          class="min-h-11 items-center"
        />
        <p class="text-sm">
          Total <b class="text-base text-highlighted num">{{ rupiah(totalForm) }}</b>
        </p>
        <EventBayarPilih
          v-model:metode="form.metode"
          v-model:nominal="form.nominal"
          v-model:izin="form.izin"
          v-model:alasan="form.alasanBayar"
          v-model:berkas="form.bukti"
          :sisa="totalForm"
          :boleh-dp="pesanDulu"
          :boleh-belum="pesanDulu"
        />

        <div
          v-if="lembar === 'kursi' && kursiDipilih.length && bisaKunci"
          class="flex flex-wrap items-end gap-2 border-t border-default pt-3"
        >
          <UFormField
            label="Atau kunci kursi (tidak dijual)"
            class="min-w-48 flex-1"
          >
            <UInput
              v-model="alasanKunci"
              placeholder="Alasan, mis. sponsor"
              class="w-full"
            />
          </UFormField>
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-lock"
            :loading="sibuk === 'kunci'"
            :disabled="Boolean(sibuk)"
            @click="kunci"
          >
            Kunci
          </UButton>
        </div>
      </div>
      <template #footer>
        <UButton
          color="primary"
          class="col-span-2 min-h-12 justify-center"
          :loading="sibuk === 'simpan'"
          :disabled="Boolean(sibuk)"
          @click="simpan"
        >
          {{ sibuk === 'simpan' ? 'Memproses…' : form.metode === 'belum' ? 'Tahan kursi (belum bayar)' : form.metode === 'compliment' ? 'Simpan compliment' : `${dibayar < totalForm ? 'Terima DP' : 'Terima lunas'} ${rupiah(dibayar)}` }}
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          class="max-lg:hidden"
          @click="lembar = ''"
        >
          Batal
        </UButton>
      </template>
    </ResponsiveSheet>

    <EventBayarSelesai
      :bukti="bukti"
      @tutup="bukti = undefined"
    />

    <EventDenahEditor
      v-if="ubahDenah && data"
      :event-id="eventId"
      :denah="data"
      @selesai="sesudahDenah"
      @tutup="ubahDenah = false"
    />
    <EventPromo
      v-if="bolehAturDenah && data"
      v-model:open="promoBuka"
      :event-id="eventId"
      :promos="data.promos ?? []"
      :kelas="data.classes"
      :segarkan="refresh"
    />
    <EventDenahTemplat
      v-if="bolehAturDenah"
      v-model:open="templatBuka"
      :event-id="eventId"
      :ada-denah="Boolean(semuaKursi.length)"
      :ada-terpakai="adaTerpakai"
      @selesai="sesudahUbah"
    />

    <ResponsiveSheet
      v-if="bolehAturDenah && kelasReguler"
      v-model:open="regulerBuka"
      title="Pasang meja Reguler di Lantai 2"
      description="Kursi Reguler yang sekarang hanya gambar diganti meja sungguhan."
    >
      <ul class="grid list-disc gap-2 ps-5 text-sm">
        <li>
          {{ angka(JUMLAH_MEJA_REGULER) }} meja seperti di Input Reservasi (51–55, 61–69, 71–75, 81–87), 4 kursi per meja. {{ angka(JUMLAH_KURSI_REGULER) }} kursinya bernomor dan dipesan seperti kursi lain.
        </li>
        <li>
          Harga mengikuti {{ kelasReguler.name }}: <span class="num">{{ rupiah(kelasReguler.price) }}</span> per kursi.
        </li>
        <li>
          Tiket {{ kelasReguler.name }} tanpa kursi turun dari <span class="num">{{ angka(kelasReguler.total) }}</span> menjadi <span class="num">{{ angka(sisaTanpaKursi(kelasReguler)) }}</span>. Yang sudah dipesan tetap berlaku.
        </li>
      </ul>
      <template #footer>
        <UButton
          color="primary"
          class="min-h-11"
          :loading="sibuk === 'reguler'"
          :disabled="Boolean(sibuk)"
          @click="pasangReguler"
        >
          {{ sibuk === 'reguler' ? 'Memproses…' : `Pasang ${angka(JUMLAH_MEJA_REGULER)} meja` }}
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          class="min-h-11"
          @click="regulerBuka = false"
        >
          Batal
        </UButton>
      </template>
    </ResponsiveSheet>

    <EventPesananLembar
      :pesanan="pesanan"
      :event-id="eventId"
      :boleh-ubah="bolehUbah"
      @tutup="lihatBooking = ''"
      @selesai="sesudahUbah"
    />

    <EventTambahKursi
      v-if="tambahEkstra"
      :pesanan="tambahEkstra.pesanan"
      :meja="tambahEkstra.meja"
      :event-id="eventId"
      @tutup="tambahEkstra = undefined"
      @selesai="ekstraTersimpan"
    />

    <ResponsiveSheet
      v-model:open="mejaBuka"
      :title="namaMeja(lihatMeja?.meja ?? '')"
      :description="`${angka(kursiMeja.length - kosongMeja.length)} dari ${angka(kursiMeja.length)} kursi terisi${orangEkstra ? ` · +${angka(orangEkstra)} ekstra` : ''}`"
      detail
    >
      <ul class="grid gap-3">
        <li
          v-for="t in tamuMeja"
          :key="t.orderId || t.status"
          class="grid min-w-0 gap-2 rounded-panel border-2 border-accented p-3"
        >
          <component
            :is="bookingById.has(t.orderId) ? 'button' : 'div'"
            :type="bookingById.has(t.orderId) ? 'button' : undefined"
            class="flex min-h-14 w-full min-w-0 items-center justify-between gap-3 text-left"
            @click="bookingById.has(t.orderId) && bukaDariMeja(t.orderId)"
          >
            <span class="grid min-w-0 gap-1">
              <b class="break-words text-lg text-highlighted">{{ bookingById.get(t.orderId)?.name ?? STATUS_KURSI[t.status].label }}</b>
              <span
                v-if="t.nomor.length"
                class="num text-base font-semibold text-highlighted"
              >{{ angka(t.nomor.length) }} kursi: {{ t.nomor.join(', ') }}</span>
              <span
                v-for="e in t.ekstra"
                :key="e.line"
                class="num text-base font-semibold break-words text-highlighted"
              >+{{ angka(e.qty) }} ekstra<template v-if="catatanEkstra(e)">: {{ e.note }}</template><template v-if="!e.price"> (free)</template></span>
              <span
                v-if="bookingById.has(t.orderId)"
                class="num text-base text-toned"
              >{{ STATUS_KURSI[t.status].label }}<template v-if="bookingById.get(t.orderId)!.arrived"> · masuk {{ bookingById.get(t.orderId)!.arrived }}/{{ bookingById.get(t.orderId)!.tickets }}</template><template v-if="bookingById.get(t.orderId)!.remaining"> · <b class="text-error">sisa {{ rupiah(bookingById.get(t.orderId)!.remaining) }}</b></template></span>
            </span>
            <UIcon
              v-if="bookingById.has(t.orderId)"
              name="i-lucide-chevron-right"
              class="size-6 shrink-0 text-muted"
            />
          </component>
          <div
            v-if="t.status === 'locked'"
            class="flex flex-wrap items-center justify-between gap-2"
          >
            <span class="min-w-0 break-words text-sm text-muted">{{ alasanTerkunci || 'Tidak dijual.' }}</span>
            <UButton
              v-if="bisaKunci"
              color="primary"
              icon="i-lucide-lock-open"
              class="ms-auto min-h-11"
              :loading="sibuk === 'buka'"
              :disabled="Boolean(sibuk)"
              @click="bukaKunciMeja"
            >
              {{ sibuk === 'buka' ? 'Memproses…' : `Buka kunci ${angka(t.nomor.length)} kursi` }}
            </UButton>
            <span
              v-else
              class="text-sm text-muted"
            >Dibuka oleh tim Event atau Reservasi.</span>
          </div>
          <div
            v-if="bookingById.has(t.orderId)"
            class="flex flex-wrap items-center justify-between gap-2"
          >
            <EventJenisTiket
              :ticket-only="bookingById.get(t.orderId)!.ticket_only"
              :open-bill="bookingById.get(t.orderId)!.open_bill"
              :voucher="bookingById.get(t.orderId)!.voucher"
              :voucher-makan="bookingById.get(t.orderId)!.voucher_makan"
              size="lg"
            />
            <EventTandaiMasuk
              v-if="pesananDari(t.orderId)"
              :pesanan="pesananDari(t.orderId)!"
              :event-id="eventId"
              :segarkan="sesudahUbah"
              class="ms-auto min-h-11"
              @selesai="lihatMeja = undefined"
            />
            <EventTandaiMasuk
              v-if="pesananDari(t.orderId)"
              batal
              :pesanan="pesananDari(t.orderId)!"
              :event-id="eventId"
              :segarkan="sesudahUbah"
              class="min-h-11"
              @selesai="lihatMeja = undefined"
            />
            <UButton
              v-if="bisaEkstra(t.orderId)"
              color="neutral"
              variant="outline"
              icon="i-lucide-plus"
              class="min-h-11"
              @click="ekstraKeGrup(t.orderId)"
            >
              Kursi ekstra
            </UButton>
          </div>
        </li>
      </ul>
      <template #footer>
        <UButton
          v-if="bolehUbah && kosongMeja.length"
          color="primary"
          class="min-h-11"
          @click="pilihDariMeja"
        >
          Pilih {{ angka(kosongMeja.length) }} kursi kosong
        </UButton>
        <UButton
          v-if="bolehUbah"
          color="neutral"
          variant="outline"
          icon="i-lucide-user-plus"
          class="min-h-11 justify-center"
          @click="ekstraTamuBaru"
        >
          Ekstra tamu baru
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          class="min-h-11"
          @click="lihatMeja = undefined"
        >
          Tutup
        </UButton>
      </template>
    </ResponsiveSheet>

    <ResponsiveSheet
      v-model:open="kunciBuka"
      :title="`Kursi ${lihatKunci?.label ?? ''} dikunci`"
      :description="lihatKunci?.lock_reason || 'Tidak dijual.'"
    >
      <template #footer>
        <UButton
          v-if="bisaKunci"
          color="primary"
          :loading="sibuk === 'buka'"
          :disabled="Boolean(sibuk)"
          @click="bukaKunci"
        >
          Buka kunci
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          @click="lihatKunci = undefined"
        >
          Tutup
        </UButton>
      </template>
    </ResponsiveSheet>
  </div>
</template>
