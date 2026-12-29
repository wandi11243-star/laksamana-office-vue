<!-- Unique vouchers of one program: how many are out, hand out, print with QR, CSV, one code at a time. -->
<script setup lang="ts">
import type { PromoProgram, PromoState, PromoVoucherBaris } from '~/utils/promo-voucher'
import { csvPromo, tglPromo, VOUCHER_ST } from '~/utils/promo-voucher'
import { lembarVoucher, namaBerkasPromo, svgQR } from '~/utils/promo-lembar'

const props = defineProps<{ p: PromoProgram, st: PromoState, vouchers: PromoVoucherBaris[] }>()

type Saring = 'semua' | PromoVoucherBaris['st']
const saring = ref<Saring>('semua')
const q = ref('')
const batas = ref(60)
const bisaBagi = computed(() => bisaPromo(props.st.saya, 'bagi'))
const jumlah = (s: PromoVoucherBaris['st']) => props.vouchers.filter(v => v.st === s).length
const keluar = computed(() => jumlah('bagi') + jumlah('pakai'))
const tampil = computed(() => props.vouchers.filter(v => (saring.value === 'semua' || v.st === saring.value)
  && (!q.value.trim() || `${v.kode} ${v.nama}`.toLowerCase().includes(q.value.trim().toLowerCase()))))
const opsi = computed(() => [
  { value: 'semua' as const, label: `Semua ${props.vouchers.length}` },
  ...Object.entries(VOUCHER_ST).map(([k, v]) => ({ value: k as Saring, label: `${v.n} ${jumlah(k as PromoVoucherBaris['st'])}` })),
])
const BAR: Record<PromoVoucherBaris['st'], string> = { pakai: 'bg-success', bagi: 'bg-info', siap: 'bg-shell', batal: 'bg-warning' }

const { sibuk, kirim } = usePromoKirim()
const bagiBuka = ref(false)
const banyak = ref('')
const ke = ref('')
function mauBagi() {
  banyak.value = String(jumlah('siap'))
  ke.value = ''
  bagiBuka.value = true
}
async function bagikan() {
  const ok = await kirim(() => useApi()(`/promo/program/${props.p.id}/voucher/bagikan`, { method: 'POST', body: { jumlah: Number(banyak.value), nama: ke.value } }), `${banyak.value} voucher ditandai dibagikan.`)
  if (ok) bagiBuka.value = false
}

const satuBuka = ref(false)
const satu = shallowRef<PromoVoucherBaris | null>(null)
const satuKe = ref('')
const qr = computed(() => (satu.value ? `data:image/svg+xml;utf8,${encodeURIComponent(svgQR(satu.value.kode))}` : ''))
function kelola(v: PromoVoucherBaris) {
  satu.value = v
  satuKe.value = v.nama
  satuBuka.value = true
}
async function ubahSatu(aksi: 'bagi' | 'batal') {
  const v = satu.value
  if (!v) return
  if (aksi === 'batal' && !await konfirm({ judul: 'Batalkan voucher ini?', isi: `${v.kode} tidak bisa dipakai lagi. Satu kode pengganti dibuat.`, tombol: 'Batalkan voucher', batal: 'Tutup' })) return
  const ok = await kirim(() => useApi()(`/promo/voucher/${v.id}`, { method: 'PATCH', body: { aksi, nama: satuKe.value } }), aksi === 'batal' ? 'Voucher dibatalkan, satu kode pengganti sudah dibuat.' : 'Tersimpan.')
  if (ok) satuBuka.value = false
}

const cetak = () => unduhBerkas(`Voucher_${namaBerkasPromo(props.p.nama)}.html`, lembarVoucher(props.p, props.vouchers), 'text/html')
const csv = () => unduhBerkas(`Voucher_${namaBerkasPromo(props.p.nama)}.csv`, csvPromo([
  ['Kode', 'Status', 'Diberikan ke', 'Dipakai'],
  ...props.vouchers.map(v => [v.kode, VOUCHER_ST[v.st].n, v.nama, v.w.replace('T', ' ')]),
]), 'text/csv')
</script>

<template>
  <AppPanel
    title="Voucher"
    icon="i-lucide-ticket"
  >
    <div
      class="flex h-2.5 overflow-hidden rounded-full bg-shell"
      aria-hidden="true"
    >
      <i
        v-for="s in (['pakai', 'bagi', 'siap', 'batal'] as const)"
        :key="s"
        :class="BAR[s]"
        :style="{ flex: jumlah(s) }"
      />
    </div>
    <p class="mt-2 mb-4 text-sm text-muted">
      {{ jumlah('pakai') }} terpakai, {{ jumlah('bagi') }} di tangan tamu, {{ jumlah('siap') }} belum dibagikan.{{ keluar ? ` Dari yang dibagikan, ${Math.round(jumlah('pakai') / keluar * 100)}% sudah kembali ke venue.` : '' }}
    </p>
    <div class="mb-3 flex flex-wrap gap-2">
      <UButton
        v-if="bisaBagi && jumlah('siap')"
        @click="mauBagi"
      >
        Tandai dibagikan
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        icon="i-lucide-printer"
        @click="cetak"
      >
        Lembar cetak + QR
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        icon="i-lucide-download"
        @click="csv"
      >
        CSV
      </UButton>
    </div>
    <AppChips
      v-model="saring"
      class="mb-3"
      :options="opsi"
    />
    <UInput
      v-model="q"
      class="mb-3 w-full sm:max-w-xs"
      icon="i-lucide-search"
      placeholder="Cari kode voucher…"
      aria-label="Cari kode voucher"
    />
    <p
      v-if="!tampil.length"
      class="py-4 text-center text-sm text-muted"
    >
      Tidak ada voucher di pilihan ini.
    </p>
    <div
      v-else
      class="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4"
    >
      <div
        v-for="v in tampil.slice(0, batas)"
        :key="v.id"
        class="rounded-field border border-default p-2.5"
        :class="v.st === 'batal' && 'opacity-60'"
      >
        <code class="block font-bold text-highlighted">{{ v.kode }}</code>
        <span class="block truncate text-xs text-muted">{{ v.nama || VOUCHER_ST[v.st].n }}</span>
        <AppStatus
          :color="VOUCHER_ST[v.st].color"
          size="sm"
          class="mt-1"
        >
          {{ v.st === 'pakai' && v.w ? `Terpakai ${tglPromo(v.w)}` : VOUCHER_ST[v.st].n }}
        </AppStatus>
        <UButton
          v-if="bisaBagi && (v.st === 'siap' || v.st === 'bagi')"
          size="xs"
          color="neutral"
          variant="ghost"
          class="ms-1"
          @click="kelola(v)"
        >
          Kelola
        </UButton>
      </div>
    </div>
    <UButton
      v-if="tampil.length > batas"
      color="neutral"
      variant="ghost"
      class="mt-2"
      @click="batas += 120"
    >
      Tampilkan lagi ({{ tampil.length - batas }})
    </UButton>
  </AppPanel>

  <ResponsiveSheet
    v-model:open="bagiBuka"
    title="Tandai voucher dibagikan"
    :description="`Masih ada ${jumlah('siap')} voucher yang belum dibagikan.`"
  >
    <div class="grid gap-3 sm:grid-cols-2">
      <UFormField label="Jumlah">
        <UInput
          v-model="banyak"
          class="w-full"
          inputmode="numeric"
        />
      </UFormField>
      <UFormField label="Diberikan ke">
        <UInput
          v-model="ke"
          class="w-full"
          placeholder="Contoh: panitia race pack"
        />
      </UFormField>
    </div>
    <template #footer>
      <UButton
        :loading="sibuk"
        @click="bagikan"
      >
        Tandai
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        @click="bagiBuka = false"
      >
        Batal
      </UButton>
    </template>
  </ResponsiveSheet>

  <ResponsiveSheet
    v-model:open="satuBuka"
    :title="satu?.kode ?? 'Voucher'"
  >
    <img
      v-if="satu"
      :src="qr"
      :alt="`QR ${satu.kode}`"
      class="mx-auto mb-3 size-44"
    >
    <UFormField label="Diberikan ke">
      <UInput
        v-model="satuKe"
        class="w-full"
      />
    </UFormField>
    <UButton
      color="error"
      variant="soft"
      class="mt-3"
      @click="ubahSatu('batal')"
    >
      Batalkan voucher ini
    </UButton>
    <template #footer>
      <UButton
        :loading="sibuk"
        @click="ubahSatu('bagi')"
      >
        {{ satu?.st === 'siap' ? 'Tandai dibagikan' : 'Simpan' }}
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        @click="satuBuka = false"
      >
        Tutup
      </UButton>
    </template>
  </ResponsiveSheet>
</template>
