<!-- The ⠿ handle that reorders an editable row: see composables/useSeretBaris. -->
<template>
  <button
    type="button"
    data-pegangan
    data-vaul-no-drag
    class="inline-flex size-8 shrink-0 cursor-grab touch-none select-none items-center justify-center rounded-field text-muted hover:bg-muted active:cursor-grabbing"
    title="Seret untuk mengubah urutan"
    aria-label="Ubah urutan baris: seret, atau tekan panah atas/bawah"
  >
    <UIcon
      name="i-lucide-grip-vertical"
      class="size-4"
    />
  </button>
</template>
