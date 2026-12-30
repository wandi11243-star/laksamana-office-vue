<!--
  Database Klien › Pengaturan (owner, 25 Dec 2026: "bagian kontrol ... terutama settings itu nanti wajib dengan
  halaman baru"): what the team decides once and everything else follows, in tabs (?tab=). Klien: aturan tingkat
  and the points of the potential score. Paket: what Cocok ditawari offers. Segmen: rename and delete (they are
  made on the client table, where the filters are). Jenis event and Industri: the choices the team adds to the event and client forms. Broadcast's two limits, the birthday gift texts, and Riwayat:
  who changed clients and settings. All of it is in Marketing's settings document, so it opens to whoever may open
  Marketing › Pengaturan. Data restore / reset from the owner's CRM file is left out on purpose, and access stays
  in Marketing › Kelola Akses.
  The Paket and Segmen lists (28 Dec 2026, the owner: buttons closer to the text, not at the far right): from lg up
  each list is a grid that every row joins as a subgrid, so the controls sit in one column right after the widest
  name (at most 48rem) instead of at the panel's right edge; on a phone they still wrap under the name.
-->
<script setup lang="ts">
import type { SegmenKlienMkt } from '~/utils/marketing-segmen'
import type { UsulanHadiahMkt } from '~/utils/ulang-tahun'
import type { PaketMkt } from '~/utils/klien-tawaran'
import type { SetelanPotensiMkt } from '~/utils/klien-analitik'
import {
  MAKS_NAMA_PAKET_MKT, PAKET_BAWAAN, bacaPaketMkt, hapusPaketMkt, ketPaketMkt, salahPaketMkt,
  simpanPaketMkt,
} from '~/utils/klien-tawaran'
import { POTENSI_BAWAAN, bacaPotensiMkt, salahPotensiMkt } from '~/utils/klien-analitik'
import {
  INDUSTRI_MKT, MAKS_NAMA_INDUSTRI_MKT, bacaIndustriMkt, industriTambahanMkt, opsiSaringAcaraMkt, salahIndustriMkt,
} from '~/utils/marketing-profil'
import {
  JENIS_EVENT_MKT, MAKS_NAMA_JENIS_MKT, SETTING_MKT_BAWAAN, daftarJenisEventMkt, jenisEvent, jenisTambahanMkt, salahJenisEventMkt,
} from '~/utils/marketing'
import { laluMkt } from '~/utils/marketing-keuangan'
import {
  MAKS_NAMA_SEGMEN_MKT, bacaSegmenKlienMkt, gantiNamaSegmenMkt, hapusSegmenMkt, ketSaringKlienMkt, salahSegmenMkt,
  saringKlienMkt,
} from '~/utils/marketing-segmen'
import { BATAS_SIARAN_BAWAAN, bacaBatasSiaranMkt, isiPesanSiaranMkt, salahBatasSiaranMkt } from '~/utils/marketing-siaran'
import { MAKS_USULAN_HADIAH, bacaUsulanHadiahMkt } from '~/utils/ulang-tahun'
import { KEAKTIFAN_MKT, TINGKAT_MKT, syaratTingkatMkt } from '~/utils/marketing-tingkat'
import { konfirm } from '~/composables/useKonfirm'
import type { ClientMkt } from '~/utils/marketing'
import { rencanaKodeMkt } from '~/utils/klien-kode'
import { hariIni } from '~/utils/format'

definePageMeta({ access: ['marketing'] })

const toast = useToast()
const route = useRoute()
const router = useRouter()

type Tab = 'klien' | 'jenis' | 'industri' | 'paket' | 'segmen' | 'broadcast' | 'ultah' | 'riwayat'
const TAB: { value: Tab, label: string }[] = [
  { value: 'klien', label: 'Klien' },
  { value: 'jenis', label: 'Jenis event' },
  { value: 'industri', label: 'Industri' },
  { value: 'paket', label: 'Paket' },
  { value: 'segmen', label: 'Segmen' },
  { value: 'broadcast', label: 'Broadcast' },
  { value: 'ultah', label: 'Ulang tahun' },
  { value: 'riwayat', label: 'Riwayat' },
]
const tab = computed<Tab>({
  get: () => TAB.find(t => t.value === route.query.tab)?.value ?? 'klien',
  set: v => void router.replace({ query: { ...route.query, tab: v } }),
})
const { data: st, error } = useStateMkt()
const { saya, can, canView } = useAksesMkt()
const { aturan, ringkas: tingkatKlien } = useTingkatKlienMkt()
const oleh = () => saya.value?.user.name ?? ''

const sibuk = ref('')
/** One key of Marketing's settings, written over the latest stored document, with a Log Activity line. */
async function simpanSetelan(kunci: string, nilai: (lama: unknown) => unknown, pesan: string, action: string, detail: string) {
  if (sibuk.value || !canView('settings')) return false
  sibuk.value = kunci
  const ok = await mktSimpan(
    () => tulisDokumenMkt<Record<string, unknown>>('settings', lama => ({ ...SETTING_MKT_BAWAAN, ...(lama ?? {}), [kunci]: nilai(lama?.[kunci]) })),
    pesan,
    { refType: 'setting', action, detail: `${detail} · oleh ${oleh()}` },
  )
  sibuk.value = ''
  return ok
}

// ---- aturan tingkat ----
const aturanBuka = ref(false)
const ringkasAturan = computed(() => [
  { label: TINGKAT_MKT.vip.label, isi: syaratTingkatMkt(aturan.value, 'vip') },
  { label: TINGKAT_MKT.loyal.label, isi: syaratTingkatMkt(aturan.value, 'loyal') },
  { label: TINGKAT_MKT.regular.label, isi: syaratTingkatMkt(aturan.value, 'regular') || 'tidak dipakai' },
  { label: KEAKTIFAN_MKT.aktif.label, isi: `sampai ${aturan.value.aktif} hari` },
  { label: KEAKTIFAN_MKT.tidur.label, isi: `setelah ${aturan.value.tidur} hari` },
])

// ---- skor potensi ----
const potensi = computed(() => bacaPotensiMkt(st.value.settings.potensiKlien))
const POIN: { k: keyof SetelanPotensiMkt, label: string }[] = [
  { k: 'perusahaan', label: 'Punya perusahaan' },
  { k: 'rombongan', label: 'Rombongan 10 orang ke atas' },
  { k: 'naik', label: 'Makin sering event (90 hari)' },
  { k: 'ragam', label: 'Dua jenis event atau lebih' },
  { k: 'izin', label: 'Boleh dikirimi promo' },
  { k: 'ambang', label: 'Skor untuk potensi tinggi' },
  { k: 'persenTinggi', label: 'Belanja tinggi: teratas (%)' },
]
const teksPotensi = (s: SetelanPotensiMkt) => Object.fromEntries(POIN.map(p => [p.k, String(s[p.k])])) as Record<keyof SetelanPotensiMkt, string>
const fPotensi = reactive(teksPotensi(potensi.value))
watch(() => JSON.stringify(potensi.value), () => Object.assign(fPotensi, teksPotensi(potensi.value)), { immediate: true })
// An empty box is not a number here (Number('') would read as 0).
const potensiDiketik = computed(() => Object.fromEntries(POIN.map(p => [p.k, fPotensi[p.k] === '' ? Number.NaN : Number(fPotensi[p.k])])) as unknown as SetelanPotensiMkt)
const salahPotensi = computed(() => salahPotensiMkt(potensiDiketik.value))
const potensiBerubah = computed(() => POIN.some(p => potensiDiketik.value[p.k] !== potensi.value[p.k]))
async function simpanPotensi() {
  if (salahPotensi.value) return
  const nilai = potensiDiketik.value
  await simpanSetelan('potensiKlien', () => nilai, 'Skor potensi disimpan untuk semua kru.', 'Skor potensi klien diubah', POIN.map(p => `${p.label}: ${nilai[p.k]}`).join(' · '))
}

// ---- kode klien ----
// Clients added from 28 Dec 2026 get a code when they are saved; the ones before get theirs here, once. The same
// button gives a new code to a client whose code an older client holds (two people adding at the same second).
const rencanaKode = computed(() => rencanaKodeMkt(st.value.clients))
const sisaKode = computed(() => rencanaKode.value.beri.length + rencanaKode.value.ganti.length)
async function beriKode() {
  const R = rencanaKode.value
  const n = R.beri.length + R.ganti.length
  if (!n || sibuk.value || !can('edit_client')) return
  const contoh = R.beri[0] ? `${R.beri[0].c.nama} jadi ${R.beri[0].kode}` : ''
  const ya = await konfirm({
    judul: `Beri kode ke ${n} klien?`,
    isi: 'Kode tidak bisa diganti lagi setelah diberikan. Klien yang sudah punya kode tidak berubah.',
    daftar: [
      ...(R.beri.length ? [`${R.beri.length} klien tanpa kode dapat ${R.beri[0]!.kode} sampai ${R.beri.at(-1)!.kode}, dari yang paling lama${contoh ? ` (${contoh})` : ''}`] : []),
      ...R.ganti.map(x => `${x.c.nama}: ${x.lama} sudah dipakai klien yang lebih lama, diganti ${x.kode}`),
    ],
    tombol: 'Ya, beri kode',
    nada: 'biasa',
  })
  if (!ya) return
  sibuk.value = 'kode'
  const tulis = [...R.beri, ...R.ganti]
  await mktSimpan(async () => {
    for (const x of tulis) await tambalMkt<ClientMkt>('clients', x.c.id, { kode: x.kode }, x.c.updatedAt)
  }, `${n} klien mendapat kode.`, {
    refType: 'client',
    action: 'Kode klien diberikan',
    detail: `${R.beri.length} baru${R.ganti.length ? ` · ${R.ganti.length} kode dobel diganti` : ''} · ${tulis[0]!.kode} sampai ${tulis.at(-1)!.kode} · oleh ${oleh()}`,
  })
  sibuk.value = ''
}

// ---- jenis event ----
const jenisBawaan = JENIS_EVENT_MKT.filter(j => j !== 'Lainnya')
const jenisTambahan = computed(() => jenisTambahanMkt(st.value.settings.jenisEvent))
/** How many events carry the type, typed by hand ones included. */
const jumlahJenis = (nama: string) => st.value.events.filter(e => jenisEvent(e) === nama).length
/** On some event (typed under "Lainnya", or from before the list) and not a choice yet: one press adds it. */
const usulanJenis = computed(() => [...new Set(st.value.events.map(e => jenisEvent(e).trim()))]
  .filter(n => n && !salahJenisEventMkt(n, st.value.settings.jenisEvent)))
async function tambahJenis(nama: string) {
  const n = nama.trim()
  if (salahJenisEventMkt(n, st.value.settings.jenisEvent)) return
  await simpanSetelan('jenisEvent', lama => jenisTambahanMkt([...jenisTambahanMkt(lama), n]), `Jenis "${n}" ditambahkan.`, 'Jenis event ditambah', n)
}
async function hapusJenis(nama: string) {
  const n = jumlahJenis(nama)
  const ya = await konfirm({
    judul: `Hapus jenis "${nama}"?`,
    isi: n ? `${n} event memakai jenis ini. Event-nya tidak berubah; jenisnya saja tidak bisa dipilih lagi untuk event baru.` : 'Belum ada event yang memakainya.',
    tombol: 'Ya, hapus',
  })
  if (!ya) return
  await simpanSetelan('jenisEvent', lama => jenisTambahanMkt(lama).filter(j => j !== nama), `Jenis "${nama}" dihapus.`, 'Jenis event dihapus', nama)
}

// ---- industri ----
const industriTambahan = computed(() => industriTambahanMkt(st.value.settings.industri))
const jumlahIndustri = (nama: string) => st.value.clients.filter(c => bacaIndustriMkt(c.industri).toLowerCase() === nama.toLowerCase()).length
/** Typed under "Lainnya" on some client and not a choice yet: one press adds it. */
const usulanIndustri = computed(() => industriTambahanMkt(st.value.clients.map(c => c.industri))
  .filter(n => !salahIndustriMkt(n, st.value.settings.industri)))
async function tambahIndustri(nama: string) {
  if (salahIndustriMkt(nama, st.value.settings.industri)) return
  const n = bacaIndustriMkt(nama)
  await simpanSetelan('industri', lama => industriTambahanMkt([...industriTambahanMkt(lama), n]), `Industri "${n}" ditambahkan.`, 'Industri ditambah', n)
}
async function hapusIndustri(nama: string) {
  const n = jumlahIndustri(nama)
  const ya = await konfirm({
    judul: `Hapus industri "${nama}"?`,
    isi: n ? `${n} klien memakai industri ini. Data kliennya tidak berubah; industrinya saja tidak ada lagi di pilihan form.` : 'Belum ada klien yang memakainya.',
    tombol: 'Ya, hapus',
  })
  if (!ya) return
  await simpanSetelan('industri', lama => industriTambahanMkt(lama).filter(i => i !== nama), `Industri "${nama}" dihapus.`, 'Industri dihapus', nama)
}

// ---- paket penawaran ----
const paket = computed(() => bacaPaketMkt(st.value.settings.paketTawaran))
const bawaan = (id: string) => PAKET_BAWAAN.some(p => p.id === id)
const SEMUA = '__semua'
const paketBuka = ref(false)
const fPaket = reactive({ id: '', nama: '', pesan: '', pola: 'kriteria' as PaketMkt['pola'], aktif: true, jenisKlien: SEMUA, jenisEvent: SEMUA, acara: SEMUA })
const opsiJenisKlien = [{ value: SEMUA, label: 'Semua klien' }, { value: 'perorangan', label: 'Perorangan' }, { value: 'perusahaan', label: 'Perusahaan' }]
const opsiJenisEvent = computed(() => [{ value: SEMUA, label: 'Tidak disyaratkan' },
  ...daftarJenisEventMkt(st.value.settings.jenisEvent, fPaket.jenisEvent === SEMUA ? '' : fPaket.jenisEvent).map(j => ({ value: j, label: j }))])
const opsiAcara = computed(() => {
  const isi = opsiSaringAcaraMkt(st.value.clients).filter(o => o.value && o.value !== '__kosong').map(o => ({ value: o.value, label: o.value }))
  // A package may name an event no client holds any more: keep it visible.
  if (fPaket.acara !== SEMUA && !isi.some(o => o.value === fPaket.acara)) isi.push({ value: fPaket.acara, label: fPaket.acara })
  return [{ value: SEMUA, label: 'Tidak disyaratkan' }, ...isi]
})
function ubahPaket(p: PaketMkt | null) {
  Object.assign(fPaket, {
    id: p?.id ?? `pk_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    nama: p?.nama ?? '',
    pesan: p?.pesan ?? '{sapaan}, salam dari Laksamana Muda. ',
    pola: p?.pola ?? 'kriteria',
    aktif: p?.aktif ?? true,
    jenisKlien: p?.kriteria.jenisKlien || SEMUA,
    jenisEvent: p?.kriteria.jenisEvent || SEMUA,
    acara: p?.kriteria.acara || SEMUA,
  })
  paketBuka.value = true
}
const paketDiketik = computed<PaketMkt>(() => {
  const v = (x: string) => (x === SEMUA ? '' : x)
  return {
    id: fPaket.id,
    nama: fPaket.nama.trim(),
    pola: fPaket.pola,
    pesan: fPaket.pesan.trim(),
    aktif: fPaket.aktif,
    kriteria: { jenisKlien: v(fPaket.jenisKlien) as PaketMkt['kriteria']['jenisKlien'], jenisEvent: v(fPaket.jenisEvent), acara: v(fPaket.acara) },
  }
})
const contohPesan = computed(() => isiPesanSiaranMkt(fPaket.pesan, { nama: 'Bu Rina Wijaya', perusahaan: 'PT Maju Bersama' }))
async function simpanPaket() {
  const p = paketDiketik.value
  const salah = salahPaketMkt(p, paket.value)
  if (salah) return toast.add({ title: 'Belum bisa disimpan', description: salah, color: 'error' })
  if (await simpanSetelan('paketTawaran', lama => simpanPaketMkt(lama, p), `Paket ${p.nama} disimpan.`, 'Paket penawaran disimpan', p.nama))
    paketBuka.value = false
}
async function nyalakan(p: PaketMkt, aktif: boolean) {
  await simpanSetelan('paketTawaran', lama => simpanPaketMkt(lama, { ...p, aktif }), `Paket ${p.nama} ${aktif ? 'dinyalakan' : 'dimatikan'}.`, aktif ? 'Paket penawaran dinyalakan' : 'Paket penawaran dimatikan', p.nama)
}
async function hapusPaket(p: PaketMkt) {
  const ya = await konfirm({ judul: `Hapus paket "${p.nama}"?`, isi: 'Paket ini hilang dari Cocok ditawari untuk semua kru. Data klien tidak berubah.', tombol: 'Ya, hapus paket' })
  if (!ya) return
  await simpanSetelan('paketTawaran', lama => hapusPaketMkt(lama, p.id), `Paket "${p.nama}" dihapus.`, 'Paket penawaran dihapus', p.nama)
}

// ---- riwayat ----
const riwayat = computed(() => st.value.activities
  .filter(x => x.refType === 'client' || x.refType === 'setting')
  .sort((a, b) => String(b.at ?? '').localeCompare(String(a.at ?? '')))
  .slice(0, 50))

// ---- segmen ----
const segmen = computed(() => bacaSegmenKlienMkt(st.value.settings.segmenKlien))
const jumlahSegmen = (s: SegmenKlienMkt) => saringKlienMkt(st.value.clients, st.value.events, s.saring, tingkatKlien, hariIni()).length
const namaBuka = ref(false)
const dipilih = ref<SegmenKlienMkt | null>(null)
const namaBaru = ref('')
function mulaiGanti(s: SegmenKlienMkt) {
  dipilih.value = s
  namaBaru.value = s.nama
  namaBuka.value = true
}
async function gantiNama() {
  const s = dipilih.value
  if (!s || !can('edit_client')) return
  const salah = salahSegmenMkt(namaBaru.value, segmen.value.filter(x => x.id !== s.id))
  if (salah) return toast.add({ title: 'Belum bisa disimpan', description: salah, color: 'error' })
  const nama = namaBaru.value.trim()
  if (nama === s.nama) {
    namaBuka.value = false
    return
  }
  if (await simpanSetelan('segmenKlien', lama => gantiNamaSegmenMkt(lama, s.id, nama), 'Nama segmen diganti.', 'Segmen klien diganti nama', `${s.nama} → ${nama}`))
    namaBuka.value = false
}
async function hapusSegmen(s: SegmenKlienMkt) {
  if (!can('edit_client')) return
  const ya = await konfirm({ judul: `Hapus segmen "${s.nama}"?`, isi: 'Segmen ini hilang untuk semua kru. Data kliennya tetap ada.', tombol: 'Ya, hapus segmen' })
  if (!ya) return
  await simpanSetelan('segmenKlien', lama => hapusSegmenMkt(lama, s.id), `Segmen "${s.nama}" dihapus.`, 'Segmen klien dihapus', s.nama)
}

// ---- broadcast ----
const batas = computed(() => bacaBatasSiaranMkt(st.value.settings.batasSiaran))
const fBatas = reactive({ jeda: '', maks: '' })
// Refilled only when the stored numbers change, so a reload does not wipe what is being typed.
watch(() => `${batas.value.jeda}|${batas.value.maks}`, () => Object.assign(fBatas, { jeda: String(batas.value.jeda), maks: String(batas.value.maks) }), { immediate: true })
const batasDiketik = computed(() => ({ jeda: Number(fBatas.jeda), maks: Number(fBatas.maks) }))
const salahBatas = computed(() => salahBatasSiaranMkt(batasDiketik.value))
const batasBerubah = computed(() => batasDiketik.value.jeda !== batas.value.jeda || batasDiketik.value.maks !== batas.value.maks)
async function simpanBatas() {
  if (salahBatas.value) return
  const nilai = batasDiketik.value
  await simpanSetelan('batasSiaran', () => nilai, 'Batas broadcast disimpan untuk semua kru.', 'Batas broadcast diubah', `jeda ${nilai.jeda} hari · ${nilai.maks} pesan per hari`)
}

// ---- hadiah ulang tahun ----
const USULAN: { k: keyof UsulanHadiahMkt, label: string }[] = [
  { k: 'vip', label: TINGKAT_MKT.vip.label },
  { k: 'loyal', label: TINGKAT_MKT.loyal.label },
  { k: 'regular', label: TINGKAT_MKT.regular.label },
  { k: 'baru', label: TINGKAT_MKT.baru.label },
  { k: 'hut', label: 'HUT perusahaan' },
]
const usulan = computed(() => bacaUsulanHadiahMkt(st.value.settings.usulanHadiah))
const fUsulan = reactive<UsulanHadiahMkt>({ ...usulan.value })
watch(() => JSON.stringify(usulan.value), () => Object.assign(fUsulan, usulan.value), { immediate: true })
const usulanBerubah = computed(() => USULAN.some(u => fUsulan[u.k].trim() !== usulan.value[u.k]))
async function simpanUsulan() {
  const nilai = bacaUsulanHadiahMkt(fUsulan)
  if (await simpanSetelan('usulanHadiah', () => nilai, 'Usulan hadiah disimpan untuk semua kru.', 'Usulan hadiah ulang tahun diubah', USULAN.map(u => `${u.label}: ${nilai[u.k]}`).join(' · ')))
    Object.assign(fUsulan, nilai)
}
</script>

<template>
  <AppPage
    title="Pengaturan"
    description="Aturan yang dipakai bersama semua kru untuk klien."
  >
    <MarketingGerbang
      layar="settings"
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
        <div class="mb-5">
          <AppSeg
            v-model="tab"
            :options="TAB"
            aria-label="Bagian pengaturan"
          />
        </div>
        <AppPanel
          v-if="tab === 'klien'"
          title="Kode klien"
          description="Kode unik tiap klien, misalnya LM-00012. Klien baru otomatis dapat kode saat disimpan."
        >
          <template
            v-if="sisaKode && can('edit_client')"
            #actions
          >
            <UButton
              :label="`Beri kode ke ${sisaKode} klien`"
              icon="i-lucide-hash"
              :loading="sibuk === 'kode'"
              :disabled="!!sibuk"
              @click="beriKode"
            />
          </template>
          <p class="text-sm">
            <b class="num">{{ rencanaKode.punya }}</b> dari <b class="num">{{ st.clients.length }}</b> klien sudah punya kode.
            <template v-if="rencanaKode.beri.length">
              {{ rencanaKode.beri.length }} klien belum punya kode{{ can('edit_client') ? '. Tekan tombolnya sekali untuk memberi kode, mulai dari klien yang paling lama.' : '.' }}
            </template>
            <template v-else-if="!rencanaKode.ganti.length">
              Semua klien sudah punya kode.
            </template>
          </p>
          <p
            v-if="rencanaKode.ganti.length"
            class="mt-2 text-sm text-error"
          >
            {{ rencanaKode.ganti.length }} kode dipakai dua klien. Tombol di atas memberi kode baru ke klien yang lebih baru; klien yang lebih lama tetap memakai kodenya.
          </p>
          <p
            v-if="sisaKode && !can('edit_client')"
            class="mt-2 text-xs text-muted"
          >
            Yang punya hak ubah data klien bisa memberi kodenya.
          </p>
        </AppPanel>

        <KlienPilihanSendiri
          v-if="tab === 'jenis'"
          judul="Jenis event"
          keterangan="Pilihan Jenis Event di form event dan follow up. Yang bawaan selalu ada; tambahkan sendiri yang belum ada."
          placeholder="Jenis baru, mis. Arisan"
          :tambahan="jenisTambahan"
          :bawaan="`${jenisBawaan.join(', ')}, dan Lainnya (tulis sendiri).`"
          :usulan="usulanJenis"
          satuan="event"
          :jumlah="jumlahJenis"
          :salah="n => salahJenisEventMkt(n, st.settings.jenisEvent)"
          :maks="MAKS_NAMA_JENIS_MKT"
          :sibuk="!!sibuk"
          @tambah="tambahJenis"
          @hapus="hapusJenis"
        />

        <KlienPilihanSendiri
          v-if="tab === 'industri'"
          judul="Industri"
          keterangan="Pilihan Industri di form klien. Saringan dan penerima broadcast ikut memakainya begitu ada klien yang berindustri itu."
          placeholder="Industri baru, mis. Kepolisian"
          :tambahan="industriTambahan"
          :bawaan="`${INDUSTRI_MKT.join(', ')}, dan Lainnya (tulis sendiri).`"
          :usulan="usulanIndustri"
          satuan="klien"
          :jumlah="jumlahIndustri"
          :salah="n => salahIndustriMkt(n, st.settings.industri)"
          :maks="MAKS_NAMA_INDUSTRI_MKT"
          :sibuk="!!sibuk"
          @tambah="tambahIndustri"
          @hapus="hapusIndustri"
        />

        <AppPanel
          v-if="tab === 'klien'"
          title="Aturan tingkat klien"
          description="Menentukan tanda VIP, Loyal, Regular, dan keaktifan."
        >
          <template #actions>
            <UButton
              label="Ubah aturan"
              icon="i-lucide-pencil"
              color="neutral"
              variant="outline"
              @click="aturanBuka = true"
            />
          </template>
          <dl class="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="a in ringkasAturan"
              :key="a.label"
            >
              <dt class="text-xs text-muted">
                {{ a.label }}
              </dt>
              <dd>{{ a.isi }}</dd>
            </div>
          </dl>
        </AppPanel>

        <AppPanel
          v-if="tab === 'klien'"
          title="Skor potensi"
          description="Tampil di Analitik. Tiap poin selalu disertai alasannya."
        >
          <form
            class="space-y-3"
            @submit.prevent="simpanPotensi"
          >
            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <UFormField
                v-for="p in POIN"
                :key="p.k"
                :label="p.label"
                :help="`Bawaan ${POTENSI_BAWAAN[p.k]}.`"
              >
                <AppAngka
                  v-model="fPotensi[p.k]"
                  :desimal="0"
                  class="w-full"
                />
              </UFormField>
            </div>
            <p
              v-if="salahPotensi"
              class="text-sm text-error"
              role="alert"
            >
              {{ salahPotensi }}
            </p>
            <UButton
              type="submit"
              label="Simpan skor"
              icon="i-lucide-check"
              :disabled="!!salahPotensi || !potensiBerubah"
              :loading="sibuk === 'potensiKlien'"
            />
          </form>
        </AppPanel>

        <AppPanel
          v-if="tab === 'paket'"
          title="Paket penawaran"
          :count="paket.length"
          description="Yang ditawarkan di Cocok ditawari. Paket bawaan bisa diubah atau dimatikan, tidak bisa dihapus."
        >
          <template #actions>
            <UButton
              label="Paket baru"
              icon="i-lucide-plus"
              @click="ubahPaket(null)"
            />
          </template>
          <ul class="divide-y divide-default lg:grid lg:grid-cols-[minmax(0,max-content)_auto_1fr] lg:gap-x-8">
            <li
              v-for="p in paket"
              :key="p.id"
              class="flex flex-wrap items-center justify-between gap-2 py-3 text-sm lg:col-span-full lg:grid lg:grid-cols-subgrid"
            >
              <span class="min-w-0 flex-1 basis-56 lg:max-w-3xl">
                <b class="block break-words text-highlighted">{{ p.nama }}</b>
                <span class="block text-xs text-muted">{{ ketPaketMkt(p) }}</span>
              </span>
              <span class="flex items-center gap-3">
                <USwitch
                  :model-value="p.aktif"
                  :disabled="!!sibuk"
                  :aria-label="`Paket ${p.nama} ${p.aktif ? 'menyala' : 'mati'}`"
                  @update:model-value="nyalakan(p, $event)"
                />
                <UButton
                  label="Ubah"
                  icon="i-lucide-pencil"
                  color="neutral"
                  variant="outline"
                  size="sm"
                  @click="ubahPaket(p)"
                />
                <UButton
                  v-if="!bawaan(p.id)"
                  icon="i-lucide-trash-2"
                  color="error"
                  variant="outline"
                  size="sm"
                  :aria-label="`Hapus paket ${p.nama}`"
                  :disabled="!!sibuk"
                  @click="hapusPaket(p)"
                />
              </span>
            </li>
          </ul>
        </AppPanel>

        <AppPanel
          v-if="tab === 'segmen'"
          title="Segmen tersimpan"
          :count="segmen.length"
          description="Buat segmen baru dari saringan di halaman Database Klien."
        >
          <p
            v-if="!segmen.length"
            class="text-sm text-muted"
          >
            Belum ada segmen.
          </p>
          <ul
            v-else
            class="divide-y divide-default lg:grid lg:grid-cols-[minmax(0,max-content)_auto_1fr] lg:gap-x-8"
          >
            <li
              v-for="s in segmen"
              :key="s.id"
              class="flex flex-wrap items-center justify-between gap-2 py-3 text-sm lg:col-span-full lg:grid lg:grid-cols-subgrid"
            >
              <span class="min-w-0 lg:max-w-3xl">
                <b class="block break-words text-highlighted">{{ s.nama }}</b>
                <span class="block text-xs text-muted">{{ ketSaringKlienMkt(s.saring).join(' · ') }}</span>
                <span class="block text-xs text-muted">{{ jumlahSegmen(s) }} klien sekarang{{ s.oleh ? ` · dibuat ${s.oleh}` : '' }}</span>
              </span>
              <span
                v-if="can('edit_client')"
                class="flex gap-2"
              >
                <UButton
                  label="Ganti nama"
                  icon="i-lucide-pencil"
                  color="neutral"
                  variant="outline"
                  size="sm"
                  @click="mulaiGanti(s)"
                />
                <UButton
                  icon="i-lucide-trash-2"
                  color="error"
                  variant="outline"
                  size="sm"
                  :aria-label="`Hapus segmen ${s.nama}`"
                  :disabled="!!sibuk"
                  @click="hapusSegmen(s)"
                />
              </span>
            </li>
          </ul>
        </AppPanel>

        <AppPanel
          v-if="tab === 'broadcast'"
          title="Broadcast WhatsApp"
          description="Penjaga supaya klien tidak diserbu promo dan nomor WhatsApp tidak diblokir."
        >
          <form
            class="space-y-3"
            @submit.prevent="simpanBatas"
          >
            <div class="grid gap-3 sm:grid-cols-2">
              <UFormField
                label="Jeda per klien (hari)"
                :help="`Bawaan ${BATAS_SIARAN_BAWAAN.jeda} hari.`"
              >
                <AppAngka
                  v-model="fBatas.jeda"
                  :desimal="0"
                  class="w-full"
                />
              </UFormField>
              <UFormField
                label="Batas pesan per orang per hari"
                :help="`Bawaan ${BATAS_SIARAN_BAWAAN.maks}. Makin besar, makin berisiko diblokir WhatsApp.`"
              >
                <AppAngka
                  v-model="fBatas.maks"
                  :desimal="0"
                  class="w-full"
                />
              </UFormField>
            </div>
            <p
              v-if="salahBatas"
              class="text-sm text-error"
              role="alert"
            >
              {{ salahBatas }}
            </p>
            <UButton
              type="submit"
              label="Simpan batas"
              icon="i-lucide-check"
              :disabled="!!salahBatas || !batasBerubah"
              :loading="sibuk === 'batasSiaran'"
            />
          </form>
        </AppPanel>

        <AppPanel
          v-if="tab === 'ultah'"
          title="Usulan hadiah ulang tahun"
          description="Tampil di Marketing › Ulang tahun klien. Yang dikosongkan kembali ke teks bawaan."
        >
          <form
            class="space-y-3"
            @submit.prevent="simpanUsulan"
          >
            <div class="grid gap-3 sm:grid-cols-2">
              <UFormField
                v-for="u in USULAN"
                :key="u.k"
                :label="u.label"
              >
                <UInput
                  v-model="fUsulan[u.k]"
                  :maxlength="MAKS_USULAN_HADIAH"
                  class="w-full"
                />
              </UFormField>
            </div>
            <UButton
              type="submit"
              label="Simpan usulan"
              icon="i-lucide-check"
              :disabled="!usulanBerubah"
              :loading="sibuk === 'usulanHadiah'"
            />
          </form>
        </AppPanel>

        <AppPanel
          v-if="tab === 'riwayat'"
          title="Riwayat perubahan"
          description="50 catatan terakhir tentang data klien dan pengaturan."
        >
          <p
            v-if="!riwayat.length"
            class="text-sm text-muted"
          >
            Belum ada catatan.
          </p>
          <ul
            v-else
            class="divide-y divide-default text-sm"
          >
            <li
              v-for="(x, i) in riwayat"
              :key="x.id ?? i"
              class="py-2.5"
            >
              <b class="block break-words text-highlighted">{{ x.action }}</b>
              <span class="block break-words text-muted">{{ x.detail }}</span>
              <span class="block text-xs text-muted">{{ [x.by, x.at && laluMkt(x.at)].filter(Boolean).join(' · ') }}</span>
            </li>
          </ul>
        </AppPanel>

        <p
          v-if="canView('staff')"
          class="text-sm text-muted"
        >
          Siapa yang boleh membuka dan mengubah diatur di
          <NuxtLink
            to="/marketing/staff"
            class="font-semibold text-primary underline"
          >Marketing › Kelola Akses</NuxtLink>.
        </p>
      </template>
    </MarketingGerbang>

    <MarketingTingkatAturan v-model:open="aturanBuka" />

    <ResponsiveSheet
      v-model:open="paketBuka"
      :title="paket.some(p => p.id === fPaket.id) ? 'Ubah paket' : 'Paket baru'"
      lebar="sedang"
    >
      <form
        id="form-paket"
        class="space-y-4"
        @submit.prevent="simpanPaket"
      >
        <UFormField
          label="Nama paket"
          required
        >
          <UInput
            v-model="fPaket.nama"
            :maxlength="MAKS_NAMA_PAKET_MKT"
            placeholder="Contoh: Paket Natal kantor"
            class="w-full"
          />
        </UFormField>
        <template v-if="fPaket.pola === 'kriteria'">
          <p class="text-sm text-muted">
            Klien harus memenuhi semua syarat yang dipilih. Pilih minimal satu.
          </p>
          <div class="grid gap-4 sm:grid-cols-3">
            <UFormField label="Jenis klien">
              <USelect
                v-model="fPaket.jenisKlien"
                :items="opsiJenisKlien"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Pernah event">
              <USelect
                v-model="fPaket.jenisEvent"
                :items="opsiJenisEvent"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Acara rutin">
              <USelect
                v-model="fPaket.acara"
                :items="opsiAcara"
                class="w-full"
              />
            </UFormField>
          </div>
        </template>
        <p
          v-else
          class="text-sm text-muted"
        >
          {{ ketPaketMkt(paketDiketik) }}
        </p>
        <UFormField
          label="Pesan WhatsApp"
          help="{sapaan} dan {perusahaan} diisi otomatis per klien."
          required
        >
          <UTextarea
            v-model="fPaket.pesan"
            :rows="5"
            autoresize
            class="w-full"
          />
        </UFormField>
        <div class="rounded-xl bg-muted p-3 text-sm">
          <p class="text-xs text-muted">
            Contoh yang diterima
          </p>
          <p class="break-words whitespace-pre-line">
            {{ contohPesan }}
          </p>
        </div>
      </form>
      <template #footer>
        <UButton
          type="submit"
          form="form-paket"
          label="Simpan paket"
          icon="i-lucide-check"
          :loading="sibuk === 'paketTawaran'"
        />
        <UButton
          label="Batal"
          color="neutral"
          variant="outline"
          @click="paketBuka = false"
        />
      </template>
    </ResponsiveSheet>

    <ResponsiveSheet
      v-model:open="namaBuka"
      title="Ganti nama segmen"
      :description="dipilih ? ketSaringKlienMkt(dipilih.saring).join(' · ') : ''"
    >
      <form
        id="form-nama-segmen"
        @submit.prevent="gantiNama"
      >
        <UFormField
          label="Nama segmen"
          required
        >
          <UInput
            v-model="namaBaru"
            :maxlength="MAKS_NAMA_SEGMEN_MKT"
            class="w-full"
          />
        </UFormField>
      </form>
      <template #footer>
        <UButton
          type="submit"
          form="form-nama-segmen"
          label="Simpan"
          icon="i-lucide-check"
          :loading="sibuk === 'segmenKlien'"
        />
        <UButton
          label="Batal"
          color="neutral"
          variant="outline"
          @click="namaBuka = false"
        />
      </template>
    </ResponsiveSheet>
  </AppPage>
</template>
