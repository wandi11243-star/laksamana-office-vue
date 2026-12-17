<!--
  Task Management › Tiket Sistem (owner request, Dec 2026): complaints and
  change requests about the system, with attachments. Everyone sees every
  ticket and can narrow them to one reporter. Only an admin moves a ticket, by
  dragging the card or in its detail.
-->
<script setup lang="ts">
import type { BdTiket, StatusTiket } from '~/composables/useBd'
import { STATUS_TIKET, hapusTiketBd, ubahTiketBd, useTiketBd } from '~/composables/useBd'
import { WARNA_TIKET, waktuTiket } from '~/utils/bd-tiket'
import { tanganiKonflik } from '~/utils/versi'
import BdTiketEkspor from '~/widgets/bd/BdTiketEkspor.vue'
import BdTiketLabel from '~/widgets/bd/BdTiketLabel.vue'
import BdTiketSheet from '~/widgets/bd/BdTiketSheet.vue'

definePageMeta({ access: ['bd'] })

const toast = useToast()
const { data, status, error, refresh } = useTiketBd()
const tampil = useState<'kanban' | 'daftar'>('bd-tiket-tampil', () => 'kanban')
const q = ref('')
const SEMUA = 'semua'
const pelapor = ref(SEMUA)

const semua = computed(() => data.value?.data ?? [])
const admin = computed(() => data.value?.meta.admin === true)
const daftar = computed(() => {
  const k = q.value.trim().toLowerCase()
  const milik = pelapor.value === SEMUA ? semua.value : semua.value.filter(t => t.pelaporId === pelapor.value)
  return k ? milik.filter(t => [t.judul, t.deskripsi, t.pelaporNama, ...(t.label ?? [])].join(' ').toLowerCase().includes(k)) : milik
})
/** Only people who reported something, each with their number of tickets. */
const pilihanPelapor = computed(() => {
  const orang = new Map<string, { nama: string, n: number }>()
  for (const t of semua.value) orang.set(t.pelaporId, { nama: t.pelaporNama, n: (orang.get(t.pelaporId)?.n ?? 0) + 1 })
  return [
    { value: SEMUA, label: 'Semua pelapor' },
    ...[...orang].map(([value, o]) => ({ value, label: `${o.nama} (${o.n})` })).sort((a, b) => a.label.localeCompare(b.label, 'id')),
  ]
})
// The chosen reporter's last ticket was deleted: never leave the board filtered on nobody.
watch(pilihanPelapor, (p) => {
  if (!p.some(x => x.value === pelapor.value)) pelapor.value = SEMUA
})
const kolom = computed(() => STATUS_TIKET.map(st => ({ id: st, title: st, items: daftar.value.filter(t => t.status === st) })))

const buka = ref(false)
const pilihId = ref<string | null>(null)
const pilih = computed(() => semua.value.find(t => t.id === pilihId.value) ?? null)
function bukaTiket(id: string | null) {
  pilihId.value = id
  buka.value = true
}

// Export: every ticket the filters leave, or the one opened in the detail.
const eksporBuka = ref(false)
const eksporSatu = ref<BdTiket | null>(null)
const mencetak = ref(false)
function ekspor(t: BdTiket | null) {
  eksporSatu.value = t
  buka.value = false
  eksporBuka.value = true
}

async function tulis(aksi: () => Promise<unknown>, sukses: string): Promise<boolean> {
  try {
    await aksi()
    toast.add({ title: sukses, color: 'success' })
    await refresh()
    return true
  }
  catch (e) {
    if (!(await tanganiKonflik(e, refresh))) toast.add({ title: apiErrorMessage(e), color: 'error' })
    return false
  }
}
async function ubahStatus(t: BdTiket, st: StatusTiket) {
  if (t.status !== st) await tulis(() => ubahTiketBd(t, { status: st }), `Tiket dipindah ke ${st}`)
}
function geser(id: string, ke: string) {
  const t = semua.value.find(x => x.id === id)
  if (t) void ubahStatus(t, ke as StatusTiket)
}
async function hapus(t: BdTiket) {
  if (!await konfirm({ judul: 'Hapus tiket ini?', isi: `"${t.judul}" dan lampirannya dihapus permanen.` })) return
  if (await tulis(() => hapusTiketBd(t), 'Tiket dihapus')) buka.value = false
}
</script>

<template>
  <AppPage
    title="Tiket Sistem"
    description="Semua keluhan dan permintaan perubahan sistem dari tim."
    :cetak-isi-saja="mencetak"
  >
    <template #actions>
      <AppSeg
        v-model="tampil"
        :options="[{ value: 'kanban', label: 'Kanban' }, { value: 'daftar', label: 'Daftar' }]"
        size="sm"
      />
      <UButton
        v-if="semua.length"
        label="Ekspor"
        icon="i-lucide-download"
        color="neutral"
        variant="outline"
        @click="ekspor(null)"
      />
      <UButton
        label="Buat tiket"
        icon="i-lucide-plus"
        @click="bukaTiket(null)"
      />
    </template>

    <AppPanel v-if="error && !data">
      <p class="text-sm text-error">
        {{ apiErrorMessage(error) }}
      </p>
      <UButton
        label="Coba lagi"
        color="neutral"
        variant="outline"
        size="sm"
        class="mt-3"
        @click="refresh()"
      />
    </AppPanel>
    <div
      v-else-if="!data && status !== 'success'"
      class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      <USkeleton
        v-for="i in 4"
        :key="i"
        class="h-40 rounded-xl"
      />
    </div>
    <AppPanel v-else-if="!semua.length">
      <p class="py-6 text-center text-sm text-muted">
        <b class="block text-highlighted">Belum ada tiket</b>
        Ada yang tidak jalan atau perlu diubah di sistem? Tekan "Buat tiket".
      </p>
    </AppPanel>

    <div
      v-else
      :class="mencetak && 'print:hidden'"
    >
      <div class="mb-4 flex flex-wrap gap-2">
        <UInput
          v-model="q"
          type="search"
          icon="i-lucide-search"
          placeholder="Cari judul, isi, label, atau pelapor…"
          autocomplete="off"
          class="w-full sm:w-80"
        />
        <USelect
          v-model="pelapor"
          :items="pilihanPelapor"
          icon="i-lucide-user"
          aria-label="Filter pelapor"
          class="w-full sm:w-56"
        />
      </div>

      <AppKanban
        v-if="tampil === 'kanban'"
        :columns="kolom"
        :can-drag="admin"
        layout="scroll"
        empty-text="Tidak ada tiket"
        @move="geser($event.id, $event.to)"
      >
        <template #card="{ item, dragging, dragStart, dragEnd, swallowClick }">
          <!-- A reporter cannot move tickets; the card stays a normal, readable button for them. -->
          <div
            role="button"
            tabindex="0"
            :draggable="admin"
            class="rounded-lg border border-default bg-default p-3 shadow-panel hover:border-accented"
            :class="[dragging ? 'opacity-40' : '', admin ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer']"
            @dragstart="dragStart($event)"
            @dragend="dragEnd()"
            @click="swallowClick() || bukaTiket(item.id)"
            @keydown.enter="bukaTiket(item.id)"
          >
            <BdTiketLabel
              :label="item.label"
              class="mb-2"
            />
            <p class="break-words text-sm font-semibold text-highlighted">
              {{ item.judul }}
            </p>
            <p
              v-if="item.deskripsi"
              class="mt-1 line-clamp-2 break-words text-xs text-muted"
            >
              {{ item.deskripsi }}
            </p>
            <p class="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-muted">
              <span>{{ item.pelaporNama }}</span>
              <span>{{ waktuTiket(item.createdAt) }}</span>
              <span
                v-if="item.files.length"
                class="inline-flex items-center gap-0.5"
              ><UIcon
                name="i-lucide-paperclip"
                class="size-3.5"
              />{{ item.files.length }}</span>
            </p>
          </div>
        </template>
      </AppKanban>

      <AppPanel
        v-else
        flush
      >
        <ul class="divide-y divide-default">
          <li
            v-for="t in daftar"
            :key="t.id"
          >
            <button
              type="button"
              class="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-muted"
              @click="bukaTiket(t.id)"
            >
              <span class="min-w-0 flex-1">
                <span class="block break-words text-sm font-semibold text-highlighted">{{ t.judul }}</span>
                <BdTiketLabel
                  :label="t.label"
                  class="mt-1"
                />
                <span class="mt-0.5 block text-xs text-muted">
                  {{ t.pelaporNama }} · {{ waktuTiket(t.createdAt) }}{{ t.files.length ? ` · ${t.files.length} lampiran` : '' }}
                </span>
              </span>
              <AppStatus
                :color="WARNA_TIKET[t.status].warna"
                :icon="WARNA_TIKET[t.status].ikon"
                size="sm"
              >
                {{ t.status }}
              </AppStatus>
            </button>
          </li>
        </ul>
        <p
          v-if="!daftar.length"
          class="py-6 text-center text-sm text-muted"
        >
          Tidak ada tiket yang cocok dengan pencarian atau filter ini.
        </p>
      </AppPanel>
    </div>

    <BdTiketSheet
      v-model:open="buka"
      :tiket="pilih"
      :admin="admin"
      @berubah="refresh()"
      @status="ubahStatus"
      @hapus="hapus"
      @ekspor="ekspor"
    />
    <BdTiketEkspor
      v-model:open="eksporBuka"
      v-model:mencetak="mencetak"
      :tiket="eksporSatu ? [eksporSatu] : daftar"
      :satu="!!eksporSatu"
    />
  </AppPage>
</template>
