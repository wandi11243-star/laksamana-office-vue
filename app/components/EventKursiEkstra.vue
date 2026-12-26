<!--
  Extra chairs that are not drawn on the plan (one more at a full table): how
  many, at which table, a number or note, the class, and the price per person;
  0 = free.
-->
<script setup lang="ts">
import { isiEkstra } from '~/utils/event-denah'
import type { EkstraIsian, KelasDenah, daftarMeja } from '~/utils/event-denah'

const isian = defineModel<EkstraIsian>({ required: true })
const props = defineProps<{ kelas: KelasDenah[], meja: ReturnType<typeof daftarMeja>, gratis?: boolean }>()
const jumlah = computed(() => isiEkstra(isian.value, props.kelas, props.gratis)?.qty ?? 0)
const pilihan = computed(() => props.kelas.find(c => c.id === isian.value.kelas) ?? props.kelas[0])
/** an extra chair usually costs what its table costs */
function pilihMeja(v: string) {
  isian.value.meja = v
  isian.value.kelas = props.meja.find(m => m.value === v)?.kelas || isian.value.kelas
}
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
      <UFormField label="Di meja">
        <USelectMenu
          :model-value="isian.meja || undefined"
          :items="meja"
          value-key="value"
          placeholder="Pilih meja"
          :search-input="{ placeholder: 'Cari meja' }"
          class="w-full"
          @update:model-value="pilihMeja(String($event))"
        />
      </UFormField>
      <UFormField
        label="Catatan"
        :required="!isian.meja"
        :help="isian.meja ? 'Boleh dikosongkan.' : undefined"
      >
        <UInput
          v-model="isian.note"
          maxlength="60"
          placeholder="Misalnya nomor kursi 88A"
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
