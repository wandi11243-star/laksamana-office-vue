<!--
  Stock › Purchasing › Monitor Order › Event (owner, Dec 2026): the Prasmanan
  menus HPP marks as bought (Bolu, Kue Sus, Nona Manis…) in the Menu Final of
  every coming Deal event. Marketing confirms each row on the event; Purchasing
  orders from H-2 (arrival = the event date), picking the vendor per line — HPP's
  vendor for the menu, else the last vendor used for it, is suggested. A row
  Marketing has not confirmed can still be ordered (marked red, recorded on the
  order); from H-2 it counts as confirmed automatically. Per vendor there are
  only two buttons (owner, Dec 2026): WhatsApp and Arsip. Both first record the
  lines in the queue (order), then open the draft / archive them.
-->
<script setup lang="ts">
import type { AcaraSnackStock, SnackEventStock } from '~/composables/useStock'
import type { BarisBeliMkt, BarisBeliTerkirimMkt } from '~/utils/marketing-beli'
import type { DrafWaEvent } from '~/utils/wa-vendor'
import { HARI_ORDER_BELI, MENIT_DATANG_AWAL, barisBeliMkt, jamDatangBeliMkt, menitJamMkt, sisaHariBeliMkt, statusBeliMkt, terkunciBeliMkt, tulisJamMkt } from '~/utils/marketing-beli'
import { getSnackEvent, orderSnackEvent } from '~/composables/useStock'
import { apiErrorMessage } from '~/composables/useApi'
import { tglPendek } from '~/utils/format'

const props = defineProps<{
  vendors: string[]
  /** May archive (Monitor Order write right). */
  bisaUbah?: boolean
  /** An archive is running on the page. */
  sibuk?: boolean
}>()
/** `wa`: a draft for one vendor of one event — the page opens its WhatsApp sheet. */
// `arsip`: archive these order numbers (the page archives, then calls `muat`).
const emit = defineEmits<{ hitung: [n: number], diorder: [], wa: [d: DrafWaEvent], arsip: [nomor: string[]] }>()
const toast = useToast()

const q = useAsyncData('stock-snack-event', () => getSnackEvent(), { default: () => null as SnackEventStock | null })
const data = computed(() => q.data.value)

interface BarisAcara { b: BarisBeliMkt, order: BarisBeliTerkirimMkt | undefined }
interface KartuAcara { ev: AcaraSnackStock, sisa: number, baris: BarisAcara[], yatim: BarisBeliTerkirimMkt[] }

const kartu = computed<KartuAcara[]>(() => {
  const d = data.value
  if (!d) return []
  return d.events.map((ev) => {
    const sisa = sisaHariBeliMkt(ev.tanggal, d.hariIni)
    // from H-2 an unconfirmed menu counts as confirmed
    const oto = sisa <= HARI_ORDER_BELI
    const lines = [...barisBeliMkt(ev.menuFinal, d.menu, ev.pax, oto), ...barisBeliMkt(ev.barMenu, d.menu, ev.pax, oto)]
    const orders = d.orders[ev.id] ?? []
    const cari = (item: string) => orders.find(o => o.item.toLowerCase() === item.toLowerCase())
    return {
      ev,
      sisa,
      baris: lines.map(b => ({ b, order: cari(b.item) })),
      yatim: orders.filter(o => !lines.some(b => b.item.toLowerCase() === o.item.toLowerCase())),
    }
  }).filter(k => k.baris.length || k.yatim.length)
})

/** Typed qty and vendor per line, keyed event|menu. */
const qty = ref<Record<string, number>>({})
const vendor = ref<Record<string, string>>({})
const kunci = (k: KartuAcara, x: BarisAcara) => `${k.ev.id}|${x.b.item}`
const qtyOf = (k: KartuAcara, x: BarisAcara) => qty.value[kunci(k, x)] ?? x.b.qty
const vendorHpp = (item: string) => data.value?.menu.find(m => m.nama.toLowerCase() === item.toLowerCase())?.vendor || ''
const vendorOf = (k: KartuAcara, x: BarisAcara) =>
  vendor.value[kunci(k, x)] ?? (x.order?.vendor || vendorHpp(x.b.item) || data.value?.vendorTerakhir[x.b.item.toLowerCase()] || '')
/** "datang jam 09.00 (dipakai 10.00)" for the order note and the chat. */
const teksJam = (jam: string) => {
  const j = jamDatangBeliMkt(jam)
  return j ? `datang jam ${j.datang} (dipakai ${j.pakai})` : ''
}

const terkunci = (x: BarisAcara) => !!x.order && terkunciBeliMkt(x.order)
/** Needs (re-)ordering: not ordered yet, or the menu's quantity changed since. */
const perlu = (x: BarisAcara) => !terkunci(x) && (!x.order || x.order.qty !== x.b.qty)
const jatuhTempo = (k: KartuAcara) => k.sisa <= HARI_ORDER_BELI && k.sisa >= 0
const hitung = computed(() => kartu.value.filter(jatuhTempo).reduce((n, k) => n + k.baris.filter(x => perlu(x)).length, 0))
watch(hitung, n => emit('hitung', n), { immediate: true })

const opsiVendor = computed(() => [...new Set(props.vendors.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id')))
const tglOrder = (tgl: string) => {
  const d = new Date(`${tgl}T00:00:00`)
  d.setDate(d.getDate() - HARI_ORDER_BELI)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const labelSisa = (n: number) => (n === 0 ? 'hari ini' : n === 1 ? 'besok' : n < 0 ? 'sudah lewat' : `H-${n}`)

const mengirim = ref('')
/** Records the lines that changed (new, qty, vendor) in the queue; false when it failed. */
async function order(k: KartuAcara, xs: BarisAcara[]): Promise<boolean> {
  const kirim = xs.filter(x => !terkunci(x) && (!x.order || x.order.qty !== qtyOf(k, x) || x.order.vendor !== vendorOf(k, x)))
  if (!kirim.length) return true
  if (kirim.some(x => !(qtyOf(k, x) > 0))) {
    toast.add({ title: 'Jumlah harus lebih dari 0', color: 'error' })
    return false
  }
  try {
    const r = await orderSnackEvent(k.ev.id, kirim.map(x => ({
      item: x.b.item,
      qty: qtyOf(k, x),
      unit: x.b.unit,
      note: [teksJam(x.b.jam) && `${teksJam(x.b.jam).charAt(0).toUpperCase()}${teksJam(x.b.jam).slice(1)}`, x.b.note].filter(Boolean).join(' · '),
      vendor: vendorOf(k, x),
      konfirm: x.b.konfirm,
    })))
    if (r.terkunci.length) toast.add({ title: 'Sudah diproses, tidak diubah', description: r.terkunci.join(', '), color: 'warning' })
    const lepas = new Set(kirim.map(x => kunci(k, x)))
    qty.value = Object.fromEntries(Object.entries(qty.value).filter(([key]) => !lepas.has(key)))
    vendor.value = Object.fromEntries(Object.entries(vendor.value).filter(([key]) => !lepas.has(key)))
    await q.refresh()
    emit('diorder')
    return true
  }
  catch (e) {
    toast.add({ title: 'Gagal order', description: apiErrorMessage(e), color: 'error' })
    return false
  }
}

// --- Per vendor, like Gabung per Vendor: WhatsApp + archive. Lines are grouped by
// the vendor picked on the line; lines Purchasing already handled stay out. ---
interface GrupWa { vendor: string, xs: BarisAcara[] }
const grupWa = (k: KartuAcara): GrupWa[] => {
  const peta = new Map<string, BarisAcara[]>()
  for (const x of k.baris) {
    if (terkunci(x)) continue
    const v = vendorOf(k, x).trim()
    peta.set(v, [...(peta.get(v) ?? []), x])
  }
  return [...peta].map(([v, xs]) => ({ vendor: v, xs })).sort((a, b) => a.vendor.localeCompare(b.vendor, 'id'))
}
/** The same lines again after the reload, now carrying their order. */
const segarkanGrup = (k: KartuAcara, g: GrupWa): { k: KartuAcara, xs: BarisAcara[] } | null => {
  const baru = kartu.value.find(c => c.ev.id === k.ev.id)
  if (!baru) return null
  const nama = new Set(g.xs.map(x => x.b.item.toLowerCase()))
  const xs = baru.baris.filter(x => nama.has(x.b.item.toLowerCase()) && x.order)
  return xs.length ? { k: baru, xs } : null
}
async function pesanWa(k: KartuAcara, g: GrupWa) {
  mengirim.value = `${k.ev.id}|${g.vendor}|wa`
  try {
    if (!(await order(k, g.xs))) return
    const s = segarkanGrup(k, g)
    if (s) kirimWa(s.k, { vendor: g.vendor, xs: s.xs })
  }
  finally {
    mengirim.value = ''
  }
}
async function arsipGrup(k: KartuAcara, g: GrupWa) {
  mengirim.value = `${k.ev.id}|${g.vendor}|arsip`
  try {
    if (!(await order(k, g.xs))) return
    const s = segarkanGrup(k, g)
    if (s) emit('arsip', s.xs.map(x => x.order!.nomorOrder))
  }
  finally {
    mengirim.value = ''
  }
}
function kirimWa(k: KartuAcara, g: GrupWa) {
  const menit = g.xs.map(x => menitJamMkt(x.b.jam)).filter((m): m is number => m !== null)
  const awal = menit.length ? Math.min(...menit) : null
  const jamAwal = awal === null ? '' : tulisJamMkt(awal - MENIT_DATANG_AWAL)
  // The vendor only needs the arrival time (owner, Dec 2026): no serving time,
  // and a line notes its own time only when it differs from the header's.
  emit('wa', {
    vendor: g.vendor,
    tgl: k.ev.tanggal,
    pic: [...new Set(g.xs.map(x => x.order?.pic).filter(Boolean))].join(', '),
    jamDatang: jamAwal,
    baris: g.xs.map((x) => {
      const datang = jamDatangBeliMkt(x.b.jam)?.datang ?? ''
      return {
        item: x.order!.item,
        jumlah: `${x.order!.qty} ${x.order!.unit}`.trim(),
        catatan: datang && datang !== jamAwal ? `Datang jam ${datang}` : '',
      }
    }),
  })
}

defineExpose({ muat: () => q.refresh() })
</script>

<template>
  <div class="flex flex-col gap-3">
    <p class="text-sm text-muted">
      Menu Prasmanan yang dibeli dari vendor di event Deal 45 hari ke depan. Order mulai H-{{ HARI_ORDER_BELI }}; barang datang di hari event.
    </p>
    <p
      v-if="q.error.value"
      class="text-sm text-error"
    >
      Gagal memuat: {{ apiErrorMessage(q.error.value) }}
      <UButton
        label="Coba lagi"
        variant="link"
        size="sm"
        @click="q.refresh()"
      />
    </p>
    <p
      v-else-if="q.status.value === 'pending' && !data"
      class="text-sm text-muted"
    >
      Memuat…
    </p>
    <p
      v-else-if="data && !data.menu.length"
      class="text-sm text-dimmed"
    >
      Belum ada menu Prasmanan yang ditandai "Dibeli dari vendor" di HPP › Resep.
    </p>
    <p
      v-else-if="!kartu.length"
      class="text-sm text-dimmed"
    >
      Belum ada event mendatang yang memakai menu dibeli.
    </p>

    <AppPanel
      v-for="k in kartu"
      :key="k.ev.id"
      bersarang
      :title="k.ev.nama"
      :class="jatuhTempo(k) && k.baris.some(x => perlu(x)) ? 'ring-2 ring-warning/60' : ''"
    >
      <template #description>
        <span class="text-base font-semibold text-highlighted">{{ tglPendek(k.ev.tanggal) }} ({{ labelSisa(k.sisa) }})</span>
        <span> · {{ k.ev.pax }} pax{{ k.ev.picName ? ` · PIC ${k.ev.picName}` : '' }}</span>
      </template>
      <template #actions>
        <AppStatus
          v-if="jatuhTempo(k) && k.baris.some(x => perlu(x))"
          color="warning"
          icon="i-lucide-alarm-clock"
          size="sm"
        >
          Saatnya order
        </AppStatus>
        <span
          v-else-if="k.sisa > HARI_ORDER_BELI && k.baris.some(x => perlu(x))"
          class="text-xs text-muted"
        >Order mulai {{ tglPendek(tglOrder(k.ev.tanggal)) }}</span>
      </template>

      <div class="grid gap-2">
        <div
          v-for="x in k.baris"
          :key="x.b.item"
          class="grid gap-2 rounded-xl border border-default p-3 lg:grid-cols-[minmax(0,1fr)_8rem_14rem] lg:items-center"
        >
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <b class="text-highlighted">{{ x.b.item }}</b>
              <AppStatus
                :color="x.b.konfirm ? 'success' : 'error'"
                :icon="x.b.konfirm ? 'i-lucide-circle-check' : 'i-lucide-circle-alert'"
                size="sm"
              >
                {{ x.b.konfirm ? `Confirmed${x.b.otomatis ? ' otomatis' : ''}${x.b.oleh.length ? ` · ${x.b.oleh.join(', ')}` : ''}` : 'Belum dikonfirmasi marketing' }}
              </AppStatus>
              <span
                v-if="teksJam(x.b.jam)"
                class="text-xs text-muted"
              >Vendor {{ teksJam(x.b.jam) }}</span>
            </div>
            <p class="text-xs text-muted">
              {{ x.b.asal.join(' | ') }}
            </p>
            <p
              v-if="x.order"
              class="mt-1 text-xs"
            >
              <AppStatus
                :color="statusBeliMkt(x.order).warna"
                size="sm"
              >
                {{ statusBeliMkt(x.order).teks }}
              </AppStatus>
              <span class="ml-1 text-muted">{{ x.order.qty }} {{ x.order.unit }}{{ x.order.vendor ? ` · ${x.order.vendor}` : '' }} · {{ x.order.pic }}{{ x.order.konfirmMkt ? '' : ' · diorder tanpa konfirmasi' }}</span>
              <span
                v-if="!terkunci(x) && x.order.qty !== x.b.qty"
                class="ml-1 font-semibold text-warning"
              >Menu sekarang {{ x.b.qty }} {{ x.b.unit }}: kirim ulang WhatsApp.</span>
            </p>
          </div>
          <UInput
            :model-value="qtyOf(k, x)"
            type="number"
            min="0"
            inputmode="numeric"
            :disabled="terkunci(x)"
            :aria-label="`Jumlah ${x.b.item}`"
            @update:model-value="qty = { ...qty, [kunci(k, x)]: Number($event) || 0 }"
          >
            <template #trailing>
              <span class="text-xs text-muted">{{ x.b.unit }}</span>
            </template>
          </UInput>
          <UInputMenu
            :model-value="vendorOf(k, x)"
            :items="opsiVendor"
            placeholder="Pilih vendor"
            :disabled="terkunci(x)"
            :aria-label="`Vendor ${x.b.item}`"
            @update:model-value="vendor = { ...vendor, [kunci(k, x)]: String($event ?? '') }"
          />
          <span
            v-if="terkunci(x)"
            class="text-xs text-muted lg:col-span-3"
          >Sudah diproses</span>
        </div>
      </div>

      <div
        v-for="g in grupWa(k)"
        :key="g.vendor"
        class="mt-3 rounded-xl border border-default p-3"
      >
        <p class="mb-2 text-sm">
          <b :class="g.vendor ? 'text-highlighted' : 'text-error'">{{ g.vendor || 'Belum ada vendor' }}</b>
          <span class="text-muted"> · {{ g.xs.map(x => x.b.item).join(', ') }}</span>
        </p>
        <p
          v-if="!g.vendor"
          class="text-sm text-muted"
        >
          Pilih vendornya di baris menu di atas.
        </p>
        <div
          v-else
          class="grid gap-2"
          :class="bisaUbah && 'sm:grid-cols-2'"
        >
          <UButton
            :label="g.xs.length > 1 ? `Order via WhatsApp (${g.xs.length} item)` : 'Order via WhatsApp'"
            icon="i-lucide-message-circle"
            color="success"
            size="lg"
            block
            :loading="mengirim === `${k.ev.id}|${g.vendor}|wa`"
            :disabled="!!mengirim"
            @click="pesanWa(k, g)"
          />
          <UButton
            v-if="bisaUbah"
            :label="g.xs.length > 1 ? `Arsipkan semua ${g.vendor} (${g.xs.length})` : 'Arsipkan item ini'"
            icon="i-lucide-archive"
            color="neutral"
            variant="soft"
            size="lg"
            block
            :loading="sibuk || mengirim === `${k.ev.id}|${g.vendor}|arsip`"
            :disabled="sibuk || !!mengirim"
            @click="arsipGrup(k, g)"
          />
        </div>
      </div>

      <div
        v-if="k.yatim.length"
        class="mt-3 rounded-xl bg-muted p-3 text-sm"
      >
        <p class="font-semibold">
          Sudah diorder, tapi tidak ada lagi di menu event:
        </p>
        <ul class="mt-1 list-disc pl-5">
          <li
            v-for="o in k.yatim"
            :key="o.nomorOrder"
          >
            {{ o.item }} {{ o.qty }} {{ o.unit }}{{ o.vendor ? ` (${o.vendor})` : '' }}. {{ statusBeliMkt(o).teks }}: batalkan di tab Per item kalau memang tidak jadi.
          </li>
        </ul>
      </div>
    </AppPanel>
  </div>
</template>
