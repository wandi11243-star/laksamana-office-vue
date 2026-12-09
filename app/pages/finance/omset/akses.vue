<!--
  Finance › Omset › Kelola Akses Kru (old `viewAkses`, deploy/finance/omset/index.html:4295-4372).
  Read-only: holders come from the Office; grant/revoke stays there. Unlike
  Cashier, this panel HAS a level column: module admins get the full menu
  (Operasional + Sistem), everyone else sees Operasional only.
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { ModulMember } from '~/composables/useRoster'

definePageMeta({ access: ['kompas'] })

const me = useMe()
const { data: anggota, status, error, refresh } = useModulMembers('kompas')

const baris = computed(() => [...anggota.value].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''))))
const jumlahAdmin = computed(() => baris.value.filter(m => m.isModuleAdmin).length)
const saya = (m: ModulMember) => !!me.value?.name && String(m.name || '').toLowerCase() === me.value.name.toLowerCase()
const inisial = (n: string) => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase()

const kolom: TableColumn<ModulMember>[] = [
  { accessorKey: 'name', header: 'Nama' },
  { accessorKey: 'keterangan', header: 'Tim / Keterangan' },
  { accessorKey: 'active', header: 'Status' },
  { accessorKey: 'isModuleAdmin', header: 'Level Tampilan' },
]
</script>

<template>
  <AppPage
    title="Kelola akses kru"
    description="Siapa saja yang bisa membuka modul Kompas."
  >
    <template #actions>
      <UButton
        label="Refresh"
        icon="i-lucide-refresh-cw"
        color="neutral"
        variant="outline"
        :loading="status === 'pending'"
        @click="refresh()"
      />
    </template>

    <UAlert
      color="info"
      variant="subtle"
      icon="i-lucide-key-round"
      title="Dua level tampilan."
      description="Operasional hanya melihat grup menu Operasional (Input Omset, Report Daily, Compliment, Breakdown) — cocok untuk kasir. Super Admin melihat semuanya: Operasional, Dashboard, Performa, dan Sistem. Levelnya mengikuti status admin modul di Office: kru yang dijadikan admin Kompas (atau admin global) otomatis Super Admin, selain itu Operasional."
    />

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="`Gagal memuat: ${apiErrorMessage(error)}`"
    />

    <template v-else>
      <AppPanel
        title="Pemegang akses modul Kompas"
        icon="i-lucide-users"
        :count="baris.length"
        description="Ditarik dari database Office. Menambah/menghapus akses dan menaikkan level dilakukan di Kelola Akses milik Office, bukan di sini."
        flush
      >
        <div
          v-if="status === 'pending' && !baris.length"
          class="space-y-2 p-6"
        >
          <!-- Loading rows mirror the access table below. -->
          <USkeleton
            v-for="i in 5"
            :key="i"
            class="h-10 w-full"
          />
          <p class="pt-2 text-center text-sm text-muted">
            Memuat daftar akses dari Office…
          </p>
        </div>
        <div
          v-else-if="!baris.length"
          class="p-6 text-center text-sm text-muted"
        >
          Belum ada kru dengan akses modul Kompas. Beri akses lewat Kelola Akses di Office.
        </div>
        <template v-else>
          <AppTabel
            class="hidden lg:block"
            :data="baris"
            :columns="kolom"
          >
            <template #name-cell="{ row }">
              <span class="flex items-center gap-2.5">
                <span class="flex size-7 flex-none items-center justify-center rounded-md bg-primary-100 text-[11px] font-bold text-primary-800">{{ inisial(row.original.name) }}</span>
                <b class="text-highlighted">{{ row.original.name || '(tanpa nama)' }}</b>
                <AppStatus
                  v-if="saya(row.original)"
                  color="info"
                  size="sm"
                >kamu</AppStatus>
              </span>
            </template>
            <template #keterangan-cell="{ row }">
              <span class="text-muted">{{ row.original.keterangan || '—' }}</span>
            </template>
            <template #active-cell="{ row }">
              <AppStatus
                v-if="row.original.active === false"
                color="warning"
                size="sm"
              >
                nonaktif
              </AppStatus>
              <span
                v-else
                class="text-sm text-muted"
              >—</span>
            </template>
            <template #isModuleAdmin-cell="{ row }">
              <AppStatus
                v-if="row.original.isModuleAdmin"
                color="success"
                icon="i-lucide-shield-check"
                size="sm"
              >
                Super Admin — semua menu
              </AppStatus>
              <AppStatus
                v-else
                color="info"
                size="sm"
              >
                Operasional saja
              </AppStatus>
            </template>
          </AppTabel>

          <div class="divide-y divide-default lg:hidden">
            <div
              v-for="m in baris"
              :key="m.id"
              class="flex items-start gap-3 p-4"
            >
              <span class="flex size-8 flex-none items-center justify-center rounded-md bg-primary-100 text-xs font-bold text-primary-800">{{ inisial(m.name) }}</span>
              <div class="min-w-0 flex-1">
                <b class="block text-highlighted">{{ m.name || '(tanpa nama)' }}</b>
                <span class="block text-xs text-muted">{{ m.keterangan || '—' }}</span>
                <div class="mt-1.5 flex flex-wrap gap-1.5">
                  <AppStatus
                    v-if="m.active === false"
                    color="warning"
                    size="sm"
                  >
                    nonaktif
                  </AppStatus>
                  <AppStatus
                    :color="m.isModuleAdmin ? 'success' : 'info'"
                    size="sm"
                  >
                    {{ m.isModuleAdmin ? 'Super Admin — semua menu' : 'Operasional saja' }}
                  </AppStatus>
                  <AppStatus
                    v-if="saya(m)"
                    color="info"
                    size="sm"
                  >
                    kamu
                  </AppStatus>
                </div>
              </div>
            </div>
          </div>
        </template>
      </AppPanel>
      <p class="text-xs text-muted">
        {{ baris.length }} kru memegang akses Kompas · {{ jumlahAdmin }} di antaranya Super Admin.
      </p>
    </template>
  </AppPage>
</template>
