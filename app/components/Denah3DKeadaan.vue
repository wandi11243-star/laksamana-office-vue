<!--
  What covers a 3D plan while the hall is being built, or when this device
  cannot draw it. Shared by the ticket plan and the Reservasi plan.
-->
<script setup lang="ts">
defineProps<{
  gagal: boolean
  /** what still works without 3D */
  pesan: string
  /** the way back to 2D */
  tombol: string
}>()
const emit = defineEmits<{ kembali: [] }>()
</script>

<template>
  <div
    v-if="!gagal"
    class="absolute inset-0 grid place-items-center bg-shell"
    role="status"
  >
    <span class="flex items-center gap-2 text-sm font-semibold text-muted">
      <UIcon
        name="i-lucide-loader-circle"
        class="size-5 animate-spin"
      />
      Menyiapkan denah 3D…
    </span>
  </div>
  <div
    v-else
    class="absolute inset-0 grid place-items-center bg-shell p-6 text-center"
  >
    <div class="grid max-w-sm justify-items-center gap-3">
      <UIcon
        name="i-lucide-monitor-x"
        class="size-8 text-muted"
      />
      <p class="text-sm">
        Perangkat ini tidak bisa menampilkan denah 3D. {{ pesan }}
      </p>
      <UButton
        color="primary"
        class="min-h-11"
        @click="emit('kembali')"
      >
        {{ tombol }}
      </UButton>
    </div>
  </div>
</template>
