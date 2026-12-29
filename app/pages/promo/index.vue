<!-- Promo & Voucher › Hari ini: what is valid right now. If a promo is not here, it does not apply. -->
<script setup lang="ts">
import type { PromoState } from '~/utils/promo-voucher'
import {
  belumBaca, faseP, JENIS_PROMO, manfaatT, namaMitra, segeraP, jarakTgl, sisaKuota, tanggalOps,
  tglLengkap, tglPromo, waktuP, hariDepan, teksHarian,
} from '~/utils/promo-voucher'

definePageMeta({ access: ['promo'] })

const { data } = useStatePromo()
const kini = useKiniPromo()
const salin = useSalinPromo()

const nama = computed(() => data.value?.saya.nama.split(' ')[0] ?? '')
const hari = computed(() => tanggalOps(kini.value))
const boleh = usePromoHak()

function susun(st: PromoState) {
  const k = kini.value
  const jalan = st.program.filter(p => p.lihat && faseP(p, k) === 'jalan')
  return {
    jalan,
    sekarang: jalan.filter(p => waktuP(p, k).ok),
    lain: jalan.filter(p => !waktuP(p, k).ok),
    belum: belumBaca(st, k),
    menunggu: st.program.filter(p => p.status === 'ajukan' || p.revisi),
    segera: jalan.filter(p => segeraP(p, st.set, k).length),
    akan: st.program.filter(p => p.lihat && faseP(p, k) === 'jadwal').sort((a, b) => a.mulai.localeCompare(b.mulai)).slice(0, 4),
    kolaborasi: jalan.filter(p => p.mitra),
    dipakai: st.pakaiHariIni.filter(x => !x.batal).length,
    spesial: hariDepan(st, k, 3),
  }
}
const v = computed(() => (data.value ? susun(data.value) : null))
const instr = computed(() => ['kasir', 'host', 'kru'].includes(data.value?.saya.peran ?? ''))
</script>

<template>
  <AppPage
    :kicker="tglLengkap(hari)"
    :title="`Halo, ${nama}`"
    description="Semua promo, voucher, dan kolaborasi yang jalan hari ini. Kalau tidak ada di halaman ini, promonya tidak berlaku."
  >
    <template #actions>
      <UButton
        v-if="data"
        color="neutral"
        variant="outline"
        icon="i-lucide-copy"
        @click="salin(teksHarian(data, kini), 'Briefing hari ini tersalin, tinggal tempel di grup WhatsApp.')"
      >
        Salin briefing
      </UButton>
      <UButton
        v-if="boleh('catat')"
        icon="i-lucide-scan-line"
        to="/promo/cek"
      >
        Cek & pakai
      </UButton>
      <UButton
        v-else-if="boleh('buat')"
        icon="i-lucide-plus"
        to="/promo/form"
      >
        Program baru
      </UButton>
    </template>

    <PromoMuat v-slot="{ st }">
      <template v-if="v">
        <UAlert
          v-if="v.belum.length"
          class="mb-3"
          color="neutral"
          variant="subtle"
          icon="i-lucide-eye"
          :title="`${v.belum.length} program menunggu kamu baca`"
          :description="v.belum.slice(0, 2).map(p => p.nama).join(', ') + (v.belum.length > 2 ? ', dan lainnya' : '')"
          :actions="[{ label: 'Baca', to: '/promo/briefing' }]"
        />
        <UAlert
          v-if="boleh('setuju') && v.menunggu.length"
          class="mb-3"
          color="info"
          variant="subtle"
          icon="i-lucide-pencil"
          :title="`${v.menunggu.length} program menunggu persetujuanmu`"
          :description="v.menunggu.map(p => p.nama).join(', ')"
          :actions="[{ label: 'Periksa', to: v.menunggu.length === 1 ? `/promo/program/${v.menunggu[0]!.id}` : '/promo/program?status=tunggu' }]"
        />

        <AppStatGrid ringkas>
          <AppStat
            label="Berlaku sekarang"
            icon="i-lucide-tag"
            :value="v.sekarang.length"
            :sub="`dari ${v.jalan.length} program berjalan`"
          />
          <AppStat
            label="Dipakai hari ini"
            icon="i-lucide-scan-line"
            tone="info"
            :value="v.dipakai"
            sub="pemakaian tercatat"
          />
          <AppStat
            v-if="st.nilaiBulanIni !== undefined"
            label="Nilai promo bulan ini"
            icon="i-lucide-banknote"
            :value="rupiah(st.nilaiBulanIni)"
            sub="potongan ditambah HPP item gratis"
          />
          <AppStat
            v-else
            label="Kolaborasi berjalan"
            icon="i-lucide-handshake"
            :value="v.kolaborasi.length"
            sub="bersama mitra dan komunitas"
          />
          <AppStat
            label="Perlu diperhatikan"
            icon="i-lucide-clock"
            tone="warning"
            :value="v.segera.length"
            sub="segera berakhir atau kuota menipis"
          />
        </AppStatGrid>

        <div class="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
          <div class="min-w-0">
            <AppPanel
              title="Berlaku sekarang"
              icon="i-lucide-tag"
              :count="v.sekarang.length"
            >
              <div
                v-if="v.sekarang.length"
                class="grid gap-3 2xl:grid-cols-2"
              >
                <PromoKartu
                  v-for="p in v.sekarang"
                  :key="p.id"
                  :p="p"
                  :st="st"
                  :kini="kini"
                  :instr="instr"
                />
              </div>
              <p
                v-else
                class="py-4 text-center text-sm text-muted"
              >
                Tidak ada promo yang berlaku di jam ini.
              </p>
            </AppPanel>
            <AppPanel
              v-if="v.lain.length"
              title="Berjalan, tapi tidak di jam ini"
              icon="i-lucide-clock"
              :count="v.lain.length"
            >
              <div class="grid gap-3 2xl:grid-cols-2">
                <PromoKartu
                  v-for="p in v.lain"
                  :key="p.id"
                  :p="p"
                  :st="st"
                  :kini="kini"
                />
              </div>
            </AppPanel>
          </div>

          <div class="min-w-0">
            <AppPanel
              v-if="v.kolaborasi.length"
              title="Kolaborasi & sponsor"
              icon="i-lucide-handshake"
            >
              <ul class="divide-y divide-default">
                <li
                  v-for="p in v.kolaborasi"
                  :key="p.id"
                >
                  <NuxtLink
                    :to="`/promo/program/${p.id}`"
                    class="block py-2.5 hover:underline"
                  >
                    <b class="block text-highlighted">{{ namaMitra(st, p.mitra) }}</b>
                    <span class="block text-sm text-muted">{{ manfaatT(p) }}</span>
                    <span class="block text-xs text-muted">{{ sisaKuota(p) != null ? `Sisa ${sisaKuota(p)} dari ${p.kuota.total} · ` : '' }}sampai {{ tglPromo(p.selesai) }}</span>
                  </NuxtLink>
                </li>
              </ul>
            </AppPanel>
            <AppPanel
              v-if="v.segera.length"
              title="Perlu diperhatikan"
              icon="i-lucide-triangle-alert"
            >
              <ul class="divide-y divide-default">
                <li
                  v-for="p in v.segera"
                  :key="p.id"
                  class="flex items-center gap-3 py-2.5"
                >
                  <UIcon
                    :name="JENIS_PROMO[p.jenis].i"
                    class="size-5 shrink-0 text-gold-deep"
                  />
                  <div class="min-w-0 flex-1">
                    <b class="block truncate text-highlighted">{{ p.nama }}</b>
                    <span class="block text-xs text-muted">{{ segeraP(p, st.set, kini).join(' · ') }}</span>
                  </div>
                  <UButton
                    size="sm"
                    color="neutral"
                    variant="outline"
                    :to="`/promo/program/${p.id}`"
                  >
                    Buka
                  </UButton>
                </li>
              </ul>
            </AppPanel>
            <AppPanel
              title="Akan datang"
              icon="i-lucide-calendar-days"
            >
              <ul class="divide-y divide-default">
                <li
                  v-for="p in v.akan"
                  :key="p.id"
                  class="flex items-center gap-3 py-2.5"
                >
                  <UIcon
                    :name="JENIS_PROMO[p.jenis].i"
                    class="size-5 shrink-0 text-gold-deep"
                  />
                  <div class="min-w-0 flex-1">
                    <b class="block truncate text-highlighted">{{ p.nama }}</b>
                    <span class="block text-xs text-muted">{{ tglPromo(p.mulai) }} · {{ manfaatT(p) }}</span>
                  </div>
                  <UButton
                    size="sm"
                    color="neutral"
                    variant="outline"
                    :to="`/promo/program/${p.id}`"
                  >
                    Buka
                  </UButton>
                </li>
                <li
                  v-for="h in v.spesial"
                  :key="h.t + h.n"
                  class="flex items-center gap-3 py-2.5"
                >
                  <UIcon
                    name="i-lucide-calendar-heart"
                    class="size-5 shrink-0 text-muted"
                  />
                  <div class="min-w-0 flex-1">
                    <b class="block truncate text-highlighted">{{ h.n }}</b>
                    <span class="block text-xs text-muted">{{ tglPromo(h.t) }}{{ h.kira ? ' (perkiraan)' : '' }} · {{ jarakTgl(hari, h.t) }} hari lagi</span>
                  </div>
                  <AppStatus
                    v-if="h.program"
                    color="success"
                    icon="i-lucide-check"
                    size="sm"
                  >
                    Sudah ada
                  </AppStatus>
                  <UButton
                    v-else-if="boleh('buat')"
                    size="sm"
                    color="neutral"
                    variant="outline"
                    :to="{ path: '/promo/form', query: { jenis: 'hari', tgl: h.t, nama: h.n } }"
                  >
                    Siapkan
                  </UButton>
                </li>
              </ul>
            </AppPanel>
          </div>
        </div>
      </template>
    </PromoMuat>
  </AppPage>
</template>
