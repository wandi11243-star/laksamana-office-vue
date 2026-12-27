<!--
  Stock › Purchasing › Monitor Order › Order (owner, Dec 2026): a recap of the
  whole queue where quantity and vendor can be changed and a line left out, then
  one WhatsApp message per vendor and arrival date, sent from the Purchasing
  number by the server. Sent lines are archived by the server.

  Two steps, because a sent message cannot be taken back: (1) the lines,
  (2) the messages about to go out, each with its text. Messages go one by one;
  an unsure send is never repeated without a person checking the phone.
-->
<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import type { OrderStock, VendorStock } from '~/composables/useStock'
import { kirimVendorWa, laporVendorWa, listOrders, statusVendorWa } from '~/composables/useStock'
import { apiErrorMessage } from '~/composables/useApi'
import { barisOrderVendor, kurangBaris, pesanPerVendor, type BarisOrderVendor, type PesanVendor } from '~/utils/order-vendor'
import { tglPendek, ymdLokal } from '~/utils/format'
import { namaHariTgl, vendorBuka, vendorTutupTgl } from '~/utils/vendor-tutup'

const props = defineProps<{
  vendors: VendorStock[]
  /** Does this line go to a vendor at all (not a warehouse request, not bought online)? */
  layak: (o: OrderStock) => boolean
  /** The vendor a line starts with. */
  vendorAwal: (o: OrderStock) => string
  /** The line's main vendor and its backups, for the advice when one is closed. */
  pemasok: (o: OrderStock) => { utama: string, cadangan: string[] }
  /** Event menus still to order, which live in the Event tab. */
  eventBelum: number
}>()
/** Something was sent or closed: the page reloads its queue. */
const emit = defineEmits<{ berubah: [] }>()
const open = defineModel<boolean>('open', { default: false })
const toast = useToast()

const langkah = ref<'barang' | 'kirim'>('barang')
const memuat = ref(false)
const galat = ref('')
const wa = ref<{ siap: boolean, uji: boolean } | null>(null)
const baris = ref<BarisOrderVendor[]>([])
const asli = shallowRef<Record<string, OrderStock>>({})
const versi = shallowRef<Record<string, string>>({})

/** Always a fresh read: what is on screen may have been ordered by someone else. */
async function muat() {
  memuat.value = true
  galat.value = ''
  try {
    const [r, s] = await Promise.all([
      listOrders({ status: 'Aktif' }),
      statusVendorWa().catch(() => ({ siap: false, uji: false })),
    ])
    const hariIni = ymdLokal(new Date())
    const rows = r.rows.filter(props.layak)
    asli.value = Object.fromEntries(rows.map(o => [o.nomorOrder, o]))
    versi.value = Object.fromEntries(Object.entries(r.versions).map(([k, v]) => [k, String(v)]))
    wa.value = s
    baris.value = rows.map(o => barisOrderVendor(o, props.vendorAwal(o), hariIni))
      .sort((a, b) => a.tgl.localeCompare(b.tgl) || a.vendor.localeCompare(b.vendor) || a.item.localeCompare(b.item))
  }
  catch (e) {
    galat.value = apiErrorMessage(e)
  }
  finally {
    memuat.value = false
  }
}
watch(open, (v) => {
  if (!v) return
  langkah.value = 'barang'
  pesan.value = []
  void muat()
}, { immediate: true })

const petaVendor = computed(() => Object.fromEntries(props.vendors.map(v => [v.nama, v])))
const tutup = (nama: string, tgl: string) => vendorTutupTgl(petaVendor.value[nama], tgl)
/** Every vendor per arrival date; one closed that day says so but stays selectable. */
const opsiVendor = computed(() => {
  const nama = props.vendors.map(v => v.nama).sort((a, b) => a.localeCompare(b))
  return Object.fromEntries([...new Set(baris.value.map(b => b.tgl))].map(tgl => [
    tgl,
    nama.map(n => ({ value: n, label: tutup(n, tgl) ? `${n} (tutup ${namaHariTgl(tgl)})` : n })),
  ]))
})
/**
 * Closed on the arrival day (owner, Dec 2026): say it and advise an open vendor,
 * never block. `pindah` = the main vendor is closed and an open one is already
 * filled in; `saran` = the chosen one is closed; the names are one tap away.
 */
function infoTutup(b: BarisOrderVendor): { jenis: 'pindah' | 'saran', utama: string, pilihan: string[] } | null {
  const o = asli.value[b.nomor]
  if (!o || !b.vendor) return null
  const { utama, cadangan } = props.pemasok(o)
  if (tutup(b.vendor, b.tgl)) return { jenis: 'saran', utama, pilihan: vendorBuka(petaVendor.value, utama, cadangan, b.tgl).slice(0, 3) }
  return utama && utama !== b.vendor && tutup(utama, b.tgl) ? { jenis: 'pindah', utama, pilihan: [utama] } : null
}
const jmlTutup = computed(() => ikut.value.filter(b => infoTutup(b)).length)
const perluJemput = (nama: string) => !!props.vendors.find(v => v.nama === nama)?.perluJadwalJemput

/** Lines per arrival date; changing a vendor never moves a line. */
const perTanggal = computed(() => {
  const m = new Map<string, BarisOrderVendor[]>()
  for (const b of baris.value.filter(x => x.ikut)) m.set(b.tgl, [...(m.get(b.tgl) ?? []), b])
  return [...m.entries()].map(([tgl, isi]) => ({ tgl, isi }))
})
const dikeluarkan = computed(() => baris.value.filter(b => !b.ikut))
const ikut = computed(() => baris.value.filter(b => b.ikut))
const kurang = computed(() => ikut.value.filter(b => kurangBaris(b)).length)
const jmlPesan = computed(() => pesanPerVendor(baris.value).length)

// --- step 2: the messages ------------------------------------------------------
interface Kiriman extends PesanVendor {
  status: 'siap' | 'mengirim' | 'terkirim' | 'gagal' | 'ragu'
  ket: string
  jemput: string
  teks: string
  membaca: boolean
}
const pesan = ref<Kiriman[]>([])
const mengirim = ref(false)
const belum = computed(() => pesan.value.filter(p => p.status === 'siap' || p.status === 'gagal'))
const tanpaJemput = computed(() => belum.value.filter(p => perluJemput(p.vendor) && !p.jemput).length)
const terkirim = computed(() => pesan.value.filter(p => p.status === 'terkirim').length)

function lanjut() {
  pesan.value = pesanPerVendor(baris.value).map(p => ({
    ...p,
    status: 'siap',
    ket: '',
    jemput: perluJemput(p.vendor) ? p.baris.map(b => asli.value[b.nomor]?.tglJemput).find(Boolean) || '' : '',
    teks: '',
    membaca: false,
  }))
  langkah.value = 'kirim'
}
/** Back to the lines: after a send the queue has changed, so read it again. */
function kembali() {
  langkah.value = 'barang'
  if (pesan.value.some(p => p.status !== 'siap')) void muat()
}

const isi = (p: Kiriman) => ({
  vendor: p.vendor,
  items: p.baris.map(b => ({ nomorOrder: b.nomor, qty: Number(b.qty), version: versi.value[b.nomor] ?? '-' })),
  tglJemput: p.jemput || undefined,
})
async function lihat(p: Kiriman) {
  if (p.teks) {
    p.teks = ''
    return
  }
  p.membaca = true
  try {
    p.teks = (await kirimVendorWa({ ...isi(p), pratinjau: true })).teks
  }
  catch (e) {
    toast.add({ title: 'Pesan tidak bisa ditampilkan', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    p.membaca = false
  }
}

/** Sends of this press not yet told to the Purchasing group. */
let belumLapor: string[] = []
/** One recap to the group per press; the order itself is already sent, so a failure only warns. */
async function lapor() {
  const ids = belumLapor
  belumLapor = []
  if (!ids.length) return
  try {
    await laporVendorWa(ids)
  }
  catch (e) {
    toast.add({ title: 'Order terkirim, tapi grup Purchasing belum dikabari', description: apiErrorMessage(e), color: 'warning' })
  }
}

async function kirimSatu(p: Kiriman, opsi: { paksa?: boolean, sudahMasuk?: boolean } = {}) {
  p.status = 'mengirim'
  p.ket = ''
  try {
    const r = await kirimVendorWa({ ...isi(p), paksa: opsi.paksa || p.baris.some(b => b.ragu) || undefined, sudahMasuk: opsi.sudahMasuk })
    p.status = r.status === 'ragu' ? 'ragu' : 'terkirim'
    belumLapor.push(r.id)
  }
  catch (e) {
    // No answer from our own server either: the message may have gone out.
    const putus = (e as { statusCode?: number })?.statusCode === undefined
    p.status = putus ? 'ragu' : 'gagal'
    p.ket = putus ? '' : apiErrorMessage(e)
  }
}
const jeda = (ms: number) => new Promise(r => setTimeout(r, ms))
async function kirimSemua() {
  if (mengirim.value) return
  mengirim.value = true
  try {
    const antre = [...belum.value]
    for (const [i, p] of antre.entries()) {
      // 4–8 s between messages, like a person: a burst can get the number blocked
      if (i) await jeda(4000 + Math.random() * 4000)
      await kirimSatu(p)
    }
    const ok = antre.filter(p => p.status === 'terkirim').length
    if (ok) toast.add({ title: `Order terkirim ke ${ok} vendor`, color: 'success' })
    await lapor()
  }
  finally {
    mengirim.value = false
    emit('berubah')
  }
}
/** An unsure send, after the phone was checked: close it as arrived, or send it again. */
async function putuskan(p: Kiriman, sudahMasuk: boolean) {
  mengirim.value = true
  try {
    const r = await listOrders({ status: 'Aktif' })
    versi.value = Object.fromEntries(Object.entries(r.versions).map(([k, v]) => [k, String(v)]))
    // Our server did finish it after all: the lines have left the queue.
    if (p.baris.every(b => !r.rows.some(o => o.nomorOrder === b.nomor))) p.status = 'terkirim'
    else await kirimSatu(p, sudahMasuk ? { sudahMasuk } : { paksa: true })
    await lapor()
  }
  catch (e) {
    toast.add({ title: 'Gagal memeriksa order', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    mengirim.value = false
    emit('berubah')
  }
}
/** Step 1: every line of one earlier unsure send did arrive. */
const menutup = ref('')
async function tandaiMasuk(id: string) {
  const rows = Object.values(asli.value).filter(o => o.kirimWa?.id === id)
  const w = rows[0]?.kirimWa
  if (!w || menutup.value) return
  if (!await konfirm({
    judul: `Order ke ${w.vendor} sudah masuk?`,
    isi: 'Pastikan pesannya terlihat di HP Purchasing. Barang ini akan masuk Arsip tanpa dikirim lagi.',
    daftar: rows.map(o => o.item),
    tombol: 'Sudah masuk',
    nada: 'biasa',
  })) return
  menutup.value = id
  try {
    const r = await kirimVendorWa({
      vendor: w.vendor,
      items: rows.map(o => ({ nomorOrder: o.nomorOrder, qty: Number(o.kirimWa!.qty) - Number(o.kirimWa!.dasar ?? 0), version: versi.value[o.nomorOrder] ?? '-' })),
      sudahMasuk: true,
    })
    baris.value = baris.value.filter(b => b.ragu !== id)
    belumLapor.push(r.id)
    await lapor()
    emit('berubah')
  }
  catch (e) {
    toast.add({ title: 'Belum tersimpan', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    menutup.value = ''
  }
}

// Closing the tab halfway would leave vendors unsent and the group untold.
useEventListener('beforeunload', (e: BeforeUnloadEvent) => {
  if (mengirim.value) e.preventDefault()
})

const buka = computed({
  get: () => open.value,
  set: (v: boolean) => {
    if (!v && mengirim.value) {
      toast.add({ title: 'Masih mengirim', description: 'Tunggu sampai semua vendor selesai.', color: 'warning' })
      return
    }
    open.value = v
  },
})
const TANDA = {
  siap: { warna: 'neutral', ikon: 'i-lucide-clock', kata: 'Siap dikirim' },
  mengirim: { warna: 'info', ikon: 'i-lucide-loader-circle', kata: 'Mengirim…' },
  terkirim: { warna: 'success', ikon: 'i-lucide-check', kata: 'Terkirim' },
  gagal: { warna: 'error', ikon: 'i-lucide-x', kata: 'Gagal, belum terkirim' },
  ragu: { warna: 'warning', ikon: 'i-lucide-circle-help', kata: 'Tidak pasti terkirim' },
} as const
</script>

<template>
  <ResponsiveSheet
    v-model:open="buka"
    lebar="besar"
    :title="langkah === 'barang' ? 'Order ke vendor' : 'Periksa lalu kirim'"
    :description="langkah === 'barang' ? 'Atur jumlah dan vendornya. Belum ada yang dikirim.' : 'Satu pesan WhatsApp per vendor per tanggal datang.'"
  >
    <div class="flex flex-col gap-4">
      <p
        v-if="wa?.uji"
        class="rounded-xl border-l-4 border-info bg-info/10 px-4 py-2.5 text-sm text-info"
      >
        <b>Mode uji:</b> semua pesan masuk ke nomor uji, bukan ke vendor.
      </p>
      <p
        v-else-if="wa && !wa.siap"
        class="rounded-xl border-l-4 border-error bg-error/10 px-4 py-2.5 text-sm text-error"
      >
        <b>WhatsApp Purchasing sedang tidak tersambung.</b> Order belum bisa dikirim dari sini. Hubungi admin sistem.
      </p>

      <div
        v-if="memuat"
        class="flex items-center gap-2 py-8 text-sm text-muted"
      >
        <UIcon
          name="i-lucide-loader-circle"
          class="size-5 animate-spin"
        />Memuat antrean…
      </div>
      <div
        v-else-if="galat"
        class="flex flex-wrap items-center gap-3 text-sm text-error"
      >
        {{ galat }}
        <UButton
          label="Coba lagi"
          size="sm"
          variant="outline"
          @click="muat"
        />
      </div>

      <!-- Step 1: the lines -->
      <template v-else-if="langkah === 'barang'">
        <p
          v-if="!baris.length"
          class="py-8 text-center text-sm text-muted"
        >
          Tidak ada barang yang perlu diorder.
        </p>
        <p
          v-if="eventBelum"
          class="text-xs text-muted"
        >
          {{ eventBelum }} menu event yang belum diorder ada di tab Event, tidak termasuk di sini.
        </p>
        <p
          v-if="jmlTutup"
          class="rounded-xl border-l-4 border-warning bg-warning/10 px-4 py-2.5 text-sm text-warning"
        >
          <b>{{ jmlTutup }} barang vendornya tutup di hari kedatangan.</b> Disarankan pakai vendor lain yang buka. Kalau tetap mau ke vendor itu, order tetap bisa dikirim.
        </p>
        <section
          v-for="g in perTanggal"
          :key="g.tgl"
        >
          <h3 class="mb-2 text-sm font-bold text-highlighted">
            Datang {{ g.tgl ? tglPendek(g.tgl) : 'tanpa tanggal' }}
            <span class="font-semibold text-muted">· {{ g.isi.length }} barang</span>
          </h3>
          <ul class="divide-y divide-default rounded-xl border border-default bg-default">
            <li
              v-for="b in g.isi"
              :key="b.nomor"
              class="grid grid-cols-[minmax(0,1fr)_2.5rem] items-center gap-x-3 gap-y-2 p-3 lg:grid-cols-[minmax(0,1fr)_10rem_18rem_2.5rem]"
            >
              <div class="min-w-0">
                <p class="break-words font-semibold text-highlighted">
                  {{ b.item }}
                </p>
                <p class="text-xs text-muted">
                  {{ [b.tim, b.pic].filter(Boolean).join(' · ') }}
                </p>
                <p
                  v-if="b.catatan"
                  class="break-words text-xs italic text-muted"
                >
                  Catatan: {{ b.catatan }}
                </p>
                <p
                  v-if="b.ket"
                  class="text-xs font-semibold text-warning"
                >
                  {{ b.ket }}
                </p>
              </div>
              <UButton
                icon="i-lucide-x"
                color="neutral"
                variant="ghost"
                square
                class="size-10 justify-center lg:order-last"
                title="Tidak ikut dikirim"
                :aria-label="`${b.item} tidak ikut dikirim`"
                @click="b.ikut = false"
              />
              <div class="col-span-2 grid grid-cols-[8.5rem_minmax(0,1fr)] items-start gap-3 lg:contents">
                <div class="flex items-center gap-2">
                  <AppAngka
                    v-model="b.qty"
                    :desimal="3"
                    :aria-label="`Jumlah ${b.item}`"
                    :color="Number(b.qty) > 0 ? undefined : 'error'"
                    :highlight="!(Number(b.qty) > 0)"
                    class="min-w-0 flex-1"
                  />
                  <span class="w-12 shrink-0 truncate text-xs font-semibold text-muted">{{ b.unit }}</span>
                </div>
                <div class="min-w-0">
                  <USelectMenu
                    v-model="b.vendor"
                    :items="opsiVendor[b.tgl]"
                    value-key="value"
                    icon="i-lucide-store"
                    placeholder="Pilih vendor"
                    :search-input="{ placeholder: 'Cari vendor…' }"
                    :color="b.vendor ? undefined : 'error'"
                    :highlight="!b.vendor"
                    :aria-label="`Vendor ${b.item}`"
                    class="w-full"
                  />
                  <template
                    v-for="(t, i) in [infoTutup(b)]"
                    :key="i"
                  >
                    <div
                      v-if="t"
                      class="mt-1.5"
                    >
                      <p class="break-words text-xs font-semibold text-warning">
                        <template v-if="t.jenis === 'pindah'">
                          Vendor utama {{ t.utama }} tutup hari {{ namaHariTgl(b.tgl) }}, jadi dipindah ke {{ b.vendor }}.
                        </template>
                        <template v-else>
                          {{ b.vendor }} tutup hari {{ namaHariTgl(b.tgl) }}.
                          {{ t.pilihan.length ? 'Disarankan pindah ke:' : 'Belum ada vendor pengganti yang terdaftar. Pilih vendor lain, atau tetap kirim.' }}
                        </template>
                      </p>
                      <div
                        v-if="t.pilihan.length"
                        class="mt-1.5 flex flex-wrap gap-1.5"
                      >
                        <UButton
                          v-for="n in t.pilihan"
                          :key="n"
                          :label="t.jenis === 'pindah' ? `Tetap ${n}` : n"
                          size="sm"
                          :color="t.jenis === 'pindah' ? 'neutral' : 'primary'"
                          :variant="t.jenis === 'pindah' ? 'outline' : 'soft'"
                          class="max-w-full"
                          @click="b.vendor = n"
                        />
                      </div>
                    </div>
                  </template>
                </div>
              </div>
            </li>
          </ul>
        </section>

        <section v-if="dikeluarkan.length">
          <h3 class="mb-2 text-sm font-bold text-highlighted">
            Tidak ikut dikirim <span class="font-semibold text-muted">· tetap ada di Monitor Order</span>
          </h3>
          <ul class="divide-y divide-default rounded-xl border border-default bg-muted">
            <li
              v-for="b in dikeluarkan"
              :key="b.nomor"
              class="flex flex-wrap items-center gap-2 p-3"
            >
              <div class="min-w-48 flex-1">
                <p class="break-words text-sm font-semibold text-muted">
                  {{ b.item }} · {{ String(b.qty).replace('.', ',') }} {{ b.unit }}
                </p>
                <p class="text-xs text-muted">
                  {{ [b.tgl ? `datang ${tglPendek(b.tgl)}` : '', b.vendor].filter(Boolean).join(' · ') }}
                </p>
                <p
                  v-if="b.ket"
                  class="text-xs font-semibold text-warning"
                >
                  {{ b.ket }}
                </p>
              </div>
              <UButton
                v-if="b.ragu"
                label="Sudah masuk"
                icon="i-lucide-check"
                size="sm"
                color="neutral"
                variant="outline"
                :loading="menutup === b.ragu"
                :disabled="!!menutup"
                @click="tandaiMasuk(b.ragu)"
              />
              <UButton
                :label="b.ragu ? 'Kirim ulang' : 'Ikutkan'"
                icon="i-lucide-plus"
                size="sm"
                variant="soft"
                :disabled="!!menutup"
                @click="b.ikut = true"
              />
            </li>
          </ul>
        </section>
      </template>

      <!-- Step 2: the messages -->
      <ul
        v-else
        class="flex flex-col gap-3"
      >
        <li
          v-for="p in pesan"
          :key="p.kunci"
          class="rounded-xl border border-default bg-default p-3 sm:p-4"
        >
          <div class="flex flex-wrap items-start gap-2">
            <div class="min-w-48 flex-1">
              <p class="break-words font-bold text-highlighted">
                {{ p.vendor }}
              </p>
              <p class="text-xs text-muted">
                {{ p.tgl ? `Datang ${tglPendek(p.tgl)}` : 'Tanpa tanggal datang' }} · {{ p.baris.length }} barang
              </p>
            </div>
            <AppStatus
              :color="TANDA[p.status].warna"
              :icon="TANDA[p.status].ikon"
            >
              {{ TANDA[p.status].kata }}
            </AppStatus>
          </div>
          <p class="mt-2 break-words text-sm text-default">
            {{ p.baris.map(b => `${b.item} ${String(b.qty).replace('.', ',')} ${b.unit}`.trim()).join(', ') }}
          </p>
          <p
            v-if="tutup(p.vendor, p.tgl) && p.status !== 'terkirim'"
            class="mt-2 text-sm font-semibold text-warning"
          >
            {{ p.vendor }} tutup hari {{ namaHariTgl(p.tgl) }}. Tetap bisa dikirim.
          </p>
          <p
            v-if="p.ket"
            class="mt-2 text-sm font-semibold text-error"
          >
            {{ p.ket }}
          </p>
          <div
            v-if="perluJemput(p.vendor) && (p.status === 'siap' || p.status === 'gagal')"
            class="mt-3 flex flex-wrap items-center gap-2"
          >
            <span class="text-sm font-semibold text-muted">Tanggal jemput</span>
            <AppTanggal
              v-model="p.jemput"
              :min="p.tgl || undefined"
              :disabled="mengirim"
              placeholder="Wajib diisi"
              class="min-w-48"
            />
          </div>
          <div
            v-if="p.status === 'ragu'"
            class="mt-3 rounded-xl border-l-4 border-warning bg-warning/10 p-3"
          >
            <p class="text-sm text-warning">
              WhatsApp tidak menjawab. Cek chat {{ p.vendor }} di HP Purchasing, lalu pilih:
            </p>
            <div class="mt-2 flex flex-wrap gap-2">
              <UButton
                label="Sudah masuk"
                icon="i-lucide-check"
                color="neutral"
                variant="outline"
                :disabled="mengirim"
                @click="putuskan(p, true)"
              />
              <UButton
                label="Belum masuk, kirim ulang"
                icon="i-lucide-send"
                variant="soft"
                :disabled="mengirim"
                @click="putuskan(p, false)"
              />
            </div>
          </div>
          <UButton
            v-if="p.status === 'siap' || p.status === 'gagal'"
            :label="p.teks ? 'Tutup pesan' : 'Lihat pesan'"
            icon="i-lucide-message-circle"
            size="sm"
            color="neutral"
            variant="ghost"
            class="mt-2"
            :loading="p.membaca"
            :disabled="mengirim"
            @click="lihat(p)"
          />
          <p
            v-if="p.teks"
            class="mt-2 whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm bg-muted px-4 py-3 text-sm text-default"
          >
            {{ p.teks }}
          </p>
        </li>
      </ul>
      <p
        v-if="langkah === 'kirim' && !memuat && !galat"
        class="text-xs text-muted"
      >
        Pesan dikirim satu per satu dengan jeda beberapa detik. Setelah selesai, grup Purchasing dikabari siapa yang mengirim. Jangan tutup halaman ini sampai selesai.
      </p>
    </div>

    <template #footer>
      <template v-if="langkah === 'barang'">
        <UButton
          :label="ikut.length ? `Lanjut: ${ikut.length} barang, ${jmlPesan} pesan` : 'Lanjut'"
          trailing-icon="i-lucide-arrow-right"
          :disabled="memuat || !ikut.length || kurang > 0"
          @click="lanjut"
        />
        <span
          v-if="kurang"
          class="me-auto self-center text-sm font-semibold text-error"
        >{{ kurang }} barang belum lengkap (vendor atau jumlah)</span>
      </template>
      <template v-else>
        <UButton
          v-if="belum.length || mengirim"
          :label="mengirim ? `Mengirim… ${terkirim}/${pesan.length}` : `Kirim ${belum.length} pesan`"
          icon="i-lucide-send"
          color="success"
          :loading="mengirim"
          :disabled="mengirim || !belum.length || tanpaJemput > 0 || !(wa?.siap || wa?.uji)"
          @click="kirimSemua"
        />
        <UButton
          v-else
          label="Selesai"
          @click="buka = false"
        />
        <UButton
          label="Kembali"
          color="neutral"
          variant="outline"
          :disabled="mengirim"
          @click="kembali"
        />
        <span
          v-if="tanpaJemput"
          class="me-auto self-center text-sm font-semibold text-error"
        >Isi tanggal jemput dulu</span>
      </template>
    </template>
  </ResponsiveSheet>
</template>
