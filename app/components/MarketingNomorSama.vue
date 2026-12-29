<!--
  "Nomor ini sudah tercatat" (owner, 24 Dec 2026): under the No. HP field wherever a client is added, so one person is
  not stored twice under two ways of writing one number (0812…, 62812…, +62 812…: hpKunci). Two clients for one
  person split the events and the spending, double the birthday greeting, and a "stop" written on one of them leaves
  the other still getting promos.

  Each match can be taken instead ("Pakai data ini", where the form can switch to it). The tick "Tetap simpan" is the
  deliberate way past, for a number two clients really share (an office line); the forms refuse to save until one of
  the two is chosen, and a client saved past it says so in Log Activity. Shown only while there is a match.
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import { orangMkt, perusahaanMkt } from '~/utils/marketing-profil'

defineProps<{
  /** The clients that already hold the number (klienSeHpMkt). */
  klien: ClientMkt[]
  /** Offer "Pakai data ini". Not while editing a client: joining two clients is another job. */
  bisaPakai?: boolean
  /** The tick's words; "Tetap simpan sebagai klien baru" by default. */
  labelTetap?: string
}>()
const tetap = defineModel<boolean>('tetap', { default: false })
const emit = defineEmits<{ pakai: [c: ClientMkt] }>()
const { data: st } = useStateMkt()

/** More than this and the box lists a count instead: the dev data holds one number on five clients. */
const TAMPIL = 3
/** The company (else the name) over who it is, the number as stored, and the Marketing PIC. */
function baris(c: ClientMkt) {
  const pt = perusahaanMkt(c)
  const pic = st.value.users.find(u => u.id === c.mktPIC)?.name
  return { nama: pt || c.nama, ket: [pt ? orangMkt(c) || 'PIC belum diisi' : 'Perorangan', c.hp, pic ? `PIC ${pic}` : ''].filter(Boolean).join(' · ') }
}
</script>

<template>
  <div
    v-if="klien.length"
    class="rounded-xl bg-warning/10 p-3 text-sm"
    role="status"
  >
    <p class="flex items-start gap-2 font-semibold text-warning">
      <UIcon
        name="i-lucide-triangle-alert"
        class="mt-0.5 size-4 shrink-0"
      />
      {{ klien.length === 1 ? 'Nomor ini sudah tercatat atas nama klien di bawah' : `Nomor ini sudah dipakai ${klien.length} klien` }}
    </p>
    <ul class="mt-2 space-y-2">
      <li
        v-for="c in klien.slice(0, TAMPIL)"
        :key="c.id"
        class="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg bg-default px-3 py-2"
      >
        <div class="min-w-0 flex-1">
          <p class="font-semibold break-words text-highlighted">
            {{ baris(c).nama }}
          </p>
          <p class="text-xs break-words text-muted">
            {{ baris(c).ket }}
          </p>
        </div>
        <UButton
          v-if="bisaPakai"
          label="Pakai data ini"
          icon="i-lucide-user-check"
          size="sm"
          color="neutral"
          variant="outline"
          @click="emit('pakai', c)"
        />
      </li>
    </ul>
    <p
      v-if="klien.length > TAMPIL"
      class="mt-1.5 text-xs text-muted"
    >
      Dan {{ klien.length - TAMPIL }} klien lain. Cari nomornya di Database Klien.
    </p>
    <UCheckbox
      v-model="tetap"
      :label="labelTetap ?? 'Tetap simpan sebagai klien baru'"
      description="Hanya kalau nomornya memang dipakai bersama, misalnya nomor kantor."
      class="mt-3"
    />
  </div>
</template>
