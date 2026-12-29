<!-- Promo & Voucher › Semua program: every kind in one list. `?q=` comes from the top-bar search. -->
<script setup lang="ts">
import type { PromoFase, PromoJenis, PromoProgram, PromoState } from '~/utils/promo-voucher'
import { FASE_PROMO, faseP, hariT, JENIS_PROMO, jamR, manfaatT, namaMitra, periodeT } from '~/utils/promo-voucher'

definePageMeta({ access: ['promo'] })

const route = useRoute()
const router = useRouter()
const kini = useKiniPromo()
const boleh = usePromoHak()

type Tab = 'semua' | 'jalan' | 'jadwal' | 'tunggu' | 'draft' | 'selesai'
const tab = computed<Tab>({
  get: () => (route.query.status as Tab) || 'semua',
  set: v => void router.replace({ query: { ...route.query, status: v === 'semua' ? undefined : v } }),
})
const jenis = ref<PromoJenis | 'semua'>('semua')
const q = computed({
  get: () => String(route.query.q ?? ''),
  set: v => void router.replace({ query: { ...route.query, q: v || undefined } }),
})

const cocok = (st: PromoState, p: PromoProgram) => {
  const k = q.value.trim().toLowerCase()
  if (!k) return true
  return [p.nama, p.kode, p.ringkas, p.kodeUmum, namaMitra(st, p.mitra), manfaatT(p), JENIS_PROMO[p.jenis].n, p.event.nama]
    .join(' ').toLowerCase().includes(k)
}
const URUT: Record<PromoFase, number> = { ajukan: 0, jalan: 1, habis: 2, jeda: 3, jadwal: 4, terbit: 4, draft: 5, berakhir: 6, stop: 7 }

function susun(st: PromoState) {
  const k = kini.value
  const a = st.program.filter(p => p.lihat && cocok(st, p))
  const grup: Record<Tab, PromoProgram[]> = {
    semua: a,
    jalan: a.filter(p => faseP(p, k) === 'jalan'),
    jadwal: a.filter(p => faseP(p, k) === 'jadwal'),
    tunggu: a.filter(p => p.status === 'ajukan' || p.revisi),
    draft: a.filter(p => p.status === 'draft'),
    selesai: a.filter(p => ['berakhir', 'habis', 'stop', 'jeda'].includes(faseP(p, k))),
  }
  const tabs = ([
    ['semua', 'Semua'], ['jalan', 'Berjalan'], ['jadwal', 'Akan datang'],
    ...(bisaPromo(st.saya, 'baca') ? [['tunggu', 'Menunggu'], ['draft', 'Draft']] : []),
    ['selesai', 'Selesai & berhenti'],
  ] as [Tab, string][]).map(([value, label]) => ({ value, label, jumlah: grup[value].length }))
  const list = (grup[tab.value] ?? a)
    .filter(p => jenis.value === 'semua' || p.jenis === jenis.value)
    .sort((x, y) => URUT[faseP(x, k)] - URUT[faseP(y, k)] || x.selesai.localeCompare(y.selesai))
  return { tabs, list }
}
const opsiJenis = [{ value: 'semua' as const, label: 'Semua jenis' }, ...Object.entries(JENIS_PROMO).map(([k, v]) => ({ value: k as PromoJenis, label: v.n }))]
const jadwalTeks = (p: PromoProgram) => `${hariT(p.syarat.hari)}${p.syarat.jam ? `, ${jamR(p)}` : ''}`
</script>

<template>
  <AppPage
    kicker="Program"
    title="Semua program"
    description="Promo, voucher, sponsor, partner, dan loyalty dalam satu daftar."
  >
    <template #actions>
      <UButton
        v-if="boleh('buat')"
        icon="i-lucide-plus"
        to="/promo/form"
      >
        Program baru
      </UButton>
    </template>

    <PromoMuat v-slot="{ st }">
      <AppSeg
        v-model="tab"
        class="mb-3"
        :options="susun(st).tabs"
      />
      <AppChips
        v-model="jenis"
        class="mb-3"
        :options="opsiJenis"
      />
      <UInput
        v-model="q"
        class="mb-4 w-full lg:max-w-sm"
        icon="i-lucide-search"
        placeholder="Cari promo, voucher, atau mitra…"
        aria-label="Cari program"
      />

      <p
        v-if="!susun(st).list.length"
        class="rounded-panel bg-default p-6 text-center text-muted shadow-panel"
      >
        Tidak ada program di pilihan ini.
      </p>
      <AppPanel
        v-else
        flush
      >
        <div class="hidden overflow-x-auto lg:block">
          <table class="w-full text-sm">
            <thead class="text-left text-xs text-muted">
              <tr class="border-b border-default">
                <th class="px-7 py-2.5 font-semibold">
                  Program
                </th>
                <th class="py-2.5 pe-3 font-semibold">
                  Manfaat
                </th>
                <th class="py-2.5 pe-3 font-semibold">
                  Periode
                </th>
                <th class="w-44 py-2.5 pe-3 font-semibold">
                  Pemakaian
                </th>
                <th class="py-2.5 pe-7 font-semibold">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="p in susun(st).list"
                :key="p.id"
                class="cursor-pointer border-b border-default align-top hover:bg-muted"
                @click="router.push(`/promo/program/${p.id}`)"
              >
                <td class="px-7 py-3">
                  <NuxtLink
                    :to="`/promo/program/${p.id}`"
                    class="font-bold text-highlighted hover:underline"
                    @click.stop
                  >
                    {{ p.nama }}
                  </NuxtLink>
                  <span class="block text-xs text-muted">{{ p.kode }} · {{ JENIS_PROMO[p.jenis].n }}{{ namaMitra(st, p.mitra) ? ` · ${namaMitra(st, p.mitra)}` : '' }}</span>
                </td>
                <td class="py-3 pe-3">
                  {{ manfaatT(p) }}
                </td>
                <td class="py-3 pe-3">
                  {{ p.mulai ? periodeT(p) : 'Belum diisi' }}
                  <span class="block text-xs text-muted">{{ jadwalTeks(p) }}</span>
                </td>
                <td class="py-3 pe-3">
                  <PromoKuota
                    :p="p"
                    :ingat="st.set.ingatKuota"
                  />
                </td>
                <td class="py-3 pe-7">
                  <AppStatus
                    :color="FASE_PROMO[faseP(p, kini)].color"
                    :icon="FASE_PROMO[faseP(p, kini)].i"
                    size="sm"
                  >
                    {{ FASE_PROMO[faseP(p, kini)].n }}
                  </AppStatus>
                  <AppStatus
                    v-if="p.revisi"
                    color="info"
                    icon="i-lucide-pencil"
                    size="sm"
                    class="ms-1"
                  >
                    Ada revisi
                  </AppStatus>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ul class="divide-y divide-default lg:hidden">
          <li
            v-for="p in susun(st).list"
            :key="p.id"
          >
            <NuxtLink
              :to="`/promo/program/${p.id}`"
              class="block px-5 py-3.5"
            >
              <div class="flex items-start justify-between gap-2">
                <b class="min-w-0 text-highlighted">{{ p.nama }}</b>
                <AppStatus
                  :color="FASE_PROMO[faseP(p, kini)].color"
                  :icon="FASE_PROMO[faseP(p, kini)].i"
                  size="sm"
                >
                  {{ FASE_PROMO[faseP(p, kini)].n }}
                </AppStatus>
              </div>
              <p class="text-sm text-highlighted">
                {{ manfaatT(p) }}
              </p>
              <p class="mb-1.5 text-xs text-muted">
                {{ p.kode }} · {{ p.mulai ? periodeT(p) : 'Periode belum diisi' }}{{ p.revisi ? ' · ada revisi' : '' }}
              </p>
              <PromoKuota
                :p="p"
                :ingat="st.set.ingatKuota"
              />
            </NuxtLink>
          </li>
        </ul>
      </AppPanel>
    </PromoMuat>
  </AppPage>
</template>
