<!--
  Marketing › editable row tables for the event detail form: rundown,
  itemtbl (name + nominal), barangtbl (what + when it comes in) and menutbl
  (groups with a shared jam & qty, rows borrowing them when left empty).
  One layout for phone and desktop: stacked field groups, never sideways scroll.
-->
<script setup lang="ts">
import { selesaiRundownMkt } from '~/utils/marketing-event'
import { rupiah } from '~/utils/format'
import { getHppBundle } from '~/composables/useStock'
import { cacheSegar } from '~/utils/cache'
import { hppMesin } from '~/utils/hpp-mesin'
import { menuKalkMkt, urutKatKalkMkt } from '~/utils/marketing-kalk'
import type { BahanHppHitung, ResepHitung } from '~/utils/stock-hpp'
import type { KonfirmBeliMkt, MenuBeliMkt } from '~/utils/marketing-beli'
import { HARI_ORDER_BELI, cocokMenuBeliMkt, hariIniMkt, menuBeliDariHpp, otomatisKonfirmMkt, sidikBeliMkt, statusKonfirmMkt } from '~/utils/marketing-beli'

const props = defineProps<{
  kind: 'rundown' | 'item' | 'barang' | 'menu'
  /** Menu groups (the checked komponen) for kind=menu. */
  groups?: string[]
  bar?: boolean
  /** Event date (YYYY-MM-DD), kind=menu: from H-2 an unconfirmed bought menu counts as confirmed. */
  tanggal?: string
}>()

/** `catatan`: a note beside the time, e.g. when the food goes out (owner, Dec 2026). */
export interface BarisMenuMkt { kat?: string, menu?: string, qty?: string, jam?: string, catatan?: string, konfirm?: KonfirmBeliMkt | null }
export interface GrupMenuMkt { jam?: string, qty?: string, rows?: BarisMenuMkt[] }
export type NilaiTabelMkt = Record<string, unknown>[] | Record<string, GrupMenuMkt>

const model = defineModel<NilaiTabelMkt>({ default: () => [] })
const uid = () => `b${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`

// ---- flat rows (rundown / item / barang) ----
const baris = computed<Record<string, string>[]>(() => (Array.isArray(model.value) ? model.value : []) as Record<string, string>[])
function setBaris(rows: Record<string, string>[]) {
  model.value = rows.filter(r => Object.values(r).some(v => String(v ?? '').trim() !== ''))
}
function tambahBaris() {
  setBaris([...baris.value, { _id: uid(), mulai: '', durasi: '', selesai: '', kegiatan: '', nama: '', nominal: '', tgl: '', jam: '' }])
}
function hapusBaris(id?: string) {
  setBaris(baris.value.filter(r => (r._id ?? r.nama ?? r.menu) !== id))
}
function ubahBaris(id: string | undefined, k: string, v: string) {
  const rows = baris.value.map(r => ((r._id ?? r.nama ?? r.menu) === id ? { ...r, [k]: v } : r))
  if (k === 'mulai' || k === 'durasi') {
    const r = rows.find(x => (x._id ?? x.nama ?? x.menu) === id)
    if (r && !String(r.selesai ?? '').trim()) {
      const hitung = selesaiRundownMkt(String(r.mulai ?? ''), k === 'durasi' ? v : String(r.durasi ?? ''))
      if (hitung) r.selesai = hitung
    }
    else if (r && k === 'durasi' && v) {
      r.selesai = selesaiRundownMkt(String(r.mulai ?? ''), v)
    }
  }
  model.value = rows
}

// `grup` '' = the flat rows, else a menu group
const { baris: barisSeret, pegangan } = useSeretBaris((dari, ke, g) => {
  if (!g) model.value = pindahBaris(baris.value, dari, ke)
  else setGrup(g, { ...(grup.value[g] ?? {}), rows: pindahBaris(grup.value[g]?.rows ?? [], dari, ke) })
})

// ---- menu groups ----
const grup = computed<Record<string, GrupMenuMkt>>(() => (!Array.isArray(model.value) && model.value && typeof model.value === 'object' ? model.value : {}) as Record<string, GrupMenuMkt>)
const grupAktif = computed(() => {
  const ada = Object.keys(grup.value).filter(g => g !== '_teks')
  const mau = (props.groups ?? []).filter(g => g && !ada.includes(g))
  return [...ada, ...mau]
})
function setGrup(nama: string, g: GrupMenuMkt) {
  const semua = { ...grup.value }
  // Empty rows stay while being filled in: filtering them here dropped a
  // freshly added row at once, so the menu name could never be typed.
  const rows = g.rows ?? []
  if (!rows.length && !g.jam && !g.qty && !(props.groups ?? []).includes(nama)) {
    const { [nama]: _buang, ...sisanya } = semua
    void _buang
    model.value = sisanya
    return
  }
  semua[nama] = { ...g, rows }
  model.value = semua
}
function tambahMenu(nama: string) {
  const g = grup.value[nama] ?? {}
  setGrup(nama, { ...g, rows: [...(g.rows ?? []), { menu: '', qty: '', jam: '', catatan: '', kat: '' }] })
}
function hapusMenu(nama: string, i: number) {
  const g = grup.value[nama] ?? {}
  setGrup(nama, { ...g, rows: (g.rows ?? []).filter((_, j) => j !== i) })
}
function salinDari(nama: string, dari: string) {
  if (!dari || dari === nama) return
  const src = grup.value[dari]
  if (!src?.rows?.length) return
  const g = grup.value[nama] ?? {}
  setGrup(nama, { ...g, rows: [...(g.rows ?? []), ...src.rows.map(r => ({ ...r }))] })
}

// ---- Jenis & Menu suggestions (old paintMenuDatalist): the active Prasmanan
// recipes of HPP & Resep, the same data as Menu Kalkulator. Only suggestions —
// the fields stay free text, and no HPP access simply means no list.
const { data: hppSaran } = useAsyncData('mkt-kalk-hpp', () => getHppBundle({ produk: true }).catch(() => null), {
  getCachedData: cacheSegar(),
  immediate: props.kind === 'menu',
})
const saranMenu = computed<Record<string, string[]>>(() => {
  const d = hppSaran.value
  if (!d) return {}
  const items = menuKalkMkt(hppMesin({
    bahan: d.bahan as unknown as BahanHppHitung[],
    resep: d.resep as unknown as ResepHitung[],
    setting: d.setting,
    produk: d.produk.map(x => ({ nama: String(x.nama ?? ''), satuanDasar: String(x.satuanDasar ?? ''), isi: (x.isi ?? {}) as Record<string, number> })),
  }))
  return Object.fromEntries(Object.keys(items).sort(urutKatKalkMkt).map(k => [k, (items[k] ?? []).map(m => m.n).filter(Boolean)]))
})
const saranJenis = computed(() => Object.keys(saranMenu.value))
/** Names for a row: its Jenis first when it matches one, else every menu. */
const saranNama = (kat?: string) => {
  const semua = [...new Set(Object.values(saranMenu.value).flat())].sort((a, b) => a.localeCompare(b, 'id'))
  const k = Object.keys(saranMenu.value).find(x => x.toLowerCase() === String(kat ?? '').trim().toLowerCase())
  return k ? [...(saranMenu.value[k] ?? []), ...semua.filter(n => !saranMenu.value[k]!.includes(n))] : semua
}
const uidDl = useId()

// ---- menu table helpers (old menuPasangBaris) ----
// The Konfirmasi column (Confirm of a menu bought from a vendor) exists only in a
// group that has such a menu. It squeezed Menu to nothing on a laptop screen
// (owner, Dec 2026), so there Menu keeps 9rem and Jenis/Catatan give way first.
const kolomMenu = (g: string) => adaBeli(g)
  ? (props.bar
      ? 'md:grid-cols-[1.5rem_minmax(9rem,1fr)_6.5rem_9rem_minmax(0,14rem)_7rem_2.25rem]'
      : 'md:grid-cols-[1.5rem_minmax(7rem,11rem)_minmax(9rem,1fr)_6.5rem_9rem_minmax(0,14rem)_7rem_2.25rem]')
  : (props.bar
      ? 'md:grid-cols-[1.5rem_minmax(0,1fr)_6.5rem_9rem_minmax(0,14rem)_2.25rem]'
      : 'md:grid-cols-[1.5rem_11rem_minmax(0,1fr)_6.5rem_9rem_minmax(0,14rem)_2.25rem]')

// ---- Prasmanan bought from a vendor (owner, Dec 2026): Marketing confirms the
// row; Purchasing orders it from Monitor Order › Event (from H-2). A change of
// menu or quantity after confirming asks for a new confirmation.
const { saya } = useAksesMkt()
const menuBeli = computed<MenuBeliMkt[]>(() => {
  const d = hppSaran.value
  return d ? menuBeliDariHpp(d.resep as unknown as Record<string, unknown>[], d.setting?.prasmananDibeli) : []
})
const beliOf = (r: BarisMenuMkt) => cocokMenuBeliMkt(r.menu, menuBeli.value)
const adaBeli = (g: string) => menuBeli.value.length > 0 && (grup.value[g]?.rows ?? []).some(r => !!beliOf(r))
/** The suggestion list marks the bought menus, so picking one shows its Confirm button at once. */
const namaBeli = computed(() => new Set(menuBeli.value.map(m => m.nama.toLowerCase())))
const otomatis = computed(() => otomatisKonfirmMkt(String(props.tanggal ?? ''), hariIniMkt()))
/** 'ya' / 'berubah' / 'belum', 'otomatis' = not confirmed by hand but H-2 is reached; null = not a bought menu. */
function konfirmStatus(g: string, r: BarisMenuMkt) {
  const m = beliOf(r)
  if (!m) return null
  const s = statusKonfirmMkt(r, m, grup.value[g]?.qty)
  return s !== 'ya' && otomatis.value ? 'otomatis' as const : s
}
function setKonfirm(g: string, i: number, ya: boolean) {
  const gr = grup.value[g] ?? {}
  setGrup(g, { ...gr, rows: (gr.rows ?? []).map((x, j) => {
    if (j !== i) return x
    const m = beliOf(x)
    return { ...x, konfirm: ya && m ? { oleh: saya.value?.user.name ?? '', at: new Date().toISOString(), sidik: sidikBeliMkt(m.nama, x.qty, gr.qty) } : null }
  }) })
}
const jamKonfirm = (k?: KonfirmBeliMkt | null) => {
  const d = new Date(String(k?.at ?? ''))
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
const jamBuka = ref<Record<string, boolean>>({})
function ubahMenu(g: string, i: number, k: keyof BarisMenuMkt, v: string) {
  const gr = grup.value[g] ?? {}
  setGrup(g, { ...gr, rows: (gr.rows ?? []).map((x, j) => j === i ? { ...x, [k]: v } : x) })
}
/** Enter: the last row adds a row, otherwise the same column one row down. */
function enterMenu(g: string, i: number, e: KeyboardEvent) {
  const kolom = (e.target as HTMLElement | null)?.closest('[data-kolom]')?.getAttribute('data-kolom') ?? 'menu'
  const akhir = i >= (grup.value[g]?.rows?.length ?? 0) - 1
  if (akhir) tambahMenu(g)
  nextTick(() => {
    const el = document.querySelector(`[data-baris="${CSS.escape(`${g}:${i + 1}`)}"] [data-kolom="${kolom}"] input`) as HTMLInputElement | null
    el?.focus()
  })
}
const nominal = (v: unknown) => {
  const n = +(v as number) || 0
  return n ? rupiah(n) : ''
}
</script>

<template>
  <div
    v-if="kind !== 'menu'"
    class="grid grid-cols-1 gap-2"
  >
    <!-- Rundown: one line per row with the column names once on top, so a
         long rundown does not eat the page (owner request, Nov 2026). -->
    <div
      v-if="kind === 'rundown' && baris.length"
      class="hidden gap-2 px-1.5 text-xs font-semibold text-muted sm:grid sm:grid-cols-[2rem_8rem_6.5rem_8rem_minmax(0,1fr)_2.25rem]"
    >
      <span /><span>Mulai</span><span>Durasi (mnt)</span><span>Selesai</span><span>Kegiatan</span><span />
    </div>
    <div
      v-for="(r, i) in baris"
      :key="String(r._id ?? r.nama ?? r.menu ?? Math.random())"
      v-bind="barisSeret(i)"
      :class="kind === 'rundown'
        ? 'grid grid-cols-3 items-center gap-2 rounded-lg border border-default bg-default p-1.5 sm:grid-cols-[2rem_8rem_6.5rem_8rem_minmax(0,1fr)_2.25rem]'
        : 'grid gap-2 rounded-xl border border-default bg-default p-2.5'"
    >
      <template v-if="kind === 'rundown'">
        <AppPegangan
          class="max-sm:hidden"
          v-bind="pegangan(i, baris.length)"
        />
        <AppJam
          :model-value="String(r.mulai ?? '')"
          aria-label="Mulai"
          title="Mulai"
          @update:model-value="ubahBaris(String(r._id), 'mulai', String($event))"
        />
        <UInput
          :model-value="String(r.durasi ?? '')"
          inputmode="numeric"
          placeholder="Durasi"
          aria-label="Durasi (menit)"
          @update:model-value="ubahBaris(String(r._id), 'durasi', String($event))"
        />
        <AppJam
          :model-value="String(r.selesai ?? '')"
          aria-label="Selesai"
          title="Selesai"
          @update:model-value="ubahBaris(String(r._id), 'selesai', String($event))"
        />
        <div class="col-span-3 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:col-span-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <AppPegangan
            class="sm:hidden"
            v-bind="pegangan(i, baris.length)"
          />
          <UInput
            :model-value="String(r.kegiatan ?? '')"
            placeholder="Kegiatan: sambutan, makan malam…"
            aria-label="Kegiatan"
            @update:model-value="ubahBaris(String(r._id), 'kegiatan', String($event))"
          />
          <UButton
            icon="i-lucide-trash-2"
            color="error"
            variant="ghost"
            aria-label="Hapus baris"
            @click="hapusBaris(String(r._id))"
          />
        </div>
      </template>
      <template v-else-if="kind === 'item'">
        <div class="grid grid-cols-[auto_1fr_auto] items-end gap-2">
          <AppPegangan v-bind="pegangan(i, baris.length)" />
          <UFormField label="Nama item">
            <UInput
              :model-value="String(r.nama ?? '')"
              placeholder="Entertainment charge…"
              @update:model-value="ubahBaris(String(r._id ?? r.nama), 'nama', String($event))"
            />
          </UFormField>
          <UButton
            icon="i-lucide-trash-2"
            color="error"
            variant="ghost"
            aria-label="Hapus baris"
            @click="hapusBaris(String(r._id ?? r.nama))"
          />
        </div>
        <UFormField
          label="Nominal (Rp)"
          :hint="nominal(r.nominal)"
        >
          <AppNominal
            :model-value="String(r.nominal ?? '')"
            @update:model-value="ubahBaris(String(r._id ?? r.nama), 'nominal', String($event).replace(/\D/g, ''))"
          />
        </UFormField>
      </template>
      <template v-else>
        <div class="grid grid-cols-[auto_1fr] items-end gap-2">
          <AppPegangan v-bind="pegangan(i, baris.length)" />
          <UFormField label="Barang">
            <UInput
              :model-value="String(r.nama ?? '')"
              placeholder="Backdrop 6 m…"
              @update:model-value="ubahBaris(String(r._id ?? r.nama), 'nama', String($event))"
            />
          </UFormField>
        </div>
        <div class="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
          <UFormField label="Tanggal">
            <AppTanggal
              :model-value="String(r.tgl ?? '')"
              @update:model-value="ubahBaris(String(r._id ?? r.nama), 'tgl', String($event))"
            />
          </UFormField>
          <UFormField label="Jam">
            <AppJam
              :model-value="String(r.jam ?? '')"
              @update:model-value="ubahBaris(String(r._id ?? r.nama), 'jam', String($event))"
            />
          </UFormField>
          <UButton
            icon="i-lucide-trash-2"
            color="error"
            variant="ghost"
            aria-label="Hapus baris"
            @click="hapusBaris(String(r._id ?? r.nama))"
          />
        </div>
      </template>
    </div>
    <UButton
      icon="i-lucide-plus"
      color="neutral"
      variant="outline"
      :label="kind === 'rundown' ? 'Tambah baris rundown' : kind === 'item' ? 'Tambah item' : 'Tambah barang'"
      @click="tambahBaris"
    />
  </div>

  <!-- Menu groups in the old Office's table (menuGroupHTML): a head with the
       group name, "Jam & jumlah kelompok" and "Salin dari…", then one row per
       menu — Jenis (Kitchen only) · Menu · Jumlah · Jam · delete. Enter on the
       last row adds a row; rows are reordered by the handle. -->
  <div
    v-else
    class="grid grid-cols-1 gap-3"
  >
    <datalist :id="`${uidDl}-kat`">
      <option
        v-for="j in saranJenis"
        :key="j"
        :value="j"
      />
    </datalist>
    <p
      v-if="!grupAktif.length"
      class="py-1.5 text-sm text-muted"
    >
      Centang dulu komponen menunya di atas — tabelnya menyesuaikan.
    </p>
    <div
      v-for="g in grupAktif"
      :key="g"
      class="overflow-hidden rounded-xl border border-default bg-default"
    >
      <div class="flex flex-wrap items-center gap-2 border-b border-default bg-muted/50 px-3 py-2.5">
        <p class="text-sm font-semibold text-highlighted">
          {{ g }}
        </p>
        <UButton
          size="sm"
          color="neutral"
          variant="outline"
          label="Jam & jumlah kelompok"
          @click="jamBuka[g] = !jamBuka[g]"
        />
        <template v-if="jamBuka[g] || grup[g]?.jam || grup[g]?.qty">
          <AppJam
            class="w-36"
            bebas
            :model-value="String(grup[g]?.jam ?? '')"
            placeholder="jam kelompok"
            @update:model-value="setGrup(g, { ...(grup[g] ?? {}), jam: String($event) })"
          />
          <UInput
            class="w-36"
            :model-value="String(grup[g]?.qty ?? '')"
            placeholder="jumlah, mis. 100"
            inputmode="numeric"
            @update:model-value="setGrup(g, { ...(grup[g] ?? {}), qty: String($event) })"
          />
        </template>
        <select
          v-if="grupAktif.some(x => x !== g && (grup[x]?.rows?.length ?? 0) > 0)"
          class="ml-auto rounded-field border border-default bg-default px-2 py-1.5 text-sm text-muted"
          aria-label="Salin daftar menu dari kelompok lain"
          @change="salinDari(g, ($event.target as HTMLSelectElement).value); ($event.target as HTMLSelectElement).value = ''"
        >
          <option value="">
            Salin dari…
          </option>
          <option
            v-for="lain in grupAktif.filter(x => x !== g && (grup[x]?.rows?.length ?? 0) > 0)"
            :key="lain"
            :value="lain"
          >
            {{ lain }}
          </option>
        </select>
      </div>
      <div
        class="hidden gap-2 border-b border-default px-3 py-2 text-xs font-semibold text-muted md:grid"
        :class="kolomMenu(g)"
      >
        <span /><span v-if="!bar">Jenis</span><span>Menu</span><span>Jumlah</span><span>Jam</span><span>Catatan</span><span v-if="adaBeli(g)">Konfirmasi</span><span />
      </div>
      <div
        v-for="(r, i) in (grup[g]?.rows ?? [])"
        :key="i"
        :data-baris="`${g}:${i}`"
        class="grid grid-cols-[1.5rem_minmax(0,1fr)_2.25rem] items-center gap-2 border-b border-default px-3 py-2 transition-colors md:border-b-0 md:py-1.5"
        :class="kolomMenu(g)"
        v-bind="barisSeret(i, g)"
        @keydown.enter.prevent="enterMenu(g, i, $event)"
      >
        <AppPegangan
          class="-mx-1 row-span-6 self-center md:row-span-1"
          v-bind="pegangan(i, grup[g]?.rows?.length ?? 0, g)"
        />
        <UInput
          v-if="!bar"
          size="lg"
          :model-value="String(r.kat ?? '')"
          placeholder="Jenis: pilih / ketik"
          :list="`${uidDl}-kat`"
          aria-label="Jenis"
          data-kolom="kat"
          class="md:col-auto"
          @update:model-value="ubahMenu(g, i, 'kat', String($event))"
        />
        <UInput
          size="lg"
          :model-value="String(r.menu ?? '')"
          placeholder="nama menu"
          aria-label="Menu"
          :list="`${uidDl}-${grupAktif.indexOf(g)}-${i}`"
          data-kolom="menu"
          :class="bar ? '' : 'col-start-2 md:col-start-auto'"
          @update:model-value="ubahMenu(g, i, 'menu', String($event))"
        />
        <UInput
          size="lg"
          :model-value="String(r.qty ?? '')"
          :placeholder="String(grup[g]?.qty || 'ikut kelompok')"
          title="Kosongkan untuk ikut jumlah kelompok"
          aria-label="Jumlah"
          inputmode="numeric"
          data-kolom="qty"
          class="col-start-2 md:col-start-auto"
          @update:model-value="ubahMenu(g, i, 'qty', String($event))"
        />
        <AppJam
          bebas
          :model-value="String(r.jam ?? '')"
          :placeholder="String(grup[g]?.jam || 'ikut jam kelompok')"
          title="Pilih jam. Kosongkan untuk ikut jam kelompok"
          data-kolom="jam"
          class="col-start-2 md:col-start-auto"
          @update:model-value="ubahMenu(g, i, 'jam', String($event))"
        />
        <UInput
          size="lg"
          :model-value="String(r.catatan ?? '')"
          placeholder="catatan jam keluar"
          title="Catatan jam keluar makanan, mis. ikut CO kasir, tunggu MC"
          aria-label="Catatan"
          data-kolom="catatan"
          class="col-start-2 md:col-start-auto"
          @update:model-value="ubahMenu(g, i, 'catatan', String($event))"
        />
        <div
          v-if="adaBeli(g)"
          class="col-start-2 min-h-0 md:col-start-auto"
        >
          <template v-if="konfirmStatus(g, r) === 'ya'">
            <UButton
              size="sm"
              color="success"
              variant="soft"
              icon="i-lucide-circle-check"
              label="Confirmed"
              block
              :title="`Dikonfirmasi ${r.konfirm?.oleh || ''} ${jamKonfirm(r.konfirm)}. Klik untuk membatalkan.`"
              @click="setKonfirm(g, i, false)"
            />
          </template>
          <UButton
            v-else-if="konfirmStatus(g, r) === 'otomatis'"
            size="sm"
            color="success"
            variant="outline"
            icon="i-lucide-calendar-check"
            label="Otomatis"
            block
            :title="`Sudah H-${HARI_ORDER_BELI}: ${beliOf(r)?.nama} otomatis dianggap confirmed dan purchasing memesannya. Klik untuk confirm atas nama Anda.`"
            @click="setKonfirm(g, i, true)"
          />
          <UButton
            v-else-if="konfirmStatus(g, r)"
            size="sm"
            :color="konfirmStatus(g, r) === 'berubah' ? 'warning' : 'primary'"
            :variant="konfirmStatus(g, r) === 'berubah' ? 'soft' : 'outline'"
            :icon="konfirmStatus(g, r) === 'berubah' ? 'i-lucide-refresh-cw' : 'i-lucide-shopping-basket'"
            :label="konfirmStatus(g, r) === 'berubah' ? 'Confirm ulang' : 'Confirm'"
            block
            :title="konfirmStatus(g, r) === 'berubah'
              ? 'Menu atau jumlahnya berubah sesudah dikonfirmasi. Confirm lagi supaya purchasing memesan angka yang benar.'
              : `${beliOf(r)?.nama} dibeli dari vendor. Confirm supaya purchasing memesannya (mulai H-2).`"
            @click="setKonfirm(g, i, true)"
          />
        </div>
        <datalist :id="`${uidDl}-${grupAktif.indexOf(g)}-${i}`">
          <option
            v-for="n in saranNama(r.kat)"
            :key="n"
            :value="n"
            :label="namaBeli.has(n.toLowerCase()) ? `${n} · dibeli dari vendor` : undefined"
          />
        </datalist>
        <UButton
          icon="i-lucide-trash-2"
          color="neutral"
          variant="ghost"
          aria-label="Hapus baris"
          class="col-start-3 row-start-1 justify-self-end md:col-start-auto md:row-start-auto"
          @click="hapusMenu(g, i)"
        />
      </div>
      <div class="flex flex-wrap items-center gap-3 border-t border-default px-3 py-2.5">
        <UButton
          icon="i-lucide-plus"
          color="neutral"
          variant="outline"
          label="Tambah baris"
          @click="tambahMenu(g)"
        />
        <span class="text-xs text-muted">Enter di baris terakhir menambah baris. Seret ⠿ untuk mengubah urutan. Kolom Catatan untuk keterangan jam keluar, mis. "ikut CO kasir".</span>
      </div>
    </div>
  </div>
</template>
