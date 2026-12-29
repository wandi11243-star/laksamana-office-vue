<!--
  Promo & Voucher › Mitra & sponsor: who we sponsor or work with, what we give and what we got back. `?id=` is
  one partner.
-->
<script setup lang="ts">
import type { PromoMitra, PromoState } from '~/utils/promo-voucher'
import { FASE_PROMO, faseP, periodeT } from '~/utils/promo-voucher'

definePageMeta({ access: ['promo'] })

const route = useRoute()
const kini = useKiniPromo()
const boleh = usePromoHak()
const { sibuk, kirim } = usePromoKirim()
const id = computed(() => String(route.query.id ?? ''))
const q = ref('')

function rekap(st: PromoState, m: PromoMitra) {
  const program = st.program.filter(p => p.mitra === m.id)
  const jumlah = (f: (p: typeof program[number]) => number) => program.reduce((a, p) => a + f(p), 0)
  const bagi = jumlah(p => p.voucher.bagi + p.voucher.pakai)
  const balik = program.flatMap(p => p.balik.map(b => ({ ...b, program: p.id })))
  return {
    m,
    program,
    pakai: jumlah(p => p.hitung.n),
    nilai: jumlah(p => p.hitung.potong + p.hitung.hpp),
    omzet: jumlah(p => p.hitung.omzet),
    bagi,
    kembali: jumlah(p => p.voucher.pakai),
    balik,
    diterima: balik.filter(b => b.ok).length,
    jalan: program.filter(p => faseP(p, kini.value) === 'jalan').length,
  }
}
const daftar = (st: PromoState) => st.mitra
  .filter(m => !q.value.trim() || `${m.nama} ${m.tipe}`.toLowerCase().includes(q.value.trim().toLowerCase()))
  .map(m => rekap(st, m))
const satu = (st: PromoState) => {
  const m = st.mitra.find(x => x.id === id.value)
  return m ? rekap(st, m) : null
}
const tandai = (program: string, imbalan: string, ok: boolean) => kirim(
  () => useApi()(`/promo/program/${program}/imbalan/${imbalan}`, { method: 'PATCH', body: { ok } }),
  ok ? 'Ditandai sudah diterima.' : 'Tanda dilepas.',
)

const formBuka = ref(false)
const diubah = shallowRef<PromoMitra | null>(null)
function form(m: PromoMitra | null) {
  diubah.value = m
  formBuka.value = true
}
</script>

<template>
  <AppPage
    kicker="Kolaborasi"
    title="Mitra & sponsor"
    description="Siapa saja yang kita sponsori atau ajak kerja sama, berapa yang kita beri, dan apa yang sudah kita terima."
    :back="id ? { label: 'Semua mitra', to: '/promo/mitra' } : undefined"
  >
    <template #actions>
      <UButton
        v-if="boleh('buat') && !id"
        icon="i-lucide-plus"
        @click="form(null)"
      >
        Mitra baru
      </UButton>
    </template>

    <PromoMuat v-slot="{ st }">
      <template v-if="id">
        <p
          v-if="!satu(st)"
          class="rounded-panel bg-default p-6 text-center text-muted shadow-panel"
        >
          Mitra tidak ditemukan.
        </p>
        <template
          v-for="r in (satu(st) ? [satu(st)!] : [])"
          :key="r.m.id"
        >
          <div class="mb-4 flex flex-wrap items-center gap-3">
            <div class="min-w-0 flex-1">
              <h2 class="normal-case font-display text-xl font-extrabold text-highlighted">
                {{ r.m.nama }}
              </h2>
              <p class="text-sm text-muted">
                {{ r.m.tipe }}{{ r.m.catatan ? ` · ${r.m.catatan}` : '' }}
              </p>
            </div>
            <UButton
              v-if="boleh('buat')"
              color="neutral"
              variant="outline"
              icon="i-lucide-pencil"
              @click="form(r.m)"
            >
              Ubah
            </UButton>
          </div>
          <AppStatGrid ringkas>
            <AppStat
              label="Pemakaian"
              icon="i-lucide-scan-line"
              :value="r.pakai"
              :sub="`${r.program.length} program`"
            />
            <AppStat
              label="Voucher kembali"
              icon="i-lucide-ticket"
              tone="info"
              :value="r.bagi ? `${Math.round(r.kembali / r.bagi * 100)}%` : '—'"
              :sub="r.bagi ? `${r.kembali} dari ${r.bagi} yang dibagikan` : 'tidak memakai voucher unik'"
            />
            <AppStat
              v-if="boleh('biaya')"
              label="Nilai yang kita beri"
              icon="i-lucide-banknote"
              :value="rupiah(r.nilai)"
              :sub="`omzet bill ${rupiah(r.omzet)}`"
            />
            <AppStat
              label="Imbalan diterima"
              icon="i-lucide-check"
              tone="success"
              :value="r.balik.length ? `${r.diterima}/${r.balik.length}` : '—'"
              sub="janji mitra ke kita"
            />
          </AppStatGrid>
          <div class="grid gap-4 lg:grid-cols-2 lg:items-start">
            <AppPanel
              title="Program bersama"
              icon="i-lucide-tag"
            >
              <p
                v-if="!r.program.length"
                class="text-sm text-muted"
              >
                Belum ada program.
              </p>
              <ul class="divide-y divide-default">
                <li
                  v-for="p in r.program"
                  :key="p.id"
                  class="py-2.5"
                >
                  <div class="flex items-start justify-between gap-2">
                    <NuxtLink
                      :to="`/promo/program/${p.id}`"
                      class="min-w-0 font-semibold text-highlighted hover:underline"
                    >
                      {{ p.nama }}
                    </NuxtLink>
                    <AppStatus
                      :color="FASE_PROMO[faseP(p, kini)].color"
                      :icon="FASE_PROMO[faseP(p, kini)].i"
                      size="sm"
                    >
                      {{ FASE_PROMO[faseP(p, kini)].n }}
                    </AppStatus>
                  </div>
                  <p class="mb-1.5 text-xs text-muted">
                    {{ p.mulai ? periodeT(p) : '' }}
                  </p>
                  <PromoKuota :p="p" />
                </li>
              </ul>
            </AppPanel>
            <AppPanel
              title="Imbalan dari mitra"
              icon="i-lucide-list-checks"
            >
              <p
                v-if="!r.balik.length"
                class="text-sm text-muted"
              >
                Belum ada imbalan yang dicatat.
              </p>
              <UCheckbox
                v-for="b in r.balik"
                :key="b.id"
                class="py-1"
                :label="b.t"
                :model-value="b.ok"
                :disabled="!boleh('buat') || sibuk"
                @update:model-value="v => tandai(b.program, b.id!, v === true)"
              />
              <template v-if="r.m.pic || r.m.hp">
                <h4 class="mt-4 mb-1 font-bold text-highlighted">
                  Kontak
                </h4>
                <p class="text-sm">
                  {{ r.m.pic }}<br v-if="r.m.pic && r.m.hp">{{ r.m.hp }}
                </p>
              </template>
            </AppPanel>
          </div>
        </template>
      </template>

      <template v-else>
        <UInput
          v-model="q"
          class="mb-4 w-full lg:max-w-sm"
          icon="i-lucide-search"
          placeholder="Cari mitra…"
          aria-label="Cari mitra"
        />
        <p
          v-if="!daftar(st).length"
          class="rounded-panel bg-default p-6 text-center text-muted shadow-panel"
        >
          Belum ada mitra.
        </p>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <NuxtLink
            v-for="r in daftar(st)"
            :key="r.m.id"
            :to="{ query: { id: r.m.id } }"
            class="rounded-panel bg-default p-5 shadow-panel transition-shadow hover:ring-1 hover:ring-gold focus-visible:outline-2 focus-visible:outline-primary"
          >
            <div class="mb-2 flex flex-wrap gap-1.5">
              <AppStatus size="sm">
                {{ r.m.tipe }}
              </AppStatus>
              <AppStatus
                v-if="r.jalan"
                color="success"
                icon="i-lucide-check"
                size="sm"
              >
                {{ r.jalan }} berjalan
              </AppStatus>
            </div>
            <h3 class="normal-case font-display text-lg font-bold text-highlighted">
              {{ r.m.nama }}
            </h3>
            <dl class="mt-2 grid gap-1 text-sm">
              <div class="flex justify-between gap-2">
                <dt class="text-muted">
                  Dipakai
                </dt>
                <dd class="font-semibold num">
                  {{ r.pakai }}
                </dd>
              </div>
              <div
                v-if="boleh('biaya')"
                class="flex justify-between gap-2"
              >
                <dt class="text-muted">
                  Nilai diberi
                </dt>
                <dd class="font-semibold num">
                  {{ rupiah(r.nilai) }}
                </dd>
              </div>
              <div class="flex justify-between gap-2">
                <dt class="text-muted">
                  Imbalan
                </dt>
                <dd class="font-semibold num">
                  {{ r.balik.length ? `${r.diterima} dari ${r.balik.length}` : '—' }}
                </dd>
              </div>
            </dl>
          </NuxtLink>
        </div>
      </template>
    </PromoMuat>

    <PromoMitraForm
      v-model:open="formBuka"
      :mitra="diubah"
    />
  </AppPage>
</template>
