<!--
  Host of the promise-style confirmation (composables/useKonfirm.ts). Mounted
  once in app.vue.
-->
<script setup lang="ts">
const aktif = useKonfirmState()
const buka = computed({
  get: () => !!aktif.value,
  set: (v: boolean) => {
    if (!v) tutup(false)
  },
})
function tutup(ya: boolean) {
  const a = aktif.value
  aktif.value = null
  a?.selesai(ya)
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="buka"
    :title="aktif?.judul ?? ''"
    :description="aktif?.isi"
    di-atas
  >
    <div
      v-if="aktif?.ringkasan?.length || aktif?.barang?.length"
      class="flex flex-col gap-4"
    >
      <div
        v-if="aktif.ringkasan?.length"
        class="grid grid-cols-2 gap-3 rounded-xl border border-default bg-muted p-3"
      >
        <div
          v-for="r in aktif.ringkasan"
          :key="r.label"
          class="min-w-0"
        >
          <p class="text-[11px] font-bold uppercase tracking-wider text-muted">
            {{ r.label }}
          </p>
          <p class="mt-1 truncate font-semibold text-gold-deep">
            {{ r.nilai }}
          </p>
          <p
            v-if="r.sub"
            class="truncate text-xs text-muted"
          >
            {{ r.sub }}
          </p>
        </div>
      </div>
      <div v-if="aktif.barang?.length">
        <p class="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">
          Daftar barang ({{ aktif.barang.length }}) — pastikan benar
        </p>
        <ul class="flex max-h-72 flex-col gap-1.5 overflow-y-auto rounded-xl border border-default bg-muted p-2">
          <li
            v-for="(b, i) in aktif.barang"
            :key="i"
            class="flex items-center gap-3 rounded-lg bg-default px-3 py-2 shadow-panel"
          >
            <span class="min-w-0 flex-1 truncate text-sm font-semibold text-highlighted">{{ b.nama }}</span>
            <span class="shrink-0 rounded-md bg-gold-soft px-2 py-0.5 text-xs font-bold text-gold-deep num">{{ b.jumlah }}</span>
          </li>
        </ul>
      </div>
    </div>
    <ul
      v-if="aktif?.daftar?.length"
      class="max-h-64 divide-y divide-default overflow-y-auto rounded-xl border border-default text-sm"
    >
      <li
        v-for="(d, i) in aktif.daftar"
        :key="i"
        class="px-3 py-2"
      >
        {{ d }}
      </li>
    </ul>
    <template #footer>
      <div
        v-if="aktif?.barang?.length"
        class="grid w-full grid-cols-2 gap-2"
      >
        <UButton
          :label="aktif.batal || 'Batal (edit form)'"
          color="neutral"
          variant="soft"
          class="justify-center"
          @click="tutup(false)"
        />
        <UButton
          :label="aktif.tombol || 'Kirim'"
          :icon="aktif.ikon || 'i-lucide-send'"
          class="justify-center"
          @click="tutup(true)"
        />
      </div>
      <template v-else>
        <UButton
          :label="aktif?.tombol || (aktif?.nada === 'biasa' ? 'Lanjut' : 'Hapus')"
          :color="aktif?.nada === 'biasa' ? 'primary' : 'error'"
          @click="tutup(true)"
        />
        <UButton
          label="Batal"
          color="neutral"
          variant="outline"
          @click="tutup(false)"
        />
      </template>
    </template>
  </ResponsiveSheet>
</template>
