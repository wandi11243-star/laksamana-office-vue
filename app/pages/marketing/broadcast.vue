<!--
  Broadcast WhatsApp (owner, Dec 2026): the owner's Database Klien file (P.siar) on Marketing's real
  clients. Not in the old Office. Two views on one address: every broadcast with its progress, and one
  broadcast's send list (?k=<id>, so Back returns to the list and a link opens the same list).

  The same four figures as the owner's file sit on top of both: who can be sent to, who was not asked
  yet, what I sent today against the safe limit, and who said no. The send list is worked top to
  bottom: "Belum dikirim" is the queue (a row leaves it once sent or skipped), "Sudah dikirim" holds the
  answers ("Catat hasil" → a follow-up or a new opportunity), "Dilewati" the rest.
  Rules: utils/marketing-siaran.ts.
  Compact (28 Dec 2026, the user: the lists ran far to the right and grew without end): the broadcasts are a table
  from lg up (cards below), the send list's tabs and search sit on top of the list in one card as in Analisa klien,
  each row shows the client's level tags (Loyal, VIP…), and both lists page 10 at a time (MarketingPager).
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { ClientMkt } from '~/utils/marketing'
import type { BarisSiaranMkt, HitungSiaranMkt, KampanyeWaMkt, KirimSiaranMkt } from '~/utils/marketing-siaran'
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
// The level tags of every client, worked out once for the whole page and passed to each row.
const tandaKlien = useTandaKlienMkt()

// ---- the figures on top ----
const kampanye = computed(() => daftarKampanyeMkt(st.value.settings))
const bisa = computed(() => bisaDikirimiMkt(st.value.clients))
const belumIzin = computed(() => st.value.clients.filter(c => c.izinWa !== 'ya' && c.izinWa !== 'tidak').length)
const tidakMau = computed(() => st.value.clients.filter(c => c.izinWa === 'tidak').length)
const kirimHariIni = computed(() => terkirimHariIniMkt(st.value.clients, hari, namaSaya.value))
const batas = computed(() => bacaBatasSiaranMkt(st.value.settings.batasSiaran))
const sisa = computed(() => Math.max(0, batas.value.maks - kirimHariIni.value))

// ---- every broadcast: 10 a page, newest first; only the page shown is counted ----
type RingkasSiaran = { k: KampanyeWaMkt, n: HitungSiaranMkt }
const tblDaftar = useTabelMkt<KampanyeWaMkt>('siaran-daftar', [])
const ringkas = computed<RingkasSiaran[]>(() => tblDaftar.potong(kampanye.value)
  .map(k => ({ k, n: hitungSiaranMkt(barisKampanyeMkt(k, st.value.clients)) })))
const persen = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
const kolomDaftar: TableColumn<RingkasSiaran>[] = [
  { id: 'nama', header: 'Broadcast', meta: { class: { th: 'min-w-[200px]', td: 'min-w-[200px]' } } },
  { id: 'terkirim', header: 'Terkirim', meta: { class: { th: 'w-44', td: 'w-44' } } },
  { id: 'status', header: 'Status', meta: { class: { th: 'w-40', td: 'w-40' } } },
  { id: 'dibuat', header: 'Dibuat', meta: { class: { th: 'w-28', td: 'w-28 whitespace-nowrap' } } },
  { id: 'oleh', header: 'Oleh', meta: { class: { th: 'w-32', td: 'w-32' } } },
  { id: 'buka', header: '', meta: { class: { th: 'w-10', td: 'w-10' } } },
]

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
watch(kId, () => {
  tab.value = 'antri'
  q.value = ''
})
// 10 a page; another broadcast, tab or search starts again at page 1.
const tblKirim = useTabelMkt<BarisSiaranMkt>('siaran-kirim', [], () => `${kId.value}|${tab.value}|${q.value}`)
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
const tampil = computed(() => tblKirim.potong(isiTab.value))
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

// ---- Kanban: the broadcasts by whether anyone is still waiting, one broadcast's list by send state ----
const tampilan = useTampilanMkt('broadcast')
const kolomSiaran = computed(() => {
  const semua = kampanye.value.map(k => ({ id: k.id, k, n: hitungSiaranMkt(barisKampanyeMkt(k, st.value.clients)) }))
  return [
    { id: 'jalan', title: 'Masih berjalan', items: semua.filter(x => x.n.antri > 0) },
    { id: 'selesai', title: 'Selesai dikirim', items: semua.filter(x => !x.n.antri) },
  ]
})
const kolomKirim = computed(() => ([
  ['antri', 'Belum dikirim', ['antri']], ['terkirim', 'Sudah dikirim', ['terkirim', 'stop']], ['lewati', 'Dilewati', ['lewati', 'batal']],
] as const).map(([id, title, status]) => ({
  id,
  title,
  items: baris.value.filter(b => (status as readonly string[]).includes(b.status) && cocok(b)).map(b => ({ id: b.c.id, b })),
})))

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
      <AppSeg
        v-model="tampilan"
        :options="OPSI_TAMPILAN_MKT"
        size="sm"
        aria-label="Tampilan"
      />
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

        <!-- Tabs, search and today's limit on top of the list in one card, as Analisa klien (28 Dec 2026). From lg up
          the list is a grid the rows join as a subgrid, so the buttons line up right after the text (MarketingSiaranBaris). -->
        <AppPanel flush>
          <div class="space-y-3 border-b border-default p-4 lg:px-5">
            <div class="flex flex-wrap items-center gap-3">
              <AppSeg
                v-if="tampilan === 'daftar'"
                v-model="tab"
                :options="opsiTab"
                size="sm"
                aria-label="Status kirim"
              />
              <UInput
                v-model="q"
                type="search"
                icon="i-lucide-search"
                placeholder="Cari klien, perusahaan, nomor..."
                aria-label="Cari klien"
                class="w-full min-w-0 sm:w-auto sm:min-w-56 sm:flex-1"
              />
            </div>
            <template v-if="(tab === 'antri' || tampilan === 'kanban') && n.antri && bolehUbah">
              <UAlert
                v-if="!sisa"
                color="warning"
                variant="subtle"
                icon="i-lucide-shield-alert"
                title="Batas aman hari ini tercapai"
                :description="`Kamu sudah mengirim ${kirimHariIni} pesan hari ini. Lanjutkan besok supaya nomor WhatsApp-mu tidak diblokir.`"
              />
              <p
                v-else
                class="text-sm text-muted"
              >
                Tekan Kirim satu per satu: WhatsApp terbuka dengan pesan yang sudah terisi, lalu tekan kirim di sana.
                Sisa batas aman hari ini {{ sisa }} pesan.
              </p>
            </template>
          </div>
          <p
            v-if="tampilan === 'daftar' && !isiTab.length"
            class="p-8 text-center text-sm text-muted"
          >
            {{ kosong }}
          </p>
          <template v-else-if="tampilan === 'daftar'">
            <ul
              class="divide-y divide-default lg:grid lg:grid-cols-[minmax(0,max-content)_auto_1fr] lg:gap-x-8"
            >
              <MarketingSiaranBaris
                v-for="b in tampil"
                :key="b.c.id"
                :b="b"
                :teks="isiPesanSiaranMkt(aktif.teks, b.c)"
                :pic="namaUser(b.c.mktPIC)"
                :tanda="tandaKlien(b.c.id)"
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
            <MarketingPager
              v-model="tblKirim.hal.value"
              :total="isiTab.length"
            />
          </template>
        </AppPanel>

        <AppKanban
          v-if="tampilan === 'kanban'"
          :columns="kolomKirim"
          :can-drag="false"
          list-class="lg:max-h-[72dvh]"
          class="mb-6"
        >
          <template #card="{ item }">
            <MarketingSiaranBaris
              :b="item.b"
              :teks="isiPesanSiaranMkt(aktif.teks, item.b.c)"
              :pic="namaUser(item.b.c.mktPIC)"
              :tanda="tandaKlien(item.b.c.id)"
              :boleh-ubah="bolehUbah"
              :boleh-kirim="sisa > 0"
              :sibuk="sibuk.has(item.b.c.id)"
              kartu
              @buka="lihat(item.b.c.id)"
              @kirim="kirim(item.b)"
              @lewati="lewati(item.b)"
              @batal="batal(item.b)"
              @stop="stop(item.b)"
              @catat="catat(item.b.c.id)"
            />
          </template>
        </AppKanban>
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
        <!-- A table from lg up, cards below; 10 a page (28 Dec 2026, compact lists). -->
        <AppKanban
          v-if="tampilan === 'kanban' && kampanye.length"
          :columns="kolomSiaran"
          :can-drag="false"
          list-class="lg:max-h-[72dvh]"
          class="mb-6"
        >
          <template #card="{ item }">
            <button
              type="button"
              class="block w-full rounded-lg border border-default bg-default p-3 text-left shadow-panel hover:border-accented"
              :aria-label="`Buka broadcast ${item.k.nama}`"
              @click="kId = item.k.id"
            >
              <span class="block font-semibold break-words text-highlighted [overflow-wrap:anywhere]">{{ item.k.nama }}</span>
              <span class="mt-0.5 block text-xs break-words text-muted">{{ item.k.asal }} · {{ tanggal(item.k.dibuat) }}{{ item.k.oleh ? ` oleh ${item.k.oleh}` : '' }}</span>
              <span class="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted">
                <span
                  class="block h-full rounded-full bg-success"
                  :style="{ width: `${persen(item.n.terkirim, item.n.total)}%` }"
                />
              </span>
              <span class="num mt-1 block text-xs text-muted">Terkirim {{ item.n.terkirim }} / {{ item.n.total }}{{ item.n.antri ? ` · ${item.n.antri} belum dikirim` : '' }}</span>
            </button>
          </template>
        </AppKanban>
        <AppPanel
          v-else
          flush
          title="Semua broadcast"
          :count="kampanye.length || undefined"
          :description="kampanye.length ? 'Buka broadcast untuk melanjutkan pengiriman atau mencatat balasan.' : undefined"
        >
          <p
            v-if="!kampanye.length"
            class="p-5 text-sm text-muted lg:px-7"
          >
            Belum ada broadcast. Tekan Buat broadcast: beri nama, pilih penerimanya, lalu tulis pesannya.
          </p>
          <template v-else>
            <AppTabel
              :halaman="false"
              :data="ringkas"
              :columns="kolomDaftar"
              class="hidden lg:block"
              :ui="{ root: 'overflow-x-auto', base: 'w-full table-auto', thead: 'bg-table-head', th: 'px-3 py-2.5 text-[11px] whitespace-nowrap text-table-head-text', td: 'px-3 py-2.5 text-xs whitespace-normal align-middle', tr: 'cursor-pointer' }"
              @select="(_e: Event, r: { original: RingkasSiaran }) => { kId = r.original.k.id }"
            >
              <template #nama-cell="{ row }">
                <!-- A real button, so the keyboard can open it too (a click on it skips the row's own select). -->
                <button
                  type="button"
                  class="block max-w-full rounded-field text-left"
                  :aria-label="`Buka broadcast ${row.original.k.nama}`"
                  @click="kId = row.original.k.id"
                >
                  <span class="block text-sm font-semibold break-words text-highlighted [overflow-wrap:anywhere]">{{ row.original.k.nama }}</span>
                  <span class="block text-xs break-words text-muted">{{ row.original.k.asal }}</span>
                </button>
              </template>
              <template #terkirim-cell="{ row }">
                <span class="num mb-1 block font-semibold text-highlighted">{{ row.original.n.terkirim }} / {{ row.original.n.total }}</span>
                <span class="block h-1.5 overflow-hidden rounded-full bg-muted">
                  <span
                    class="block h-full rounded-full bg-success"
                    :style="{ width: `${persen(row.original.n.terkirim, row.original.n.total)}%` }"
                  />
                </span>
              </template>
              <template #status-cell="{ row }">
                <AppStatus
                  :color="row.original.n.antri ? 'neutral' : 'success'"
                  :icon="row.original.n.antri ? 'i-lucide-clock' : 'i-lucide-check-check'"
                  size="sm"
                >
                  {{ row.original.n.antri ? `${row.original.n.antri} belum dikirim` : 'Selesai' }}
                </AppStatus>
              </template>
              <template #dibuat-cell="{ row }">
                <span class="num">{{ tanggal(row.original.k.dibuat) }}</span>
              </template>
              <template #oleh-cell="{ row }">
                <span class="block break-words">{{ row.original.k.oleh || '—' }}</span>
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
                v-for="r in ringkas"
                :key="r.k.id"
              >
                <button
                  type="button"
                  class="block w-full px-4 py-3 text-left hover:bg-muted"
                  :aria-label="`Buka broadcast ${r.k.nama}`"
                  @click="kId = r.k.id"
                >
                  <span class="flex items-start justify-between gap-3">
                    <span class="min-w-0 font-semibold break-words text-highlighted [overflow-wrap:anywhere]">{{ r.k.nama }}</span>
                    <AppStatus
                      :color="r.n.antri ? 'neutral' : 'success'"
                      :icon="r.n.antri ? 'i-lucide-clock' : 'i-lucide-check-check'"
                      size="sm"
                      class="shrink-0"
                    >
                      {{ r.n.antri ? `${r.n.antri} belum dikirim` : 'Selesai' }}
                    </AppStatus>
                  </span>
                  <span class="mt-0.5 block text-xs break-words text-muted">{{ r.k.asal }} · {{ tanggal(r.k.dibuat) }}{{ r.k.oleh ? ` oleh ${r.k.oleh}` : '' }}</span>
                  <span class="mt-2 flex items-center gap-3 text-xs">
                    <span class="block h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        class="block h-full rounded-full bg-success"
                        :style="{ width: `${persen(r.n.terkirim, r.n.total)}%` }"
                      />
                    </span>
                    <span class="num shrink-0 text-muted">Terkirim <b class="font-semibold text-highlighted">{{ r.n.terkirim }} / {{ r.n.total }}</b></span>
                  </span>
                </button>
              </li>
            </ul>
            <MarketingPager
              v-model="tblDaftar.hal.value"
              :total="kampanye.length"
            />
          </template>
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
