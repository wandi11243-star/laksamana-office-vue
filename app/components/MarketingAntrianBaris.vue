<!--
  One row of Antrian Follow Up: what it is about (the event, big) with its marks, who (company · person, then the
  stage; opens their event or client card), the client's level tags and the last contact, when it is due, the
  marketing PIC, and the two actions: WhatsApp with an opening text (still editable there) and "Catat hasil",
  the existing follow-up sheet.
  Compact (28 Dec 2026, the user: the rows "masih memanjang ke samping kanan"): no initials avatar, three short lines.
  Everything to read stays together: the due badge beside the title, the PIC at the end of the last line. From lg up
  the row is a subgrid of MarketingAntrianDaftar, so the buttons sit in one column right after the widest row's text
  (at most 48rem) instead of at the far right; on a phone they wrap under the text.
-->
<script setup lang="ts">
import type { TandaAntrianMkt } from '~/utils/marketing-antrian'
import type { TandaKlienMkt } from '~/utils/marketing-tingkat'
import { waTautan } from '~/utils/wa'

const props = defineProps<{
  /** What the follow-up is about: the event (owner, 24 Dec 2026: the event big, the client small). */
  judul: string
  /** Who: the company and the person, then the stage. */
  sub?: string
  /** The client's name for the buttons' labels; falls back to `judul`. */
  klien?: string
  /** The last contact, or that there was none. */
  catatan?: string
  waktu: TandaAntrianMkt
  /** Extra marks after the name (Ramadan, Rutin 2 tahun, Sudah dihubungi). */
  tanda?: TandaAntrianMkt[]
  /** The client's level and activity tags (useTandaKlienMkt), worked out once by the page. */
  tandaKlien: TandaKlienMkt[]
  /** Marketing PIC's name. */
  pic?: string
  hp?: string
  teksWa: string
  bolehCatat: boolean
  /** A card on the Kanban board instead of a row of the list. */
  kartu?: boolean
}>()
const emit = defineEmits<{ buka: [], catat: [] }>()

const nama = computed(() => (props.klien && props.klien !== props.judul ? `${props.judul} (${props.klien})` : props.judul))
const punyaHp = computed(() => String(props.hp ?? '').replace(/\D/g, '').length >= 9)
</script>

<template>
  <component
    :is="kartu ? 'div' : 'li'"
    class="flex flex-wrap items-center gap-x-4 gap-y-2"
    :class="kartu ? 'rounded-lg border border-default bg-default p-3 shadow-panel' : 'px-4 py-2.5 lg:col-span-full lg:grid lg:grid-cols-subgrid lg:px-5'"
  >
    <button
      type="button"
      class="block min-w-0 flex-1 basis-full rounded-field text-left lg:max-w-3xl"
      :aria-label="`Buka ${nama}`"
      @click="emit('buka')"
    >
      <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span class="font-semibold break-words text-highlighted [overflow-wrap:anywhere]">{{ judul }}</span>
        <AppStatus
          :color="waktu.color"
          :icon="waktu.icon"
          :title="waktu.title"
          size="sm"
        >
          {{ waktu.label }}
        </AppStatus>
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
        :class="!kartu && 'lg:truncate'"
        :title="sub"
      >{{ sub }}</span>
      <span
        v-if="tandaKlien.length || catatan || pic"
        class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted"
      >
        <KlienTanda
          :tanda="tandaKlien"
          class="shrink-0"
        />
        <span
          v-if="catatan"
          class="min-w-0 break-words [overflow-wrap:anywhere]"
        >{{ catatan }}</span>
        <span
          v-if="pic"
          class="inline-flex shrink-0 items-center gap-1"
          :title="`Marketing PIC: ${pic}`"
        >
          <UIcon
            name="i-lucide-user-round"
            class="size-3.5"
          />{{ pic }}
        </span>
      </span>
    </button>

    <div class="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
      <!-- A link, not window.open: no browser blocks it as a pop-up. -->
      <UButton
        v-if="punyaHp"
        icon="i-lucide-message-circle"
        label="WA"
        color="success"
        variant="soft"
        size="sm"
        class="normal-case"
        :to="waTautan(hp, teksWa)"
        target="_blank"
        rel="noopener"
        title="Buka WhatsApp"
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
  </component>
</template>
