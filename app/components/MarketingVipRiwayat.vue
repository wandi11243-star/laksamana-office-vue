<!--
  Marketing › DP history of one Assisted VIP reservation, read-only: opened
  from Performa Omset & Bonus. Adding or fixing a DP stays in Reservasi VIP.
-->
<script setup lang="ts">
import type { VipMkt } from '~/utils/marketing'
import { vipDpTotalMkt, vipNominalMkt } from '~/utils/marketing-vip'
import { bukaBerkasMkt, kunciBerkasMkt } from '~/composables/useMarketing'
import { rupiah } from '~/utils/format'

const props = defineProps<{
  /** The reservation; null = closed. */
  vip: VipMkt | null
}>()
const emit = defineEmits<{ tutup: [] }>()

const buka = computed({
  get: () => !!props.vip,
  set: (v) => {
    if (!v) emit('tutup')
  },
})
const daftar = computed(() => props.vip?.bukti ?? [])
const nominal = computed(() => vipNominalMkt(props.vip))
const masuk = computed(() => vipDpTotalMkt(props.vip))
const kunci = (b: { key?: string, url?: string }) => b.key || (b.url ? kunciBerkasMkt(b.url) : '')
/** `at` is an ISO text or epoch ms, and is missing on old rows. */
function tglBukti(at?: string | number): string {
  const d = new Date(typeof at === 'number' ? at : String(at ?? ''))
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="buka"
    title="Riwayat Pembayaran"
    :description="vip ? `VIP — ${vip.nama || '(tanpa nama)'}` : ''"
    lebar="sedang"
  >
    <template v-if="vip">
      <dl class="grid grid-cols-3 gap-2 rounded-xl bg-muted p-3 text-sm">
        <div>
          <dt class="text-xs text-muted">
            Nominal
          </dt>
          <dd class="num font-semibold">
            {{ nominal ? rupiah(nominal) : 'belum diisi' }}
          </dd>
        </div>
        <div>
          <dt class="text-xs text-muted">
            DP masuk
          </dt>
          <dd class="num font-semibold text-success">
            {{ rupiah(masuk) }}
          </dd>
        </div>
        <div>
          <dt class="text-xs text-muted">
            Sisa
          </dt>
          <dd class="num font-semibold">
            {{ nominal ? rupiah(Math.max(0, nominal - masuk)) : '—' }}
          </dd>
        </div>
      </dl>
      <p
        v-if="!daftar.length"
        class="py-6 text-center text-sm text-muted"
      >
        Belum ada DP tercatat.
      </p>
      <ul
        v-else
        class="mt-3 grid grid-cols-1 gap-2"
      >
        <li
          v-for="b in daftar"
          :key="b.id"
          class="flex items-center gap-3 rounded-xl border border-default p-3 text-sm"
        >
          <div class="min-w-0 flex-1">
            <p class="font-semibold">
              DP · <span class="num">{{ rupiah(+(b.nominal ?? 0) || 0) }}</span>
            </p>
            <p class="text-xs text-muted">
              {{ [tglBukti(b.at), b.metode, b.by, kunci(b) ? '' : 'tanpa bukti'].filter(Boolean).join(' · ') }}
            </p>
          </div>
          <UTooltip
            v-if="kunci(b)"
            text="Lihat bukti transfer"
            :delay-duration="0"
          >
            <UButton
              icon="i-lucide-paperclip"
              color="neutral"
              variant="ghost"
              size="sm"
              aria-label="Lihat bukti transfer"
              loading-auto
              @click="bukaBerkasMkt(kunci(b))"
            />
          </UTooltip>
        </li>
      </ul>
      <div class="mt-4 flex justify-end gap-2">
        <UButton
          label="Buka Reservasi VIP"
          color="neutral"
          variant="outline"
          icon="i-lucide-arrow-up-right"
          to="/marketing/vip"
        />
        <UButton
          label="Tutup"
          color="neutral"
          variant="ghost"
          @click="emit('tutup')"
        />
      </div>
    </template>
  </ResponsiveSheet>
</template>
