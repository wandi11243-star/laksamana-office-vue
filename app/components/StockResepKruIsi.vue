<!--
  One recipe of Stock › Resep: yield, note, and its lines with quantities.
  A line made from another recipe opens it (emit `masuk`). No price exists in
  the data this receives (GET /stock/hpp/resep-kru).
-->
<script setup lang="ts">
import type { BarisResepKru, ResepKru } from '~/composables/useStock'

const props = defineProps<{
  resep: ResepKru
  /** The recipes walked through, the open one last. */
  jejak: ResepKru[]
  subResep: (b: BarisResepKru) => ResepKru | null
  takaran: (v: unknown) => string
  hasil: (r: ResepKru) => string
  /** The sheet already shows the name in its own title. */
  tanpaJudul?: boolean
}>()
defineEmits<{ masuk: [b: BarisResepKru], kembali: [] }>()

const baris = computed(() => props.resep.bahan)
const nBahan = computed(() => baris.value.filter(b => b.nama).length)
</script>

<template>
  <div>
    <UButton
      v-if="jejak.length > 1"
      icon="i-lucide-arrow-left"
      color="neutral"
      variant="ghost"
      size="sm"
      class="-ml-2 mb-2"
      :label="`Kembali ke ${jejak[jejak.length - 2]?.nama}`"
      @click="$emit('kembali')"
    />
    <template v-if="!tanpaJudul">
      <h2 class="text-xl font-bold text-highlighted">
        {{ resep.nama }}
      </h2>
      <p class="text-sm text-muted">
        {{ resep.seksi || 'Tanpa seksi' }}
      </p>
    </template>
    <div class="mt-2 flex flex-wrap gap-2 text-sm">
      <AppStatus
        :color="resep.jenis === 'drink' ? 'info' : 'warning'"
        :icon="resep.jenis === 'drink' ? 'i-lucide-cup-soda' : 'i-lucide-utensils'"
        size="sm"
      >
        {{ resep.jenis === 'drink' ? 'Minuman' : 'Makanan' }} · {{ resep.tipe === 'base' ? 'Base & prep' : 'Menu jadi' }}
      </AppStatus>
      <span
        v-if="hasil(resep)"
        class="text-muted"
      >Resep ini menghasilkan <b class="num text-highlighted">{{ hasil(resep) }}</b></span>
    </div>
    <p
      v-if="resep.catatan"
      class="mt-3 rounded-xl bg-muted p-3 text-sm whitespace-pre-line"
    >
      {{ resep.catatan }}
    </p>

    <p
      v-if="!nBahan && !baris.length"
      class="py-8 text-center text-sm text-muted"
    >
      Resepnya belum diisi di HPP.
    </p>
    <table
      v-else
      class="mt-4 w-full text-sm"
    >
      <thead class="text-left text-[11px] font-bold tracking-wide text-muted uppercase">
        <tr class="border-b border-default">
          <th class="py-2 pr-3">
            Bahan ({{ nBahan }})
          </th>
          <th class="py-2 text-right">
            Takaran
          </th>
        </tr>
      </thead>
      <tbody class="divide-y divide-default">
        <tr
          v-for="(b, i) in baris"
          :key="i"
        >
          <td
            v-if="!b.nama"
            colspan="2"
            class="py-2 text-muted italic"
          >
            {{ b.catatan }}
          </td>
          <template v-else>
            <td class="py-2 pr-3">
              <button
                v-if="subResep(b)"
                type="button"
                class="text-left font-medium text-primary hover:underline"
                @click="$emit('masuk', b)"
              >
                {{ b.nama }}
                <span class="ml-1 rounded-full bg-gold-soft px-1.5 py-0.5 text-[10px] font-bold text-gold-deep uppercase">base</span>
              </button>
              <span
                v-else
                class="font-medium text-highlighted"
              >{{ b.nama }}</span>
              <span
                v-if="b.catatan"
                class="block text-xs text-muted"
              >{{ b.catatan }}</span>
            </td>
            <td class="num py-2 text-right whitespace-nowrap">
              {{ takaran(b.qty) }} {{ b.satuan }}
            </td>
          </template>
        </tr>
      </tbody>
    </table>
  </div>
</template>
