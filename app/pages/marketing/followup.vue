<!--
  Marketing › Antrian Follow Up. Not in the old Office: added Dec 2026 (owner: develop the CRM).
  Three lists over the Marketing state, each row with WhatsApp and "Catat hasil":
    - Jadwal follow up: the planned dates that are overdue, due today, due in the coming 7 days, or up to 30 days
      (owner, 24 Dec 2026: "ngecek yang 30 hari ke depan"), grouped as Acara tahunan is.
    - Lead belum di-follow up: open opportunities with no next date (new leads nobody has called).
    - Acara tahunan: clients whose event of last year comes round again (Ramadan by the Hijri date),
      plus what their profile says: company anniversary (HUT) and the recurring events whose
      reminder is switched on in the client form (an event without a season on the month picked there).
      Grouped as Jadwal follow up is (owner, 23 Dec 2026): Terlambat, 7 hari, 30 hari, and the weeks after.
  Opened with the client data's right (layar crm, Database Klien); writing goes through the existing follow-up sheet,
  which stays on this page after saving so the queue can be worked from top to bottom.
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import type { BarisFuMkt, KelompokTahunanMkt, LeadTanpaJadwalMkt, SaranTahunanMkt, TandaAntrianMkt } from '~/utils/marketing-antrian'
import {
  acaraTahunanMkt, antrianFuMkt, jenisPeluangTahunanMkt, kelompokTahunanMkt, laluHariMkt, leadTanpaJadwalMkt, namaPeluangTahunanMkt, ringkasFuMkt, tanggalPeluangTahunanMkt,
  teksWaFuMkt, teksWaTahunanMkt, tulisUlangMkt, waktuFuMkt, waktuLeadMkt, waktuTahunanMkt,
} from '~/utils/marketing-antrian'
import { tglMkt } from '~/utils/marketing'
import { eventFinance } from '~/utils/marketing-uang'
import { hariIni, rupiah } from '~/utils/format'
import { ULTAH_ACARA_MKT, bacaPaxMkt, bulanHariLahirMkt, orangMkt, perusahaanMkt, tulisHutMkt } from '~/utils/marketing-profil'

definePageMeta({ access: ['marketing'] })

const route = useRoute()
const router = useRouter()
const { data: st, error } = useStateMkt()
const { saya, can } = useAksesMkt()
const hari = hariIni()
const bolehCatat = computed(() => can('edit_client'))
const pengirim = computed(() => String(saya.value?.user.name ?? ''))
const namaUser = (id?: string) => (id ? st.value.users.find(u => u.id === id)?.name ?? '' : '')
const judulKlien = (c?: ClientMkt) => perusahaanMkt(c) || c?.nama || 'Klien tidak ditemukan'
// The person under the company, as Database Klien shows it (the PIC when Nama only repeats the company).
const orangKlien = (c?: ClientMkt) => (perusahaanMkt(c) ? orangMkt(c) : '')

// ---- whose queue: a marketing person starts on their own, everyone else on all ----
const SEMUA = '__semua__'
const pilihPic = ref<string | null>(null)
const pic = computed<string>({
  get: () => pilihPic.value ?? (saya.value?.user.role === 'marketing' ? saya.value.user.id : SEMUA),
  set: (v) => {
    pilihPic.value = v
  },
})
const milik = (id?: string) => pic.value === SEMUA || id === pic.value
const q = ref('')
const cocok = (...teks: (string | undefined)[]) => {
  const k = q.value.trim().toLowerCase()
  return !k || teks.some(t => String(t ?? '').toLowerCase().includes(k))
}

// ---- the three lists, PIC first (the stat cards), then the search ----
const semuaFu = computed(() => antrianFuMkt(st.value.events, st.value.clients, st.value.followups, hari))
const semuaLead = computed(() => leadTanpaJadwalMkt(st.value.events, st.value.clients, st.value.followups, hari))
const semuaTahunan = computed(() => acaraTahunanMkt(st.value.events, st.value.clients, st.value.followups, hari))

const fuPic = computed(() => semuaFu.value.filter(b => milik(b.pic)))
const leadPic = computed(() => semuaLead.value.filter(r => milik(r.event.mktPIC)))
const tahunanPic = computed(() => semuaTahunan.value.filter(s => milik(s.pic)))
const fu = computed(() => fuPic.value.filter(b => cocok(b.klien?.nama, b.klien?.perusahaan, b.event?.nama)))
const lead = computed(() => leadPic.value.filter(r => cocok(r.klien?.nama, r.klien?.perusahaan, r.event.nama)))
const tahunan = computed(() => tahunanPic.value.filter(s => cocok(s.klien?.nama, s.klien?.perusahaan, s.sumber?.nama, s.acara)))

const n = computed(() => ({
  telat: fuPic.value.filter(b => b.kelompok === 'telat').length,
  hari: fuPic.value.filter(b => b.kelompok === 'hari').length,
  belumDihubungi: tahunanPic.value.filter(s => !s.dihubungi).length,
}))
// The Dashboard's daily target (settings.fuTarget) is per person, so it shows only for one person.
const dicatat = computed(() => st.value.followups.filter(f => String(f.at ?? '').slice(0, 10) === hari && milik(f.by)).length)
const target = computed(() => (pic.value === SEMUA ? 0 : +st.value.settings.fuTarget || 0))

const opsiPic = computed(() => {
  const ids = new Set<string>([...semuaFu.value.map(b => b.pic), ...semuaLead.value.map(r => r.event.mktPIC), ...semuaTahunan.value.map(s => s.pic)].filter((x): x is string => !!x))
  if (saya.value) ids.add(saya.value.user.id)
  const orang = [...ids].map(id => ({ value: id, label: namaUser(id) || (id === saya.value?.user.id ? pengirim.value : id) }))
    .sort((a, b) => a.label.localeCompare(b.label))
  return [{ value: SEMUA, label: 'Semua marketing' }, ...orang]
})

// ---- tabs ----
type Tab = 'jadwal' | 'lead' | 'tahunan'
const tab = computed<Tab>({
  get: () => (route.query.tab === 'lead' || route.query.tab === 'tahunan' ? route.query.tab : 'jadwal'),
  set: v => void router.replace({ query: { ...route.query, tab: v === 'jadwal' ? undefined : v } }),
})
const opsiTab = computed(() => [
  { value: 'jadwal' as const, label: 'Jadwal follow up', icon: 'i-lucide-phone-call', badge: (n.value.telat + n.value.hari) || undefined },
  { value: 'lead' as const, label: 'Lead belum di-follow up', icon: 'i-lucide-user-plus', jumlah: leadPic.value.length },
  { value: 'tahunan' as const, label: 'Acara tahunan', icon: 'i-lucide-calendar-sync', jumlah: tahunanPic.value.length },
])

// ---- Jadwal follow up: four groups; the long ones (overdue, up to 30 days) open ten at a time ----
const LANGKAH = 10
const tampil = ref({ telat: LANGKAH, bulan: LANGKAH })
watch([pic, q], () => {
  tampil.value = { telat: LANGKAH, bulan: LANGKAH }
})
const kelompok = computed(() => {
  const isi = (k: BarisFuMkt['kelompok']) => fu.value.filter(b => b.kelompok === k)
  const telat = isi('telat')
  const bulan = isi('bulan')
  return [
    { key: 'telat', judul: 'Terlambat', isi: telat, tampil: telat.slice(0, tampil.value.telat), ket: 'Sudah lewat tanggal follow up-nya. Yang paling baru terlambat ada di atas.', kosong: 'Tidak ada follow up yang terlambat.' },
    { key: 'hari', judul: 'Hari ini', isi: isi('hari'), tampil: isi('hari'), ket: undefined, kosong: 'Tidak ada jadwal follow up hari ini.' },
    { key: 'pekan', judul: '7 hari ke depan', isi: isi('pekan'), tampil: isi('pekan'), ket: 'Mulai besok.', kosong: 'Belum ada jadwal follow up minggu ini.' },
    { key: 'bulan', judul: '30 hari ke depan', isi: bulan, tampil: bulan.slice(0, tampil.value.bulan), ket: 'Hari ke-8 sampai ke-30. Yang lebih jauh muncul begitu waktunya mendekat.', kosong: 'Belum ada jadwal follow up dalam 30 hari ke depan.' },
  ]
})
function tampilLagi(key: string) {
  if (key === 'telat' || key === 'bulan') tampil.value[key] += LANGKAH
}

// ---- Acara tahunan: the same groups, then up to 30 days and the weeks after (the list reaches 60 days) ----
const kelompokTahunan = computed(() => {
  const isi = (k: KelompokTahunanMkt) => tahunan.value.filter(s => kelompokTahunanMkt(s) === k)
  // The most recently passed first, as in Jadwal follow up.
  const telat = isi('telat').sort((a, b) => (b.akhir ?? b.perkiraan).localeCompare(a.akhir ?? a.perkiraan))
  return [
    { key: 'telat', judul: 'Terlambat', isi: telat, ket: 'Tanggal acaranya sudah lewat; tetap tampil sampai 7 hari setelahnya. Yang sudah dihubungi bertanda Dihubungi.', kosong: 'Tidak ada acara tahunan yang terlambat.' },
    { key: 'pekan', judul: '7 hari ke depan', isi: isi('pekan'), ket: 'Mulai hari ini.', kosong: 'Tidak ada acara tahunan dalam 7 hari ke depan.' },
    { key: 'bulan', judul: '30 hari ke depan', isi: isi('bulan'), ket: 'Hari ke-8 sampai ke-30.', kosong: 'Tidak ada acara tahunan dalam 30 hari ke depan.' },
    { key: 'nanti', judul: 'Lebih dari 30 hari', isi: isi('nanti'), ket: 'Sampai 60 hari ke depan; bukber dan halal bihalal 90 hari.', kosong: 'Tidak ada acara tahunan setelah 30 hari ke depan.' },
  ]
})

// ---- row contents ----
// Every row says the event first (big) and who it is for second (small): company · person.
const siapaKlien = (c?: ClientMkt) => [judulKlien(c), orangKlien(c)].filter(Boolean).join(' · ')
const judulFu = (b: BarisFuMkt) => (b.event ? b.event.nama : 'Follow up klien (tanpa peluang terbuka)')
function subFu(b: BarisFuMkt) {
  return [siapaKlien(b.klien), b.event?.status].filter(Boolean).join(' · ')
}
function subLead(r: LeadTanpaJadwalMkt) {
  return [siapaKlien(r.klien), r.event.status].filter(Boolean).join(' · ')
}
function catatanLead(r: LeadTanpaJadwalMkt) {
  const masuk = r.umur === null ? '' : r.umur <= 0 ? 'Masuk hari ini' : `Masuk ${r.umur} hari lalu`
  return [masuk, ringkasFuMkt(r.terakhir, hari, 'Belum pernah di-follow up')].filter(Boolean).join(' · ')
}
function judulTahunan(s: SaranTahunanMkt) {
  const e = s.sumber
  if (e) return e.nama || 'Acara tahun lalu'
  const rutin = String(s.acara ?? '').split(', ').filter(a => a && a !== 'HUT perusahaan')
    .map(a => (a === ULTAH_ACARA_MKT ? [a, tulisHutMkt(bulanHariLahirMkt(s.klien?.birthday))].filter(Boolean).join(' ') : a))
  return [s.hut && `HUT perusahaan ${tulisHutMkt(s.klien?.hut)}`, rutin.length && `Acara rutin: ${rutin.join(', ')}`].filter(Boolean).join(' · ') || 'Acara dari profil klien'
}
function subTahunan(s: SaranTahunanMkt) {
  const e = s.sumber
  const siapa = siapaKlien(s.klien)
  if (!e) {
    // From the profile: say where it comes from, so nobody looks for last year's event.
    const pax = bacaPaxMkt(s.klien?.paxBiasa)
    return [siapa, '(dari profil klien)', pax ? `±\u00A0${pax} orang` : ''].filter(Boolean).join(' · ')
  }
  const pax = +(e.pax ?? 0) || 0
  const nilai = eventFinance(e, st.value.settings).grand
  return [siapa, tglMkt(e.tanggal), pax ? `${pax} pax` : '', nilai ? rupiah(nilai) : ''].filter(Boolean).join(' · ')
}
function tandaTahunan(s: SaranTahunanMkt): TandaAntrianMkt[] {
  const t: TandaAntrianMkt[] = []
  if (s.hut) t.push({ label: 'HUT perusahaan', color: 'gold', icon: 'i-lucide-party-popper', title: `HUT ${tulisHutMkt(s.klien?.hut)}` })
  if (s.ramadan) t.push({ label: 'Ramadan', color: 'vip', icon: 'i-lucide-moon-star', title: s.awalRamadan ? `Ramadan diperkirakan mulai ${tglMkt(s.awalRamadan)}` : 'Mengikuti kalender Hijriah' })
  if (s.ulang) t.push({ label: tulisUlangMkt(s.ulang), color: 'gold', icon: 'i-lucide-repeat' })
  if (s.kali > 1) t.push({ label: `Rutin ${s.kali} tahun`, color: 'gold', icon: 'i-lucide-repeat' })
  if (s.dihubungi) t.push({ label: `Dihubungi ${laluHariMkt(s.dihubungi.at, hari)}`, color: 'success', icon: 'i-lucide-check' })
  return t
}
function catatanTahunan(s: SaranTahunanMkt) {
  const status = s.dihubungi ? ringkasFuMkt(s.dihubungi, hari) : s.ulang ? 'Belum dihubungi untuk giliran ini' : 'Belum dihubungi untuk tahun ini'
  return [s.catatanAcara, status].filter(Boolean).join(' · ')
}

// ---- sheets ----
const detailId = ref<string | null>(null)
const detailBuka = ref(false)
const formBuka = ref(false)
const formClient = ref<ClientMkt | null>(null)
const fuBuka = ref(false)
const fuKlien = ref<string | null>(null)
const fuEvent = ref<string | null>(null)
const fuUmum = ref(false)
const fuSaran = ref<{ nama: string, jenis?: string, tanggal?: string } | null>(null)

function lihatKlien(id: string) {
  detailId.value = id
  detailBuka.value = true
}
function buka(eventId: string | undefined, clientId: string) {
  if (eventId) router.push(`/marketing/event/${eventId}`)
  else lihatKlien(clientId)
}
function catat(clientId: string, opsi: { eventId?: string, umum?: boolean, saran?: { nama: string, jenis?: string, tanggal?: string } } = {}) {
  fuKlien.value = clientId
  fuEvent.value = opsi.eventId ?? null
  fuUmum.value = !!opsi.umum
  fuSaran.value = opsi.saran ?? null
  fuBuka.value = true
}
const catatTahunan = (s: SaranTahunanMkt) =>
  catat(s.clientId, { saran: { nama: namaPeluangTahunanMkt(s), jenis: jenisPeluangTahunanMkt(s), tanggal: tanggalPeluangTahunanMkt(s) } })
function edit(c: ClientMkt) {
  detailBuka.value = false
  formClient.value = c
  formBuka.value = true
}
function followUpDariDetail(id: string) {
  detailBuka.value = false
  catat(id)
}
</script>

<template>
  <AppPage
    title="Antrian Follow Up"
    description="Siapa yang harus dihubungi hari ini, yang terlambat, lead yang belum disentuh, dan klien yang biasanya mengadakan acara di minggu-minggu depan."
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
        :title="`Gagal memuat data marketing: ${apiErrorMessage(error)}`"
        class="mb-5"
      />

      <AppStatGrid
        :count="4"
        ringkas
      >
        <AppStat
          label="Terlambat"
          :value="n.telat"
          icon="i-lucide-alarm-clock"
          tone="error"
          :sub="n.telat ? 'lewat tanggal follow up' : 'tidak ada yang terlambat'"
        />
        <AppStat
          label="Hari ini"
          :value="n.hari"
          icon="i-lucide-phone-call"
          :sub="target ? `${dicatat} dari target ${target} follow up sudah dicatat` : `${dicatat} follow up sudah dicatat hari ini`"
          :badge="target ? `${dicatat}/${target}` : undefined"
          :badge-tone="target && dicatat >= target ? 'success' : 'neutral'"
        />
        <AppStat
          label="Lead belum di-follow up"
          :value="leadPic.length"
          icon="i-lucide-user-plus"
          tone="warning"
          sub="peluang terbuka tanpa jadwal"
        />
        <AppStat
          label="Acara tahunan"
          :value="tahunanPic.length"
          icon="i-lucide-calendar-sync"
          tone="info"
          :sub="tahunanPic.length ? `${n.belumDihubungi} belum dihubungi` : 'tidak ada dalam 60 hari ke depan'"
        />
      </AppStatGrid>

      <AppPanel>
        <AppSeg
          v-model="tab"
          :options="opsiTab"
          class="mb-3"
        />
        <!-- The PIC filter is a pill beside the search, not a wide select (28 Dec 2026, compact filters). -->
        <div class="flex flex-wrap items-center gap-3">
          <UInput
            v-model="q"
            type="search"
            icon="i-lucide-search"
            placeholder="Cari klien, perusahaan, event..."
            class="w-full min-w-0 sm:w-auto sm:flex-1"
          />
          <AppSaringBaris>
            <AppSaringPil
              v-model="pic"
              label="Marketing PIC"
              :items="opsiPic"
            />
          </AppSaringBaris>
        </div>
      </AppPanel>

      <template v-if="tab === 'jadwal'">
        <AppPanel
          v-for="g in kelompok"
          :key="g.key"
          :title="g.judul"
          :count="g.isi.length || undefined"
          :description="g.isi.length ? g.ket : undefined"
        >
          <p
            v-if="!g.isi.length"
            class="text-sm text-muted"
          >
            {{ g.kosong }}
          </p>
          <ul
            v-else
            class="divide-y divide-default"
          >
            <MarketingAntrianBaris
              v-for="b in g.tampil"
              :key="b.kunci"
              :judul="judulFu(b)"
              :klien="judulKlien(b.klien)"
              :sub="subFu(b)"
              :catatan="ringkasFuMkt(b.terakhir, hari)"
              :waktu="waktuFuMkt(b)"
              :pic="namaUser(b.pic)"
              :hp="b.klien?.hp"
              :teks-wa="teksWaFuMkt(b, pengirim)"
              :boleh-catat="bolehCatat"
              @buka="buka(b.event?.id, b.clientId)"
              @catat="catat(b.clientId, b.event ? { eventId: b.event.id } : { umum: true })"
            />
          </ul>
          <UButton
            v-if="g.tampil.length < g.isi.length"
            :label="`Tampilkan ${Math.min(LANGKAH, g.isi.length - g.tampil.length)} lagi dari ${g.isi.length - g.tampil.length}`"
            icon="i-lucide-chevron-down"
            color="neutral"
            variant="soft"
            class="mt-4"
            @click="tampilLagi(g.key)"
          />
        </AppPanel>
      </template>

      <AppPanel
        v-else-if="tab === 'lead'"
        title="Lead belum di-follow up"
        :count="lead.length || undefined"
        description="Peluang terbuka yang belum punya jadwal follow up. Acara terdekat di atas; begitu hasilnya dicatat, peluang pindah ke Jadwal follow up."
      >
        <p
          v-if="!lead.length"
          class="text-sm text-muted"
        >
          Semua peluang terbuka sudah punya jadwal follow up.
        </p>
        <ul
          v-else
          class="divide-y divide-default"
        >
          <MarketingAntrianBaris
            v-for="r in lead"
            :key="r.event.id"
            :judul="r.event.nama"
            :klien="judulKlien(r.klien)"
            :sub="subLead(r)"
            :catatan="catatanLead(r)"
            :waktu="waktuLeadMkt(r)"
            :pic="namaUser(r.event.mktPIC)"
            :hp="r.klien?.hp"
            :teks-wa="teksWaFuMkt(r, pengirim)"
            :boleh-catat="bolehCatat"
            @buka="buka(r.event.id, r.event.clientId)"
            @catat="catat(r.event.clientId, { eventId: r.event.id })"
          />
        </ul>
      </AppPanel>

      <template v-else>
        <p class="mb-4 text-sm text-muted">
          Klien yang tahun lalu mengadakan acara di sekitar tanggal ini, ditambah HUT perusahaan dan acara rutin yang pengingatnya
          dinyalakan di profil klien. Bukber mengikuti kalender Hijriah, jadi tanggalnya maju sekitar 11 hari tiap tahun.
        </p>
        <AppPanel
          v-if="!tahunan.length"
          title="Acara tahunan"
        >
          <p class="text-sm text-muted">
            Tidak ada klien yang acara tahunannya jatuh dalam 60 hari ke depan (bukber dan halal bihalal: 90 hari).
            Kapan seorang klien muncul di sini terlihat di kartu klien, baris Pengingat.
          </p>
        </AppPanel>
        <template v-else>
          <AppPanel
            v-for="g in kelompokTahunan"
            :key="g.key"
            :title="g.judul"
            :count="g.isi.length || undefined"
            :description="g.isi.length ? g.ket : undefined"
          >
            <p
              v-if="!g.isi.length"
              class="text-sm text-muted"
            >
              {{ g.kosong }}
            </p>
            <ul
              v-else
              class="divide-y divide-default"
            >
              <MarketingAntrianBaris
                v-for="s in g.isi"
                :key="s.kunci"
                :judul="judulTahunan(s)"
                :klien="judulKlien(s.klien)"
                :sub="subTahunan(s)"
                :catatan="catatanTahunan(s)"
                :waktu="waktuTahunanMkt(s)"
                :tanda="tandaTahunan(s)"
                :pic="namaUser(s.pic)"
                :hp="s.klien?.hp"
                :teks-wa="teksWaTahunanMkt(s, pengirim)"
                :boleh-catat="bolehCatat"
                @buka="lihatKlien(s.clientId)"
                @catat="catatTahunan(s)"
              />
            </ul>
          </AppPanel>
        </template>
      </template>
    </MarketingGerbang>

    <MarketingClientDetail
      v-model:open="detailBuka"
      :client-id="detailId"
      @edit="edit"
      @follow-up="followUpDariDetail"
    />
    <MarketingClientForm
      v-model:open="formBuka"
      :client="formClient"
    />
    <MarketingFollowUp
      v-model:open="fuBuka"
      :client-id="fuKlien"
      :event-id="fuEvent"
      :umum="fuUmum"
      :saran="fuSaran"
      tetap
    />
  </AppPage>
</template>
