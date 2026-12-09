<!--
  Management Compass › Dividen. Capital returns recorded by the CFO in
  Finance → Brankas → Pengembalian Modal, summed server-side. Since
  6 Oct 2026 the server sends each viewer only their own records
  (an investor admin sees every investor plus the Per Investor table).

  A backend that does not answer is NOT "never paid out": the two read very
  differently, and only the second one triggers phone calls. An account that
  is not linked to any investor record is NEITHER of those: it says so.

    laksamana-office/investor/index.html:1383-1470  renderDividen
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { setFeeTampil, useInvestorSummary } from '~/composables/useInvestor'
import type { InvestorDividenPer } from '~/composables/useInvestor'
import { rupiah, tglPanjang } from '~/utils/format'

definePageMeta({ access: ['investor'] })

const { data: balasan, status, error } = useInvestorSummary()
// Management fee, as Finance › Brankas shows it: only for who may open the fee page (admin, recipients)
// Total management fee and its deposits, for every viewer (owner, 28 Nov 2026); null = an older server
const fee = computed(() => dividen.value?.managementFee ?? null)
const riwayatFee = computed(() => dividen.value?.managementFeeRiwayat ?? [])
const lihatRiwayatFee = ref(false)
/**
 * Admin / management (owner, 3 Dec 2026): every deposit and the full total, plus
 * a switch per deposit deciding whether plain investors see it. A plain investor
 * gets only the shown deposits, and their total counts only those.
 */
const aturFee = computed(() => dividen.value?.managementFeeAtur === true)
// the summary is a shallow ref: a switch flipped here lives in this map until the next load
const tampilLokal = reactive<Record<string, boolean>>({})
const tampilFee = (r: { id?: string, tampil?: boolean }) => (r.id && r.id in tampilLokal ? tampilLokal[r.id]! : r.tampil !== false)
const feeTampilInvestor = computed(() => riwayatFee.value.filter(r => tampilFee(r)))
const totalFeeInvestor = computed(() => feeTampilInvestor.value.reduce((a, r) => a + (Number(r.nominal) || 0), 0))
const toast = useToast()
const sibukFee = ref('')
async function ubahTampilFee(r: { id?: string, tampil?: boolean }, tampil: boolean) {
  if (!r.id) return
  const lama = tampilFee(r)
  tampilLokal[r.id] = tampil
  sibukFee.value = r.id
  try {
    await setFeeTampil(r.id, tampil)
  }
  catch (e) {
    tampilLokal[r.id] = lama
    toast.add({ title: 'Belum tersimpan', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    sibukFee.value = ''
  }
}
/** A plain investor's even share of the fee (owner, 30 Nov 2026); the card still shows the whole fee. */
const feeBagian = computed(() => dividen.value?.managementFeeBagian ?? null)
/** Total dividend: own returns + own fee share (plain investor) or the whole fee (see everyone). */
const totalDividen = computed(() => total.value + (feeBagian.value ?? fee.value ?? 0))
const dividen = computed(() => balasan.value?.data?.dividen ?? null)
const riwayat = computed(() => dividen.value?.riwayat ?? [])
const per = computed(() => dividen.value?.per ?? [])
/** Missing `semua` = an old server (before 6 Oct 2026), which sent every investor. */
const semua = computed(() => !(dividen.value && dividen.value.semua === false))
const belumTerhubung = computed(() => !!dividen.value && !semua.value && !per.value.length)
const total = computed(() => Number(dividen.value?.total || 0))
const modal = computed(() => Number(dividen.value?.modal || 0))
/** Total dividend (returns + management fee) as a share of the capital put in. */
const persenDividen = computed(() => (modal.value > 0 ? (totalDividen.value / modal.value * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 }) : null))

/** Per-investor rows with the computed cells the table needs (sisa, %, akun). */
interface BarisPer extends InvestorDividenPer { sisa: number, persen: number | null, akun: boolean }
const barisPer = computed<BarisPer[]>(() => per.value.map((p) => {
  const m = Number(p.modal) || 0
  const k = Number(p.kembali) || 0
  return { ...p, sisa: Math.max(m - k, 0), persen: m > 0 ? k / m * 100 : null, akun: !!p.terhubung }
}))

interface BarisDividen { tgl: string, investor: string, nominal: number }
/** The admin opens one investor's history from the Per Investor table (owner, Nov 2026). */
const dipilih = ref('')
const pilih = (nama: string) => {
  dipilih.value = dipilih.value === nama ? '' : nama
}
const riwayatTampil = computed(() => (semua.value && per.value.length ? riwayat.value.filter(r => r.investor === dipilih.value) : riwayat.value))
const tampilRiwayat = computed(() => !(semua.value && per.value.length) || !!dipilih.value)
const kolom = computed<TableColumn<BarisDividen>[]>(() => [
  { accessorKey: 'tgl', header: 'Tanggal' },
  { accessorKey: 'investor', header: 'Investor' },
  { accessorKey: 'nominal', header: 'Nominal' },
])
const kolomPer = computed<TableColumn<BarisPer>[]>(() => [
  { accessorKey: 'nama', header: 'Investor' },
  { accessorKey: 'modal', header: 'Modal masuk' },
  { accessorKey: 'kembali', header: 'Dikembalikan' },
  { accessorKey: 'sisa', header: 'Sisa' },
  { accessorKey: 'persen', header: '%' },
  { accessorKey: 'akun', header: 'Akun' },
  { id: 'riwayat', header: 'Riwayat' },
])
</script>

<template>
  <AppPage
    title="Dividen"
    description="Riwayat dividen yang sudah dibagikan"
  >
    <AppPanel
      v-if="status === 'pending'"
      title="Memuat dividen"
    >
      <USkeleton class="h-24 w-full" />
    </AppPanel>

    <UAlert
      v-else-if="error || !dividen"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      title="Riwayat dividen belum bisa dibaca"
      :description="apiErrorMessage(error, 'Servernya tidak menjawab.')"
    />

    <UAlert
      v-else-if="dividen.gagal"
      color="warning"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      title="Riwayat dividen belum bisa dibaca"
      description="Catatan pengembalian modal ada di panel Finance, dan panel itu sedang tidak menjawab. Ini bukan berarti belum ada pembagian — coba muat ulang halaman beberapa saat lagi."
    />

    <AppPanel
      v-else-if="belumTerhubung"
      title="Akun ini belum terhubung ke data investor"
      icon="i-lucide-link"
    >
      <p class="text-sm text-muted">
        Modal dan dividen Anda dicatat Finance di <b>Brankas</b>. Akun ini belum ditautkan ke catatan
        investor mana pun, jadi belum ada angka yang bisa ditampilkan. Hubungi Finance untuk menautkannya.
      </p>
    </AppPanel>

    <AppPanel
      v-else-if="!riwayat.length && !per.length"
      title="Belum ada pembagian yang dicatat"
      icon="i-lucide-hand-coins"
    >
      <p class="text-sm text-muted">
        Pengembalian modal dicatat di <b>Finance → Brankas → Pengembalian Modal</b>. Begitu satu pembayaran dicatat, riwayatnya muncul di sini.
      </p>
    </AppPanel>

    <template v-else>
      <!-- same cards as Finance › Brankas › Pengembalian Modal (owner, Nov 2026) -->
      <AppStatGrid
        :count="fee !== null ? 5 : 3"
        satu-baris
      >
        <AppStat
          label="Total modal"
          :value="rupiah(modal)"
        />
        <AppStat
          v-if="fee !== null"
          label="Total dividen"
          :value="rupiah(totalDividen)"
          :sub="persenDividen !== null ? `${persenDividen}% dari modal` : undefined"
        />
        <AppStat
          label="Sudah dikembalikan investor"
          :value="rupiah(total)"
        />
        <AppStat
          v-if="fee !== null"
          label="Management fee"
          :value="rupiah(fee)"
          :sub="feeBagian !== null ? `Bagian saya ${rupiah(feeBagian)} (dibagi rata)` : undefined"
        />
        <AppStat
          label="Sisa kewajiban"
          :value="rupiah(Math.max(modal - total, 0))"
          sub="Modal yang belum kembali"
        />
      </AppStatGrid>

      <AppPanel
        v-if="semua && per.length"
        title="Per investor"
        icon="i-lucide-users"
        description="Tekan Lihat riwayat untuk melihat pembagian tiap investor · terlihat oleh peran dengan Lihat semua investor aktif · sumber: Brankas Finance"
        flush
      >
        <AppTabel
          class="hidden lg:block"
          :data="barisPer"
          :columns="kolomPer"
          empty="Belum ada investor."
        >
          <template #nama-cell="{ row }">
            <div>
              <b>{{ row.original.nama || '—' }}</b>
              <p
                v-if="Number(row.original.kepemilikan)"
                class="text-xs text-muted"
              >
                {{ row.original.kepemilikan }}% kepemilikan
              </p>
            </div>
          </template>
          <template #riwayat-cell="{ row }">
            <UButton
              size="sm"
              :color="dipilih === row.original.nama ? 'primary' : 'neutral'"
              :variant="dipilih === row.original.nama ? 'solid' : 'outline'"
              :icon="dipilih === row.original.nama ? 'i-lucide-x' : 'i-lucide-history'"
              :label="dipilih === row.original.nama ? 'Tutup' : 'Lihat riwayat'"
              @click="pilih(row.original.nama)"
            />
          </template>
          <template #modal-cell="{ row }">
            <span class="num">{{ rupiah(Number(row.original.modal) || 0) }}</span>
          </template>
          <template #kembali-cell="{ row }">
            <span class="num">{{ rupiah(Number(row.original.kembali) || 0) }}</span>
          </template>
          <template #sisa-cell="{ row }">
            <span class="num">{{ rupiah(row.original.sisa) }}</span>
          </template>
          <template #persen-cell="{ row }">
            <span class="num">{{ row.original.persen == null ? '—' : `${row.original.persen.toFixed(1).replace('.', ',')}%` }}</span>
          </template>
          <template #akun-cell="{ row }">
            <AppStatus
              v-if="row.original.akun"
              color="success"
              size="sm"
            >
              Terhubung
            </AppStatus>
            <span
              v-else
              class="text-sm text-muted"
            >Belum ditautkan</span>
          </template>
        </AppTabel>
        <div class="divide-y divide-default lg:hidden">
          <div
            v-for="(p, i) in barisPer"
            :key="i"
            class="space-y-2 px-4 py-3"
            :class="dipilih === p.nama ? 'bg-elevated' : ''"
          >
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="truncate font-semibold text-highlighted">
                  {{ p.nama || '—' }}
                </p>
                <p
                  v-if="Number(p.kepemilikan)"
                  class="text-xs text-muted"
                >
                  {{ p.kepemilikan }}% kepemilikan
                </p>
              </div>
              <AppStatus
                v-if="p.akun"
                color="success"
                size="sm"
              >
                Terhubung
              </AppStatus>
              <span
                v-else
                class="shrink-0 text-xs text-muted"
              >Belum ditautkan</span>
            </div>
            <p class="text-sm text-muted num">
              Modal {{ rupiah(Number(p.modal) || 0) }} · kembali {{ rupiah(Number(p.kembali) || 0) }} ·
              sisa {{ rupiah(p.sisa) }}{{
                p.persen == null ? '' : ` · ${p.persen.toFixed(1).replace('.', ',')}%`
              }}
            </p>
            <UButton
              size="sm"
              :color="dipilih === p.nama ? 'primary' : 'neutral'"
              :variant="dipilih === p.nama ? 'solid' : 'outline'"
              :icon="dipilih === p.nama ? 'i-lucide-x' : 'i-lucide-history'"
              :label="dipilih === p.nama ? 'Tutup riwayat' : 'Lihat riwayat'"
              @click="pilih(p.nama)"
            />
          </div>
        </div>
      </AppPanel>

      <AppPanel
        v-if="fee !== null"
        title="Management fee"
        icon="i-lucide-briefcase"
        :description="aturFee
          ? `Total ${rupiah(fee)} dari ${riwayatFee.length} setoran · investor melihat ${rupiah(totalFeeInvestor)} dari ${feeTampilInvestor.length} setoran · sumber: Brankas Finance`
          : `Total ${rupiah(fee)} dari ${riwayatFee.length} setoran · sumber: Brankas Finance`"
        flush
      >
        <template #actions>
          <UButton
            size="sm"
            :color="lihatRiwayatFee ? 'primary' : 'neutral'"
            :variant="lihatRiwayatFee ? 'solid' : 'outline'"
            :icon="lihatRiwayatFee ? 'i-lucide-x' : 'i-lucide-history'"
            :label="lihatRiwayatFee ? 'Tutup' : 'Lihat riwayat'"
            :disabled="!riwayatFee.length"
            @click="lihatRiwayatFee = !lihatRiwayatFee"
          />
        </template>
        <ul
          v-if="lihatRiwayatFee"
          class="divide-y divide-default"
        >
          <li
            v-if="aturFee"
            class="px-4 py-3 text-sm text-muted"
          >
            Matikan saklar pada setoran yang tidak boleh dilihat investor. Investor hanya melihat setoran yang aktif,
            dan total management fee mereka hanya menjumlah setoran itu. Admin dan management tetap melihat semuanya.
          </li>
          <li
            v-for="(r, i) in riwayatFee"
            :key="r.id ?? i"
            class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3"
          >
            <span :class="aturFee && !tampilFee(r) ? 'text-muted' : ''">{{ tglPanjang(r.tgl) }}</span>
            <div class="flex items-center gap-4">
              <b
                class="num"
                :class="aturFee && !tampilFee(r) ? 'text-muted line-through' : ''"
              >{{ rupiah(r.nominal) }}</b>
              <USwitch
                v-if="aturFee && r.id"
                :model-value="tampilFee(r)"
                :label="tampilFee(r) ? 'Tampil di investor' : 'Disembunyikan'"
                :loading="sibukFee === r.id"
                :disabled="!!sibukFee"
                class="w-44"
                @update:model-value="(v: boolean) => ubahTampilFee(r, v)"
              />
            </div>
          </li>
        </ul>
      </AppPanel>

      <AppPanel
        v-if="tampilRiwayat"
        :title="dipilih ? `Riwayat pembagian · ${dipilih}` : 'Riwayat pembagian'"
        icon="i-lucide-history"
        description="Terbaru lebih dulu · sumber: Brankas Finance"
        flush
      >
        <template
          v-if="dipilih"
          #actions
        >
          <UButton
            label="Tutup"
            icon="i-lucide-x"
            size="sm"
            color="neutral"
            variant="ghost"
            @click="dipilih = ''"
          />
        </template>
        <AppTabel
          class="hidden lg:block"
          :data="riwayatTampil"
          :columns="kolom"
          empty="Belum ada pembagian."
        >
          <template #tgl-cell="{ row }">
            {{ tglPanjang(row.original.tgl) }}
          </template>
          <template #investor-cell="{ row }">
            <b>{{ row.original.investor || '—' }}</b>
          </template>
          <template #nominal-cell="{ row }">
            <span class="num">{{ rupiah(row.original.nominal) }}</span>
          </template>
        </AppTabel>
        <div class="divide-y divide-default lg:hidden">
          <div
            v-for="(r, i) in riwayatTampil"
            :key="i"
            class="flex items-start justify-between gap-3 px-4 py-3"
          >
            <div class="min-w-0">
              <p class="truncate font-semibold text-highlighted">
                {{ r.investor || '—' }}
              </p>
              <p class="text-sm text-muted">
                {{ tglPanjang(r.tgl) }}
              </p>
            </div>
            <p class="shrink-0 font-semibold text-highlighted num">
              {{ rupiah(r.nominal) }}
            </p>
          </div>
        </div>
      </AppPanel>
    </template>
  </AppPage>
</template>
