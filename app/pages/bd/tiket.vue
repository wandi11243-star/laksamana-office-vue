<!--
  Task Management › Tiket Sistem (owner request, Dec 2026): complaints and
  change requests about the system, with attachments. The API decides who sees
  what: a reporter gets only their own tickets, a Task Management admin all of
  them. Only an admin moves a ticket, by dragging the card or in its detail.
-->
<script setup lang="ts">
import type { BdTiket, StatusTiket } from '~/composables/useBd'
import { STATUS_TIKET, hapusTiketBd, ubahTiketBd, useTiketBd } from '~/composables/useBd'
import { WARNA_TIKET, waktuTiket } from '~/utils/bd-tiket'
import { tanganiKonflik } from '~/utils/versi'
import BdTiketSheet from '~/widgets/bd/BdTiketSheet.vue'

definePageMeta({ access: ['bd'] })

const toast = useToast()
const { data, status, error, refresh } = useTiketBd()
const tampil = useState<'kanban' | 'daftar'>('bd-tiket-tampil', () => 'kanban')
const q = ref('')

const semua = computed(() => data.value?.data ?? [])
const admin = computed(() => data.value?.meta.admin === true)
const daftar = computed(() => {
  const k = q.value.trim().toLowerCase()
  return k ? semua.value.filter(t => [t.judul, t.deskripsi, t.pelaporNama].join(' ').toLowerCase().includes(k)) : semua.value
})
const kolom = computed(() => STATUS_TIKET.map(st => ({ id: st, title: st, items: daftar.value.filter(t => t.status === st) })))

const buka = ref(false)
const pilihId = ref<string | null>(null)
const pilih = computed(() => semua.value.find(t => t.id === pilihId.value) ?? null)
function bukaTiket(id: string | null) {
  pilihId.value = id
  buka.value = true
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
    :description="admin ? 'Semua keluhan dan permintaan perubahan sistem dari tim.' : 'Laporkan keluhan atau permintaan perubahan sistem. Di sini hanya tampil tiket milikmu.'"
  >
    <template #actions>
      <AppSeg
        v-model="tampil"
        :options="[{ value: 'kanban', label: 'Kanban' }, { value: 'daftar', label: 'Daftar' }]"
        size="sm"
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

    <template v-else>
      <UInput
        v-model="q"
        type="search"
        icon="i-lucide-search"
        :placeholder="admin ? 'Cari judul, isi, atau pelapor…' : 'Cari judul atau isi…'"
        autocomplete="off"
        class="mb-4 w-full sm:max-w-xs"
      />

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
              <span v-if="admin">{{ item.pelaporNama }}</span>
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
                <span class="mt-0.5 block text-xs text-muted">
                  {{ admin ? `${t.pelaporNama} · ` : '' }}{{ waktuTiket(t.createdAt) }}{{ t.files.length ? ` · ${t.files.length} lampiran` : '' }}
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
          Tidak ada tiket yang cocok dengan pencarian ini.
        </p>
      </AppPanel>
    </template>

    <BdTiketSheet
      v-model:open="buka"
      :tiket="pilih"
      :admin="admin"
      @berubah="refresh()"
      @status="ubahStatus"
      @hapus="hapus"
    />
  </AppPage>
</template>
