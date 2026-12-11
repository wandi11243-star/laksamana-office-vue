<!--
  One page of the printed recipe sheet: the letterhead on page 1, then the group
  bars and cards at the positions StockCetakResep worked out. A page holding a
  card taller than A4 (`panjang`) flows normally so the browser may break it.
-->
<script setup lang="ts">
import type { HalamanCetak, KartuResep } from '~/utils/cetak-resep'

const props = defineProps<{
  halaman: HalamanCetak
  nomor: number
  kartu: Map<string, KartuResep>
  harga: boolean
  judul: string
  dicetak: string
  oleh?: string
  tinggi: number
  /** Only the letterhead (measuring copy). */
  hanyaKepala?: boolean
}>()

const posisi = (x: number, y: number, w: number) => (props.halaman.panjang ? undefined : { left: `${x}px`, top: `${y}px`, width: `${w}px` })
</script>

<template>
  <header
    v-if="nomor === 0"
    class="flex items-end justify-between gap-3 border-b-2 border-gold pb-2"
  >
    <div class="min-w-0">
      <h2 class="normal-case font-display text-[1.45em] font-bold leading-tight">
        {{ judul || 'Resep' }}
      </h2>
      <p class="text-[0.8em] text-ink-700">
        Laksamana Muda · HPP &amp; Resep · dicetak {{ dicetak }}{{ oleh ? ` oleh ${oleh}` : '' }}
      </p>
    </div>
  </header>
  <template v-if="!hanyaKepala">
    <div
      v-for="it in halaman.isi"
      :key="it.id"
      :class="halaman.panjang ? 'mt-2' : 'absolute'"
      :style="posisi(it.x, it.y, it.w)"
    >
      <StockCetakResepGrup
        v-if="it.jenis === 'grup'"
        :label="it.label ?? ''"
      />
      <StockCetakResepKartu
        v-else-if="kartu.get(it.id)"
        :kartu="kartu.get(it.id)!"
        :harga="harga"
      />
    </div>
  </template>
</template>
