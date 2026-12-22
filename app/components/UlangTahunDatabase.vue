<!--
  Every client on the Database & Ulang Tahun Klien page (owner, 21 Dec 2026: "database dan ulang tahun
  jadiin satu page"). The same Marketing rows as Database Client, seen from the relationship side:
  the next birthday, how close the client is, the last contact and the next follow up. Search and the
  relation filter are Database Client's own; the birthday filter is this page's. Opening a row is the
  parent's (the client's own card).
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { ClientMkt, KolomMkt } from '~/utils/marketing'
import type { HubunganKlien, SaringUltah } from '~/utils/ulang-tahun'
import { OPSI_RELASI_MKT, saringClientMkt, tglMkt } from '~/utils/marketing'
import { OPSI_SARING_ULTAH, cocokSaringUltah, sisaUltah, ultahBerikut } from '~/utils/ulang-tahun'
import { perusahaanMkt } from '~/utils/marketing-profil'
import { fTglP } from '~/utils/format'

const props = defineProps<{
  clients: ClientMkt[]
  hari: string
  hubungan: (c: ClientMkt) => HubunganKlien
}>()
const emit = defineEmits<{ lihat: [id: string] }>()

const { data: st } = useStateMkt()

const SEMUA = '__semua'
const f = useState('ultah-klien-filter', () => ({ q: '', rel: '', ultah: '' as SaringUltah }))
const fRel = computed({ get: () => f.value.rel || SEMUA, set: (v: string) => {
  f.value.rel = v === SEMUA ? '' : v
} })
const fUltah = computed({ get: () => f.value.ultah || SEMUA, set: (v: string) => {
  f.value.ultah = (v === SEMUA ? '' : v) as SaringUltah
} })
const opsiRel = [{ value: SEMUA, label: 'Semua klien' }, ...OPSI_RELASI_MKT]
const opsiUltah = OPSI_SARING_ULTAH.map(o => ({ value: o.value || SEMUA, label: o.label }))

const namaUser = (id?: string) => st.value.users.find(u => u.id === id)?.name ?? '—'
const sisa = (c: ClientMkt) => sisaUltah(c.birthday, props.hari)
const URUT_HUBUNGAN: Record<HubunganKlien, number> = { vip: 0, repeat: 1, deal: 2, baru: 3 }
const LABEL_HUBUNGAN: Record<HubunganKlien, { label: string, icon: string, color: 'gold' | 'success' | 'neutral' }> = {
  vip: { label: 'Klien VIP', icon: 'i-lucide-star', color: 'gold' },
  repeat: { label: 'Repeat', icon: 'i-lucide-repeat', color: 'gold' },
  deal: { label: 'Pernah deal', icon: 'i-lucide-handshake', color: 'success' },
  baru: { label: 'Belum deal', icon: 'i-lucide-circle-dashed', color: 'neutral' },
}

const KOL: KolomMkt<ClientMkt>[] = [
  { k: 'nama', t: 'Klien', v: c => (perusahaanMkt(c) || c.nama), def: true },
  { k: 'kontak', t: 'Kontak', v: c => c.hp },
  { k: 'ultah', t: 'Ulang tahun', v: c => sisa(c) },
  { k: 'hubungan', t: 'Hubungan', v: c => URUT_HUBUNGAN[props.hubungan(c)] },
  { k: 'pic', t: 'Marketing PIC', v: c => namaUser(c.mktPIC) },
  { k: 'kontakAkhir', t: 'Kontak terakhir', v: c => c.lastContact, turun: true },
  { k: 'fu', t: 'Next FU', v: c => c.nextFU },
]
const tbl = useTabelMkt('ultah-klien', KOL, () => `${f.value.q}|${f.value.rel}|${f.value.ultah}`)
const data = computed(() => saringClientMkt(props.clients, st.value.events, { q: f.value.q, rel: f.value.rel, source: '' })
  .filter(c => cocokSaringUltah(c, f.value.ultah, props.hari)))
const hal = computed(() => tbl.potong(tbl.susun(data.value)))

/** "14 Jan" over "12 hari lagi"; one line saying it is missing when there is no usable date. */
function ultah(c: ClientMkt): { tgl: string, kapan: string } | null {
  const n = sisa(c)
  const tgl = ultahBerikut(c.birthday, props.hari)
  if (n === null || !tgl) return null
  return { tgl: fTglP(tgl), kapan: n === 0 ? 'Hari ini' : n === 1 ? 'Besok' : `${n} hari lagi` }
}

const kolom: TableColumn<ClientMkt>[] = [
  { id: 'nama', header: tbl.kepala('nama', 'Klien'), meta: { class: { th: 'min-w-[160px]', td: 'min-w-[160px] max-w-[240px]' } } },
  { id: 'kontak', header: tbl.kepala('kontak', 'Kontak'), meta: { class: { th: 'w-32', td: 'w-32' } } },
  { id: 'ultah', header: tbl.kepala('ultah', 'Ulang tahun'), meta: { class: { th: 'w-28', td: 'w-28 whitespace-nowrap' } } },
  { id: 'hubungan', header: tbl.kepala('hubungan', 'Hubungan'), meta: { class: { th: 'w-32', td: 'w-32' } } },
  { id: 'pic', header: tbl.kepala('pic', 'Marketing PIC'), meta: { class: { th: 'w-28', td: 'w-28' } } },
  { id: 'kontakAkhir', header: tbl.kepala('kontakAkhir', 'Kontak terakhir'), meta: { class: { th: 'w-28', td: 'w-28 whitespace-nowrap' } } },
  { id: 'fu', header: tbl.kepala('fu', 'Next FU'), meta: { class: { th: 'w-24', td: 'w-24 whitespace-nowrap' } } },
  { id: 'buka', header: '', meta: { class: { th: 'w-10', td: 'w-10' } } },
]
</script>

<template>
  <div>
    <AppPanel>
      <div class="flex flex-wrap items-center gap-3">
        <UInput
          v-model="f.q"
          type="search"
          icon="i-lucide-search"
          placeholder="Cari nama, perusahaan, kontak..."
          class="w-full sm:w-72"
        />
        <USelect
          v-model="fRel"
          :items="opsiRel"
          class="w-full sm:w-60"
          aria-label="Hubungan"
        />
        <USelect
          v-model="fUltah"
          :items="opsiUltah"
          class="w-full sm:w-64"
          aria-label="Tanggal lahir"
        />
      </div>
    </AppPanel>

    <AppPanel flush>
      <p
        v-if="!data.length"
        class="p-8 text-center text-sm text-muted"
      >
        <b class="block text-base text-highlighted">Tidak ada klien</b>
        {{ clients.length ? 'Ubah pencarian atau saringannya.' : 'Belum ada klien di Database Client.' }}
      </p>
      <template v-else>
        <AppTabel
          :halaman="false"
          :data="hal"
          :columns="kolom"
          class="hidden lg:block"
          :ui="{ root: 'overflow-x-auto', base: 'w-full table-auto', thead: 'bg-table-head', th: 'px-3 py-2.5 text-[11px] whitespace-nowrap text-table-head-text', td: 'px-3 py-2.5 text-xs whitespace-normal align-top', tr: 'cursor-pointer' }"
          @select="(_e: Event, r: { original: ClientMkt }) => emit('lihat', r.original.id)"
        >
          <template #nama-cell="{ row }">
            <p class="text-base font-bold break-words text-highlighted [overflow-wrap:anywhere]">
              {{ perusahaanMkt(row.original) || row.original.nama }}
            </p>
            <p class="text-xs break-words text-muted [overflow-wrap:anywhere]">
              {{ perusahaanMkt(row.original) ? row.original.nama : 'Perorangan' }}
            </p>
          </template>
          <template #kontak-cell="{ row }">
            <p class="text-xs break-words [overflow-wrap:anywhere]">
              {{ row.original.hp || '—' }}
            </p>
            <p class="text-xs break-words text-muted [overflow-wrap:anywhere]">
              {{ row.original.email || row.original.ig || '' }}
            </p>
          </template>
          <template #ultah-cell="{ row }">
            <template v-if="ultah(row.original)">
              <span class="num block">{{ ultah(row.original)!.tgl }}</span>
              <span
                class="block text-xs"
                :class="sisa(row.original)! <= 7 ? 'font-semibold text-gold-deep' : 'text-muted'"
              >{{ ultah(row.original)!.kapan }}</span>
            </template>
            <span
              v-else
              class="text-muted"
            >Belum diisi</span>
          </template>
          <template #hubungan-cell="{ row }">
            <AppStatus
              :color="LABEL_HUBUNGAN[hubungan(row.original)].color"
              :icon="LABEL_HUBUNGAN[hubungan(row.original)].icon"
              size="sm"
            >
              {{ LABEL_HUBUNGAN[hubungan(row.original)].label }}
            </AppStatus>
          </template>
          <template #pic-cell="{ row }">
            <span class="block min-w-0 break-words [overflow-wrap:anywhere]">{{ namaUser(row.original.mktPIC) }}</span>
          </template>
          <template #kontakAkhir-cell="{ row }">
            <span class="num">{{ tglMkt(row.original.lastContact) }}</span>
          </template>
          <template #fu-cell="{ row }">
            <span class="num">{{ tglMkt(row.original.nextFU) }}</span>
          </template>
          <template #buka-cell>
            <UIcon
              name="i-lucide-chevron-right"
              class="size-4 text-muted"
            />
          </template>
        </AppTabel>

        <ul class="divide-y divide-default lg:hidden">
          <li
            v-for="c in hal"
            :key="c.id"
          >
            <button
              type="button"
              class="flex w-full items-start justify-between gap-3 p-4 text-left hover:bg-muted"
              @click="emit('lihat', c.id)"
            >
              <span class="min-w-0">
                <span class="block text-base font-bold break-words text-highlighted">{{ perusahaanMkt(c) || c.nama }}</span>
                <span class="block text-xs break-words text-muted">{{ [perusahaanMkt(c) ? c.nama : 'Perorangan', c.hp].filter(Boolean).join(' · ') }}</span>
                <span class="mt-1.5 flex flex-wrap gap-1">
                  <AppStatus
                    :color="LABEL_HUBUNGAN[hubungan(c)].color"
                    :icon="LABEL_HUBUNGAN[hubungan(c)].icon"
                    size="sm"
                  >{{ LABEL_HUBUNGAN[hubungan(c)].label }}</AppStatus>
                </span>
              </span>
              <span class="shrink-0 text-right text-xs">
                <span
                  v-if="ultah(c)"
                  class="block"
                >
                  <span class="num block font-semibold">{{ ultah(c)!.tgl }}</span>
                  <span :class="sisa(c)! <= 7 ? 'font-semibold text-gold-deep' : 'text-muted'">{{ ultah(c)!.kapan }}</span>
                </span>
                <span
                  v-else
                  class="block text-muted"
                >Tgl lahir kosong</span>
                <span
                  v-if="c.nextFU"
                  class="mt-1 block text-muted"
                >FU {{ tglMkt(c.nextFU) }}</span>
              </span>
            </button>
          </li>
        </ul>
        <MarketingPager
          v-model="tbl.hal.value"
          :total="data.length"
        />
      </template>
    </AppPanel>
  </div>
</template>
