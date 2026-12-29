<!--
  Marketing › Ulang tahun klien: the birthday page of the owner's Database Klien file
  (public/database-klien/app.html, P.ultah) on Marketing's real clients. Same order: today, tomorrow,
  7 days, then up to 30 days (the user, 29 Dec 2026); at the side a month calendar and how many clients still
  lack a birth date.

  Until 23 Dec 2026 this was the card "Database & Ulang Tahun Klien" (/ulang_tahun), with a second panel
  listing every client. It moved here as a tab of Marketing › Database Client (owner: fewer pages for marketing),
  whose table gained the birthday line, ordering and filter, and the old card was removed. Later that day
  Database Client moved to the Database Klien card (pages/klien); this page stayed in Marketing as a feature.

  Company anniversaries (profile "HUT perusahaan", Dec 2026) sit in the same groups and calendar as the
  birthdays, marked as such, with their own greeting text (Pesan ucapan › HUT perusahaan).

  Not here, because the server for it does not exist yet: the greeting that sends itself every morning.

  The list column is a size container (28 Dec 2026, the owner: the buttons closer to the text, not at the far right):
  from lg up, once it is at least 48rem wide, each group's list becomes a three-column grid (text, gift and greeting,
  empty rest) that UlangTahunBaris rows join as subgrids, so the gift select and "Ucapkan" line up right after the
  text. Keyed to the column, not the screen, because the calendar shares the row: at 1024-1550px (sidebar open) the
  column is 390-760px and three columns would squeeze the names, so the rows keep wrapping there.
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import type { BarisUltah } from '~/utils/ulang-tahun'
import { tglMkt } from '~/utils/marketing'
import { SAMPAI_ULTAH, bacaUsulanHadiahMkt, kelompokUltah, pesanMenjelangUltah } from '~/utils/ulang-tahun'

definePageMeta({ access: ['marketing'] })

const { data: st, error } = useStateMkt()
const { saya } = useAksesMkt()
const {
  hari, clients, baris, belumLengkap, bolehUbah, selesai, tingkat, pernahDeal, pesan, pesanHut, pesanUntuk, sibuk,
  catatUcapan, batalUcapan, ubahHadiah, simpanPesan,
} = useUlangTahun()
// The level and activity tags beside each name, worked out once for the whole page (KlienTanda).
const tandaKlien = useTandaKlienMkt()

// Company (its anniversary and its contact's birthday) or person: the groups, board, figures and calendar follow.
const { jenis, cocokJenis } = useJenisKlienMkt()
const tersaring = computed(() => baris.value.filter(b => cocokJenis(b.c)))
const klienKalender = computed(() => clients.value.filter(cocokJenis))
const kelompok = computed(() => kelompokUltah(tersaring.value))
/** "2 orang · 1 perusahaan": a group holds birthdays and company anniversaries. */
function hitungIsi(isi: BarisUltah[]) {
  const hut = isi.filter(b => b.hut).length
  const orang = isi.length - hut
  return [orang && `${orang} orang`, hut && `${hut} perusahaan`].filter(Boolean).join(' · ') || undefined
}
const jumlah = (dari: number, sampai: number) => tersaring.value.filter(b => b.sisa >= dari && b.sisa <= sampai).length
const hariIniN = computed(() => jumlah(0, 0))
const belumUcap = computed(() => tersaring.value.filter(b => b.sisa === 0 && !b.catatan?.ucap).length)
const terisi = computed(() => clients.value.length - belumLengkap.value.length)
const eventAkhir = (c: ClientMkt) => selesai(c).map(e => String(e.tanggal ?? '')).sort().at(-1) || undefined

// ---- Kanban: the same rows in columns of today, 7 and 30 days ----
const tampilan = useTampilanMkt('ultah')
const kolomKanban = computed(() => ([[0, 0, 'Hari ini'], [1, 7, '7 hari ke depan'], [8, SAMPAI_ULTAH, '30 hari ke depan']] as const)
  .map(([dari, sampai, title]) => ({
    id: title,
    title,
    items: tersaring.value.filter(b => b.sisa >= dari && b.sisa <= sampai).map(b => ({ id: `${b.hut ? 'hut' : 'ultah'}:${b.c.id}`, b })),
  })))

// ---- sheets: the client's own card, as in Database Klien ----
const pesanBuka = ref(false)
const detailId = ref<string | null>(null)
const detailBuka = ref(false)
const formBuka = ref(false)
const formClient = ref<ClientMkt | null>(null)
const fuBuka = ref(false)
function lihat(id: string) {
  detailId.value = id
  detailBuka.value = true
}
function baru() {
  formClient.value = null
  formBuka.value = true
}
function edit(c: ClientMkt) {
  detailBuka.value = false
  formClient.value = c
  formBuka.value = true
}
function followUp(id: string) {
  detailBuka.value = false
  detailId.value = id
  fuBuka.value = true
}
const usulan = computed(() => bacaUsulanHadiahMkt(st.value.settings.usulanHadiah))
const isiBaris = (b: BarisUltah) => ({
  b,
  // A company anniversary is the same client: the same tags.
  tandaKlien: tandaKlien(b.c.id),
  pernahDeal: pernahDeal(b.c),
  nEvent: selesai(b.c).length,
  eventAkhir: eventAkhir(b.c),
  pesan: pesanUntuk(b.c, b.hut),
  menjelang: pesanMenjelangUltah(b, String(saya.value?.user.name ?? ''), tglMkt(b.tgl)),
  usulan: usulan.value[b.hut ? 'hut' : tingkat(b.c)],
  bolehUbah: bolehUbah.value,
  sibuk: sibuk.value.has(b.c.id),
})
</script>

<template>
  <AppPage
    title="Ulang tahun klien"
    description="Siapa yang ulang tahun (dan HUT perusahaannya) sebulan ke depan, serta ucapan dan hadiahnya."
  >
    <template #actions>
      <AppSeg
        v-model="tampilan"
        :options="OPSI_TAMPILAN_MKT"
        size="sm"
        aria-label="Tampilan"
      />
      <UButton
        v-if="bolehUbah"
        label="Tambah klien"
        icon="i-lucide-user-plus"
        color="primary"
        @click="baru"
      />
      <UButton
        v-if="bolehUbah"
        label="Pesan ucapan"
        icon="i-lucide-message-square-text"
        color="neutral"
        variant="outline"
        @click="pesanBuka = true"
      />
      <UButton
        v-if="belumLengkap.length"
        :label="`Lengkapi tanggal lahir (${belumLengkap.length})`"
        icon="i-lucide-calendar-plus"
        color="neutral"
        variant="outline"
        to="/marketing/ultah/lengkapi"
        :title="`${belumLengkap.length} klien belum punya tanggal lahir, jadi tidak muncul di halaman ini`"
      />
    </template>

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

      <AppSeg
        v-model="jenis"
        :options="OPSI_JENIS_KLIEN_MKT"
        size="sm"
        aria-label="Jenis klien"
        class="mb-4"
      />

      <AppStatGrid
        :count="4"
        ringkas
      >
        <AppStat
          label="Hari ini"
          :value="hariIniN"
          icon="i-lucide-cake"
          :sub="!hariIniN ? 'tidak ada yang ulang tahun' : belumUcap ? `${belumUcap} belum diucapkan` : 'semua sudah diucapkan'"
        />
        <AppStat
          label="7 hari ke depan"
          :value="jumlah(1, 7)"
          icon="i-lucide-calendar-days"
          tone="info"
          sub="mulai besok"
        />
        <AppStat
          label="30 hari ke depan"
          :value="jumlah(1, SAMPAI_ULTAH)"
          icon="i-lucide-calendar-heart"
          tone="success"
          sub="mulai besok"
        />
        <AppStat
          label="Tanggal lahir terisi"
          :value="terisi"
          :satuan="`/ ${clients.length}`"
          icon="i-lucide-users"
          tone="warning"
          :sub="belumLengkap.length ? `${belumLengkap.length} klien belum terisi` : 'semua klien lengkap'"
        />
      </AppStatGrid>

      <AppKanban
        v-if="tampilan === 'kanban'"
        :columns="kolomKanban"
        :can-drag="false"
        list-class="lg:max-h-[72dvh]"
        class="mb-6"
      >
        <template #card="{ item }">
          <UlangTahunBaris
            v-bind="isiBaris(item.b)"
            kartu
            @lihat="lihat(item.b.c.id)"
            @ucap="catatUcapan(item.b)"
            @batal="batalUcapan(item.b)"
            @hadiah="(nilai, label) => ubahHadiah(item.b, nilai, label)"
          />
        </template>
      </AppKanban>

      <div
        class="grid items-start lg:gap-6"
        :class="tampilan === 'daftar' ? 'lg:grid-cols-[minmax(0,1.75fr)_minmax(300px,1fr)]' : 'lg:grid-cols-[minmax(0,34rem)]'"
      >
        <div
          v-if="tampilan === 'daftar'"
          class="@container min-w-0"
        >
          <AppPanel
            v-for="g in kelompok"
            :key="g.key"
            :title="g.judul"
            :count="hitungIsi(g.isi)"
          >
            <p
              v-if="!g.isi.length"
              class="text-sm text-muted"
            >
              Tidak ada klien atau perusahaan yang ulang tahun {{ g.key === 'hari-ini' ? 'hari ini' : `dalam ${g.judul}` }}.
            </p>
            <ul
              v-else
              class="divide-y divide-default lg:@3xl:grid lg:@3xl:grid-cols-[minmax(0,max-content)_auto_1fr] lg:@3xl:gap-x-8"
            >
              <UlangTahunBaris
                v-for="b in g.isi"
                :key="`${b.hut ? 'hut' : 'ultah'}:${b.c.id}`"
                v-bind="isiBaris(b)"
                @lihat="lihat(b.c.id)"
                @ucap="catatUcapan(b)"
                @batal="batalUcapan(b)"
                @hadiah="(nilai, label) => ubahHadiah(b, nilai, label)"
              />
            </ul>
          </AppPanel>
        </div>

        <div class="min-w-0">
          <UlangTahunKalender
            :clients="klienKalender"
            :hari="hari"
            @lihat="lihat"
          />
        </div>
      </div>
    </MarketingGerbang>

    <UlangTahunPesan
      v-model:open="pesanBuka"
      :pesan="pesan"
      :pesan-hut="pesanHut"
      :simpan="simpanPesan"
    />
    <MarketingClientDetail
      v-model:open="detailBuka"
      :client-id="detailId"
      @edit="edit"
      @follow-up="followUp"
    />
    <MarketingClientForm
      v-model:open="formBuka"
      :client="formClient"
    />
    <MarketingFollowUp
      v-model:open="fuBuka"
      :client-id="detailId"
    />
  </AppPage>
</template>
