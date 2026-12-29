<!--
  Database Klien › Ringkasan (owner, 25 Dec 2026, from the owner's CRM file): the state of the client base on one
  screen, and what is waiting to be done. Every figure is counted from Marketing's clients and events; a figure
  opens the list behind it (the client table with that filter, or the list on this page).
  From lg up "Perlu dikerjakan" and "Data yang perlu dilengkapi" are grids whose rows are subgrids: the count and the
  chevron (or "Periksa") sit in one column right after the widest label (at most 48rem), not at the far right
  (28 Dec 2026, the owner: the rows "masih memanjang").
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import type { BarisKlien } from '~/components/KlienDaftar.vue'
import type { SaringKlienMkt } from '~/utils/marketing-segmen'
import { SARING_KLIEN_KOSONG } from '~/utils/marketing-segmen'
import { KEAKTIFAN_MKT, TINGKAT_MKT } from '~/utils/marketing-tingkat'
import type { KeaktifanMkt, TingkatMkt } from '~/utils/marketing-tingkat'
import { antrianFuMkt } from '~/utils/marketing-antrian'
import { daftarUcapan, tglLahirSah } from '~/utils/ulang-tahun'
import { nomorWaMkt } from '~/utils/marketing-siaran'
import { orangMkt, perusahaanMkt } from '~/utils/marketing-profil'
import { bacaBedaKlienMkt, cariDobelMkt } from '~/utils/marketing-gabung'
import { musimPaketMkt, semuaTawaranMkt } from '~/utils/klien-tawaran'
import { tglMkt } from '~/utils/marketing'
import { hariIni } from '~/utils/format'

definePageMeta({ access: ['marketing'] })

const { data: st, error } = useStateMkt()
const { can, canView } = useAksesMkt()
const { ringkas } = useTingkatKlienMkt()
const { paket, bahan } = useKlienTawaran()
const hari = hariIni()
const kartu = useTemplateRef<{ lihat: (id: string) => void }>('kartu')

const klien = computed(() => st.value.clients)
const perorangan = computed(() => klien.value.filter(c => !perusahaanMkt(c)).length)
const baruBulanIni = computed(() => klien.value.filter(c => String(c.createdAt ?? '').startsWith(hari.slice(0, 7))).length)
const hitungAktif = computed(() => {
  const n: Record<KeaktifanMkt, number> = { aktif: 0, jarang: 0, tidur: 0, belum: 0 }
  for (const c of klien.value) n[ringkas(c.id).keaktifan]++
  return n
})
const hitungTingkat = computed(() => {
  const n: Record<TingkatMkt, number> = { vip: 0, loyal: 0, regular: 0, baru: 0 }
  for (const c of klien.value) n[ringkas(c.id).tingkat]++
  return n
})
const persen = (n: number) => (klien.value.length ? Math.round((n / klien.value.length) * 100) : 0)

/** The client table with just this filter. */
const saringTabel = useState<SaringKlienMkt>('klien-filter', () => ({ ...SARING_KLIEN_KOSONG }))
function keTabel(f: Partial<SaringKlienMkt>) {
  saringTabel.value = { ...SARING_KLIEN_KOSONG, ...f }
  return navigateTo('/klien')
}

// ---- to do ----
const fu = computed(() => antrianFuMkt(st.value.events, klien.value, st.value.followups, hari).filter(b => b.kelompok === 'telat' || b.kelompok === 'hari'))
const ucapan = computed(() => daftarUcapan(klien.value, hari, 7))
const tawaran = computed(() => semuaTawaranMkt(paket.value, bahan.value).filter(x => x.calon.length))
const kerjaan = computed(() => [
  { label: 'Follow up terlambat dan hari ini', n: fu.value.length, ket: 'semua marketing', icon: 'i-lucide-phone-call', to: '/marketing/followup' },
  { label: 'Ulang tahun dan HUT 7 hari ke depan', n: ucapan.value.length, ket: ucapan.value[0] ? `terdekat ${tglMkt(ucapan.value[0].tgl)}` : 'tidak ada', icon: 'i-lucide-cake', to: '/marketing/ultah' },
])

// ---- missing data ----
type Kurang = 'wa' | 'izin' | 'lahir' | 'pic'
const daftarKurang = computed(() => {
  const baris = (isi: ClientMkt[]): BarisKlien[] => isi.map(c => ({ c }))
  return ([
    { k: 'wa', label: 'Tanpa nomor WhatsApp', isi: baris(klien.value.filter(c => !nomorWaMkt(c.hp))) },
    { k: 'izin', label: 'Belum ditanya izin promo', isi: baris(klien.value.filter(c => c.izinWa !== 'ya' && c.izinWa !== 'tidak')) },
    { k: 'lahir', label: 'Perorangan tanpa tanggal lahir', isi: baris(klien.value.filter(c => !perusahaanMkt(c) && !tglLahirSah(c.birthday))) },
    { k: 'pic', label: 'Perusahaan tanpa nama PIC', isi: baris(klien.value.filter(c => perusahaanMkt(c) && !orangMkt(c))) },
  ] as { k: Kurang, label: string, isi: BarisKlien[] }[])
})
const bukaKurang = ref<Kurang | ''>('')
const dobel = computed(() => (can('del_client')
  ? cariDobelMkt(klien.value, bacaBedaKlienMkt(st.value.settings.bedaKlien)).pasangan.length
  : 0))
</script>

<template>
  <AppPage
    title="Ringkasan"
    description="Keadaan database klien dan yang perlu dikerjakan."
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
        <AppStatGrid
          :count="4"
          ringkas
        >
          <AppStat
            label="Total klien"
            :value="klien.length"
            icon="i-lucide-users"
            :sub="`${perorangan} perorangan · ${klien.length - perorangan} dari perusahaan`"
          />
          <AppStat
            label="Aktif"
            :value="hitungAktif.aktif"
            icon="i-lucide-circle-check"
            tone="success"
            :sub="`${hitungAktif.jarang} mulai jarang`"
          />
          <AppStat
            label="Klien tidur"
            :value="hitungAktif.tidur"
            icon="i-lucide-moon"
            tone="error"
            sub="sudah lama tidak event"
          />
          <AppStat
            label="Klien baru bulan ini"
            :value="baruBulanIni"
            icon="i-lucide-user-plus"
            tone="info"
            sub="menurut tanggal input"
          />
        </AppStatGrid>

        <AppPanel title="Perlu dikerjakan">
          <!-- Columns from lg: icon | label | count | chevron | empty rest. -->
          <ul class="divide-y divide-default lg:grid lg:grid-cols-[auto_minmax(0,max-content)_auto_auto_1fr] lg:gap-x-3">
            <li
              v-for="k in kerjaan"
              :key="k.label"
              class="lg:col-span-full lg:grid lg:grid-cols-subgrid"
            >
              <NuxtLink
                :to="k.to"
                class="flex items-center gap-3 py-3 lg:col-span-full lg:grid lg:grid-cols-subgrid"
              >
                <UIcon
                  :name="k.icon"
                  class="size-5 shrink-0 text-gold-deep"
                />
                <span class="min-w-0 flex-1 lg:max-w-3xl">
                  <b class="block text-highlighted">{{ k.label }}</b>
                  <span class="block text-xs text-muted">{{ k.ket }}</span>
                </span>
                <b class="num text-right text-xl text-highlighted">{{ k.n }}</b>
                <UIcon
                  name="i-lucide-chevron-right"
                  class="size-4 shrink-0 text-muted"
                />
              </NuxtLink>
            </li>
            <li
              v-for="x in tawaran"
              :key="x.p.id"
              class="lg:col-span-full lg:grid lg:grid-cols-subgrid"
            >
              <NuxtLink
                :to="{ path: '/klien/tawaran', query: { paket: x.p.id } }"
                class="flex items-center gap-3 py-3 lg:col-span-full lg:grid lg:grid-cols-subgrid"
              >
                <UIcon
                  name="i-lucide-gift"
                  class="size-5 shrink-0 text-gold-deep"
                />
                <span class="min-w-0 flex-1 lg:max-w-3xl">
                  <b class="block break-words text-highlighted">Cocok ditawari: {{ x.p.nama }}</b>
                  <span class="block text-xs text-muted">{{ musimPaketMkt(x.p, hari, tglMkt).ket }}</span>
                </span>
                <b class="num text-right text-xl text-highlighted">{{ x.calon.length }}</b>
                <UIcon
                  name="i-lucide-chevron-right"
                  class="size-4 shrink-0 text-muted"
                />
              </NuxtLink>
            </li>
          </ul>
        </AppPanel>

        <div class="grid gap-x-6 lg:grid-cols-2">
          <AppPanel
            title="Keaktifan"
            description="Tekan untuk melihat orangnya."
          >
            <button
              v-for="(v, k) in KEAKTIFAN_MKT"
              :key="k"
              type="button"
              class="block w-full text-left"
              @click="keTabel({ keaktifan: k })"
            >
              <AppBar
                :label="v.label"
                :value="hitungAktif[k]"
                :persen="persen(hitungAktif[k])"
              />
            </button>
          </AppPanel>
          <AppPanel
            title="Tingkat"
            description="Dari event selesai 12 bulan terakhir."
          >
            <button
              v-for="(v, k) in TINGKAT_MKT"
              :key="k"
              type="button"
              class="block w-full text-left"
              @click="keTabel({ tingkat: k })"
            >
              <AppBar
                :label="v.label"
                :value="hitungTingkat[k]"
                :persen="persen(hitungTingkat[k])"
              />
            </button>
          </AppPanel>
        </div>

        <AppPanel
          title="Data yang perlu dilengkapi"
          description="Makin lengkap, makin tepat saran dan pengingatnya."
        >
          <!-- Columns from lg: label | count | chevron or "Periksa" | empty rest. -->
          <ul class="divide-y divide-default lg:grid lg:grid-cols-[minmax(0,max-content)_auto_auto_1fr] lg:gap-x-8">
            <li
              v-for="k in daftarKurang"
              :key="k.k"
              class="lg:col-span-full lg:grid lg:grid-cols-subgrid"
            >
              <button
                type="button"
                class="flex w-full items-center gap-3 py-3 text-left lg:col-span-full lg:grid lg:grid-cols-subgrid"
                :aria-expanded="bukaKurang === k.k"
                :disabled="!k.isi.length"
                @click="bukaKurang = bukaKurang === k.k ? '' : k.k"
              >
                <span class="min-w-0 flex-1 text-highlighted lg:max-w-3xl">{{ k.label }}</span>
                <b class="num text-right text-highlighted">{{ k.isi.length }}</b>
                <UIcon
                  :name="bukaKurang === k.k ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
                  class="size-4 shrink-0 text-muted"
                  :class="k.isi.length ? '' : 'invisible'"
                />
              </button>
              <div
                v-if="bukaKurang === k.k && k.isi.length"
                class="pb-3 pl-3 lg:col-span-full"
              >
                <KlienDaftar
                  :baris="k.isi"
                  @lihat="(id) => kartu?.lihat(id)"
                />
              </div>
            </li>
            <li
              v-if="dobel"
              class="flex items-center gap-3 py-3 lg:col-span-full lg:grid lg:grid-cols-subgrid"
            >
              <span class="min-w-0 flex-1 text-highlighted lg:max-w-3xl">Kemungkinan data dobel</span>
              <b class="num text-right text-highlighted">{{ dobel }}</b>
              <UButton
                v-if="canView('crm')"
                label="Periksa"
                color="neutral"
                variant="outline"
                size="xs"
                @click="keTabel({})"
              />
            </li>
          </ul>
        </AppPanel>
      </template>
    </MarketingGerbang>

    <KlienKartu ref="kartu" />
  </AppPage>
</template>
