<!--
  The old pager row (deploy/finance/kas .pager): "Menampilkan 1–25 dari 304 baris",
  numbered pages, and "Per halaman 25 · 50 · 100". The parent slices its own rows:

    const hal = ref(1), per = ref(25)
    const rows = computed(() => list.value.slice((hal.value - 1) * per.value, hal.value * per.value))
    <AppPager v-model:page="hal" v-model:per="per" :total="list.length" />

  Hidden when everything fits on one page of the smallest size.
-->
<script setup lang="ts">
const props = withDefaults(defineProps<{ total: number, sizes?: number[], satuan?: string }>(), { sizes: () => [25, 50, 100], satuan: 'baris' })
const page = defineModel<number>('page', { default: 1 })
const per = defineModel<number>('per', { default: 25 })

const halMaks = computed(() => Math.max(1, Math.ceil(props.total / per.value)))
watch([halMaks, per], () => {
  if (page.value > halMaks.value) page.value = halMaks.value
})
const mulai = computed(() => (props.total ? (page.value - 1) * per.value + 1 : 0))
const akhir = computed(() => Math.min(page.value * per.value, props.total))
</script>

<template>
  <!-- A clear bar under the list (owner, Dec 2026: the old tiny row went unnoticed). -->
  <nav
    v-if="total > (sizes[0] ?? 25)"
    aria-label="Halaman tabel"
    class="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-field bg-muted px-3 py-2 text-sm text-toned"
  >
    <span>Menampilkan <b class="text-highlighted num">{{ mulai }}–{{ akhir }}</b> dari <b class="text-highlighted num">{{ total }}</b> {{ satuan }}</span>
    <div class="flex flex-wrap items-center gap-3">
      <UPagination
        v-if="halMaks > 1"
        v-model:page="page"
        :total="total"
        :items-per-page="per"
        size="sm"
        :sibling-count="1"
        show-edges
      />
      <label class="flex items-center gap-2">
        <span class="text-muted">Per halaman</span>
        <USelect
          :model-value="per"
          :items="sizes"
          size="sm"
          class="w-20"
          @update:model-value="(n: number) => { per = n; page = 1 }"
        />
      </label>
    </div>
  </nav>
</template>
