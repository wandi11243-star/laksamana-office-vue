<!--
  Stock › Ordering › Form Order Belanja (old `deploy/stock/ordering/index.html:164-166,262-329`).

  "Pengajuan Order Barang Baru" (Tahap 1): PIC from the session with their
  division (read-only), arrival date (tomorrow by default + Hari ini/Besok/Lusa),
  material lines picked from the stock master — searchable per row or from
  category tiles (StockPilihBahan, like the Marketing Menu Kalkulator) — and
  "N baris siap dikirim". Quantities take decimals (0,1). The batch choice (Baru vs Gabung, old `:894-899`) lives
  in the confirmation sheet, as on the old screen's "Konfirmasi Pesanan".
-->
<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { NAMA_DIVISI_ACC, bolehUbahOrdering, catatLog, createBatch, gudangDariBatch, joinableBatches, useProdukStock, useVendorStock } from '~/composables/useStock'
import { batchSetim, judulBatch, namaOtomatis, pilihanBatch } from '~/utils/batch-stock'
import { geserJumlah, tulisAngka } from '~/utils/angka'
import { cacheSegar } from '~/utils/cache'
import { apiErrorMessage } from '~/composables/useApi'
import { isAdminOf } from '~/composables/useMe'
import { hariIni, tambahHari, tglPendek, ymdLokal } from '~/utils/format'
import { SATUAN_TERSEDIA, bahanUntukPemesan, satuanTerbesar, timDariKeterangan } from '~/utils/stock-catat'
import { namaHariTgl, vendorBuka, vendorTutupTgl } from '~/utils/vendor-tutup'

definePageMeta({ access: ['ordering'] })

const me = useMe()
const toast = useToast()
/** Old ORD_PERM_DEFAULT: "Check-in saja" may not submit shopping orders (the server refuses too). */
const bolehUbah = computed(() => bolehUbahOrdering('order'))

// The PIC's division, as the old form showed it under the name ("Keterangan Bar").
const divisi = computed(() => (me.value?.tim ?? []).map(t => t.label).join(', ') || me.value?.keterangan || '')

const produkQ = useProdukStock()
const produk = computed(() => produkQ.data.value?.rows ?? [])
// What this account may order: its division's items + shared ones; Ordering admins / Office see all.
const produkPilih = computed(() => bahanUntukPemesan(produk.value, { keterangan: me.value?.keterangan, semua: isAdminOf(me.value, 'ordering') }))
const daftarNama = computed(() => produk.value.map(p => p.nama))
const satuanOf = (nama: string) => {
  const p = produk.value.find(x => x.nama === nama)
  return (p?.satuan as string[] | undefined)?.length ? (p!.satuan as string[]) : SATUAN_TERSEDIA
}
/** Pre-selected unit: the biggest one of the item (a bottle, not ml). */
function satuanBawaan(nama: string) {
  const p = produk.value.find(x => x.nama === nama) as unknown as Record<string, unknown> | undefined
  const daftar = satuanOf(nama)
  return satuanTerbesar(daftar, p ? { satuan: p.satuan, satuanDasar: p.satuanDasar, isi: p.isi, packIsi: p.packIsi } : undefined) || daftar[0] || ''
}
// Row search: one list grouped under category labels (empty category → Lainnya).
const opsiBahan = computed(() => {
  const grup = new Map<string, string[]>()
  for (const p of produkPilih.value) {
    if (p.aktif === false) continue
    const k = (p.kategori || '').trim() || 'Lainnya'
    grup.set(k, [...(grup.get(k) ?? []), p.nama])
  }
  return [...grup.entries()]
    .sort(([a], [b]) => (a === 'Lainnya' ? 1 : b === 'Lainnya' ? -1 : a.localeCompare(b, 'id')))
    .map(([k, nama]) => [{ type: 'label' as const, label: k, value: `kategori:${k}` }, ...nama.sort((a, b) => a.localeCompare(b, 'id')).map(n => ({ label: n, value: n }))])
})

const tgl = ref(tambahHari(hariIni(), 1))
const pintas = [
  { label: 'Hari ini', value: hariIni() },
  { label: 'Besok', value: tambahHari(hariIni(), 1) },
  { label: 'Lusa', value: tambahHari(hariIni(), 2) },
]

/** `qty` is a number, or the bare number string of AppAngka ("0.1"). */
interface BarisOrder { k: number, item: string, qty: number | string, unit: string, note: string }
let nomor = 0
const baris = ref<BarisOrder[]>([])
function barisBaru(item = ''): BarisOrder {
  return { k: ++nomor, item, qty: 5, unit: item ? satuanBawaan(item) : SATUAN_TERSEDIA[0]!, note: '' }
}
function tambahBaris() {
  baris.value.push(barisBaru())
}
/** From the button above the list: the new row opens right under it, not below a long form. */
function tambahBarisAtas() {
  baris.value.unshift(barisBaru())
}
function hapusBaris(k: number) {
  if (baris.value.length <= 1) {
    toast.add({ title: 'Minimal satu baris', description: 'Kosongkan isinya kalau tidak dipakai.', color: 'warning' })
    return
  }
  baris.value = baris.value.filter(b => b.k !== k)
}
function naikkan(b: BarisOrder) {
  b.qty = geserJumlah(b.qty, 1)
}
function turunkan(b: BarisOrder) {
  b.qty = geserJumlah(b.qty, -1)
}
function pilihBahan(b: BarisOrder, nama: string) {
  b.item = nama
  b.unit = satuanBawaan(nama)
}
// Like the old form: three empty rows ready, qty default 5.
tambahBaris()
tambahBaris()
tambahBaris()

const siap = computed(() => baris.value.filter(b => b.item.trim() && (Number(b.qty) || 0) > 0))

/**
 * Owner, Dec 2026: the item's vendor is closed on the arrival date and no other
 * vendor of it is open. A note only: the order can still be sent. (With an open
 * backup Purchasing moves the line, so nothing is said.) The vendor list loads
 * quietly; without it there is simply no note.
 */
const vendorQ = useVendorStock()
const petaVendor = computed(() => Object.fromEntries((vendorQ.data.value?.rows ?? []).map(v => [v.nama, v])))
const vendorLibur = computed(() => {
  const m = new Map<string, string>()
  for (const { item } of baris.value) {
    const p = item ? produk.value.find(x => x.nama === item) : undefined
    if (!p?.utama || p.sumber === 'ck' || p.sumber === 'bar') continue
    if (vendorTutupTgl(petaVendor.value[p.utama], tgl.value) && !vendorBuka(petaVendor.value, p.utama, p.cadangan, tgl.value).length) m.set(item, p.utama)
  }
  return m
})
const jmlLibur = computed(() => siap.value.filter(b => vendorLibur.value.has(b.item)).length)

// --- category picker ----------------------------------------------------------
const pemilih = ref<{ open: boolean, k: number | null }>({ open: false, k: null })
const namaDiForm = computed(() => baris.value.map(b => b.item).filter(Boolean))
function bukaPemilih(k: number | null = null) {
  pemilih.value = { open: true, k }
}
function pakaiPilihan(nama: string[]) {
  const k = pemilih.value.k
  if (k !== null) {
    const b = baris.value.find(x => x.k === k)
    if (b && nama[0]) pilihBahan(b, nama[0])
    return
  }
  // Multi pick: unticked names leave the form, new names fill empty rows first.
  const pilih = new Set(nama)
  let sisa = baris.value.filter(b => !b.item || pilih.has(b.item))
  const ada = new Set(sisa.map(b => b.item).filter(Boolean))
  for (const n of nama) {
    if (ada.has(n)) continue
    const kosong = sisa.find(b => !b.item)
    if (kosong) pilihBahan(kosong, n)
    else sisa = [...sisa, barisBaru(n)]
  }
  baris.value = sisa.length ? sisa : [barisBaru()]
}

// --- batch (chosen in the confirmation sheet) ------------------------------------
const mode = ref<'baru' | 'gabung'>('baru')
const namaBatch = ref('')
const batchQ = useAsyncData('stock-order-batch', () => joinableBatches(undefined, undefined, true), {
  default: () => ({ rows: [] }),
  // The form works without this list (it is only used in the confirmation), so it loads quietly.
  getCachedData: cacheSegar(),
})
const batchPilih = ref('')
/** Divisions of this account (Kitchen / Bar / Floor); empty = none. */
const timSaya = computed(() => timDariKeterangan(me.value?.keterangan))
/**
 * Open shopping batches only. The server already leaves out batches with goods
 * received; archived ones are dropped here (owner request, Dec 2026). Like the
 * old `daftarBatch`, no "Central Kitchen" / "Gudang Bar" batch: joining one
 * would turn purchases into warehouse requests and lower that warehouse's stock.
 * Only batches of the same division (Dec 2026): Kitchen orders used to land in
 * the Bar batch started earlier that day and showed up mixed in Check-in.
 */
const batchGabung = computed(() => (batchQ.data.value?.rows ?? []).filter(b => !b.terarsip && !gudangDariBatch(b.batchName) && batchSetim(b, timSaya.value, me.value?.name)))
const opsiBatch = computed(() => batchGabung.value.map(b => ({ value: b.batchId, ...pilihanBatch(b) })))
const ketTanpaBatch = computed(() => {
  if (batchGabung.value.length) return ''
  if (batchQ.status.value === 'pending') return 'Memuat daftar batch…'
  if (batchQ.error.value) return 'Daftar batch gagal dimuat, jadi order dikirim sebagai batch baru.'
  return timSaya.value.length ? `Belum ada batch ${timSaya.value.join('/')} yang terbuka untuk digabung.` : 'Belum ada batch terbuka untuk digabung.'
})
// A batch that was archived or received meanwhile leaves the list: never send into it.
watch(batchGabung, (daftar) => {
  if (batchPilih.value && !daftar.some(b => b.batchId === batchPilih.value)) batchPilih.value = ''
  if (!daftar.length) mode.value = 'baru'
})
const batchTerpilih = computed(() => batchGabung.value.find(b => b.batchId === batchPilih.value))
/**
 * Owner, 30 Nov 2026: an order joins the shopping batch already started today
 * (by order time), preselected in the sheet; the user may still pick "Batch baru".
 * An account without a division is only led to a batch it started itself.
 */
const batchHariIni = computed(() => [...batchGabung.value].reverse().find(b => (b.waktu ?? '').startsWith(hariIni()) && (timSaya.value.length > 0 || b.pic === me.value?.name)))
function pilihBatchHariIni() {
  if (batchPilih.value || namaBatch.value.trim()) return
  const b = batchHariIni.value
  if (b) {
    mode.value = 'gabung'
    batchPilih.value = b.batchId
  }
}
watch(batchHariIni, pilihBatchHariIni, { immediate: true })

// --- draft --------------------------------------------------------------------
/*
 * Saved by itself a moment after every change, and by the button (owner, Dec
 * 2026). On this device, one per account: a shared tablet must not hand one
 * crew member's list to the next. An empty form keeps no draft.
 */
const KUNCI_DRAF_LAMA = 'stock-order-draf'
const kunciDraf = computed(() => `${KUNCI_DRAF_LAMA}-${me.value?.id ?? ''}`)
const adaIsi = computed(() => baris.value.some(b => b.item.trim() || b.note.trim()))
const draf = ref<{ status: '' | 'menunggu' | 'tersimpan' | 'gagal', at: string }>({ status: '', at: '' })
const jamDraf = computed(() => {
  const d = new Date(draf.value.at)
  if (Number.isNaN(d.getTime())) return ''
  const hari = ymdLokal(d)
  const jam = `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`
  return hari === hariIni() ? jam : `${tglPendek(hari)} ${jam}`
})
let tundaDraf: ReturnType<typeof setTimeout> | undefined
function tulisDraf(): boolean {
  clearTimeout(tundaDraf)
  try {
    if (!adaIsi.value) {
      localStorage.removeItem(kunciDraf.value)
      draf.value = { status: '', at: '' }
      return true
    }
    const at = new Date().toISOString()
    localStorage.setItem(kunciDraf.value, JSON.stringify({ tgl: tgl.value, baris: baris.value, at }))
    draf.value = { status: 'tersimpan', at }
    return true
  }
  catch {
    draf.value = { status: 'gagal', at: '' }
    return false
  }
}
function simpanDraf() {
  if (!adaIsi.value) {
    toast.add({ title: 'Form masih kosong', description: 'Pilih minimal satu bahan dulu.', color: 'warning' })
    return
  }
  if (tulisDraf()) toast.add({ title: 'Draf tersimpan', description: 'Terbuka lagi saat kamu kembali ke halaman ini di perangkat yang sama.', color: 'success' })
  else toast.add({ title: 'Draf gagal tersimpan', description: 'Browser menolak menyimpan data di perangkat ini.', color: 'error' })
}
/** A closed tab or another menu before the pause is over: save what is waiting. */
function simpanSisaDraf() {
  if (draf.value.status === 'menunggu') tulisDraf()
}
onMounted(() => {
  try {
    const d = JSON.parse(localStorage.getItem(kunciDraf.value) || localStorage.getItem(KUNCI_DRAF_LAMA) || 'null')
    localStorage.removeItem(KUNCI_DRAF_LAMA)
    if (d && Array.isArray(d.baris) && d.baris.length) {
      // an old draft may carry an arrival date that has passed: keep the default then
      if (d.tgl >= hariIni()) tgl.value = d.tgl
      baris.value = d.baris.map((b: BarisOrder) => ({ k: ++nomor, item: b.item || '', qty: Number(b.qty) || '', unit: b.unit || SATUAN_TERSEDIA[0]!, note: b.note || '' }))
      if (adaIsi.value) draf.value = { status: 'tersimpan', at: d.at || '' }
    }
  }
  catch { /* no draft */ }
  // Only from here on: filling the form from the draft is not a change to save.
  void nextTick(() => {
    drafDibaca = true
  })
})
let drafDibaca = false
watch([tgl, baris], () => {
  if (!drafDibaca) return
  clearTimeout(tundaDraf)
  if (!adaIsi.value) {
    tulisDraf()
    return
  }
  draf.value.status = 'menunggu'
  tundaDraf = setTimeout(tulisDraf, 800)
}, { deep: true })
useEventListener('pagehide', simpanSisaDraf)
onBeforeUnmount(simpanSisaDraf)
/** The draft always comes back, so there must be a way to start over. */
async function kosongkanForm() {
  if (!await konfirm({ judul: 'Kosongkan form?', isi: 'Semua barang di form ini dan drafnya dihapus.', tombol: 'Kosongkan' })) return
  baris.value = [barisBaru(), barisBaru(), barisBaru()]
  tulisDraf()
}

// --- pre-submit & kirim ----------------------------------------------------------
const sheet = ref(false)
const mengirim = ref(false)
const judulHasil = ref('')
const hasil = ref<{ created: number, merged: number, batchId: string, batchName: string, mergedItems: { item: string, qty: number, unit: string }[], menungguAcc?: boolean, divisi?: string[], jumlah?: number } | null>(null)

function cekSubmit() {
  if (siap.value.length === 0) {
    toast.add({ title: 'Belum ada baris', description: 'Isi minimal satu bahan dengan jumlah.', color: 'warning' })
    return
  }
  // Like the old screen (`ordering/index.html` Tahap 1 + `enforceSelection`):
  // the item must come from the master list — a free name is stored as an
  // order no vendor mapping can fulfil. Duplicates are refused the same way.
  const master = daftarNama.value
  if (master.length > 0 && siap.value.some(b => !master.includes(b.item.trim()))) {
    toast.add({ title: 'Data tidak valid', description: 'Ada bahan yang tidak terdaftar di master.', color: 'error' })
    return
  }
  const terlihat = new Set<string>()
  const ganda = siap.value.some((b) => {
    const k = b.item.trim().toLowerCase()
    if (terlihat.has(k)) return true
    terlihat.add(k)
    return false
  })
  if (ganda) {
    toast.add({ title: 'Terdapat duplikat input', description: 'Gabungkan jumlah bahan yang sama pada formulir.', color: 'error' })
    return
  }
  hasil.value = null
  sheet.value = true
  // the list was read when the page opened; someone may have archived a batch since
  void batchQ.refresh()
}

async function kirim() {
  if (!bolehUbah.value) {
    toast.add({ title: 'Hanya bisa dilihat', description: 'Peran Ordering kamu (Check-in saja) tidak boleh mengajukan order belanja.', color: 'warning' })
    return
  }
  // A warehouse batch name would make the server treat a purchase as a CK /
  // Gudang Bar request (Gudang Bar even lowers its stock at once).
  if (mode.value === 'baru' && gudangDariBatch(namaBatch.value)) {
    toast.add({ title: 'Nama batch tidak boleh dipakai', description: `"${namaBatch.value.trim()}" khusus untuk menu gudangnya. Pakai nama lain.`, color: 'warning' })
    return
  }
  if (mode.value === 'gabung' && !batchPilih.value) {
    toast.add({ title: 'Batch belum dipilih', description: 'Pilih batch tujuan, atau kirim sebagai batch baru.', color: 'warning' })
    return
  }
  mengirim.value = true
  try {
    const r = await createBatch({
      orders: siap.value.map(b => ({
        item: b.item.trim(),
        qty: Number(b.qty),
        unit: b.unit,
        note: b.note.trim() || '-',
        tglDatang: tgl.value,
      })),
      batchId: mode.value === 'gabung' ? batchPilih.value : undefined,
      batchName: mode.value === 'baru' ? (namaBatch.value.trim() || undefined) : undefined,
      // A new batch carries the division, so another one never joins it; joined lines take the batch's own.
      tim: mode.value === 'baru' ? (timSaya.value.join(', ') || undefined) : undefined,
      // Approval Order (old 3 Nov 2026): the server holds a member's order for the head.
      accHead: true,
    })
    // named before the choice below is reset
    const tujuan = mode.value === 'gabung' ? batchTerpilih.value : undefined
    judulHasil.value = tujuan
      ? pilihanBatch(tujuan).label
      : (namaOtomatis(r.batchName) ? pilihanBatch({ tim: timSaya.value.join(', '), tglDatang: tgl.value, jmlItem: siap.value.length }).label : judulBatch(r))
    hasil.value = r
    await catatLog([r.menungguAcc
      ? { modul: 'ordering', aksi: 'order_acc_ajukan', ringkas: `Order belanja ${tgl.value} menunggu approval head (${(r.divisi ?? []).join('/')}): ${r.jumlah ?? 0} barang` }
      : { modul: 'ordering', aksi: 'order_baru', ringkas: `${r.created} baris baru, ${r.merged} gabung (${judulHasil.value})` }])
    baris.value = [barisBaru(), barisBaru(), barisBaru()]
    tulisDraf() // the form is empty now, so this drops the draft
    namaBatch.value = ''
    batchPilih.value = ''
    mode.value = 'baru'
    await batchQ.refresh()
    pilihBatchHariIni()
  }
  catch (e) {
    toast.add({ title: 'Pengiriman gagal', description: `${apiErrorMessage(e)} Pastikan internet stabil & coba lagi.`, color: 'error' })
  }
  finally {
    mengirim.value = false
  }
}
</script>

<template>
  <AppPage
    title="Form Order Belanja"
    description="Pengajuan Order Barang Baru — Tahap 1"
  >
    <p
      v-if="!bolehUbah"
      class="mb-4 rounded-xl border-l-4 border-warning bg-warning/10 p-3 text-sm text-warning"
    >
      Peran Ordering kamu <b>Check-in saja</b> — form ini hanya bisa dilihat. Minta admin Ordering mengubah peranmu bila perlu mengajukan order.
    </p>
    <!-- TAHAP 1 head card: the old dark-gold step panel, rebuilt as a DESIGN.md
      card (white, soft shadow, deep-gold step label). PIC + arrival date live
      inside, like old. -->
    <section class="mb-6 rounded-panel bg-default p-5 shadow-panel lg:p-7">
      <p class="text-[11px] font-bold uppercase tracking-widest text-gold-deep">
        Tahap 1
      </p>
      <h2 class="font-display text-lg font-bold text-highlighted lg:text-xl">
        Pengajuan Order Barang Baru
      </h2>
      <div class="mt-4 grid gap-3 border-t border-default pt-4 lg:grid-cols-2">
        <UFormField
          label="PIC pemesan"
          :ui="{ label: 'text-xs font-bold uppercase tracking-wider text-muted' }"
        >
          <!-- Read-only: the session's name and division, on the layer below. -->
          <div class="flex min-h-11 flex-wrap items-center gap-2 rounded-field bg-muted px-3 py-1.5 lg:min-h-9">
            <UIcon
              name="i-lucide-user-round"
              class="size-4 shrink-0 text-gold-deep"
            />
            <b class="text-sm text-highlighted">{{ me?.name ?? '—' }}</b>
            <AppStatus
              v-if="divisi"
              color="gold"
              icon="i-lucide-users"
              size="sm"
            >
              {{ divisi }}
            </AppStatus>
          </div>
        </UFormField>
        <div>
          <UFormField
            label="Tanggal rencana kedatangan"
            :ui="{ label: 'text-xs font-bold uppercase tracking-wider text-muted' }"
          >
            <AppTanggal v-model="tgl" />
          </UFormField>
          <AppChips
            v-model="tgl"
            :options="pintas.map(p => ({ value: p.value, label: p.label }))"
            class="mt-2"
          />
        </div>
      </div>
    </section>

    <AppPanel
      title="Item pesanan belanja"
      icon="i-lucide-shopping-cart"
      :count="baris.length"
    >
      <template #actions>
        <UButton
          label="Tambah baris"
          icon="i-lucide-plus"
          size="lg"
          class="min-h-10 min-w-10 justify-center"
          :ui="{ label: 'hidden sm:inline' }"
          aria-label="Tambah baris"
          title="Tambah baris"
          @click="tambahBarisAtas"
        />
      </template>
      <div class="flex flex-col gap-3">
        <div
          v-for="b in baris"
          :key="b.k"
          class="rounded-xl border border-default bg-muted p-3"
        >
          <UFormField label="Bahan">
            <div class="flex items-center gap-2">
              <USelectMenu
                :model-value="b.item || undefined"
                :items="opsiBahan"
                virtualize
                value-key="value"
                placeholder="Cari bahan…"
                :search-input="{ placeholder: 'Ketik nama bahan…' }"
                size="lg"
                :ui="{ base: 'min-h-10' }"
                class="min-w-0 flex-1"
                @update:model-value="pilihBahan(b, String($event ?? ''))"
              />
              <UButton
                icon="i-lucide-layout-grid"
                color="neutral"
                variant="soft"
                square
                class="size-10 shrink-0 justify-center"
                title="Pilih dari kategori"
                aria-label="Pilih bahan dari kategori"
                @click="bukaPemilih(b.k)"
              />
              <UButton
                icon="i-lucide-trash-2"
                variant="ghost"
                color="error"
                square
                class="size-10 shrink-0 justify-center"
                aria-label="Hapus baris"
                @click="hapusBaris(b.k)"
              />
            </div>
          </UFormField>
          <!-- Phone: stepper + Satuan on one line, Catatan under them at full width.
               From lg up it is the old single wrapping line. -->
          <div class="mt-2 grid grid-cols-[auto_minmax(0,1fr)] items-end gap-2 lg:flex lg:flex-wrap">
            <div
              class="flex items-center gap-1.5"
              role="group"
              aria-label="Jumlah"
            >
              <UButton
                icon="i-lucide-minus"
                variant="outline"
                square
                class="size-10 justify-center"
                aria-label="Kurangi jumlah"
                @click="turunkan(b)"
              />
              <AppAngka
                v-model="b.qty"
                :desimal="3"
                size="lg"
                class="w-20"
                :ui="{ base: 'min-h-10 text-center font-bold' }"
                aria-label="Jumlah"
              />
              <UButton
                icon="i-lucide-plus"
                variant="outline"
                square
                class="size-10 justify-center"
                aria-label="Tambah jumlah"
                @click="naikkan(b)"
              />
            </div>
            <UFormField
              label="Satuan"
              class="min-w-0 lg:min-w-28 lg:flex-1"
            >
              <USelect
                v-model="b.unit"
                :items="satuanOf(b.item)"
                size="lg"
                :ui="{ base: 'min-h-10' }"
                class="w-full"
              />
            </UFormField>
            <UFormField
              label="Catatan (opsional)"
              class="col-span-2 min-w-0 lg:col-span-1 lg:min-w-40 lg:flex-[2]"
            >
              <UInput
                v-model="b.note"
                placeholder="Kosongkan bila tidak ada"
                size="lg"
                :ui="{ base: 'min-h-10' }"
                class="w-full"
              />
            </UFormField>
          </div>
          <p
            v-if="vendorLibur.has(b.item)"
            class="mt-2 break-words text-xs font-semibold text-warning"
          >
            Vendor {{ vendorLibur.get(b.item) }} libur di hari itu ({{ tglPendek(tgl) }}), dan belum ada vendor lain untuk barang ini. Tetap bisa diorder, tapi barangnya mungkin tidak datang di hari itu.
          </p>
        </div>
      </div>
      <!-- Add rows where the eye already is: right under the last row (owner
           request, Nov 2026). One empty row, or several at once by category. -->
      <div class="mt-3 grid gap-2 sm:grid-cols-2">
        <UButton
          label="Tambah baris bahan"
          icon="i-lucide-plus"
          size="lg"
          variant="outline"
          class="min-h-11 w-full justify-center bg-default lg:min-h-10"
          @click="tambahBaris"
        />
        <UButton
          label="Pilih bahan dari kategori"
          icon="i-lucide-layout-grid"
          size="lg"
          variant="outline"
          class="min-h-11 w-full justify-center bg-default lg:min-h-10"
          @click="bukaPemilih()"
        />
      </div>

      <div class="mt-4 flex flex-col gap-3 border-t border-default pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="text-sm font-bold text-muted">
            {{ siap.length }} baris siap dikirim
          </p>
          <p
            v-if="draf.status"
            class="mt-1 flex items-center gap-1.5 text-xs"
            :class="draf.status === 'gagal' ? 'text-error' : 'text-muted'"
            role="status"
          >
            <UIcon
              :name="{ menunggu: 'i-lucide-loader-circle', tersimpan: 'i-lucide-check', gagal: 'i-lucide-triangle-alert' }[draf.status]"
              class="size-3.5 shrink-0"
              :class="draf.status === 'menunggu' ? 'animate-spin' : ''"
            />
            <template v-if="draf.status === 'menunggu'">
              Menyimpan draf…
            </template>
            <template v-else-if="draf.status === 'gagal'">
              Draf tidak bisa disimpan di perangkat ini
            </template>
            <template v-else>
              Draf tersimpan otomatis{{ jamDraf ? ` · ${jamDraf}` : '' }}
            </template>
          </p>
        </div>
        <div class="flex flex-col gap-2 sm:flex-row">
          <UButton
            v-if="adaIsi"
            label="Kosongkan"
            icon="i-lucide-eraser"
            color="neutral"
            variant="ghost"
            @click="kosongkanForm"
          />
          <UButton
            label="Simpan draft"
            icon="i-lucide-save"
            color="neutral"
            variant="soft"
            @click="simpanDraf"
          />
          <UButton
            label="Cek & submit pesanan"
            icon="i-lucide-send"
            @click="cekSubmit"
          />
        </div>
      </div>
    </AppPanel>

    <StockPilihBahan
      v-model:open="pemilih.open"
      :produk="produkPilih"
      :awal="namaDiForm"
      :tunggal="pemilih.k !== null"
      @pakai="pakaiPilihan"
    />

    <!-- Konfirmasi pesanan (old "Konfirmasi Pesanan" modal): who/when, where
         it goes (new batch or join one), the list to double-check, then send. -->
    <ResponsiveSheet
      v-model:open="sheet"
      :title="hasil ? (hasil.menungguAcc ? 'Menunggu approval head' : 'Pesanan terkirim') : 'Konfirmasi pesanan'"
      :description="hasil ? undefined : 'Periksa sekali lagi sebelum dikirim ke purchasing.'"
    >
      <div
        v-if="hasil?.menungguAcc"
        class="flex flex-col items-center gap-3 py-2 text-center"
      >
        <span class="grid size-14 place-items-center rounded-full bg-warning/10 text-warning">
          <UIcon
            name="i-lucide-user-check"
            class="size-7"
          />
        </span>
        <p class="text-sm text-default">
          <b class="text-highlighted">{{ hasil.jumlah ?? 0 }} barang</b> dikirim ke head
          <b class="text-highlighted">{{ (hasil.divisi ?? []).map(d => NAMA_DIVISI_ACC[d] ?? d).join('/') }}</b> untuk disetujui.
        </p>
        <p class="text-sm text-muted">
          Belum diteruskan ke Purchasing. Pantau statusnya di menu Approval Order › Pengajuan saya.
        </p>
      </div>
      <div
        v-else-if="hasil"
        class="flex flex-col items-center gap-3 py-2 text-center"
      >
        <span class="grid size-14 place-items-center rounded-full bg-success/10 text-success">
          <UIcon
            name="i-lucide-check"
            class="size-7"
          />
        </span>
        <p class="text-sm text-default">
          <b class="text-highlighted">{{ hasil.created }} baris baru</b>
          <template v-if="hasil.merged">
            dan <b class="text-highlighted">{{ hasil.merged }} digabung</b>
          </template>
          masuk ke batch <b class="text-gold-deep">“{{ judulHasil }}”</b>.
        </p>
        <p
          v-if="hasil.mergedItems.length"
          class="text-sm text-muted"
        >
          Digabung: {{ hasil.mergedItems.map(x => `${x.item} jadi ${x.qty} ${x.unit}`).join(', ') }}
        </p>
      </div>

      <div
        v-else
        class="flex flex-col gap-4"
      >
        <!-- Who and when -->
        <div class="grid grid-cols-2 gap-3 rounded-xl border border-default bg-muted p-3">
          <div class="min-w-0">
            <p class="text-[11px] font-bold uppercase tracking-wider text-muted">
              PIC (pemesan)
            </p>
            <p class="mt-1 truncate font-semibold text-gold-deep">
              {{ me?.name ?? '—' }}
            </p>
            <p
              v-if="divisi"
              class="truncate text-xs text-muted"
            >
              {{ divisi }}
            </p>
          </div>
          <div class="min-w-0">
            <p class="text-[11px] font-bold uppercase tracking-wider text-muted">
              Tgl datang
            </p>
            <p class="mt-1 font-semibold text-gold-deep">
              {{ tglPendek(tgl) }}
            </p>
          </div>
        </div>

        <!-- Where it goes -->
        <div class="rounded-xl border border-default bg-muted p-3">
          <p class="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">
            Masukkan ke
          </p>
          <AppPilihan
            v-model="mode"
            name="order-batch"
            :options="[{ value: 'baru', label: 'Batch baru', icon: 'i-lucide-plus' }, { value: 'gabung', label: 'Gabung batch', icon: 'i-lucide-git-merge', disabled: !batchGabung.length }]"
          />
          <p
            v-if="ketTanpaBatch"
            class="mt-2 text-xs text-muted"
          >
            {{ ketTanpaBatch }}
          </p>
          <UInput
            v-if="mode === 'baru'"
            v-model="namaBatch"
            maxlength="60"
            placeholder="Judul batch, mis. Belanja pasar Kamis (opsional)"
            class="mt-2 w-full"
          />
          <template v-else>
            <USelect
              v-model="batchPilih"
              :items="opsiBatch"
              placeholder="Pilih batch yang masih terbuka"
              class="mt-2 w-full"
              :ui="{ itemLabel: 'whitespace-normal', itemDescription: 'whitespace-normal' }"
            />
            <p
              v-if="batchTerpilih"
              class="mt-2 text-xs text-muted"
            >
              Tanggal batch yang menang dipakai; item + satuan yang sama digabung ke baris lama.
            </p>
          </template>
        </div>

        <p
          v-if="jmlLibur"
          class="rounded-xl border-l-4 border-warning bg-warning/10 px-4 py-2.5 text-sm text-warning"
        >
          <b>{{ jmlLibur }} barang vendornya libur di hari kedatangan ({{ tglPendek(tgl) }}).</b> Kalau tidak buru-buru, ganti tanggal datangnya. Kalau tetap mau, langsung kirim saja.
        </p>

        <!-- What -->
        <div>
          <p class="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">
            Daftar barang ({{ siap.length }}) — pastikan benar
          </p>
          <ul class="flex max-h-72 flex-col gap-1.5 overflow-y-auto rounded-xl border border-default bg-muted p-2">
            <li
              v-for="b in siap"
              :key="b.k"
              class="flex items-start gap-3 rounded-lg bg-default px-3 py-2 shadow-panel"
            >
              <span class="min-w-0 flex-1">
                <span class="block break-words text-sm font-semibold text-highlighted">{{ b.item.trim() }}</span>
                <span
                  v-if="b.note.trim()"
                  class="block break-words text-xs text-muted"
                >{{ b.note.trim() }}</span>
                <span
                  v-if="vendorLibur.has(b.item)"
                  class="block break-words text-xs font-semibold text-warning"
                >{{ vendorLibur.get(b.item) }} libur hari {{ namaHariTgl(tgl) }}</span>
              </span>
              <span class="shrink-0 rounded-md bg-gold-soft px-2 py-0.5 text-xs font-bold text-gold-deep num">
                {{ tulisAngka(b.qty, 3) }} {{ b.unit }}
              </span>
            </li>
          </ul>
        </div>
      </div>

      <template #footer>
        <template v-if="hasil">
          <UButton
            label="Tutup"
            class="w-full justify-center sm:w-auto"
            @click="sheet = false"
          />
        </template>
        <div
          v-else
          class="grid w-full grid-cols-2 gap-2"
        >
          <UButton
            label="Batal (edit form)"
            color="neutral"
            variant="soft"
            class="justify-center"
            @click="sheet = false"
          />
          <UButton
            label="Kirim pesanan"
            icon="i-lucide-send"
            :loading="mengirim"
            :disabled="batchQ.status.value === 'pending' && !batchGabung.length"
            class="justify-center"
            @click="kirim"
          />
        </div>
      </template>
    </ResponsiveSheet>
  </AppPage>
</template>
