<!--
  Stock › HPP › Daftar Resep — "Cetak resep" (owner request, Dec 2026).

  Pick the recipes, then print / "Simpan sebagai PDF" on A4 at 11pt, laid out
  as recipe cards like the kitchen's spreadsheet (BASE (PRODUCTION BASE) …).
  Cards never split: the sheet is paginated HERE, from each card's measured
  height, so the preview shows exactly the pages that print — one page when it
  fits, the next page only when a card would be cut.

  Old Office counterpart: `cetakResep` / `cetakBanyak` (deploy/stock/hpp/index.html:3378),
  also print-to-PDF; no PDF library.
-->
<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import type { ResepHppTulis } from '~/composables/useStock'
import { biayaBaris, kategoriResep, modalMenu, numHpp, seksiTanpaPras, type KategoriResep, type KonteksHpp, type ResepHitung } from '~/utils/stock-hpp'
import { cetakPdf, namaBerkas } from '~/utils/cetak'
import type { BarisKartuResep, HalamanCetak, KartuResep } from '~/utils/cetak-resep'

const props = defineProps<{
  resep: ResepHppTulis[]
  ctx: KonteksHpp
  buffer: unknown
  memuat?: boolean
  /** Recipe ids ticked when the sheet opens (the row's own print button). */
  awal?: string[]
}>()
const open = defineModel<boolean>('open', { default: false })

const me = useMe()

// --- picking ---------------------------------------------------------------------
const pilih = ref<string[]>([])
const kat = ref<'semua' | KategoriResep>('semua')
const cari = ref('')
// Recipes print without prices unless asked (owner request): the sheet goes to the kitchen.
const harga = ref(false)
const kolom = ref<1 | 2>(2)
const arah = ref<'portrait' | 'landscape'>('portrait')
const judul = ref('Resep')

const idOf = (r: ResepHppTulis) => String(r.id ?? '')
const aktifOf = (r: ResepHppTulis) => r.aktif !== 0 && r.aktif !== false

watch(open, (v) => {
  if (!v) return
  pilih.value = [...(props.awal ?? [])]
  cari.value = ''
  kat.value = 'semua'
})

const LABEL_KAT: Record<KategoriResep, string> = { base: 'Base & olahan', dish: 'Menu jadi', pras: 'Prasmanan' }
const URUT_KAT: KategoriResep[] = ['base', 'dish', 'pras']
const katOf = (r: ResepHppTulis) => kategoriResep(r as ResepHitung)

const opsiKat = computed(() => [
  { value: 'semua' as const, label: `Semua (${props.resep.length})` },
  ...URUT_KAT.map(k => ({ value: k, label: `${LABEL_KAT[k]} (${props.resep.filter(r => katOf(r) === k).length})` })),
])

const daftar = computed(() => {
  const q = cari.value.trim().toLowerCase()
  return props.resep
    .filter(r => kat.value === 'semua' || katOf(r) === kat.value)
    .filter(r => !q || `${r.nama} ${r.seksi ?? ''}`.toLowerCase().includes(q))
    .sort((a, b) => String(a.nama).localeCompare(String(b.nama), 'id'))
})
const terpilih = computed(() => new Set(pilih.value))
function tukar(id: string, v: boolean) {
  pilih.value = v ? [...new Set([...pilih.value, id])] : pilih.value.filter(x => x !== id)
}
const semuaTampilDipilih = computed(() => daftar.value.length > 0 && daftar.value.every(r => terpilih.value.has(idOf(r))))
function pilihSemuaTampil(v: boolean) {
  const ids = daftar.value.map(idOf)
  pilih.value = v ? [...new Set([...pilih.value, ...ids])] : pilih.value.filter(x => !ids.includes(x))
}

// --- what a card shows -------------------------------------------------------------

const fQty = (n: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(n)
// Price cells carry no "Rp": the column heads say it, and the name column keeps the room.
const fP1 = (n: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: n < 10 ? 2 : 0 }).format(n)
const fRp = (n: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Math.round(n))

function keHitung(r: ResepHppTulis): ResepHitung {
  return {
    id: idOf(r),
    nama: String(r.nama ?? ''),
    jenis: String(r.jenis ?? ''),
    tipe: String(r.tipe ?? ''),
    seksi: String(r.seksi ?? ''),
    yield_qty: Number(r.yield_qty ?? 1),
    yield_unit: String(r.yield_unit ?? ''),
    harga_baru: Number(r.harga_baru ?? 0),
    modal_manual: Number(r.modal_manual ?? 0),
    bahan: (r.bahan ?? []).map(b => ({ nama: b.nama, qty: Number(b.qty ?? 0), satuan: b.satuan, ref: b.ref, catatan: b.catatan })),
  }
}

function kartuDari(r: ResepHppTulis): KartuResep {
  const h = keHitung(r)
  const baris: BarisKartuResep[] = []
  let kurang = false
  for (const b of r.bahan ?? []) {
    const nama = String(b.nama ?? '').trim()
    if (!nama) {
      if (String(b.catatan ?? '').trim()) baris.push({ nama: String(b.catatan).trim(), qty: '', satuan: '', p1: '', total: '', catatan: true })
      continue
    }
    const qty = numHpp(b.qty)
    const c = biayaBaris(props.ctx, { nama, qty, satuan: b.satuan, ref: b.ref }, h.jenis)
    if (c.hilang) kurang = true
    baris.push({
      nama: b.ref === 'resep' ? `${nama} (resep)` : nama,
      qty: fQty(qty),
      satuan: String(b.satuan ?? ''),
      p1: c.hilang ? '?' : fP1(qty > 0 ? c.biaya / qty : 0),
      total: c.hilang ? '?' : fRp(c.biaya),
    })
  }
  const m = modalMenu(props.ctx, h, props.buffer)
  const y = numHpp(r.yield_qty) || 1
  const jenis = r.jenis === 'drink' ? 'Minuman' : 'Makanan'
  return {
    id: idOf(r),
    nama: String(r.nama ?? ''),
    yieldQty: fQty(y),
    yieldUnit: String(r.yield_unit ?? ''),
    info: [jenis, seksiTanpaPras(r.seksi)].filter(Boolean).join(' · '),
    baris,
    modalBahan: fRp(m.bahan),
    spare: m.spare > 0 ? `${fQty(m.rate * 100)}%` : '',
    spareRp: fRp(m.spare),
    total: fRp(m.total),
    perUnit: fP1(m.total / y),
    kurang: kurang || m.hilang.length > 0,
    catatan: String(r.catatan ?? '').trim(),
  }
}

/** Selected recipes, grouped Base → Menu jadi → Prasmanan, A–Z inside a group. */
const grup = computed(() => {
  const dipilih = props.resep.filter(r => terpilih.value.has(idOf(r)))
  return URUT_KAT
    .map(k => ({
      k,
      label: LABEL_KAT[k],
      kartu: dipilih.filter(r => katOf(r) === k).sort((a, b) => String(a.nama).localeCompare(String(b.nama), 'id')).map(kartuDari),
    }))
    .filter(g => g.kartu.length)
})
const semuaKartu = computed(() => grup.value.flatMap(g => g.kartu))

// --- pagination ------------------------------------------------------------------
// A4 (210 × 297mm) with 18mm side and 15mm top/bottom margins (@page resep-*
// below) so nothing sits near the paper edge; CSS px are 1/96in in print. 1mm of
// the height is kept spare so rounding never spills a page.
const MM = 96 / 25.4
const TEPI_X = 18
const TEPI_Y = 15
const LEBAR = computed(() => Math.floor(((arah.value === 'portrait' ? 210 : 297) - 2 * TEPI_X) * MM))
const TINGGI = computed(() => Math.floor(((arah.value === 'portrait' ? 297 : 210) - 2 * TEPI_Y - 1) * MM))
// Room between cards (and between the bar and its cards), so they never touch.
const JARAK = Math.round(6 * MM)
const lebarKolom = computed(() => (LEBAR.value - (kolom.value - 1) * JARAK) / kolom.value)

const ukurRef = ref<HTMLElement | null>(null)
const halaman = ref<HalamanCetak[]>([])

async function susun() {
  await nextTick()
  const akar = ukurRef.value
  if (!akar || !semuaKartu.value.length) {
    halaman.value = []
    return
  }
  await document.fonts?.ready
  const tinggiOf = (sel: string) => (akar.querySelector<HTMLElement>(sel)?.offsetHeight ?? 0)
  const hKepala = tinggiOf('[data-ukur="kepala"]')
  const hal: HalamanCetak[] = []
  let cur: HalamanCetak = { isi: [] }
  const W = LEBAR.value
  const H = TINGGI.value
  let kol: number[] = Array.from({ length: kolom.value }, () => hKepala + JARAK)
  const baru = () => {
    if (cur.isi.length) hal.push(cur)
    cur = { isi: [] }
    kol = kol.map(() => 0)
  }
  for (const g of grup.value) {
    const hGrup = tinggiOf(`[data-ukur="grup-${g.k}"]`)
    const hPertama = tinggiOf(`[data-ukur="kartu-${g.kartu[0]!.id}"]`)
    // The group bar spans every column and stays with its first card.
    let atas = Math.max(...kol)
    if (atas + hGrup + JARAK + hPertama > H && cur.isi.length) {
      baru()
      atas = 0
    }
    cur.isi.push({ jenis: 'grup', id: `grup-${g.k}`, label: g.label, x: 0, y: atas, w: W })
    kol = kol.map(() => atas + hGrup + JARAK)
    for (const c of g.kartu) {
      const h = tinggiOf(`[data-ukur="kartu-${c.id}"]`)
      // Shortest column first, like filling the spreadsheet's blocks.
      let i = kol.indexOf(Math.min(...kol))
      if (kol[i]! + h > H && cur.isi.length) {
        baru()
        i = 0
      }
      if (h > H) {
        // Taller than a page: it gets pages of its own and may break inside.
        baru()
        hal.push({ isi: [{ jenis: 'kartu', id: c.id, x: 0, y: 0, w: W }], panjang: true })
        continue
      }
      cur.isi.push({ jenis: 'kartu', id: c.id, x: i * (lebarKolom.value + JARAK), y: kol[i]!, w: lebarKolom.value })
      kol[i] = kol[i]! + h + JARAK
    }
  }
  if (cur.isi.length) hal.push(cur)
  halaman.value = hal
}
watch([grup, kolom, arah, harga, judul, open], () => {
  if (open.value) susun()
}, { deep: true })

const kartuById = computed(() => new Map(semuaKartu.value.map(c => [c.id, c])))
const jumlahHalaman = computed(() => halaman.value.length)

// --- preview scale ---------------------------------------------------------------
const pratinjau = ref<HTMLElement | null>(null)
const { width: lebarPratinjau } = useElementSize(pratinjau)
const skala = computed(() => Math.min(1, (lebarPratinjau.value || LEBAR.value) / LEBAR.value))

const dicetak = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date())

// --- print -----------------------------------------------------------------------
async function cetak() {
  await susun()
  document.documentElement.classList.add('cetak-resep')
  const lepas = () => {
    document.documentElement.classList.remove('cetak-resep')
    window.removeEventListener('afterprint', lepas)
  }
  window.addEventListener('afterprint', lepas)
  const satu = semuaKartu.value.length === 1 ? semuaKartu.value[0]!.nama : `${semuaKartu.value.length} resep`
  cetakPdf(namaBerkas(judul.value || 'Resep', satu, dicetak))
  setTimeout(lepas, 1500)
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    title="Cetak resep"
    :description="memuat ? 'Memuat resep & harga bahan…' : 'Pilih resep, lalu cetak atau simpan sebagai PDF (A4, huruf 11pt)'"
    lebar="besar"
  >
    <div class="grid min-h-0 gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <!-- left: picking + options -->
      <section class="flex min-h-0 flex-col gap-3">
        <UInput
          v-model="cari"
          icon="i-lucide-search"
          placeholder="Cari nama resep / seksi…"
        />
        <AppChips
          v-model="kat"
          :options="opsiKat"
        />
        <div class="flex items-center justify-between gap-2 text-sm">
          <UCheckbox
            :model-value="semuaTampilDipilih"
            label="Pilih semua yang tampil"
            @update:model-value="pilihSemuaTampil(!!$event)"
          />
          <UButton
            v-if="pilih.length"
            label="Kosongkan"
            variant="ghost"
            size="xs"
            @click="pilih = []"
          />
        </div>
        <div class="max-h-[40vh] min-h-40 overflow-y-auto rounded-field border border-default lg:max-h-[46vh]">
          <p
            v-if="memuat"
            class="p-3 text-sm text-muted"
          >
            Memuat…
          </p>
          <p
            v-else-if="!daftar.length"
            class="p-3 text-sm text-dimmed"
          >
            Tidak ada resep yang cocok.
          </p>
          <label
            v-for="r in daftar"
            v-else
            :key="idOf(r)"
            class="flex cursor-pointer items-start gap-2.5 border-b border-default px-3 py-2 last:border-b-0 hover:bg-muted"
          >
            <UCheckbox
              :model-value="terpilih.has(idOf(r))"
              class="mt-0.5"
              @update:model-value="tukar(idOf(r), !!$event)"
            />
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium text-highlighted">{{ r.nama }}</span>
              <span class="block truncate text-xs text-muted">
                {{ LABEL_KAT[katOf(r)] }}{{ r.seksi ? ` · ${seksiTanpaPras(String(r.seksi))}` : '' }}{{ aktifOf(r) ? '' : ' · nonaktif' }}
              </span>
            </span>
          </label>
        </div>

        <UFormField label="Judul lembar">
          <UInput
            v-model="judul"
            placeholder="cth: Resep Bar Desember"
            class="w-full"
          />
        </UFormField>
        <div class="flex flex-wrap items-center gap-x-5 gap-y-3">
          <AppSeg
            v-model="arah"
            size="sm"
            :options="[{ value: 'portrait', label: 'Portrait', icon: 'i-lucide-rectangle-vertical' }, { value: 'landscape', label: 'Landscape', icon: 'i-lucide-rectangle-horizontal' }]"
          />
          <AppSeg
            v-model="kolom"
            size="sm"
            :options="[{ value: 2, label: '2 kolom', icon: 'i-lucide-columns-2' }, { value: 1, label: '1 kolom', icon: 'i-lucide-square' }]"
          />
          <USwitch
            v-model="harga"
            label="Tampilkan harga & modal"
          />
        </div>
      </section>

      <!-- right: page preview -->
      <section class="flex min-h-0 flex-col gap-2">
        <p class="text-sm text-muted">
          <template v-if="!semuaKartu.length">
            Belum ada resep dipilih.
          </template>
          <template v-else>
            <b class="text-highlighted">{{ semuaKartu.length }} resep</b> ·
            <b :class="jumlahHalaman > 1 ? 'text-warning' : 'text-success'">{{ jumlahHalaman }} halaman A4 {{ arah }}</b>
            <span v-if="jumlahHalaman > 1"> — kartu yang tidak muat dipindah utuh ke halaman berikutnya</span>
          </template>
        </p>
        <div
          ref="pratinjau"
          class="min-h-0 flex-1 overflow-y-auto rounded-field bg-muted p-2 lg:max-h-[62vh]"
        >
          <div
            v-for="(h, i) in halaman"
            :key="i"
            class="mx-auto mb-3 overflow-hidden bg-default shadow-sm ring-1 ring-default"
            :style="{ width: `${LEBAR * skala}px`, height: h.panjang ? 'auto' : `${TINGGI * skala}px` }"
          >
            <div
              class="origin-top-left"
              :style="{ transform: `scale(${skala})`, width: `${LEBAR}px` }"
            >
              <div
                class="lembar-resep relative"
                :style="{ width: `${LEBAR}px`, height: h.panjang ? 'auto' : `${TINGGI}px` }"
              >
                <StockCetakResepIsi
                  :halaman="h"
                  :nomor="i"
                  :kartu="kartuById"
                  :harga="harga"
                  :judul="judul"
                  :dicetak="dicetak"
                  :oleh="me?.name"
                  :tinggi="TINGGI"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>

    <template #footer>
      <UButton
        label="Batal"
        variant="ghost"
        @click="open = false"
      />
      <UButton
        label="Cetak / simpan PDF"
        icon="i-lucide-printer"
        :disabled="!semuaKartu.length || memuat"
        @click="cetak"
      />
    </template>
  </ResponsiveSheet>

  <Teleport to="body">
    <!-- Off-screen measuring copy (screen only): each card at its printed width. -->
    <div
      v-if="open"
      ref="ukurRef"
      aria-hidden="true"
      class="lembar-resep pointer-events-none invisible fixed left-[-10000px] top-0 print:hidden"
      :style="{ width: `${LEBAR}px` }"
    >
      <div data-ukur="kepala">
        <StockCetakResepIsi
          :halaman="{ isi: [] }"
          :nomor="0"
          :kartu="kartuById"
          :harga="harga"
          :judul="judul"
          :dicetak="dicetak"
          :oleh="me?.name"
          :tinggi="TINGGI"
          hanya-kepala
        />
      </div>
      <div
        v-for="g in grup"
        :key="g.k"
        :data-ukur="`grup-${g.k}`"
      >
        <StockCetakResepGrup :label="g.label" />
      </div>
      <div
        v-for="c in semuaKartu"
        :key="c.id"
        :data-ukur="`kartu-${c.id}`"
        :style="{ width: `${lebarKolom}px` }"
      >
        <StockCetakResepKartu
          :kartu="c"
          :harga="harga"
        />
      </div>
    </div>

    <!-- The printed pages (print only). -->
    <div
      v-if="open"
      id="lembar-cetak-resep"
      class="hidden"
      :class="arah === 'landscape' ? 'arah-landscape' : 'arah-portrait'"
    >
      <div
        v-for="(h, i) in halaman"
        :key="i"
        class="lembar-resep halaman-resep relative"
        :class="{ panjang: h.panjang }"
        :style="{ width: `${LEBAR}px`, height: h.panjang ? 'auto' : `${TINGGI}px` }"
      >
        <StockCetakResepIsi
          :halaman="h"
          :nomor="i"
          :kartu="kartuById"
          :harga="harga"
          :judul="judul"
          :dicetak="dicetak"
          :oleh="me?.name"
          :tinggi="TINGGI"
        />
      </div>
    </div>
  </Teleport>
</template>

<style>
/* 11pt everywhere on the sheet; colours print as shown. */
.lembar-resep {
  font-size: 11pt;
  line-height: 1.3;
  color: var(--color-ink-900);
  print-color-adjust: exact;
  -webkit-print-color-adjust: exact;
}

@page resep-portrait {
  size: A4 portrait;
  margin: 15mm 18mm;
}
@page resep-landscape {
  size: A4 landscape;
  margin: 15mm 18mm;
}

@media print {
  html.cetak-resep body > *:not(#lembar-cetak-resep) {
    display: none !important;
  }
  html.cetak-resep,
  html.cetak-resep body {
    background: transparent !important;
  }
  html.cetak-resep #lembar-cetak-resep {
    display: block !important;
  }
  html.cetak-resep #lembar-cetak-resep.arah-portrait {
    page: resep-portrait;
  }
  html.cetak-resep #lembar-cetak-resep.arah-landscape {
    page: resep-landscape;
  }
  html.cetak-resep .halaman-resep {
    overflow: hidden;
    break-after: page;
  }
  html.cetak-resep .halaman-resep.panjang {
    overflow: visible;
  }
  html.cetak-resep .halaman-resep:last-child {
    break-after: auto;
  }
}
</style>
