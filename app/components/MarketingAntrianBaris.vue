<!--
  One row of Antrian Follow Up: what it is about (the event, big), who (company · person, small; opens
  their event or client card), the last contact, when it is due, the marketing PIC, and the two actions:
  WhatsApp with an opening text (still editable there) and "Catat hasil", the existing follow-up sheet.
  From xl up the right-hand blocks have fixed widths, so dates and buttons line up row under row.
-->
<script setup lang="ts">
import type { TandaAntrianMkt } from '~/utils/marketing-antrian'
import { waTautan } from '~/utils/wa'

const props = defineProps<{
  /** What the follow-up is about: the event (owner, 24 Dec 2026: the event big, the client small). */
  judul: string
  /** Who: the company and the person, then the stage. */
  sub?: string
  /** The client's name for the round avatar and the buttons' labels; falls back to `judul`. */
  klien?: string
  /** The last contact, or that there was none. */
  catatan?: string
  waktu: TandaAntrianMkt
  /** Extra marks after the name (Ramadan, Rutin 2 tahun, Sudah dihubungi). */
  tanda?: TandaAntrianMkt[]
  /** Marketing PIC's name. */
  pic?: string
  hp?: string
  teksWa: string
  bolehCatat: boolean
}>()
const emit = defineEmits<{ buka: [], catat: [] }>()

const inisial = computed(() => String(props.klien || props.judul || '?').trim().split(/\s+/).slice(0, 2).map(k => k[0]).join('').toUpperCase())
const nama = computed(() => (props.klien && props.klien !== props.judul ? `${props.judul} (${props.klien})` : props.judul))
const punyaHp = computed(() => String(props.hp ?? '').replace(/\D/g, '').length >= 9)
</script>

<template>
  <li class="flex flex-wrap items-center gap-x-4 gap-y-2.5 py-3.5 first:pt-0 last:pb-0">
    <button
      type="button"
      class="flex min-w-0 flex-1 basis-64 items-start gap-3 rounded-field text-left"
      :aria-label="`Buka ${nama}`"
      @click="emit('buka')"
    >
      <span
        class="grid size-9 shrink-0 place-items-center rounded-full bg-gold-soft text-xs font-bold text-gold-deep"
        aria-hidden="true"
      >{{ inisial }}</span>
      <span class="min-w-0">
        <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span class="font-semibold break-words text-highlighted [overflow-wrap:anywhere]">{{ judul }}</span>
          <AppStatus
            v-for="t in tanda"
            :key="t.label"
            :color="t.color"
            :icon="t.icon"
            :title="t.title"
            size="sm"
          >
            {{ t.label }}
          </AppStatus>
        </span>
        <span
          v-if="sub"
          class="mt-0.5 block text-sm break-words text-muted [overflow-wrap:anywhere]"
        >{{ sub }}</span>
        <span
          v-if="catatan"
          class="block text-sm break-words text-muted [overflow-wrap:anywhere]"
        >{{ catatan }}</span>
      </span>
    </button>

    <div class="flex flex-wrap items-center gap-2 pl-12 sm:pl-0 xl:w-48">
      <AppStatus
        :color="waktu.color"
        :icon="waktu.icon"
        :title="waktu.title"
        size="sm"
      >
        {{ waktu.label }}
      </AppStatus>
      <span
        v-if="pic"
        class="text-sm text-muted xl:hidden"
      >{{ pic }}</span>
    </div>
    <span class="hidden text-sm break-words text-muted xl:block xl:w-32">{{ pic || '—' }}</span>

    <div class="flex flex-wrap items-center gap-2 pl-12 sm:pl-0 xl:w-60 xl:justify-end">
      <!-- A link, not window.open: no browser blocks it as a pop-up. -->
      <UButton
        v-if="punyaHp"
        label="WhatsApp"
        icon="i-lucide-message-circle"
        color="success"
        variant="soft"
        size="sm"
        :to="waTautan(hp, teksWa)"
        target="_blank"
        rel="noopener"
        :aria-label="`WhatsApp ${nama}`"
      />
      <UButton
        v-if="bolehCatat"
        label="Catat hasil"
        icon="i-lucide-notebook-pen"
        color="primary"
        size="sm"
        :aria-label="`Catat hasil follow up ${nama}`"
        @click="emit('catat')"
      />
    </div>
  </li>
</template>
