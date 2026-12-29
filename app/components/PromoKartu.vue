<!--
  The card the team sees for one program: the headline benefit on a gold stub, then what, when and how.
  `pv` = the preview beside the form (no status, no actions). `instr` adds what my division does.
-->
<script setup lang="ts">
import type { KiniWib, PromoIsi, PromoProgram, PromoState } from '~/utils/promo-voucher'
import {
  DIVISI_PROMO, divisiKu, FASE_PROMO, faseP, hariT, instrP, JENIS_PROMO, jamR, KANAL_PROMO, manfaatS, manfaatT,
  namaMitra, segeraP, waktuP,
} from '~/utils/promo-voucher'

const props = defineProps<{
  p: PromoIsi | PromoProgram
  st: PromoState
  kini: KiniWib
  pv?: boolean
  instr?: boolean
}>()

const data = computed(() => ('hitung' in props.p ? props.p : null))
const fase = computed(() => (data.value ? faseP(data.value, props.kini) : null))
const waktu = computed(() => (data.value ? waktuP(data.value, props.kini) : null))
const segera = computed(() => (data.value ? segeraP(data.value, props.st.set, props.kini) : []))
const divisi = computed(() => divisiKu(props.p, props.st.saya)[0] ?? 'kasir')
const syarat = computed(() => {
  const s = [hariT(props.p.syarat.hari), jamR(props.p), props.p.syarat.kanal.map(k => KANAL_PROMO[k]).join(', ')]
  if (props.p.syarat.min) s.push(`Min ${rupiah(props.p.syarat.min)}`)
  if (props.p.syarat.member) s.push('Khusus member')
  return s.filter(Boolean).join(' · ')
})
const mitra = computed(() => namaMitra(props.st, props.p.mitra))
const bisaCatat = computed(() => bisaPromo(props.st.saya, 'catat'))
</script>

<template>
  <article class="flex overflow-hidden rounded-xl border border-default bg-default">
    <div class="flex w-24 shrink-0 flex-col items-center justify-center gap-1.5 border-e border-dashed border-default bg-muted px-2 py-3 text-center sm:w-28">
      <b class="font-display text-xl font-extrabold leading-tight text-gold-deep break-words">{{ manfaatS(p) || '—' }}</b>
      <span class="flex flex-col items-center gap-0.5 text-[11px] font-semibold text-muted">
        <UIcon
          :name="JENIS_PROMO[p.jenis].i"
          class="size-4"
        />{{ JENIS_PROMO[p.jenis].n }}
      </span>
    </div>
    <div class="min-w-0 flex-1 p-3.5">
      <div class="mb-1.5 flex flex-wrap items-center gap-1.5">
        <template v-if="!pv && fase">
          <AppStatus
            v-if="fase === 'jalan' && waktu?.ok"
            color="success"
            icon="i-lucide-check"
            size="sm"
          >
            Berlaku sekarang
          </AppStatus>
          <AppStatus
            v-else-if="fase === 'jalan'"
            icon="i-lucide-clock"
            size="sm"
            class="whitespace-normal"
          >
            {{ waktu?.m }}
          </AppStatus>
          <AppStatus
            v-else
            :color="FASE_PROMO[fase].color"
            :icon="FASE_PROMO[fase].i"
            size="sm"
          >
            {{ FASE_PROMO[fase].n }}
          </AppStatus>
        </template>
        <AppStatus
          v-for="x in segera"
          :key="x"
          color="warning"
          icon="i-lucide-triangle-alert"
          size="sm"
        >
          {{ x }}
        </AppStatus>
        <span class="ms-auto text-xs text-muted">{{ data?.kode ?? 'Kode otomatis' }}</span>
      </div>
      <h4 class="normal-case font-display text-base font-bold leading-snug text-highlighted">
        <NuxtLink
          v-if="data && !pv"
          :to="`/promo/program/${data.id}`"
          class="hover:underline"
        >
          {{ p.nama }}
        </NuxtLink>
        <template v-else>
          {{ p.nama || 'Nama program' }}
        </template>
      </h4>
      <p class="mt-0.5 text-sm font-semibold text-highlighted">
        {{ manfaatT(p) }}
        <template v-if="p.kodeMode === 'umum'">
          · kode <code class="rounded bg-shell px-1">{{ p.kodeUmum || '…' }}</code>
        </template>
        <template v-else-if="p.kodeMode === 'unik'">
          · kode voucher unik
        </template>
      </p>
      <p class="mt-0.5 text-xs text-muted">
        {{ syarat }}
      </p>
      <p
        v-if="p.syarat.bukti"
        class="mt-1.5 flex items-start gap-1.5 text-xs text-muted"
      >
        <UIcon
          name="i-lucide-eye"
          class="mt-0.5 size-3.5 shrink-0"
        />Cek {{ p.syarat.bukti }}
      </p>
      <p
        v-if="mitra"
        class="mt-1 flex items-start gap-1.5 text-xs text-muted"
      >
        <UIcon
          name="i-lucide-handshake"
          class="mt-0.5 size-3.5 shrink-0"
        />Kolaborasi dengan {{ mitra }}
      </p>
      <div
        v-if="instr"
        class="mt-2.5 rounded-field bg-muted p-2.5 text-xs leading-relaxed text-highlighted"
      >
        <p class="mb-0.5 font-bold text-gold-deep">
          Yang dilakukan {{ DIVISI_PROMO[divisi] }}
        </p>
        <p class="whitespace-pre-line">
          {{ instrP(p, divisi) }}
        </p>
      </div>
      <div
        v-if="data && !pv"
        class="mt-2.5 flex items-center gap-3"
      >
        <PromoKuota
          :p="data"
          :ingat="st.set.ingatKuota"
        />
        <UButton
          v-if="bisaCatat && fase === 'jalan'"
          size="sm"
          :color="waktu?.ok ? 'primary' : 'neutral'"
          :variant="waktu?.ok ? 'solid' : 'outline'"
          :disabled="!waktu?.ok"
          :to="waktu?.ok ? { path: '/promo/cek', query: { program: data.id } } : undefined"
        >
          Pakai
        </UButton>
        <UButton
          v-else
          size="sm"
          color="neutral"
          variant="outline"
          :to="`/promo/program/${data.id}`"
        >
          Detail
        </UButton>
      </div>
    </div>
  </article>
</template>
