<!--
  Marketing › Ulang tahun klien: the birthday page of the owner's Database Klien file
  (public/database-klien/app.html, P.ultah) on Marketing's real clients. Same order: today, tomorrow,
  7 days, 30 days, then up to 60 days (owner, 25 Dec 2026); at the side a month calendar and how many clients still
  lack a birth date.

  Until 23 Dec 2026 this was the card "Database & Ulang Tahun Klien" (/ulang_tahun), with a second panel
  listing every client. It moved here as a tab of Marketing › Database Client (owner: fewer pages for marketing),
  whose table gained the birthday line, ordering and filter, and the old card was removed. Later that day
  Database Client moved to the Database Klien card (pages/klien); this page stayed in Marketing as a feature.

  Company anniversaries (profile "HUT perusahaan", Dec 2026) sit in the same groups and calendar as the
  birthdays, marked as such, with their own greeting text (Pesan ucapan › HUT perusahaan).

  Not here, because the server for it does not exist yet: the greeting that sends itself every morning.
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import type { BarisUltah } from '~/utils/ulang-tahun'
import { SAMPAI_ULTAH, bacaUsulanHadiahMkt, kelompokUltah } from '~/utils/ulang-tahun'

definePageMeta({ access: ['marketing'] })

const { data: st, error } = useStateMkt()
const {
  hari, clients, baris, belumLengkap, bolehUbah, selesai, tingkat, pernahDeal, pesan, pesanHut, pesanUntuk, sibuk,
  catatUcapan, batalUcapan, ubahHadiah, simpanPesan,
} = useUlangTahun()

const kelompok = computed(() => kelompokUltah(baris.value))
/** "2 orang · 1 perusahaan": a group holds birthdays and company anniversaries. */
function hitungIsi(isi: BarisUltah[]) {
  const hut = isi.filter(b => b.hut).length
  const orang = isi.length - hut
  return [orang && `${orang} orang`, hut && `${hut} perusahaan`].filter(Boolean).join(' · ') || undefined
}
const jumlah = (dari: number, sampai: number) => baris.value.filter(b => b.sisa >= dari && b.sisa <= sampai).length
const hariIniN = computed(() => jumlah(0, 0))
const belumUcap = computed(() => baris.value.filter(b => b.sisa === 0 && !b.catatan?.ucap).length)
const terisi = computed(() => clients.value.length - belumLengkap.value.length)
const eventAkhir = (c: ClientMkt) => selesai(c).map(e => String(e.tanggal ?? '')).sort().at(-1) || undefined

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
  tingkat: tingkat(b.c),
  pernahDeal: pernahDeal(b.c),
  nEvent: selesai(b.c).length,
  eventAkhir: eventAkhir(b.c),
  pesan: pesanUntuk(b.c, b.hut),
  usulan: usulan.value[b.hut ? 'hut' : tingkat(b.c)],
  bolehUbah: bolehUbah.value,
  sibuk: sibuk.value.has(b.c.id),
})
</script>

<template>
  <AppPage
    title="Ulang tahun klien"
    description="Siapa yang ulang tahun (dan HUT perusahaannya) dua bulan ke depan, serta ucapan dan hadiahnya."
  >
    <template #actions>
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
          label="60 hari ke depan"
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

      <div class="grid items-start lg:grid-cols-[minmax(0,1.75fr)_minmax(300px,1fr)] lg:gap-6">
        <div class="min-w-0">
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
              Tidak ada klien atau perusahaan yang ulang tahun hari ini.
            </p>
            <ul
              v-else
              class="divide-y divide-default"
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
            :clients="clients"
            :hari="hari"
            @lihat="lihat"
          />
          <AppPanel
            v-if="belumLengkap.length"
            :title="`${belumLengkap.length} klien belum punya tanggal lahir`"
            description="Tanpa tanggal lahir, mereka tidak muncul di halaman ini."
          >
            <UButton
              label="Lengkapi tanggal lahir"
              icon="i-lucide-calendar-plus"
              :color="terisi ? 'neutral' : 'primary'"
              :variant="terisi ? 'outline' : 'solid'"
              to="/marketing/ultah/lengkapi"
            />
          </AppPanel>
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
