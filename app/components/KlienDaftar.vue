<!--
  A list of clients with the reason each one is there: name (company on top, like the client table), the lines
  under it, a figure on the right, and buttons from the page. With `bisaPilih` each row has a tick box. Long
  lists show a first part and a "Tampilkan lagi" button. A row may carry the client's level and activity tags
  (`tanda`, from the page's one useTandaKlienMkt()): they show under the name (28 Dec 2026, the user: show the levels
  in every list of clients).
  From lg up the rows share one grid (each row a subgrid, like MarketingAntrianDaftar): tick box and name, as wide as
  the widest name (at most 48rem), then the figure, then the buttons, then the empty rest. The figure and buttons sit
  in one column right after the names instead of at the far right of a wide panel (28 Dec 2026, the owner: buttons
  closer to the text, the rows "masih memanjang"). On a phone they wrap under the name as before.
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import { judulKlienMkt } from '~/utils/marketing-siaran'
import type { TandaKlienMkt } from '~/utils/marketing-tingkat'

export interface BarisKlien {
  c: ClientMkt
  /** Lines under the name. */
  ket?: string[]
  /** A figure on the right, with a small line under it. */
  angka?: string
  angkaKet?: string
  /** The client's level and activity tags (Loyal, VIP, Aktif…), shown under the name. */
  tanda?: TandaKlienMkt[]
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
    <ul class="divide-y divide-default lg:grid lg:grid-cols-[minmax(0,max-content)_auto_auto_1fr] lg:gap-x-8">
      <li
        v-for="b in baris.slice(0, tampil)"
        :key="b.c.id"
        class="flex flex-wrap items-start gap-x-3 gap-y-2 py-3 lg:col-span-full lg:grid lg:grid-cols-subgrid"
      >
        <!--
          Tick box and name are one cell, so the name column stays the first one with or without the box. Its basis
          counts the box (16px + 12px gap) so the figure wraps on a phone exactly where it did before.
        -->
        <div
          class="flex min-w-0 flex-1 items-start gap-3 lg:max-w-3xl"
          :class="bisaPilih ? 'basis-55' : 'basis-48'"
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
            class="min-w-0 flex-1 text-left"
            @click="emit('lihat', b.c.id)"
          >
            <b class="block break-words text-highlighted">{{ judulKlienMkt(b.c) }}</b>
            <span
              v-if="orang(b.c)"
              class="block text-sm break-words text-muted"
            >{{ orang(b.c) }}</span>
            <KlienTanda
              v-if="b.tanda"
              :tanda="b.tanda"
              class="my-0.5"
            />
            <span
              v-for="k in b.ket"
              :key="k"
              class="block text-xs break-words text-muted"
            >{{ k }}</span>
          </button>
        </div>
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
        <!-- Column 3 even when the row has no figure, so the buttons stay in one column. -->
        <span
          v-if="$slots.aksi"
          class="flex flex-wrap gap-2 lg:col-start-3"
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
