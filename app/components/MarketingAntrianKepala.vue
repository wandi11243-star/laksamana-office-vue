<!--
  A thin group line inside MarketingAntrianDaftar ("Terlambat · 3"), before the first row of each group on the page
  while the list shows every group (chip "Semua"). Hovering it tells what the group holds.
-->
<script setup lang="ts">
defineProps<{
  judul: string
  jumlah: number
  /** What the group holds, shown on hover. */
  ket?: string
}>()
</script>

<template>
  <li
    class="px-4 pt-3 lg:col-span-full pb-1.5 text-xs font-semibold text-muted lg:px-5"
    :title="ket"
  >
    {{ judul }} · <span class="num">{{ jumlah }}</span>
  </li>
</template>
