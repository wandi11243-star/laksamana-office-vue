<!--
  One client on a broadcast's send list (Broadcast WhatsApp, owner's file P.siar → LACI.siar): who, the
  state, and one clear next step. Waiting: "Kirim" opens WhatsApp with the text ready (a link, so no
  browser blocks it) and the page notes it as sent; "Lewati" for a number that is not on WhatsApp.
  Sent: "Catat hasil" when the client answers; the rarer steps (asked to stop, not sent after all) sit
  behind the ⋯ menu so a long list keeps one button per row.
-->
<script setup lang="ts">
import type { BarisSiaranMkt } from '~/utils/marketing-siaran'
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
  bolehUbah: boolean
  /** False once today's safe limit is reached. */
  bolehKirim: boolean
  sibuk: boolean
}>()
const emit = defineEmits<{ buka: [], kirim: [], lewati: [], batal: [], stop: [], catat: [] }>()

const judul = computed(() => judulKlienMkt(props.b.c))
const inisial = computed(() => judul.value.split(/\s+/).slice(0, 2).map(k => k[0]).join('').toUpperCase())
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
    default: return { label: 'Belum dikirim', color: 'neutral' as const, icon: 'i-lucide-clock', title: undefined }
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
  <li class="flex flex-wrap items-center gap-x-4 gap-y-2.5 py-3.5 first:pt-0 last:pb-0">
    <button
      type="button"
      class="flex min-w-0 flex-1 basis-64 items-start gap-3 rounded-field text-left"
      :aria-label="`Buka data ${judul}`"
      @click="emit('buka')"
    >
      <span
        class="grid size-9 shrink-0 place-items-center rounded-full bg-gold-soft text-xs font-bold text-gold-deep"
        aria-hidden="true"
      >{{ inisial }}</span>
      <span class="min-w-0">
        <span class="block font-semibold break-words text-highlighted [overflow-wrap:anywhere]">{{ judul }}</span>
        <span
          v-if="sub"
          class="num mt-0.5 block text-sm break-words text-muted [overflow-wrap:anywhere]"
        >{{ sub }}</span>
      </span>
    </button>

    <div class="flex flex-wrap items-center gap-2 pl-12 sm:pl-0 xl:w-52">
      <AppStatus
        :color="status.color"
        :icon="status.icon"
        :title="status.title"
        size="sm"
      >
        {{ status.label }}
      </AppStatus>
      <span
        v-if="pic"
        class="text-sm text-muted xl:hidden"
      >{{ pic }}</span>
    </div>
    <span class="hidden text-sm break-words text-muted xl:block xl:w-32">{{ pic || '—' }}</span>

    <div
      v-if="bolehUbah"
      class="flex flex-wrap items-center gap-2 pl-12 sm:pl-0 xl:w-60 xl:justify-end"
    >
      <template v-if="b.status === 'antri'">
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
          :aria-label="`Kirim WhatsApp ke ${judul}`"
          @click="kirim"
        />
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
  </li>
</template>
