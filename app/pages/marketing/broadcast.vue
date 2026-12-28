<!--
  Broadcast WhatsApp (owner, Dec 2026): the owner's Database Klien file (P.siar) on Marketing's real
  clients. Not in the old Office. Two views on one address: every broadcast with its progress, and one
  broadcast's send list (?k=<id>, so Back returns to the list and a link opens the same list).

  The same four figures as the owner's file sit on top of both: who can be sent to, who was not asked
  yet, what I sent today against the safe limit, and who said no. The send list is worked top to
  bottom: "Belum dikirim" is the queue (a row leaves it once sent or skipped), "Sudah dikirim" holds the
  answers ("Catat hasil" → a follow-up or a new opportunity), "Dilewati" the rest.
  Rules: utils/marketing-siaran.ts.
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import type { BarisSiaranMkt, KampanyeWaMkt, KirimSiaranMkt } from '~/utils/marketing-siaran'
import { SETTING_MKT_BAWAAN } from '~/utils/marketing'
import {
  bacaBatasSiaranMkt, barisKampanyeMkt, bisaDikirimiMkt, daftarKampanyeMkt, hapusKampanyeMkt,
  hitungSiaranMkt, isiPesanSiaranMkt, judulKlienMkt, siaranBaruMkt, terkirimHariIniMkt,
} from '~/utils/marketing-siaran'
import { fTglP, hariIni } from '~/utils/format'

definePageMeta({ access: ['marketing'] })

const route = useRoute()
const router = useRouter()
const { data: st, error } = useStateMkt()
const { saya, can } = useAksesMkt()
const hari = hariIni()
/** Marking a send changes the client row, so it follows the right to edit client data (Database Klien, `edit_client`). */
const bolehUbah = computed(() => can('edit_client'))
const namaSaya = computed(() => String(saya.value?.user.name ?? ''))
const namaUser = (id?: string) => (id ? st.value.users.find(u => u.id === id)?.name ?? '' : '')
const tanggal = (t: string) => `${fTglP(t)} ${t.slice(0, 4)}`

// ---- the figures on top ----
const kampanye = computed(() => daftarKampanyeMkt(st.value.settings))
const bisa = computed(() => bisaDikirimiMkt(st.value.clients))
const belumIzin = computed(() => st.value.clients.filter(c => c.izinWa !== 'ya' && c.izinWa !== 'tidak').length)
const tidakMau = computed(() => st.value.clients.filter(c => c.izinWa === 'tidak').length)
const kirimHariIni = computed(() => terkirimHariIniMkt(st.value.clients, hari, namaSaya.value))
const batas = computed(() => bacaBatasSiaranMkt(st.value.settings.batasSiaran))
const sisa = computed(() => Math.max(0, batas.value.maks - kirimHariIni.value))

// ---- every broadcast ----
const ringkas = computed(() => kampanye.value.map(k => ({ k, n: hitungSiaranMkt(barisKampanyeMkt(k, st.value.clients)) })))
const persen = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

// ---- one broadcast ----
// Opening a broadcast is a step forward (Back returns to the list); going back to the list is not.
const kId = computed<string>({
  get: () => (typeof route.query.k === 'string' ? route.query.k : ''),
  set: (v) => {
    const query = { ...route.query, k: v || undefined }
    void (v ? router.push({ query }) : router.replace({ query }))
  },
})
const aktif = computed(() => kampanye.value.find(k => k.id === kId.value) ?? null)
const baris = computed(() => (aktif.value ? barisKampanyeMkt(aktif.value, st.value.clients) : []))
const n = computed(() => hitungSiaranMkt(baris.value))

type Tab = 'antri' | 'terkirim' | 'lewati'
const tab = ref<Tab>('antri')
const q = ref('')
const LANGKAH = 25
const tampilN = ref(LANGKAH)
watch(kId, () => {
  tab.value = 'antri'
  q.value = ''
})
watch([kId, tab, q], () => {
  tampilN.value = LANGKAH
})
const opsiTab = computed(() => [
  { value: 'antri' as const, label: 'Belum dikirim', icon: 'i-lucide-clock', jumlah: n.value.antri },
  { value: 'terkirim' as const, label: 'Sudah dikirim', icon: 'i-lucide-check-check', jumlah: n.value.terkirim },
  { value: 'lewati' as const, label: 'Dilewati', icon: 'i-lucide-skip-forward', jumlah: n.value.lewati },
])
const diTab = (b: BarisSiaranMkt) => (tab.value === 'antri'
  ? b.status === 'antri'
  : tab.value === 'terkirim' ? b.status === 'terkirim' || b.status === 'stop' : b.status === 'lewati' || b.status === 'batal')
const cocok = (b: BarisSiaranMkt) => {
  const k = q.value.trim().toLowerCase()
  return !k || [b.c.nama, b.c.perusahaan, b.c.hp, b.c.jabatan].some(t => String(t ?? '').toLowerCase().includes(k))
}
const isiTab = computed(() => baris.value.filter(b => diTab(b) && cocok(b)))
const tampil = computed(() => isiTab.value.slice(0, tampilN.value))
const kosong = computed(() => {
  if (q.value.trim()) return 'Tidak ada klien yang cocok dengan pencarian.'
  if (tab.value === 'antri') return n.value.total ? 'Semua klien di daftar ini sudah dikirimi atau dilewati.' : 'Daftar kirim ini kosong.'
  return tab.value === 'terkirim' ? 'Belum ada yang dikirimi.' : 'Tidak ada yang dilewati.'
})
// The message as the first client on the list receives it.
const contohPesan = computed(() => {
  const k = aktif.value
  const c = baris.value.find(b => b.status === 'antri')?.c ?? baris.value[0]?.c
  return k ? { untuk: c ? judulKlienMkt(c) : 'Bu Rina Wijaya', teks: isiPesanSiaranMkt(k.teks, c ?? { nama: 'Bu Rina Wijaya' }) } : null
})

// ---- marking: one client row per click (useSimpanKlienMkt), so two senders never collide ----
const { sibuk, simpanKlien } = useSimpanKlienMkt()
function tandai(b: BarisSiaranMkt, isi: KirimSiaranMkt | null, tambah: Partial<ClientMkt>, sukses: string, action: string) {
  const k = aktif.value
  if (!k) return
  void simpanKlien(b.c, { siaran: siaranBaruMkt(b.c, k.id, isi), ...tambah }, sukses, action, `${k.nama} · ${judulKlienMkt(b.c)}`)
}
const kirim = (b: BarisSiaranMkt) => tandai(b, { tgl: hari, oleh: namaSaya.value }, { lastContact: hari },
  `Terkirim ke ${judulKlienMkt(b.c)} dicatat.`, 'Broadcast WhatsApp dikirim')
const lewati = (b: BarisSiaranMkt) => tandai(b, { tgl: hari, oleh: namaSaya.value, hasil: 'lewati' }, {},
  `${judulKlienMkt(b.c)} dilewati.`, 'Broadcast WhatsApp dilewati')
const batal = (b: BarisSiaranMkt) => tandai(b, null, {},
  `${judulKlienMkt(b.c)} kembali ke daftar belum dikirim.`, 'Tanda broadcast WhatsApp dibatalkan')
async function stop(b: BarisSiaranMkt) {
  const ya = await konfirm({
    judul: `${judulKlienMkt(b.c)} minta berhenti?`,
    isi: 'Klien ini tidak akan masuk daftar broadcast lagi: Izin WhatsApp di datanya menjadi "Tidak mau". Bisa diubah lagi lewat Edit Client.',
    tombol: 'Ya, berhenti',
    ikon: 'i-lucide-ban',
    nada: 'biasa',
  })
  if (ya) tandai(b, { ...(b.kirim ?? { tgl: hari }), hasil: 'stop' }, { izinWa: 'tidak' }, `${judulKlienMkt(b.c)} tidak akan dikirimi broadcast lagi.`, 'Klien minta berhenti dikirimi broadcast')
}

// ---- broadcasts: make, change, delete ----
const formBuka = ref(false)
const formKampanye = ref<KampanyeWaMkt | null>(null)
function baru() {
  formKampanye.value = null
  formBuka.value = true
}
function ubah(k: KampanyeWaMkt) {
  formKampanye.value = k
  formBuka.value = true
}
async function hapus(k: KampanyeWaMkt) {
  const ya = await konfirm({
    judul: 'Hapus broadcast?',
    isi: `${k.nama} hilang dari daftar. Tanda terkirim di data klien tetap ada, jadi jeda ${batas.value.jeda} hari sebelum broadcast berikutnya tetap berlaku.`,
  })
  if (!ya) return
  const ok = await mktSimpan(
    () => tulisDokumenMkt<Record<string, unknown>>('settings', l => ({ ...SETTING_MKT_BAWAAN, ...(l ?? {}), kampanyeWa: hapusKampanyeMkt(l?.kampanyeWa, k.id) })),
    `Broadcast ${k.nama} dihapus.`, { refType: 'setting', action: 'Broadcast WhatsApp dihapus', detail: k.nama })
  if (ok) kId.value = ''
}

// ---- the client's own sheets, as in Database Klien ----
const detailId = ref<string | null>(null)
const detailBuka = ref(false)
const klienBuka = ref(false)
const klienForm = ref<ClientMkt | null>(null)
const fuBuka = ref(false)
const fuKlien = ref<string | null>(null)
function lihat(id: string) {
  detailId.value = id
  detailBuka.value = true
}
function editKlien(c: ClientMkt) {
  detailBuka.value = false
  klienForm.value = c
  klienBuka.value = true
}
function catat(id: string) {
  detailBuka.value = false
  fuKlien.value = id
  fuBuka.value = true
}
// An answer to a broadcast is new interest: the follow-up sheet starts on a new opportunity named after it.
const saranFu = computed(() => (aktif.value ? { nama: aktif.value.nama } : null))
</script>

<template>
  <AppPage
    title="Broadcast WhatsApp"
    description="Kirim promo dan undangan ke klien yang sudah setuju, satu per satu lewat WhatsApp, tanpa ada yang terkirim dua kali."
  >
    <template #actions>
      <UButton
        v-if="bolehUbah"
        label="Buat broadcast"
        icon="i-lucide-plus"
        color="primary"
        @click="baru"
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
        :title="`Gagal memuat data marketing: ${apiErrorMessage(error)}`"
        class="mb-5"
      />

      <AppStatGrid
        :count="4"
        ringkas
      >
        <AppStat
          label="Bisa dikirimi"
          :value="bisa"
          icon="i-lucide-circle-check"
          tone="success"
          sub="punya nomor dan sudah setuju"
        />
        <AppStat
          label="Belum ditanya izinnya"
          :value="belumIzin"
          icon="i-lucide-circle-help"
          sub="tanyakan saat follow up"
        />
        <AppStat
          label="Terkirim hari ini"
          :value="kirimHariIni"
          :satuan="`/ ${batas.maks}`"
          icon="i-lucide-send"
          tone="info"
          :sub="sisa ? `dikirim olehmu, sisa ${sisa} sebelum batas aman` : 'batas aman tercapai, lanjut besok'"
        />
        <AppStat
          label="Tidak mau dikirimi"
          :value="tidakMau"
          icon="i-lucide-ban"
          tone="error"
          sub="tidak akan masuk daftar"
        />
      </AppStatGrid>

      <!-- One broadcast: its progress and message, then the send list. -->
      <template v-if="aktif">
        <UButton
          label="Semua broadcast"
          icon="i-lucide-arrow-left"
          color="neutral"
          variant="ghost"
          class="mb-3 -ml-2"
          @click="kId = ''"
        />
        <AppPanel
          :title="aktif.nama"
          :description="`${aktif.asal} · dibuat ${tanggal(aktif.dibuat)}${aktif.oleh ? ` oleh ${aktif.oleh}` : ''}`"
        >
          <template
            v-if="bolehUbah"
            #actions
          >
            <UButton
              label="Ubah"
              icon="i-lucide-pencil"
              color="neutral"
              variant="outline"
              size="sm"
              @click="ubah(aktif)"
            />
            <UButton
              icon="i-lucide-trash-2"
              color="neutral"
              variant="ghost"
              size="sm"
              aria-label="Hapus broadcast"
              title="Hapus broadcast"
              @click="hapus(aktif)"
            />
          </template>
          <AppBar
            label="Terkirim"
            :value="`${n.terkirim} dari ${n.total}`"
            :persen="persen(n.terkirim, n.total)"
            :ket="[n.antri && `${n.antri} belum dikirim`, n.lewati && `${n.lewati} dilewati`, n.stop && `${n.stop} minta berhenti`].filter(Boolean).join(' · ') || 'Semua sudah dikirim'"
            tone="success"
          />
          <details v-if="contohPesan">
            <summary class="cursor-pointer py-2 text-sm font-semibold text-muted">
              Lihat isi pesan
            </summary>
            <p class="mt-1 mb-1.5 text-sm text-muted">
              Contoh untuk {{ contohPesan.untuk }}
            </p>
            <p class="rounded-xl bg-success/10 p-4 text-sm break-words whitespace-pre-wrap">
              {{ contohPesan.teks }}
            </p>
          </details>
        </AppPanel>

        <AppPanel>
          <!-- Tabs and search share one row (28 Dec 2026, compact filters). -->
          <div class="mb-4 flex flex-wrap items-center gap-3">
            <AppSeg
              v-model="tab"
              :options="opsiTab"
            />
            <UInput
              v-model="q"
              type="search"
              icon="i-lucide-search"
              placeholder="Cari klien, perusahaan, nomor..."
              class="w-full min-w-0 sm:w-auto sm:min-w-56 sm:flex-1"
            />
          </div>
          <template v-if="tab === 'antri' && n.antri && bolehUbah">
            <UAlert
              v-if="!sisa"
              color="warning"
              variant="subtle"
              icon="i-lucide-shield-alert"
              title="Batas aman hari ini tercapai"
              :description="`Kamu sudah mengirim ${kirimHariIni} pesan hari ini. Lanjutkan besok supaya nomor WhatsApp-mu tidak diblokir.`"
              class="mb-4"
            />
            <p
              v-else
              class="mb-4 text-sm text-muted"
            >
              Tekan Kirim satu per satu: WhatsApp terbuka dengan pesan yang sudah terisi, lalu tekan kirim di sana.
              Sisa batas aman hari ini {{ sisa }} pesan.
            </p>
          </template>
          <p
            v-if="!isiTab.length"
            class="text-sm text-muted"
          >
            {{ kosong }}
          </p>
          <ul
            v-else
            class="divide-y divide-default"
          >
            <MarketingSiaranBaris
              v-for="b in tampil"
              :key="b.c.id"
              :b="b"
              :teks="isiPesanSiaranMkt(aktif.teks, b.c)"
              :pic="namaUser(b.c.mktPIC)"
              :boleh-ubah="bolehUbah"
              :boleh-kirim="sisa > 0"
              :sibuk="sibuk.has(b.c.id)"
              @buka="lihat(b.c.id)"
              @kirim="kirim(b)"
              @lewati="lewati(b)"
              @batal="batal(b)"
              @stop="stop(b)"
              @catat="catat(b.c.id)"
            />
          </ul>
          <UButton
            v-if="tampil.length < isiTab.length"
            :label="`Tampilkan ${Math.min(LANGKAH, isiTab.length - tampil.length)} lagi dari ${isiTab.length - tampil.length}`"
            icon="i-lucide-chevron-down"
            color="neutral"
            variant="soft"
            class="mt-4"
            @click="tampilN += LANGKAH"
          />
        </AppPanel>
      </template>

      <!-- A link to a broadcast that was deleted, or dropped off the list. -->
      <AppPanel
        v-else-if="kId"
        title="Broadcast tidak ditemukan"
        description="Mungkin sudah dihapus. Tanda terkirim di data klien tetap tersimpan."
      >
        <UButton
          label="Semua broadcast"
          icon="i-lucide-arrow-left"
          color="neutral"
          variant="outline"
          @click="kId = ''"
        />
      </AppPanel>

      <!-- Every broadcast. -->
      <template v-else>
        <UAlert
          v-if="!bisa"
          color="info"
          variant="subtle"
          icon="i-lucide-info"
          title="Belum ada klien yang setuju dikirimi promo"
          description="Tanyakan izinnya saat menghubungi klien, lalu isi Izin WhatsApp di datanya: Database Klien › Edit › Profil & izin. Hanya yang menjawab Boleh yang bisa dikirimi broadcast."
          class="mb-5"
          :actions="[{ label: 'Buka Database Klien', to: '/klien', color: 'neutral', variant: 'outline' }]"
        />
        <AppPanel
          title="Semua broadcast"
          :count="kampanye.length || undefined"
          :description="kampanye.length ? 'Buka broadcast untuk melanjutkan pengiriman atau mencatat balasan.' : undefined"
        >
          <p
            v-if="!kampanye.length"
            class="text-sm text-muted"
          >
            Belum ada broadcast. Tekan Buat broadcast: beri nama, pilih penerimanya, lalu tulis pesannya.
          </p>
          <ul
            v-else
            class="divide-y divide-default"
          >
            <li
              v-for="r in ringkas"
              :key="r.k.id"
            >
              <button
                type="button"
                class="flex w-full flex-wrap items-center gap-x-4 gap-y-2 py-3.5 text-left"
                :aria-label="`Buka broadcast ${r.k.nama}`"
                @click="kId = r.k.id"
              >
                <span class="min-w-0 flex-1 basis-64">
                  <span class="block font-semibold break-words text-highlighted">{{ r.k.nama }}</span>
                  <span class="mt-0.5 block text-sm break-words text-muted">{{ r.k.asal }} · {{ tanggal(r.k.dibuat) }}{{ r.k.oleh ? ` oleh ${r.k.oleh}` : '' }}</span>
                </span>
                <span class="w-full sm:w-56">
                  <span class="mb-1 flex justify-between text-sm">
                    <span class="text-muted">Terkirim</span>
                    <b class="num font-semibold text-highlighted">{{ r.n.terkirim }} / {{ r.n.total }}</b>
                  </span>
                  <span class="block h-2 overflow-hidden rounded-full bg-muted">
                    <span
                      class="block h-full rounded-full bg-success"
                      :style="{ width: `${persen(r.n.terkirim, r.n.total)}%` }"
                    />
                  </span>
                </span>
                <AppStatus
                  :color="r.n.antri ? 'neutral' : 'success'"
                  :icon="r.n.antri ? 'i-lucide-clock' : 'i-lucide-check-check'"
                  size="sm"
                >
                  {{ r.n.antri ? `${r.n.antri} belum dikirim` : 'Selesai' }}
                </AppStatus>
                <UIcon
                  name="i-lucide-chevron-right"
                  class="hidden size-5 text-muted sm:block"
                />
              </button>
            </li>
          </ul>
        </AppPanel>
      </template>
    </MarketingGerbang>

    <MarketingSiaranForm
      v-model:open="formBuka"
      :kampanye="formKampanye"
      @tersimpan="(id) => { kId = id }"
    />
    <MarketingClientDetail
      v-model:open="detailBuka"
      :client-id="detailId"
      @edit="editKlien"
      @follow-up="catat"
    />
    <MarketingClientForm
      v-model:open="klienBuka"
      :client="klienForm"
    />
    <MarketingFollowUp
      v-model:open="fuBuka"
      :client-id="fuKlien"
      :saran="saranFu"
      tetap
    />
  </AppPage>
</template>
