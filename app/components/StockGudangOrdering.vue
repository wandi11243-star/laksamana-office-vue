<!--
  Stock › Ordering › Central Kitchen / Gudang Bar — one screen, two warehouses
  (old `deploy/stock/ordering/index.html:173-197,344-487,2346-2410`: "Gudang
  Bar konsepnya samakan dengan Central Kitchen" — the same page with
  GUDANG='bar').

  Sub-tabs: Stok sekarang / Minta dari … / Kirim ke … / Riwayat.
  Requests share the `batchOrder` mechanism of the shopping form (stock.md
  F.14) and always start a new batch named after the warehouse
  ("Central Kitchen" / "Gudang Bar"). A Gudang Bar request skips Check-in:
  the server takes the batch at once and lowers the stock (old 3 Nov 2026),
  so its history is shown per batch — pick-ups and deliveries alike
  (old `:3826-3900`). Big number = pack count, small = base unit.
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { CkMutasi, CkSaldo, Gudang } from '~/composables/useStock'
import { GUDANG_INFO, bolehUbahOrdering, bolehUbahPurchasing, catatLog, ckBalance, ckMovements, createBatch, deleteDelivery, deleteMovement, deliverToCk, patchDelivery, patchMovement, saringMutasiGudang, saringSaldoGudang, useProdukStock } from '~/composables/useStock'
import { apiErrorMessage } from '~/composables/useApi'
import { hasAccess, isAdminOf } from '~/composables/useMe'
import { hariIni, tambahHari, tglPendek } from '~/utils/format'
import { SATUAN_TERSEDIA, bahanUntukPemesan, satuanTerbesar, ckKeDasar, fmtQty, opsiSatuanKirimCk, tampilStokCk, unduhCsvStock } from '~/utils/stock-catat'
import type { TampilStok } from '~/utils/stock-catat'
import { cacheSegar, sudahDimuat } from '~/utils/cache'
import { tanganiKonflik, type Versi } from '~/utils/versi'

const props = defineProps<{ gudang: Gudang }>()

const toast = useToast()
const me = useMe()
const sub = ref<'stok' | 'minta' | 'kirim' | 'riwayat'>('stok')

const info = computed(() => GUDANG_INFO[props.gudang])
const bar = computed(() => props.gudang === 'bar')
/** "Lihat saja" for a role that may only view this warehouse (old ORD_PERM_DEFAULT, e.g. Check-in saja on Gudang Bar). */
const bisaUbah = computed(() => bolehUbahOrdering(bar.value ? 'gb' : 'ck'))
watch(bisaUbah, (v) => {
  if (!v && (sub.value === 'minta' || sub.value === 'kirim')) sub.value = 'stok'
})

const produkQ = useProdukStock()
/** Goods of this warehouse (CK: sumber ck/both · Gudang Bar: sumber bar). */
const produkGudang = computed(() => produkQ.data.value?.rows.filter(p => info.value.sumber.includes(p.sumber ?? '')) ?? [])
/** Goods the outlet can send back: this warehouse's goods that are also kept at the outlet. */
const produkOutlet = computed(() => produkGudang.value.filter(p => (p as unknown as Record<string, unknown>).diOutlet || p.sumber === 'both' || p.sumber === 'bar'))

// Both reads keep their last copy: opening the menu again shows it at once and refreshes quietly.
const kunciSaldo = `stock-gudang-saldo-${props.gudang}`
const kunciGerak = `stock-gudang-gerak-${props.gudang}`
const saldoQ = useAsyncData(kunciSaldo, () => ckBalance(props.gudang, sudahDimuat(kunciSaldo)), { getCachedData: cacheSegar(), default: () => ({ rows: [] as CkSaldo[] }) })
/** Stock tab search: item name or its category, case-insensitive. */
const cariStok = ref('')
const kategoriOf = (item: string) => String(produkQ.data.value?.rows.find(p => p.nama === item)?.kategori ?? '')
// Minus first, then empty, then the rest A–Z (owner request, Nov 2026: what
// ran out must be the first thing the crew sees, to be checked).
const urutanStok = (n: number) => (n < 0 ? 0 : n === 0 ? 1 : 2)
const saldoTampil = computed(() => {
  const q = cariStok.value.trim().toLowerCase()
  const rows = q ? saldo.value.filter(s => `${s.item} ${kategoriOf(s.item)}`.toLowerCase().includes(q)) : saldo.value
  return rows.slice().sort((a, b) => urutanStok(a.saldo) - urutanStok(b.saldo)
    || (a.saldo < 0 && b.saldo < 0 ? a.saldo - b.saldo : 0)
    || a.item.localeCompare(b.item, 'id'))
})
const jumlahMinus = computed(() => saldoTampil.value.filter(s => s.saldo < 0).length)
const jumlahHabis = computed(() => saldoTampil.value.filter(s => s.saldo === 0).length)
// Only this warehouse's goods, even when the ledger still holds a moved product's old rows.
const saldo = computed(() => saringSaldoGudang(saldoQ.data.value?.rows ?? [], produkQ.data.value?.rows ?? [], props.gudang))

/**
 * Display facts for one balance row: the pack snapshot rides on the balance
 * row itself, the base unit and measured sizes come from the product master.
 * `satuanTampil` prefers the master's setting, falling back to the balance
 * row's (both come from the same contract).
 */
function infoStok(item: string) {
  const p = produkQ.data.value?.rows.find(r => r.nama === item) as unknown as Record<string, unknown> | undefined
  const s = saldo.value.find(r => r.item === item)
  return {
    // packSatuan is the item's non-Pack unit (docs/migrasi/stock.md F.15), the
    // same unit the balance is stored in — sound fallback when the master row is gone.
    satuanDasar: (p?.satuanDasar as string) || s?.packSatuan || '',
    isi: (p?.isi as Record<string, number>) || {},
    packIsi: Number(p?.packIsi ?? s?.packIsi) || 0,
    satuanTampil: (p?.satuanTampil as string) || (s as unknown as Record<string, unknown> | undefined)?.satuanTampil as string || '',
  }
}

/** Every balance row written the way the crew says it: big unit, exact base below. */
const stokTampil = computed<Record<string, TampilStok>>(() => {
  const out: Record<string, TampilStok> = {}
  for (const s of saldo.value) out[s.item] = tampilStokCk(s.saldo, infoStok(s.item))
  return out
})

/** Any base-unit quantity of one item written the same way (Masuk/Keluar cells, CSV). */
function tampilStok(item: string, n: number): TampilStok {
  return tampilStokCk(n, infoStok(item))
}

const gerakQ = useAsyncData(kunciGerak, () => ckMovements(undefined, undefined, props.gudang, sudahDimuat(kunciGerak)), {
  getCachedData: cacheSegar(),
  default: () => ({ rows: [] as CkMutasi[], versions: {} as Record<string, Versi> }),
})
const gerakGudang = computed(() => saringMutasiGudang(gerakQ.data.value?.rows ?? [], props.gudang, produkQ.data.value?.rows ?? []))
const kiriman = computed(() => gerakGudang.value.filter(m => m.sebab === 'kiriman'))
const versiKirim = computed(() => gerakQ.data.value?.versions ?? {})

/**
 * Gudang Bar history per batch: one card = one "Minta" (pick-up rows written
 * by the server, `sebab: pengajuan`) or one "Catat kiriman" (`sebab:
 * kiriman`). Rows from before batches were recorded stand alone.
 */
interface BatchRiwayat { kunci: string, jenis: 'ambil' | 'kirim', tanggal: string, waktu: string, pic: string, tim: string, baris: CkMutasi[] }
const riwayatBatch = computed<BatchRiwayat[]>(() => {
  const grup = new Map<string, BatchRiwayat>()
  for (const m of gerakGudang.value) {
    const jenis = m.sebab === 'kiriman' ? 'kirim' : (m.sebab === 'pengajuan' && m.arah === 'keluar' ? 'ambil' : null)
    if (!jenis) continue
    const kunci = `${jenis}:${m.batchId || m.id}`
    let g = grup.get(kunci)
    if (!g) {
      g = { kunci, jenis, tanggal: m.tanggal || '', waktu: m.waktu || '', pic: m.pic || '', tim: m.tim || '', baris: [] }
      grup.set(kunci, g)
    }
    g.baris.push(m)
    if ((m.tanggal || '') > g.tanggal) g.tanggal = m.tanggal || ''
    if ((m.waktu || '') > g.waktu) g.waktu = m.waktu || ''
  }
  return [...grup.values()].sort((a, b) => (b.tanggal + b.waktu).localeCompare(a.tanggal + a.waktu))
})

/**
 * Unit options for one row, from the product master: the product's own units
 * + Pack + the base unit + measured sizes + the warehouse stock unit — never
 * the generic list. A unit the server would refuse (422, not convertible) is
 * not offered. Shared by Minta, Kirim and the Ubah modal (old 3 Nov 2026:
 * "satuan Minta persis form Kirim").
 */
function produkRow(nama: string) {
  return produkQ.data.value?.rows.find(r => r.nama === nama) as unknown as Record<string, unknown> | undefined
}
function opsiSatuan(nama: string): { value: string, label: string }[] {
  if (!nama.trim()) return SATUAN_TERSEDIA.map(u => ({ value: u, label: u }))
  const p = produkRow(nama.trim())
  const s = saldo.value.find(r => r.item === nama.trim())
  return opsiSatuanKirimCk(
    p ? { satuan: p.satuan, satuanDasar: p.satuanDasar, isi: p.isi, packIsi: p.packIsi } : undefined,
    String(p?.packSatuan ?? s?.packSatuan ?? ''),
  )
}
/** Keep the row's unit inside its options (picking another item narrows them). */
function rapikanSatuan(b: BarisGudang) {
  if (!b.item.trim()) return
  const opsi = opsiSatuan(b.item)
  if (!opsi.some(o => o.value === b.unit)) b.unit = opsi[0]?.value ?? 'Pack'
}

const kolomStok: TableColumn<CkSaldo>[] = [
  { accessorKey: 'item', header: 'Barang' },
  { accessorKey: 'saldo', header: 'Sisa' },
  { accessorKey: 'masuk', header: 'Masuk' },
  { accessorKey: 'keluar', header: 'Keluar' },
  { accessorKey: 'terakhir', header: 'Terakhir' },
]

interface BarisGudang { k: number, item: string, qty: number, unit: string }
let nomor = 0
const barisBaru = (): BarisGudang => ({ k: ++nomor, item: '', qty: 1, unit: 'Pack' })
const barisMinta = ref<BarisGudang[]>([barisBaru()])
const barisKirim = ref<BarisGudang[]>([barisBaru()])
const tglButuh = ref(bar.value ? hariIni() : tambahHari(hariIni(), 1))
const tglKirim = ref(hariIni())
const mengirim = ref(false)

// --- draft (per gudang, per perangkat) ------------------------------------------
const kunciDraf = (ke: 'minta' | 'kirim') => `stock-gudang-draf-${props.gudang}-${ke}`
function simpanDraf(ke: 'minta' | 'kirim') {
  try {
    const isi = ke === 'minta' ? { tgl: tglButuh.value, baris: barisMinta.value } : { tgl: tglKirim.value, baris: barisKirim.value }
    localStorage.setItem(kunciDraf(ke), JSON.stringify(isi))
    toast.add({ title: 'Draf tersimpan', description: 'Draf tersimpan di perangkat ini; terbuka lagi saat kamu kembali ke halaman ini.', color: 'success' })
  }
  catch {
    toast.add({ title: 'Draf gagal tersimpan', color: 'error' })
  }
}
function hapusDraf(ke: 'minta' | 'kirim') {
  try {
    localStorage.removeItem(kunciDraf(ke))
  }
  catch { /* storage blocked */ }
}
onMounted(() => {
  for (const ke of ['minta', 'kirim'] as const) {
    try {
      const d = JSON.parse(localStorage.getItem(kunciDraf(ke)) || 'null')
      if (!d || !Array.isArray(d.baris) || !d.baris.length) continue
      const baris = d.baris.map((b: BarisGudang) => ({ k: ++nomor, item: b.item || '', qty: Number(b.qty) || 1, unit: b.unit || 'Pack' }))
      if (ke === 'minta') {
        barisMinta.value = baris
        tglButuh.value = d.tgl || tglButuh.value
      }
      else {
        barisKirim.value = baris
        tglKirim.value = d.tgl || tglKirim.value
      }
    }
    catch { /* no draft */ }
  }
})

/** `atas`: from the button above the list, so the new row opens right under it. */
function tambahBaris(ke: 'minta' | 'kirim', atas = false) {
  const daftar = ke === 'minta' ? barisMinta : barisKirim
  if (atas) daftar.value.unshift(barisBaru())
  else daftar.value.push(barisBaru())
}
function hapusBaris(ke: 'minta' | 'kirim', k: number) {
  const daftar = ke === 'minta' ? barisMinta : barisKirim
  if (daftar.value.length <= 1) {
    toast.add({ title: 'Minimal satu baris', color: 'warning' })
    return
  }
  daftar.value = daftar.value.filter(b => b.k !== k)
}

const sisaOf = (nama: string) => (saldo.value.some(s => s.item === nama) ? stokTampil.value[nama]?.utama : undefined)

// --- picking goods (like Form Order: search grouped by category, or tiles) ---
// Only this account's division items (+ shared ones); Ordering admins / Office see all (owner, Dec 2026).
const untukAkun = <T extends { area?: unknown }>(rows: T[]) => bahanUntukPemesan(rows, { keterangan: me.value?.keterangan, semua: isAdminOf(me.value, 'ordering') })
const daftarDari = (ke: 'minta' | 'kirim') => untukAkun(ke === 'minta' ? produkGudang.value : produkOutlet.value)
function opsiGrup(ke: 'minta' | 'kirim') {
  const grup = new Map<string, string[]>()
  for (const p of daftarDari(ke)) {
    if (p.aktif === false) continue
    const k = (p.kategori || '').trim() || 'Lainnya'
    grup.set(k, [...(grup.get(k) ?? []), p.nama])
  }
  return [...grup.entries()]
    .sort(([a], [b]) => (a === 'Lainnya' ? 1 : b === 'Lainnya' ? -1 : a.localeCompare(b, 'id')))
    .map(([k, nama]) => [{ type: 'label' as const, label: k, value: `kategori:${k}` }, ...nama.sort((a, b) => a.localeCompare(b, 'id')).map(n => ({ label: n, value: n }))])
}
const opsiMinta = computed(() => opsiGrup('minta'))
const opsiKirimBarang = computed(() => opsiGrup('kirim'))

function isiBarang(b: BarisGudang, nama: string) {
  b.item = nama
  // Biggest unit first (a bottle, not ml): the crew rarely orders syrup by the ml.
  const opsi = opsiSatuan(nama)
  const p = produkRow(nama)
  b.unit = satuanTerbesar(opsi.map(o => o.value), p ? { satuanDasar: p.satuanDasar, isi: p.isi, packIsi: p.packIsi } : undefined) || opsi[0]?.value || 'Pack'
}

const pemilih = ref<{ open: boolean, ke: 'minta' | 'kirim', k: number | null }>({ open: false, ke: 'minta', k: null })
const barisPemilih = computed(() => (pemilih.value.ke === 'minta' ? barisMinta : barisKirim))
const namaDiPemilih = computed(() => barisPemilih.value.value.map(b => b.item).filter(Boolean))
function bukaPemilih(ke: 'minta' | 'kirim', k: number | null = null) {
  pemilih.value = { open: true, ke, k }
}
function pakaiPilihan(nama: string[]) {
  const { k } = pemilih.value
  const daftar = barisPemilih.value
  if (k !== null) {
    const b = daftar.value.find(x => x.k === k)
    if (b && nama[0]) isiBarang(b, nama[0])
    return
  }
  // Multi pick: unticked goods leave the form, new ones fill empty rows first.
  const pilih = new Set(nama)
  let sisa = daftar.value.filter(b => !b.item || pilih.has(b.item))
  const ada = new Set(sisa.map(b => b.item).filter(Boolean))
  for (const n of nama) {
    if (ada.has(n)) continue
    const kosong = sisa.find(b => !b.item)
    if (kosong) {
      isiBarang(kosong, n)
      continue
    }
    const baru = barisBaru()
    isiBarang(baru, n)
    sisa = [...sisa, baru]
  }
  daftar.value = sisa.length ? sisa : [barisBaru()]
}

async function kirimMinta() {
  const isi = barisMinta.value.filter(b => b.item.trim() && (Number(b.qty) || 0) > 0)
  if (!isi.length) {
    toast.add({ title: 'Belum ada baris', description: 'Isi minimal satu barang.', color: 'warning' })
    return
  }
  for (const b of isi) rapikanSatuan(b)
  const ok = await konfirm({
    judul: bar.value ? 'Konfirmasi pengambilan' : 'Konfirmasi pesanan',
    isi: bar.value
      ? 'Periksa sekali lagi. Stok Gudang Bar langsung berkurang, tanpa Check-in.'
      : 'Periksa sekali lagi sebelum dikirim ke Central Kitchen.',
    ringkasan: [
      { label: bar.value ? 'PIC (pengambil)' : 'PIC (pemesan)', nilai: me.value?.name ?? '—', sub: (me.value?.tim ?? []).map(t => t.label).join(', ') || me.value?.keterangan || undefined },
      { label: bar.value ? 'Tgl ambil' : 'Tgl dibutuhkan', nilai: tglPendek(tglButuh.value) },
    ],
    barang: isi.map(b => ({ nama: b.item.trim(), jumlah: `${fmtQty(Number(b.qty) || 0)} ${b.unit}` })),
    tombol: bar.value ? 'Catat pengambilan' : 'Kirim pesanan',
    nada: 'biasa',
  })
  if (!ok) return
  mengirim.value = true
  try {
    const r = await createBatch({
      orders: isi.map(b => ({ item: b.item.trim(), qty: Number(b.qty) || 1, unit: b.unit, note: '-', tglDatang: tglButuh.value })),
      batchName: info.value.batch,
    })
    await catatLog([{ modul: 'ordering', aksi: bar.value ? 'gb_minta' : 'ck_minta', ringkas: `${r.created} baris diminta dari ${info.value.singkat} (${r.batchName})` }])
    barisMinta.value = [barisBaru()]
    hapusDraf('minta')
    if (bar.value) {
      // Taken at once by the server: the stock already dropped (or the sync
      // failed and the batch still stands — fixed through a Penyesuaian).
      await Promise.all([saldoQ.refresh(), gerakQ.refresh()])
      if (r.langsung?.ck?.error) {
        toast.add({ title: 'Batch tercatat', description: 'Stok Gudang Bar gagal dipotong — betulkan lewat Penyesuaian di Purchasing.', color: 'warning' })
      }
      else {
        toast.add({ title: 'Pengambilan tercatat', description: `${r.created} barang tercatat & stok Gudang Bar langsung berkurang. Riwayatnya di tab Riwayat batch.`, color: 'success' })
      }
    }
    else {
      toast.add({ title: 'Pengajuan terkirim', description: `${r.created} baris masuk batch Central Kitchen.`, color: 'success' })
    }
  }
  catch (e) {
    toast.add({ title: 'Pengiriman gagal', description: `${apiErrorMessage(e)} Pastikan internet stabil & coba lagi.`, color: 'error' })
  }
  finally {
    mengirim.value = false
  }
}

async function catatKirim() {
  const isi = barisKirim.value.filter(b => b.item.trim() && (Number(b.qty) || 0) > 0)
  if (!isi.length) {
    toast.add({ title: 'Belum ada baris', description: 'Isi minimal satu barang.', color: 'warning' })
    return
  }
  // Snap rows whose unit fell out so the server never sees a unit it would refuse (422).
  for (const b of isi) rapikanSatuan(b)
  const ok = await konfirm({
    judul: 'Konfirmasi kiriman',
    isi: `Periksa sekali lagi. Stok ${info.value.singkat} langsung bertambah begitu dicatat.`,
    ringkasan: [
      { label: 'PIC (pengirim)', nilai: me.value?.name ?? '—', sub: (me.value?.tim ?? []).map(t => t.label).join(', ') || me.value?.keterangan || undefined },
      { label: 'Tgl kirim', nilai: tglPendek(tglKirim.value) },
    ],
    barang: isi.map(b => ({ nama: b.item.trim(), jumlah: `${fmtQty(Number(b.qty) || 0)} ${b.unit}` })),
    tombol: 'Catat kiriman',
    ikon: 'i-lucide-check',
    nada: 'biasa',
  })
  if (!ok) return
  mengirim.value = true
  // One "Catat kiriman" = one delivery batch, so the history groups it (old 4 Nov 2026).
  const batchId = `KRM-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  try {
    for (const b of isi) {
      await deliverToCk({ item: b.item.trim(), qtyInput: Number(b.qty) || 1, unitInput: b.unit, tanggal: tglKirim.value, gudang: props.gudang, batchId })
    }
    await catatLog([{ modul: 'ordering', aksi: bar.value ? 'gb_kirim' : 'ck_kirim', ringkas: `${isi.length} baris dikirim ke ${info.value.singkat}` }])
    barisKirim.value = [barisBaru()]
    hapusDraf('kirim')
    await Promise.all([saldoQ.refresh(), gerakQ.refresh()])
    toast.add({ title: 'Kiriman tercatat', description: `Stok ${info.value.singkat} langsung bertambah begitu dicatat di sini.`, color: 'success' })
  }
  catch (e) {
    // A 422 names the refusing unit ("satuan X tidak bisa dikonversi…") —
    // show it as-is so the crew knows which row to fix, never silently.
    toast.add({ title: 'Pencatatan gagal', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    mengirim.value = false
  }
}

// --- Hapus riwayat (per baris, per batch, atau semua kiriman) ----------------------
const menghapus = ref(false)
/** Deletes rows one by one (each carries its own version); stops at the first failure. */
async function hapusBaris2(rows: CkMutasi[], ringkas: string) {
  menghapus.value = true
  let n = 0
  try {
    for (const m of rows) {
      // A manual Purchasing movement goes through its own endpoint.
      if (jenisUbah(m) === 'manual') await deleteMovement(m.id, versiKirim.value[m.id])
      else await deleteDelivery(m.id, versiKirim.value[m.id])
      n++
    }
    await catatLog([{ modul: 'ordering', aksi: bar.value ? 'gb_hapus' : 'ck_hapus', ringkas }])
    toast.add({ title: n > 1 ? `${n} baris dihapus` : 'Baris dihapus', description: `Stok ${info.value.singkat} dihitung ulang.`, color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => gerakQ.refresh()))) toast.add({ title: n ? `Berhenti setelah ${n} baris` : 'Gagal menghapus', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    menghapus.value = false
    await Promise.all([saldoQ.refresh(), gerakQ.refresh()])
  }
}
async function hapusSatu(m: CkMutasi) {
  if (!bolehUbahBaris(m)) return
  const kata = labelMutasi(m).toLowerCase()
  if (!await konfirm({
    judul: `Hapus ${kata} ini?`,
    isi: `${m.item} — ${fmtQty(Number(m.qtyInput ?? m.qty) || 0)} ${m.unitInput ?? ''} (${tglPendek(m.tanggal)}) dihapus dari riwayat dan stok ${info.value.singkat} ${m.arah === 'keluar' ? 'kembali bertambah' : 'berkurang'}.${m.sebab === 'pengajuan' && m.ref ? ` Pesanan ${m.ref} ikut terhapus.` : ''} Tidak bisa dibatalkan.`,
  })) return
  await hapusBaris2([m], `Hapus ${kata} ${m.item} dari ${info.value.singkat}`)
}

// --- Riwayat per barang (klik barang di tab Stok) ---------------------------------
/**
 * Which edit path a movement takes: `kirim` = an Ordering history row
 * (delivery, or a warehouse pick-up) through `/ck/deliveries`; `manual` = a
 * Purchasing movement (produksi / terima / penyesuaian / rusak) through
 * `/ck/movements`; null = a check-in row, which only changes through Check-in.
 */
function jenisUbah(m: CkMutasi): 'kirim' | 'manual' | null {
  if (m.sebab === 'kiriman' && !m.ref) return 'kirim'
  // Pick-ups of both warehouses (CK since Dec 2026); the server keeps their order in step.
  if (m.sebab === 'pengajuan' && m.arah === 'keluar' && m.ref) return 'kirim'
  if (!m.ref && m.sebab !== 'kiriman' && m.sebab !== 'pengajuan') return 'manual'
  return null
}
/** Manual movements are Purchasing writes (server guard: Purchasing page `ck`). */
const bisaManual = computed(() => hasAccess(me.value, ['purchasing']) && bolehUbahPurchasing('ck'))
function bolehUbahBaris(m: CkMutasi) {
  const j = jenisUbah(m)
  return j === 'kirim' ? bisaUbah.value : j === 'manual' ? bisaManual.value : false
}
const LABEL_SEBAB: Record<string, string> = { produksi: 'Produksi', terima: 'Terima barang', penyesuaian: 'Penyesuaian', rusak: 'Rusak' }
function labelMutasi(m: CkMutasi) {
  if (m.sebab === 'kiriman') return 'Kiriman'
  if (m.sebab === 'pengajuan') return m.arah === 'keluar' ? 'Pengambilan' : 'Check-in'
  return LABEL_SEBAB[m.sebab ?? ''] ?? (m.arah === 'keluar' ? 'Keluar' : 'Masuk')
}

const barangRiwayat = ref('')
const sheetRiwayat = ref(false)
function bukaRiwayat(item: string) {
  barangRiwayat.value = item
  sheetRiwayat.value = true
}
/** Every movement of the picked item, newest first, each with the balance right after it. */
const mutasiBarang = computed(() => {
  const rows = gerakGudang.value
    .filter(m => m.item === barangRiwayat.value)
    .slice()
    .sort((a, b) => `${a.tanggal || ''} ${a.waktu || ''}`.localeCompare(`${b.tanggal || ''} ${b.waktu || ''}`))
  let jalan = 0
  return rows.map((m) => {
    jalan += (m.arah === 'keluar' ? -1 : 1) * (Number(m.qty) || 0)
    return { m, saldo: jalan }
  }).reverse()
})
const saldoBarang = computed(() => saldo.value.find(s => s.item === barangRiwayat.value))
async function hapusKelompok(g: BatchRiwayat) {
  if (!bisaUbah.value) return
  const ambil = g.jenis === 'ambil'
  if (!await konfirm({
    judul: `Hapus seluruh ${ambil ? 'pengambilan' : 'kiriman'} ini?`,
    isi: `${g.baris.length} barang tanggal ${tglPendek(g.tanggal)} dihapus dari riwayat dan stok ${info.value.singkat} dihitung ulang. Tidak bisa dibatalkan.`,
    daftar: g.baris.map(m => `${m.item} — ${fmtQty(Number(m.qtyInput ?? m.qty) || 0)} ${m.unitInput ?? ''}`),
  })) return
  await hapusBaris2(g.baris, `Hapus seluruh ${ambil ? 'pengambilan' : 'kiriman'} (${g.baris.length} barang) ${tglPendek(g.tanggal)} dari ${info.value.singkat}`)
}
async function hapusSemuaKiriman() {
  if (!bisaUbah.value) return
  const dapatDihapus = kiriman.value.filter(m => !m.ref)
  if (!dapatDihapus.length) return
  if (!await konfirm({
    judul: 'Hapus semua riwayat kiriman?',
    isi: `${dapatDihapus.length} baris kiriman ke ${info.value.singkat} dihapus dan stok ${info.value.singkat} dihitung ulang. Tidak bisa dibatalkan.`,
    daftar: dapatDihapus.slice(0, 50).map(m => `${tglPendek(m.tanggal)} · ${m.item} — ${fmtQty(Number(m.qtyInput ?? m.qty) || 0)} ${m.unitInput ?? ''}`),
  })) return
  await hapusBaris2(dapatDihapus, `Hapus semua riwayat kiriman (${dapatDihapus.length} baris) dari ${info.value.singkat}`)
}

/** "diubah Nama · 12 Nov 14:30" — who last edited a movement, and when. */
function ketUbah(m: CkMutasi) {
  const at = String(m.diubahAt || '')
  const kapan = at.length >= 10 ? ` · ${tglPendek(at.slice(0, 10))}${at.length >= 16 ? ` ${at.slice(11, 16)}` : ''}` : ''
  const kali = (m.nUbah ?? 0) > 1 ? ` (${m.nUbah}×)` : ''
  return `diubah ${m.diubahOleh || '—'}${kapan}${kali}`
}

// Pages of 25, sorted over the whole list (owner request, Dec 2026).
const pgSaldo = useHalamanTabel(() => saldoTampil.value, () => kolomStok)
const pgKirim = useHalamanTabel(() => kiriman.value, () => kolomKirim)
const pgRiwayat = useHalamanTabel(() => riwayatBatch.value, undefined, { per: 10 })
const kolomKirim: TableColumn<CkMutasi>[] = [
  { accessorKey: 'tanggal', header: 'Tanggal' },
  { accessorKey: 'item', header: 'Barang' },
  { accessorKey: 'qtyInput', header: 'Jumlah' },
  { accessorKey: 'pic', header: 'Pencatat' },
  { id: 'aksi', header: '' },
]

// --- Ubah kiriman (pensil per baris riwayat → modal tanggal/jumlah/satuan)
const sheetUbah = ref(false)
const ubah = ref({ id: '', item: '', tanggal: '', qty: 1, unit: 'Pack', jenis: 'kirim' as 'kirim' | 'manual', judul: 'Ubah kiriman', arah: '', sebab: '', catatan: '' })
function bukaUbah(m: CkMutasi) {
  const jenis = jenisUbah(m)
  if (!jenis) {
    toast.add({ title: 'Baris ini tidak bisa diubah di sini', description: 'Mutasi dari pengajuan hanya berubah lewat check-in; salah barang dicatat lewat penyesuaian.', color: 'warning' })
    return
  }
  if (!bolehUbahBaris(m)) {
    toast.add({ title: 'Hanya bisa dilihat', description: jenis === 'manual' ? 'Mutasi manual hanya bisa diubah oleh peran Purchasing yang boleh mengubah.' : 'Peran Ordering kamu tidak boleh mengubah kiriman gudang ini.', color: 'warning' })
    return
  }
  ubah.value = {
    id: m.id,
    item: m.item,
    tanggal: m.tanggal || '',
    qty: Number(m.qtyInput ?? m.qty) || 1,
    unit: m.unitInput || 'Pack',
    jenis,
    judul: `Ubah ${labelMutasi(m).toLowerCase()}`,
    arah: m.arah,
    sebab: m.sebab || '',
    catatan: m.catatan || '',
  }
  sheetUbah.value = true
}
/** Same option builder as form Kirim — the item itself is fixed. */
const opsiUbah = computed(() => opsiSatuan(ubah.value.item))
/**
 * Stale-master ribbon: the stored qty was computed with the master of that
 * day; the modal recomputes with today's. When they differ the ribbon says
 * so ("Tercatat X → akan jadi Y") — and saving stays allowed, identical
 * numbers included (the server keeps them under the stale-master rule).
 */
const basiUbah = computed(() => {
  const m = gerakGudang.value.find(x => x.id === ubah.value.id)
  if (!m) return null
  const p = produkRow(m.item)
  const hitung = ckKeDasar(Number(ubah.value.qty) || 0, ubah.value.unit, p
    ? { satuanDasar: p.satuanDasar, isi: p.isi, packIsi: p.packIsi }
    : undefined)
  if (hitung === null) return null
  if (Math.abs(hitung - m.qty) <= 0.0001) return null
  const unitStok = String(p?.satuanDasar ?? m.packSatuan ?? '').trim()
  const t = (n: number) => (unitStok ? `${fmtQty(n)} ${unitStok}` : fmtQty(n))
  return `Tercatat ${t(m.qty)} → akan jadi ${t(hitung)}`
})
const menyimpanUbah = ref(false)
async function simpanUbah() {
  if (!(Number(ubah.value.qty) > 0)) {
    toast.add({ title: 'Jumlah harus lebih dari 0', color: 'warning' })
    return
  }
  menyimpanUbah.value = true
  try {
    if (ubah.value.jenis === 'manual') {
      // Same body as Purchasing › Central Kitchen sends: the whole row, item and direction unchanged.
      await patchMovement(ubah.value.id, {
        item: ubah.value.item,
        arah: ubah.value.arah,
        qtyInput: Number(ubah.value.qty),
        unitInput: ubah.value.unit,
        sebab: ubah.value.sebab || undefined,
        tanggal: ubah.value.tanggal || undefined,
        catatan: ubah.value.catatan.trim() || undefined,
        gudang: props.gudang,
      }, versiKirim.value[ubah.value.id])
    }
    else {
      await patchDelivery(ubah.value.id, {
        tanggal: ubah.value.tanggal || undefined,
        qtyInput: Number(ubah.value.qty),
        unitInput: ubah.value.unit,
        gudang: props.gudang,
      }, versiKirim.value[ubah.value.id])
    }
    sheetUbah.value = false
    await Promise.all([saldoQ.refresh(), gerakQ.refresh()])
    toast.add({ title: 'Perubahan tersimpan', description: `Stok ${info.value.singkat} dihitung ulang.`, color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => gerakQ.refresh()))) toast.add({ title: 'Gagal menyimpan', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    menyimpanUbah.value = false
  }
}

function unduhStok() {
  const sel = (v: string) => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
  unduhCsvStock(
    `stok-${bar.value ? 'gudang-bar' : 'ck'}-${hariIni()}.csv`,
    // Same strings as on screen, so the file matches what the crew just read.
    ['Barang,Saldo,Masuk,Keluar,Terakhir', ...saldo.value.map(s => [s.item, tampilStok(s.item, s.saldo).utama, tampilStok(s.item, s.masuk).utama, tampilStok(s.item, s.keluar).utama, s.terakhir ?? ''].map(sel).join(','))].join('\n'),
  )
}

const opsiSub = computed(() => [
  { value: 'stok' as const, label: `Stok ${info.value.singkat} sekarang`, icon: 'i-lucide-box' },
  ...(bisaUbah.value
    ? [
        { value: 'minta' as const, label: `Minta dari ${info.value.singkat}`, icon: 'i-lucide-download' },
        { value: 'kirim' as const, label: `Kirim ke ${info.value.singkat}`, icon: 'i-lucide-upload' },
      ]
    : []),
  { value: 'riwayat' as const, label: bar.value ? 'Riwayat batch' : 'Riwayat kiriman', icon: 'i-lucide-receipt' },
])
</script>

<template>
  <AppPage
    :title="info.nama"
    :description="bar ? 'Stok Gudang Bar — diminta tim bar' : 'Pengajuan ke Central Kitchen'"
  >
    <template #actions>
      <UButton
        label="Refresh stok"
        icon="i-lucide-refresh-cw"
        variant="outline"
        @click="saldoQ.refresh(); gerakQ.refresh()"
      />
      <UButton
        label="Unduh stok (CSV)"
        icon="i-lucide-download"
        variant="outline"
        @click="unduhStok"
      />
    </template>

    <AppStatGrid>
      <AppStat
        :label="`Barang ${info.singkat}`"
        :value="String(saldo.length)"
        satuan="barang"
        :icon="bar ? 'i-lucide-wine' : 'i-lucide-warehouse'"
        :tone="bar ? 'vip' : 'info'"
      />
      <AppStat
        label="Saldo negatif"
        :value="String(saldo.filter(s => s.saldo < 0).length)"
        satuan="barang"
        icon="i-lucide-alert-triangle"
        tone="error"
      />
      <AppStat
        :label="bar ? 'Batch tercatat' : 'Kiriman tercatat'"
        :value="String(bar ? riwayatBatch.length : kiriman.length)"
        :satuan="bar ? 'batch' : 'baris'"
        icon="i-lucide-package"
      />
    </AppStatGrid>

    <AppPanel :title="info.nama">
      <template #head>
        <AppSeg
          v-model="sub"
          :options="opsiSub"
        />
      </template>

      <div v-if="sub === 'stok'">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
          <UInput
            v-model="cariStok"
            type="search"
            icon="i-lucide-search"
            placeholder="Cari barang atau kategori…"
            class="w-full sm:max-w-xs"
          />
          <p class="text-sm text-muted">
            Klik barang untuk melihat riwayat keluar-masuknya. Angka besar = pack (atau satuan beli terkecil), angka kecil = satuan dasarnya.
            <template v-if="jumlahMinus || jumlahHabis">
              ·
              <b
                v-if="jumlahMinus"
                class="text-error"
              >{{ jumlahMinus }} minus</b><template v-if="jumlahMinus && jumlahHabis">
                ,
              </template><b
                v-if="jumlahHabis"
                class="text-error"
              >{{ jumlahHabis }} habis</b> — ditaruh paling atas.
            </template>
          </p>
        </div>
        <div class="hidden lg:block">
          <AppTabel
            :halaman="false"
            :columns="kolomStok"
            :data="pgSaldo.rows.value"
            :empty="cariStok ? `Tidak ada barang yang cocok dengan “${cariStok}”.` : `Belum ada stok ${info.singkat}.`"
            :meta="{ class: { tr: 'cursor-pointer' } }"
            @urut-kolom="pgSaldo.tangkap"
            @select="(_e: Event, row: { original: CkSaldo }) => bukaRiwayat(row.original.item)"
          >
            <template #item-cell="{ row }">
              <div>
                <b class="text-highlighted">{{ row.original.item }}</b>
                <AppStatus
                  v-if="row.original.saldo <= 0"
                  color="error"
                  :icon="row.original.saldo < 0 ? 'i-lucide-circle-minus' : 'i-lucide-package-x'"
                  size="sm"
                  class="ms-2"
                >
                  {{ row.original.saldo < 0 ? 'Minus' : 'Habis' }}
                </AppStatus>
                <p
                  v-if="stokTampil[row.original.item]?.ket"
                  class="text-xs text-dimmed"
                >
                  {{ stokTampil[row.original.item]?.ket }}
                </p>
              </div>
            </template>
            <template #saldo-cell="{ row }">
              <div class="text-right">
                <b
                  class="num text-base"
                  :class="row.original.saldo <= 0 ? 'text-error' : 'text-highlighted'"
                >{{ stokTampil[row.original.item]?.utama }}</b>
                <p
                  v-if="stokTampil[row.original.item]?.kecil"
                  class="text-xs text-dimmed"
                >
                  {{ stokTampil[row.original.item]?.kecil }}
                </p>
              </div>
            </template>
            <template #masuk-cell="{ row }">
              <span class="num">{{ tampilStok(row.original.item, row.original.masuk).utama }}</span>
            </template>
            <template #keluar-cell="{ row }">
              <span class="num">{{ tampilStok(row.original.item, row.original.keluar).utama }}</span>
            </template>
          </AppTabel>
        </div>
        <div class="flex flex-col gap-2 lg:hidden">
          <button
            v-for="s in pgSaldo.rows.value"
            :key="s.item"
            type="button"
            class="flex items-center justify-between rounded-xl border border-default p-3 text-left transition-colors hover:bg-elevated/50"
            @click="bukaRiwayat(s.item)"
          >
            <div>
              <b class="text-highlighted">{{ s.item }}</b>
              <AppStatus
                v-if="s.saldo <= 0"
                color="error"
                :icon="s.saldo < 0 ? 'i-lucide-circle-minus' : 'i-lucide-package-x'"
                size="sm"
                class="ms-2"
              >
                {{ s.saldo < 0 ? 'Minus' : 'Habis' }}
              </AppStatus>
              <p
                v-if="stokTampil[s.item]?.ket"
                class="text-xs text-dimmed"
              >
                {{ stokTampil[s.item]?.ket }}
              </p>
              <p class="text-sm text-muted">
                Masuk {{ tampilStok(s.item, s.masuk).utama }} · Keluar {{ tampilStok(s.item, s.keluar).utama }}
              </p>
            </div>
            <div class="text-right">
              <b
                class="num text-lg"
                :class="s.saldo <= 0 ? 'text-error' : 'text-highlighted'"
              >{{ stokTampil[s.item]?.utama }}</b>
              <p
                v-if="stokTampil[s.item]?.kecil"
                class="text-xs text-dimmed"
              >
                {{ stokTampil[s.item]?.kecil }}
              </p>
            </div>
          </button>
          <p
            v-if="!saldoTampil.length"
            class="text-sm text-dimmed"
          >
            {{ cariStok ? `Tidak ada barang yang cocok dengan “${cariStok}”.` : `Belum ada stok ${info.singkat}.` }}
          </p>
        </div>
        <AppPager
          v-model:page="pgSaldo.hal.value"
          v-model:per="pgSaldo.per.value"
          :total="pgSaldo.total.value"
          satuan="barang"
        />
      </div>

      <!-- Minta and Kirim each get their own tint (owner request, Nov 2026) so a
           glance tells which form is open; rows inside sit on white. -->
      <div
        v-if="sub === 'minta'"
        class="rounded-xl border border-info/25 bg-info/5 p-3 sm:p-4"
      >
        <p class="mb-3 flex items-center gap-2 text-sm font-bold text-info">
          <UIcon
            name="i-lucide-download"
            class="size-4"
          />
          Minta dari {{ info.singkat }}
        </p>
        <p
          v-if="bar"
          class="mb-3 rounded-xl border-l-4 border-warning bg-warning/10 p-3 text-sm text-warning"
        >
          Stok Gudang Bar langsung berkurang sebanyak daftar di bawah — tidak lewat Check-in Penerimaan. Pastikan jumlahnya benar.
        </p>
        <AppFilterGrid>
          <UFormField label="PIC pemohon">
            <UInput
              :model-value="me?.name ?? ''"
              disabled
            />
          </UFormField>
          <UFormField :label="bar ? 'Tanggal ambil' : 'Tanggal dibutuhkan'">
            <AppTanggal
              v-model="tglButuh"
            />
          </UFormField>
        </AppFilterGrid>
        <div class="my-3 flex justify-end">
          <UButton
            label="Tambah barang"
            icon="i-lucide-plus"
            size="lg"
            class="min-h-10"
            @click="tambahBaris('minta', true)"
          />
        </div>
        <div class="flex flex-col gap-3">
          <div
            v-for="b in barisMinta"
            :key="b.k"
            class="grid grid-cols-2 gap-2 rounded-xl border border-default bg-default p-3 lg:grid-cols-[2fr_1fr_1fr_auto]"
          >
            <UFormField
              label="Barang"
              class="col-span-2 min-w-0 lg:col-span-1"
            >
              <div class="flex items-center gap-2">
                <USelectMenu
                  :model-value="b.item || undefined"
                  :items="opsiMinta"
                  virtualize
                  value-key="value"
                  :placeholder="`Cari barang ${info.singkat}…`"
                  :search-input="{ placeholder: 'Ketik nama barang…' }"
                  size="lg"
                  :ui="{ base: 'min-h-10' }"
                  class="min-w-0 flex-1"
                  @update:model-value="isiBarang(b, String($event ?? ''))"
                />
                <UButton
                  icon="i-lucide-layout-grid"
                  color="neutral"
                  variant="soft"
                  square
                  class="size-10 shrink-0 justify-center"
                  title="Pilih dari kategori"
                  aria-label="Pilih barang dari kategori"
                  @click="bukaPemilih('minta', b.k)"
                />
              </div>
            </UFormField>
            <UFormField label="Jumlah">
              <UInput
                v-model.number="b.qty"
                type="number"
                min="1"
                size="lg"
                class="w-full"
                :ui="{ base: 'min-h-10' }"
              />
            </UFormField>
            <UFormField label="Satuan">
              <USelect
                v-model="b.unit"
                :items="opsiSatuan(b.item)"
                size="lg"
                class="w-full"
                :ui="{ base: 'min-h-10' }"
              />
            </UFormField>
            <div class="col-span-2 flex items-end gap-2 lg:col-span-1">
              <span
                v-if="b.item && sisaOf(b.item) !== undefined"
                class="pb-2 text-sm text-muted"
              >Sisa {{ sisaOf(b.item) }}</span>
              <UButton
                icon="i-lucide-trash-2"
                variant="ghost"
                color="error"
                square
                class="ms-auto size-10 justify-center lg:ms-0"
                aria-label="Hapus baris"
                @click="hapusBaris('minta', b.k)"
              />
            </div>
          </div>
        </div>
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <UButton
            label="Tambah barang"
            icon="i-lucide-plus"
            size="lg"
            variant="outline"
            class="min-h-11 w-full justify-center bg-default lg:min-h-10"
            @click="tambahBaris('minta')"
          />
          <UButton
            label="Pilih barang dari kategori"
            icon="i-lucide-layout-grid"
            size="lg"
            variant="outline"
            class="min-h-11 w-full justify-center bg-default lg:min-h-10"
            @click="bukaPemilih('minta')"
          />
        </div>
        <div class="mt-4 flex flex-wrap justify-end gap-2">
          <UButton
            label="Simpan draft"
            icon="i-lucide-save"
            color="neutral"
            variant="outline"
            @click="simpanDraf('minta')"
          />
          <UButton
            :label="bar ? 'Catat pengambilan' : 'Kirim pengajuan'"
            icon="i-lucide-send"
            :loading="mengirim"
            @click="kirimMinta"
          />
        </div>
      </div>

      <div
        v-if="sub === 'kirim'"
        class="rounded-xl border border-success/25 bg-success/5 p-3 sm:p-4"
      >
        <p class="mb-3 flex items-center gap-2 text-sm font-bold text-success">
          <UIcon
            name="i-lucide-upload"
            class="size-4"
          />
          Kirim ke {{ info.singkat }}
        </p>
        <p class="mb-3 text-sm text-muted">
          Stok {{ info.singkat }} langsung bertambah begitu dicatat di sini. Hanya barang yang juga disimpan di outlet.
        </p>
        <AppFilterGrid>
          <UFormField label="Tanggal kirim">
            <AppTanggal
              v-model="tglKirim"
            />
          </UFormField>
        </AppFilterGrid>
        <div class="my-3 flex justify-end">
          <UButton
            label="Tambah item"
            icon="i-lucide-plus"
            size="lg"
            class="min-h-10"
            @click="tambahBaris('kirim', true)"
          />
        </div>
        <div class="flex flex-col gap-3">
          <div
            v-for="b in barisKirim"
            :key="b.k"
            class="grid grid-cols-2 gap-2 rounded-xl border border-default bg-default p-3 lg:grid-cols-[2fr_1fr_1fr_auto]"
          >
            <UFormField
              label="Barang"
              class="col-span-2 min-w-0 lg:col-span-1"
            >
              <div class="flex items-center gap-2">
                <USelectMenu
                  :model-value="b.item || undefined"
                  :items="opsiKirimBarang"
                  virtualize
                  value-key="value"
                  placeholder="Cari barang…"
                  :search-input="{ placeholder: 'Ketik nama barang…' }"
                  size="lg"
                  :ui="{ base: 'min-h-10' }"
                  class="min-w-0 flex-1"
                  @update:model-value="isiBarang(b, String($event ?? ''))"
                />
                <UButton
                  icon="i-lucide-layout-grid"
                  color="neutral"
                  variant="soft"
                  square
                  class="size-10 shrink-0 justify-center"
                  title="Pilih dari kategori"
                  aria-label="Pilih barang dari kategori"
                  @click="bukaPemilih('kirim', b.k)"
                />
              </div>
            </UFormField>
            <UFormField label="Jumlah">
              <UInput
                v-model.number="b.qty"
                type="number"
                min="1"
                size="lg"
                class="w-full"
                :ui="{ base: 'min-h-10' }"
              />
            </UFormField>
            <UFormField label="Satuan">
              <USelect
                v-model="b.unit"
                :items="opsiSatuan(b.item)"
                size="lg"
                class="w-full"
                :ui="{ base: 'min-h-10' }"
              />
            </UFormField>
            <div class="col-span-2 flex items-end gap-2 lg:col-span-1">
              <span
                v-if="b.item"
                class="pb-2 text-sm text-muted"
              >Sisa {{ sisaOf(b.item) ?? '0' }}</span>
              <UButton
                icon="i-lucide-trash-2"
                variant="ghost"
                color="error"
                square
                class="ms-auto size-10 justify-center lg:ms-0"
                aria-label="Hapus baris"
                @click="hapusBaris('kirim', b.k)"
              />
            </div>
          </div>
        </div>
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <UButton
            label="Tambah item"
            icon="i-lucide-plus"
            size="lg"
            variant="outline"
            class="min-h-11 w-full justify-center bg-default lg:min-h-10"
            @click="tambahBaris('kirim')"
          />
          <UButton
            label="Pilih item dari kategori"
            icon="i-lucide-layout-grid"
            size="lg"
            variant="outline"
            class="min-h-11 w-full justify-center bg-default lg:min-h-10"
            @click="bukaPemilih('kirim')"
          />
        </div>
        <div class="mt-4 flex flex-wrap justify-end gap-2">
          <UButton
            label="Simpan draft"
            icon="i-lucide-save"
            color="neutral"
            variant="outline"
            @click="simpanDraf('kirim')"
          />
          <UButton
            label="Catat kiriman"
            icon="i-lucide-check"
            :loading="mengirim"
            @click="catatKirim"
          />
        </div>
      </div>

      <!-- Gudang Bar: per batch, pick-ups and deliveries together. -->
      <div
        v-if="sub === 'riwayat' && bar"
        class="flex flex-col gap-3"
      >
        <div
          v-for="g in pgRiwayat.rows.value"
          :key="g.kunci"
          class="rounded-xl border p-3"
          :class="g.jenis === 'ambil' ? 'border-info/25 bg-info/5' : 'border-success/25 bg-success/5'"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <AppStatus
                :color="g.jenis === 'ambil' ? 'info' : 'success'"
                size="sm"
              >
                {{ g.jenis === 'ambil' ? 'Pengambilan' : 'Kiriman' }}
              </AppStatus>
              <b class="text-highlighted">{{ tglPendek(g.tanggal) }}</b>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-sm text-muted">{{ g.baris.length }} barang · {{ g.pic || '—' }}{{ g.tim ? ` · ${g.tim}` : '' }}</span>
              <UButton
                v-if="bisaUbah"
                label="Hapus semua"
                icon="i-lucide-trash-2"
                color="error"
                variant="ghost"
                size="sm"
                :loading="menghapus"
                @click="hapusKelompok(g)"
              />
            </div>
          </div>
          <ul class="mt-2 flex flex-col divide-y divide-default">
            <li
              v-for="m in g.baris"
              :key="m.id"
              class="flex items-center justify-between gap-2 py-1.5"
            >
              <div>
                <span class="text-highlighted">{{ m.item }}</span>
                <p
                  v-if="(m.nUbah ?? 0) > 0"
                  class="text-xs text-dimmed"
                >
                  {{ ketUbah(m) }}
                </p>
              </div>
              <div class="flex items-center gap-1">
                <span class="num text-sm">{{ fmtQty(Number(m.qtyInput ?? m.qty) || 0) }} {{ m.unitInput }}</span>
                <UButton
                  v-if="bisaUbah"
                  icon="i-lucide-pencil"
                  variant="ghost"
                  size="sm"
                  :aria-label="`Ubah ${g.jenis === 'ambil' ? 'pengambilan' : 'kiriman'} ${m.item}`"
                  @click="bukaUbah(m)"
                />
                <UButton
                  v-if="bisaUbah"
                  icon="i-lucide-trash-2"
                  variant="ghost"
                  color="error"
                  size="sm"
                  :aria-label="`Hapus ${g.jenis === 'ambil' ? 'pengambilan' : 'kiriman'} ${m.item}`"
                  @click="hapusSatu(m)"
                />
              </div>
            </li>
          </ul>
        </div>
        <p
          v-if="!riwayatBatch.length"
          class="text-sm text-dimmed"
        >
          Pengambilan dan kiriman Gudang Bar akan muncul di sini.
        </p>
        <AppPager
          v-model:page="pgRiwayat.hal.value"
          v-model:per="pgRiwayat.per.value"
          :total="pgRiwayat.total.value"
          :sizes="[10, 25, 50]"
          satuan="batch"
        />
      </div>

      <div v-if="sub === 'riwayat' && !bar">
        <div
          v-if="bisaUbah && kiriman.length"
          class="mb-3 flex justify-end"
        >
          <UButton
            label="Hapus semua riwayat"
            icon="i-lucide-trash-2"
            color="error"
            variant="outline"
            size="sm"
            :loading="menghapus"
            @click="hapusSemuaKiriman"
          />
        </div>
        <div class="hidden lg:block">
          <AppTabel
            :halaman="false"
            :columns="kolomKirim"
            :data="pgKirim.rows.value"
            @urut-kolom="pgKirim.tangkap"
          >
            <template #item-cell="{ row }">
              <div>
                <b class="text-highlighted">{{ row.original.item }}</b>
                <p
                  v-if="(row.original.nUbah ?? 0) > 0"
                  class="text-xs text-dimmed"
                >
                  {{ ketUbah(row.original) }}
                </p>
              </div>
            </template>
            <template #aksi-cell="{ row }">
              <div class="flex justify-end">
                <UButton
                  icon="i-lucide-pencil"
                  variant="ghost"
                  size="sm"
                  :aria-label="`Ubah kiriman ${row.original.item}`"
                  @click="bukaUbah(row.original)"
                />
                <UButton
                  v-if="bisaUbah"
                  icon="i-lucide-trash-2"
                  variant="ghost"
                  color="error"
                  size="sm"
                  :aria-label="`Hapus kiriman ${row.original.item}`"
                  @click="hapusSatu(row.original)"
                />
              </div>
            </template>
          </AppTabel>
        </div>
        <div class="flex flex-col gap-2 lg:hidden">
          <div
            v-for="m in pgKirim.rows.value"
            :key="m.id"
            class="rounded-xl border border-default p-3"
          >
            <div class="flex items-start justify-between gap-2">
              <div>
                <b class="text-highlighted">{{ m.item }}</b>
                <p class="text-sm text-muted">
                  {{ tglPendek(m.tanggal) }} · {{ m.qtyInput }} {{ m.unitInput }} · {{ m.pic }}
                </p>
                <p
                  v-if="(m.nUbah ?? 0) > 0"
                  class="text-xs text-dimmed"
                >
                  {{ ketUbah(m) }}
                </p>
              </div>
              <UButton
                icon="i-lucide-pencil"
                variant="ghost"
                :aria-label="`Ubah kiriman ${m.item}`"
                @click="bukaUbah(m)"
              />
              <UButton
                v-if="bisaUbah"
                icon="i-lucide-trash-2"
                variant="ghost"
                color="error"
                :aria-label="`Hapus kiriman ${m.item}`"
                @click="hapusSatu(m)"
              />
            </div>
          </div>
          <p
            v-if="!kiriman.length"
            class="text-sm text-dimmed"
          >
            Belum ada kiriman.
          </p>
        </div>
        <AppPager
          v-model:page="pgKirim.hal.value"
          v-model:per="pgKirim.per.value"
          :total="pgKirim.total.value"
          satuan="kiriman"
        />
      </div>
    </AppPanel>

    <ResponsiveSheet
      v-model:open="sheetRiwayat"
      :title="`Riwayat ${barangRiwayat}`"
      :description="`Semua barang masuk & keluar ${info.singkat}, terbaru di atas.`"
      detail
    >
      <div class="flex flex-col gap-3">
        <div class="grid grid-cols-3 gap-2 text-center">
          <div class="rounded-xl border border-default p-2">
            <p class="text-xs text-muted">
              Sisa
            </p>
            <b
              class="num"
              :class="(saldoBarang?.saldo ?? 0) <= 0 ? 'text-error' : 'text-highlighted'"
            >{{ tampilStok(barangRiwayat, saldoBarang?.saldo ?? 0).utama }}</b>
          </div>
          <div class="rounded-xl border border-default p-2">
            <p class="text-xs text-muted">
              Masuk
            </p>
            <b class="num text-success">{{ tampilStok(barangRiwayat, saldoBarang?.masuk ?? 0).utama }}</b>
          </div>
          <div class="rounded-xl border border-default p-2">
            <p class="text-xs text-muted">
              Keluar
            </p>
            <b class="num text-error">{{ tampilStok(barangRiwayat, saldoBarang?.keluar ?? 0).utama }}</b>
          </div>
        </div>
        <p class="text-sm text-muted">
          Salah ketik? Ubah jumlah, satuan, atau tanggal lewat ikon pensil, atau hapus barisnya; stok dihitung ulang. Mengubah atau menghapus pengambilan ikut mengubah atau menghapus pesanannya.
        </p>
        <ul class="flex flex-col divide-y divide-default rounded-xl border border-default">
          <li
            v-for="{ m, saldo: s } in mutasiBarang"
            :key="m.id"
            class="flex items-start justify-between gap-2 p-3"
          >
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <AppStatus
                  :color="m.arah === 'keluar' ? 'error' : 'success'"
                  :icon="m.arah === 'keluar' ? 'i-lucide-arrow-up-right' : 'i-lucide-arrow-down-left'"
                  size="sm"
                >
                  {{ labelMutasi(m) }}
                </AppStatus>
                <span class="text-sm text-highlighted">{{ [tglPendek(m.tanggal), (m.waktu || '').length >= 16 ? m.waktu?.slice(11, 16) : ''].filter(Boolean).join(' · ') }}</span>
              </div>
              <p class="mt-0.5 text-xs text-muted">
                {{ m.pic || '—' }}{{ m.tim ? ` · ${m.tim}` : '' }}{{ m.catatan && m.catatan !== '-' ? ` · ${m.catatan}` : '' }}
              </p>
              <p
                v-if="(m.nUbah ?? 0) > 0"
                class="text-xs text-dimmed"
              >
                {{ ketUbah(m) }}
              </p>
            </div>
            <div class="flex shrink-0 items-start gap-1">
              <div class="text-right">
                <b
                  class="num text-sm"
                  :class="m.arah === 'keluar' ? 'text-error' : 'text-success'"
                >{{ m.arah === 'keluar' ? '−' : '+' }}{{ fmtQty(Number(m.qtyInput ?? m.qty) || 0) }} {{ m.unitInput }}</b>
                <p class="num text-xs text-dimmed">
                  sisa {{ tampilStok(m.item, s).utama }}
                </p>
              </div>
              <template v-if="bolehUbahBaris(m)">
                <UButton
                  icon="i-lucide-pencil"
                  variant="ghost"
                  size="sm"
                  :aria-label="`Ubah ${labelMutasi(m).toLowerCase()} ${m.tanggal}`"
                  @click="bukaUbah(m)"
                />
                <UButton
                  icon="i-lucide-trash-2"
                  variant="ghost"
                  color="error"
                  size="sm"
                  :loading="menghapus"
                  :aria-label="`Hapus ${labelMutasi(m).toLowerCase()} ${m.tanggal}`"
                  @click="hapusSatu(m)"
                />
              </template>
            </div>
          </li>
          <li
            v-if="!mutasiBarang.length"
            class="p-3 text-sm text-dimmed"
          >
            Belum ada barang masuk atau keluar.
          </li>
        </ul>
      </div>
    </ResponsiveSheet>

    <ResponsiveSheet
      v-model:open="sheetUbah"
      :title="ubah.judul"
      lebar="sedang"
    >
      <div class="flex flex-col gap-3">
        <UFormField label="Barang">
          <UInput
            :model-value="ubah.item"
            disabled
          />
        </UFormField>
        <div class="grid grid-cols-2 gap-2">
          <UFormField label="Tanggal">
            <AppTanggal v-model="ubah.tanggal" />
          </UFormField>
          <UFormField label="Jumlah">
            <UInput
              v-model.number="ubah.qty"
              type="number"
              min="0"
              step="any"
            />
          </UFormField>
        </div>
        <UFormField label="Satuan">
          <USelect
            v-model="ubah.unit"
            :items="opsiUbah"
          />
        </UFormField>
        <UFormField
          v-if="ubah.jenis === 'manual'"
          label="Catatan"
        >
          <UInput v-model="ubah.catatan" />
        </UFormField>
        <p
          v-if="basiUbah"
          class="rounded-xl border-l-4 border-warning bg-warning/10 p-3 text-sm text-warning"
        >
          {{ basiUbah }}. Satuan stok berubah setelah kiriman ini dicatat — menyimpan tetap diizinkan.
        </p>
        <div class="flex justify-end gap-2">
          <UButton
            label="Batal"
            variant="outline"
            @click="sheetUbah = false"
          />
          <UButton
            label="Simpan"
            :loading="menyimpanUbah"
            @click="simpanUbah"
          />
        </div>
      </div>
    </ResponsiveSheet>

    <StockPilihBahan
      v-model:open="pemilih.open"
      :produk="daftarDari(pemilih.ke)"
      :awal="namaDiPemilih"
      :tunggal="pemilih.k !== null"
      @pakai="pakaiPilihan"
    />
  </AppPage>
</template>
