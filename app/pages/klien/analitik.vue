<!--
  Database Klien › Analitik (owner, 25 Dec 2026, from the owner's CRM file): where clients come from, what they
  spend on, who comes back, and who is worth developing (the potential score, each point with its reason). The
  period steers everything except the monthly chart (always 12 months) and the potential score (always today).
  Rules: utils/klien-analitik.ts.
  28 Dec 2026 (user: "harus scroll ke bawah dulu"): the page was six screens. Now the dashboard pattern of
  DESIGN.md: numbers, then the monthly chart (8 columns) beside the four potential groups (4 columns; first on a
  phone); every list shows its first 5. The people behind a group or behind "Belanja terbesar" open in Analisa
  klien, already filtered, so the full lists live in one place. The period is "12 bulan terakhir", a chosen year
  (the chart then shows its January to December) or all time; the cards say how much each number moved against
  the span before (utils/klien-periode.ts).
-->
<script setup lang="ts">
import type { BarisKlien } from '~/components/KlienDaftar.vue'
import type { KuadranMkt } from '~/utils/klien-analitik'
import { KUADRAN_MKT, analitikKlienMkt, bacaPotensiMkt, perBulanMkt, potensiSemuaMkt } from '~/utils/klien-analitik'
import { eventFinance } from '~/utils/marketing-uang'
import { tglMkt } from '~/utils/marketing'
import { URUT_POTENSI_ANALISA } from '~/utils/klien-analisa'
import type { EventMkt } from '~/utils/marketing'
import { hariIni, rupiah } from '~/utils/format'
import { bulanPeriodeMkt, pembandingKlienMkt, perubahanMkt, rentangKlienMkt, tahunAdaMkt, tahunPeriodeMkt } from '~/utils/klien-periode'

definePageMeta({ access: ['marketing'] })

const { data: st, error } = useStateMkt()
const { canView } = useAksesMkt()
const hari = hariIni()
const kartu = useTemplateRef<{ lihat: (id: string) => void }>('kartu')
const nilai = (e: EventMkt) => eventFinance(e, st.value.settings).grand

const periode = ref('12')
const tahun = computed(() => tahunAdaMkt(st.value.clients, st.value.events, hari))
const rentang = computed(() => rentangKlienMkt(periode.value, hari))
const a = computed(() => analitikKlienMkt(st.value.clients, st.value.events, st.value.followups, nilai, rentang.value.dari, rentang.value.sampai))
// A chosen year shows its own January to December; otherwise the last 12 months.
const bulan = computed(() => perBulanMkt(st.value.clients, st.value.events, nilai, tahunPeriodeMkt(periode.value) ? `${periode.value}-12-31` : hari))
const ketBulan = computed(() => {
  if (tahunPeriodeMkt(periode.value)) return `Jan–Des ${periode.value}`
  const n = bulanPeriodeMkt(periode.value)
  return n && n < 12 ? `12 bulan terakhir; yang emas masuk ${n} bulan terakhir` : '12 bulan terakhir'
})
/** Grey out the chart's months before a shorter "last N months" period. */
const dariGrafik = computed(() => (bulanPeriodeMkt(periode.value) ? rentang.value.dari : ''))

// ---- against the span before ----
const pembanding = computed(() => pembandingKlienMkt(periode.value, hari))
const lalu = computed(() => (pembanding.value ? analitikKlienMkt(st.value.clients, st.value.events, st.value.followups, nilai, pembanding.value.dari, pembanding.value.sampai) : null))
const rata = (x: { nilai: number, event: number }) => (x.event ? Math.round(x.nilai / x.event) : 0)
/** The card's badge: "+18%" green up, "-12%" red down, "0%" grey; nothing to compare with = no badge. */
function lencana(kini: number, sebelum: number | undefined) {
  const p = sebelum === undefined ? null : perubahanMkt(kini, sebelum)
  if (p === null) return {}
  return {
    badge: `${p > 0 ? '+' : ''}${p}%`,
    badgeTone: (p > 0 ? 'success' : p < 0 ? 'error' : 'neutral') as 'success' | 'error' | 'neutral',
    badgeIcon: p > 0 ? 'i-lucide-trending-up' : p < 0 ? 'i-lucide-trending-down' : 'i-lucide-minus',
  }
}
const banding = (n: number, maks: number) => (maks ? Math.round((n / maks) * 100) : 0)
const maksJenis = computed(() => Math.max(0, ...a.value.jenis.map(j => j.nilai)))
const maksSumber = computed(() => Math.max(0, ...a.value.sumber.map(s => s.klien)))
// Each list shows its first LIMA; the rest is one tap away (Analisa klien, or "Tampilkan semua" in place).
const LIMA = 5
const buka = reactive({ jenis: false, sumber: false, lost: false })
const jenis = computed(() => (buka.jenis ? a.value.jenis : a.value.jenis.slice(0, LIMA)))
const sumber = computed(() => (buka.sumber ? a.value.sumber : a.value.sumber.slice(0, LIMA)))
const teratas = computed<BarisKlien[]>(() => a.value.teratas.slice(0, LIMA).map(x => ({ c: x.c, ket: [`${x.event} event selesai`], angka: rupiah(x.nilai) })))
const lost = computed<BarisKlien[]>(() => {
  // One row per client: the latest of theirs.
  const sudah = new Set<string>()
  return a.value.lost.filter(x => !sudah.has(x.c.id) && sudah.add(x.c.id))
    .map(x => ({ c: x.c, ket: [`${x.acara} · ${tglMkt(x.tgl)}`, x.catatan || 'Tanpa catatan'] }))
})
const lostTampil = computed(() => (buka.lost ? lost.value : lost.value.slice(0, LIMA)))

// ---- potential ----
const setelan = computed(() => bacaPotensiMkt(st.value.settings.potensiKlien))
const potensi = computed(() => potensiSemuaMkt(st.value.clients, st.value.events, setelan.value, nilai, hari))
const jumlahKuadran = (k: KuadranMkt) => potensi.value.daftar.filter(x => x.kuadran === k).length
</script>

<template>
  <AppPage
    title="Analitik"
    description="Dari mana klien datang, apa yang dibeli, dan siapa yang layak dikembangkan."
  >
    <MarketingGerbang
      layar="crm"
      tetap
    >
      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :title="`Gagal memuat data Marketing: ${apiErrorMessage(error)}`"
        class="mb-5"
      />
      <template v-else>
        <div class="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <KlienPeriode
            v-model="periode"
            :tahun="tahun"
          />
          <p
            v-if="pembanding"
            class="text-xs text-muted"
          >
            Persen di kartu dibanding {{ pembanding.label }}.
          </p>
        </div>
        <AppStatGrid
          :count="4"
          ringkas
        >
          <AppStat
            label="Omset event selesai"
            :value="rupiah(a.nilai)"
            icon="i-lucide-wallet"
            tone="success"
            :sub="`${a.event} event`"
            v-bind="lencana(a.nilai, lalu?.nilai)"
          />
          <AppStat
            label="Klien yang event"
            :value="a.klienEvent"
            icon="i-lucide-users"
            sub="pada periode ini"
            v-bind="lencana(a.klienEvent, lalu?.klienEvent)"
          />
          <AppStat
            label="Rata-rata per event"
            :value="a.event ? rupiah(rata(a)) : '—'"
            icon="i-lucide-calculator"
            tone="info"
            v-bind="lencana(rata(a), lalu?.event ? rata(lalu) : undefined)"
          />
          <AppStat
            label="Klien kembali"
            :value="a.pernah ? `${Math.round((a.berulang / a.pernah) * 100)}%` : '—'"
            icon="i-lucide-repeat"
            tone="gold"
            :sub="`${a.berulang} dari ${a.pernah} klien, semua waktu`"
          />
        </AppStatGrid>

        <!-- The chart (8 columns) beside the potential groups (4): DESIGN.md › Pola dasbor. On a phone the groups
          come first, since they lead to people to contact. -->
        <div class="grid gap-x-6 lg:grid-cols-12">
          <AppPanel
            title="Per bulan"
            :description="`Omset event selesai, ${ketBulan}.`"
            class="order-2 lg:order-1 lg:col-span-8"
          >
            <KlienGrafikBulan
              :bulan="bulan"
              :dari="dariGrafik"
            />
          </AppPanel>
          <AppPanel
            title="Potensi klien"
            description="Tekan kelompoknya untuk melihat orangnya."
            class="order-1 lg:order-2 lg:col-span-4"
          >
            <div
              class="grid grid-cols-2 gap-3"
              role="list"
              aria-label="Kelompok potensi"
            >
              <NuxtLink
                v-for="k in URUT_POTENSI_ANALISA"
                :key="k"
                role="listitem"
                :to="{ path: '/klien/analisa', query: { potensi: k } }"
                class="group flex flex-col rounded-xl border border-default bg-muted p-3 transition-colors hover:border-primary hover:bg-gold-soft focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              >
                <span class="flex items-start justify-between gap-2">
                  <b class="num text-2xl text-highlighted">{{ jumlahKuadran(k) }}</b>
                  <UIcon
                    name="i-lucide-chevron-right"
                    class="mt-1 size-4 text-muted group-hover:text-gold-deep"
                  />
                </span>
                <b class="block text-highlighted">{{ KUADRAN_MKT[k].label }}</b>
                <span class="block text-xs text-muted">{{ KUADRAN_MKT[k].ket }}</span>
              </NuxtLink>
            </div>
            <p class="mt-3 text-xs text-muted">
              Belanja tinggi = {{ setelan.persenTinggi }}% teratas dalam 12 bulan{{ potensi.batas ? `, mulai ${rupiah(potensi.batas)}` : ' (belum ada belanja)' }}. Potensi tinggi = skor {{ setelan.ambang }} ke atas.
              <NuxtLink
                v-if="canView('settings')"
                to="/klien/pengaturan"
                class="font-semibold text-primary underline"
              >Ubah poinnya</NuxtLink>
            </p>
          </AppPanel>
        </div>

        <div class="grid gap-x-6 lg:grid-cols-2">
          <AppPanel
            title="Jenis event"
            description="Omset pada periode ini."
          >
            <p
              v-if="!a.jenis.length"
              class="text-sm text-muted"
            >
              Belum ada event selesai pada periode ini.
            </p>
            <AppBar
              v-for="j in jenis"
              :key="j.label"
              :label="j.label"
              :value="rupiah(j.nilai)"
              :persen="banding(j.nilai, maksJenis)"
              :ket="`${j.event} event`"
            />
            <UButton
              v-if="a.jenis.length > LIMA"
              :label="buka.jenis ? 'Tampilkan 5 teratas' : `Tampilkan semua (${a.jenis.length})`"
              :icon="buka.jenis ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
              color="neutral"
              variant="link"
              size="sm"
              class="-ml-2 normal-case"
              @click="buka.jenis = !buka.jenis"
            />
          </AppPanel>
          <AppPanel
            title="Asal klien"
            description="Klien yang diinput pada periode ini, dan yang sampai event."
          >
            <p
              v-if="!a.sumber.length"
              class="text-sm text-muted"
            >
              Belum ada klien baru pada periode ini.
            </p>
            <AppBar
              v-for="x in sumber"
              :key="x.sumber"
              :label="x.sumber"
              :value="`${x.klien} klien`"
              :persen="banding(x.klien, maksSumber)"
              :ket="`${x.pernahEvent} pernah event${x.nilai ? ` · ${rupiah(x.nilai)}` : ''}`"
            />
            <UButton
              v-if="a.sumber.length > LIMA"
              :label="buka.sumber ? 'Tampilkan 5 teratas' : `Tampilkan semua (${a.sumber.length})`"
              :icon="buka.sumber ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
              color="neutral"
              variant="link"
              size="sm"
              class="-ml-2 normal-case"
              @click="buka.sumber = !buka.sumber"
            />
          </AppPanel>
        </div>

        <div class="grid gap-x-6 lg:grid-cols-2">
          <AppPanel
            title="Belanja terbesar"
            description="5 klien teratas pada periode ini."
          >
            <template
              v-if="a.teratas.length"
              #actions
            >
              <UButton
                label="Lihat semua"
                trailing-icon="i-lucide-arrow-right"
                color="neutral"
                variant="outline"
                size="sm"
                :to="{ path: '/klien/analisa', query: { periode, urut: 'nilai' } }"
              />
            </template>
            <KlienDaftar
              :baris="teratas"
              kosong="Belum ada event selesai pada periode ini."
              @lihat="(id) => kartu?.lihat(id)"
            />
          </AppPanel>
          <AppPanel
            title="Yang tidak jadi"
            description="Peluang Lost pada periode ini dan catatan follow up-nya."
          >
            <KlienDaftar
              :baris="lostTampil"
              kosong="Tidak ada peluang Lost pada periode ini."
              @lihat="(id) => kartu?.lihat(id)"
            />
            <UButton
              v-if="lost.length > LIMA"
              :label="buka.lost ? 'Tampilkan 5 terbaru' : `Tampilkan semua (${lost.length})`"
              :icon="buka.lost ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
              color="neutral"
              variant="link"
              size="sm"
              class="-ml-2 mt-2 normal-case"
              @click="buka.lost = !buka.lost"
            />
          </AppPanel>
        </div>
      </template>
    </MarketingGerbang>

    <KlienKartu ref="kartu" />
  </AppPage>
</template>
