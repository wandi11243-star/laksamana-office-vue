<!--
  Promo & Voucher › new or changed program. `?jenis=` new (with `tgl`, `nama` from a special day), `?id=` change,
  `?dup=` copy; without any, pick the kind. The card and the figures beside the form follow what is typed. What
  is unsaved stays in this browser until saved or thrown away.
-->
<script setup lang="ts">
import type { FetchError } from 'ofetch'
import type { PromoIsi, PromoJenis, PromoState, PromoManfaat } from '~/utils/promo-voucher'
import {
  autoInstr, DIVISI_PROMO, hariDepan, JENIS_PROMO, KANAL_PROMO, perluSetuju, programKosong, programTemplate, risikoP, snk, TEMPLATE_PROMO, tglPromo, TIPE_PROMO,
} from '~/utils/promo-voucher'

definePageMeta({ access: ['promo'] })

const SIMPAN = 'lm_promo_form'
const route = useRoute()
const router = useRouter()
const { data } = useStatePromo()
const kini = useKiniPromo()
const boleh = usePromoHak()
const toast = useToast()

const ed = ref<PromoIsi | null>(null)
/** The program being changed; '' for a new one. */
const id = ref('')
const versi = ref(0)
const salah = ref<[string, string][]>([])
const tertunda = ref<{ ed: PromoIsi, id: string, versi: number } | null>(null)

const lama = computed(() => data.value?.program.find(p => p.id === id.value) ?? null)
const terbit = computed(() => lama.value?.status === 'terbit' || lama.value?.status === 'jeda')

function bacaTertunda() {
  try {
    return JSON.parse(localStorage.getItem(SIMPAN) ?? 'null') as typeof tertunda.value
  }
  catch {
    return null
  }
}
function buang() {
  localStorage.removeItem(SIMPAN)
  tertunda.value = null
}

/** A program as a fresh form: the server's extra fields are left behind. */
function salinIsi(p: PromoIsi): PromoIsi {
  const kosong = programKosong(p.jenis)
  const o = {} as Record<string, unknown>
  for (const k of Object.keys(kosong) as (keyof PromoIsi)[]) o[k] = JSON.parse(JSON.stringify(p[k] ?? kosong[k]))
  const isi = o as unknown as PromoIsi
  if (Array.isArray(isi.instr)) isi.instr = {}
  return isi
}

function mulai(st: PromoState) {
  const q = route.query
  salah.value = []
  tertunda.value = bacaTertunda()
  const ubahId = String(q.id ?? '')
  const dupId = String(q.dup ?? '')
  const jenis = String(q.jenis ?? '') as PromoJenis
  if (q.lanjut && tertunda.value) {
    ed.value = salinIsi(tertunda.value.ed)
    id.value = tertunda.value.id
    versi.value = tertunda.value.versi
    return
  }
  id.value = ''
  versi.value = 0
  if (ubahId) {
    const p = st.program.find(x => x.id === ubahId)
    if (!p) return
    id.value = p.id
    versi.value = p.version
    // a waiting revision is what the form continues from
    ed.value = salinIsi(p.revisi?.data ?? p)
  }
  else if (dupId) {
    const p = st.program.find(x => x.id === dupId)
    if (!p) return
    const isi = salinIsi(p)
    isi.nama += ' (salinan)'
    isi.mulai = isi.selesai = isi.kodeUmum = ''
    isi.balik = isi.balik.map(b => ({ t: b.t, ok: false }))
    ed.value = isi
  }
  else if (String(q.template ?? '') in TEMPLATE_PROMO) {
    ed.value = programTemplate(q.template as keyof typeof TEMPLATE_PROMO, st.saya)
  }
  else if (jenis in JENIS_PROMO) {
    const isi = programKosong(jenis, st.saya)
    if (q.tgl) isi.mulai = isi.selesai = String(q.tgl)
    if (q.nama) isi.nama = `Promo ${String(q.nama)}`
    ed.value = isi
  }
  else ed.value = null
}
// once per address, not on every refresh of the state: that would undo the typing
const dimuat = ref('')
watch([data, () => route.fullPath], ([st]) => {
  if (!st || !import.meta.client || dimuat.value === route.fullPath || route.path !== '/promo/form') return
  dimuat.value = route.fullPath
  mulai(st)
}, { immediate: true })

const berubah = ref(false)
watch(ed, (v, before) => {
  if (!v || v !== before) return
  berubah.value = true
  localStorage.setItem(SIMPAN, JSON.stringify({ ed: v, id: id.value, versi: versi.value }))
}, { deep: true })

const angka = (v: string | number) => {
  const d = String(v).replace(/\D/g, '')
  return d ? Number(d) : null
}
const err = (k: string) => salah.value.find(x => x[0] === k)?.[1]

const risiko = computed(() => (ed.value && data.value ? risikoP(ed.value, data.value.set) : null))
const alasan = computed(() => (ed.value && data.value ? perluSetuju(ed.value, data.value.set) : []))
const mj = computed(() => boleh('setuju'))
const labelKirim = computed(() => (terbit.value
  ? alasan.value.length && !mj.value ? 'Ajukan perubahan' : 'Simpan perubahan'
  : alasan.value.length && !mj.value ? 'Ajukan ke manajemen' : 'Terbitkan'))

const sibuk = ref(false)
const HASIL: Record<string, string> = {
  draft: 'Draft tersimpan.',
  ajukan: 'Dikirim ke manajemen untuk disetujui.',
  terbit: 'Program terbit dan masuk ke briefing divisi terkait.',
  diubah: 'Perubahan tersimpan.',
  revisi: 'Revisi dikirim ke manajemen. Versi lama tetap berlaku.',
}
async function simpan(draft: boolean) {
  if (!ed.value || sibuk.value) return
  sibuk.value = true
  salah.value = []
  try {
    const { data: r } = await useApi()<Envelope<{ id: string, hasil: string }>>(id.value ? `/promo/program/${id.value}` : '/promo/program', {
      method: id.value ? 'PUT' : 'POST',
      body: { program: ed.value, draft },
      headers: id.value ? { 'If-Match': String(versi.value) } : undefined,
    })
    buang()
    ed.value = null
    await refreshNuxtData('promo-state')
    toast.add({ title: HASIL[r.hasil] ?? 'Tersimpan.', color: 'success' })
    await router.push(`/promo/program/${r.id}`)
  }
  catch (e) {
    const fields = ((e as FetchError<{ error?: { details?: { fields?: [string, string][] } } }>)?.data?.error?.details)?.fields
    salah.value = fields ?? []
    // to the first step with something missing
    const pertama = daftarLangkah.value.find(x => adaSalah(x.k))
    if (pertama) langkah.value = pertama.k
    toast.add({ title: fields ? 'Ada isian yang belum lengkap.' : apiErrorMessage(e), color: 'error' })
  }
  finally {
    sibuk.value = false
  }
}

function alih<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter(x => x !== v) : [...list, v]
}
function gantiTipe(t: PromoManfaat) {
  const m = ed.value!.manfaat
  ed.value!.manfaat = { t, n: null, max: null, item: m.item, beli: 1, dapat: 1, qty: 1, normal: null }
}
const JAM: [string, string][] = [['10:00', '15:00'], ['15:00', '18:00'], ['18:00', '00:00']]
const jamAktif = computed(() => {
  const j = ed.value?.syarat.jam
  if (!j) return 'semua'
  const s = j.join('-')
  return JAM.some(x => x.join('-') === s) ? s : 'atur'
})
const jamAtur = ref(false)
watch(() => route.fullPath, () => (jamAtur.value = false))
function gantiJam(v: string) {
  jamAtur.value = v === 'atur'
  ed.value!.syarat.jam = v === 'semua' ? null : v === 'atur' ? ['', ''] : v.split('-') as [string, string]
}
const opsiJam = [
  { value: 'semua', label: 'Sepanjang jam buka' },
  ...JAM.map((x, i) => ({ value: x.join('-'), label: `${['Pagi–sore', 'Sore', 'Malam'][i]} ${x[0].replace(':', '.')}–${x[1].replace(':', '.')}` })),
  { value: 'atur', label: 'Atur sendiri' },
]
const opsiHari = [1, 2, 3, 4, 5, 6, 0].map(d => ({ value: d, label: HARI[d]! }))
const kecuali = ref('')
function tambahKecuali() {
  const s = ed.value!.syarat
  const d = kecuali.value
  if (d && d >= ed.value!.mulai && d <= ed.value!.selesai && !s.kecuali.includes(d)) s.kecuali = [...s.kecuali, kecuali.value].sort()
  kecuali.value = ''
}
function hariSpesialPilih(t: string, n: string) {
  ed.value!.mulai = ed.value!.selesai = t
  if (!ed.value!.nama) ed.value!.nama = `Promo ${n}`
}

const mitraBuka = ref(false)
const opsiMitra = computed(() => data.value?.mitra.map(m => ({ value: m.id, label: m.nama })) ?? [])
const opsiPic = computed(() => {
  const st = data.value
  if (!st) return []
  const o = st.anggota.map(a => ({ value: a.key, label: a.nama }))
  if (!o.some(x => x.value === st.saya.key)) o.unshift({ value: st.saya.key, label: st.saya.nama })
  return o
})
const butuhMitra = computed(() => ed.value?.jenis === 'sponsor' || ed.value?.jenis === 'partner')

// ---- one step on screen at a time, so the form never needs the page scrolled ----
type Langkah = 'nama' | 'manfaat' | 'mitra' | 'kapan' | 'syarat' | 'kuota' | 'tim'
const daftarLangkah = computed<{ k: Langkah, n: string }[]>(() => [
  { k: 'nama', n: 'Nama' },
  { k: 'manfaat', n: 'Manfaat' },
  ...(butuhMitra.value ? [{ k: 'mitra' as const, n: 'Mitra' }] : []),
  { k: 'kapan', n: 'Waktu' },
  { k: 'syarat', n: 'Syarat' },
  { k: 'kuota', n: 'Kuota & kode' },
  { k: 'tim', n: 'Tim' },
])
const langkah = ref<Langkah>('nama')
const urutan = computed(() => daftarLangkah.value.findIndex(x => x.k === langkah.value))
function geserLangkah(n: number) {
  langkah.value = daftarLangkah.value[urutan.value + n]?.k ?? langkah.value
}
watch(() => route.fullPath, () => (langkah.value = 'nama'))
/** Which step holds a field the server refused. */
function langkahIsian(f: string): Langkah {
  if (f.startsWith('manfaat') || f === 'hpp') return 'manfaat'
  if (['mulai', 'selesai', 'hari', 'syarat.jam.0'].includes(f)) return 'kapan'
  if (f === 'kanal') return 'syarat'
  if (f.startsWith('kuota') || f.startsWith('kode')) return 'kuota'
  if (f === 'div') return 'tim'
  return f === 'mitra' ? 'mitra' : 'nama'
}
const adaSalah = (k: Langkah) => salah.value.some(x => langkahIsian(x[0]) === k)
const opsiDivisi = Object.entries(DIVISI_PROMO).filter(([k]) => k !== 'manajemen').map(([value, label]) => ({ value, label }))
const opsiKanal = Object.entries(KANAL_PROMO).map(([value, label]) => ({ value: value as keyof typeof KANAL_PROMO, label }))
const opsiTipe = Object.entries(TIPE_PROMO).map(([value, label]) => ({ value: value as PromoManfaat, label }))
const judul = computed(() => (!ed.value ? 'Mau buat program apa?' : id.value ? `Ubah ${lama.value?.nama ?? 'program'}` : 'Program baru'))
const keterangan = computed(() => (!ed.value
  ? 'Pilih jenisnya. Isian yang umum sudah disiapkan, tinggal disesuaikan.'
  : terbit.value
    ? 'Program ini sedang terbit. Kalau syaratnya berubah, tim diminta membaca ulang.'
    : 'Isi dari atas ke bawah. Contoh kartu di samping ikut berubah.'))
</script>

<template>
  <AppPage
    :kicker="ed ? JENIS_PROMO[ed.jenis].n : 'Program baru'"
    :title="judul"
    :description="ed ? undefined : keterangan"
    :back="ed ? { label: id ? 'Batal ubah' : 'Pilih jenis lain', to: id ? `/promo/program/${id}` : '/promo/form' } : { label: 'Semua program', to: '/promo/program' }"
  >
    <PromoMuat
      v-slot="{ st }"
      hak="buat"
      tolak="Yang bisa membuat program: Marketing dan Manajemen."
    >
      <template v-if="!ed">
        <UAlert
          v-if="tertunda"
          class="mb-4"
          color="neutral"
          variant="subtle"
          icon="i-lucide-pencil"
          :title="`Ada isian yang belum disimpan: ${tertunda.ed.nama || JENIS_PROMO[tertunda.ed.jenis].n}`"
          :actions="[
            { label: 'Lanjutkan', to: { path: '/promo/form', query: { lanjut: '1' } } },
            { label: 'Buang', color: 'neutral', variant: 'outline', onClick: buang },
          ]"
        />
        <AppSectionTitle
          title="Contoh siap pakai"
          icon="i-lucide-sparkles"
        />
        <div class="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <NuxtLink
            v-for="(t, k) in TEMPLATE_PROMO"
            :key="k"
            :to="{ path: '/promo/form', query: { template: k } }"
            class="flex items-start gap-3 rounded-panel bg-default p-3.5 shadow-panel ring-1 ring-gold/40 transition-shadow hover:ring-gold focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-gold-soft text-gold-deep">
              <UIcon
                :name="t.i"
                class="size-5"
              />
            </span>
            <span class="min-w-0">
              <b class="block text-highlighted">{{ t.n }}</b>
              <span class="text-[13px] leading-snug text-muted">{{ t.d }}</span>
            </span>
          </NuxtLink>
        </div>
        <AppSectionTitle
          title="Buat sendiri"
          icon="i-lucide-layout-grid"
        />
        <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <NuxtLink
            v-for="(j, k) in JENIS_PROMO"
            :key="k"
            :to="{ path: '/promo/form', query: { jenis: k } }"
            class="flex items-start gap-3 rounded-panel bg-default p-3.5 shadow-panel transition-shadow hover:ring-1 hover:ring-gold focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-gold-soft text-gold-deep">
              <UIcon
                :name="j.i"
                class="size-5"
              />
            </span>
            <span class="min-w-0">
              <b class="block text-highlighted">{{ j.n }}</b>
              <span class="text-[13px] leading-snug text-muted">{{ j.d }}</span>
            </span>
          </NuxtLink>
        </div>
      </template>

      <div
        v-else
        class="grid gap-4 lg:h-[calc(100dvh-16rem)] lg:min-h-96 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_380px]"
      >
        <div class="flex min-h-0 min-w-0 flex-col">
          <div
            class="mb-3 flex gap-1.5 overflow-x-auto pb-1"
            role="tablist"
            aria-label="Langkah mengisi program"
          >
            <button
              v-for="(x, i) in daftarLangkah"
              :key="x.k"
              type="button"
              role="tab"
              class="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold focus-visible:outline-2 focus-visible:outline-primary"
              :class="langkah === x.k ? 'border-gold bg-gold-soft text-gold-deep' : 'border-default bg-default text-muted hover:border-accented'"
              :aria-selected="langkah === x.k"
              @click="langkah = x.k"
            >
              <span class="num">{{ i + 1 }}</span>{{ x.n }}
              <UIcon
                v-if="adaSalah(x.k)"
                name="i-lucide-circle-alert"
                class="size-4 text-error"
                aria-label="Ada isian yang belum lengkap"
              />
            </button>
          </div>
          <div class="min-h-0 flex-1 lg:overflow-y-auto">
            <AppPanel
              v-show="langkah === 'nama'"
              title="Nama program"
            >
              <div class="grid gap-3 sm:grid-cols-2">
                <UFormField
                  label="Nama"
                  class="sm:col-span-2"
                  :error="err('nama')"
                >
                  <UInput
                    v-model="ed.nama"
                    class="w-full"
                    size="lg"
                    placeholder="Contoh: Pagi Meeting Hemat"
                  />
                </UFormField>
                <UFormField
                  label="Kalimat untuk tamu"
                  class="sm:col-span-2"
                >
                  <UInput
                    v-model="ed.ringkas"
                    class="w-full"
                    placeholder="Satu kalimat, muncul di halaman tamu"
                  />
                </UFormField>
                <UFormField label="Penanggung jawab">
                  <USelect
                    v-model="ed.pic"
                    :items="opsiPic"
                    class="w-full"
                    placeholder="Pilih"
                  />
                </UFormField>
              </div>
            </AppPanel>

            <AppPanel
              v-show="langkah === 'manfaat'"
              title="Apa yang didapat tamu"
            >
              <PromoPil
                class="mb-4"
                :options="opsiTipe"
                :aktif="t => ed!.manfaat.t === t"
                @pilih="gantiTipe"
              />
              <div class="grid gap-3 sm:grid-cols-2">
                <template v-if="ed.manfaat.t === 'persen'">
                  <UFormField
                    label="Diskon (%)"
                    :error="err('manfaat.n')"
                  >
                    <UInput
                      :model-value="String(ed.manfaat.n ?? '')"
                      class="w-full"
                      inputmode="numeric"
                      placeholder="20"
                      @update:model-value="v => ed!.manfaat.n = angka(v)"
                    />
                  </UFormField>
                  <UFormField
                    label="Potongan maksimal"
                    help="Sebaiknya diisi supaya bill besar tidak bocor."
                  >
                    <AppNominal
                      :model-value="ed.manfaat.max"
                      class="w-full"
                      placeholder="Tanpa batas"
                      @update:model-value="v => ed!.manfaat.max = angka(v)"
                    />
                  </UFormField>
                  <UFormField
                    label="Khusus item tertentu"
                    class="sm:col-span-2"
                  >
                    <UInput
                      v-model="ed.manfaat.item"
                      class="w-full"
                      placeholder="Kosong = semua menu"
                    />
                  </UFormField>
                </template>
                <template v-else-if="ed.manfaat.t === 'potong'">
                  <UFormField
                    label="Potongan"
                    :error="err('manfaat.n')"
                  >
                    <AppNominal
                      :model-value="ed.manfaat.n"
                      class="w-full"
                      @update:model-value="v => ed!.manfaat.n = angka(v)"
                    />
                  </UFormField>
                  <UFormField label="Khusus item tertentu">
                    <UInput
                      v-model="ed.manfaat.item"
                      class="w-full"
                      placeholder="Kosong = semua menu"
                    />
                  </UFormField>
                </template>
                <template v-else-if="ed.manfaat.t === 'gratis'">
                  <UFormField
                    label="Item gratis"
                    :error="err('manfaat.item')"
                  >
                    <UInput
                      v-model="ed.manfaat.item"
                      class="w-full"
                      placeholder="Kopi susu regular"
                    />
                  </UFormField>
                  <UFormField label="Jumlah">
                    <UInput
                      :model-value="ed.manfaat.qty"
                      class="w-full"
                      inputmode="numeric"
                      @update:model-value="v => ed!.manfaat.qty = angka(v) ?? 1"
                    />
                  </UFormField>
                </template>
                <template v-else-if="ed.manfaat.t === 'bxgy'">
                  <UFormField
                    label="Item"
                    class="sm:col-span-2"
                    :error="err('manfaat.item')"
                  >
                    <UInput
                      v-model="ed.manfaat.item"
                      class="w-full"
                      placeholder="mocktail"
                    />
                  </UFormField>
                  <UFormField label="Beli">
                    <UInput
                      :model-value="ed.manfaat.beli"
                      class="w-full"
                      inputmode="numeric"
                      @update:model-value="v => ed!.manfaat.beli = angka(v) ?? 1"
                    />
                  </UFormField>
                  <UFormField label="Gratis">
                    <UInput
                      :model-value="ed.manfaat.dapat"
                      class="w-full"
                      inputmode="numeric"
                      @update:model-value="v => ed!.manfaat.dapat = angka(v) ?? 1"
                    />
                  </UFormField>
                </template>
                <template v-else-if="ed.manfaat.t === 'paket'">
                  <UFormField
                    label="Isi paket"
                    class="sm:col-span-2"
                    :error="err('manfaat.item')"
                  >
                    <UInput
                      v-model="ed.manfaat.item"
                      class="w-full"
                      placeholder="Pizza Romana + 4 minuman"
                    />
                  </UFormField>
                  <UFormField
                    label="Harga promo"
                    :error="err('manfaat.n')"
                  >
                    <AppNominal
                      :model-value="ed.manfaat.n"
                      class="w-full"
                      @update:model-value="v => ed!.manfaat.n = angka(v)"
                    />
                  </UFormField>
                  <UFormField
                    label="Harga normal"
                    :error="err('manfaat.normal')"
                  >
                    <AppNominal
                      :model-value="ed.manfaat.normal"
                      class="w-full"
                      @update:model-value="v => ed!.manfaat.normal = angka(v)"
                    />
                  </UFormField>
                </template>
                <template v-else>
                  <UFormField
                    label="Jumlah poin"
                    :error="err('manfaat.n')"
                  >
                    <UInput
                      :model-value="String(ed.manfaat.n ?? '')"
                      class="w-full"
                      inputmode="numeric"
                      placeholder="50"
                      @update:model-value="v => ed!.manfaat.n = angka(v)"
                    />
                  </UFormField>
                  <UFormField
                    label="Hadiah"
                    :error="err('manfaat.item')"
                  >
                    <UInput
                      v-model="ed.manfaat.item"
                      class="w-full"
                      placeholder="1 kopi susu regular"
                    />
                  </UFormField>
                </template>
                <UFormField
                  v-if="['gratis', 'bxgy', 'poin'].includes(ed.manfaat.t)"
                  label="HPP per pemakaian"
                  help="Modal bahan untuk item gratisnya. Hanya terlihat Manajemen, Marketing, dan Finance."
                  :error="err('hpp')"
                >
                  <AppNominal
                    :model-value="ed.hpp"
                    class="w-full"
                    @update:model-value="v => ed!.hpp = angka(v)"
                  />
                </UFormField>
              </div>
            </AppPanel>

            <AppPanel
              v-if="butuhMitra"
              v-show="langkah === 'mitra'"
              :title="ed.jenis === 'sponsor' ? 'Event dan mitra' : 'Mitra atau komunitas'"
            >
              <div class="grid gap-3 sm:grid-cols-2">
                <UFormField
                  label="Mitra"
                  class="sm:col-span-2"
                  :error="err('mitra')"
                >
                  <div class="flex gap-2">
                    <USelect
                      v-model="ed.mitra"
                      :items="opsiMitra"
                      class="min-w-0 flex-1"
                      placeholder="Pilih mitra"
                    />
                    <UButton
                      color="neutral"
                      variant="outline"
                      icon="i-lucide-plus"
                      @click="mitraBuka = true"
                    >
                      Baru
                    </UButton>
                  </div>
                </UFormField>
                <template v-if="ed.jenis === 'sponsor'">
                  <UFormField label="Nama event">
                    <UInput
                      v-model="ed.event.nama"
                      class="w-full"
                    />
                  </UFormField>
                  <UFormField label="Tanggal event">
                    <AppTanggal
                      v-model="ed.event.tgl"
                      class="w-full"
                    />
                  </UFormField>
                  <UFormField
                    label="Lokasi"
                    class="sm:col-span-2"
                  >
                    <UInput
                      v-model="ed.event.lokasi"
                      class="w-full"
                    />
                  </UFormField>
                </template>
              </div>
              <p class="mt-4 mb-1.5 text-sm font-semibold text-muted">
                Yang kita dapat sebagai imbalan
              </p>
              <div
                v-for="(b, i) in ed.balik"
                :key="i"
                class="mb-2 flex gap-2"
              >
                <UInput
                  v-model="b.t"
                  class="flex-1"
                  :aria-label="`Imbalan ${i + 1}`"
                />
                <UButton
                  color="neutral"
                  variant="outline"
                  icon="i-lucide-x"
                  aria-label="Hapus imbalan"
                  @click="ed!.balik.splice(i, 1)"
                />
              </div>
              <UButton
                size="sm"
                color="neutral"
                variant="outline"
                icon="i-lucide-plus"
                @click="ed!.balik.push({ t: '', ok: false })"
              >
                Tambah imbalan
              </UButton>
              <p class="mt-1.5 text-xs text-muted">
                Contoh: logo di backdrop, sebutan di story, booth, data peserta. Bisa dicentang setelah diterima.
              </p>
            </AppPanel>

            <AppPanel
              v-show="langkah === 'kapan'"
              title="Kapan berlaku"
            >
              <div class="grid gap-3 sm:grid-cols-2">
                <UFormField
                  label="Mulai"
                  :error="err('mulai')"
                >
                  <AppTanggal
                    v-model="ed.mulai"
                    class="w-full"
                  />
                </UFormField>
                <UFormField
                  label="Selesai"
                  :error="err('selesai')"
                >
                  <AppTanggal
                    v-model="ed.selesai"
                    class="w-full"
                  />
                </UFormField>
              </div>
              <template v-if="ed.jenis === 'hari'">
                <p class="mt-4 mb-1.5 text-sm font-semibold text-muted">
                  Isi cepat dari hari spesial
                </p>
                <PromoPil
                  :options="hariDepan(st, kini, 8).map(h => ({ value: `${h.t}|${h.n}`, label: `${h.n}, ${tglPromo(h.t)}${h.kira ? ' (perkiraan)' : ''}` }))"
                  :aktif="v => ed!.mulai === v.split('|')[0] && ed!.selesai === v.split('|')[0]"
                  @pilih="v => hariSpesialPilih(v.split('|')[0]!, v.split('|')[1]!)"
                />
              </template>
              <p class="mt-4 mb-1.5 text-sm font-semibold text-muted">
                Hari
              </p>
              <PromoPil
                :options="opsiHari"
                :aktif="d => ed!.syarat.hari.includes(d)"
                @pilih="d => ed!.syarat.hari = alih(ed!.syarat.hari, d).sort()"
              />
              <p
                v-if="err('hari')"
                class="mt-1 text-sm text-error"
                role="alert"
              >
                {{ err('hari') }}
              </p>
              <p class="mt-4 mb-1.5 text-sm font-semibold text-muted">
                Jam
              </p>
              <PromoPil
                :options="opsiJam"
                :aktif="v => (jamAtur ? 'atur' : jamAktif) === v"
                @pilih="gantiJam"
              />
              <div
                v-if="ed.syarat.jam && (jamAtur || jamAktif === 'atur')"
                class="mt-3 grid grid-cols-2 gap-3"
              >
                <UFormField
                  label="Dari jam"
                  :error="err('syarat.jam.0')"
                >
                  <AppJam
                    v-model="ed.syarat.jam[0]"
                    class="w-full"
                  />
                </UFormField>
                <UFormField label="Sampai jam">
                  <AppJam
                    v-model="ed.syarat.jam[1]"
                    class="w-full"
                  />
                </UFormField>
              </div>
              <p class="mt-4 mb-1.5 text-sm font-semibold text-muted">
                Libur promo (opsional)
              </p>
              <p class="-mt-1 mb-1.5 text-sm text-muted">
                Promo tidak bisa dipakai pada tanggal ini, misalnya malam tahun baru. Pilih tanggalnya, lalu tekan Tambah tanggal.
              </p>
              <div class="flex flex-wrap items-center gap-2">
                <!-- Only days inside the promo period: a day outside it would change nothing. -->
                <AppTanggal
                  v-model="kecuali"
                  class="w-48"
                  :min="ed.mulai"
                  :max="ed.selesai"
                  :mulai="ed.mulai"
                  :disabled="!ed.mulai || !ed.selesai"
                  :placeholder="ed.mulai && ed.selesai ? 'Pilih tanggal' : 'Isi Mulai dan Selesai'"
                />
                <UButton
                  color="neutral"
                  variant="outline"
                  :disabled="!kecuali"
                  @click="tambahKecuali"
                >
                  Tambah tanggal
                </UButton>
                <UButton
                  v-for="t in ed.syarat.kecuali"
                  :key="t"
                  size="sm"
                  color="neutral"
                  variant="soft"
                  trailing-icon="i-lucide-x"
                  :aria-label="`Hapus ${tglPromo(t)}`"
                  @click="ed!.syarat.kecuali = ed!.syarat.kecuali.filter(x => x !== t)"
                >
                  {{ tglPromo(t) }}
                </UButton>
              </div>
            </AppPanel>

            <AppPanel
              v-show="langkah === 'syarat'"
              title="Syarat"
            >
              <div class="grid gap-3 sm:grid-cols-2">
                <UFormField label="Minimum belanja">
                  <AppNominal
                    :model-value="ed.syarat.min"
                    class="w-full"
                    placeholder="Tanpa minimum"
                    @update:model-value="v => ed!.syarat.min = angka(v)"
                  />
                </UFormField>
                <UFormField
                  v-if="ed.jenis === 'ultah'"
                  label="Jarak dari tanggal ulang tahun (hari)"
                  help="3 artinya H-3 sampai H+3. 0 artinya tepat di harinya."
                >
                  <UInput
                    :model-value="ed.syarat.ultah ?? 0"
                    class="w-full"
                    inputmode="numeric"
                    @update:model-value="v => ed!.syarat.ultah = angka(v) ?? 0"
                  />
                </UFormField>
                <UFormField
                  label="Bukti yang dicek kasir"
                  class="sm:col-span-2"
                >
                  <UInput
                    v-model="ed.syarat.bukti"
                    class="w-full"
                    placeholder="Contoh: KTP, kartu member, kartu mahasiswa"
                  />
                </UFormField>
              </div>
              <p class="mt-4 mb-1.5 text-sm font-semibold text-muted">
                Berlaku untuk
              </p>
              <PromoPil
                :options="opsiKanal"
                :aktif="k => ed!.syarat.kanal.includes(k)"
                @pilih="k => ed!.syarat.kanal = alih(ed!.syarat.kanal, k)"
              />
              <p
                v-if="err('kanal')"
                class="mt-1 text-sm text-error"
                role="alert"
              >
                {{ err('kanal') }}
              </p>
              <UCheckbox
                v-model="ed.syarat.member"
                class="mt-4"
                label="Khusus member reservasi"
                description="Kasir mengisi nomor HP tamu; yang belum terdaftar ditolak. Member didaftarkan di Input Reservasi."
              />
              <UCheckbox
                v-model="ed.syarat.gabung"
                class="mt-4"
                label="Boleh digabung dengan promo lain"
              />
              <UFormField
                label="Ketentuan tambahan"
                class="mt-3"
              >
                <UTextarea
                  v-model="ed.syarat.catatan"
                  class="w-full"
                  :rows="3"
                  placeholder="Satu ketentuan per baris"
                />
              </UFormField>
            </AppPanel>

            <AppPanel
              v-show="langkah === 'kuota'"
              title="Kuota dan kode"
            >
              <div class="grid gap-3 sm:grid-cols-3">
                <UFormField
                  label="Kuota total"
                  :error="err('kuota.total')"
                >
                  <UInput
                    :model-value="String(ed.kuota.total ?? '')"
                    class="w-full"
                    inputmode="numeric"
                    placeholder="100"
                    @update:model-value="v => ed!.kuota.total = angka(v)"
                  />
                </UFormField>
                <UFormField label="Maksimal per hari">
                  <UInput
                    :model-value="String(ed.kuota.hari ?? '')"
                    class="w-full"
                    inputmode="numeric"
                    placeholder="Tanpa batas"
                    @update:model-value="v => ed!.kuota.hari = angka(v)"
                  />
                </UFormField>
                <UFormField label="Maksimal per orang">
                  <UInput
                    :model-value="String(ed.kuota.orang ?? '')"
                    class="w-full"
                    inputmode="numeric"
                    placeholder="Tanpa batas"
                    @update:model-value="v => ed!.kuota.orang = angka(v)"
                  />
                </UFormField>
              </div>
              <p class="mt-4 mb-1.5 text-sm font-semibold text-muted">
                Kode
              </p>
              <PromoPil
                :options="[{ value: 'tanpa' as const, label: 'Tanpa kode' }, { value: 'umum' as const, label: 'Satu kode untuk semua' }, { value: 'unik' as const, label: 'Kode unik per voucher' }]"
                :aktif="k => ed!.kodeMode === k"
                @pilih="k => ed!.kodeMode = k"
              />
              <div class="mt-3 grid gap-3 sm:grid-cols-2">
                <UFormField
                  v-if="ed.kodeMode === 'umum'"
                  label="Kode promo"
                  :error="err('kodeUmum')"
                >
                  <UInput
                    v-model="ed.kodeUmum"
                    class="w-full"
                    placeholder="NGOPIYUK"
                    :ui="{ base: 'uppercase' }"
                  />
                </UFormField>
                <UFormField
                  v-else-if="ed.kodeMode === 'unik'"
                  label="Awalan kode"
                  help="Kode dibuat otomatis sebanyak kuota saat program terbit. Tiap kode hanya bisa dipakai sekali."
                >
                  <UInput
                    v-model="ed.awalan"
                    class="w-full"
                    placeholder="HYR"
                    :maxlength="6"
                    :ui="{ base: 'uppercase' }"
                  />
                </UFormField>
              </div>
            </AppPanel>

            <AppPanel
              v-show="langkah === 'tim'"
              title="Siapa yang harus tahu"
              description="Divisi yang dipilih melihat program ini dan diminta konfirmasi baca."
            >
              <PromoPil
                :options="opsiDivisi"
                :aktif="d => ed!.div.includes(d)"
                @pilih="d => ed!.div = alih(ed!.div, d)"
              />
              <p
                v-if="err('div')"
                class="mt-1 text-sm text-error"
                role="alert"
              >
                {{ err('div') }}
              </p>
              <UFormField
                v-for="d in ed.div.filter(x => DIVISI_PROMO[x])"
                :key="d"
                :label="`Tugas ${DIVISI_PROMO[d]}`"
                class="mt-3"
              >
                <UTextarea
                  v-model="ed.instr[d]"
                  class="w-full"
                  autoresize
                  :rows="d === 'kasir' ? 4 : 2"
                  :placeholder="autoInstr(ed, d)"
                />
              </UFormField>
              <p class="mt-2 text-xs text-muted">
                Kosongkan untuk memakai tugas otomatis yang terlihat abu-abu.
              </p>
              <UCheckbox
                v-model="ed.publik"
                class="mt-3"
                label="Tampilkan di halaman tamu"
              />
            </AppPanel>
          </div>

          <p
            v-if="salah.length"
            class="mt-2 text-sm font-semibold text-error"
            role="alert"
          >
            {{ salah.length }} isian perlu dilengkapi: {{ salah.map(x => x[1]).join('; ') }}.
          </p>
          <!-- Stays in sight: at the foot of the column on a wide screen, stuck to the bottom on a small one. -->
          <div class="sticky bottom-0 z-10 flex flex-wrap items-center gap-2 border-t border-default bg-muted py-3 lg:static">
            <UButton
              label="Kembali"
              icon="i-lucide-chevron-left"
              aria-label="Kembali"
              :ui="{ label: 'max-sm:hidden' }"
              color="neutral"
              variant="outline"
              :disabled="urutan <= 0"
              @click="geserLangkah(-1)"
            />
            <UButton
              label="Lanjut"
              trailing-icon="i-lucide-chevron-right"
              color="neutral"
              variant="outline"
              :disabled="urutan >= daftarLangkah.length - 1"
              @click="geserLangkah(1)"
            />
            <span class="grow" />
            <UButton
              v-if="!terbit"
              color="neutral"
              variant="outline"
              :loading="sibuk"
              @click="simpan(true)"
            >
              Simpan draft
            </UButton>
            <UButton
              :loading="sibuk"
              @click="simpan(false)"
            >
              {{ labelKirim }}
            </UButton>
          </div>
        </div>

        <aside class="min-h-0 min-w-0 lg:overflow-y-auto">
          <p class="mb-2 text-sm font-semibold text-muted">
            Yang dilihat tim
          </p>
          <PromoKartu
            class="mb-4"
            :p="ed"
            :st="st"
            :kini="kini"
            pv
          />
          <AppPanel title="Biaya kalau semua kuota terpakai">
            <template v-if="risiko">
              <p class="font-display text-2xl font-extrabold text-highlighted num">
                {{ risiko.maks != null ? rupiah(risiko.maks) : 'Tidak terbatas' }}
              </p>
              <p class="text-sm text-muted">
                {{ risiko.maks != null
                  ? `${risiko.kali} pemakaian × ${rupiah(risiko.per)}${ed.manfaat.t === 'persen' && !ed.manfaat.max ? ', perkiraan dari rata-rata bill' : ''}`
                  : 'Isi kuota total atau kuota per hari supaya bisa dihitung.' }}
              </p>
              <div
                v-if="alasan.length"
                class="mt-3 rounded-field bg-warning/10 p-3 text-sm"
              >
                <b>{{ mj ? 'Di atas batas biasa' : 'Perlu persetujuan manajemen' }}</b>
                <ul class="list-disc ps-5">
                  <li
                    v-for="x in alasan"
                    :key="x"
                  >
                    {{ x }}
                  </li>
                </ul>
              </div>
              <p
                v-else
                class="mt-3 text-sm font-semibold text-success"
              >
                Di bawah batas, bisa langsung terbit.
              </p>
            </template>
          </AppPanel>
          <AppPanel title="Syarat di halaman tamu">
            <ul class="list-disc space-y-1 ps-5 text-sm text-muted">
              <li
                v-for="x in (ed.mulai && ed.selesai ? snk(ed) : ['Isi tanggal dulu'])"
                :key="x"
              >
                {{ x }}
              </li>
            </ul>
          </AppPanel>
        </aside>
      </div>

      <PromoMitraForm
        v-model:open="mitraBuka"
        @simpan="m => { if (ed) ed.mitra = m }"
      />
    </PromoMuat>
  </AppPage>
</template>
