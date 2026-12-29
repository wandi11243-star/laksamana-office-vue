<!-- Promo & Voucher › Briefing saya: new or changed programs for my divisions; read, then confirm. -->
<script setup lang="ts">
import type { PromoProgram, PromoState } from '~/utils/promo-voucher'
import { belumBaca, DIVISI_PROMO, divisiKu, FASE_PROMO, faseP, instrP, JENIS_PROMO, manfaatT, snk, sudahBaca, wajibBaca, waktuPromo } from '~/utils/promo-voucher'

definePageMeta({ access: ['promo'] })

const kini = useKiniPromo()
const { sibuk, kirim } = usePromoKirim()

const sudah = (st: PromoState) => st.program.filter(p => wajibBaca(p, st.saya, kini.value) && sudahBaca(st, p, st.saya.key))
const konfirmasi = (p: PromoProgram) => kirim(() => useApi()(`/promo/program/${p.id}/baca`, { method: 'POST' }), 'Tercatat, terima kasih.')
const langkah = (t: string) => t.split('\n').filter(x => x.trim())
const kelompok = (st: PromoState) => [
  { key: 'belum', judul: '', list: belumBaca(st, kini.value) },
  { key: 'sudah', judul: 'Sudah dikonfirmasi', list: sudah(st) },
]
</script>

<template>
  <AppPage
    kicker="Briefing"
    title="Briefing saya"
    description="Program baru atau yang berubah untuk divisimu. Baca, lalu konfirmasi supaya tim tahu kamu siap."
  >
    <PromoMuat v-slot="{ st }">
      <template
        v-for="g in kelompok(st)"
        :key="g.key"
      >
        <AppSectionTitle
          v-if="g.judul && g.list.length"
          :title="g.judul"
        />
        <p
          v-if="g.key === 'belum' && !g.list.length"
          class="mb-6 rounded-panel bg-default p-6 text-center text-muted shadow-panel"
        >
          Semua program untuk divisimu sudah kamu baca.
        </p>
        <AppPanel
          v-for="p in g.list"
          :key="p.id"
        >
          <div class="mb-2 flex flex-wrap items-center gap-1.5">
            <AppStatus
              :icon="JENIS_PROMO[p.jenis].i"
              size="sm"
            >
              {{ JENIS_PROMO[p.jenis].n }}
            </AppStatus>
            <AppStatus
              :color="FASE_PROMO[faseP(p, kini)].color"
              :icon="FASE_PROMO[faseP(p, kini)].i"
              size="sm"
            >
              {{ FASE_PROMO[faseP(p, kini)].n }}
            </AppStatus>
            <AppStatus
              v-if="g.key === 'belum' && st.baca[`${p.id}:${st.saya.key}`]"
              color="warning"
              icon="i-lucide-refresh-cw"
              size="sm"
            >
              Ada perubahan, baca ulang
            </AppStatus>
            <span class="ms-auto text-xs text-muted">{{ p.kode }} · versi {{ p.versi }}</span>
          </div>
          <h3 class="normal-case font-display text-xl font-extrabold text-highlighted">
            {{ p.nama }}
          </h3>
          <p class="mt-1 font-semibold text-highlighted">
            {{ manfaatT(p) }}{{ p.kodeMode === 'umum' ? ` · kode ${p.kodeUmum}` : '' }}
          </p>
          <p
            v-if="g.key === 'belum' && p.ubah && st.baca[`${p.id}:${st.saya.key}`]"
            class="mt-2 rounded-field bg-warning/10 p-3 text-sm"
          >
            <b>Yang berubah:</b> {{ p.ubah }}
          </p>
          <div class="mt-4 grid gap-4 md:grid-cols-2">
            <div
              v-for="d in divisiKu(p, st.saya)"
              :key="d"
              class="rounded-field bg-muted p-3"
            >
              <h4 class="mb-2 font-bold text-gold-deep">
                Tugas {{ DIVISI_PROMO[d] }}
              </h4>
              <ol class="list-decimal space-y-1 ps-5 text-sm">
                <li
                  v-for="x in langkah(instrP(p, d))"
                  :key="x"
                >
                  {{ x }}
                </li>
              </ol>
            </div>
            <div>
              <h4 class="mb-2 font-bold text-highlighted">
                Syarat dan ketentuan
              </h4>
              <ul class="list-disc space-y-1 ps-5 text-sm text-muted">
                <li
                  v-for="x in snk(p)"
                  :key="x"
                >
                  {{ x }}
                </li>
              </ul>
            </div>
          </div>
          <UButton
            v-if="g.key === 'belum'"
            class="mt-4 min-h-11"
            icon="i-lucide-check"
            :loading="sibuk"
            @click="konfirmasi(p)"
          >
            Saya sudah paham
          </UButton>
          <p
            v-else
            class="mt-3 text-sm text-muted"
          >
            Kamu konfirmasi {{ waktuPromo(st.baca[`${p.id}:${st.saya.key}`]?.w ?? '') }}
          </p>
        </AppPanel>
      </template>
    </PromoMuat>
  </AppPage>
</template>
