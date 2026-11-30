<!--
  Konten › Google Review (deploy/konten/analytics/index.html #greview; D.24).
  Guest reviews, follow-up, replies and AI analysis.
  A red banner on top lists the 1-3 star reviews of the last 30 days nobody
  has marked "sudah ditangani" yet (owner, Nov 2026); Detail opens that review.
  n8n posts the same reviews to the Koordinasi WhatsApp group; 4-5 stars are
  answered by the n8n AI on its own.
-->
<script setup lang="ts">
import type { Envelope } from '~/composables/useApi'
import {
  balasGoogleReview, drafAiGoogleReview, getHalamanGoogleReview, tanganiGoogleReview, nomorResmiGreview, NOMOR_RESERVASI_GREVIEW,
  useGoogleReviewState, LABEL_TINGKAT_GREVIEW,
  type ReviewGoogle, type SaringGreview, type HalamanGreview,
} from '~/composables/useGoogleReview'

definePageMeta({ access: ['konten', 'campaign'] })

const toast = useToast()
const route = useRoute()
const { status, data, galat, sinkronJalan, muat, sinkronkan } = useGoogleReviewState()

// OAuth landing (?google=ok|gagal&pesan=…#greview, like legacy).
const pitaOauth = ref('')
onMounted(() => {
  const q = route.query
  if (q.google === 'ok') {
    pitaOauth.value = String(q.pesan || 'Google Business Profile terhubung.')
    muat()
  }
  else if (q.google === 'gagal') {
    pitaOauth.value = `Gagal menghubungkan: ${q.pesan || 'coba lagi dari tombol Hubungkan.'}`
  }
  else {
    muat()
  }
})

const saring = ref<SaringGreview>('tangani')
const cari = ref('')
const buka = ref('')
const draf = ref<Record<string, string | undefined>>({})
const kirimJalan = ref('')
/** Reviews whose reply box was filled by the AI draft (sent as "AI"). */
const dariAi = ref<Record<string, boolean>>({})
const drafJalan = ref('')
async function drafAi(r: ReviewGoogle) {
  drafJalan.value = r.id
  try {
    const res = await drafAiGoogleReview(r.id)
    draf.value[r.id] = res.data.balasan
    dariAi.value[r.id] = true
  }
  catch (e) { toast.add({ title: apiErrorMessage(e), color: 'error' }) }
  drafJalan.value = ''
}
/** Who sent the reply: the AI draft, a person from the system, or Google directly. */
function pengirimBalasan(r: ReviewGoogle) {
  if (Number(r.balasanAi) === 1) return 'dibalas AI' + (r.balasanOleh ? ' · dikirim ' + r.balasanOleh : '')
  if (r.balasanOleh) return 'dibalas manual · akun ' + r.balasanOleh
  return 'dibalas langsung di Google (di luar sistem)'
}

// The list loads per page from the server (owner request, Nov 2026).
const hal = ref(1)
const PER = 20
const hasil = ref<HalamanGreview | null>(null)
const memuatDaftar = ref(false)
const galatDaftar = ref('')
const daftar = computed<ReviewGoogle[]>(() => hasil.value?.rows ?? [])
let reqDaftar = 0
const { mulai: mulaiProses } = useProses()
async function muatDaftar() {
  const id = ++reqDaftar
  memuatDaftar.value = true
  const selesai = mulaiProses(`Memuat review halaman ${hal.value}…`)
  galatDaftar.value = ''
  try {
    const r = await getHalamanGoogleReview({
      tempat: tempatPilih.value || undefined, saring: saring.value, cari: cari.value.trim() || undefined,
      topik: topikPilih.value || undefined, hal: hal.value, per: PER,
    })
    if (id === reqDaftar) hasil.value = r
  }
  catch (e) {
    if (id === reqDaftar) galatDaftar.value = apiErrorMessage(e)
  }
  finally {
    selesai()
    if (id === reqDaftar) memuatDaftar.value = false
  }
}
let tundaCari: ReturnType<typeof setTimeout> | undefined
watch(cari, () => {
  clearTimeout(tundaCari)
  tundaCari = setTimeout(() => {
    if (hal.value !== 1) hal.value = 1
    else muatDaftar()
  }, 350)
})

const tempatPilih = ref('')

// Colour topic tags (like the Google Maps "menu" chips), read from the review
// text by keyword — reviews carry no topic data of their own.
const TOPIK = [
  { id: 'makanan', label: 'Makanan', kelas: 'bg-orange-500 text-white ring-orange-700', kata: /makan|food|menu|rasa|enak|lezat|steak|ayam|ikan|nasi|mie|pasta|pizza|dessert|porsi|sambal|seafood|daging/ },
  { id: 'minuman', label: 'Minuman', kelas: 'bg-sky-500 text-white ring-sky-700', kata: /minum|kopi|coffee|jus|juice|teh |tea|mocktail|cocktail|drink|es / },
  { id: 'pelayanan', label: 'Pelayanan', kelas: 'bg-emerald-500 text-white ring-emerald-700', kata: /layan|service|staf|staff|pelayan|waiter|ramah|friendly|sopan|lama|lambat|cepat|tunggu/ },
  { id: 'suasana', label: 'Suasana', kelas: 'bg-violet-500 text-white ring-violet-700', kata: /suasana|tempat|nyaman|cozy|view|pemandangan|musik|music|live|dekor|interior|ambience|atmosph|instagramable|aesthetic/ },
  { id: 'harga', label: 'Harga', kelas: 'bg-amber-500 text-white ring-amber-700', kata: /harga|price|mahal|murah|worth|terjangkau|pricey|bayar|tagihan|bill/ },
  { id: 'kebersihan', label: 'Kebersihan', kelas: 'bg-teal-500 text-white ring-teal-700', kata: /bersih|kotor|clean|dirty|toilet|wc|bau|lalat|kecoa/ },
  { id: 'lokasi', label: 'Lokasi & Parkir', kelas: 'bg-rose-500 text-white ring-rose-700', kata: /parkir|parking|lokasi|location|akses|jalan|macet|strategis/ },
  { id: 'reservasi', label: 'Reservasi & Acara', kelas: 'bg-indigo-500 text-white ring-indigo-700', kata: /reserv|booking|book |acara|event|ulang tahun|birthday|meeting|rombongan|wedding/ },
] as const
type IdTopik = typeof TOPIK[number]['id']
const topikReview = (r: ReviewGoogle) => TOPIK.filter(k => r.topik?.includes(k.id))
const topikPilih = ref<IdTopik | ''>('')
const hitungTopik = computed(() => TOPIK.map(k => ({ ...k, jumlah: ringkas.value?.topik[k.id] ?? 0 })).filter(k => k.jumlah))
watch([saring, tempatPilih, topikPilih], () => {
  if (hal.value !== 1) hal.value = 1
  else muatDaftar()
})
watch(hal, muatDaftar)
// Every reload of the screen (reply, handled, AI, sync) refreshes the page too.
watch(data, muatDaftar)
const kartuRating = (n: number) => Number(n) <= 2
  ? 'border-l-error'
  : Number(n) === 3
    ? 'border-l-warning'
    : 'border-l-success'
const WARNA_SARING: Record<string, string> = { tangani: 'bg-orange-500', segera: 'bg-red-500', belum: 'bg-amber-500', rendah: 'bg-rose-500', dibalas: 'bg-sky-500', selesai: 'bg-emerald-500', semua: 'bg-neutral-400' }
const tempat = computed(() => data.value?.tempat ?? [])

const bintang = (n: number) => '★★★★★'.slice(0, Math.max(0, Math.min(5, Math.round(Number(n) || 0)))) || '—'

async function kirim(r: ReviewGoogle) {
  const isi = nomorResmiGreview((draf.value[r.id] ?? r.balasan ?? '').trim())
  if (!isi) {
    toast.add({ title: 'Tulis balasannya dulu.', color: 'error' })
    return
  }
  // The reply goes PUBLIC on Google Maps — the question names the guest, so a
  // content-free OK cannot send it by accident.
  if (!confirm(`Kirim balasan ke ulasan ${r.penulis || 'tamu'} (${r.rating}★)?\n\nBalasan langsung terbit publik di Google Maps atas nama bisnis.`)) return
  kirimJalan.value = r.id
  try {
    await balasGoogleReview(r.id, isi, !!dariAi.value[r.id])
    draf.value[r.id] = undefined
    dariAi.value[r.id] = false
    buka.value = ''
    toast.add({ title: 'Balasan terkirim ke Google.', color: 'success' })
    await muat()
  }
  catch (e) { toast.add({ title: apiErrorMessage(e), color: 'error' }) }
  kirimJalan.value = ''
}

async function tandai(r: ReviewGoogle, ya: boolean) {
  let cat = ''
  if (ya) {
    const jawab = prompt('Catatan tindak lanjut (opsional) — mis. "tamu sudah dihubungi, voucher diberikan":', '')
    if (jawab === null) return
    cat = jawab
  }
  try {
    await tanganiGoogleReview(r.id, ya, cat)
    toast.add({ title: ya ? 'Ditandai sudah ditangani.' : 'Tanda ditangani dibatalkan.', color: 'success' })
    await muat()
  }
  catch (e) { toast.add({ title: apiErrorMessage(e), color: 'error' }) }
}

const hubungkanSibuk = ref(false)
async function hubungkanGoogle() {
  hubungkanSibuk.value = true
  try {
    const res = await useApi()<Envelope<{ url: string }>>('/konten/analytics/google/start', { method: 'POST' })
    await navigateTo(res.data.url, { external: true })
  }
  catch (e) { toast.add({ title: apiErrorMessage(e), color: 'error' }) }
  finally { hubungkanSibuk.value = false }
}

const periodeAi = ref('90')
const aiSibuk = ref(false)
const aiGalat = ref('')
const ringkas = computed(() => hasil.value?.ringkas)
const jumlahUlasan = computed(() => ringkas.value?.total ?? 0)
const rata30 = computed(() => ringkas.value?.rating30 != null ? ringkas.value.rating30.toFixed(1) : '-')
const belumBalas = computed(() => ringkas.value?.belumBalas ?? 0)
const distribusi = computed(() => [5, 4, 3, 2, 1].map(bintang => ({
  bintang,
  jumlah: ringkas.value?.distribusi[bintang] ?? 0,
})))
async function analisa() {
  if (aiSibuk.value) return
  aiSibuk.value = true
  aiGalat.value = ''
  try {
    await useApi()('/konten/analytics/google/ai', { method: 'POST', body: { hari: Number(periodeAi.value), tempat: tempatPilih.value || undefined } })
    await muat()
  }
  catch (e) { aiGalat.value = apiErrorMessage(e) }
  finally { aiSibuk.value = false }
}

const segSegera = computed(() => ringkas.value?.segera ?? 0)

/**
 * Bad reviews (1-3 stars, last 30 days) nobody marked handled yet, newest first.
 * The list below is paged, so the banner asks the server for its own rows.
 */
const HARI_BANNER = 30
const rowsJelek = ref<ReviewGoogle[]>([])
async function muatJelek() {
  try {
    const r = await getHalamanGoogleReview({ tempat: tempatPilih.value || undefined, saring: 'rendah', hal: 1, per: 100 })
    rowsJelek.value = r.rows
  }
  catch { /* the banner is a hint; the list below shows its own error */ }
}
watch([data, tempatPilih], muatJelek)
const reviewJelek = computed(() => rowsJelek.value
  .filter(r => Number(r.rating) <= 3 && Number(r.ditangani) !== 1 && r.waktuMs >= Date.now() - HARI_BANNER * 86400e3)
  .sort((a, b) => b.waktuMs - a.waktuMs))
const lalu = (ms: number) => {
  const jam = Math.max(0, Math.floor((Date.now() - ms) / 3600e3))
  return jam < 1 ? 'baru saja' : jam < 24 ? `${jam} jam lalu` : `${Math.floor(jam / 24)} hari lalu`
}
/** Open one review in the list below: filter on 1-3 stars (newest first), wait for the page, scroll to it. */
async function lihatDetail(r?: ReviewGoogle) {
  const berubah = saring.value !== 'rendah' || !!cari.value || !!topikPilih.value || hal.value !== 1
  saring.value = 'rendah'
  cari.value = ''
  topikPilih.value = ''
  hal.value = 1
  if (berubah) {
    await new Promise<void>((selesai) => {
      let stop = () => {}
      const akhiri = () => {
        clearTimeout(batas)
        stop()
        selesai()
      }
      const batas = setTimeout(akhiri, 8000)
      stop = watch(memuatDaftar, (v) => {
        if (!v) akhiri()
      })
    })
  }
  if (r) buka.value = r.id
  await nextTick()
  document.getElementById(r ? `review-${r.id}` : 'daftar-review')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <KontenGerbang lihat="greview">
    <AppPage
      title="Google Review"
      description="Ulasan Google tamu: yang perlu ditangani, dibalas langsung, dan dianalisa AI"
    >
      <div id="greview">
        <UAlert
          v-if="pitaOauth"
          color="info"
          variant="subtle"
          icon="i-lucide-info"
          :title="pitaOauth"
          class="mb-5"
        />

        <AppPanel
          v-if="status !== 'ok'"
          title="Google Review"
        >
          <div
            v-if="status === 'muat' || status === 'idle'"
            class="space-y-2 py-6"
          >
            <!-- Loading rows mirror the review list below. -->
            <USkeleton
              v-for="i in 3"
              :key="i"
              class="h-12 w-full"
            />
            <p class="pt-1 text-center text-sm text-muted">
              Memuat review…
            </p>
          </div>
          <div v-else>
            <UAlert
              color="warning"
              variant="subtle"
              icon="i-lucide-triangle-alert"
              title="Gagal memuat Google Review"
              class="mb-3"
            />
            <p
              v-if="galat"
              class="mb-3 text-sm text-muted"
            >
              {{ galat }}
            </p>
            <UButton
              label="Coba lagi"
              icon="i-lucide-refresh-cw"
              color="neutral"
              variant="outline"
              @click="muat()"
            />
          </div>
        </AppPanel>

        <template v-else>
          <!-- Bad reviews nobody handled yet: process them first. -->
          <div
            v-if="reviewJelek.length"
            class="mb-6 rounded-panel border border-error/40 bg-error/10 p-4 sm:p-5"
            role="alert"
          >
            <p class="flex items-center gap-2 text-base font-bold text-error">
              <UIcon
                name="i-lucide-siren"
                class="size-5 shrink-0"
              />
              {{ reviewJelek.length }} review jelek belum ditangani — segera diproses
            </p>
            <ul class="mt-3 divide-y divide-error/20">
              <li
                v-for="r in reviewJelek.slice(0, 5)"
                :key="r.id"
                class="flex items-center gap-3 py-2.5"
              >
                <span class="w-9 shrink-0 font-bold text-error">{{ r.rating }} ★</span>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-semibold text-highlighted">
                    {{ r.penulis || 'Pengguna Google' }}
                    <span class="font-normal text-muted">· {{ lalu(r.waktuMs) }}{{ r.balasan ? ' · sudah dibalas' : '' }}</span>
                  </p>
                  <p class="truncate text-sm text-muted">
                    {{ r.teks ? `"${r.teks}"` : '(hanya bintang, tanpa tulisan)' }}
                  </p>
                </div>
                <UButton
                  size="sm"
                  color="error"
                  variant="soft"
                  trailing-icon="i-lucide-arrow-right"
                  label="Detail"
                  @click="lihatDetail(r)"
                />
              </li>
            </ul>
            <UButton
              v-if="reviewJelek.length > 5"
              class="mt-2"
              size="sm"
              color="error"
              variant="link"
              :label="`Lihat semua yang belum (${reviewJelek.length})`"
              @click="lihatDetail()"
            />
          </div>

          <AppPanel title="Sumber review">
            <template #actions>
              <UButton
                v-if="!data?.akun?.terhubung"
                label="Hubungkan Google"
                icon="i-lucide-link"
                color="neutral"
                variant="outline"
                size="sm"
                :loading="hubungkanSibuk"
                @click="hubungkanGoogle()"
              />
              <UButton
                label="Sinkronkan"
                icon="i-lucide-refresh-cw"
                size="sm"
                :loading="sinkronJalan"
                @click="sinkronkan()"
              />
            </template>
            <AppStatus :color="data?.akun?.terhubung ? 'success' : 'neutral'">
              {{ data?.akun?.terhubung ? 'Google Business terhubung' : 'Google Business belum terhubung' }}
            </AppStatus>
            <p class="mt-2 text-sm text-muted">
              {{ data?.totalTersimpan || 0 }} review tersimpan · sinkron terakhir
              {{ data?.syncAt ? new Date(data.syncAt).toLocaleString('id-ID') : 'belum pernah' }}.
            </p>
            <div
              v-if="tempat.length"
              class="mt-3 grid gap-3 md:grid-cols-3"
            >
              <div
                v-for="t in tempat"
                :key="t.id"
                class="rounded-panel border border-default p-3"
              >
                <p class="font-semibold text-highlighted">
                  {{ t.nama || t.id }}
                </p>
                <p
                  v-if="t.alamat"
                  class="text-xs text-muted"
                >
                  {{ t.alamat }}
                </p>
                <p class="mt-1 text-sm">
                  <span class="text-primary-700">{{ bintang(t.rating ?? 0) }}</span>
                  <b class="num">{{ t.rating ?? '—' }}</b>
                  <span class="text-muted">· {{ t.total ?? '—' }} ulasan · {{ t.sumber === 'gbp' ? 'Business Profile' : 'Places API' }}</span>
                </p>
              </div>
            </div>
          </AppPanel>

          <AppStatGrid :count="3">
            <AppStat
              label="Perlu segera"
              :value="segSegera"
              icon="i-lucide-alarm-clock"
              tone="warning"
            />
            <AppStat
              label="Keluhan belum dibalas"
              :value="belumBalas"
              icon="i-lucide-message-circle"
            />
            <AppStat
              label="Rata-rata 30 hari"
              :value="rata30"
              icon="i-lucide-star"
            />
          </AppStatGrid>

          <AppPanel title="Sebaran bintang">
            <ul class="space-y-2">
              <li
                v-for="bar in distribusi"
                :key="bar.bintang"
                class="flex items-center gap-3 text-sm"
              >
                <span class="w-8 shrink-0">{{ bar.bintang }} ★</span>
                <progress
                  :value="bar.jumlah"
                  :max="jumlahUlasan || 1"
                  :aria-label="'Jumlah ulasan bintang ' + bar.bintang"
                  class="h-2 min-w-0 flex-1 accent-primary"
                />
                <span class="num w-12 text-right">{{ bar.jumlah }}</span>
              </li>
            </ul>
          </AppPanel>

          <AppPanel title="Analisa AI">
            <template #actions>
              <USelect
                v-model="periodeAi"
                :items="[{ value: '30', label: '30 hari' }, { value: '90', label: '90 hari' }, { value: '180', label: '180 hari' }, { value: '365', label: '1 tahun' }]"
                aria-label="Periode analisa"
              />
              <UButton
                label="Analisa"
                icon="i-lucide-sparkles"
                :loading="aiSibuk"
                :disabled="!jumlahUlasan"
                @click="analisa()"
              />
            </template>
            <UAlert
              v-if="aiGalat"
              color="error"
              variant="subtle"
              :title="aiGalat"
            />
            <div
              v-if="data?.ai"
              class="space-y-4 text-sm"
            >
              <p class="leading-relaxed text-default">
                {{ data.ai.ringkasan }}
              </p>
              <div
                v-if="data.ai.sentimen"
                class="flex flex-wrap gap-2"
              >
                <AppStatus
                  v-for="(jumlah, label) in data.ai.sentimen"
                  :key="label"
                  size="sm"
                  :color="label === 'positif' ? 'success' : label === 'negatif' ? 'error' : 'neutral'"
                >
                  <span class="capitalize">{{ label }}</span>&nbsp;<b class="num">{{ jumlah }}</b>
                </AppStatus>
              </div>
              <section v-if="data.ai.perbaikan?.length">
                <h3 class="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
                  Yang harus ditingkatkan
                </h3>
                <ul class="divide-y divide-default overflow-hidden rounded-xl border border-default">
                  <li
                    v-for="(baris, i) in data.ai.perbaikan"
                    :key="i"
                    class="grid gap-2 p-3 md:grid-cols-[7rem_1fr_1fr] md:gap-4"
                  >
                    <div class="flex flex-wrap items-center gap-1.5 md:flex-col md:items-start">
                      <AppStatus
                        size="sm"
                        :color="baris.prioritas === 'tinggi' ? 'error' : baris.prioritas === 'sedang' ? 'warning' : 'neutral'"
                      >
                        <span class="capitalize">{{ baris.prioritas }}</span>
                      </AppStatus>
                      <span class="text-xs text-muted">{{ baris.area }}</span>
                    </div>
                    <p class="font-medium text-highlighted">
                      {{ baris.masalah }}
                    </p>
                    <p class="text-muted">
                      <UIcon
                        name="i-lucide-arrow-right"
                        class="mr-1 inline size-3.5 align-[-2px]"
                      />{{ baris.saran }}
                    </p>
                  </li>
                </ul>
              </section>
              <section v-if="data.ai.kekuatan?.length">
                <h3 class="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
                  Yang disukai tamu
                </h3>
                <div class="grid gap-2 md:grid-cols-2">
                  <div
                    v-for="(item, i) in data.ai.kekuatan"
                    :key="i"
                    class="rounded-xl border border-default p-3"
                  >
                    <p class="font-semibold text-highlighted">
                      {{ item.tema }}
                    </p>
                    <p class="mt-0.5 text-muted">
                      {{ item.penjelasan }}
                    </p>
                  </div>
                </div>
              </section>
              <UAlert
                v-if="data.ai.tangani.length"
                color="warning"
                variant="subtle"
                :title="data.ai.tangani.length + ' ulasan ditandai AI untuk ditangani'"
              />
            </div>
            <p
              v-else-if="!aiGalat"
              class="text-sm text-muted"
            >
              Pilih periode untuk menganalisa ulasan.
            </p>
          </AppPanel>

          <AppPanel
            id="daftar-review"
            title="Review tamu"
            class="scroll-mt-4"
          >
            <template #head>
              <div class="flex w-full flex-wrap items-center gap-2">
                <div
                  class="flex flex-wrap gap-1.5"
                  role="radiogroup"
                  aria-label="Saring review"
                >
                  <button
                    v-for="o in [
                      { value: 'tangani', label: `Perlu ditangani${segSegera ? ` (${segSegera} segera)` : ''}` },
                      { value: 'segera', label: 'Segera' },
                      { value: 'belum', label: 'Belum dibalas' },
                      { value: 'rendah', label: 'Bintang 1-3' },
                      { value: 'dibalas', label: 'Sudah dibalas' },
                      { value: 'selesai', label: 'Sudah ditangani' },
                      { value: 'semua', label: 'Semua' },
                    ]"
                    :key="o.value"
                    type="button"
                    role="radio"
                    :aria-checked="saring === o.value"
                    class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition"
                    :class="saring === o.value ? 'border-transparent bg-inverted text-inverted' : 'border-default bg-default text-default hover:bg-elevated'"
                    @click="saring = o.value as SaringGreview"
                  >
                    <i
                      class="inline-block size-2 rounded-full"
                      :class="WARNA_SARING[o.value]"
                    />{{ o.label }}
                  </button>
                </div>
                <USelect
                  v-if="tempat.length > 1"
                  :model-value="tempatPilih || KOSONG"
                  :items="[{ value: KOSONG, label: 'Semua tempat' }, ...tempat.map(t => ({ value: t.id, label: t.nama || t.id }))]"
                  size="sm"
                  class="w-44"
                  @update:model-value="tempatPilih = dariKosong($event)"
                />
                <UInput
                  v-model="cari"
                  type="search"
                  icon="i-lucide-search"
                  placeholder="Cari nama tamu atau isi review…"
                  size="sm"
                  class="min-w-44 flex-1"
                />
                <div
                  v-if="hitungTopik.length"
                  class="mt-2 flex w-full flex-wrap gap-1.5"
                  aria-label="Topik ulasan"
                >
                  <button
                    v-for="k in hitungTopik"
                    :key="k.id"
                    type="button"
                    class="inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium ring-1 transition"
                    :class="[k.kelas, topikPilih === k.id ? 'ring-2 ring-offset-1' : 'ring-transparent opacity-90 hover:opacity-100']"
                    :aria-pressed="topikPilih === k.id"
                    @click="topikPilih = topikPilih === k.id ? '' : k.id"
                  >
                    {{ k.label }} <span class="num opacity-70">{{ k.jumlah }}</span>
                  </button>
                </div>
              </div>
            </template>
            <UAlert
              v-if="galatDaftar"
              color="error"
              variant="subtle"
              :title="`Review tidak bisa dimuat: ${galatDaftar}`"
              class="mb-3"
            />
            <div
              v-if="memuatDaftar && !daftar.length"
              class="space-y-3"
            >
              <USkeleton
                v-for="i in 4"
                :key="i"
                class="h-28 w-full rounded-xl"
              />
            </div>
            <p
              v-else-if="!daftar.length"
              class="py-6 text-center text-sm text-muted"
            >
              {{ cari ? `Tidak ada review yang cocok dengan "${cari}".` : 'Tidak ada review pada saringan ini.' }}
            </p>
            <div
              v-for="r in daftar"
              :id="`review-${r.id}`"
              :key="r.id"
              class="mb-3 scroll-mt-4 rounded-xl border border-accented border-l-4 bg-default p-4 last:mb-0"
              :class="kartuRating(r.rating)"
            >
              <div class="flex flex-wrap items-center gap-2">
                <span class="flex size-8 items-center justify-center rounded-full bg-muted text-xs font-bold text-muted">
                  {{ String(r.penulis || '?').charAt(0).toUpperCase() }}
                </span>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-semibold text-highlighted">
                    {{ r.penulis || 'Pengguna Google' }}
                  </p>
                  <p class="text-xs text-muted">
                    <span
                      class="font-semibold"
                      :class="Number(r.rating) <= 2 ? 'text-error' : Number(r.rating) === 3 ? 'text-warning' : 'text-success'"
                    >{{ r.rating }} ★</span>
                    · {{ r.waktuMs ? new Date(r.waktuMs).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '—' }}
                  </p>
                </div>
                <AppStatus
                  v-if="r.tingkat"
                  size="sm"
                  class="ring-1 ring-inset ring-current/40"
                  :color="r.tingkat === 'segera' ? 'error' : r.tingkat === 'tinggi' ? 'warning' : 'info'"
                >
                  {{ LABEL_TINGKAT_GREVIEW[r.tingkat] }}
                </AppStatus>
                <AppStatus
                  v-if="Number(r.ditangani) === 1"
                  size="sm"
                  color="success"
                >
                  Sudah ditangani
                </AppStatus>
                <AppStatus
                  v-else-if="r.balasan"
                  size="sm"
                  color="success"
                >
                  Dibalas
                </AppStatus>
                <AppStatus
                  v-if="r.sumber !== 'gbp'"
                  size="sm"
                  color="neutral"
                >
                  Places
                </AppStatus>
              </div>
              <div
                v-if="topikReview(r).length"
                class="mt-2 flex flex-wrap gap-1"
              >
                <span
                  v-for="k in topikReview(r)"
                  :key="k.id"
                  class="rounded-full px-2 py-0.5 text-xs font-medium"
                  :class="k.kelas"
                >{{ k.label }}</span>
              </div>
              <p
                v-if="r.teks"
                class="mt-2 whitespace-pre-wrap text-sm"
              >
                {{ r.teks }}
              </p>
              <p
                v-else
                class="mt-2 text-sm text-muted"
              >
                (hanya memberi bintang, tanpa tulisan)
              </p>
              <div
                v-if="r.balasan"
                class="mt-3 rounded-xl border border-default bg-muted p-3 text-sm"
              >
                <p class="mb-1 text-[11px] text-muted">
                  Balasan bisnis<template v-if="r.balasanAt > 0">
                    · {{ new Date(r.balasanAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) }}
                  </template> · {{ pengirimBalasan(r) }}
                </p>
                {{ r.balasan }}
              </div>
              <div class="mt-2 flex flex-wrap items-center gap-2">
                <UButton
                  v-if="r.sumber === 'gbp'"
                  :label="buka === r.id ? 'Tutup' : r.balasan ? 'Ubah balasan' : 'Balas'"
                  :color="r.balasan ? 'neutral' : 'primary'"
                  :variant="r.balasan ? 'outline' : 'solid'"
                  size="xs"
                  @click="buka = buka === r.id ? '' : r.id"
                />
                <UButton
                  v-else-if="r.url"
                  label="Balas di Google"
                  icon="i-lucide-arrow-up-right"
                  color="neutral"
                  variant="ghost"
                  size="xs"
                  :to="r.url"
                  target="_blank"
                />
                <UButton
                  :label="Number(r.ditangani) === 1 ? 'Batalkan tanda ditangani' : 'Tandai sudah ditangani'"
                  color="neutral"
                  variant="ghost"
                  size="xs"
                  loading-auto
                  @click="tandai(r, Number(r.ditangani) !== 1)"
                />
              </div>
              <div
                v-if="buka === r.id && r.sumber === 'gbp'"
                class="mt-2 border-t border-dashed border-default pt-2"
              >
                <UTextarea
                  :model-value="draf[r.id] ?? r.balasan ?? ''"
                  :rows="4"
                  maxlength="4000"
                  placeholder="Tulis balasan… terbit publik di Google Maps atas nama bisnis."
                  class="w-full"
                  @update:model-value="(v: string | number) => draf[r.id] = String(v)"
                />
                <div class="mt-2 flex justify-end gap-2">
                  <UButton
                    label="Draf AI"
                    icon="i-lucide-sparkles"
                    size="sm"
                    color="neutral"
                    variant="outline"
                    :loading="drafJalan === r.id"
                    @click="drafAi(r)"
                  />
                  <UButton
                    label="Kirim ke Google"
                    size="sm"
                    :loading="kirimJalan === r.id"
                    @click="kirim(r)"
                  />
                </div>
                <p class="mt-1 text-xs text-muted">
                  Nomor reservasi resmi {{ NOMOR_RESERVASI_GREVIEW }} disisipkan otomatis bila balasan menyebut nomor lain.
                </p>
              </div>
            </div>
            <RadarPager
              v-model="hal"
              :total="hasil?.total ?? 0"
              satuan="review"
              class="-mx-4 mt-3"
            />
          </AppPanel>
        </template>
      </div>
    </AppPage>
  </KontenGerbang>
</template>
