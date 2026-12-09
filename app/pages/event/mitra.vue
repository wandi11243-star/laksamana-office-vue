<!--
  Event › Database Mitra (owner request, Dec 2026): the partners of
  partnership events (kerjasama), kept like Marketing's client database. A
  partnership event's briefing (E.2) picks its partner from this list, and a
  new name typed there is added here when the briefing is saved. Stored as
  one versioned settings document (laksamana-api /event/settings/mitra).
-->
<script setup lang="ts">
import type { MitraEvent } from '~/composables/useEvent'
import { putMitra, useMitra } from '~/composables/useEvent'
import { apiErrorMessage } from '~/composables/useApi'
import { bolehUbahEvent, peranEvent } from '~/utils/layar/event'
import { tanganiKonflik } from '~/utils/versi'

definePageMeta({ access: ['event'] })

const toast = useToast()
const me = useMe()
const bisaUbah = computed(() => bolehUbahEvent('mitra', peranEvent(me.value)))
const { data, status, error, refresh } = useMitra()

const q = ref('')
const daftar = computed(() => {
  const s = q.value.trim().toLowerCase()
  return [...data.value.rows]
    .filter(m => !s || `${m.nama} ${m.pic} ${m.bidang} ${m.wa}`.toLowerCase().includes(s))
    .sort((a, b) => a.nama.localeCompare(b.nama))
})

const kosong = (): MitraEvent => ({ id: '', nama: '', pic: '', wa: '', email: '', bidang: '', alamat: '', catatan: '' })
const form = ref<MitraEvent>(kosong())
const buka = ref(false)
function baru() {
  form.value = kosong()
  buka.value = true
}
function ubah(m: MitraEvent) {
  form.value = { ...m }
  buka.value = true
}

async function tulis(rows: MitraEvent[], pesan: string): Promise<boolean> {
  try {
    await putMitra(rows, data.value.versi)
    toast.add({ title: pesan, color: 'success' })
    await refresh()
    return true
  }
  catch (e) {
    if (!(await tanganiKonflik(e, refresh))) toast.add({ title: apiErrorMessage(e), color: 'error' })
    return false
  }
}

async function simpan() {
  const f = { ...form.value, nama: form.value.nama.trim() }
  if (!f.nama) {
    toast.add({ title: 'Nama mitra wajib diisi.', color: 'error' })
    return
  }
  const rows = data.value.rows
  if (rows.some(m => m.id !== f.id && m.nama.toLowerCase() === f.nama.toLowerCase())) {
    toast.add({ title: `Mitra "${f.nama}" sudah ada.`, color: 'error' })
    return
  }
  const baris = f.id
    ? rows.map(m => (m.id === f.id ? f : m))
    : [...rows, { ...f, id: `mtr${Date.now().toString(36)}` }]
  if (await tulis(baris, f.id ? 'Mitra diperbarui' : 'Mitra ditambahkan')) buka.value = false
}

const hapusId = ref('')
const hapusNama = computed(() => data.value.rows.find(m => m.id === hapusId.value)?.nama ?? '')
async function hapus() {
  const id = hapusId.value
  hapusId.value = ''
  await tulis(data.value.rows.filter(m => m.id !== id), 'Mitra dihapus')
}

const kolom = [
  { id: 'nama', header: 'Mitra' },
  { id: 'pic', header: 'PIC' },
  { id: 'wa', header: 'No. WA' },
  { id: 'bidang', header: 'Bidang' },
  { id: 'catatan', header: 'Catatan' },
  { id: 'aksi', header: '' },
]
const waLink = (wa: string) => `https://wa.me/${wa.replace(/\D/g, '').replace(/^0/, '62')}`
</script>

<template>
  <EventGerbang lihat="mitra">
    <AppPage
      title="Database mitra"
      description="Mitra kerjasama event. Dipilih di briefing event yang penyelenggaranya Kerjasama."
    >
      <template #actions>
        <UButton
          v-if="bisaUbah"
          color="primary"
          icon="i-lucide-plus"
          @click="baru()"
        >
          Tambah mitra
        </UButton>
      </template>

      <UAlert
        v-if="error"
        color="error"
        variant="soft"
        :title="apiErrorMessage(error)"
        class="mb-4"
      />

      <AppPanel flush>
        <div class="flex flex-wrap items-center gap-2 border-b border-default p-3">
          <UInput
            v-model="q"
            icon="i-lucide-search"
            placeholder="Cari nama, PIC, bidang…"
            class="w-full sm:w-72"
          />
          <span class="ml-auto text-sm text-muted num">{{ daftar.length }} mitra</span>
        </div>
        <AppTabel
          :columns="kolom"
          :data="daftar"
          :loading="status === 'pending'"
          class="hidden lg:block"
          :meta="{ class: { tr: bisaUbah ? 'cursor-pointer hover:bg-elevated/60' : '' } }"
          @select="(_e: Event, row: { original: MitraEvent }) => bisaUbah && ubah(row.original)"
        >
          <template #nama-cell="{ row }">
            <b class="text-highlighted">{{ row.original.nama }}</b>
            <span
              v-if="row.original.email"
              class="block text-xs text-muted"
            >{{ row.original.email }}</span>
          </template>
          <template #pic-cell="{ row }">
            {{ row.original.pic || '—' }}
          </template>
          <template #wa-cell="{ row }">
            <a
              v-if="row.original.wa"
              :href="waLink(row.original.wa)"
              target="_blank"
              rel="noopener"
              class="text-primary-700 underline num"
              @click.stop
            >{{ row.original.wa }}</a>
            <span v-else>—</span>
          </template>
          <template #bidang-cell="{ row }">
            {{ row.original.bidang || '—' }}
          </template>
          <template #catatan-cell="{ row }">
            <span class="line-clamp-2 max-w-xs text-muted">{{ row.original.catatan || '—' }}</span>
          </template>
          <template #aksi-cell="{ row }">
            <UButton
              v-if="bisaUbah"
              color="error"
              variant="ghost"
              icon="i-lucide-trash-2"
              aria-label="Hapus mitra"
              @click.stop="hapusId = row.original.id"
            />
          </template>
        </AppTabel>
        <ul class="divide-y divide-default lg:hidden">
          <li
            v-for="m in daftar"
            :key="m.id"
          >
            <button
              type="button"
              class="w-full px-4 py-3 text-left text-sm"
              :disabled="!bisaUbah"
              @click="ubah(m)"
            >
              <b class="text-highlighted">{{ m.nama }}</b>
              <span class="block text-xs text-muted">{{ [m.pic, m.wa, m.bidang].filter(Boolean).join(' · ') || '—' }}</span>
            </button>
          </li>
        </ul>
        <p
          v-if="!daftar.length && status !== 'pending'"
          class="px-4 py-8 text-center text-sm text-dimmed"
        >
          {{ q ? 'Tidak ada mitra yang cocok.' : 'Belum ada mitra. Tambahkan di sini, atau ketik nama mitra baru di briefing event Kerjasama.' }}
        </p>
      </AppPanel>

      <ResponsiveSheet
        v-model:open="buka"
        :title="form.id ? 'Ubah mitra' : 'Tambah mitra'"
      >
        <div class="grid gap-3 sm:grid-cols-2">
          <UFormField
            label="Nama mitra"
            required
            class="sm:col-span-2"
          >
            <UInput
              v-model="form.nama"
              placeholder="Riau Barber"
              class="w-full"
            />
          </UFormField>
          <UFormField label="PIC mitra">
            <UInput
              v-model="form.pic"
              class="w-full"
            />
          </UFormField>
          <UFormField label="No. WA PIC">
            <UInput
              v-model="form.wa"
              inputmode="tel"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Email">
            <UInput
              v-model="form.email"
              type="email"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Bidang">
            <UInput
              v-model="form.bidang"
              placeholder="Komunitas, brand, EO, sponsor…"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Alamat"
            class="sm:col-span-2"
          >
            <UInput
              v-model="form.alamat"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Catatan"
            class="sm:col-span-2"
          >
            <UTextarea
              v-model="form.catatan"
              :rows="3"
              class="w-full"
            />
          </UFormField>
        </div>
        <template #footer>
          <UButton
            color="primary"
            loading-auto
            @click="simpan()"
          >
            Simpan
          </UButton>
          <UButton
            color="neutral"
            variant="outline"
            @click="buka = false"
          >
            Batal
          </UButton>
        </template>
      </ResponsiveSheet>

      <ResponsiveSheet
        :open="!!hapusId"
        title="Hapus mitra?"
        @update:open="(v: boolean) => { if (!v) hapusId = '' }"
      >
        <p class="text-sm text-muted">
          <b class="text-highlighted">{{ hapusNama }}</b> dihapus dari database. Event yang sudah mencatat mitra ini tidak berubah.
        </p>
        <template #footer>
          <UButton
            color="error"
            loading-auto
            @click="hapus()"
          >
            Ya, hapus
          </UButton>
          <UButton
            color="neutral"
            variant="outline"
            @click="hapusId = ''"
          >
            Batal
          </UButton>
        </template>
      </ResponsiveSheet>
    </AppPage>
  </EventGerbang>
</template>
