<!--
  Marketing › Ulang tahun klien › Lengkapi tanggal lahir (until 23 Dec 2026 a screen of the card Database & Ulang
  Tahun Klien, /ulang_tahun/lengkapi): every Marketing client without a usable birth date, the
  ones with the most events first. Picking a date saves it at once and the row leaves the list; a
  wrong pick is corrected in the client's own form (Database Klien, or the name on the birthday page).
  At a company client the date asked for is the PIC's (orangUltah), so the row leads with the person (24 Dec 2026).
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { ClientMkt } from '~/utils/marketing'
import { menangClientMkt } from '~/utils/marketing'
import { perusahaanMkt } from '~/utils/marketing-profil'
import { orangUltah } from '~/utils/ulang-tahun'

definePageMeta({ access: ['marketing'] })

const { data: st, error } = useStateMkt()
const { hari, belumLengkap, bolehUbah, sibuk, isiTanggalLahir } = useUlangTahun()

const q = ref('')
const nEvent = (c: ClientMkt) => menangClientMkt(st.value.events, c.id).length
const namaPic = (id?: string) => st.value.users.find(u => u.id === id)?.name ?? '—'
/** Whose birth date is asked for: the person, the PIC at a company client. */
const orang = (c: ClientMkt) => orangUltah(c) || (perusahaanMkt(c) ? 'PIC belum diisi' : c.nama)
const daftar = computed(() => {
  const cari = q.value.trim().toLowerCase()
  return belumLengkap.value
    .filter(c => !cari || `${c.nama} ${c.perusahaan ?? ''} ${c.pic ?? ''} ${c.hp ?? ''}`.toLowerCase().includes(cari))
    .sort((a, b) => nEvent(b) - nEvent(a) || orang(a).localeCompare(orang(b), 'id'))
})
/** The phone cards page on their own; the table (AppTabel) pages and sorts itself. */
const kartu = useHalamanTabel(() => daftar.value)
watch(q, () => {
  kartu.hal.value = 1
})

const kolom: TableColumn<ClientMkt>[] = [
  { id: 'nama', accessorFn: c => orang(c), header: 'Klien' },
  { id: 'hp', accessorFn: c => c.hp, header: 'Kontak' },
  { id: 'event', accessorFn: c => nEvent(c), header: 'Event' },
  { id: 'pic', accessorFn: c => namaPic(c.mktPIC), header: 'Marketing PIC' },
  { id: 'lahir', header: 'Tanggal lahir', meta: { class: { th: 'w-64', td: 'w-64' } } },
]
/** The calendar opens on the 1990s instead of today: most birth dates are decades back. */
const MULAI = '1995-01-01'
</script>

<template>
  <AppPage
    title="Lengkapi tanggal lahir"
    description="Pilih tanggalnya, langsung tersimpan. Setelah terisi, klien otomatis muncul di daftar ulang tahun."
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
        :title="`Gagal memuat data klien: ${apiErrorMessage(error)}`"
        class="mb-5"
      />
      <UAlert
        v-else-if="!bolehUbah && belumLengkap.length"
        color="info"
        variant="subtle"
        icon="i-lucide-info"
        title="Kamu hanya bisa melihat daftar ini. Mengisinya butuh hak ubah Database Klien (Marketing › Kelola Akses)."
        class="mb-5"
      />

      <AppPanel v-if="belumLengkap.length">
        <UInput
          v-model="q"
          type="search"
          icon="i-lucide-search"
          placeholder="Cari nama, perusahaan, atau nomor HP"
          class="w-full sm:w-80"
        />
      </AppPanel>

      <AppPanel flush>
        <p
          v-if="!daftar.length"
          class="p-8 text-center text-sm text-muted"
        >
          <b class="block text-base text-highlighted">{{ q.trim() ? 'Tidak ditemukan' : 'Semua klien sudah lengkap' }}</b>
          {{ q.trim() ? 'Coba nama atau nomor lain.' : 'Tidak ada klien yang tanggal lahirnya masih kosong.' }}
        </p>
        <template v-else>
          <!-- Rows are kept by client, not by position: when one is saved and leaves the list, a calendar
               already open below it must stay with its own client. -->
          <AppTabel
            :data="daftar"
            :columns="kolom"
            satuan="klien"
            :get-row-id="(c: ClientMkt) => c.id"
            class="hidden lg:block"
          >
            <template #nama-cell="{ row }">
              <b class="block text-highlighted">{{ orang(row.original) }}</b>
              <span class="text-sm text-muted">{{ perusahaanMkt(row.original) || 'Perorangan' }}</span>
            </template>
            <template #hp-cell="{ row }">
              <span class="num">{{ row.original.hp || '—' }}</span>
            </template>
            <template #event-cell="{ row }">
              <span class="num">{{ nEvent(row.original) }}</span>
            </template>
            <template #pic-cell="{ row }">
              {{ namaPic(row.original.mktPIC) }}
            </template>
            <template #lahir-cell="{ row }">
              <AppTanggal
                :model-value="''"
                :max="hari"
                :mulai="MULAI"
                :disabled="!bolehUbah || sibuk.has(row.original.id)"
                :placeholder="sibuk.has(row.original.id) ? 'Menyimpan…' : 'Pilih tanggal lahir'"
                :aria-label="`Tanggal lahir ${orang(row.original)}`"
                @update:model-value="(v?: string) => v && isiTanggalLahir(row.original, v)"
              />
              <span
                v-if="row.original.birthday"
                class="mt-1 block text-xs text-muted"
              >Tertulis "{{ row.original.birthday }}", tidak terbaca sebagai tanggal.</span>
            </template>
          </AppTabel>

          <ul class="divide-y divide-default lg:hidden">
            <li
              v-for="c in kartu.rows.value"
              :key="c.id"
              class="p-4"
            >
              <b class="block text-highlighted">{{ orang(c) }}</b>
              <span class="num mb-2.5 block text-sm text-muted">{{ [perusahaanMkt(c), c.hp, `${nEvent(c)} event`].filter(Boolean).join(' · ') }}</span>
              <AppTanggal
                :model-value="''"
                :max="hari"
                :mulai="MULAI"
                :disabled="!bolehUbah || sibuk.has(c.id)"
                :placeholder="sibuk.has(c.id) ? 'Menyimpan…' : 'Pilih tanggal lahir'"
                :aria-label="`Tanggal lahir ${orang(c)}`"
                @update:model-value="(v?: string) => v && isiTanggalLahir(c, v)"
              />
              <span
                v-if="c.birthday"
                class="mt-1 block text-xs text-muted"
              >Tertulis "{{ c.birthday }}", tidak terbaca sebagai tanggal.</span>
            </li>
          </ul>
          <AppPager
            v-model:page="kartu.hal.value"
            v-model:per="kartu.per.value"
            :total="kartu.total.value"
            satuan="klien"
            class="lg:hidden"
          />
        </template>
      </AppPanel>
    </MarketingGerbang>
  </AppPage>
</template>
