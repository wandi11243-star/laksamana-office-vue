<!--
  Guest name / phone field with our own short suggestion list.

  It replaces the native `<datalist>`: the directory holds the whole guest
  history (thousands of rows), and an iPhone handed all of them on every focus
  and keystroke left the field focused without a keyboard (owner, Dec 2026).
  Here at most six matches are drawn, and only while the user types.
-->
<script setup lang="ts">
import { saranTamu, type EntriDirektori } from '~/utils/riwayat'
import { tampilPhone } from '~/utils/dp-reservasi'

const props = defineProps<{
  direktori: EntriDirektori[]
  menurut: 'name' | 'phone'
  placeholder?: string
}>()
const teks = defineModel<string>({ required: true })
const emit = defineEmits<{
  /** The user typed: the page runs its own autofill. */
  ketik: []
  pilih: [tamu: EntriDirektori]
}>()

const idSaran = useId()
const terbuka = ref(false)
const sorot = ref(-1)
const saran = computed(() => (terbuka.value ? saranTamu(props.direktori, teks.value, props.menurut) : []))

function ketik() {
  terbuka.value = true
  sorot.value = -1
  emit('ketik')
}
function pilih(g: EntriDirektori) {
  terbuka.value = false
  emit('pilih', g)
}
function tombol(e: KeyboardEvent) {
  const n = saran.value.length
  if (!n || e.isComposing) return
  if (e.key === 'ArrowDown') sorot.value = (sorot.value + 1) % n
  else if (e.key === 'ArrowUp') sorot.value = (sorot.value <= 0 ? n : sorot.value) - 1
  else if (e.key === 'Enter' && sorot.value >= 0) pilih(saran.value[sorot.value]!)
  else if (e.key === 'Escape') terbuka.value = false
  else return
  e.preventDefault()
}
</script>

<template>
  <div class="relative">
    <UInput
      v-model="teks"
      size="xl"
      class="w-full"
      :placeholder="placeholder"
      :inputmode="menurut === 'phone' ? 'tel' : undefined"
      autocomplete="off"
      role="combobox"
      aria-autocomplete="list"
      :aria-expanded="saran.length > 0"
      :aria-controls="saran.length ? idSaran : undefined"
      :aria-activedescendant="saran.length && sorot >= 0 ? `${idSaran}-${sorot}` : undefined"
      @update:model-value="ketik"
      @keydown="tombol"
      @blur="terbuka = false"
    />
    <!-- mousedown is swallowed so the field keeps focus until the click lands. -->
    <ul
      v-if="saran.length"
      :id="idSaran"
      role="listbox"
      aria-label="Tamu yang pernah datang"
      class="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-default bg-default shadow-lg"
      @mousedown.prevent
    >
      <li
        v-for="(g, i) in saran"
        :id="`${idSaran}-${i}`"
        :key="g.phone"
        role="option"
        :aria-selected="i === sorot"
        class="flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm hover:bg-muted"
        :class="i === sorot ? 'bg-muted' : ''"
        @click="pilih(g)"
      >
        <span class="min-w-0 truncate font-medium text-highlighted">{{ g.name }}</span>
        <span class="num shrink-0 text-muted">{{ tampilPhone(g.phone) }}</span>
      </li>
    </ul>
  </div>
</template>
