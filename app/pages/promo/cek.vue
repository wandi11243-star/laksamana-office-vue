<!--
  Promo & Voucher › Cek & pakai, the cashier's counter: type a code or pick a program, see whether it applies and
  how much comes off, record it. The server decides (POST /promo/cek); recording decides again under a lock.
-->
<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core'
import type { PromoHasilCek, PromoKanal, PromoState } from '~/utils/promo-voucher'
import { faseP, KANAL_PROMO, tanggalOps, waktuP } from '~/utils/promo-voucher'

definePageMeta({ access: ['promo'] })

const route = useRoute()
const router = useRouter()
const { data } = useStatePromo()
const kini = useKiniPromo()
const boleh = usePromoHak()
const toast = useToast()

const kosong = () => ({ sub: '', hargaItem: '', bill: '', lahir: '', hp: '', nama: '', kanal: '' as PromoKanal | '', bukti: false })
const isi = ref(kosong())
const kode = ref('')
const programId = ref('')
/** The unique voucher code under check; '' for programs without one. */
const voucher = ref('')
const salah = ref('')
const hasil = shallowRef<PromoHasilCek | null>(null)
const beres = ref('')
type Klien = { nama: string, perusahaan: string, lahir: string } | null
const klien = shallowRef<Klien>(null)

const p = computed(() => data.value?.program.find(x => x.id === programId.value) ?? null)
const tanpaKode = computed(() => data.value?.program.filter(x => x.kodeMode === 'tanpa' && faseP(x, kini.value) === 'jalan') ?? [])
const butuhHarga = computed(() => {
  const m = p.value?.manfaat
  return m && (m.t === 'paket' || ((m.t === 'persen' || m.t === 'potong') && m.item.trim()))
})
const butuhSub = computed(() => p.value && (p.value.syarat.min || ['persen', 'potong', 'paket'].includes(p.value.manfaat.t)))

function reset() {
  isi.value = kosong()
  kode.value = ''
  programId.value = ''
  voucher.value = ''
  salah.value = ''
  hasil.value = null
  beres.value = ''
  klien.value = null
  if (route.query.program) void router.replace({ query: {} })
}
function pilih(id: string) {
  reset()
  programId.value = id
  const x = data.value?.program.find(a => a.id === id)
  if (x?.syarat.kanal.length === 1) isi.value.kanal = x.syarat.kanal[0]!
}

const badan = () => ({
  program: programId.value || undefined,
  kode: voucher.value || kode.value || undefined,
  sub: Number(isi.value.sub) || 0,
  hargaItem: Number(isi.value.hargaItem) || 0,
  hp: isi.value.hp,
  lahir: isi.value.lahir,
  kanal: isi.value.kanal,
  bukti: isi.value.bukti,
  bill: isi.value.bill,
  nama: isi.value.nama,
})

let urut = 0
async function periksa() {
  if (!programId.value) return
  const n = ++urut
  try {
    const { data: r } = await useApi(true)<Envelope<PromoHasilCek>>('/promo/cek', { method: 'POST', body: badan() })
    if (n === urut) {
      hasil.value = r
      salah.value = ''
    }
  }
  catch (e) {
    if (n === urut) {
      hasil.value = null
      salah.value = apiErrorMessage(e)
    }
  }
}
const periksaNanti = useDebounceFn(periksa, 300)
watch([isi, programId, voucher], () => {
  if (programId.value) void periksaNanti()
}, { deep: true })
watch(() => tanggalOps(kini.value) + kini.value.jam + kini.value.menit, () => void periksa())

async function cekKode() {
  const k = kode.value.trim()
  reset()
  kode.value = k
  if (!k) {
    salah.value = 'Ketik kodenya dulu.'
    return
  }
  try {
    const { data: r } = await useApi()<Envelope<PromoHasilCek>>('/promo/cek', { method: 'POST', body: { kode: k } })
    voucher.value = r.voucher
    programId.value = r.program
    const x = data.value?.program.find(a => a.id === r.program)
    if (x?.syarat.kanal.length === 1) isi.value.kanal = x.syarat.kanal[0]!
    hasil.value = r
  }
  catch (e) {
    salah.value = apiErrorMessage(e)
  }
}

// The client on file with this number fills the name and birthday (Database Klien).
const cariKlien = useDebounceFn(async (hp: string) => {
  klien.value = null
  if (hp.replace(/\D/g, '').length < 10) return
  try {
    const { data: k } = await useApi(true)<Envelope<Klien>>('/promo/klien', { query: { hp } })
    if (hp !== isi.value.hp) return
    klien.value = k
    if (!k) return
    if (!isi.value.nama) isi.value.nama = k.nama
    if (!isi.value.lahir && p.value?.syarat.ultah != null) isi.value.lahir = k.lahir
  }
  catch {
    // the lookup is a convenience; checking works without it
  }
}, 400)
watch(() => isi.value.hp, hp => void cariKlien(hp))

const mencatat = ref(false)
async function catat() {
  const x = p.value
  if (!x || !hasil.value?.ok || mencatat.value) return
  mencatat.value = true
  try {
    const { data: r } = await useApi()<Envelope<{ potong: number, sisa: number | null }>>('/promo/pemakaian', { method: 'POST', body: badan() })
    const teks = `${x.nama} di bill ${isi.value.bill.toUpperCase()}${r.potong ? `, potongan ${rupiah(r.potong)}` : ''}.${r.sisa != null ? ` Sisa kuota ${r.sisa}.` : ''}`
    reset()
    beres.value = teks
    await refreshNuxtData('promo-state')
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
    await periksa()
  }
  finally {
    mencatat.value = false
  }
}

onMounted(() => {
  const q = String(route.query.program ?? '')
  if (q) {
    programId.value = q
  }
})

const putusan = computed(() => {
  const r = hasil.value
  if (!r || !p.value) return null
  return r.tolak.length
    ? { judul: 'Tidak bisa dipakai', icon: 'i-lucide-x', kelas: 'bg-error/10 text-error' }
    : r.ok
      ? { judul: 'Boleh dipakai', icon: 'i-lucide-check', kelas: 'bg-success/10 text-success' }
      : { judul: 'Lengkapi dulu', icon: 'i-lucide-pencil', kelas: 'bg-warning/10 text-warning' }
})
const daftarCek = computed(() => hasil.value?.cek.filter(x => x.ok || (x.isi && !hasil.value!.tolak.length)) ?? [])
const barisHariIni = (st: PromoState) => st.pakaiHariIni
const namaGratis = computed(() => {
  const m = p.value?.manfaat
  if (!m) return ''
  if (m.t === 'bxgy') return `${m.dapat || 1} ${m.item}`
  return m.qty > 1 ? `${m.qty} ${m.item}` : m.item.charAt(0).toUpperCase() + m.item.slice(1)
})
</script>

<template>
  <AppPage
    :kicker="boleh('catat') ? 'Kasir' : 'Cek promo'"
    :title="boleh('catat') ? 'Cek & pakai' : 'Cek promo'"
    :description="boleh('catat') ? 'Ketik kode voucher atau pilih program. Sistem memberi tahu boleh atau tidak, berapa potongannya, lalu mencatat pemakaian.' : 'Cek apakah kode atau promo masih berlaku. Pencatatan dilakukan kasir.'"
  >
    <PromoMuat
      v-slot="{ st }"
      hak="cek"
      tolak="Pengecekan promo dilakukan kasir dan host."
    >
      <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start">
        <AppPanel>
          <form
            class="flex gap-2"
            @submit.prevent="cekKode"
          >
            <UInput
              v-model="kode"
              class="flex-1"
              size="xl"
              autocomplete="off"
              autocapitalize="characters"
              spellcheck="false"
              placeholder="Kode voucher atau promo, atau scan QR"
              aria-label="Kode voucher, kode promo, atau scan QR"
              :ui="{ base: 'font-mono uppercase placeholder:normal-case placeholder:font-sans' }"
            />
            <UButton
              type="submit"
              size="xl"
            >
              Cek
            </UButton>
          </form>
          <p
            v-if="salah"
            class="mt-2 text-sm font-semibold text-error"
            role="alert"
          >
            {{ salah }}
          </p>

          <p class="mt-4 mb-1.5 text-sm font-semibold text-muted">
            Atau pilih program tanpa kode
          </p>
          <div class="flex flex-wrap gap-1.5">
            <UButton
              v-for="x in tanpaKode"
              :key="x.id"
              size="sm"
              class="min-h-11 lg:min-h-8"
              :color="programId === x.id ? 'primary' : 'neutral'"
              :variant="programId === x.id ? 'solid' : 'outline'"
              :class="!waktuP(x, kini).ok && programId !== x.id && 'opacity-60'"
              @click="pilih(x.id)"
            >
              {{ x.nama }}
            </UButton>
            <p
              v-if="!tanpaKode.length"
              class="text-sm text-muted"
            >
              Tidak ada program tanpa kode yang sedang berjalan.
            </p>
          </div>

          <div
            v-if="p"
            class="mt-5 border-t border-default pt-4"
          >
            <div class="mb-3 flex items-center gap-2">
              <b class="min-w-0 flex-1 text-highlighted">{{ p.nama }}<span
                v-if="voucher"
                class="ms-2 font-mono text-xs text-muted"
              >{{ voucher }}</span></b>
              <UButton
                size="sm"
                color="neutral"
                variant="outline"
                @click="reset"
              >
                Ganti
              </UButton>
            </div>
            <div class="grid gap-3 sm:grid-cols-2">
              <UFormField :label="`Subtotal bill${butuhSub ? '' : ' (boleh kosong)'}`">
                <AppNominal
                  v-model="isi.sub"
                  class="w-full"
                  size="lg"
                />
              </UFormField>
              <UFormField
                v-if="butuhHarga"
                :label="`Harga normal ${p.manfaat.item}`"
              >
                <AppNominal
                  v-model="isi.hargaItem"
                  class="w-full"
                  size="lg"
                />
              </UFormField>
              <UFormField label="Nomor bill">
                <UInput
                  v-model="isi.bill"
                  class="w-full"
                  size="lg"
                  autocomplete="off"
                  placeholder="Contoh: B1024"
                />
              </UFormField>
              <UFormField
                v-if="p.syarat.ultah != null"
                label="Tanggal lahir di identitas"
              >
                <AppTanggal
                  v-model="isi.lahir"
                  class="w-full"
                  :max="kini.tanggal"
                  mulai="2000-01-01"
                />
              </UFormField>
              <UFormField :label="`Nomor HP tamu${p.kuota.orang || p.syarat.member ? '' : ' (boleh kosong)'}`">
                <UInput
                  v-model="isi.hp"
                  class="w-full"
                  size="lg"
                  type="tel"
                  inputmode="tel"
                  autocomplete="off"
                  placeholder="08…"
                />
              </UFormField>
              <UFormField label="Nama tamu (boleh kosong)">
                <UInput
                  v-model="isi.nama"
                  class="w-full"
                  size="lg"
                  autocomplete="off"
                />
              </UFormField>
            </div>
            <p
              v-if="klien"
              class="mt-2 flex items-start gap-1.5 text-sm text-muted"
            >
              <UIcon
                name="i-lucide-contact"
                class="mt-0.5 size-4 shrink-0 text-gold-deep"
              />Ada di Database Klien: {{ klien.nama }}{{ klien.perusahaan ? ` (${klien.perusahaan})` : '' }}. Identitas tetap diperiksa.
            </p>
            <p class="mt-3 mb-1.5 text-sm font-semibold text-muted">
              Jenis pesanan
            </p>
            <div class="flex flex-wrap gap-1.5">
              <UButton
                v-for="(label, k) in KANAL_PROMO"
                :key="k"
                size="sm"
                class="min-h-11 lg:min-h-8"
                :color="isi.kanal === k ? 'primary' : 'neutral'"
                :variant="isi.kanal === k ? 'solid' : 'outline'"
                :aria-pressed="isi.kanal === k"
                @click="isi.kanal = k"
              >
                {{ label }}
              </UButton>
            </div>
            <UCheckbox
              v-if="p.syarat.bukti"
              v-model="isi.bukti"
              class="mt-3"
              :label="`Sudah dicek: ${p.syarat.bukti}`"
            />
          </div>
        </AppPanel>

        <section
          aria-live="polite"
          class="lg:sticky lg:top-20"
        >
          <AppPanel v-if="beres">
            <p class="flex items-center gap-2 text-lg font-bold text-success">
              <UIcon
                name="i-lucide-check"
                class="size-7"
              />Tercatat
            </p>
            <p class="mt-2 text-highlighted">
              {{ beres }}
            </p>
            <UButton
              class="mt-4"
              color="neutral"
              variant="outline"
              @click="reset"
            >
              Tamu berikutnya
            </UButton>
          </AppPanel>
          <AppPanel v-else-if="!putusan || !hasil || !p">
            <p class="flex items-center gap-2 text-lg font-bold text-muted">
              <UIcon
                name="i-lucide-scan-line"
                class="size-7"
              />Menunggu kode
            </p>
            <p class="mt-2 text-sm text-muted">
              Hasil pengecekan muncul di sini.
            </p>
          </AppPanel>
          <AppPanel v-else>
            <p
              class="flex items-center gap-2 rounded-field px-3 py-2.5 text-xl font-extrabold"
              :class="putusan.kelas"
            >
              <UIcon
                :name="putusan.icon"
                class="size-7"
              />{{ putusan.judul }}
            </p>
            <p
              v-for="x in hasil.tolak"
              :key="x.t"
              class="mt-2 font-semibold text-error"
            >
              {{ x.t }}
            </p>
            <div
              v-if="!hasil.tolak.length"
              class="mt-4"
            >
              <template v-if="['persen', 'potong', 'paket'].includes(p.manfaat.t)">
                <p class="text-xs font-bold uppercase tracking-wide text-muted">
                  Potongan
                </p>
                <p class="font-display text-4xl font-extrabold text-highlighted num">
                  {{ rupiah(hasil.potong) }}
                </p>
                <p class="text-sm text-muted">
                  {{ Number(isi.sub) ? `Subtotal ${rupiah(Number(isi.sub))} jadi ${rupiah(hasil.bayar)}, sebelum pajak dan service` : 'Isi subtotal untuk menghitung' }}
                </p>
              </template>
              <template v-else>
                <p class="text-xs font-bold uppercase tracking-wide text-muted">
                  {{ p.manfaat.t === 'poin' ? `Tukar ${p.manfaat.n} poin` : 'Gratis' }}
                </p>
                <p class="font-display text-3xl font-extrabold text-highlighted">
                  {{ namaGratis }}
                </p>
                <p class="text-sm text-muted">
                  Input Rp0 di POS{{ p.manfaat.t === 'bxgy' ? `, tamu membayar ${p.manfaat.beli || 1}` : '' }}
                </p>
              </template>
            </div>
            <ul class="mt-4 grid gap-1.5">
              <li
                v-for="x in daftarCek"
                :key="x.t"
                class="flex items-start gap-2 text-sm"
                :class="x.ok ? 'text-success' : 'text-warning'"
              >
                <UIcon
                  :name="x.ok ? 'i-lucide-check' : 'i-lucide-pencil'"
                  class="mt-0.5 size-4 shrink-0"
                />{{ x.t }}
              </li>
            </ul>
            <UButton
              v-if="boleh('catat')"
              block
              size="xl"
              class="mt-4"
              :disabled="!hasil.ok"
              :loading="mencatat"
              @click="catat"
            >
              Catat pemakaian
            </UButton>
            <p
              v-else
              class="mt-4 text-sm text-muted"
            >
              Arahkan tamu ke kasir untuk memakai promo ini.
            </p>
          </AppPanel>
        </section>
      </div>

      <AppPanel
        title="Pemakaian hari ini"
        icon="i-lucide-list-checks"
        :count="barisHariIni(st).filter(x => !x.batal).length"
      >
        <PromoPemakaian
          :rows="barisHariIni(st)"
          :st="st"
        />
      </AppPanel>
    </PromoMuat>
  </AppPage>
</template>
