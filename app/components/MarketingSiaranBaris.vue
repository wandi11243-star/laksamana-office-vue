<!--
  One client on a broadcast's send list (Broadcast WhatsApp, owner's file P.siar → LACI.siar): who, the
  state, and one clear next step. Waiting: "Kirim" opens WhatsApp with the text ready (a link, so no
  browser blocks it) and the page notes it as sent; "Lewati" for a number that is not on WhatsApp.
  Sent: "Catat hasil" when the client answers; the rarer steps (asked to stop, not sent after all) sit
  behind the ⋯ menu so a long list keeps one button per row.
  Compact (28 Dec 2026, the user: the rows ran far to the right): no avatar; the client with its state (none while
  still waiting: the tab says so), then who they are on one line, then their level tags (Loyal, VIP…) and the PIC.
  From lg up the row is a subgrid of the page's list (broadcast.vue), so the buttons sit in one column right after the
  widest row's text (at most 48rem) instead of at the far right (28 Dec 2026, the owner: buttons closer to the text,
  not at the far right); on a phone they wrap under the text.
-->
<script setup lang="ts">
import type { BarisSiaranMkt } from '~/utils/marketing-siaran'
import type { TandaKlienMkt } from '~/utils/marketing-tingkat'
import { judulKlienMkt } from '~/utils/marketing-siaran'
import { perusahaanMkt } from '~/utils/marketing-profil'
import { fTglP } from '~/utils/format'
import { waTautan } from '~/utils/wa'

const props = defineProps<{
  b: BarisSiaranMkt
  /** The text for this client, placeholders filled in. */
  teks: string
  /** Marketing PIC's name. */
  pic?: string
  /** The client's level and activity tags, worked out once by the page (useTandaKlienMkt). */
  tanda: TandaKlienMkt[]
  bolehUbah: boolean
  /** False once today's safe limit is reached. */
  bolehKirim: boolean
  sibuk: boolean
  /** A card on the Kanban board instead of a row of the list. */
  kartu?: boolean
}>()
const emit = defineEmits<{ buka: [], kirim: [], lewati: [], batal: [], stop: [], catat: [] }>()

const judul = computed(() => judulKlienMkt(props.b.c))
// The person under the company, then what else helps to recognise them.
const sub = computed(() => [
  perusahaanMkt(props.b.c) && props.b.c.nama !== judul.value ? props.b.c.nama : '',
  props.b.c.jabatan?.trim(),
  props.b.c.hp,
].filter(Boolean).join(' · '))

const status = computed(() => {
  const k = props.b.kirim
  const kapan = k ? `${fTglP(k.tgl)}${k.oleh ? ` oleh ${k.oleh}` : ''}` : ''
  switch (props.b.status) {
    case 'terkirim': return { label: `Terkirim ${fTglP(k!.tgl)}`, color: 'success' as const, icon: 'i-lucide-check-check', title: kapan }
    case 'stop': return { label: 'Minta berhenti', color: 'warning' as const, icon: 'i-lucide-ban', title: `Terkirim ${kapan}; klien tidak mau dikirimi promo lagi` }
    case 'lewati': return { label: 'Dilewati', color: 'neutral' as const, icon: 'i-lucide-skip-forward', title: `Dilewati ${kapan}` }
    case 'batal': return { label: props.b.ket || 'Tidak bisa dikirimi', color: 'neutral' as const, icon: 'i-lucide-circle-slash', title: 'Berubah setelah daftar kirim dibuat' }
    // Still to send: the tab already says so, a tag on every row would only repeat it.
    default: return null
  }
})

const menu = computed(() => [[
  { label: 'Klien minta berhenti', icon: 'i-lucide-ban', onSelect: () => emit('stop') },
  { label: 'Tandai belum dikirim', icon: 'i-lucide-rotate-ccw', onSelect: () => emit('batal') },
]])
// After the link has started to open WhatsApp: the row may change (or leave the list) once saved.
const kirim = () => setTimeout(() => emit('kirim'), 0)
</script>

<template>
  <!-- What to read close together: the send state beside the name, the PIC in the last line (28 Dec 2026, the user:
    rows "memanjang ke samping kanan"). From lg up a subgrid of the page's list: the text as wide as the widest row (at
    most 48rem), the buttons in one column right after it, not at the far right (28 Dec 2026, the owner). -->
  <component
    :is="kartu ? 'div' : 'li'"
    class="flex flex-wrap items-center gap-x-4 gap-y-2"
    :class="kartu ? 'rounded-lg border border-default bg-default p-3 shadow-panel' : 'px-4 py-2.5 lg:col-span-full lg:grid lg:grid-cols-subgrid lg:px-5'"
  >
    <button
      type="button"
      class="block min-w-0 flex-1 basis-full rounded-field text-left lg:max-w-3xl"
      :aria-label="`Buka data ${judul}`"
      @click="emit('buka')"
    >
      <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span class="font-semibold break-words text-highlighted [overflow-wrap:anywhere]">{{ judul }}</span>
        <AppStatus
          v-if="status"
          :color="status.color"
          :icon="status.icon"
          :title="status.title"
          size="sm"
        >
          {{ status.label }}
        </AppStatus>
      </span>
      <!-- One line from lg up (the full text on hover); wraps on a phone. -->
      <span
        v-if="sub"
        class="num mt-0.5 block text-sm break-words text-muted [overflow-wrap:anywhere]"
        :class="!kartu && 'lg:truncate'"
        :title="sub"
      >{{ sub }}</span>
      <span
        v-if="tanda.length || pic"
        class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted"
      >
        <KlienTanda :tanda="tanda" />
        <span
          v-if="pic"
          class="inline-flex items-center gap-1"
          :title="`Marketing PIC: ${pic}`"
        >
          <UIcon
            name="i-lucide-user-round"
            class="size-3.5"
          />{{ pic }}
        </span>
      </span>
    </button>

    <div
      v-if="bolehUbah"
      class="ml-auto flex shrink-0 items-center justify-end gap-1.5 lg:ml-0 lg:justify-start"
    >
      <template v-if="b.status === 'antri'">
        <UButton
          label="Lewati"
          color="neutral"
          variant="ghost"
          size="sm"
          :disabled="sibuk"
          title="Nomornya salah atau tidak ada di WhatsApp"
          :aria-label="`Lewati ${judul}`"
          @click="emit('lewati')"
        />
        <!-- A link, not window.open: no browser blocks it as a pop-up. -->
        <UButton
          v-if="bolehKirim"
          label="Kirim"
          icon="i-lucide-send"
          color="success"
          size="sm"
          :to="waTautan(b.c.hp, teks)"
          target="_blank"
          rel="noopener"
          :loading="sibuk"
          title="Buka WhatsApp dengan pesan yang sudah terisi"
          :aria-label="`Kirim WhatsApp ke ${judul}`"
          @click="kirim"
        />
      </template>
      <template v-else-if="b.status === 'terkirim'">
        <UButton
          label="Catat hasil"
          icon="i-lucide-notebook-pen"
          color="neutral"
          variant="outline"
          size="sm"
          :aria-label="`Catat hasil dari ${judul}`"
          @click="emit('catat')"
        />
        <UDropdownMenu :items="menu">
          <UButton
            icon="i-lucide-ellipsis"
            color="neutral"
            variant="ghost"
            size="sm"
            :loading="sibuk"
            :aria-label="`Pilihan lain untuk ${judul}`"
          />
        </UDropdownMenu>
      </template>
      <UButton
        v-else-if="b.status === 'lewati'"
        label="Kembalikan"
        icon="i-lucide-rotate-ccw"
        color="neutral"
        variant="ghost"
        size="sm"
        :loading="sibuk"
        :aria-label="`Kembalikan ${judul} ke daftar belum dikirim`"
        @click="emit('batal')"
      />
    </div>
  </component>
</template>
