<!--
  Marketing › event › Operasional: the Prasmanan menus HPP marks as bought
  (Bolu, Kue Sus, Nona Manis…) that this event's Menu Final uses, sent to
  Stock › Purchasing › Monitor Order as one order per event (owner, Dec 2026).
  Sending again updates that order: lines Purchasing has not touched follow
  the new list, lines it already handled stay as they are.
  Hidden while HPP has no bought menu and nothing was sent.
-->
<script setup lang="ts">
import type { BarisBeliMkt, BarisBeliTerkirimMkt, MenuBeliMkt } from '~/utils/marketing-beli'
import { adaBedaBeliMkt, barisBeliMkt, statusBeliMkt, terkunciBeliMkt } from '~/utils/marketing-beli'
import { getPesanBeliMkt, kirimPesanBeliMkt, logMkt } from '~/composables/useMarketing'
import { apiErrorMessage } from '~/composables/useApi'
import { tglPendek } from '~/utils/format'

const props = defineProps<{
  evId: string
  namaEvent: string
  /** The live draft's `detail.menuFinal`, so unsaved edits count too. */
  menuFinal: unknown
  pax: number
  /** Event date (YYYY-MM-DD): the default arrival date. */
  tanggal: string
  bisaUbah: boolean
}>()

const toast = useToast()
const menu = ref<MenuBeliMkt[]>([])
const terkirim = ref<BarisBeliTerkirimMkt[]>([])
const galat = ref('')
const memuat = ref(true)
async function muat() {
  memuat.value = true
  galat.value = ''
  try {
    const d = await getPesanBeliMkt(props.evId)
    menu.value = d.menu
    terkirim.value = d.baris
  }
  catch (e) {
    galat.value = apiErrorMessage(e)
  }
  finally {
    memuat.value = false
  }
}
onMounted(muat)

const tgl = ref(props.tanggal)
watch(() => props.tanggal, (v, lama) => {
  if (tgl.value === lama) tgl.value = v
})

/** Detected lines; a typed qty is keyed by the detected one, so it lasts until the Menu Final changes that line. */
const ubahan = ref<Record<string, number>>({})
const kunciUbah = (b: BarisBeliMkt) => `${b.item}|${b.qty}`
const terdeteksi = computed(() => barisBeliMkt(props.menuFinal, menu.value, props.pax))
const baris = computed<BarisBeliMkt[]>(() => terdeteksi.value.map(b => ({ ...b, qty: ubahan.value[kunciUbah(b)] ?? b.qty })))
function ubahQty(item: string, v: unknown) {
  const b = terdeteksi.value.find(x => x.item === item)
  if (b) ubahan.value = { ...ubahan.value, [kunciUbah(b)]: Number(v) || 0 }
}
const kunciNama = computed(() => new Set(terkirim.value.filter(terkunciBeliMkt).map(b => b.item.toLowerCase())))
const terkirimOf = (item: string) => terkirim.value.find(b => b.item.toLowerCase() === item.toLowerCase())
/** Sent lines no longer in the Menu Final: dropped on the next send unless Purchasing already handled them. */
const yatim = computed(() => terkirim.value.filter(b => !baris.value.some(x => x.item.toLowerCase() === b.item.toLowerCase())))

const tampil = computed(() => !memuat.value && (galat.value !== '' || baris.value.length > 0 || terkirim.value.length > 0))
const beda = computed(() => adaBedaBeliMkt(baris.value, terkirim.value, tgl.value))
const tanpaQty = computed(() => baris.value.some(b => !kunciNama.value.has(b.item.toLowerCase()) && !(b.qty > 0)))

const mengirim = ref(false)
async function kirim() {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl.value)) return toast.add({ title: 'Isi tanggal datang', color: 'error' })
  if (tanpaQty.value) return toast.add({ title: 'Ada jumlah yang kosong', description: 'Isi jumlah tiap menu, atau hapus dari Menu Final.', color: 'error' })
  mengirim.value = true
  try {
    const items = baris.value.filter(b => !kunciNama.value.has(b.item.toLowerCase())).map(b => ({ item: b.item, qty: b.qty, unit: b.unit, note: b.note }))
    const r = await kirimPesanBeliMkt(props.evId, { tglDatang: tgl.value, items })
    terkirim.value = r.baris
    const bagian = [r.dibuat && `${r.dibuat} baru`, r.diubah && `${r.diubah} diperbarui`, r.dihapus && `${r.dihapus} dibatalkan`].filter(Boolean).join(', ')
    toast.add({
      title: 'Terkirim ke Monitor Order',
      description: (bagian || 'Tidak ada yang berubah') + (r.terkunci.length ? `. Sudah diproses purchasing, tidak diubah: ${r.terkunci.join(', ')}.` : '.'),
      color: 'success',
    })
    void logMkt('event', props.evId, 'Menu dibeli dikirim ke Purchasing', `${props.namaEvent} · ${bagian || 'tanpa perubahan'} · datang ${tgl.value}`).catch(() => {})
  }
  catch (e) {
    toast.add({ title: 'Belum terkirim', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    mengirim.value = false
  }
}
</script>

<template>
  <AppPanel
    v-if="tampil"
    title="Menu dibeli dari vendor"
    icon="i-lucide-shopping-basket"
    description="Menu Prasmanan yang di HPP ditandai dibeli. Kirim ke Purchasing supaya masuk Monitor Order."
  >
    <p
      v-if="galat"
      class="text-sm text-error"
    >
      Gagal memuat: {{ galat }}
      <UButton
        label="Coba lagi"
        variant="link"
        size="sm"
        @click="muat"
      />
    </p>
    <template v-else>
      <p
        v-if="!baris.length"
        class="text-sm text-muted"
      >
        Menu Final event ini tidak lagi memakai menu yang dibeli.
      </p>
      <div
        v-else
        class="grid gap-2"
      >
        <div
          v-for="b in baris"
          :key="b.item"
          class="grid gap-2 rounded-xl border border-default p-3 sm:grid-cols-[minmax(0,1fr)_9rem_auto] sm:items-center"
        >
          <div class="min-w-0">
            <b class="text-highlighted">{{ b.item }}</b>
            <p class="text-xs text-muted">
              {{ b.asal.join(' | ') || 'Menu Final' }}
            </p>
          </div>
          <UInput
            :model-value="b.qty"
            type="number"
            min="0"
            inputmode="numeric"
            :disabled="!bisaUbah || kunciNama.has(b.item.toLowerCase())"
            :aria-label="`Jumlah ${b.item}`"
            @update:model-value="ubahQty(b.item, $event)"
          >
            <template #trailing>
              <span class="text-xs text-muted">{{ b.unit }}</span>
            </template>
          </UInput>
          <AppStatus
            v-if="terkirimOf(b.item)"
            :color="statusBeliMkt(terkirimOf(b.item)!).warna"
            size="sm"
          >
            {{ statusBeliMkt(terkirimOf(b.item)!).teks }} · {{ terkirimOf(b.item)!.qty }} {{ terkirimOf(b.item)!.unit }}
          </AppStatus>
          <AppStatus
            v-else
            color="warning"
            size="sm"
          >
            Belum dikirim
          </AppStatus>
        </div>
      </div>

      <div
        v-if="yatim.length"
        class="mt-3 rounded-xl bg-muted p-3 text-sm"
      >
        <p class="font-semibold">
          Sudah di Monitor Order, tapi tidak ada lagi di Menu Final:
        </p>
        <ul class="mt-1 list-disc pl-5">
          <li
            v-for="b in yatim"
            :key="b.nomorOrder"
          >
            {{ b.item }} {{ b.qty }} {{ b.unit }} —
            {{ terkunciBeliMkt(b) ? `${statusBeliMkt(b).teks}, tetap (hubungi purchasing)` : 'dibatalkan saat dikirim lagi' }}
          </li>
        </ul>
      </div>

      <div
        v-if="bisaUbah"
        class="mt-3 flex flex-wrap items-end justify-end gap-2"
      >
        <UFormField label="Tanggal datang">
          <UInput
            v-model="tgl"
            type="date"
          />
        </UFormField>
        <UButton
          :label="terkirim.length ? 'Perbarui pesanan' : 'Kirim ke Purchasing'"
          icon="i-lucide-send"
          color="primary"
          :loading="mengirim"
          :disabled="!beda"
          @click="kirim"
        />
      </div>
      <p
        v-if="terkirim.length"
        class="mt-2 text-right text-xs text-muted"
      >
        {{ terkirim.length }} baris di Monitor Order · datang {{ tglPendek(terkirim[0]!.tglDatang) }} · dikirim oleh {{ terkirim[0]!.pic || '—' }}
      </p>
    </template>
  </AppPanel>
</template>
