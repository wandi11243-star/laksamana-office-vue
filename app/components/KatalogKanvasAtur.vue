<!--
  Settings of the selected element in the Katalog design editor: text
  (content, font, size, colour, style, alignment, spacing), picture (replace,
  fit), shape (fill, corners) and, for every element, border, transparency,
  rotation, layer order, centring, duplicate and delete. Edits the element
  object in place; the editor records them in its undo history.
-->
<script setup lang="ts">
import type { ElemenKanvas, RataKanvas } from '~/utils/katalog-kanvas'
import { FONT_KANVAS } from '~/utils/katalog-kanvas'

const e = defineModel<ElemenKanvas>('e', { required: true })
const emit = defineEmits<{ hapus: [], duplikat: [], lapisan: [arah: 'depan' | 'belakang' | 'maju' | 'mundur'], tengah: [sumbu: 'x' | 'y'], ganti: [], edit: [] }>()

const NAMA: Record<string, string> = { teks: 'Teks', gambar: 'Gambar', kotak: 'Kotak', lingkaran: 'Lingkaran', garis: 'Garis' }
const RATA: { v: RataKanvas, i: string, l: string }[] = [
  { v: 'left', i: 'i-lucide-align-left', l: 'Rata kiri' },
  { v: 'center', i: 'i-lucide-align-center', l: 'Tengah' },
  { v: 'right', i: 'i-lucide-align-right', l: 'Rata kanan' },
]
const opsiFont = FONT_KANVAS.map(f => ({ value: f.value, label: f.label }))

const opa = computed({
  get: () => Math.round((e.value.opa ?? 1) * 100),
  set: (v: number) => {
    e.value.opa = v >= 100 ? undefined : v / 100
  },
})
const angka = (v: unknown, min: number, max: number) => Math.min(max, Math.max(min, Number(v) || 0))
const ukuran = computed({ get: () => e.value.ukuran ?? 40, set: v => (e.value.ukuran = angka(v, 4, 400)) })
const rot = computed({ get: () => e.value.rot ?? 0, set: v => (e.value.rot = angka(v, -360, 360) || undefined) })
const sudut = computed({ get: () => e.value.sudut ?? 0, set: v => (e.value.sudut = angka(v, 0, 250) || undefined) })
const tebalTepi = computed({ get: () => e.value.tebalTepi ?? 0, set: (v) => {
  e.value.tebalTepi = angka(v, 0, 40) || undefined
  if (e.value.tebalTepi && !e.value.tepi) e.value.tepi = '#85600f'
} })
const spasi = computed({ get: () => e.value.spasi ?? 1.2, set: v => (e.value.spasi = angka(v, 0.8, 3)) })
const jarak = computed({ get: () => e.value.jarak ?? 0, set: v => (e.value.jarak = angka(v, -0.1, 1)) })
const bentuk = computed(() => e.value.tipe === 'kotak' || e.value.tipe === 'lingkaran' || e.value.tipe === 'garis')
</script>

<template>
  <div class="space-y-5 text-sm">
    <div class="flex items-center justify-between gap-2">
      <p class="font-display font-semibold text-highlighted">
        {{ NAMA[e.tipe] }}
      </p>
      <div class="flex gap-0.5">
        <UButton
          icon="i-lucide-copy-plus"
          size="sm"
          color="neutral"
          variant="ghost"
          aria-label="Duplikat (Ctrl+D)"
          @click="emit('duplikat')"
        />
        <UButton
          icon="i-lucide-trash-2"
          size="sm"
          color="error"
          variant="ghost"
          aria-label="Hapus (Del)"
          @click="emit('hapus')"
        />
      </div>
    </div>

    <!-- Teks -->
    <template v-if="e.tipe === 'teks'">
      <UFormField label="Isi teks">
        <UTextarea
          v-model="e.teks"
          :rows="3"
          autoresize
          :maxrows="8"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Huruf">
        <USelect
          v-model="e.font"
          :items="opsiFont"
          class="w-full"
        />
      </UFormField>
      <UFormField :label="`Ukuran (${ukuran})`">
        <div class="flex items-center gap-2">
          <USlider
            v-model="ukuran"
            :min="8"
            :max="160"
            :step="1"
            class="flex-1"
          />
          <UInputNumber
            v-model="ukuran"
            :min="4"
            :max="400"
            size="sm"
            class="w-24"
          />
        </div>
      </UFormField>
      <div class="flex flex-wrap items-center gap-1">
        <UButton
          icon="i-lucide-bold"
          size="sm"
          color="neutral"
          :variant="e.tebal ? 'solid' : 'outline'"
          aria-label="Tebal"
          @click="e.tebal = !e.tebal || undefined"
        />
        <UButton
          icon="i-lucide-italic"
          size="sm"
          color="neutral"
          :variant="e.miring ? 'solid' : 'outline'"
          aria-label="Miring"
          @click="e.miring = !e.miring || undefined"
        />
        <UButton
          icon="i-lucide-underline"
          size="sm"
          color="neutral"
          :variant="e.garisBawah ? 'solid' : 'outline'"
          aria-label="Garis bawah"
          @click="e.garisBawah = !e.garisBawah || undefined"
        />
        <UButton
          icon="i-lucide-case-upper"
          size="sm"
          color="neutral"
          :variant="e.kapital ? 'solid' : 'outline'"
          aria-label="Huruf kapital"
          @click="e.kapital = !e.kapital || undefined"
        />
        <span class="mx-1 h-6 w-px bg-default" />
        <UButton
          v-for="r in RATA"
          :key="r.v"
          :icon="r.i"
          size="sm"
          color="neutral"
          :variant="(e.rata ?? 'center') === r.v ? 'solid' : 'outline'"
          :aria-label="r.l"
          @click="e.rata = r.v"
        />
      </div>
      <UFormField label="Warna teks">
        <KatalogKanvasWarna v-model="e.warna" />
      </UFormField>
      <UFormField label="Latar teks">
        <KatalogKanvasWarna
          v-model="e.latar"
          boleh
        />
      </UFormField>
      <div class="grid grid-cols-2 gap-3">
        <UFormField :label="`Spasi baris (${spasi})`">
          <USlider
            v-model="spasi"
            :min="0.8"
            :max="3"
            :step="0.1"
          />
        </UFormField>
        <UFormField :label="`Jarak huruf (${jarak})`">
          <USlider
            v-model="jarak"
            :min="-0.1"
            :max="1"
            :step="0.01"
          />
        </UFormField>
      </div>
      <UButton
        label="Ketik langsung di slide"
        icon="i-lucide-text-cursor-input"
        size="sm"
        color="neutral"
        variant="outline"
        block
        @click="emit('edit')"
      />
    </template>

    <!-- Gambar -->
    <template v-else-if="e.tipe === 'gambar'">
      <UButton
        :label="e.key ? 'Ganti gambar' : 'Pilih gambar'"
        icon="i-lucide-image"
        color="neutral"
        variant="outline"
        block
        @click="emit('ganti')"
      />
      <UFormField label="Pas gambar">
        <AppSeg
          :model-value="e.pas ?? 'cover'"
          :options="[{ value: 'cover', label: 'Penuhi kotak' }, { value: 'contain', label: 'Utuh' }]"
          size="sm"
          @update:model-value="e.pas = $event as 'cover' | 'contain'"
        />
      </UFormField>
    </template>

    <!-- Bentuk -->
    <UFormField
      v-if="bentuk"
      label="Warna isi"
    >
      <KatalogKanvasWarna v-model="e.isi" />
    </UFormField>

    <UFormField
      v-if="e.tipe === 'kotak' || e.tipe === 'gambar' || (e.tipe === 'teks' && e.latar)"
      :label="`Sudut membulat (${sudut})`"
    >
      <USlider
        v-model="sudut"
        :min="0"
        :max="120"
        :step="1"
      />
    </UFormField>

    <UFormField
      v-if="e.tipe !== 'garis'"
      :label="`Garis tepi (${tebalTepi})`"
    >
      <USlider
        v-model="tebalTepi"
        :min="0"
        :max="20"
        :step="1"
      />
      <KatalogKanvasWarna
        v-if="tebalTepi"
        v-model="e.tepi"
        class="mt-2"
      />
    </UFormField>

    <div class="grid grid-cols-2 gap-3">
      <UFormField :label="`Transparansi (${opa}%)`">
        <USlider
          v-model="opa"
          :min="5"
          :max="100"
          :step="5"
        />
      </UFormField>
      <UFormField label="Putar (°)">
        <UInputNumber
          v-model="rot"
          :min="-360"
          :max="360"
          size="sm"
        />
      </UFormField>
    </div>

    <div>
      <p class="mb-1.5 text-xs font-bold tracking-wider text-muted uppercase">
        Posisi
      </p>
      <div class="grid grid-cols-2 gap-1.5">
        <UButton
          label="Tengah kiri-kanan"
          icon="i-lucide-align-center-horizontal"
          size="xs"
          color="neutral"
          variant="outline"
          @click="emit('tengah', 'x')"
        />
        <UButton
          label="Tengah atas-bawah"
          icon="i-lucide-align-center-vertical"
          size="xs"
          color="neutral"
          variant="outline"
          @click="emit('tengah', 'y')"
        />
        <UButton
          label="Paling depan"
          icon="i-lucide-bring-to-front"
          size="xs"
          color="neutral"
          variant="outline"
          @click="emit('lapisan', 'depan')"
        />
        <UButton
          label="Paling belakang"
          icon="i-lucide-send-to-back"
          size="xs"
          color="neutral"
          variant="outline"
          @click="emit('lapisan', 'belakang')"
        />
        <UButton
          label="Maju satu"
          icon="i-lucide-arrow-up"
          size="xs"
          color="neutral"
          variant="outline"
          @click="emit('lapisan', 'maju')"
        />
        <UButton
          label="Mundur satu"
          icon="i-lucide-arrow-down"
          size="xs"
          color="neutral"
          variant="outline"
          @click="emit('lapisan', 'mundur')"
        />
      </div>
    </div>
  </div>
</template>
