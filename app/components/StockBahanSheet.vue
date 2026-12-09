<!--
  One editor for a raw material (owner, Dec 2026): Purchasing › Database & Vendor
  and HPP › Bahan & Harga open this same sheet, so identity, units, vendors,
  Daily SO and the purchase price are edited in one place from either page.

  Saving writes the product first (the server creates / renames the paired
  `hpp_bahan` row), then the price fields onto that ingredient. An HPP-only
  ingredient (no product) can stay HPP-only or be registered in Purchasing.
-->
<script setup lang="ts">
import type { ProdukStock } from '~/composables/useStock'
import type { BahanHpp } from '~/utils/pohon-resep'
import {
  bolehUbahPurchasing,
  createIngredient,
  createProduk,
  hppIngredientsHalaman,
  patchIngredient,
  patchProduk,
  useBahanHpp,
  useProdukStock,
  useVendorStock,
} from '~/composables/useStock'
import { apiErrorMessage } from '~/composables/useApi'
import { hasAccess } from '~/composables/useMe'
import { SATUAN_TERSEDIA, ckKeDasar } from '~/utils/stock-catat'
import { satuanSekeluarga, low } from '~/utils/stock-hpp'
import { tanganiKonflik, type Versi } from '~/utils/versi'
import { tulisAngka } from '~/utils/angka'
import { KOSONG, dariKosong } from '~/utils/pilih-kosong'
import { adaDiGudang, kirimPack, muatPack, periksaPack, satuanPack } from '~/utils/pack-stock'

const props = defineProps<{
  /** Product to edit (Database & Vendor). */
  produk?: ProdukStock | null
  /** Ingredient to edit (HPP); its product is looked up by pair. */
  bahan?: BahanHpp | null
  /** The product's version as the opening page read it (a paged list is fresher than the cached master). */
  versi?: Versi
}>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ tersimpan: [nama: string] }>()

const toast = useToast()
const me = useMe()
/** Product fields: Purchasing Database editors, and HPP (the API lets HPP save products). */
const bisaProduk = computed(() => bolehUbahPurchasing('database', ['hpp']))
/** Price fields live in HPP. */
const bisaHarga = computed(() => hasAccess(me.value, ['hpp']))

const KATEGORI = ['DRY ITEM', 'CHILLER ITEM', 'FRESH', 'OPERATIONAL', 'STORE ITEM', 'Liquid/Syrup', 'Tea Section', 'Fresh Fruits', 'Cake', 'Kelapa', 'Buah Prep', 'Packaging', 'Powder', 'Powder Herbs']
const AREA = ['Kitchen', 'Bar', 'Floor']
/** The note the server stamps on rows it creates from Purchasing. */
const CATATAN_OTOMATIS = 'Dibuat otomatis dari Purchasing'

const produkQ = useProdukStock()
const vendorQ = useVendorStock()
// Only HPP holders may read ingredients; others never call it.
const bahanQ = bisaHarga.value ? useBahanHpp() : null
const versiProduk = computed(() => produkQ.data.value?.versions ?? {})
const namaVendorSemua = computed(() => (vendorQ.data.value?.rows ?? []).map(v => v.nama))
const produkPeta = computed(() => new Map((produkQ.data.value?.rows ?? []).map(p => [low(p.nama), p])))

/** Pair by `produk` first, then by the same name; `produk` "-" (old "no pair" mark) falls back to the name. */
function pasanganOf(b: { nama?: unknown, produk?: unknown }) {
  const produk = String(b.produk ?? '').trim()
  return (produk && produk !== '-' ? produkPeta.value.get(low(produk)) : undefined)
    ?? produkPeta.value.get(low(String(b.nama ?? ''))) ?? null
}
function bahanOf(p: ProdukStock): BahanHpp | null {
  const rows = bahanQ?.data.value?.rows ?? []
  return rows.find(b => low(String(b.produk ?? '')) === low(p.nama))
    ?? rows.find(b => low(String(b.nama ?? '')) === low(p.nama)) ?? null
}

// ---------------------------------------------------------------- state
const produkEdit = ref<ProdukStock | null>(null)
const bahanEdit = ref<BahanHpp | null>(null)
/** HPP-only ingredient: register it in Purchasing too (full form) or keep it HPP-only. */
const daftarkan = ref(true)
const modeProduk = computed(() => !!produkEdit.value || daftarkan.value)

const kosongProduk = () => ({
  nama: '',
  sumber: 'vendor',
  satuanDasar: '',
  ...muatPack(),
  satuanTampil: '',
  diOutlet: false,
  utama: '',
  cadangan: [] as string[],
  satuan: [] as string[],
  isi: {} as Record<string, number>,
  kategori: '',
  area: [] as string[],
  caraBeli: 'antar',
  aktif: true,
})
const fp = ref(kosongProduk())
const fh = ref({ satuan: '', qty_beli: 0, harga_beli: 0, sisi_harga: 'auto', catatan: '', vendor: '', kategori: '' })
const cariCadangan = ref('')

const memuat = ref(false)
async function muat() {
  // Mounted on first use: wait for the lists the pairing and versions need.
  memuat.value = true
  try {
    await Promise.all([produkQ, bahanQ].filter(Boolean))
  }
  catch {
    // A failed read leaves the form usable from the props alone.
  }
  finally {
    memuat.value = false
  }
  const p = props.produk ?? (props.bahan ? pasanganOf(props.bahan) : null)
  const b = props.bahan ?? (p ? bahanOf(p) : null)
  produkEdit.value = p
  bahanEdit.value = b
  daftarkan.value = !b || !!p
  cariCadangan.value = ''
  fp.value = p
    ? {
        nama: p.nama,
        sumber: (p.sumber as string) || 'vendor',
        satuanDasar: (p.satuanDasar as string) || '',
        ...muatPack(p),
        satuanTampil: String((p as unknown as Record<string, unknown>).satuanTampil ?? ''),
        diOutlet: !!((p as unknown as Record<string, unknown>).diOutlet),
        utama: (p.utama as string) || '',
        cadangan: [...((p.cadangan as string[]) ?? [])],
        satuan: [...((p.satuan as string[]) ?? [])],
        isi: { ...((p.isi as Record<string, number>) ?? {}) },
        kategori: (p.kategori as string) || '',
        area: [...((p.area as string[]) ?? [])],
        caraBeli: (p.caraBeli as string) || 'antar',
        aktif: p.aktif !== false,
      }
    : { ...kosongProduk(), nama: String(b?.nama ?? ''), kategori: String(b?.kategori ?? ''), utama: String(b?.vendor ?? '') }
  const catatan = String(b?.catatan ?? '')
  fh.value = {
    satuan: String(b?.satuan ?? ''),
    qty_beli: Number(b?.qty_beli ?? 0),
    harga_beli: Number(b?.harga_beli ?? 0),
    sisi_harga: String(b?.sisi_harga ?? '') || 'auto',
    catatan: catatan.startsWith(CATATAN_OTOMATIS) ? '' : catatan,
    vendor: String(b?.vendor ?? ''),
    kategori: String(b?.kategori ?? ''),
  }
  tebakRef()
}
watch(open, (v) => {
  if (v) void muat()
}, { immediate: true })

const judulDesk = computed(() => produkEdit.value?.nama ?? (bahanEdit.value ? String(bahanEdit.value.nama ?? '') : 'Bahan baku baru'))
/** Existing HPP-only ingredient registered now: the product takes its name (the server pairs by name). */
const namaTerkunci = computed(() => !produkEdit.value && !!bahanEdit.value)
const cadanganTampil = computed(() => {
  const q = cariCadangan.value.trim().toLowerCase()
  return namaVendorSemua.value.filter(n => !q || n.toLowerCase().includes(q))
})

// ---------------------------------------------------------------- units (Purchasing)
/** Old rule: choosing Pack as the storage unit moves the good to "Curah / Eceran". */
const simpanPerPack = computed(() => satuanPack(fp.value.packSatuan))
watch(simpanPerPack, (ya) => {
  if (ya) fp.value.dipack = false
})
const gudang = computed(() => adaDiGudang(fp.value.sumber))
const opsiPackSatuan = computed(() => [...new Set([...SATUAN_TERSEDIA, fp.value.packSatuan].filter(Boolean))])
/** "Satuan Tampilan Stok": Otomatis plus every unit the crew could mean (falls back to automatic when it does not convert). */
const opsiTampil = computed(() => {
  const ada: string[] = []
  const tambah = (x: unknown) => {
    const s = String(x ?? '').trim()
    if (s && !ada.some(y => y.toLowerCase() === s.toLowerCase())) ada.push(s)
  }
  fp.value.satuan.forEach(tambah)
  if (fp.value.dipack && Number(fp.value.packIsi) > 0) tambah('Pack')
  tambah(fp.value.packSatuan)
  tambah(fp.value.satuanDasar)
  Object.keys(fp.value.isi ?? {}).forEach(tambah)
  tambah(fp.value.satuanTampil)
  SATUAN_TERSEDIA.forEach(tambah)
  return [{ value: KOSONG, label: 'Otomatis' }, ...ada.map(u => ({ value: u, label: u }))]
})
/**
 * "Ukuran satuan": how much base unit one bigger unit holds. Every checked unit
 * except the base unit (and Pack of a packed warehouse item, sized above);
 * units the system converts (Kg↔Gram, Liter↔ML) show as automatic.
 */
const dasarUkuran = computed(() => String(fp.value.satuanDasar || '').trim())
const barisUkuran = computed(() => {
  const dasar = dasarUkuran.value
  if (!dasar || fp.value.sumber === 'ck') return []
  return [...new Set(fp.value.satuan)]
    .filter(u => u.toLowerCase() !== dasar.toLowerCase() && (u.toLowerCase() !== 'pack' || !(gudang.value && fp.value.dipack)))
    .map(u => ({ unit: u, otomatis: ckKeDasar(1, u, { satuanDasar: dasar, isi: {} }) }))
})
/**
 * Multi-level sizes (1 Dus = 24 Botol, 1 Botol = 1000 ML). Storage stays "base
 * units per unit"; the reference unit only lives in the editor and is guessed
 * on open: the biggest other sized unit that divides this one evenly.
 */
const ukuranRef = ref<Record<string, string>>({})
const ukuranN = ref<Record<string, number>>({})
function basisOf(u: string): number {
  const dasar = dasarUkuran.value
  if (!u || u.toLowerCase() === dasar.toLowerCase()) return 1
  const oto = ckKeDasar(1, u, { satuanDasar: dasar, isi: {} })
  if (oto !== null) return oto
  return Number(fp.value.isi?.[u]) || 0
}
function tebakRef() {
  const dasar = dasarUkuran.value
  const ref_: Record<string, string> = {}
  const n_: Record<string, number> = {}
  for (const { unit } of barisUkuran.value) {
    const total = Number(fp.value.isi?.[unit]) || 0
    let pilih = dasar
    let best = 1
    for (const o of fp.value.satuan) {
      if (o === unit || o.toLowerCase() === 'pack') continue
      const b = basisOf(o)
      if (b > best && b < total && Math.abs(total / b - Math.round(total / b)) < 1e-9) {
        pilih = o
        best = b
      }
    }
    ref_[unit] = pilih
    n_[unit] = total ? Number((total / best).toFixed(3)) : 0
  }
  ukuranRef.value = ref_
  ukuranN.value = n_
}
function tulisIsi(unit: string, n: number) {
  const isi = Object.fromEntries(Object.entries(fp.value.isi ?? {}).filter(([k]) => k !== unit))
  const total = n * basisOf(ukuranRef.value[unit] || dasarUkuran.value)
  if (n > 0 && total > 0) isi[unit] = Number(total.toFixed(6))
  fp.value.isi = isi
}
function setUkuran(unit: string, v: string) {
  const n = Number(v) || 0
  ukuranN.value = { ...ukuranN.value, [unit]: n }
  tulisIsi(unit, n)
  for (const [u, r] of Object.entries(ukuranRef.value)) {
    if (r === unit && u !== unit) tulisIsi(u, ukuranN.value[u] || 0)
  }
}
function setRef(unit: string, r: string) {
  ukuranRef.value = { ...ukuranRef.value, [unit]: r }
  tulisIsi(unit, ukuranN.value[unit] || 0)
}
function opsiRef(unit: string) {
  const dasar = dasarUkuran.value
  return [dasar, ...barisUkuran.value.map(b => b.unit).filter(u => u !== unit && ukuranRef.value[u] !== unit)]
}
function setaraDasar(unit: string) {
  const r = ukuranRef.value[unit]
  const isi = Number(fp.value.isi?.[unit]) || 0
  return r && r !== dasarUkuran.value && isi ? `= ${tulisAngka(isi, 3)} ${dasarUkuran.value}` : ''
}

// ---------------------------------------------------------------- price (HPP)
/** Unit info straight from the form above, so a size typed there is offered here at once. */
const infoUnit = computed(() => ({ satuanDasar: fp.value.satuanDasar, isi: fp.value.isi, packIsi: Number(fp.value.packIsi) || 0 }))
/** HPP unit choices: base unit, ticked units, the stored one, plus Kg↔Gram / Liter↔ML. */
const satuanHppOpsi = computed(() => {
  const daftar: string[] = []
  const tambah = (x: unknown) => {
    const u = String(x ?? '').trim()
    if (u && !daftar.some(y => low(y) === low(u))) daftar.push(u)
  }
  tambah(fp.value.satuanDasar)
  fp.value.satuan.forEach(tambah)
  tambah(fh.value.satuan)
  ;[...daftar].forEach(u => satuanSekeluarga(u).forEach(tambah))
  return daftar
})
// A new pair defaults the HPP unit to the smallest unit set above.
watch(() => fp.value.satuanDasar || fp.value.satuan[0], (u) => {
  if (u && !bahanEdit.value && !fh.value.satuan) fh.value.satuan = u
})
function isiDalam(unit: string, satuan: string): number | null {
  const a = ckKeDasar(1, unit, infoUnit.value)
  const b = ckKeDasar(1, satuan, infoUnit.value)
  return a && b ? a / b : null
}
const tulisN = (n: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 4 }).format(n)
/** "1 Dus = 24 Botol = 24.000 ML": down to the smallest unit through the next unit that fits whole. */
function rantaiOf(u: string): string {
  const dasar = fp.value.satuanDasar.trim() || fh.value.satuan.trim()
  const total = isiDalam(u, dasar)
  if (!total || low(u) === low(dasar)) return `1 ${u}`
  let tengah = ''
  if (!satuanSekeluarga(u).length) {
    let best = 1
    for (const v of satuanHppOpsi.value) {
      if (low(v) === low(u) || low(v) === low(dasar) || satuanSekeluarga(v).length) continue
      const nv = isiDalam(v, dasar)
      if (nv && nv > best && nv < total && Math.abs(total / nv - Math.round(total / nv)) < 1e-9) {
        best = nv
        tengah = ` = ${tulisN(total / nv)} ${v}`
      }
    }
  }
  return `1 ${u}${tengah} = ${tulisN(total)} ${dasar}`
}
const TERSIMPAN = '__tersimpan'
const beliPerTebak = computed(() => {
  const q = Number(fh.value.qty_beli) || 0
  return satuanHppOpsi.value.find(u => Math.abs((isiDalam(u, fh.value.satuan.trim()) ?? -1) - q) < 1e-6) ?? ''
})
const opsiBeliPer = computed(() => {
  const sat = fh.value.satuan.trim()
  const hasil = satuanHppOpsi.value
    .filter(u => isiDalam(u, sat))
    .map(u => ({ value: u, label: rantaiOf(u) }))
  if (!beliPerTebak.value && Number(fh.value.qty_beli) > 0) hasil.push({ value: TERSIMPAN, label: `${tulisN(Number(fh.value.qty_beli) || 0)} ${sat} (tersimpan)` })
  return hasil
})
const beliPerKini = computed(() => beliPerTebak.value || (Number(fh.value.qty_beli) > 0 ? TERSIMPAN : undefined))
function pilihBeliPer(u: string) {
  if (u === TERSIMPAN) return
  const n = isiDalam(u, fh.value.satuan.trim())
  if (n) fh.value.qty_beli = Number(n.toFixed(6))
}

// ---------------------------------------------------------------- save
const menyimpan = ref(false)
const sisi = () => (fh.value.sisi_harga === 'auto' ? '' : fh.value.sisi_harga)

async function simpanProduk(): Promise<string> {
  const nama = (namaTerkunci.value ? String(bahanEdit.value?.nama ?? '') : fp.value.nama).trim()
  const body: Record<string, unknown> = {
    nama,
    sumber: fp.value.sumber === 'vendor' ? '' : fp.value.sumber,
    satuanDasar: fp.value.satuanDasar,
    isi: Object.fromEntries(Object.entries(fp.value.isi ?? {}).filter(([k]) => fp.value.satuan.some(s => s.toLowerCase() === k.toLowerCase()))),
    ...kirimPack(fp.value),
    // `''` = automatic display; an absent key would keep the old value.
    satuanTampil: fp.value.satuanTampil,
    diOutlet: fp.value.diOutlet,
    utama: fp.value.utama,
    cadangan: fp.value.cadangan,
    satuan: fp.value.satuan,
    kategori: fp.value.kategori,
    area: fp.value.area,
    caraBeli: fp.value.caraBeli === 'antar' ? '' : fp.value.caraBeli,
    aktif: fp.value.aktif,
  }
  if (produkEdit.value) await patchProduk(produkEdit.value.nama, body, props.versi ?? versiProduk.value[produkEdit.value.nama])
  else await createProduk(body as Partial<ProdukStock> & { nama: string })
  return nama
}

/** Price onto the paired ingredient, read fresh: saving the product may just have created or renamed it. */
async function simpanHargaPasangan(nama: string) {
  const r = await hppIngredientsHalaman({ q: nama, page: 1, perPage: 100 })
  const ada = r.rows.find(b => low(String(b.nama ?? '')) === low(nama))
  const body = {
    nama,
    satuan: fh.value.satuan.trim(),
    qty_beli: Number(fh.value.qty_beli) || 0,
    harga_beli: Number(fh.value.harga_beli) || 0,
    vendor: fp.value.utama,
    produk: nama,
    kategori: fp.value.kategori,
    catatan: fh.value.catatan.trim(),
    sisi_harga: sisi(),
    di_purchasing: true,
  }
  if (!ada) {
    await createIngredient(body)
    return
  }
  const sama = String(ada.satuan ?? '') === body.satuan
    && Number(ada.qty_beli ?? 0) === body.qty_beli
    && Number(ada.harga_beli ?? 0) === body.harga_beli
    && String(ada.sisi_harga ?? '') === body.sisi_harga
    && String(ada.catatan ?? '').trim() === body.catatan
    && String(ada.vendor ?? '') === body.vendor
    && String(ada.kategori ?? '') === body.kategori
  // Untouched auto note means "price not filled yet"; leave the row alone unless something changed.
  if (sama || (String(ada.catatan ?? '').startsWith(CATATAN_OTOMATIS) && !body.catatan && !body.harga_beli && String(ada.satuan ?? '') === body.satuan && Number(ada.qty_beli ?? 0) === body.qty_beli)) return
  await patchIngredient(String(ada.nama), body, r.versions[String(ada.nama)])
}

/** HPP-only ingredient (not in Purchasing). */
async function simpanBahanSaja() {
  const asal = bahanEdit.value
  const body = {
    nama: asal ? String(asal.nama ?? '') : fp.value.nama.trim(),
    satuan: fh.value.satuan.trim(),
    qty_beli: Number(fh.value.qty_beli) || 0,
    harga_beli: Number(fh.value.harga_beli) || 0,
    vendor: fh.value.vendor.trim(),
    produk: asal ? String(asal.produk ?? '') : '',
    kategori: fh.value.kategori.trim(),
    catatan: fh.value.catatan.trim(),
    sisi_harga: sisi(),
    di_purchasing: false,
  }
  if (asal?.nama) await patchIngredient(String(asal.nama), body, bahanQ?.data.value?.versions?.[String(asal.nama)])
  else await createIngredient(body)
  return body.nama
}

async function muatUlang() {
  await Promise.all([produkQ.refresh(), bahanQ?.refresh()])
}

async function simpan() {
  if (!(namaTerkunci.value ? String(bahanEdit.value?.nama ?? '') : fp.value.nama).trim()) {
    toast.add({ title: 'Nama bahan wajib diisi', color: 'warning' })
    return
  }
  if (modeProduk.value && bisaProduk.value) {
    const salahPack = periksaPack(fp.value)
    if (salahPack) {
      toast.add({ title: salahPack.judul, description: salahPack.pesan, color: 'error' })
      return
    }
  }
  menyimpan.value = true
  try {
    let nama: string
    if (modeProduk.value) {
      nama = bisaProduk.value ? await simpanProduk() : (produkEdit.value?.nama ?? fp.value.nama.trim())
      if (bisaHarga.value) await simpanHargaPasangan(nama)
    }
    else {
      nama = await simpanBahanSaja()
    }
    open.value = false
    await muatUlang()
    emit('tersimpan', nama)
    toast.add({ title: 'Bahan tersimpan', color: 'success' })
  }
  catch (e) {
    if (!(await tanganiKonflik(e, () => muatUlang()))) toast.add({ title: 'Gagal menyimpan', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    menyimpan.value = false
  }
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    title="Bahan baku"
    :description="judulDesk"
    :lebar="true"
  >
    <div class="flex flex-col gap-6">
      <!-- HPP-only ingredient: choose whether it joins Purchasing. -->
      <div
        v-if="!produkEdit && bisaProduk && bisaHarga"
        class="rounded-panel bg-muted p-3"
      >
        <UCheckbox
          v-model="daftarkan"
          label="Daftarkan juga di Database Bahan Baku (Purchasing)"
          :description="bahanEdit ? 'Bahan ini belum terdaftar di Purchasing. Centang untuk mengatur satuan, vendor dan Daily SO sekaligus.' : 'Kosongkan bila bahan ini hanya dipakai untuk hitung HPP.'"
        />
      </div>

      <fieldset
        v-if="modeProduk"
        :disabled="!bisaProduk"
        class="flex min-w-0 flex-col gap-6"
      >
        <section>
          <AppSectionTitle title="Identitas" />
          <div class="flex flex-col gap-4">
            <UFormField label="Nama bahan baku">
              <UInput
                v-model="fp.nama"
                :disabled="namaTerkunci"
                class="w-full"
              />
              <p
                v-if="produkEdit && bisaHarga"
                class="mt-1 text-xs text-muted"
              >
                Ganti nama ikut mengganti nama bahan di HPP dan resep.
              </p>
            </UFormField>
            <UFormField label="Sumber barang">
              <AppPilihan
                v-model="fp.sumber"
                name="bahan-sumber"
                class="max-sm:!grid-flow-row max-sm:grid-cols-2"
                :options="[
                  { value: 'vendor', label: 'Beli dari vendor' },
                  { value: 'ck', label: 'Central Kitchen' },
                  { value: 'both', label: 'Vendor & CK' },
                  { value: 'bar', label: 'Vendor & Gudang Bar' },
                ]"
              />
              <p class="mt-1 text-xs text-muted">
                <b>Vendor &amp; CK</b> = dibeli ke vendor, disimpan di Central Kitchen.
                <b>Vendor &amp; Gudang Bar</b> = sama, tapi disimpan di Gudang Bar dan diminta tim bar.
              </p>
            </UFormField>
            <UCheckbox
              v-model="fp.aktif"
              label="Bahan ini masih dipakai"
            />
          </div>
        </section>

        <section>
          <AppSectionTitle title="Satuan" />
          <div class="grid gap-4 sm:grid-cols-2">
            <template v-if="gudang">
              <UFormField label="Satuan simpan stok gudang">
                <USelect
                  v-model="fp.packSatuan"
                  :items="opsiPackSatuan"
                  placeholder="Pilih satuan"
                  class="w-full"
                />
                <p class="mt-1 text-xs text-muted">
                  Satuan yang dipakai menyimpan saldo stok barang ini (mis. Gram, ML, Pcs).
                </p>
              </UFormField>
              <UFormField label="Bentuk simpanan">
                <AppPilihan
                  v-model="fp.dipack"
                  name="bahan-dipack"
                  :options="[
                    { value: true, label: 'Dipack', disabled: simpanPerPack },
                    { value: false, label: 'Curah / Eceran' },
                  ]"
                />
                <div
                  v-if="fp.dipack"
                  class="mt-2 flex items-center gap-2"
                >
                  <span class="shrink-0 text-sm font-semibold text-highlighted">1 Pack =</span>
                  <AppAngka
                    :model-value="fp.packIsi || ''"
                    :desimal="3"
                    placeholder="500"
                    aria-label="Isi satu pack"
                    class="w-32 num"
                    @update:model-value="(v: string) => { fp.packIsi = Number(v) || 0 }"
                  />
                  <span class="text-sm text-muted">{{ fp.packSatuan }}</span>
                </div>
                <p class="mt-1 text-xs text-muted">
                  <b>Dipack</b> = diambil dari gudang dalam pack utuh. <b>Curah</b> = ditakar bebas dalam satuan simpan.
                </p>
              </UFormField>
            </template>
            <UFormField
              v-if="fp.sumber !== 'ck'"
              label="Satuan terkecil (untuk ukuran satuan)"
            >
              <USelect
                v-model="fp.satuanDasar"
                :items="SATUAN_TERSEDIA"
                placeholder="Pilih satuan"
                class="w-full"
              />
            </UFormField>
            <UFormField
              v-if="fp.sumber === 'ck' || fp.sumber === 'both' || fp.sumber === 'bar'"
              label="Satuan Tampilan Stok"
            >
              <USelect
                :model-value="fp.satuanTampil || KOSONG"
                :items="opsiTampil"
                class="w-full"
                @update:model-value="fp.satuanTampil = dariKosong($event)"
              />
              <p class="mt-1 text-xs text-muted">
                Otomatis mengikuti bentuk simpanan; pilih satuan bila saldo harus selalu tampil dalam satuan itu.
              </p>
            </UFormField>
            <UFormField
              v-if="fp.sumber === 'ck'"
              label="Disimpan di"
            >
              <AppPilihan
                v-model="fp.diOutlet"
                name="bahan-outlet"
                :options="[{ value: false, label: 'CK saja' }, { value: true, label: 'CK & outlet' }]"
              />
            </UFormField>
            <UFormField
              label="Satuan bahan ini"
              class="sm:col-span-2"
            >
              <div class="grid grid-cols-3 gap-2 rounded-panel bg-muted p-3 sm:grid-cols-5">
                <UCheckbox
                  v-for="s in SATUAN_TERSEDIA"
                  :id="`cb-bahan-satuan-${String(s).replace(/\s+/g, '-')}`"
                  :key="s"
                  :model-value="fp.satuan.includes(s)"
                  :label="s"
                  @update:model-value="fp.satuan = $event ? [...fp.satuan, s] : fp.satuan.filter(x => x !== s)"
                />
              </div>
            </UFormField>
          </div>
          <div
            v-if="barisUkuran.length"
            class="mt-4 rounded-panel bg-muted p-3"
          >
            <p class="text-sm font-semibold text-highlighted">
              Ukuran satuan besar
            </p>
            <p class="mb-3 mt-0.5 text-xs text-muted">
              Isi berapa banyak dalam satu satuan besar, boleh memakai satuan lain (mis. 1 Botol = 1000 ML, 1 Dus = 24 Botol). Kosongkan kalau satuannya tidak dipakai.
            </p>
            <div class="flex flex-col gap-2">
              <div
                v-for="b in barisUkuran"
                :key="b.unit"
                class="flex flex-wrap items-center gap-2"
              >
                <span class="w-24 shrink-0 text-sm font-semibold text-highlighted">1 {{ b.unit }} =</span>
                <span
                  v-if="b.otomatis !== null"
                  class="text-sm text-muted"
                >
                  <span class="num">{{ b.otomatis }}</span> {{ dasarUkuran }} (otomatis)
                </span>
                <template v-else>
                  <AppAngka
                    :model-value="ukuranN[b.unit] || ''"
                    :desimal="3"
                    placeholder="0"
                    :aria-label="`Isi satu ${b.unit}`"
                    class="w-28 num"
                    @update:model-value="(v: string) => setUkuran(b.unit, v)"
                  />
                  <USelect
                    :model-value="ukuranRef[b.unit] || dasarUkuran"
                    :items="opsiRef(b.unit)"
                    :aria-label="`Satuan isi ${b.unit}`"
                    class="w-28"
                    @update:model-value="(v: string) => setRef(b.unit, v)"
                  />
                  <span
                    v-if="setaraDasar(b.unit)"
                    class="text-xs text-muted num"
                  >{{ setaraDasar(b.unit) }}</span>
                </template>
              </div>
            </div>
          </div>
        </section>

        <section>
          <AppSectionTitle title="Vendor & cara beli" />
          <div class="grid gap-4 sm:grid-cols-2">
            <UFormField label="Vendor utama">
              <USelect
                v-model="fp.utama"
                :items="namaVendorSemua"
                placeholder="Tanpa vendor"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Cara beli">
              <USelect
                v-model="fp.caraBeli"
                :items="[
                  { value: 'antar', label: 'Diantar vendor' },
                  { value: 'online', label: 'Online' },
                  { value: 'jemput', label: 'Jemput' },
                ]"
                class="w-full"
              />
            </UFormField>
            <UFormField
              label="Vendor alternatif / cadangan"
              class="sm:col-span-2"
            >
              <UInput
                v-model="cariCadangan"
                type="search"
                icon="i-lucide-search"
                placeholder="Cari vendor…"
                class="w-full"
              />
              <p
                v-if="fp.cadangan.length"
                class="mt-2 text-xs text-muted"
              >
                Dipilih ({{ fp.cadangan.length }}): <b class="text-highlighted">{{ fp.cadangan.join(', ') }}</b>
              </p>
              <div class="mt-2 grid max-h-48 grid-cols-1 gap-2 overflow-y-auto rounded-panel bg-muted p-3 sm:grid-cols-3">
                <UCheckbox
                  v-for="n in cadanganTampil"
                  :id="`cb-bahan-cadangan-${String(n).replace(/\s+/g, '-')}`"
                  :key="n"
                  :model-value="fp.cadangan.includes(n)"
                  :label="n"
                  @update:model-value="fp.cadangan = $event ? [...fp.cadangan, n] : fp.cadangan.filter(x => x !== n)"
                />
                <p
                  v-if="!cadanganTampil.length"
                  class="text-sm text-muted"
                >
                  Tidak ada vendor yang cocok.
                </p>
              </div>
            </UFormField>
          </div>
        </section>

        <section>
          <AppSectionTitle title="Daily SO" />
          <div class="grid gap-4 sm:grid-cols-2">
            <UFormField label="Kategori">
              <UInput
                v-model="fp.kategori"
                list="stock-bahan-kategori"
                class="w-full"
              />
              <datalist id="stock-bahan-kategori">
                <option
                  v-for="k in KATEGORI"
                  :key="k"
                  :value="k"
                />
              </datalist>
            </UFormField>
            <UFormField label="Area (kosong = umum)">
              <div class="flex flex-wrap gap-4 rounded-panel bg-muted px-3 py-2">
                <UCheckbox
                  v-for="a in AREA"
                  :id="`cb-bahan-area-${String(a).replace(/\s+/g, '-')}`"
                  :key="a"
                  :model-value="fp.area.includes(a)"
                  :label="a"
                  @update:model-value="fp.area = $event ? [...fp.area, a] : fp.area.filter(x => x !== a)"
                />
              </div>
            </UFormField>
          </div>
        </section>
      </fieldset>

      <!-- HPP-only ingredient: its own small identity. -->
      <section v-else>
        <AppSectionTitle title="Identitas (HPP saja)" />
        <div class="grid gap-4 sm:grid-cols-2">
          <UFormField label="Nama bahan">
            <UInput
              v-model="fp.nama"
              :disabled="!!bahanEdit"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Kategori">
            <UInput
              v-model="fh.kategori"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Vendor">
            <UInput
              v-model="fh.vendor"
              class="w-full"
            />
          </UFormField>
        </div>
      </section>

      <section v-if="bisaHarga">
        <AppSectionTitle title="Harga (HPP)" />
        <div class="grid gap-4 sm:grid-cols-3">
          <template v-if="modeProduk">
            <UFormField label="Satuan HPP">
              <USelect
                v-model="fh.satuan"
                :items="satuanHppOpsi"
                placeholder="Pilih satuan"
                class="w-full"
              />
              <p class="mt-1 text-xs text-muted">
                Satuan yang dipakai resep menghitung modal.
              </p>
            </UFormField>
            <UFormField
              label="Beli per"
              class="sm:col-span-2"
            >
              <USelect
                :model-value="beliPerKini"
                :items="opsiBeliPer"
                placeholder="Pilih beli per apa"
                class="w-full"
                @update:model-value="pilihBeliPer"
              />
              <p class="mt-1 text-xs text-muted">
                Qty beli: <b class="num text-highlighted">{{ Number(fh.qty_beli) > 0 ? `${tulisN(Number(fh.qty_beli))} ${fh.satuan}` : 'belum diisi' }}</b> · harga beli di bawah adalah harga untuk jumlah ini.
              </p>
            </UFormField>
          </template>
          <template v-else>
            <UFormField label="Satuan beli">
              <UInput
                v-model="fh.satuan"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Qty beli">
              <AppAngka
                :model-value="fh.qty_beli"
                :desimal="6"
                class="w-full num"
                @update:model-value="(v: string) => { fh.qty_beli = Number(v) || 0 }"
              />
            </UFormField>
          </template>
          <UFormField label="Harga beli">
            <AppNominal
              :model-value="fh.harga_beli"
              class="w-full num"
              @update:model-value="(v: string) => { fh.harga_beli = Number(v) || 0 }"
            />
          </UFormField>
          <UFormField
            label="Sisi harga"
            class="sm:col-span-2"
          >
            <USelect
              v-model="fh.sisi_harga"
              :items="[
                { value: 'auto', label: 'Ikut aturan (base → resep)' },
                { value: 'beli', label: 'Beli' },
                { value: 'resep', label: 'Resep' },
              ]"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Catatan"
            class="sm:col-span-3"
          >
            <UInput
              v-model="fh.catatan"
              class="w-full"
            />
          </UFormField>
        </div>
      </section>
    </div>
    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton
          label="Batal"
          variant="outline"
          @click="open = false"
        />
        <UButton
          v-if="bisaProduk || bisaHarga"
          label="Simpan"
          :disabled="memuat"
          :loading="menyimpan"
          @click="simpan"
        />
      </div>
    </template>
  </ResponsiveSheet>
</template>
