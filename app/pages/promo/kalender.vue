<!-- Promo & Voucher › Kalender: one row per program over a month; the upright lines mark special days. -->
<script setup lang="ts">
import type { PromoState } from '~/utils/promo-voucher'
import { FASE_PROMO, faseP, hariDalamMinggu, hariSpesial, manfaatT, periodeT, jarakTgl, tambahTgl, tanggalOps, tglPromo } from '~/utils/promo-voucher'

definePageMeta({ access: ['promo'] })

const route = useRoute()
const router = useRouter()
const kini = useKiniPromo()
const boleh = usePromoHak()
const hari = computed(() => tanggalOps(kini.value))

const bulan = computed({
  get: () => (/^\d{4}-\d{2}$/.test(String(route.query.bulan ?? '')) ? String(route.query.bulan) : hari.value.slice(0, 7)),
  set: v => void router.replace({ query: { bulan: v === hari.value.slice(0, 7) ? undefined : v } }),
})
const geser = (n: number) => {
  const d = new Date(Date.UTC(Number(bulan.value.slice(0, 4)), Number(bulan.value.slice(5)) - 1 + n, 1))
  bulan.value = d.toISOString().slice(0, 7)
}
const namaBulan = computed(() => `${BULAN[Number(bulan.value.slice(5)) - 1]} ${bulan.value.slice(0, 4)}`)

function susun(st: PromoState) {
  const y = Number(bulan.value.slice(0, 4))
  const n = new Date(Date.UTC(y, Number(bulan.value.slice(5)), 0)).getUTCDate()
  const awal = `${bulan.value}-01`
  const akhir = `${bulan.value}-${String(n).padStart(2, '0')}`
  const posisi = (d: string) => ((Number(d.slice(8)) - 1) / n) * 100
  const tanggal = Array.from({ length: n }, (_, i) => {
    const d = `${bulan.value}-${String(i + 1).padStart(2, '0')}`
    return { d, angka: i + 1, kini: d === hari.value, akhirPekan: [0, 6].includes(hariDalamMinggu(d)) }
  })
  const spesial = hariSpesial(st, awal, akhir)
  const baris = st.program
    .filter(p => p.lihat && p.mulai && p.selesai && p.status !== 'stop' && p.mulai <= akhir && p.selesai >= awal)
    .sort((a, b) => a.mulai.localeCompare(b.mulai))
    .map((p) => {
      const m = p.mulai < awal ? awal : p.mulai
      const s = p.selesai > akhir ? akhir : p.selesai
      const fase = faseP(p, kini.value)
      const lebar = ((jarakTgl(m, s) + 1) / n) * 100
      const warna = fase === 'jalan' ? 'bg-gold text-white' : fase === 'berakhir' || fase === 'habis' ? 'bg-shell text-muted' : 'bg-gold-soft text-gold-deep'
      return { p, fase, kiri: posisi(m), lebar, warna, sebelum: p.mulai < awal, sesudah: p.selesai > akhir }
    })
  const depan = hariSpesial(st, tambahTgl(hari.value, 1), tambahTgl(hari.value, 240))
  return { n, tanggal, spesial: spesial.map(h => ({ ...h, kiri: posisi(h.t) })), baris, depan }
}

const tambahBuka = ref(false)
const baru = ref({ nama: '', tanggal: '', tahunan: false })
const { sibuk, kirim } = usePromoKirim()
async function simpanHari() {
  const ok = await kirim(() => useApi()('/promo/hari', { method: 'POST', body: baru.value }), 'Tersimpan.')
  if (ok) {
    tambahBuka.value = false
    baru.value = { nama: '', tanggal: '', tahunan: false }
  }
}
const gulir = useTemplateRef<HTMLDivElement>('gulir')
onMounted(() => nextTick(() => {
  const kotak = gulir.value
  const t = kotak?.querySelector<HTMLElement>('[data-kini]')
  if (kotak && t && kotak.scrollWidth > kotak.clientWidth) kotak.scrollLeft = t.offsetLeft - kotak.clientWidth * 0.3
}))
</script>

<template>
  <AppPage
    kicker="Program"
    title="Kalender promo"
    description="Satu baris per program. Garis tegak menandai hari spesial."
  >
    <template #actions>
      <UButton
        v-if="boleh('buat')"
        icon="i-lucide-plus"
        to="/promo/form"
      >
        Program baru
      </UButton>
    </template>

    <PromoMuat v-slot="{ st }">
      <AppPanel>
        <div class="mb-4 flex flex-wrap items-center gap-2">
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-chevron-left"
            aria-label="Bulan sebelumnya"
            @click="geser(-1)"
          />
          <h3 class="min-w-40 text-center font-display text-lg font-bold text-highlighted">
            {{ namaBulan }}
          </h3>
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-chevron-right"
            aria-label="Bulan berikutnya"
            @click="geser(1)"
          />
          <UButton
            color="neutral"
            variant="outline"
            @click="bulan = hari.slice(0, 7)"
          >
            Bulan ini
          </UButton>
        </div>
        <div
          ref="gulir"
          class="overflow-x-auto"
        >
          <div class="min-w-[900px]">
            <div class="grid grid-cols-[200px_minmax(0,1fr)] border-b border-default text-xs text-muted">
              <div class="sticky left-0 z-10 bg-default py-1.5 font-semibold">
                Program
              </div>
              <div
                class="grid"
                :style="{ gridTemplateColumns: `repeat(${susun(st).n}, minmax(0, 1fr))` }"
              >
                <span
                  v-for="t in susun(st).tanggal"
                  :key="t.d"
                  :data-kini="t.kini || undefined"
                  class="py-1.5 text-center num"
                  :class="t.kini ? 'rounded-md bg-gold font-bold text-white' : t.akhirPekan ? 'font-bold text-highlighted' : ''"
                >{{ t.angka }}</span>
              </div>
            </div>
            <div
              v-if="susun(st).spesial.length"
              class="grid grid-cols-[200px_minmax(0,1fr)] border-b border-default text-xs"
            >
              <div class="sticky left-0 z-10 bg-default py-2 text-muted">
                Hari spesial
              </div>
              <div
                class="relative"
                :style="{ height: `${Math.min(3, susun(st).spesial.length) * 20 + 8}px` }"
              >
                <span
                  v-for="(h, i) in susun(st).spesial"
                  :key="h.t + h.n"
                  class="absolute whitespace-nowrap border-gold text-gold-deep"
                  :class="h.kiri > 70 ? '-translate-x-full border-e-2 pe-1' : 'border-s-2 ps-1'"
                  :style="{ left: `${h.kiri}%`, top: `${(i % 3) * 20 + 4}px` }"
                >{{ h.n }}</span>
              </div>
            </div>
            <div
              v-for="x in susun(st).baris"
              :key="x.p.id"
              class="grid grid-cols-[200px_minmax(0,1fr)] border-b border-default"
            >
              <NuxtLink
                :to="`/promo/program/${x.p.id}`"
                class="sticky left-0 z-10 truncate bg-default py-2 pe-2 text-sm font-semibold text-highlighted hover:underline"
              >
                {{ x.p.nama }}
              </NuxtLink>
              <div class="relative min-h-10">
                <i
                  v-for="h in susun(st).spesial"
                  :key="h.t + h.n"
                  class="absolute inset-y-0 w-px bg-gold/40"
                  :style="{ left: `${h.kiri + 50 / susun(st).n}%` }"
                  aria-hidden="true"
                />
                <NuxtLink
                  :to="`/promo/program/${x.p.id}`"
                  class="absolute top-2 h-6 truncate rounded-md px-2 text-xs leading-6 font-semibold"
                  :class="[x.warna, x.sebelum && 'rounded-s-none', x.sesudah && 'rounded-e-none']"
                  :style="{ left: `${x.kiri}%`, width: `${x.lebar}%` }"
                  :title="`${x.p.nama}, ${periodeT(x.p)} (${FASE_PROMO[x.fase].n})`"
                >
                  {{ x.lebar > 16 ? manfaatT(x.p) : '' }}
                </NuxtLink>
              </div>
            </div>
            <p
              v-if="!susun(st).baris.length"
              class="py-6 text-center text-sm text-muted"
            >
              Belum ada program di bulan ini.
            </p>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span class="flex items-center gap-1.5"><i class="size-3 rounded-sm bg-gold" />Berjalan</span>
          <span class="flex items-center gap-1.5"><i class="size-3 rounded-sm bg-gold-soft" />Akan datang, menunggu, atau draft</span>
          <span class="flex items-center gap-1.5"><i class="size-3 rounded-sm bg-shell" />Berakhir atau kuota habis</span>
        </div>
      </AppPanel>

      <AppPanel
        title="Hari spesial berikutnya"
        icon="i-lucide-calendar-heart"
      >
        <template #actions>
          <UButton
            v-if="boleh('atur')"
            size="sm"
            color="neutral"
            variant="outline"
            icon="i-lucide-plus"
            @click="tambahBuka = true"
          >
            Tambah hari
          </UButton>
        </template>
        <ul class="grid gap-x-6 md:grid-cols-2">
          <li
            v-for="h in susun(st).depan"
            :key="h.t + h.n"
            class="flex items-center gap-3 border-b border-default py-2.5"
          >
            <div class="min-w-0 flex-1">
              <b class="block truncate text-highlighted">{{ h.n }}</b>
              <span class="block text-xs text-muted">{{ tglPromo(h.t) }}{{ h.kira ? ' (perkiraan, menunggu penetapan)' : '' }} · {{ jarakTgl(hari, h.t) }} hari lagi</span>
            </div>
            <UButton
              v-if="h.program?.lihat"
              size="sm"
              color="neutral"
              variant="soft"
              :to="`/promo/program/${h.program.id}`"
            >
              {{ FASE_PROMO[faseP(h.program, kini)].n }}
            </UButton>
            <UButton
              v-else-if="boleh('buat')"
              size="sm"
              color="neutral"
              variant="outline"
              :to="{ path: '/promo/form', query: { jenis: 'hari', tgl: h.t, nama: h.n } }"
            >
              Siapkan promo
            </UButton>
          </li>
        </ul>
      </AppPanel>
    </PromoMuat>

    <ResponsiveSheet
      v-model:open="tambahBuka"
      title="Tambah hari spesial"
    >
      <div class="grid gap-3">
        <UFormField label="Nama">
          <UInput
            v-model="baru.nama"
            class="w-full"
            placeholder="Contoh: Anniversary Laksamana Muda"
          />
        </UFormField>
        <UFormField label="Tanggal">
          <AppTanggal
            v-model="baru.tanggal"
            class="w-full"
          />
        </UFormField>
        <UCheckbox
          v-model="baru.tahunan"
          label="Berulang setiap tahun"
        />
      </div>
      <template #footer>
        <UButton
          :loading="sibuk"
          :disabled="!baru.nama.trim() || !baru.tanggal"
          @click="simpanHari"
        >
          Simpan
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          @click="tambahBuka = false"
        >
          Batal
        </UButton>
      </template>
    </ResponsiveSheet>
  </AppPage>
</template>
