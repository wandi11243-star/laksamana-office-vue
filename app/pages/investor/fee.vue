<!--
  Management Compass › Management Fee (Nov 2026). Deposits recorded in Finance ›
  Brankas › Pengembalian Modal (the "Management Fee" record and every return of
  kind management_fee), per month, split by the fee composition set in Kelola
  Akses. Per person (owner, 29 Nov 2026): each recipient sees the total paid
  out and their own share, per month and per deposit; admin and management also
  see every recipient. Someone who is both an investor and a recipient sees
  their capital return (own dividends + own fee). The server filters, this page
  only draws.

  Dec 2026 (owner): a source switch. "2 Slot PT. LIN" = the dividends of the
  PT. Laksamana Indonesia Nusantara record (2 slots) split by its own
  composition (Kelola Akses); "Gabungan" = both together, each person's share
  being their fee share plus their slot share.
-->
<script setup lang="ts">
import { getManagementFee, useInvestorIzin, type SumberFee } from '~/composables/useInvestor'
import { BLN, rupiah, tglPanjang } from '~/utils/format'

definePageMeta({ access: ['investor'] })

const izin = useInvestorIzin()
const bolehLihat = computed(() => izin.lihat('fee'))

const sumber = ref<SumberFee>('fee')
const pilihanSumber = [
  { value: 'fee' as const, label: 'Management fee', icon: 'i-lucide-briefcase' },
  { value: 'slot' as const, label: '2 Slot PT. LIN', icon: 'i-lucide-building-2' },
  { value: 'gabung' as const, label: 'Gabungan', icon: 'i-lucide-layers' },
]
const { data, status, error, refresh } = useAsyncData('investor-fee', () => (bolehLihat.value ? getManagementFee(sumber.value) : Promise.resolve(null)), { watch: [bolehLihat, sumber] })

const gabung = computed(() => sumber.value === 'gabung')
const namaSlot = computed(() => data.value?.slot?.nama || 'PT. Laksamana Indonesia Nusantara')
const namaSumber = computed(() => (sumber.value === 'fee' ? 'management fee' : sumber.value === 'slot' ? `pembagian 2 slot ${namaSlot.value}` : 'management fee + 2 slot'))
const bulan = computed(() => Object.keys(data.value?.perBulan ?? {}).sort())
const lblBulan = (b: string) => `${BLN[Number(b.slice(5)) - 1]} ${b.slice(2, 4)}`
const lblBulanPanjang = (b: string) => `${BLN[Number(b.slice(5)) - 1]} ${b.slice(0, 4)}`
/** The viewer's percent of one deposit, by the source it came from. */
const persenSayaUntuk = (src?: 'fee' | 'slot') => {
  const s = data.value?.saya
  if (!s) return null
  return (src ?? (sumber.value === 'slot' ? 'slot' : 'fee')) === 'slot' ? s.persenSlot : s.persenFee
}
/** The chart shows the viewer's own share when they have one, else the whole amount (admin). */
const nilaiGrafik = computed(() => {
  const r = data.value?.riwayat ?? []
  if (!data.value?.saya) return bulan.value.map(b => data.value?.perBulan[b] ?? 0)
  return bulan.value.map(b => r.filter(x => x.tgl.startsWith(b)).reduce((a, x) => a + x.nominal * (persenSayaUntuk(x.sumber) ?? 0) / 100, 0))
})
const modeGrafik = ref<'bar' | 'titik' | 'angka'>('bar')
const pilihanMode = [{ value: 'bar' as const, label: 'Bar', icon: 'i-lucide-chart-column' }, { value: 'titik' as const, label: 'Titik', icon: 'i-lucide-chart-scatter' }, { value: 'angka' as const, label: 'Angka', icon: 'i-lucide-table' }]
const fmtPersen = (n: number) => `${n.toLocaleString('id-ID', { maximumFractionDigits: 2 })}%`
</script>

<template>
  <AppPage
    title="Management"
    description="Setoran management fee, pembagian 2 slot PT. Laksamana Indonesia Nusantara, dan bagian tiap penerima"
  >
    <template #actions>
      <UButton
        label="Muat ulang"
        icon="i-lucide-refresh-cw"
        color="neutral"
        variant="outline"
        size="lg"
        :loading="status === 'pending'"
        :disabled="!bolehLihat"
        @click="refresh()"
      />
    </template>

    <UAlert
      v-if="!bolehLihat"
      color="warning"
      variant="subtle"
      icon="i-lucide-lock"
      title="Halaman ini tidak boleh dibuka"
      description="Management fee hanya untuk penerima yang terdaftar, management, dan admin investor."
    />
    <AppPanel
      v-else-if="status === 'pending' && !data"
      title="Memuat management fee"
    >
      <USkeleton class="h-24 w-full" />
    </AppPanel>
    <UAlert
      v-else-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      title="Management fee belum bisa dibaca"
      :description="apiErrorMessage(error)"
    />
    <template v-else-if="data">
      <div class="mb-6">
        <AppSeg
          v-model="sumber"
          :options="pilihanSumber"
        />
      </div>
      <UAlert
        v-if="sumber !== 'fee' && !data.slot"
        class="mb-6"
        color="warning"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        title="Catatan investor 2 slot belum ditemukan"
        description="Pilih catatan investor PT. Laksamana Indonesia Nusantara di Kelola Akses › Pembagian 2 slot."
      />
      <UAlert
        v-if="data.gagal"
        class="mb-6"
        color="warning"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        title="Data Brankas tidak terbaca"
        description="Angka di bawah bisa kurang dari yang sebenarnya. Coba muat ulang sebentar lagi."
      />

      <AppStatGrid :count="3">
        <AppStat
          :label="`Total ${namaSumber} dibagikan`"
          :value="rupiah(data.total)"
          icon="i-lucide-briefcase"
          tone="gold"
          :sub="gabung
            ? `Fee ${rupiah(data.totalFee ?? 0)} + 2 slot ${rupiah(data.totalSlot ?? 0)}`
            : `${data.riwayat.length} setoran tercatat di Brankas`"
        />
        <AppStat
          v-if="data.saya"
          label="Yang saya terima"
          :value="rupiah(data.saya.nominal)"
          icon="i-lucide-user-check"
          tone="success"
          :sub="data.saya.persen !== null
            ? `${fmtPersen(data.saya.persen)} dari total`
            : `Fee ${rupiah(data.saya.nominalFee)} + 2 slot ${rupiah(data.saya.nominalSlot)}`"
        />
        <AppStat
          label="Setoran terakhir"
          :value="data.riwayat[0] ? rupiah(data.riwayat[0].nominal) : '—'"
          icon="i-lucide-calendar-check"
          tone="info"
          :sub="data.riwayat[0] ? tglPanjang(data.riwayat[0].tgl) : 'Belum ada setoran'"
        />
      </AppStatGrid>

      <AppPanel
        v-if="data.balikModal"
        title="Pengembalian modal saya"
        description="Dividen dan management fee yang sudah kamu terima, dibandingkan modal yang kamu setor."
        class="mt-6"
      >
        <AppBar
          label="Sudah kembali"
          :value="fmtPersen(data.balikModal.persen)"
          :persen="Math.min(100, data.balikModal.persen)"
          tone="success"
          :ket="`${rupiah(data.balikModal.dividen + data.balikModal.fee)} dari modal ${rupiah(data.balikModal.modal)}`"
        />
        <dl class="mt-4 grid grid-cols-1 gap-3 text-base sm:grid-cols-3">
          <div>
            <dt class="text-sm text-muted">
              Dividen
            </dt>
            <dd class="font-semibold tabular-nums">
              {{ rupiah(data.balikModal.dividen) }}
            </dd>
          </div>
          <div>
            <dt class="text-sm text-muted">
              Management fee
            </dt>
            <dd class="font-semibold tabular-nums">
              {{ rupiah(data.balikModal.fee) }}
            </dd>
          </div>
          <div>
            <dt class="text-sm text-muted">
              Sisa modal belum kembali
            </dt>
            <dd class="font-semibold tabular-nums">
              {{ rupiah(Math.max(0, data.balikModal.modal - data.balikModal.dividen - data.balikModal.fee)) }}
            </dd>
          </div>
        </dl>
      </AppPanel>

      <AppPanel
        :title="data.saya ? 'Yang saya terima per bulan' : (sumber === 'fee' ? 'Management fee per bulan' : sumber === 'slot' ? 'Pembagian 2 slot per bulan' : 'Gabungan per bulan')"
        class="mt-6"
      >
        <div class="mb-4">
          <AppSeg
            v-model="modeGrafik"
            size="sm"
            :options="pilihanMode"
          />
        </div>
        <AnalyticsGrafikBiaya
          :kategori="bulan.map(lblBulan)"
          :judul="bulan.map(lblBulanPanjang)"
          :nama="data.saya ? 'Yang saya terima' : 'Total'"
          warna="var(--color-gold)"
          :nilai="nilaiGrafik"
          :mode="modeGrafik"
          naik-baik
        />
      </AppPanel>

      <AppPanel
        v-if="data.penerima"
        :title="sumber === 'slot' ? `Komposisi 2 slot ${namaSlot}` : sumber === 'gabung' ? 'Pembagian gabungan' : 'Komposisi penerima'"
        :description="gabung
          ? 'Bagian tiap orang dari management fee ditambah bagiannya dari 2 slot. Atur kedua komposisi di Kelola Akses.'
          : 'Atur penerima dan persennya di Kelola Akses.'"
        class="mt-6"
      >
        <p
          v-if="!data.penerima.length"
          class="text-muted"
        >
          Belum ada penerima. Tambahkan di Kelola Akses.
        </p>
        <div
          v-else
          class="overflow-x-auto"
        >
          <table class="w-full min-w-[420px] text-base">
            <thead class="text-left text-sm text-muted">
              <tr>
                <th class="px-3 py-3">
                  Penerima
                </th>
                <template v-if="gabung">
                  <th class="px-3 py-3 text-right">
                    Dari fee
                  </th>
                  <th class="px-3 py-3 text-right">
                    Dari 2 slot
                  </th>
                  <th class="px-3 py-3 text-right">
                    Total
                  </th>
                </template>
                <template v-else>
                  <th class="px-3 py-3 text-right">
                    Persen
                  </th>
                  <th class="px-3 py-3 text-right">
                    Bagian dari total
                  </th>
                </template>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="p in data.penerima"
                :key="p.akunId"
                class="border-t border-default"
              >
                <td class="px-3 py-3.5 font-medium">
                  {{ p.nama || p.akunId }}
                </td>
                <template v-if="gabung">
                  <td class="px-3 py-3.5 text-right tabular-nums">
                    {{ rupiah(p.nominalFee) }}
                    <span
                      v-if="p.persenFee !== null"
                      class="block text-xs text-muted"
                    >{{ fmtPersen(p.persenFee) }}</span>
                  </td>
                  <td class="px-3 py-3.5 text-right tabular-nums">
                    {{ rupiah(p.nominalSlot) }}
                    <span
                      v-if="p.persenSlot !== null"
                      class="block text-xs text-muted"
                    >{{ fmtPersen(p.persenSlot) }}</span>
                  </td>
                  <td class="px-3 py-3.5 text-right font-semibold tabular-nums">
                    {{ rupiah(p.nominal) }}
                  </td>
                </template>
                <template v-else>
                  <td class="px-3 py-3.5 text-right tabular-nums">
                    {{ p.persen !== null ? fmtPersen(p.persen) : '—' }}
                  </td>
                  <td class="px-3 py-3.5 text-right font-semibold tabular-nums">
                    {{ rupiah(p.nominal) }}
                  </td>
                </template>
              </tr>
            </tbody>
          </table>
        </div>
      </AppPanel>

      <AppPanel
        title="Riwayat setoran"
        class="mt-6"
      >
        <p
          v-if="!data.riwayat.length"
          class="text-muted"
        >
          {{ sumber === 'slot' ? `Belum ada pembagian dividen untuk ${namaSlot} di Brankas.` : 'Belum ada setoran management fee di Brankas.' }}
        </p>
        <ul
          v-else
          class="divide-y divide-default"
        >
          <li
            v-for="(r, i) in data.riwayat"
            :key="i"
            class="flex items-center justify-between gap-4 py-3"
          >
            <span>
              {{ tglPanjang(r.tgl) }}
              <UBadge
                v-if="gabung"
                class="ml-2"
                size="sm"
                variant="subtle"
                :color="r.sumber === 'slot' ? 'info' : 'primary'"
                :label="r.sumber === 'slot' ? '2 slot' : 'Fee'"
              />
            </span>
            <span class="text-right">
              <b class="tabular-nums">{{ rupiah(r.nominal) }}</b>
              <span
                v-if="persenSayaUntuk(r.sumber)"
                class="block text-xs text-muted tabular-nums"
              >bagian saya {{ rupiah(r.nominal * (persenSayaUntuk(r.sumber) ?? 0) / 100) }}</span>
            </span>
          </li>
        </ul>
      </AppPanel>
    </template>
  </AppPage>
</template>
