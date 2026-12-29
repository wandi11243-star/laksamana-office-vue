<!--
  One birthday on Ulang Tahun Klien: who, when, how close the client is, the suggested gift, the
  gift's progress, and the greeting. "Ucapkan" appears on the day itself, as in the owner's file; it
  opens WhatsApp with the text ready (still editable there) and the page notes it as sent.
  A company anniversary (`b.hut`, Dec 2026) is the same row under the company's name, marked
  "HUT perusahaan", with the contact person on the second line and no age.
  Beside the name the client's level and activity tags (KlienTanda, 28 Dec 2026), the same as every client list;
  a company anniversary shows the tags of that same client.
  Layout: on a phone the gift and the greeting wrap under the text. From lg up, once the page's list column is at
  least 48rem wide (a container query on that column, see pages/marketing/ultah/index.vue), the row is a subgrid of
  its group's list: the text as wide as the group's widest row (at most 48rem), then the gift and the greeting right
  after it, lined up row under row, then the empty rest (28 Dec 2026, the owner: the buttons closer to the text, not
  at the far right). A narrower list column (the calendar takes the side, so up to about 1550px wide with the sidebar
  open) keeps the wrapping row: three columns there would squeeze the name to a sliver next to the gift select.
-->
<script setup lang="ts">
import type { UltahMkt } from '~/utils/marketing'
import type { BarisUltah } from '~/utils/ulang-tahun'
import type { TandaKlienMkt } from '~/utils/marketing-tingkat'
import { OPSI_HADIAH, namaBarisUltah, orangUltah } from '~/utils/ulang-tahun'
import { perusahaanMkt } from '~/utils/marketing-profil'
import { fTgl, fTglP } from '~/utils/format'
import { waTautan } from '~/utils/wa'

const props = defineProps<{
  b: BarisUltah
  /** The client's level and activity tags (useTandaKlienMkt), worked out once by the page. */
  tandaKlien: TandaKlienMkt[]
  /** Any event won, finished or still coming. */
  pernahDeal: boolean
  /** Finished events, and the date of the last one. */
  nEvent: number
  eventAkhir?: string
  /** The suggested gift for this row (Database Klien › Pengaturan can change the texts). */
  usulan: string
  /** The greeting, filled in for this client. */
  pesan: string
  /** The message before the day: offering a celebration. */
  menjelang: string
  bolehUbah: boolean
  /** This row is being saved. */
  sibuk: boolean
  /** A card on the Kanban board instead of a row of the list. */
  kartu?: boolean
}>()
const emit = defineEmits<{ lihat: [], ucap: [], batal: [], hadiah: [nilai: UltahMkt['hadiah'], label: string] }>()

const nama = computed(() => namaBarisUltah(props.b))
const inisial = computed(() => String(nama.value || '?').trim().split(/\s+/).slice(0, 2).map(k => k[0]).join('').toUpperCase())
// Second line: the company under a person, the contact person under a company.
const kedua = computed(() => {
  // A company that names no person: whose birthday it is has to be filled in (PIC).
  if (!props.b.hut) return perusahaanMkt(props.b.c) && !orangUltah(props.b.c) ? 'PIC belum diisi' : perusahaanMkt(props.b.c)
  const orang = perusahaanMkt(props.b.c) ? orangUltah(props.b.c) : ''
  return orang && orang !== nama.value ? orang : ''
})
const punyaHp = computed(() => String(props.b.c.hp ?? '').replace(/\D/g, '').length >= 9)
// The day without its year: the group title already says how far away it is.
const kapan = computed(() => (props.b.sisa === 0 ? 'Hari ini' : props.b.sisa === 1 ? 'Besok' : fTgl(props.b.tgl).replace(/ \d{4}$/, '')))
const riwayat = computed(() => (props.nEvent
  ? `${props.nEvent} event selesai${props.eventAkhir ? `, terakhir ${fTglP(props.eventAkhir)} ${props.eventAkhir.slice(0, 4)}` : ''}`
  // a client with a coming event has dealt with us, only nothing is finished yet
  : props.pernahDeal ? 'Belum ada event selesai' : 'Belum pernah buat event'))
const hadiah = computed({
  get: () => props.b.catatan?.hadiah ?? 'belum',
  set: (v) => {
    if (v !== hadiah.value) emit('hadiah', v === 'belum' ? undefined : v, OPSI_HADIAH.find(o => o.value === v)!.label)
  },
})

/** After the click: saving disables this link, and a link disabled before the browser follows it opens nothing. */
const ucapkan = () => setTimeout(() => emit('ucap'), 0)
</script>

<template>
  <component
    :is="kartu ? 'div' : 'li'"
    class="flex flex-wrap items-center gap-x-3 gap-y-2.5"
    :class="kartu ? 'rounded-lg border border-default bg-default p-3 shadow-panel' : 'py-3.5 first:pt-0 last:pb-0 lg:@3xl:col-span-full lg:@3xl:grid lg:@3xl:grid-cols-subgrid'"
  >
    <button
      type="button"
      class="flex min-w-0 flex-1 items-start gap-3 rounded-field text-left lg:max-w-3xl"
      :class="kartu ? 'basis-full' : 'basis-64'"
      :aria-label="`Buka data ${nama}`"
      @click="emit('lihat')"
    >
      <span
        class="grid size-9 shrink-0 place-items-center rounded-full bg-gold-soft text-xs font-bold text-gold-deep"
        aria-hidden="true"
      >{{ inisial }}</span>
      <span class="min-w-0">
        <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span class="font-semibold break-words text-highlighted">{{ nama }}<template v-if="b.umur">, ke-{{ b.umur }}</template></span>
          <AppStatus
            v-if="b.hut"
            color="gold"
            icon="i-lucide-party-popper"
            size="sm"
          >
            HUT perusahaan
          </AppStatus>
          <KlienTanda :tanda="tandaKlien" />
        </span>
        <span class="mt-0.5 block text-sm text-muted">{{ [kapan, kedua, riwayat].filter(Boolean).join(' · ') }}</span>
        <span class="block text-sm text-muted">Usulan: {{ usulan }}</span>
      </span>
    </button>

    <div
      class="flex items-center gap-2"
      :class="kartu ? 'w-full' : 'flex-wrap pl-12 sm:pl-0'"
    >
      <USelect
        v-if="bolehUbah"
        v-model="hadiah"
        :items="OPSI_HADIAH"
        :disabled="sibuk"
        icon="i-lucide-gift"
        size="xs"
        :class="kartu ? 'min-w-0 max-w-40 flex-1' : 'w-40'"
        :aria-label="`Hadiah untuk ${nama}`"
      />
      <AppStatus
        v-else-if="hadiah !== 'belum'"
        color="neutral"
        icon="i-lucide-gift"
        size="sm"
      >
        {{ OPSI_HADIAH.find(o => o.value === hadiah)?.label }}
      </AppStatus>

      <template v-if="b.catatan?.ucap">
        <AppStatus
          color="success"
          icon="i-lucide-check"
          size="sm"
          :title="`${fTglP(b.catatan.ucap)}${b.catatan.ucapOleh ? ` oleh ${b.catatan.ucapOleh}` : ''}`"
        >
          Sudah diucapkan
        </AppStatus>
        <UButton
          v-if="bolehUbah"
          icon="i-lucide-undo-2"
          color="neutral"
          variant="ghost"
          size="sm"
          :loading="sibuk"
          title="Tandai belum diucapkan"
          :aria-label="`Tandai ${nama} belum diucapkan`"
          @click="emit('batal')"
        />
      </template>
      <template v-else-if="b.sisa === 0 && bolehUbah">
        <!-- A link, not window.open: no browser blocks it as a pop-up. -->
        <UButton
          v-if="punyaHp"
          label="Ucapkan"
          icon="i-lucide-message-circle"
          color="success"
          size="sm"
          :to="waTautan(b.c.hp, pesan)"
          target="_blank"
          rel="noopener"
          :loading="sibuk"
          @click="ucapkan"
        />
        <UButton
          v-else
          label="Tanpa nomor"
          color="neutral"
          variant="outline"
          size="sm"
          disabled
        />
      </template>
      <!-- Before the day (or without the right to mark it): a plain chat, nothing is noted as greeted. -->
      <UButton
        v-else-if="punyaHp"
        label="WA"
        icon="i-lucide-message-circle"
        color="success"
        variant="soft"
        size="sm"
        class="normal-case"
        :to="waTautan(b.c.hp, b.sisa === 0 ? pesan : menjelang)"
        target="_blank"
        rel="noopener"
        :title="b.sisa === 0 ? 'Buka WhatsApp' : 'Tawarkan perayaan lewat WhatsApp'"
        :aria-label="`WhatsApp ${nama}`"
      />
      <span
        v-else
        class="text-xs text-muted"
      >Tanpa nomor WA</span>
    </div>
  </component>
</template>
