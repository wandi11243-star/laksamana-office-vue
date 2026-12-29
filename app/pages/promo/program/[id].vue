<!-- Promo & Voucher › one program: summary, approval, vouchers, use, who has read it, history. -->
<script setup lang="ts">
import type { PromoProgram, PromoState } from '~/utils/promo-voucher'
import {
  csvPromo, barisPakaiCsv, DIVISI_PROMO, FASE_PROMO, faseP, instrP, JENIS_PROMO, manfaatS, manfaatT, namaAnggota,
  pembacaP, perluSetuju, risikoP, segeraP, sisaKuota, snk, sudahBaca, teksProgramPromo, tglPromo, waktuPromo,
} from '~/utils/promo-voucher'
import { namaBerkasPromo } from '~/utils/promo-lembar'

definePageMeta({ access: ['promo'] })

const route = useRoute()
const router = useRouter()
const id = computed(() => String(route.params.id))
const { data } = useStatePromo()
const { data: detail } = useDetailPromo(id)
const kini = useKiniPromo()
const boleh = usePromoHak()
const salin = useSalinPromo()
const { sibuk, kirim } = usePromoKirim()

const p = computed(() => data.value?.program.find(x => x.id === id.value && x.lihat) ?? null)
const isiDetail = computed(() => (detail.value?.id === id.value ? detail.value : null))
const fase = computed(() => (p.value ? faseP(p.value, kini.value) : null))
const pembaca = computed(() => (p.value && data.value ? pembacaP(p.value, data.value.anggota) : []))
const sudah = computed(() => pembaca.value.filter(a => sudahBaca(data.value!, p.value!, a.key)))

type Tab = 'ringkas' | 'voucher' | 'pakai' | 'baca' | 'riwayat'
const tab = ref<Tab>('ringkas')
watch(id, () => (tab.value = 'ringkas'))
const tabs = computed(() => {
  const x = p.value
  if (!x) return []
  const o: { value: Tab, label: string, jumlah?: number }[] = [{ value: 'ringkas', label: 'Ringkasan' }]
  if (x.kodeMode === 'unik' && boleh('bagi')) o.push({ value: 'voucher', label: 'Voucher', jumlah: isiDetail.value?.voucher.length })
  if (boleh('catat') || boleh('laporan')) o.push({ value: 'pakai', label: 'Pemakaian', jumlah: x.hitung.n })
  if (boleh('baca') && x.status === 'terbit') o.push({ value: 'baca', label: `Dibaca ${sudah.value.length}/${pembaca.value.length}` })
  if (boleh('baca')) o.push({ value: 'riwayat', label: 'Riwayat' })
  return o
})

const versi = () => ({ 'If-Match': String(p.value!.version) })
const api = (path: string, method: 'POST' | 'DELETE' | 'PATCH', body?: Record<string, unknown>, headers?: Record<string, string>) =>
  useApi()(`/promo/program/${id.value}${path}`, { method, body, headers })

const setujui = () => kirim(() => api('/setuju', 'POST', undefined, versi()), p.value?.revisi ? 'Revisi disetujui dan langsung berlaku.' : 'Program disetujui dan terbit.')
const tolakBuka = ref(false)
const alasan = ref('')
async function kembalikan() {
  const ok = await kirim(() => api('/kembalikan', 'POST', { alasan: alasan.value }, versi()), 'Dikembalikan.')
  if (ok) {
    tolakBuka.value = false
    alasan.value = ''
  }
}
const ubahStatus = (aksi: 'jeda' | 'lanjut', pesan: string) => kirim(() => api('/status', 'POST', { aksi }), pesan)
async function hentikan() {
  if (!await konfirm({ judul: 'Hentikan program?', isi: `${p.value!.nama} tidak bisa dipakai lagi dan tidak bisa dilanjutkan. Riwayat pemakaian tetap ada.`, tombol: 'Hentikan' })) return
  await kirim(() => api('/status', 'POST', { aksi: 'stop' }), 'Program dihentikan.')
}
async function hapus() {
  if (!await konfirm({ judul: 'Hapus draft?', isi: `${p.value!.nama} akan dihapus permanen.` })) return
  const header = versi()
  await router.push('/promo/program')
  await kirim(() => api('', 'DELETE', undefined, header), 'Draft dihapus.')
}
const tandai = (imbalan: string, ok: boolean) => kirim(() => api(`/imbalan/${imbalan}`, 'PATCH', { ok }), ok ? 'Ditandai sudah diterima.' : 'Tanda dilepas.')

const ingatkan = () => {
  const belum = pembaca.value.filter(a => !sudahBaca(data.value!, p.value!, a.key))
  void salin(`Halo ${belum.map(a => a.nama).join(', ')}, mohon baca briefing promo "${p.value!.nama}" di Laksamana Teams, menu Promo & Voucher, Briefing Saya. Setelah paham, tekan "Saya sudah paham". Terima kasih.`, 'Pengingat tersalin.')
}
const unduhPemakaian = () => unduhBerkas(`Pemakaian_${namaBerkasPromo(p.value!.nama)}.csv`, csvPromo(barisPakaiCsv(data.value!, isiDetail.value?.pakai ?? [], boleh('biaya'))), 'text/csv')

const langkah = (t: string) => t.split('\n').filter(x => x.trim())
function biayaBaris(st: PromoState, x: PromoProgram) {
  const s = sisaKuota(x)
  const r = risikoP(x, st.set)
  return [
    ['Dipakai', `${x.hitung.n} kali${s != null ? `, sisa ${s}` : ''}`],
    ['Potongan diberikan', rupiah(x.hitung.potong)],
    ['HPP item gratis', rupiah(x.hitung.hpp)],
    ['Omzet bill yang memakai', rupiah(x.hitung.omzet)],
    ['Biaya kalau kuota habis', r.maks != null ? rupiah(r.maks) : 'Tidak terbatas'],
  ]
}
const infoBaris = (st: PromoState, x: PromoProgram) => [
  ['Penanggung jawab', x.pic ? namaAnggota(st, x.pic) : 'Belum dipilih'],
  ['Dibuat', `${namaAnggota(st, x.oleh)}, ${tglPromo(x.dibuat)}`],
  ...(x.setuju ? [['Disetujui', namaAnggota(st, x.setuju)]] : []),
  ['Halaman tamu', x.publik ? 'Ditampilkan' : 'Internal saja'],
]
const mitra = computed(() => data.value?.mitra.find(m => m.id === p.value?.mitra) ?? null)
const bisaJeda = computed(() => p.value?.status === 'terbit' && fase.value !== 'berakhir')
</script>

<template>
  <AppPage
    :title="p?.nama ?? 'Program'"
    :description="p?.ringkas"
    :back="{ label: 'Semua program', to: '/promo/program' }"
  >
    <PromoMuat v-slot="{ st }">
      <p
        v-if="!p"
        class="rounded-panel bg-default p-6 text-center text-muted shadow-panel"
      >
        Program tidak ditemukan atau bukan untuk divisimu.
      </p>
      <template v-else>
        <div class="mb-3 flex flex-wrap items-center gap-1.5">
          <AppStatus
            :color="FASE_PROMO[fase!].color"
            :icon="FASE_PROMO[fase!].i"
          >
            {{ FASE_PROMO[fase!].n }}
          </AppStatus>
          <AppStatus :icon="JENIS_PROMO[p.jenis].i">
            {{ JENIS_PROMO[p.jenis].n }}
          </AppStatus>
          <AppStatus
            v-for="x in segeraP(p, st.set, kini)"
            :key="x"
            color="warning"
            icon="i-lucide-triangle-alert"
          >
            {{ x }}
          </AppStatus>
          <span class="text-xs text-muted">{{ p.kode }} · versi {{ p.versi }}</span>
        </div>
        <div class="mb-4 flex flex-wrap gap-2">
          <UButton
            v-if="p.status === 'terbit' || p.status === 'jeda'"
            color="neutral"
            variant="outline"
            icon="i-lucide-copy"
            @click="salin(teksProgramPromo(st, p), 'Briefing program tersalin, tinggal tempel di grup WhatsApp.')"
          >
            Salin briefing
          </UButton>
          <template v-if="boleh('buat')">
            <UButton
              v-if="p.status !== 'stop'"
              color="neutral"
              variant="outline"
              icon="i-lucide-pencil"
              :to="{ path: '/promo/form', query: { id: p.id } }"
            >
              Ubah
            </UButton>
            <UButton
              color="neutral"
              variant="outline"
              icon="i-lucide-copy-plus"
              :to="{ path: '/promo/form', query: { dup: p.id } }"
            >
              Duplikat
            </UButton>
            <UButton
              v-if="bisaJeda"
              color="neutral"
              variant="outline"
              icon="i-lucide-pause"
              :loading="sibuk"
              @click="ubahStatus('jeda', 'Program dijeda. Kasir tidak bisa memakainya dulu.')"
            >
              Jeda
            </UButton>
            <UButton
              v-if="p.status === 'jeda'"
              icon="i-lucide-play"
              :loading="sibuk"
              @click="ubahStatus('lanjut', 'Program berjalan lagi.')"
            >
              Lanjutkan
            </UButton>
            <UButton
              v-if="(p.status === 'terbit' || p.status === 'jeda') && fase !== 'berakhir'"
              color="error"
              variant="soft"
              @click="hentikan"
            >
              Hentikan
            </UButton>
            <UButton
              v-if="p.status === 'draft'"
              color="error"
              variant="soft"
              icon="i-lucide-trash-2"
              @click="hapus"
            >
              Hapus
            </UButton>
          </template>
        </div>

        <UAlert
          v-if="p.tolak && p.status === 'draft'"
          class="mb-4"
          color="warning"
          variant="subtle"
          icon="i-lucide-undo-2"
          :title="`Dikembalikan ${namaAnggota(st, p.tolak.oleh)}`"
          :description="p.tolak.t"
        />
        <AppPanel
          v-if="p.status === 'ajukan' || p.revisi"
          :title="p.revisi ? 'Ada revisi yang menunggu persetujuan' : 'Program ini menunggu persetujuan manajemen'"
          icon="i-lucide-shield-check"
        >
          <p
            v-if="p.revisi"
            class="mb-2 text-sm"
          >
            <b>Perubahan:</b> {{ p.revisi.ubah }}. Versi lama tetap berlaku sampai revisi disetujui.
          </p>
          <p
            v-if="p.revisi"
            class="mb-2 text-sm text-muted"
          >
            Versi baru: {{ manfaatT(p.revisi.data) }} · {{ tglPromo(p.revisi.data.mulai) }} – {{ tglPromo(p.revisi.data.selesai) }}
          </p>
          <ul class="mb-3 list-disc ps-5 text-sm">
            <li
              v-for="x in perluSetuju(p.revisi?.data ?? p, st.set)"
              :key="x"
            >
              {{ x }}
            </li>
          </ul>
          <div
            v-if="boleh('setuju')"
            class="flex flex-wrap gap-2"
          >
            <UButton
              icon="i-lucide-check"
              :loading="sibuk"
              @click="setujui"
            >
              {{ p.revisi ? 'Setujui revisi' : 'Setujui & terbitkan' }}
            </UButton>
            <UButton
              color="neutral"
              variant="outline"
              @click="tolakBuka = true"
            >
              Kembalikan
            </UButton>
          </div>
          <p
            v-else
            class="text-sm text-muted"
          >
            Diajukan {{ namaAnggota(st, p.revisi?.oleh ?? p.oleh) }}. Yang bisa menyetujui: Manajemen.
          </p>
        </AppPanel>

        <AppSeg
          v-model="tab"
          class="mb-4"
          :options="tabs"
        />

        <div
          v-if="tab === 'ringkas'"
          class="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start"
        >
          <div class="min-w-0">
            <AppPanel>
              <div class="mb-3 flex items-center gap-4">
                <b class="font-display text-4xl font-extrabold text-gold-deep">{{ manfaatS(p) }}</b>
                <div class="min-w-0">
                  <h3 class="font-bold text-highlighted">
                    {{ manfaatT(p) }}
                  </h3>
                  <p class="text-sm text-muted">
                    <template v-if="p.kodeMode === 'unik'">
                      Kode voucher unik, sekali pakai
                    </template>
                    <template v-else-if="p.kodeMode === 'umum'">
                      Kode promo <code class="rounded bg-shell px-1">{{ p.kodeUmum }}</code>
                    </template>
                    <template v-else>
                      Tanpa kode, dipilih langsung di Cek & pakai
                    </template>
                  </p>
                </div>
              </div>
              <PromoKuota
                :p="p"
                :ingat="st.set.ingatKuota"
              />
              <h4 class="mt-4 mb-1.5 font-bold text-highlighted">
                Syarat dan ketentuan
              </h4>
              <ul class="list-disc space-y-1 ps-5 text-sm text-muted">
                <li
                  v-for="x in snk(p)"
                  :key="x"
                >
                  {{ x }}
                </li>
              </ul>
            </AppPanel>
            <AppPanel
              title="Tugas tiap divisi"
              icon="i-lucide-message-square"
            >
              <div class="divide-y divide-default">
                <div
                  v-for="d in p.div"
                  :key="d"
                  class="py-2.5"
                >
                  <b class="text-gold-deep">{{ DIVISI_PROMO[d] }}</b>
                  <ol class="mt-1 list-decimal space-y-0.5 ps-5 text-sm">
                    <li
                      v-for="x in langkah(instrP(p, d))"
                      :key="x"
                    >
                      {{ x }}
                    </li>
                  </ol>
                </div>
              </div>
            </AppPanel>
          </div>
          <div class="min-w-0">
            <AppPanel
              v-if="mitra"
              title="Kolaborasi"
              icon="i-lucide-handshake"
            >
              <p class="font-bold text-highlighted">
                {{ mitra.nama }}
              </p>
              <p class="text-sm text-muted">
                {{ mitra.tipe }}<template v-if="p.event.nama">
                  <br>{{ p.event.nama }}{{ p.event.tgl ? `, ${tglPromo(p.event.tgl)}` : '' }}{{ p.event.lokasi ? `, ${p.event.lokasi}` : '' }}
                </template>
              </p>
              <template v-if="p.balik.length && boleh('baca')">
                <h4 class="mt-3 mb-1.5 font-bold text-highlighted">
                  Yang kita dapat
                </h4>
                <UCheckbox
                  v-for="b in p.balik"
                  :key="b.id"
                  class="py-1"
                  :label="b.t"
                  :model-value="b.ok"
                  :disabled="!boleh('buat') || sibuk"
                  @update:model-value="v => tandai(b.id!, v === true)"
                />
              </template>
            </AppPanel>
            <AppPanel
              v-if="boleh('biaya')"
              title="Biaya dan hasil"
              icon="i-lucide-banknote"
            >
              <dl class="divide-y divide-default text-sm">
                <div
                  v-for="[k, v] in biayaBaris(st, p)"
                  :key="k"
                  class="flex justify-between gap-3 py-2"
                >
                  <dt class="text-muted">
                    {{ k }}
                  </dt>
                  <dd class="text-right font-semibold text-highlighted num">
                    {{ v }}
                  </dd>
                </div>
              </dl>
            </AppPanel>
            <AppPanel
              title="Info program"
              icon="i-lucide-info"
            >
              <dl class="divide-y divide-default text-sm">
                <div
                  v-for="[k, v] in infoBaris(st, p)"
                  :key="k"
                  class="flex justify-between gap-3 py-2"
                >
                  <dt class="text-muted">
                    {{ k }}
                  </dt>
                  <dd class="text-right font-semibold text-highlighted">
                    {{ v }}
                  </dd>
                </div>
              </dl>
            </AppPanel>
          </div>
        </div>

        <PromoVoucher
          v-else-if="tab === 'voucher' && isiDetail"
          :p="p"
          :st="st"
          :vouchers="isiDetail.voucher"
        />

        <AppPanel
          v-else-if="tab === 'pakai'"
          title="Pemakaian"
          icon="i-lucide-list-checks"
        >
          <template #actions>
            <UButton
              v-if="boleh('laporan') && isiDetail?.pakai.length"
              size="sm"
              color="neutral"
              variant="outline"
              icon="i-lucide-download"
              @click="unduhPemakaian"
            >
              CSV
            </UButton>
          </template>
          <PromoPemakaian
            :rows="isiDetail?.pakai ?? []"
            :st="st"
            tanpa-program
          />
        </AppPanel>

        <AppPanel
          v-else-if="tab === 'baca'"
          title="Siapa yang sudah baca"
          icon="i-lucide-eye"
        >
          <template #actions>
            <UButton
              v-if="sudah.length < pembaca.length"
              size="sm"
              color="neutral"
              variant="outline"
              icon="i-lucide-copy"
              @click="ingatkan"
            >
              Salin pengingat
            </UButton>
          </template>
          <p
            v-if="!pembaca.length"
            class="py-4 text-center text-sm text-muted"
          >
            Belum ada anggota tim di divisi yang dipilih. Atur di Pengaturan.
          </p>
          <ul class="divide-y divide-default">
            <li
              v-for="a in pembaca"
              :key="a.key"
              class="flex items-center gap-3 py-2.5"
            >
              <div class="min-w-0 flex-1">
                <b class="text-highlighted">{{ a.nama }}</b>
                <span class="block text-xs text-muted">{{ a.jabatan }}{{ st.baca[`${p.id}:${a.key}`] ? ` · ${waktuPromo(st.baca[`${p.id}:${a.key}`]!.w)}` : '' }}</span>
              </div>
              <AppStatus
                :color="sudahBaca(st, p, a.key) ? 'success' : 'warning'"
                :icon="sudahBaca(st, p, a.key) ? 'i-lucide-check' : 'i-lucide-clock'"
                size="sm"
              >
                {{ sudahBaca(st, p, a.key) ? 'Sudah paham' : st.baca[`${p.id}:${a.key}`] ? 'Perlu baca ulang' : 'Belum baca' }}
              </AppStatus>
            </li>
          </ul>
        </AppPanel>

        <AppPanel v-else-if="tab === 'riwayat'">
          <p
            v-if="!isiDetail?.riwayat.length"
            class="py-4 text-center text-sm text-muted"
          >
            Belum ada riwayat.
          </p>
          <ul class="divide-y divide-default">
            <li
              v-for="(x, i) in isiDetail?.riwayat ?? []"
              :key="i"
              class="py-2.5 text-sm"
            >
              <b class="text-highlighted">{{ x.nama }}</b> {{ x.t }}
              <span class="block text-xs text-muted">{{ waktuPromo(x.w) }}</span>
            </li>
          </ul>
        </AppPanel>
      </template>
    </PromoMuat>

    <ResponsiveSheet
      v-model:open="tolakBuka"
      title="Kembalikan ke pembuat"
    >
      <UFormField
        label="Yang perlu diperbaiki"
        required
      >
        <UTextarea
          v-model="alasan"
          class="w-full"
          :rows="3"
        />
      </UFormField>
      <template #footer>
        <UButton
          :loading="sibuk"
          :disabled="!alasan.trim()"
          @click="kembalikan"
        >
          Kembalikan
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          @click="tolakBuka = false"
        >
          Batal
        </UButton>
      </template>
    </ResponsiveSheet>
  </AppPage>
</template>
