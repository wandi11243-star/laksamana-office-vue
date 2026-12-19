<!--
  Marketing › event › Operasional: read-only summary of the Prasmanan menus HPP
  marks as bought (Bolu, Kue Sus, Nona Manis…) that this event uses (owner,
  Dec 2026). Marketing confirms each row with the Confirm button in the menu
  table; Purchasing orders them from Stock › Monitor Order › Event from H-2,
  choosing the vendor. This box shows both sides.
  Hidden while the event uses no bought menu and nothing was ordered.
-->
<script setup lang="ts">
import type { BarisBeliTerkirimMkt, MenuBeliMkt } from '~/utils/marketing-beli'
import { HARI_ORDER_BELI, barisBeliMkt, hariIniMkt, otomatisKonfirmMkt, statusBeliMkt } from '~/utils/marketing-beli'
import { getPesanBeliMkt } from '~/composables/useMarketing'
import { apiErrorMessage } from '~/composables/useApi'
import { tglPendek } from '~/utils/format'

const props = defineProps<{
  evId: string
  /** The live draft's `detail.menuFinal` and `detail.barMenu`, so unsaved edits count too. */
  menuFinal: unknown
  barMenu?: unknown
  pax: number
  /** Event date (YYYY-MM-DD). */
  tanggal: string
}>()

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

/** From H-2 an unconfirmed menu counts as confirmed. */
const otomatis = computed(() => otomatisKonfirmMkt(props.tanggal, hariIniMkt()))
const baris = computed(() => [
  ...barisBeliMkt(props.menuFinal, menu.value, props.pax, otomatis.value),
  ...barisBeliMkt(props.barMenu, menu.value, props.pax, otomatis.value),
])
const orderOf = (item: string) => terkirim.value.find(b => b.item.toLowerCase() === item.toLowerCase())
/** Ordered lines no longer in the menu tables. */
const yatim = computed(() => terkirim.value.filter(b => !baris.value.some(x => x.item.toLowerCase() === b.item.toLowerCase())))
const tglOrder = computed(() => {
  const d = new Date(`${props.tanggal}T00:00:00`)
  if (Number.isNaN(d.getTime())) return ''
  d.setDate(d.getDate() - HARI_ORDER_BELI)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
})
const belum = computed(() => baris.value.filter(b => !b.konfirm).length)
const tampil = computed(() => !memuat.value && (galat.value !== '' || baris.value.length > 0 || terkirim.value.length > 0))
</script>

<template>
  <AppPanel
    v-if="tampil"
    title="Menu dibeli dari vendor"
    icon="i-lucide-shopping-basket"
    :description="tglOrder
      ? `Confirm tiap menu di tabel menu. Purchasing memesannya mulai ${tglPendek(tglOrder)} (H-${HARI_ORDER_BELI}) lewat Monitor Order › Event; yang belum di-confirm saat itu otomatis dianggap confirmed.`
      : 'Confirm tiap menu di tabel menu. Purchasing memesannya lewat Monitor Order › Event.'"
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
        v-if="belum"
        class="mb-2 text-sm text-warning"
      >
        {{ belum }} menu belum dikonfirmasi.
      </p>
      <div class="grid gap-2">
        <div
          v-for="b in baris"
          :key="b.item"
          class="flex flex-wrap items-center gap-2 rounded-xl border border-default p-3"
        >
          <div class="min-w-0 flex-1">
            <b class="text-highlighted">{{ b.item }}</b>
            <span class="num text-sm text-muted"> · {{ b.qty }} {{ b.unit }}</span>
            <p class="text-xs text-muted">
              {{ b.asal.join(' | ') }}
            </p>
          </div>
          <AppStatus
            :color="b.konfirm ? 'success' : 'warning'"
            :icon="b.konfirm ? 'i-lucide-circle-check' : 'i-lucide-circle-alert'"
            size="sm"
          >
            {{ b.konfirm ? `Confirmed${b.otomatis ? ' otomatis' : ''}${b.oleh.length ? ` · ${b.oleh.join(', ')}` : ''}` : 'Belum dikonfirmasi' }}
          </AppStatus>
          <AppStatus
            v-if="orderOf(b.item)"
            :color="statusBeliMkt(orderOf(b.item)!).warna"
            size="sm"
          >
            {{ statusBeliMkt(orderOf(b.item)!).teks }} · {{ orderOf(b.item)!.qty }} {{ orderOf(b.item)!.unit }}{{ orderOf(b.item)!.vendor ? ` · ${orderOf(b.item)!.vendor}` : '' }}
          </AppStatus>
          <AppStatus
            v-else
            size="sm"
          >
            Belum diorder
          </AppStatus>
          <p
            v-if="orderOf(b.item) && orderOf(b.item)!.qty !== b.qty"
            class="w-full text-xs text-warning"
          >
            Jumlah di order ({{ orderOf(b.item)!.qty }}) beda dengan menu ({{ b.qty }}). Kabari purchasing.
          </p>
        </div>
      </div>
      <div
        v-if="yatim.length"
        class="mt-3 rounded-xl bg-muted p-3 text-sm"
      >
        <p class="font-semibold">
          Sudah diorder purchasing, tapi tidak ada lagi di menu:
        </p>
        <ul class="mt-1 list-disc pl-5">
          <li
            v-for="b in yatim"
            :key="b.nomorOrder"
          >
            {{ b.item }} {{ b.qty }} {{ b.unit }}{{ b.vendor ? ` (${b.vendor})` : '' }}: kabari purchasing untuk membatalkan.
          </li>
        </ul>
      </div>
    </template>
  </AppPanel>
</template>
