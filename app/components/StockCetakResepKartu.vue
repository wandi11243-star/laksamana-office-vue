<!--
  One recipe card of the printed sheet: name + yield on the gold row, then
  Bahan · Qty · Satuan (· P/1 · Total), then the cost lines. Font size comes
  from `.lembar-resep` (11pt).
-->
<script setup lang="ts">
import type { KartuResep } from '~/utils/cetak-resep'

defineProps<{
  kartu: KartuResep
  harga: boolean
}>()
</script>

<template>
  <table
    class="kartu-resep w-full table-fixed border-collapse"
    data-no-urut
  >
    <colgroup>
      <col>
      <col class="w-[2.9em]">
      <col class="w-[3.5em]">
      <template v-if="harga">
        <col class="w-[3.9em]">
        <col class="w-[4.6em]">
      </template>
    </colgroup>
    <thead>
      <tr class="bg-gold-soft">
        <td class="text-left">
          <span class="block font-bold">{{ kartu.nama }}</span>
        </td>
        <td class="text-right font-bold text-gold-deep">
          {{ kartu.yieldQty }}
        </td>
        <td class="text-left font-bold text-gold-deep">
          {{ kartu.yieldUnit }}
        </td>
        <template v-if="harga">
          <td class="text-right font-semibold">
            P/1 (Rp)
          </td>
          <td class="text-right font-semibold">
            Total (Rp)
          </td>
        </template>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="(b, i) in kartu.baris"
        :key="i"
      >
        <td
          v-if="b.catatan"
          :colspan="harga ? 5 : 3"
          class="italic text-ink-700"
        >
          {{ b.nama }}
        </td>
        <template v-else>
          <td class="break-words">
            {{ b.nama }}
          </td>
          <td class="text-right tabular-nums">
            {{ b.qty }}
          </td>
          <td>{{ b.satuan }}</td>
          <template v-if="harga">
            <td class="text-right tabular-nums">
              {{ b.p1 }}
            </td>
            <td class="text-right tabular-nums">
              {{ b.total }}
            </td>
          </template>
        </template>
      </tr>
      <tr v-if="!kartu.baris.length">
        <td
          :colspan="harga ? 5 : 3"
          class="italic text-ink-700"
        >
          Belum ada bahan.
        </td>
      </tr>
    </tbody>
    <tfoot v-if="harga">
      <template v-if="kartu.spare">
        <tr>
          <td
            colspan="4"
            class="text-right font-normal"
          >
            Modal bahan
          </td>
          <td class="text-right tabular-nums">
            {{ kartu.modalBahan }}
          </td>
        </tr>
        <tr>
          <td
            colspan="4"
            class="text-right font-normal"
          >
            Spare {{ kartu.spare }}
          </td>
          <td class="text-right tabular-nums">
            {{ kartu.spareRp }}
          </td>
        </tr>
      </template>
      <tr>
        <td
          colspan="4"
          class="text-center font-bold"
        >
          TOTAL
        </td>
        <td class="text-right font-bold text-gold-deep tabular-nums">
          {{ kartu.total }}
        </td>
      </tr>
      <tr>
        <td
          colspan="4"
          class="text-right font-normal"
        >
          Modal per {{ kartu.yieldUnit || 'unit' }}
        </td>
        <td class="text-right tabular-nums">
          {{ kartu.perUnit }}
        </td>
      </tr>
    </tfoot>
  </table>
  <p
    v-if="kartu.kurang && harga"
    class="mt-1 px-0.5 text-[0.8em] text-error"
  >
    Ada bahan tanpa harga (?) — modal belum lengkap.
  </p>
  <p
    v-if="kartu.catatan"
    class="mt-1 px-0.5 text-[0.85em] text-ink-700"
  >
    <b>Catatan:</b> {{ kartu.catatan }}
  </p>
</template>

<style>
.kartu-resep td {
  border: 1px solid var(--color-ink-500);
  padding: 3px 5px;
  vertical-align: top;
}
</style>
