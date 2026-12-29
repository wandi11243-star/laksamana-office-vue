<!--
  Client card › Riwayat reservasi: how often this client booked and came, read from Reservasi by phone number
  (utils/marketing-reservasi.ts). The card renders it only for accounts that may open Reservasi.
-->
<script setup lang="ts">
import type { Reservasi } from '~/composables/useReservasi'
import type { ClientMkt } from '~/utils/marketing'
import type { AngkaReservasiKartu } from '~/utils/marketing-reservasi'
import { hpKunci, klienSeHpMkt, tglMkt } from '~/utils/marketing'
import { cariReservasiMkt, kurangReservasiMkt, riwayatReservasiMkt } from '~/utils/marketing-reservasi'
import { getGuestsSummary, listReservations } from '~/composables/useReservasi'
import { normStatus } from '~/utils/riwayat'
import { hariIni } from '~/utils/format'

const props = defineProps<{ client: ClientMkt }>()
const emit = defineEmits<{ angka: [a: AngkaReservasiKartu] }>()
const { data: st } = useStateMkt()

const AWAL = 5
const rows = ref<Reservasi[]>([])
const memuat = ref(false)
const gagal = ref('')
const semua = ref(false)
let giliran = 0

const cari = computed(() => cariReservasiMkt(props.client.hp))
async function muat() {
  // Only the newest request may answer: the card can switch to another client while one is still on its way.
  const ini = ++giliran
  rows.value = []
  gagal.value = ''
  semua.value = false
  memuat.value = !!cari.value
  if (!cari.value) return
  const hp = props.client.hp
  try {
    const [cocok, ringkasan] = await Promise.all([
      listReservations(undefined, undefined, cari.value),
      getGuestsSummary(undefined, hpKunci(hp)),
    ])
    let data = cocok.data ?? []
    // Rare: a number written so the search cannot find it. Then the whole list, matched here.
    if (ini === giliran && kurangReservasiMkt(ringkasan.data?.tamu, hp, data)) data = (await listReservations()).data ?? []
    if (ini === giliran) rows.value = data
  }
  catch (e) {
    if (ini === giliran) gagal.value = apiErrorMessage(e)
  }
  if (ini === giliran) memuat.value = false
}
watch(() => `${props.client.id}|${props.client.hp ?? ''}`, muat, { immediate: true })

const h = computed(() => riwayatReservasiMkt(rows.value, props.client.hp, hariIni()))
watch(
  () => ({ id: props.client.id, memuat: memuat.value, tahu: !!cari.value && !gagal.value, datang: h.value.datang, rombongan: h.value.rombongan }),
  a => emit('angka', a),
  { immediate: true },
)
const tampil = computed(() => (semua.value ? h.value.baris : h.value.baris.slice(0, AWAL)))
const lain = computed(() => klienSeHpMkt(st.value.clients, props.client.hp, props.client.id).length)
const ringkas = computed(() => [
  h.value.terakhir && `terakhir ${tglMkt(h.value.terakhir)}`,
  h.value.akan && `${h.value.akan} reservasi mendatang`,
  h.value.noshow && `${h.value.noshow} kali tidak datang`,
].filter(Boolean).join(' · '))

const STATUS: Record<string, { color: 'success' | 'warning' | 'error' | 'info' | 'neutral', icon: string }> = {
  'Datang': { color: 'success', icon: 'i-lucide-circle-check' },
  'Confirmed': { color: 'info', icon: 'i-lucide-calendar-check' },
  'Pending': { color: 'warning', icon: 'i-lucide-clock' },
  'No-show': { color: 'error', icon: 'i-lucide-user-x' },
  'Cancelled': { color: 'neutral', icon: 'i-lucide-circle-x' },
}
const tanda = (s: string) => STATUS[normStatus(s)] ?? { color: 'neutral' as const, icon: 'i-lucide-circle' }
/** The booking's own name, shown only when it is not the client's. */
const atasNama = (r: Reservasi) =>
  (r.name && r.name.trim().toLowerCase() !== String(props.client.nama ?? '').trim().toLowerCase() ? r.name.trim() : '')
</script>

<template>
  <AppPanel title="Riwayat Reservasi">
    <p
      v-if="!cari"
      class="text-sm text-muted"
    >
      {{ /\d/.test(client.hp ?? '') ? 'Nomor HP klien ini terlalu pendek' : 'Klien ini belum punya nomor HP' }}, jadi reservasinya tidak bisa dicocokkan.
    </p>
    <p
      v-else-if="memuat"
      class="text-sm text-muted"
      role="status"
    >
      Memuat reservasi…
    </p>
    <div
      v-else-if="gagal"
      class="flex flex-wrap items-center gap-2 text-sm"
      role="alert"
    >
      <span class="text-error">Reservasi gagal dimuat: {{ gagal }}</span>
      <UButton
        label="Coba lagi"
        color="neutral"
        variant="outline"
        size="sm"
        @click="muat"
      />
    </div>
    <p
      v-else-if="!h.baris.length"
      class="text-sm text-muted"
    >
      Belum ada reservasi dengan nomor ini.
    </p>
    <template v-else>
      <p class="text-sm">
        <b class="num text-base text-highlighted">Datang {{ h.datang }} kali</b>
        <span
          v-if="ringkas"
          class="block text-xs text-muted"
        >{{ ringkas }}</span>
      </p>
      <p
        v-if="h.belum"
        class="mt-1 text-xs text-muted"
      >
        {{ h.belum }} reservasi yang sudah lewat masih <em>Confirmed</em>, belum ditandai datang atau tidak, jadi belum dihitung.
      </p>
      <p
        v-if="lain"
        class="mt-1 flex gap-1.5 text-xs text-warning"
      >
        <UIcon
          name="i-lucide-triangle-alert"
          class="mt-0.5 size-3.5 shrink-0"
        />
        <span>Nomor ini juga dipakai {{ lain }} klien lain, jadi riwayatnya bisa tercampur.</span>
      </p>
      <ul class="mt-2 divide-y divide-default">
        <li
          v-for="r in tampil"
          :key="r.id"
          class="flex items-start justify-between gap-3 py-2 text-sm"
        >
          <span class="min-w-0">
            <b class="block">{{ r.date ? tglMkt(r.date) : 'Tanpa tanggal' }}</b>
            <span class="block text-xs break-words text-muted">{{ [r.time, r.pax ? `${r.pax} orang` : '', r.table ? `meja ${r.table}` : '', atasNama(r) && `a.n. ${atasNama(r)}`].filter(Boolean).join(' · ') }}</span>
          </span>
          <AppStatus
            :color="tanda(r.status).color"
            :icon="tanda(r.status).icon"
            size="sm"
            class="shrink-0"
          >
            {{ normStatus(r.status) || 'Tanpa status' }}
          </AppStatus>
        </li>
      </ul>
      <UButton
        v-if="h.baris.length > AWAL"
        :label="semua ? 'Tampilkan lebih sedikit' : `Tampilkan semua (${h.baris.length})`"
        color="neutral"
        variant="ghost"
        size="sm"
        class="mt-1"
        :aria-expanded="semua"
        @click="semua = !semua"
      />
    </template>
    <p class="mt-2 text-xs text-muted">
      Dari menu Reservasi, dicocokkan lewat nomor HP. Yang dihitung datang hanya yang ditandai <em>Datang</em>.
      Tidak ikut hitungan tingkat dan keaktifan.
    </p>
  </AppPanel>
</template>
