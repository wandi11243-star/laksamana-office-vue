<!-- Promo & Voucher › Laporan: what we gave away and which bills used it. -->
<script setup lang="ts">
import type { PromoPakai, PromoState } from '~/utils/promo-voucher'
import { barisPakaiCsv, csvPromo, faseP, JENIS_PROMO, ringkasLaporan, jarakTgl, tambahTgl, tanggalOps } from '~/utils/promo-voucher'

definePageMeta({ access: ['promo'] })

const { data } = useStatePromo()
const kini = useKiniPromo()
const boleh = usePromoHak()

type Rentang = '7' | '30' | 'bulan' | '90' | 'semua'
const rentang = ref<Rentang>('30')
const opsi: { value: Rentang, label: string }[] = [
  { value: '7', label: '7 hari' }, { value: '30', label: '30 hari' }, { value: 'bulan', label: 'Bulan ini' }, { value: '90', label: '90 hari' }, { value: 'semua', label: 'Semua' },
]
const batas = computed(() => {
  const t = tanggalOps(kini.value)
  if (rentang.value === 'semua') return { dari: '2000-01-01', sampai: '2999-12-31' }
  return { dari: rentang.value === 'bulan' ? `${t.slice(0, 7)}-01` : tambahTgl(t, 1 - Number(rentang.value)), sampai: t }
})
const { data: rows, error } = useAsyncData(
  'promo-laporan',
  async () => (boleh('laporan') ? (await useApi()<Envelope<PromoPakai[]>>('/promo/pemakaian', { query: batas.value })).data : []),
  { watch: [() => batas.value.dari + batas.value.sampai, () => data.value?.saya.peran] },
)

const lap = computed(() => (data.value ? ringkasLaporan(data.value, rows.value ?? []) : null))
const total = computed(() => {
  const p = lap.value?.program ?? []
  const jumlah = (f: (x: typeof p[number]) => number) => p.reduce((a, x) => a + f(x), 0)
  return { potong: jumlah(x => x.potong), hpp: jumlah(x => x.hpp), nilai: jumlah(x => x.nilai), omzet: jumlah(x => x.omzet) }
})
const biaya = computed(() => boleh('biaya'))
const maks = computed(() => Math.max(1, ...(lap.value?.program ?? []).map(x => (biaya.value ? x.nilai : x.n))))
const persenOmzet = (nilai: number, omzet: number) => (omzet ? `${(nilai / omzet * 100).toFixed(1).replace('.', ',')}%` : '—')

/** What needs chasing: vouchers not coming back, quota running out early, benefits still owed. */
function tindakLanjut(st: PromoState) {
  const k = kini.value
  const t = tanggalOps(k)
  const o: { id: string, nama: string, icon: string, teks: string }[] = []
  for (const p of st.program.filter(p => ['jalan', 'berakhir'].includes(faseP(p, k)))) {
    const tambah = (teks: string) => o.push({ id: p.id, nama: p.nama, icon: JENIS_PROMO[p.jenis].i, teks })
    const fase = faseP(p, k)
    if (p.kodeMode === 'unik') {
      const bagi = p.voucher.pakai + p.voucher.bagi
      const persen = bagi ? Math.round(p.voucher.pakai / bagi * 100) : 0
      if (bagi) {
        tambah(fase === 'berakhir'
          ? `Selesai dengan ${p.voucher.pakai} dari ${bagi} voucher yang dibagikan kembali ke venue (${persen}%).`
          : `${p.voucher.pakai} dari ${bagi} voucher yang dibagikan sudah dipakai (${persen}%), sisa waktu ${jarakTgl(t, p.selesai)} hari.`)
      }
    }
    else if (fase === 'jalan' && p.kuota.total && p.hitung.n >= 10) {
      const hariJalan = Math.max(1, jarakTgl(p.mulai, t))
      const habis = Math.ceil((p.kuota.total - p.hitung.n) / (p.hitung.n / hariJalan))
      const sisa = jarakTgl(t, p.selesai)
      if (habis < sisa) tambah(`Dengan laju sekarang kuota habis sekitar ${habis} hari lagi, padahal promo masih ${sisa} hari.`)
    }
    const belum = p.balik.filter(b => !b.ok)
    if (belum.length && p.event.tgl && p.event.tgl < t) tambah(`Event sudah lewat, tapi masih ada imbalan yang belum diterima: ${belum.map(b => b.t).join(', ')}.`)
  }
  return o
}
const unduh = () => unduhBerkas(
  `Laporan_Promo_${opsi.find(o => o.value === rentang.value)!.label.replace(/\s+/g, '_')}.csv`,
  csvPromo(barisPakaiCsv(data.value!, rows.value ?? [], biaya.value)),
  'text/csv',
)
</script>

<template>
  <AppPage
    kicker="Laporan"
    title="Hasil promo"
    description="Berapa yang kita beri dan berapa bill yang memakainya."
  >
    <template #actions>
      <UButton
        v-if="lap?.program.length"
        color="neutral"
        variant="outline"
        icon="i-lucide-download"
        @click="unduh"
      >
        CSV
      </UButton>
    </template>

    <PromoMuat
      v-slot="{ st }"
      hak="laporan"
      tolak="Laporan untuk Manajemen, Marketing, Supervisor, dan Finance."
    >
      <AppSeg
        v-model="rentang"
        class="mb-4"
        :options="opsi"
      />
      <UAlert
        v-if="error"
        class="mb-4"
        color="error"
        variant="subtle"
        :title="apiErrorMessage(error)"
      />
      <template v-if="lap">
        <AppStatGrid ringkas>
          <AppStat
            label="Pemakaian"
            icon="i-lucide-scan-line"
            tone="info"
            :value="lap.sah.length"
            :sub="`${lap.program.length} program`"
          />
          <AppStat
            v-if="biaya"
            label="Potongan"
            icon="i-lucide-tag"
            :value="rupiah(total.potong)"
            sub="harga jual yang dilepas"
          />
          <AppStat
            v-if="biaya"
            label="HPP item gratis"
            icon="i-lucide-banknote"
            tone="warning"
            :value="rupiah(total.hpp)"
            sub="modal bahan"
          />
          <AppStat
            label="Omzet bill"
            icon="i-lucide-chart-column"
            tone="success"
            :value="rupiah(total.omzet)"
            :sub="biaya && total.omzet ? `nilai promo ${persenOmzet(total.nilai, total.omzet)} dari omzet ini` : 'bill yang memakai promo'"
          />
        </AppStatGrid>

        <p
          v-if="!lap.program.length"
          class="mb-6 rounded-panel bg-default p-6 text-center text-muted shadow-panel"
        >
          Belum ada pemakaian di rentang ini.
        </p>
        <template v-else>
          <AppPanel
            :title="biaya ? 'Nilai promo per program' : 'Pemakaian per program'"
            icon="i-lucide-chart-column"
          >
            <ul class="grid gap-3">
              <li
                v-for="x in lap.program"
                :key="x.p.id"
              >
                <NuxtLink
                  :to="`/promo/program/${x.p.id}`"
                  class="block hover:underline"
                >
                  <span class="flex justify-between gap-3 text-sm">
                    <span class="truncate text-highlighted">{{ x.p.nama }}</span>
                    <b class="shrink-0 num">{{ biaya ? rupiah(x.nilai) : x.n }}</b>
                  </span>
                  <span class="mt-1 block h-2 overflow-hidden rounded-full bg-shell">
                    <span
                      class="block h-full rounded-full bg-gold"
                      :style="{ width: `${(biaya ? x.nilai : x.n) / maks * 100}%` }"
                    />
                  </span>
                </NuxtLink>
              </li>
            </ul>
          </AppPanel>
          <AppPanel flush>
            <div class="overflow-x-auto">
              <table class="w-full min-w-[640px] text-sm">
                <thead class="text-left text-xs text-muted">
                  <tr class="border-b border-default">
                    <th class="px-5 py-2.5 font-semibold">
                      Program
                    </th>
                    <th class="py-2.5 pe-3 text-right font-semibold">
                      Dipakai
                    </th>
                    <th
                      v-if="biaya"
                      class="py-2.5 pe-3 text-right font-semibold"
                    >
                      Potongan
                    </th>
                    <th
                      v-if="biaya"
                      class="py-2.5 pe-3 text-right font-semibold"
                    >
                      HPP gratis
                    </th>
                    <th class="py-2.5 pe-3 text-right font-semibold">
                      Omzet bill
                    </th>
                    <th class="py-2.5 pe-3 text-right font-semibold">
                      Rata-rata bill
                    </th>
                    <th
                      v-if="biaya"
                      class="py-2.5 pe-5 text-right font-semibold"
                    >
                      Nilai promo / omzet
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="x in lap.program"
                    :key="x.p.id"
                    class="border-b border-default"
                  >
                    <td class="px-5 py-2.5">
                      <NuxtLink
                        :to="`/promo/program/${x.p.id}`"
                        class="font-semibold text-highlighted hover:underline"
                      >
                        {{ x.p.nama }}
                      </NuxtLink>
                    </td>
                    <td class="py-2.5 pe-3 text-right num">
                      {{ x.n }}
                    </td>
                    <td
                      v-if="biaya"
                      class="py-2.5 pe-3 text-right num"
                    >
                      {{ rupiah(x.potong) }}
                    </td>
                    <td
                      v-if="biaya"
                      class="py-2.5 pe-3 text-right num"
                    >
                      {{ rupiah(x.hpp) }}
                    </td>
                    <td class="py-2.5 pe-3 text-right num">
                      {{ rupiah(x.omzet) }}
                    </td>
                    <td class="py-2.5 pe-3 text-right num">
                      {{ x.isi ? rupiah(x.omzet / x.isi) : '—' }}
                    </td>
                    <td
                      v-if="biaya"
                      class="py-2.5 pe-5 text-right num"
                    >
                      {{ persenOmzet(x.nilai, x.omzet) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </AppPanel>
        </template>

        <AppPanel
          v-if="tindakLanjut(st).length"
          title="Yang perlu ditindaklanjuti"
          icon="i-lucide-triangle-alert"
        >
          <ul class="divide-y divide-default">
            <li
              v-for="(c, i) in tindakLanjut(st)"
              :key="i"
              class="flex items-center gap-3 py-2.5"
            >
              <UIcon
                :name="c.icon"
                class="size-5 shrink-0 text-gold-deep"
              />
              <div class="min-w-0 flex-1">
                <b class="block text-highlighted">{{ c.nama }}</b>
                <span class="block text-sm text-muted">{{ c.teks }}</span>
              </div>
              <UButton
                size="sm"
                color="neutral"
                variant="outline"
                :to="`/promo/program/${c.id}`"
              >
                Buka
              </UButton>
            </li>
          </ul>
        </AppPanel>
        <p class="rounded-field bg-shell p-3 text-sm text-muted">
          Omzet bill adalah total bill yang memakai promo, bukan tambahan omzet karena promo. Untuk menilai promo berhasil atau tidak, bandingkan omzet hari itu dengan rata-rata 4 minggu di hari yang sama.
        </p>
      </template>
    </PromoMuat>
  </AppPage>
</template>
