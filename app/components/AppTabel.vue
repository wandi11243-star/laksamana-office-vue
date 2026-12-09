<!--
  Every table of the Office (owner, Dec 2026: "semua tabel pakai pagination,
  jangan satu-satu"). A drop-in for <UTable>: same props, events and slots,
  plus paging. A list longer than one page is drawn one page at a time (25 rows,
  50 / 100 to choose) with <AppPager> under it, and a column sort orders the
  WHOLE list before slicing (useUrutTabel), not just the visible page.

    <AppTabel :columns="kolom" :data="rows">…cell slots…</AppTabel>

  `:halaman="false"` for a table its page already pages (server paging or its
  own <AppPager>); it then behaves exactly like <UTable>.
-->
<script setup lang="ts" generic="T">
defineOptions({ inheritAttrs: false })
// Cell slots pass straight through to UTable; `row.original` keeps the row type of `data`.
/* eslint-disable @typescript-eslint/no-explicit-any */
defineSlots<Record<string, (p: { row: { original: T, index: number, [k: string]: any }, [k: string]: any }) => any>>()
/** UTable's slot props, typed as this component's slots. */
const lewat = (d: unknown) => (d ?? {}) as { row: { original: T, index: number, [k: string]: any }, [k: string]: any }
/* eslint-enable @typescript-eslint/no-explicit-any */

const props = withDefaults(defineProps<{
  data?: readonly T[] | null
  columns?: readonly object[]
  /** false = no paging here (the page pages itself). */
  halaman?: boolean
  per?: number
  satuan?: string
}>(), { data: undefined, columns: undefined, halaman: true, per: 25, satuan: 'baris' })

const daftar = computed(() => (props.data ?? []) as unknown as object[])
const hal = ref(1)
const per = ref(props.per)
const urut = useUrutTabel<object>(() => (props.columns ?? []) as object[])
watch(urut.versi, () => {
  hal.value = 1
})
const aktif = computed(() => props.halaman && daftar.value.length > per.value)
const terurut = computed(() => (aktif.value ? urut.terapkan(daftar.value) : daftar.value))
const rows = computed(() => (aktif.value
  ? terurut.value.slice((hal.value - 1) * per.value, hal.value * per.value)
  : (props.data ?? undefined)))
watch(() => daftar.value.length, (n) => {
  if ((hal.value - 1) * per.value >= n) hal.value = 1
})
/** "hidden lg:block" on the table (phone shows cards) hides the pager with it. */
const attrs = useAttrs()
const kelasTampil = computed(() => String(attrs.class ?? '').split(/\s+/)
  .filter(c => c === 'hidden' || /^(?:sm|md|lg|xl|2xl):(?:hidden|block|flex|grid|table)$/.test(c))
  .map(c => (c.endsWith(':block') || c.endsWith(':table') || c.endsWith(':grid') ? c.replace(/:(?:block|table|grid)$/, ':flex') : c))
  .join(' '))
// Paged: the whole list is sorted here; otherwise the sort plugin sorts the rows it sees.
function tangkap(e: Event) {
  if (aktif.value) urut.tangkap(e)
}
</script>

<template>
  <div
    class="contents"
    @urut-kolom="tangkap"
  >
    <UTable
      v-bind="$attrs"
      :columns="columns as never"
      :data="rows as never"
    >
      <template
        v-for="(_, nama) in $slots"
        #[nama]="slotData"
      >
        <slot
          :name="nama"
          v-bind="lewat(slotData)"
        />
      </template>
    </UTable>
    <AppPager
      v-if="aktif"
      v-model:page="hal"
      v-model:per="per"
      :total="daftar.length"
      :satuan="satuan"
      :class="kelasTampil"
    />
  </div>
</template>
