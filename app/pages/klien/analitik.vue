<!--
  Database Klien › Analitik (owner, 25 Dec 2026, from the owner's CRM file): where clients come from, what they
  spend on, who comes back, and who is worth developing (the potential score, each point with its reason). The
  period steers everything except the monthly chart (always 12 months) and the potential score (always today).
  Rules: utils/klien-analitik.ts.
-->
<script setup lang="ts">
import type { BarisKlien } from '~/components/KlienDaftar.vue'
import type { KuadranMkt } from '~/utils/klien-analitik'
import { KUADRAN_MKT, analitikKlienMkt, bacaPotensiMkt, perBulanMkt, potensiSemuaMkt } from '~/utils/klien-analitik'
import { eventFinance } from '~/utils/marketing-uang'
import { tglMkt } from '~/utils/marketing'
import type { EventMkt } from '~/utils/marketing'
import { BLN, hariIni, rupiah, tambahHari } from '~/utils/format'

definePageMeta({ access: ['marketing'] })

const { data: st, error } = useStateMkt()
const { canView } = useAksesMkt()
const hari = hariIni()
const kartu = useTemplateRef<{ lihat: (id: string) => void }>('kartu')
const nilai = (e: EventMkt) => eventFinance(e, st.value.settings).grand

type Periode = '12' | 'th' | 'semua'
const periode = ref<Periode>('12')
const dari = computed(() => (periode.value === 'semua' ? '' : periode.value === 'th' ? `${hari.slice(0, 4)}-01-01` : tambahHari(hari, -365)))
const a = computed(() => analitikKlienMkt(st.value.clients, st.value.events, st.value.followups, nilai, dari.value, hari))
const bulan = computed(() => perBulanMkt(st.value.clients, st.value.events, nilai, hari))
const namaBulan = (b: string) => `${BLN[Number(b.slice(5, 7)) - 1]} ${b.slice(0, 4)}`
const banding = (n: number, maks: number) => (maks ? Math.round((n / maks) * 100) : 0)
const maksBulan = computed(() => Math.max(0, ...bulan.value.map(b => b.nilai)))
const maksJenis = computed(() => Math.max(0, ...a.value.jenis.map(j => j.nilai)))
const maksSumber = computed(() => Math.max(0, ...a.value.sumber.map(s => s.klien)))
const teratas = computed<BarisKlien[]>(() => a.value.teratas.map(x => ({ c: x.c, ket: [`${x.event} event selesai`], angka: rupiah(x.nilai) })))
const lost = computed<BarisKlien[]>(() => {
  // One row per client: the latest of theirs.
  const sudah = new Set<string>()
  return a.value.lost.filter(x => !sudah.has(x.c.id) && sudah.add(x.c.id))
    .map(x => ({ c: x.c, ket: [`${x.acara} · ${tglMkt(x.tgl)}`, x.catatan || 'Tanpa catatan'] }))
})

// ---- potential ----
const setelan = computed(() => bacaPotensiMkt(st.value.settings.potensiKlien))
const potensi = computed(() => potensiSemuaMkt(st.value.clients, st.value.events, setelan.value, nilai, hari))
const kuadran = ref<KuadranMkt>('kembangkan')
const URUT_KUADRAN: KuadranMkt[] = ['kembangkan', 'jaga', 'hargai', 'rawat']
const jumlahKuadran = (k: KuadranMkt) => potensi.value.daftar.filter(x => x.kuadran === k).length
const barisKuadran = computed<BarisKlien[]>(() => potensi.value.daftar.filter(x => x.kuadran === kuadran.value).map(x => ({
  c: x.c,
  ket: [x.alasan.join(' · ') || 'Belum ada tanda potensi'],
  angka: `Skor ${x.skor}`,
  angkaKet: x.nilai12 ? `${rupiah(x.nilai12)} / 12 bulan` : undefined,
})))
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
        <div class="mb-4">
          <AppSeg
            v-model="periode"
            :options="[
              { value: '12', label: '12 bulan' },
              { value: 'th', label: 'Tahun ini' },
              { value: 'semua', label: 'Semua' },
            ]"
            aria-label="Periode"
          />
        </div>
        <AppStatGrid :count="4">
          <AppStat
            label="Omset event selesai"
            :value="rupiah(a.nilai)"
            icon="i-lucide-wallet"
            tone="success"
            :sub="`${a.event} event`"
          />
          <AppStat
            label="Klien yang event"
            :value="a.klienEvent"
            icon="i-lucide-users"
            sub="pada periode ini"
          />
          <AppStat
            label="Rata-rata per event"
            :value="a.event ? rupiah(Math.round(a.nilai / a.event)) : '—'"
            icon="i-lucide-calculator"
            tone="info"
          />
          <AppStat
            label="Klien kembali"
            :value="a.pernah ? `${Math.round((a.berulang / a.pernah) * 100)}%` : '—'"
            icon="i-lucide-repeat"
            tone="gold"
            :sub="`${a.berulang} dari ${a.pernah} klien, semua waktu`"
          />
        </AppStatGrid>

        <div class="grid gap-x-6 lg:grid-cols-2">
          <AppPanel
            title="Per bulan"
            description="Omset event selesai, 12 bulan terakhir."
          >
            <AppBar
              v-for="b in bulan"
              :key="b.bulan"
              :label="namaBulan(b.bulan)"
              :value="rupiah(b.nilai)"
              :persen="banding(b.nilai, maksBulan)"
              :ket="`${b.event} event · ${b.klienBaru} klien baru`"
            />
          </AppPanel>
          <div>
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
                v-for="j in a.jenis"
                :key="j.label"
                :label="j.label"
                :value="rupiah(j.nilai)"
                :persen="banding(j.nilai, maksJenis)"
                :ket="`${j.event} event`"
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
                v-for="s in a.sumber"
                :key="s.sumber"
                :label="s.sumber"
                :value="`${s.klien} klien`"
                :persen="banding(s.klien, maksSumber)"
                :ket="`${s.pernahEvent} pernah event${s.nilai ? ` · ${rupiah(s.nilai)}` : ''}`"
              />
            </AppPanel>
          </div>
        </div>

        <AppPanel
          title="Nilai klien dan potensinya"
          description="Pilih kelompok untuk melihat orangnya."
        >
          <div
            class="grid grid-cols-2 gap-3 lg:grid-cols-4"
            role="group"
            aria-label="Kelompok potensi"
          >
            <button
              v-for="k in URUT_KUADRAN"
              :key="k"
              type="button"
              :aria-pressed="kuadran === k"
              class="rounded-xl border p-3 text-left"
              :class="kuadran === k ? 'border-primary bg-gold-soft' : 'border-default bg-muted'"
              @click="kuadran = k"
            >
              <b class="num block text-2xl text-highlighted">{{ jumlahKuadran(k) }}</b>
              <b class="block text-highlighted">{{ KUADRAN_MKT[k].label }}</b>
              <span class="block text-xs text-muted">{{ KUADRAN_MKT[k].ket }}</span>
            </button>
          </div>
          <p class="my-3 text-xs text-muted">
            Belanja tinggi = {{ setelan.persenTinggi }}% teratas dalam 12 bulan{{ potensi.batas ? `, mulai ${rupiah(potensi.batas)}` : ' (belum ada belanja)' }}. Potensi tinggi = skor {{ setelan.ambang }} ke atas, dari perusahaan, rombongan, makin seringnya event, ragam jenis, dan izin promo.
            <NuxtLink
              v-if="canView('settings')"
              to="/klien/pengaturan"
              class="font-semibold text-primary underline"
            >Ubah poinnya</NuxtLink>
          </p>
          <KlienDaftar
            :baris="barisKuadran"
            kosong="Belum ada klien di kelompok ini."
            @lihat="(id) => kartu?.lihat(id)"
          />
        </AppPanel>

        <div class="grid gap-x-6 lg:grid-cols-2">
          <AppPanel title="Belanja terbesar">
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
              :baris="lost"
              kosong="Tidak ada peluang Lost pada periode ini."
              @lihat="(id) => kartu?.lihat(id)"
            />
          </AppPanel>
        </div>
      </template>
    </MarketingGerbang>

    <KlienKartu ref="kartu" />
  </AppPage>
</template>
