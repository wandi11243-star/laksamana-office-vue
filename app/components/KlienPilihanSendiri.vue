<!--
  Database Klien › Pengaturan: a list of choices the team extends itself (Jenis event, Industri). The built-in ones
  are only named; the team's own can be removed; a value already in use but not offered is added with one press.
-->
<script setup lang="ts">
const props = defineProps<{
  judul: string
  keterangan: string
  placeholder: string
  tambahan: string[]
  bawaan: string
  usulan: string[]
  /** What carries a choice: "event", "klien". */
  satuan: string
  jumlah: (nama: string) => number
  salah: (nama: string) => string
  maks: number
  sibuk: boolean
}>()
const emit = defineEmits<{ tambah: [nama: string], hapus: [nama: string] }>()

const baru = ref('')
const galat = computed(() => props.salah(baru.value))
function tambah() {
  if (!galat.value) emit('tambah', baru.value.trim())
}
// The box empties once the name is in the list; a save that failed keeps what was typed.
watch(() => props.tambahan, (ada) => {
  if (ada.includes(baru.value.trim())) baru.value = ''
})
</script>

<template>
  <AppPanel
    :title="judul"
    :description="keterangan"
  >
    <form
      class="flex flex-wrap items-start gap-2"
      @submit.prevent="tambah"
    >
      <UFormField
        class="min-w-0 flex-1 sm:max-w-xs"
        :error="baru.trim() && galat ? galat : undefined"
      >
        <UInput
          v-model="baru"
          :maxlength="maks"
          :placeholder="placeholder"
          :aria-label="placeholder"
          class="w-full"
        />
      </UFormField>
      <UButton
        type="submit"
        label="Tambah"
        icon="i-lucide-plus"
        :loading="sibuk"
        :disabled="!!galat || sibuk"
      />
    </form>
    <div
      v-if="usulan.length"
      class="mt-3 flex flex-wrap items-center gap-1.5"
    >
      <span class="text-xs text-muted">Sudah dipakai, belum ada di daftar:</span>
      <UButton
        v-for="u in usulan"
        :key="u"
        :label="`${u} (${jumlah(u)})`"
        icon="i-lucide-plus"
        size="xs"
        color="neutral"
        variant="outline"
        class="normal-case"
        :disabled="sibuk"
        @click="emit('tambah', u)"
      />
    </div>
    <h3 class="mt-4 mb-1 text-sm font-semibold text-highlighted">
      Tambahan tim
    </h3>
    <p
      v-if="!tambahan.length"
      class="text-sm text-muted"
    >
      Belum ada.
    </p>
    <ul
      v-else
      class="max-w-md divide-y divide-default text-sm"
    >
      <li
        v-for="j in tambahan"
        :key="j"
        class="flex items-center gap-2 py-1.5"
      >
        <span class="min-w-0 flex-1 break-words">{{ j }} <span class="text-muted">· {{ jumlah(j) }} {{ satuan }}</span></span>
        <UButton
          icon="i-lucide-trash-2"
          color="neutral"
          variant="ghost"
          :aria-label="`Hapus ${j}`"
          :disabled="sibuk"
          @click="emit('hapus', j)"
        />
      </li>
    </ul>
    <h3 class="mt-4 mb-1 text-sm font-semibold text-highlighted">
      Bawaan
    </h3>
    <p class="text-sm text-muted">
      {{ bawaan }}
    </p>
  </AppPanel>
</template>
