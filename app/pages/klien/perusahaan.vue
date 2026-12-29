<!--
  Database Klien › Perusahaan (owner, 25 Dec 2026, from the owner's CRM file): clients grouped by company, with
  every contact's events added up. "PT Maju" and "Maju" read as one; the other spellings are shown so they can be
  tidied on the clients. Nothing is stored. Rules: utils/klien-kelompok.ts.
  From lg up the company rows share one grid (each row and its button a subgrid): the total and last event sit right
  after the widest company (at most 48rem), not at the far right (28 Dec 2026, the owner: the rows "masih memanjang").
-->
<script setup lang="ts">
import type { BarisKlien } from '~/components/KlienDaftar.vue'
import type { PerusahaanKlienMkt } from '~/utils/klien-kelompok'
import { perusahaanKlienMkt } from '~/utils/klien-kelompok'
import { KEAKTIFAN_MKT, TINGKAT_MKT } from '~/utils/marketing-tingkat'
import { LABEL_IZIN_WA_MKT, orangMkt, tulisHutMkt } from '~/utils/marketing-profil'
import { eventFinance } from '~/utils/marketing-uang'
import { rentangTglMkt, tglMkt } from '~/utils/marketing'
import { ikonStatusMkt, warnaStatusMkt } from '~/utils/status-marketing'
import { hariIni, rupiah } from '~/utils/format'

definePageMeta({ access: ['marketing'] })

const { data: st, error } = useStateMkt()
const { can } = useAksesMkt()
const { aturan } = useTingkatKlienMkt()
const hari = hariIni()
const kartu = useTemplateRef<{ lihat: (id: string) => void }>('kartu')

const semua = computed(() => perusahaanKlienMkt(st.value.clients, st.value.events, st.value.settings, aturan.value, hari,
  e => eventFinance(e, st.value.settings).grand))
const q = ref('')
const SEMUA = '__semua'
const industri = ref(SEMUA)
const opsiIndustri = computed(() => [
  { value: SEMUA, label: 'Semua industri' },
  ...[...new Set(semua.value.map(p => p.industri).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id')).map(v => ({ value: v, label: v })),
])
const daftar = computed(() => {
  const cari = q.value.trim().toLowerCase()
  return semua.value.filter(p => (industri.value === SEMUA || p.industri === industri.value)
    && (!cari || [p.nama, ...p.ejaan, ...p.anggota.flatMap(c => [c.nama, c.pic ?? ''])].join(' ').toLowerCase().includes(cari)))
})
const LANGKAH = 25
const tampil = ref(LANGKAH)
watch([q, industri], () => (tampil.value = LANGKAH))

// ---- one company ----
const buka = ref(false)
const kunci = ref('')
const satu = computed(() => semua.value.find(p => p.kunci === kunci.value) ?? null)
function lihat(p: PerusahaanKlienMkt) {
  kunci.value = p.kunci
  buka.value = true
}
const kontak = computed<BarisKlien[]>(() => (satu.value?.anggota ?? []).map(c => ({
  c,
  ket: [
    [orangMkt(c) || 'PIC belum diisi', c.jabatan].filter(Boolean).join(' · '),
    [c.hp || 'tanpa nomor', LABEL_IZIN_WA_MKT[c.izinWa === 'ya' || c.izinWa === 'tidak' ? c.izinWa : '']].join(' · '),
  ],
})))
const riwayat = computed(() => {
  const ids = new Set(satu.value?.anggota.map(c => c.id))
  return st.value.events.filter(e => ids.has(e.clientId)).sort((a, b) => String(b.tanggal ?? '').localeCompare(String(a.tanggal ?? '')))
})
function keKartu(id: string) {
  buka.value = false
  kartu.value?.lihat(id)
}

// ---- broadcast ----
const siaranBuka = ref(false)
const awalSiaran = shallowRef<{ nama: string, ids: string[], ket: string } | null>(null)
function buatSiaran() {
  const p = satu.value
  if (!p) return
  awalSiaran.value = { nama: `${p.nama} ${tglMkt(hari)}`, ids: p.anggota.map(c => c.id), ket: `Perusahaan: ${p.nama}` }
  buka.value = false
  siaranBuka.value = true
}
</script>

<template>
  <AppPage
    title="Perusahaan"
    description="Klien dikelompokkan per perusahaan, dengan riwayat semua kontaknya dijumlahkan."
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
      <AppPanel
        v-else
        :title="`${daftar.length} perusahaan`"
        :description="`Total event selesai ${rupiah(daftar.reduce((n, p) => n + p.nilai, 0))}`"
      >
        <!-- The industry filter is a pill as wide as its words beside the search (28 Dec 2026, compact filters). -->
        <div class="mb-3 flex flex-wrap items-center gap-3">
          <UInput
            v-model="q"
            icon="i-lucide-search"
            placeholder="Cari perusahaan atau nama kontak"
            aria-label="Cari perusahaan"
            class="w-full min-w-0 sm:w-auto sm:flex-1"
          />
          <AppSaringBaris>
            <AppSaringPil
              v-model="industri"
              label="Industri"
              :items="opsiIndustri"
            />
          </AppSaringBaris>
        </div>
        <p
          v-if="!daftar.length"
          class="text-sm text-muted"
        >
          {{ semua.length ? 'Tidak ada perusahaan yang cocok.' : 'Belum ada klien dengan nama perusahaan.' }}
        </p>
        <ul
          v-else
          class="divide-y divide-default lg:grid lg:grid-cols-[minmax(0,max-content)_auto_1fr] lg:gap-x-8"
        >
          <li
            v-for="p in daftar.slice(0, tampil)"
            :key="p.kunci"
            class="lg:col-span-full lg:grid lg:grid-cols-subgrid"
          >
            <!-- A subgrid too, so the whole row stays one click area. -->
            <button
              type="button"
              class="flex w-full flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3 text-left lg:col-span-full lg:grid lg:grid-cols-subgrid lg:justify-start"
              @click="lihat(p)"
            >
              <span class="min-w-0 flex-1 basis-48 lg:max-w-3xl">
                <b class="block break-words text-highlighted">{{ p.nama }}</b>
                <span class="block text-xs text-muted">{{ [p.industri, `${p.anggota.length} kontak`, `${p.nEvent} event selesai`].filter(Boolean).join(' · ') }}</span>
                <span class="mt-1.5 flex flex-wrap gap-1.5">
                  <AppStatus
                    v-if="p.ringkas.tingkat !== 'baru'"
                    :color="TINGKAT_MKT[p.ringkas.tingkat].warna"
                    :icon="TINGKAT_MKT[p.ringkas.tingkat].icon"
                    size="sm"
                  >{{ TINGKAT_MKT[p.ringkas.tingkat].label }}</AppStatus>
                  <AppStatus
                    :color="KEAKTIFAN_MKT[p.ringkas.keaktifan].warna"
                    :icon="KEAKTIFAN_MKT[p.ringkas.keaktifan].icon"
                    size="sm"
                  >{{ KEAKTIFAN_MKT[p.ringkas.keaktifan].label }}</AppStatus>
                </span>
              </span>
              <span class="text-right">
                <span class="num block text-sm font-semibold text-highlighted">{{ p.nilai ? rupiah(p.nilai) : '—' }}</span>
                <span class="block text-xs text-muted">{{ p.ringkas.terakhir ? `terakhir ${tglMkt(p.ringkas.terakhir)}` : 'belum pernah event' }}</span>
              </span>
            </button>
          </li>
        </ul>
        <UButton
          v-if="daftar.length > tampil"
          :label="`Tampilkan lagi (${daftar.length - tampil})`"
          color="neutral"
          variant="outline"
          class="mt-3"
          @click="tampil += LANGKAH"
        />
      </AppPanel>
    </MarketingGerbang>

    <ResponsiveSheet
      v-model:open="buka"
      :title="satu?.nama ?? 'Perusahaan'"
      :description="satu ? [satu.industri, satu.hut && `HUT ${tulisHutMkt(satu.hut)}`].filter(Boolean).join(' · ') : ''"
      samping
    >
      <template v-if="satu">
        <div
          v-if="can('edit_client')"
          class="sticky top-0 z-10 -mx-4 flex flex-wrap gap-2 bg-muted px-4 py-3 sm:-mx-5 sm:px-5"
        >
          <UButton
            label="Broadcast ke kontak"
            icon="i-lucide-megaphone"
            @click="buatSiaran"
          />
        </div>
        <p
          v-if="satu.ejaan.length"
          class="mb-4 text-sm text-muted"
        >
          Ditulis juga: {{ satu.ejaan.join(', ') }}. Samakan lewat Edit di kartu klien.
        </p>
        <AppPanel
          title="Kontak"
          :count="satu.anggota.length"
          class="last:mb-0"
        >
          <KlienDaftar
            :baris="kontak"
            @lihat="keKartu"
          />
        </AppPanel>
        <AppPanel
          title="Riwayat Event"
          class="last:mb-0"
        >
          <p
            v-if="!riwayat.length"
            class="text-sm text-muted"
          >
            Belum ada event.
          </p>
          <ul
            v-else
            class="divide-y divide-default"
          >
            <li
              v-for="e in riwayat"
              :key="e.id"
            >
              <NuxtLink
                :to="`/marketing/event/${e.id}`"
                class="flex items-start justify-between gap-3 py-2"
              >
                <span class="min-w-0">
                  <b class="block break-words">{{ e.nama }}</b>
                  <span class="text-xs text-muted">{{ rentangTglMkt(e) }}</span>
                </span>
                <span class="shrink-0 text-right">
                  <AppStatus
                    :color="warnaStatusMkt(e.status)"
                    :icon="ikonStatusMkt(e.status)"
                    size="sm"
                  >{{ e.status }}</AppStatus>
                  <span class="num block text-xs text-muted">{{ rupiah(eventFinance(e, st.settings).grand) }}</span>
                </span>
              </NuxtLink>
            </li>
          </ul>
        </AppPanel>
      </template>
    </ResponsiveSheet>

    <KlienKartu ref="kartu" />
    <MarketingSiaranForm
      v-model:open="siaranBuka"
      :awal="awalSiaran"
      @tersimpan="(id) => navigateTo({ path: '/marketing/broadcast', query: { k: id } })"
    />
  </AppPage>
</template>
