<!--
  Management Compass › Entertainment (owner, 4 Dec 2026): the daily MC / DJ /
  Band roster, the same list as Radar › Entertainment, read through
  /kompas/investor/entertainment and opened per role (page `hiburan`, every
  role by default; Kelola Akses may close it). Read-only.
-->
<script setup lang="ts">
import type { RadarHiburan } from '~/composables/useRadar'
import { getInvestorHiburan, useInvestorIzin } from '~/composables/useInvestor'
import { periodeBaru, rentangPeriode } from '~/utils/radar'
import { fTglP } from '~/utils/format'

definePageMeta({ access: ['investor'] })

const izin = useInvestorIzin()
const bolehLihat = computed(() => izin.lihat('hiburan'))
const p = useState('investor-fHib', () => periodeBaru('minggu'))
const kat = useState('investor-fHib-kat', () => '')
const rentang = computed(() => rentangPeriode(p.value))
const { data, status, error } = useAsyncData(
  'investor-hiburan',
  () => (bolehLihat.value ? getInvestorHiburan(rentang.value.dari, rentang.value.sampai) : Promise.resolve(null)),
  { watch: [rentang, bolehLihat], default: () => null },
)

const semua = computed(() => data.value?.hiburan ?? [])
const opsiKat = computed(() => [...new Set(semua.value.map(h => h.kategori || 'Lainnya'))].sort())
const list = computed(() => semua.value.filter(h => !kat.value || (h.kategori || 'Lainnya') === kat.value))
const perHari = computed(() => {
  const m = new Map<string, RadarHiburan[]>()
  for (const h of list.value) m.set(h.tanggal, [...(m.get(h.tanggal) ?? []), h])
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b))
})

// Category colours as on Radar › Entertainment.
const WARNA_KAT: Record<string, string> = {
  'Band': 'bg-violet-100 text-violet-800',
  'DJ': 'bg-sky-100 text-sky-800',
  'MC DJ': 'bg-amber-100 text-amber-800',
  'MC': 'bg-amber-100 text-amber-800',
  'Acoustic': 'bg-emerald-100 text-emerald-800',
  'Solo Singer': 'bg-rose-100 text-rose-800',
}
const warna = (k: string) => WARNA_KAT[k] ?? 'bg-muted text-ink-900'
const memuat = computed(() => !data.value && (status.value === 'pending' || status.value === 'idle'))
</script>

<template>
  <AppPage
    title="Entertainment"
    description="Jadwal MC, DJ & Band harian dari Event › Talent Schedule — hanya membaca."
  >
    <UAlert
      v-if="!bolehLihat"
      color="warning"
      variant="subtle"
      icon="i-lucide-lock"
      title="Halaman ini tidak boleh dibuka"
      description="Minta admin Management Compass membuka Entertainment untuk peranmu di Kelola Akses."
    />
    <template v-else>
      <p
        v-if="error"
        class="mb-4 rounded-field border border-error/30 bg-error/10 p-3 text-sm"
      >
        <b>Jadwal entertainment tidak terbaca:</b> {{ apiErrorMessage(error) }}
      </p>
      <p
        v-else-if="data?.gagal?.length"
        class="mb-4 rounded-field border border-warning/30 bg-warning/10 p-3 text-sm"
      >
        <b>Daftar mungkin belum lengkap:</b> data {{ data.gagal.join(', ') }} tidak terbaca saat ini.
      </p>

      <AppPanel>
        <div class="flex flex-wrap items-center gap-3">
          <span class="text-[11px] font-bold uppercase tracking-wide text-muted">Periode</span>
          <RadarPeriode v-model="p" />
        </div>
        <div
          v-if="opsiKat.length > 1"
          class="mt-3 flex flex-wrap gap-1.5"
        >
          <button
            type="button"
            class="rounded-full border px-3 py-1 text-sm font-medium"
            :class="!kat ? 'border-transparent bg-inverted text-inverted' : 'border-default'"
            @click="kat = ''"
          >
            Semua
          </button>
          <button
            v-for="k in opsiKat"
            :key="k"
            type="button"
            class="rounded-full px-3 py-1 text-sm font-medium ring-2"
            :class="[warna(k), kat === k ? 'ring-current' : 'ring-transparent']"
            @click="kat = kat === k ? '' : k"
          >
            {{ k }}
          </button>
        </div>
      </AppPanel>

      <div
        v-if="memuat"
        class="space-y-3"
      >
        <USkeleton
          v-for="i in 3"
          :key="i"
          class="h-24 rounded-panel"
        />
      </div>
      <AppPanel
        v-else-if="!perHari.length"
        title="Belum ada jadwal"
      >
        <p class="py-6 text-center text-sm text-muted">
          Tidak ada jadwal MC, DJ atau Band pada periode ini. Jadwal diisi di Event › Talent Schedule.
        </p>
      </AppPanel>
      <AppPanel
        v-for="[tgl, isi] in perHari"
        :key="tgl"
        :title="fTglP(tgl)"
        :count="isi.length"
      >
        <ul class="divide-y divide-default">
          <li
            v-for="h in isi"
            :key="h.id"
            class="flex flex-wrap items-center gap-3 py-3"
          >
            <span class="w-28 shrink-0 font-semibold tabular-nums text-highlighted">
              {{ h.mulai || '—' }}<template v-if="h.selesai"> – {{ h.selesai }}</template>
            </span>
            <span
              class="rounded-full px-2.5 py-0.5 text-sm font-semibold"
              :class="warna(h.kategori || 'Lainnya')"
            >{{ h.kategori || 'Lainnya' }}</span>
            <span class="min-w-0 flex-1 text-base font-medium">{{ h.talent || 'Talent belum diisi' }}</span>
            <AppStatus
              v-if="h.status"
              size="sm"
              :color="h.status === 'Done' ? 'success' : 'neutral'"
            >
              {{ h.status }}
            </AppStatus>
          </li>
        </ul>
      </AppPanel>
    </template>
  </AppPage>
</template>
