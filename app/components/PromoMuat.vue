<!-- Waiting, failure and "not for your role" for every Promo & Voucher screen; the slot gets the loaded state. -->
<script setup lang="ts">
import type { PromoHak, PromoState } from '~/utils/promo-voucher'
import { bisaPromo } from '~/utils/promo-voucher'

const props = defineProps<{ hak?: PromoHak, tolak?: string }>()
defineSlots<{ default: (p: { st: PromoState }) => unknown }>()

const { data, error, refresh } = useStatePromo()
const boleh = computed(() => !props.hak || bisaPromo(data.value?.saya, props.hak))
</script>

<template>
  <UAlert
    v-if="error && !data"
    color="error"
    variant="subtle"
    icon="i-lucide-triangle-alert"
    :title="apiErrorMessage(error)"
    :actions="[{ label: 'Coba lagi', color: 'neutral', variant: 'outline', onClick: () => { refresh() } }]"
  />
  <div
    v-else-if="!data"
    class="grid gap-3"
    role="status"
    aria-label="Memuat promo"
  >
    <div
      v-for="i in 3"
      :key="i"
      class="h-28 animate-pulse rounded-panel bg-default shadow-panel"
    />
  </div>
  <p
    v-else-if="!boleh"
    class="rounded-panel bg-default p-6 text-center text-muted shadow-panel"
  >
    {{ tolak ?? 'Peranmu tidak punya akses ke halaman ini.' }}
  </p>
  <slot
    v-else
    :st="data"
  />
</template>
