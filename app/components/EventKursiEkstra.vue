<!--
  Extra chairs that are not drawn on the plan (one more at a full table): how
  many, a note saying where, the class, and the price per person; 0 = free.
-->
<script setup lang="ts">
import { isiEkstra } from '~/utils/event-denah'
import type { EkstraIsian, KelasDenah } from '~/utils/event-denah'

const isian = defineModel<EkstraIsian>({ required: true })
const props = defineProps<{ kelas: KelasDenah[], gratis?: boolean }>()
const jumlah = computed(() => isiEkstra(isian.value, props.kelas, props.gratis)?.qty ?? 0)
const pilihan = computed(() => props.kelas.find(c => c.id === isian.value.kelas) ?? props.kelas[0])
</script>

<template>
  <div class="grid gap-3 rounded-panel border border-default p-3">
    <p class="text-sm font-semibold text-highlighted">
      Kursi ekstra <span class="font-normal text-muted">(tidak digambar di denah)</span>
    </p>
    <UFormField label="Jumlah orang">
      <UInput
        v-model="isian.qty"
        type="number"
        inputmode="numeric"
        min="0"
        max="100"
        placeholder="0"
        class="w-full"
      />
    </UFormField>
    <template v-if="jumlah">
      <UFormField
        label="Catatan"
        required
      >
        <UInput
          v-model="isian.note"
          maxlength="60"
          placeholder="Misalnya 88A, meja 34"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Kelas">
        <USelect
          :model-value="pilihan?.id"
          :items="kelas.map(c => ({ value: c.id, label: c.name }))"
          class="w-full"
          @update:model-value="isian.kelas = String($event)"
        />
      </UFormField>
      <UFormField
        v-if="!gratis"
        label="Harga per tiket"
        help="Isi 0 kalau free."
      >
        <AppNominal
          :model-value="isian.harga ?? String(pilihan?.price ?? 0)"
          class="w-full"
          @update:model-value="isian.harga = String($event)"
        />
      </UFormField>
    </template>
  </div>
</template>
