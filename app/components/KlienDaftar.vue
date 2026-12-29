<!--
  A list of clients with the reason each one is there: name (company on top, like the client table), the lines
  under it, a figure on the right, and buttons from the page. With `bisaPilih` each row has a tick box. Long
  lists show a first part and a "Tampilkan lagi" button.
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import { judulKlienMkt } from '~/utils/marketing-siaran'

export interface BarisKlien {
  c: ClientMkt
  /** Lines under the name. */
  ket?: string[]
  /** A figure on the right, with a small line under it. */
  angka?: string
  angkaKet?: string
}

const props = defineProps<{ baris: BarisKlien[], bisaPilih?: boolean, kosong?: string }>()
const pilih = defineModel<Set<string>>('pilih', { default: () => new Set<string>() })
const emit = defineEmits<{ lihat: [id: string] }>()

const LANGKAH = 25
const tampil = ref(LANGKAH)
// Another list (another package or category) starts from the top again.
watch(() => props.baris.map(b => b.c.id).join(), () => (tampil.value = LANGKAH))

function ubah(id: string, ya: boolean) {
  const s = new Set(pilih.value)
  if (ya) s.add(id)
  else s.delete(id)
  pilih.value = s
}
const orang = (c: ClientMkt) => (judulKlienMkt(c) === c.nama ? '' : c.nama)
</script>

<template>
  <p
    v-if="!baris.length"
    class="text-sm text-muted"
  >
    {{ kosong || 'Tidak ada klien.' }}
  </p>
  <template v-else>
    <ul class="divide-y divide-default">
      <li
        v-for="b in baris.slice(0, tampil)"
        :key="b.c.id"
        class="flex flex-wrap items-start gap-x-3 gap-y-2 py-3"
      >
        <UCheckbox
          v-if="bisaPilih"
          :model-value="pilih.has(b.c.id)"
          :aria-label="`Pilih ${judulKlienMkt(b.c)}`"
          class="mt-0.5"
          @update:model-value="ubah(b.c.id, $event === true)"
        />
        <button
          type="button"
          class="min-w-0 flex-1 basis-48 text-left"
          @click="emit('lihat', b.c.id)"
        >
          <b class="block break-words text-highlighted">{{ judulKlienMkt(b.c) }}</b>
          <span
            v-if="orang(b.c)"
            class="block text-sm break-words text-muted"
          >{{ orang(b.c) }}</span>
          <span
            v-for="k in b.ket"
            :key="k"
            class="block text-xs break-words text-muted"
          >{{ k }}</span>
        </button>
        <span
          v-if="b.angka"
          class="text-right"
        >
          <span class="num block text-sm font-semibold text-highlighted">{{ b.angka }}</span>
          <span
            v-if="b.angkaKet"
            class="block text-xs text-muted"
          >{{ b.angkaKet }}</span>
        </span>
        <span
          v-if="$slots.aksi"
          class="flex flex-wrap gap-2"
        >
          <slot
            name="aksi"
            :baris="b"
          />
        </span>
      </li>
    </ul>
    <UButton
      v-if="baris.length > tampil"
      :label="`Tampilkan lagi (${baris.length - tampil})`"
      color="neutral"
      variant="outline"
      class="mt-3"
      @click="tampil += LANGKAH"
    />
  </template>
</template>
