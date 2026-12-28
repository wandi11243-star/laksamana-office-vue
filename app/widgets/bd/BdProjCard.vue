<!--
  One card of the Projects kanban (old `projCard`, deploy/bd/index.html:1922-1932).
  Progress is COMPUTED from the project's tasks; the end date shows overdue in red.
-->
<script setup lang="ts">
import BdProjectGroup from '~/widgets/bd/BdProjectGroup.vue'
import type { BdPerson, BdProject, BdTask } from '~/composables/useBd'
import { inisial, pics, projProgress, projTasks, selesai, sisaHari } from '~/utils/bd-rumus'
import { IKON_HEALTH, LABEL_HEALTH, WARNA_HEALTH, divTone } from '~/utils/status-bd'
import { fTglP } from '~/utils/format'
import { warnaKategori } from '~/utils/kategori-warna'

const props = withDefaults(defineProps<{
  project: BdProject
  tasks: BdTask[]
  people: BdPerson[]
  tampilkanPindah?: boolean
  /** The archive write of this card is running. */
  mengarsip?: boolean
}>(), { tampilkanPindah: true })
const emit = defineEmits<{ buka: [], pindah: [], arsipkan: [] }>()

const pg = computed(() => projProgress(props.project, props.tasks))
const nt = computed(() => props.tasks.filter(t => t.project === props.project.id).length)
/** Every task is Done but the project still sits in the active list: offer the archive, never do it by itself (more tasks may follow). */
const siapArsip = computed(() => {
  const ts = projTasks(props.tasks, props.project.id)
  return props.tampilkanPindah && props.project.stage !== 'Done' && ts.length > 0 && ts.every(selesai)
})
const dl = computed(() => sisaHari(props.project.end))
const dpakai = computed(() => pics(props.project).map(id => props.people.find(p => p.id === id)).filter(Boolean) as BdPerson[])
</script>

<template>
  <div class="relative overflow-hidden rounded-panel border border-default bg-default p-3 shadow-panel">
    <span
      v-if="project.businessGroup?.trim()"
      aria-hidden="true"
      class="absolute inset-y-0 start-0 w-1 before:absolute before:inset-0 before:bg-current"
      :class="warnaKategori(project.businessGroup, project.businessGroupColor)"
    />
    <button
      type="button"
      class="w-full text-start"
      @click="emit('buka')"
    >
      <span class="block font-semibold leading-snug text-highlighted">{{ project.name }}</span>
      <span class="mt-1 flex flex-wrap items-center gap-1.5">
        <BdProjectGroup
          :nama="project.businessGroup"
          :warna="project.businessGroupColor"
        />
        <AppStatus
          size="sm"
          :color="divTone(project.div)"
        >{{ project.div }}</AppStatus>
        <AppStatus
          :color="WARNA_HEALTH[project.health] || 'success'"
          :icon="IKON_HEALTH[project.health]"
          size="sm"
        >{{ LABEL_HEALTH[project.health] || 'On track' }}</AppStatus>
      </span>
      <span class="mt-1 flex flex-wrap items-center gap-1.5">
        <span
          v-for="p in dpakai.slice(0, 3)"
          :key="p.id"
          class="flex size-5 items-center justify-center rounded-full border border-default bg-yellow-light text-[9px] font-bold text-yellow-dark"
        >{{ inisial(p.name) }}</span>
        <span
          v-if="nt"
          class="text-[11px] text-muted"
        >{{ nt }} task</span>
        <AppStatus
          size="sm"
          :color="dl < 0 ? 'error' : 'neutral'"
        >{{ dl < 0 ? `${Math.abs(dl)}h lewat` : fTglP(project.end) }}</AppStatus>
      </span>
      <span class="mt-2 flex items-center gap-2">
        <span class="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
          <span
            class="block h-full rounded-full"
            :class="pg >= 100 ? 'bg-success' : 'bar-emas'"
            :style="{ width: `${pg}%` }"
          />
        </span>
        <span class="text-xs font-semibold text-muted num">{{ pg }}%</span>
      </span>
    </button>
    <div
      v-if="siapArsip"
      class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-panel bg-success/10 px-2.5 py-1.5"
    >
      <span class="text-xs font-semibold text-success">Semua task selesai</span>
      <UButton
        label="Arsipkan"
        icon="i-lucide-archive"
        color="success"
        variant="outline"
        size="xs"
        :loading="mengarsip"
        :disabled="mengarsip"
        @click="emit('arsipkan')"
      />
    </div>
    <UButton
      v-if="tampilkanPindah"
      label="Pindah stage"
      icon="i-lucide-arrow-right-left"
      color="neutral"
      variant="ghost"
      size="xs"
      class="mt-1"
      @click="emit('pindah')"
    />
  </div>
</template>
