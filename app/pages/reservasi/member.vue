<!--
  Reservasi › Member (29 Dec 2026, BD sub-task "database kode unik customer reservasi (jadi member)"): the guests
  the crew registered from Input Reservasi, each with the MB- code the server gave. Apart from Marketing's client
  codes (LM-) on purpose: these are table guests, not event clients. Visits come from the whole reservation history
  of the number. Removing a membership is for the module's admin; the code is not given out again.
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { AnggotaReservasi } from '~/composables/useReservasi'
import { cabutAnggota, listAnggota } from '~/composables/useReservasi'
import { isAdminOf } from '~/composables/useMe'
import { tampilPhone } from '~/utils/dp-reservasi'
import { unduhCsv } from '~/utils/riwayat'
import { hariIni, tglPendek } from '~/utils/format'

definePageMeta({ access: ['reservasi'] })

const me = useMe()
const toast = useToast()
const admin = computed(() => !!me.value && isAdminOf(me.value, 'reservasi'))
const { data: anggota, status, error, refresh } = useAsyncData('reservasi-member', listAnggota, { default: () => [] })
onMounted(() => refresh())

const q = ref('')
const daftar = computed(() => {
  const cari = q.value.trim().toLowerCase()
  if (!cari) return anggota.value
  const angka = cari.replace(/\D/g, '').replace(/^0/, '')
  return anggota.value.filter(a => `${a.kode} ${a.nama}`.toLowerCase().includes(cari) || (angka.length >= 4 && a.phone.includes(angka)))
})
const tgl = (d: string) => (d ? `${tglPendek(d)} ${d.slice(0, 4)}` : '—')

const kolom = computed<TableColumn<AnggotaReservasi>[]>(() => [
  { accessorKey: 'nama', header: 'Member' },
  { accessorKey: 'phone', header: 'No. HP' },
  { accessorKey: 'sejak', header: 'Sejak' },
  { accessorKey: 'datang', header: 'Datang' },
  { accessorKey: 'noshow', header: 'No-show' },
  { accessorKey: 'terakhir', header: 'Terakhir datang' },
  ...(admin.value ? [{ id: 'aksi', header: '' }] : []),
])

function ekspor() {
  if (!daftar.value.length) return toast.add({ title: 'Tidak ada yang diekspor', color: 'error' })
  const rows = [
    ['No Member', 'Nama', 'No HP', 'Sejak', 'Didaftarkan Oleh', 'Datang', 'No-show', 'Terakhir Datang'],
    ...daftar.value.map(a => [a.kode, a.nama, a.phone, a.sejak, a.oleh, a.datang, a.noshow, a.terakhir]),
  ]
  // A name starting with =, +, - or @ would run as a formula in Excel.
  unduhCsv(`member_laksamana_${hariIni()}.csv`, rows.map(r => r.map(c => `"${String(c).replace(/^([=+\-@])/, '\'$1').replace(/"/g, '""')}"`).join(',')).join('\n'))
}

async function cabut(a: AnggotaReservasi) {
  if (!await konfirm({ judul: `Cabut member ${a.kode}?`, isi: `${a.nama} tidak lagi terdaftar sebagai member. Nomor ${a.kode} tidak akan dipakai lagi.`, tombol: 'Ya, cabut' })) return
  try {
    await cabutAnggota(a.phone)
    toast.add({ title: `Member ${a.kode} dicabut`, color: 'success' })
  }
  catch (e) {
    toast.add({ title: 'Belum dicabut', description: apiErrorMessage(e), color: 'error' })
  }
  await refresh()
}
</script>

<template>
  <AppPage
    title="Member"
    description="Tamu reservasi yang sudah terdaftar. Daftarkan tamu baru dari Input Reservasi."
  >
    <template #actions>
      <UButton
        label="Export Excel"
        icon="i-lucide-download"
        color="neutral"
        variant="outline"
        @click="ekspor"
      />
    </template>
    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="`Gagal memuat member: ${apiErrorMessage(error)}`"
      class="mb-5"
    />
    <AppPanel
      v-else
      flush
      title="Daftar member"
      :count="daftar.length"
    >
      <div class="border-b border-default p-4 lg:px-5">
        <UInput
          v-model="q"
          type="search"
          icon="i-lucide-search"
          placeholder="Cari nama, nomor member, atau HP..."
          aria-label="Cari member"
          class="w-full"
        />
      </div>
      <p
        v-if="!daftar.length"
        class="p-8 text-center text-sm text-muted"
      >
        {{ status === 'pending' ? 'Memuat…' : anggota.length ? 'Tidak ada member yang cocok.' : 'Belum ada member. Isi nama dan nomor HP tamu di Input Reservasi, lalu tekan Jadikan member.' }}
      </p>
      <template v-else>
        <!-- Cards on a phone, the table from lg up (DESIGN.md). -->
        <ul class="divide-y divide-default lg:hidden">
          <li
            v-for="x in daftar"
            :key="x.kode"
            class="flex items-start gap-3 px-4 py-3"
          >
            <div class="min-w-0 flex-1">
              <b class="block break-words text-highlighted">{{ x.nama }}</b>
              <span class="num block text-sm text-muted">{{ x.kode }} · {{ tampilPhone(x.phone) }}</span>
              <span class="block text-xs text-muted">Sejak {{ tgl(x.sejak) }} · datang {{ x.datang }}×{{ x.terakhir ? `, terakhir ${tgl(x.terakhir)}` : '' }}{{ x.noshow ? ` · no-show ${x.noshow}` : '' }}</span>
            </div>
            <UButton
              v-if="admin"
              label="Cabut"
              color="neutral"
              variant="outline"
              size="sm"
              @click="cabut(x)"
            />
          </li>
        </ul>
        <AppTabel
          class="hidden lg:block"
          :data="daftar"
          :columns="kolom"
          satuan="member"
          :ui="{ root: 'overflow-x-auto' }"
        >
          <template #nama-cell="{ row }">
            <b class="block text-highlighted">{{ row.original.nama }}</b>
            <span class="num text-xs text-muted">{{ row.original.kode }}</span>
          </template>
          <template #phone-cell="{ row }">
            <span class="num">{{ tampilPhone(row.original.phone) }}</span>
          </template>
          <template #sejak-cell="{ row }">
            {{ tgl(row.original.sejak) }}
          </template>
          <template #datang-cell="{ row }">
            <span class="num">{{ row.original.datang }}×</span>
          </template>
          <template #noshow-cell="{ row }">
            <span class="num">{{ row.original.noshow }}</span>
          </template>
          <template #terakhir-cell="{ row }">
            {{ tgl(row.original.terakhir) }}
          </template>
          <template #aksi-cell="{ row }">
            <UButton
              label="Cabut"
              color="neutral"
              variant="ghost"
              size="xs"
              @click="cabut(row.original)"
            />
          </template>
        </AppTabel>
      </template>
    </AppPanel>
  </AppPage>
</template>
