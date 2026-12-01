<!--
  Event › Dashboard (owner request, Dec 2026: "mirip seperti Marketing").
  Greeting + "Event Baru", four cards, the status tiles, the talent-schedule
  warning (today … H+3), Upcoming Event · 7 Hari on the left and Pendapatan
  6 Bulan on the right. The old dashboard (period filter, stat & insight
  cards, attention list) is the Ringkasan tab of Report & Analytics.

  Jadwal talent belum diisi: per day, every category of Jam Talent with a slot
  that weekday but no talent scheduled and not marked off (utils/event-jadwal
  jadwalKosong). Each day can be filled (Talent Schedule) or marked off.
-->
<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { Acara } from '~/composables/useEvent'
import { useJadwalOff, useJamTalentDoc, useStateEvent } from '~/composables/useEvent'
import { jadwalKosong } from '~/utils/event-jadwal'
import type { SlotKosong } from '~/utils/event-jadwal'
import { tglWIB } from '~/utils/event-hitung'
import { BULAN, angka, hariIni, rupiah, tglPanjang } from '~/utils/format'
import { geserBulan, hariKe } from '~/utils/kalender'
import { bolehBukaEvent, bolehUbahEvent, peranEvent } from '~/utils/layar/event'
import { STATUS_IKON_EVENT, STATUS_WARNA_EVENT } from '~/utils/status-event'
import EventOffSheet from '~/widgets/event/EventOffSheet.vue'

definePageMeta({ access: ['event'] })

const router = useRouter()
const me = useMe()
const peran = computed(() => peranEvent(me.value))
const { data: state, error, status } = useStateEvent()
const { data: jam } = useJamTalentDoc()
const { data: off } = useJadwalOff()
const s = computed(() => state.value?.data ?? null)
const statMemuat = computed(() => !s.value && (status.value === 'pending' || status.value === 'idle'))

const hari = hariIni()
const bulanIni = hari.slice(0, 7)
const namaDepan = computed(() => String(me.value?.name ?? '').split(' ')[0])
const bolehBuat = computed(() => bolehUbahEvent('planning', peran.value))
const bolehJadwal = computed(() => bolehBukaEvent('schedule', peran.value))
const bolehOff = computed(() => bolehUbahEvent('schedule', peran.value))

const acara = computed(() => s.value?.events ?? [])
const jadwal = computed(() => s.value?.schedules ?? [])
const order = computed(() => s.value?.orders ?? [])
const tglAcara = (e: Acara) => tglWIB(e.start_datetime)

// ---- four cards ----
const evHariIni = computed(() => acara.value.filter(e => tglAcara(e) === hari && e.status !== 'Cancelled'))
const talentHariIni = computed(() => jadwal.value.filter(j => j.date === hari && j.status !== 'Cancelled'))
/** Paid ticket orders of events held in a month (the rule of the old money chart, omzetPerBulan). */
const pendapatan = (ym: string) => {
  const bulanEv = new Map(acara.value.map(e => [e.id, tglAcara(e).slice(0, 7)]))
  return order.value
    .filter(o => o.payment_status === 'Paid' && bulanEv.get(o.event_id ?? '') === ym)
    .reduce((a, o) => a + (Number(o.total) || 0), 0)
}
const revBulan = computed(() => pendapatan(bulanIni))

// ---- talent schedule still empty, today … H+3 ----
const kosong = computed(() => jadwalKosong(jam.value, off.value.doc, jadwal.value, hari, 4))
const kosongPerHari = computed(() => {
  const m = new Map<string, SlotKosong[]>()
  for (const k of kosong.value) m.set(k.tgl, [...(m.get(k.tgl) ?? []), k])
  return [...m.entries()].map(([tgl, isi]) => ({ tgl, isi }))
})
const adaJamTalent = computed(() => Object.keys(jam.value.kategori).length > 0)
const hMinus = (tgl: string) => {
  const d = hariKe(tgl) - hariKe(hari)
  return d === 0 ? 'Hari ini' : d === 1 ? 'Besok' : `H-${d}`
}
const offTgl = ref('')
const offBuka = ref(false)
function bukaOff(tgl: string) {
  offTgl.value = tgl
  offBuka.value = true
}

// ---- status tiles ----
const STATUS = ['Planning', 'Prospect', 'Approval', 'Upcoming', 'Event Done', 'Cancelled'] as const
const tally = computed(() => {
  const t = Object.fromEntries(STATUS.map(x => [x, 0])) as Record<string, number>
  for (const e of acara.value) if (t[e.status] !== undefined) t[e.status]!++
  return t
})

// ---- Upcoming 7 hari ----
const upcoming = computed(() => acara.value
  .filter((e) => {
    if (e.status === 'Cancelled' || e.status === 'Event Done') return false
    const t = tglAcara(e)
    if (!t) return false
    const d = hariKe(t) - hariKe(hari)
    return d >= 0 && d <= 7
  })
  .sort((a, b) => String(a.start_datetime ?? '').localeCompare(String(b.start_datetime ?? ''))))
const jamAcara = (e: Acara) => String(e.start_datetime ?? '').match(/T(\d{2}:\d{2})/)?.[1] ?? ''
const kolom: TableColumn<Acara>[] = [
  { id: 'acara', header: 'Event' },
  { id: 'tanggal', header: 'Tanggal' },
  { id: 'pic', header: 'PIC' },
  { id: 'status', header: 'Status' },
]

// ---- Pendapatan 6 bulan ----
const grafik = computed(() => {
  const data = Array.from({ length: 6 }, (_, i) => {
    const kunci = geserBulan(bulanIni, i - 5)
    return { kunci, nilai: pendapatan(kunci), kini: kunci === bulanIni }
  })
  const maks = Math.max(1, ...data.map(x => x.nilai))
  return data.map(x => ({ ...x, label: BULAN[+x.kunci.slice(5, 7) - 1]!.slice(0, 3), tinggi: Math.round(x.nilai / maks * 100) }))
})
</script>

<template>
  <EventGerbang lihat="dashboard">
    <AppPage
      :title="`Selamat datang, ${namaDepan}`"
      description="Ini yang perlu perhatianmu hari ini."
    >
      <template
        v-if="bolehBuat"
        #actions
      >
        <UButton
          label="Event Baru"
          icon="i-lucide-plus"
          to="/event/events?tab=rencana&baru=1"
        />
      </template>

      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :title="apiErrorMessage(error)"
        class="mb-5"
      />

      <AppStatGrid
        :loading="statMemuat"
        :count="4"
      >
        <AppStat
          label="Event Hari Ini"
          :value="evHariIni.length"
          icon="i-lucide-calendar-check"
          :sub="evHariIni.length ? evHariIni.map(e => e.title).join(', ') : 'Tidak ada event'"
        />
        <AppStat
          label="Talent Tampil Hari Ini"
          :value="talentHariIni.length"
          icon="i-lucide-mic-vocal"
          tone="info"
          sub="jadwal talent hari ini"
        />
        <AppStat
          label="Pendapatan Bulan Ini"
          :value="rupiah(revBulan)"
          icon="i-lucide-wallet"
          tone="success"
          :sub="`${BULAN[+bulanIni.slice(5, 7) - 1]} (berjalan) · tiket lunas`"
        />
        <AppStat
          label="Jadwal Talent Kosong"
          :value="kosong.length"
          icon="i-lucide-triangle-alert"
          :tone="kosong.length ? 'warning' : 'success'"
          :sub="kosong.length ? 'slot sampai H-3 belum diisi' : 'sampai H-3 sudah lengkap'"
        />
      </AppStatGrid>

      <div class="mb-2.5 flex items-center justify-between px-0.5">
        <p class="text-xs font-bold tracking-wider text-muted uppercase">
          Status Event
        </p>
        <UBadge
          :label="`Total ${acara.length} event`"
          color="neutral"
          variant="soft"
        />
      </div>
      <div class="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div
          v-for="st in STATUS"
          :key="st"
          class="rounded-panel border border-default bg-default p-3 shadow-panel"
        >
          <AppStatus
            :color="STATUS_WARNA_EVENT[st]"
            :icon="STATUS_IKON_EVENT[st]"
            size="sm"
          >
            {{ st }}
          </AppStatus>
          <p class="num mt-2 font-display text-2xl font-bold text-highlighted">
            {{ tally[st] }}
          </p>
          <p class="text-xs text-muted">
            event
          </p>
        </div>
      </div>

      <AppPanel
        v-if="bolehJadwal"
        title="Jadwal Talent Belum Diisi"
        :count="kosong.length ? `${kosong.length} slot` : undefined"
        class="mb-5"
      >
        <p
          v-if="!adaJamTalent"
          class="text-sm text-muted"
        >
          Jam Talent belum diatur, jadi belum diketahui kategori mana yang wajib ada tiap hari.
          Atur di <NuxtLink
            to="/event/jam-talent"
            class="font-semibold text-highlighted underline"
          >Jam Talent</NuxtLink>.
        </p>
        <p
          v-else-if="!kosongPerHari.length"
          class="flex items-center gap-2 text-sm text-success"
        >
          <UIcon
            name="i-lucide-check"
            class="size-4"
          />
          Hari ini sampai H-3 semua kategori sudah ada talentnya atau ditandai off.
        </p>
        <ul
          v-else
          class="divide-y divide-default"
        >
          <li
            v-for="d in kosongPerHari"
            :key="d.tgl"
            class="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
          >
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-highlighted">
                {{ tglPanjang(d.tgl) }}
                <span class="ms-1 text-xs font-semibold text-warning">{{ hMinus(d.tgl) }}</span>
              </p>
              <div class="mt-1 flex flex-wrap gap-1.5">
                <UBadge
                  v-for="k in d.isi"
                  :key="k.kategori"
                  color="warning"
                  variant="soft"
                  :label="`${k.kategori} · ${k.slot.nama} ${k.slot.mulai}–${k.slot.selesai}`"
                />
              </div>
            </div>
            <div class="flex shrink-0 gap-2">
              <UButton
                label="Isi jadwal"
                icon="i-lucide-calendar-plus"
                size="sm"
                color="neutral"
                variant="outline"
                :to="`/event/schedule?tgl=${d.tgl}`"
              />
              <UButton
                v-if="bolehOff"
                label="Set off"
                icon="i-lucide-moon"
                size="sm"
                color="neutral"
                variant="outline"
                @click="bukaOff(d.tgl)"
              />
            </div>
          </li>
        </ul>
      </AppPanel>

      <div class="grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
        <AppPanel
          title="Upcoming Event · 7 Hari"
          :count="`${upcoming.length} event`"
          flush
        >
          <p
            v-if="!upcoming.length"
            class="p-6 text-center text-sm text-muted"
          >
            Belum ada event dalam 7 hari ke depan.
          </p>
          <template v-else>
            <UTable
              :data="upcoming"
              :columns="kolom"
              class="hidden lg:block"
              :ui="{ tr: 'cursor-pointer' }"
              @select="(_e: Event, r: { original: Acara }) => router.push(`/event/events/${r.original.id}`)"
            >
              <template #acara-cell="{ row }">
                <p class="font-semibold text-highlighted">
                  {{ row.original.title }}
                </p>
                <p class="text-xs text-muted">
                  {{ row.original.venue || '—' }}
                </p>
              </template>
              <template #tanggal-cell="{ row }">
                <p class="num">
                  {{ tglPanjang(tglAcara(row.original)) }}{{ jamAcara(row.original) ? ` · ${jamAcara(row.original)}` : '' }}
                </p>
                <p class="text-xs text-muted">
                  {{ hMinus(tglAcara(row.original)) }}
                </p>
              </template>
              <template #pic-cell="{ row }">
                {{ row.original.pic || '—' }}
              </template>
              <template #status-cell="{ row }">
                <AppStatus
                  :color="STATUS_WARNA_EVENT[row.original.status] ?? 'neutral'"
                  :icon="STATUS_IKON_EVENT[row.original.status]"
                  size="sm"
                >
                  {{ row.original.status }}
                </AppStatus>
              </template>
            </UTable>
            <ul class="divide-y divide-default lg:hidden">
              <li
                v-for="e in upcoming"
                :key="e.id"
              >
                <NuxtLink
                  :to="`/event/events/${e.id}`"
                  class="flex items-start justify-between gap-3 p-4 hover:bg-muted"
                >
                  <div class="min-w-0">
                    <p class="font-semibold text-highlighted">{{ e.title }}</p>
                    <p class="text-xs text-muted">{{ e.venue || '—' }} · PIC {{ e.pic || '—' }}</p>
                    <p class="num text-xs text-muted">{{ tglPanjang(tglAcara(e)) }} · {{ hMinus(tglAcara(e)) }}</p>
                  </div>
                  <AppStatus
                    :color="STATUS_WARNA_EVENT[e.status] ?? 'neutral'"
                    :icon="STATUS_IKON_EVENT[e.status]"
                    size="sm"
                  >
                    {{ e.status }}
                  </AppStatus>
                </NuxtLink>
              </li>
            </ul>
          </template>
        </AppPanel>

        <AppPanel>
          <h3 class="font-semibold text-highlighted">
            Pendapatan 6 Bulan
          </h3>
          <p class="mb-3 text-xs text-muted">
            Dari tiket yang sudah lunas, menurut bulan event · nominal dalam Rupiah.
          </p>
          <div class="grid h-44 grid-cols-6 items-end gap-2">
            <div
              v-for="x in grafik"
              :key="x.kunci"
              class="flex h-full min-w-0 flex-col items-center justify-end gap-1"
              :title="`${x.label}: ${rupiah(x.nilai)}`"
            >
              <span class="num whitespace-nowrap text-center text-[10px] font-semibold leading-tight text-muted sm:text-[11px]">{{ x.nilai ? angka(x.nilai) : '—' }}</span>
              <div
                class="w-full min-h-[3px] rounded-t"
                :class="x.kini ? 'bg-primary-400' : x.nilai ? 'bg-primary-200' : 'bg-muted'"
                :style="{ height: `${x.tinggi}%` }"
              />
              <span
                class="text-xs"
                :class="x.kini ? 'font-bold text-primary-700' : 'text-muted'"
              >{{ x.label }}</span>
            </div>
          </div>
        </AppPanel>
      </div>

      <EventOffSheet
        v-if="offTgl"
        v-model:open="offBuka"
        :tgl="offTgl"
      />
    </AppPage>
  </EventGerbang>
</template>
