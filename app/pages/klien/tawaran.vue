<!--
  Database Klien › Cocok ditawari (owner, 25 Dec 2026; "Siapa Ditawari Apa" in the owner's CRM file): pick a
  package, see which clients fit it and why. From the list: a broadcast to the ticked clients (or all) through
  Marketing › Broadcast WhatsApp, or a new opportunity for one client, which takes them off the list.
  ?paket=<id> opens one package. Rules: utils/klien-tawaran.ts; packages: Database Klien › Pengaturan.
  Each client shows its level and activity tags under the name (KlienDaftar, 28 Dec 2026).
-->
<script setup lang="ts">
import type { BarisKlien } from '~/components/KlienDaftar.vue'
import type { CalonMkt, PaketMkt } from '~/utils/klien-tawaran'
import { awalPeluangMkt, ketPaketMkt, musimPaketMkt, semuaTawaranMkt } from '~/utils/klien-tawaran'
import { LABEL_IZIN_WA_MKT, perusahaanMkt } from '~/utils/marketing-profil'
import { bacaBatasSiaranMkt, rencanaSiaranMkt } from '~/utils/marketing-siaran'
import { tglMkt, daftarJenisEventMkt } from '~/utils/marketing'
import { hariIni, rupiah, tambahHari } from '~/utils/format'

definePageMeta({ access: ['marketing'] })

const route = useRoute()
const router = useRouter()
const { data: st, error } = useStateMkt()
const { can, canView } = useAksesMkt()
const { paket, bahan } = useKlienTawaran()
const hari = hariIni()
const kartu = useTemplateRef<{ lihat: (id: string) => void }>('kartu')
// Level and activity tags under each name, worked out once for the whole page.
const tandaKlien = useTandaKlienMkt()

const hasil = computed(() => semuaTawaranMkt(paket.value, bahan.value))
const dipilihId = computed(() => (typeof route.query.paket === 'string' ? route.query.paket : ''))
/** The asked package, else the one whose season is on, else the one with the most people. */
const aktif = computed(() => hasil.value.find(x => x.p.id === dipilihId.value)
  ?? hasil.value.find(x => x.calon.length && musimPaketMkt(x.p, hari, tglMkt).sedang)
  ?? [...hasil.value].sort((a, b) => b.calon.length - a.calon.length)[0])
const pilihPaket = (id: string) => router.replace({ query: { ...route.query, paket: id } })

const pilih = ref(new Set<string>())
watch(() => aktif.value?.p.id, () => (pilih.value = new Set()))
const calon = computed<CalonMkt[]>(() => aktif.value?.calon ?? [])
const terpilih = computed(() => calon.value.filter(x => pilih.value.has(x.c.id)))
/** Who the broadcast button takes: the ticked ones, else everyone on the list. */
const sasaran = computed(() => (terpilih.value.length ? terpilih.value : calon.value))
// The same plan the broadcast form makes (consent, numbers, the pause), so the two never disagree.
const batas = computed(() => bacaBatasSiaranMkt(st.value.settings.batasSiaran))
const rencana = (ids: string[]) => rencanaSiaranMkt(st.value.clients, { segmen: { nama: '', ids: new Set(ids) } }, hari, batas.value.jeda)
const rencanaSasaran = computed(() => rencana(sasaran.value.map(x => x.c.id)))
const bisaDikirimi = computed(() => rencanaSasaran.value.ok.length)
const tertahan = computed(() => {
  const r = rencanaSasaran.value
  return [
    r.baru ? `${r.baru} baru dikirimi broadcast (jeda ${batas.value.jeda} hari)` : '',
    r.belumIzin ? `${r.belumIzin} belum ditanya izin promo` : '',
    r.tidakMau ? `${r.tidakMau} nomornya minta tidak dikirimi` : '',
    r.tanpaNomor ? `${r.tanpaNomor} tanpa nomor WhatsApp` : '',
    r.dobel ? `${r.dobel} bernomor sama` : '',
  ].filter(Boolean).join(' · ')
})
/** When someone still in the pause may be sent to again, by client. */
const bisaLagi = computed(() => new Map(rencana(calon.value.map(x => x.c.id)).dilewati
  .flatMap(d => (d.alasan === 'baru' && d.kirim ? [[d.c.id, tambahHari(d.kirim.tgl, batas.value.jeda)] as const] : []))))
const semuaDipilih = computed(() => !!calon.value.length && terpilih.value.length === calon.value.length)
const pilihSemua = () => (pilih.value = semuaDipilih.value ? new Set() : new Set(calon.value.map(x => x.c.id)))

const baris = computed<BarisKlien[]>(() => calon.value.map(x => ({
  c: x.c,
  tanda: tandaKlien(x.c.id),
  ket: [
    x.alasan.join(' · '),
    [LABEL_IZIN_WA_MKT[x.c.izinWa === 'ya' || x.c.izinWa === 'tidak' ? x.c.izinWa : ''], bisaLagi.value.has(x.c.id) ? `baru dikirimi, bisa lagi ${tglMkt(bisaLagi.value.get(x.c.id)!)}` : ''].filter(Boolean).join(' · '),
  ],
  angka: x.nilai ? rupiah(x.nilai) : undefined,
  angkaKet: x.nilai ? (aktif.value && ['bukber', 'gathering'].includes(aktif.value.p.pola) && perusahaanMkt(x.c) ? 'total perusahaan' : 'total belanja') : undefined,
})))
const dilewati = computed(() => {
  const a = aktif.value
  if (!a) return ''
  return [
    a.berjalan ? `${a.berjalan} sedang diurus atau sudah dipesan` : '',
    a.menolak ? `${a.menolak} baru saja menolak` : '',
    a.tidakMau ? `${a.tidakMau} tidak mau dikirimi promo` : '',
  ].filter(Boolean).join(' · ')
})

// ---- broadcast ----
const siaranBuka = ref(false)
const awalSiaran = shallowRef<{ nama: string, teks: string, ids: string[], ket: string } | null>(null)
function buatSiaran(p: PaketMkt) {
  awalSiaran.value = {
    nama: `${p.nama} ${tglMkt(hari)}`,
    teks: p.pesan,
    ids: sasaran.value.map(x => x.c.id),
    ket: `Cocok ditawari: ${p.nama}`,
  }
  siaranBuka.value = true
}

// ---- opportunity ----
const eventBuka = ref(false)
const awalEvent = shallowRef<{ client: string, nama?: string, jenis?: string } | null>(null)
function catatPeluang(id: string, p: PaketMkt) {
  awalEvent.value = { client: id, ...awalPeluangMkt(p, st.value.events.filter(e => e.clientId === id), hari, daftarJenisEventMkt(st.value.settings.jenisEvent)) }
  eventBuka.value = true
}
</script>

<template>
  <AppPage
    title="Cocok ditawari"
    description="Pilih paketnya, lalu lihat klien yang paling cocok beserta alasannya."
  >
    <template #actions>
      <UButton
        v-if="canView('settings')"
        label="Atur paket"
        icon="i-lucide-settings"
        color="neutral"
        variant="outline"
        :to="{ path: '/klien/pengaturan', query: { tab: 'paket' } }"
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
        :title="`Gagal memuat data Marketing: ${apiErrorMessage(error)}`"
        class="mb-5"
      />
      <template v-else>
        <p
          v-if="!aktif"
          class="text-sm text-muted"
        >
          Semua paket sedang dimatikan. Nyalakan di Pengaturan › Paket.
        </p>
        <template v-else>
          <div
            class="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            role="group"
            aria-label="Paket"
          >
            <button
              v-for="x in hasil"
              :key="x.p.id"
              type="button"
              :aria-pressed="x.p.id === aktif.p.id"
              class="flex items-start justify-between gap-3 rounded-panel bg-default p-4 text-left shadow-panel"
              :class="x.p.id === aktif.p.id ? 'ring-2 ring-primary' : ''"
              @click="pilihPaket(x.p.id)"
            >
              <span class="min-w-0">
                <b class="block break-words text-highlighted">{{ x.p.nama }}</b>
                <span
                  class="block text-xs"
                  :class="musimPaketMkt(x.p, hari, tglMkt).sedang ? 'font-semibold text-gold-deep' : 'text-muted'"
                >{{ musimPaketMkt(x.p, hari, tglMkt).ket }}</span>
              </span>
              <b class="num text-2xl text-highlighted">{{ x.calon.length }}</b>
            </button>
          </div>

          <AppPanel
            :title="aktif.p.nama"
            :count="calon.length"
            :description="ketPaketMkt(aktif.p)"
          >
            <template
              v-if="calon.length && can('edit_client')"
              #actions
            >
              <UButton
                :label="semuaDipilih ? 'Batal pilih' : 'Pilih semua'"
                color="neutral"
                variant="outline"
                @click="pilihSemua"
              />
              <UButton
                :label="terpilih.length ? `Broadcast ${terpilih.length} dipilih` : 'Broadcast semua'"
                icon="i-lucide-megaphone"
                :disabled="!bisaDikirimi"
                @click="buatSiaran(aktif.p)"
              />
            </template>
            <p
              v-if="calon.length && can('edit_client')"
              class="mb-2 text-sm text-muted"
            >
              {{ bisaDikirimi }} dari {{ sasaran.length }} bisa dikirimi sekarang{{ tertahan ? `. Tertahan: ${tertahan}` : '' }}.
            </p>
            <KlienDaftar
              v-model:pilih="pilih"
              :baris="baris"
              :bisa-pilih="can('edit_client')"
              kosong="Belum ada klien yang cocok. Daftar ini terisi dari riwayat event, tanggal lahir, HUT, dan acara rutin klien."
              @lihat="(id) => kartu?.lihat(id)"
            >
              <template
                v-if="can('edit_event')"
                #aksi="{ baris: b }"
              >
                <UButton
                  label="Catat peluang"
                  icon="i-lucide-plus"
                  color="neutral"
                  variant="outline"
                  size="xs"
                  @click="catatPeluang(b.c.id, aktif.p)"
                />
              </template>
            </KlienDaftar>
            <p
              v-if="dilewati"
              class="mt-4 text-xs text-muted"
            >
              Tidak ditampilkan: {{ dilewati }}.
            </p>
          </AppPanel>
        </template>
      </template>
    </MarketingGerbang>

    <KlienKartu ref="kartu" />
    <MarketingSiaranForm
      v-model:open="siaranBuka"
      :awal="awalSiaran"
      @tersimpan="(id) => navigateTo({ path: '/marketing/broadcast', query: { k: id } })"
    />
    <MarketingEventBaru
      v-model:open="eventBuka"
      :awal="awalEvent"
    />
  </AppPage>
</template>
