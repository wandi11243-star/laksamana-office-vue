<!--
  Event detail › Overview: the briefing as one read-only summary laid out like
  Marketing's "Rangkuman Event" (owner request, Dec 2026) — brand header, a
  grey facts box, the fill bar, the Poin Penting box, then one block per
  section with its E.n pill and label–value rows. Empty sections are left out.
  Ready to print / save as PDF.
-->
<script setup lang="ts">
import type { BriefingEvent } from '~/utils/event-briefing'
import { BENTUK_KERJASAMA, baris, bayarEvent, seksiBriefing } from '~/utils/event-briefing'
import { fmtTglEms, jamWIB } from '~/utils/event-hitung'
import { rupiah } from '~/utils/format'

const props = defineProps<{
  acara: Record<string, unknown>
  b: BriefingEvent
  rundown: { time?: string, endtime?: string, activity?: string, pic?: string, notes?: string }[]
  /** Fill summary from the page (same numbers as the Ringkasan Pengisian card). */
  isi: number
  total: number
}>()

const pct = computed(() => (props.total ? Math.round(props.isi / props.total * 100) : 0))
const jam = computed(() => {
  const a = jamWIB(props.acara.start_datetime as string)
  const z = jamWIB(props.acara.end_datetime as string)
  return `${a && a !== '—' ? a : '—'}${z && z !== '—' ? ` – ${z}` : ''} WIB`
})
const rundown = computed(() => props.rundown.filter(r => r.time || r.activity))
const kontak = computed(() => props.b.kontak.filter(k => k.peran || k.nama))
const bentuk = computed(() => {
  const m = props.b.mitra
  const t = BENTUK_KERJASAMA.find(x => x.v === m.bentuk)?.t ?? ''
  if (m.bentuk === 'bagihasil') return `${t} — ${m.persen}% untuk Laksamana`
  if (m.bentuk === 'sewa' || m.bentuk === 'minspend') return `${t} — ${rupiah(m.nominal)}`
  return t
})

type Baris = { l: string, v: string }
const r = (l: string, v: unknown): Baris[] => (String(v ?? '').trim() ? [{ l, v: String(v) }] : [])

/** Plain label–value rows per section; tables and pictures are drawn below them. */
const secs = computed(() => {
  const b = props.b
  const a = props.acara
  return seksiBriefing(b).map((s) => {
    let rows: Baris[] = []
    let ada = false
    switch (s.id) {
      case 'dasar':
        rows = [
          ...r('Nama event', a.title),
          ...r('Tanggal acara', fmtTglEms(a.start_datetime as string)),
          ...r('Jam', jam.value),
          ...r('Lokasi', a.venue),
          ...r('Jumlah pax', b.pax ? `${b.pax} orang` : ''),
          ...r('PIC', a.pic),
          ...r('Penyelenggara', b.penyelenggara === 'kerjasama' ? 'Kerjasama' : b.penyelenggara === 'internal' ? 'Internal Laksamana Muda' : ''),
        ]
        break
      case 'mitra':
        rows = [
          ...r('Mitra', b.mitra.nama),
          ...r('PIC mitra', [b.mitra.pic, b.mitra.wa].filter(Boolean).join(' · ')),
          ...r('Bentuk kerjasama', bentuk.value),
          ...r('Dipegang mitra', b.mitra.pegang),
          ...r('Catatan kesepakatan', b.mitra.catatan),
        ]
        break
      case 'tiket':
        rows = [...r('Catatan', b.catatanKategori), ...r('Flow ringkas', b.flowRingkas)]
        ada = b.kategori.length > 0 || b.posterMenu.length > 0 || b.flowImgs.length > 0
        break
      case 'booth':
        rows = r('Ruang artis / VIP', b.ruangArtis)
        ada = b.booth.length > 0
        break
      case 'layout':
        rows = r('Catatan layout & seating plan', b.catatanLayout)
        ada = b.layoutImgs.length > 0
        break
      case 'rundown':
        ada = rundown.value.length > 0 || b.rundownImgs.length > 0
        break
      case 'kontak':
        rows = kontak.value.map(k => ({ l: k.peran || '—', v: [k.nama, k.wa].filter(Boolean).join(' · ') }))
        break
      case 'aturan':
        ada = b.gelangImgs.length > 0 || baris(b.aturan).length > 0
        break
    }
    return { ...s, rows, tampil: rows.length > 0 || ada }
  }).filter(s => s.tampil)
})
</script>

<template>
  <article class="mx-auto w-full max-w-[860px] rounded-xl border border-default bg-default p-4 text-sm sm:p-6 print:max-w-none print:rounded-none print:border-0 print:shadow-none">
    <header class="mb-4 flex flex-wrap items-center gap-3 border-b-4 border-brand-yellow pb-4">
      <img
        src="/mark.png"
        alt=""
        class="size-11 shrink-0 object-contain"
      >
      <div class="min-w-[160px] flex-1">
        <p class="font-display text-xl font-bold text-highlighted">
          Laksamana Muda
        </p>
        <p class="text-[10px] tracking-[0.2em] text-yellow-dark">
          COFFEE &amp; LIVE SPACE
        </p>
      </div>
      <div class="min-w-[180px] text-right">
        <p class="text-[10px] font-bold tracking-[0.15em] text-yellow-dark">
          BRIEFING EVENT
        </p>
        <p class="mt-1 font-display text-lg font-bold text-highlighted">
          {{ acara.title || '—' }}
        </p>
        <p class="text-xs text-muted">
          {{ fmtTglEms(acara.start_datetime as string) }}
        </p>
      </div>
    </header>

    <div class="mb-3 grid gap-x-6 gap-y-1 rounded-lg bg-muted px-4 py-3 text-sm sm:grid-cols-2">
      <p><b>PIC</b> · {{ acara.pic || '—' }}</p>
      <p><b>Status</b> · {{ acara.status || '—' }}</p>
      <p><b>Kategori</b> · {{ acara.category || '—' }}</p>
      <p><b>Tiket</b> · {{ bayarEvent(acara) === 'berbayar' ? 'Berbayar' : 'Free' }}</p>
      <p><b>Estimasi</b> · {{ b.pax || '—' }} pax</p>
      <p><b>Penyelenggara</b> · {{ b.penyelenggara === 'kerjasama' ? `Kerjasama${b.mitra.nama ? ` — ${b.mitra.nama}` : ''}` : 'Internal' }}</p>
    </div>
    <div class="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted">
      <div class="h-1.5 w-64 max-w-full overflow-hidden rounded-full bg-ink-200">
        <div
          class="h-full bg-brand-yellow"
          :style="{ width: `${pct}%` }"
        />
      </div>
      <span class="num"><b class="text-highlighted">{{ isi }}</b> dari {{ total }} isian terisi ({{ pct }}%)</span>
    </div>
    <div
      v-if="b.poinPenting.trim()"
      class="mb-4 rounded-r-lg border-l-4 border-yellow-deep bg-yellow-light px-4 py-3 text-sm"
    >
      <p class="mb-1 text-[10px] font-bold tracking-[0.14em] text-yellow-dark">
        POIN PENTING
      </p>
      <p
        v-for="(x, i) in baris(b.poinPenting)"
        :key="i"
        class="leading-relaxed"
      >
        • {{ x }}
      </p>
    </div>

    <section
      v-for="s in secs"
      :key="s.id"
      class="mb-5 break-inside-avoid last:mb-0"
    >
      <h3 class="mb-2 flex items-center gap-2 border-b border-default pb-2 text-sm font-semibold text-highlighted">
        <span class="flex h-6 min-w-10 items-center justify-center rounded-md bg-yellow-light px-2 text-xs font-bold text-yellow-dark num">
          {{ s.n }}
        </span>
        {{ s.title }}
      </h3>

      <dl
        v-if="s.rows.length"
        class="divide-y divide-default"
      >
        <div
          v-for="(x, i) in s.rows"
          :key="i"
          class="grid gap-1 py-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4"
        >
          <dt class="text-muted">
            {{ x.l }}
          </dt>
          <dd class="whitespace-pre-line font-semibold text-highlighted">
            {{ x.v }}
          </dd>
        </div>
      </dl>

      <!-- E.3: category table, menu posters, entry-flow pictures -->
      <template v-if="s.id === 'tiket'">
        <div
          v-if="b.kategori.length"
          class="mt-2 overflow-x-auto"
        >
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="bg-muted">
                <th class="border border-default px-2 py-1.5">
                  Kategori
                </th>
                <th class="border border-default px-2 py-1.5">
                  Area
                </th>
                <th class="border border-default px-2 py-1.5">
                  Paket / voucher
                </th>
                <th class="border border-default px-2 py-1.5">
                  Harga
                </th>
                <th class="border border-default px-2 py-1.5">
                  Pax
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(k, i) in b.kategori"
                :key="i"
              >
                <td class="border border-default px-2 py-1.5 font-semibold">
                  {{ k.nama || '—' }}
                </td>
                <td class="border border-default px-2 py-1.5">
                  {{ k.area || '—' }}
                </td>
                <td class="border border-default px-2 py-1.5">
                  {{ k.paket || '—' }}
                </td>
                <td class="border border-default px-2 py-1.5 num">
                  {{ k.free ? 'Free entry' : k.harga ? rupiah(k.harga) : '—' }}
                </td>
                <td class="border border-default px-2 py-1.5">
                  {{ k.kuota || '—' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <template v-if="b.posterMenu.length">
          <p class="mb-2 mt-4 font-semibold text-muted">
            Paket F&B
          </p>
          <EventBriefingGambar :daftar="b.posterMenu" />
        </template>
        <template v-if="b.flowImgs.length">
          <p class="mb-2 mt-4 font-semibold text-muted">
            Flow masuk
          </p>
          <EventBriefingGambar :daftar="b.flowImgs" />
        </template>
      </template>

      <!-- E.4: booths -->
      <div
        v-else-if="s.id === 'booth' && b.booth.length"
        class="mt-2 overflow-x-auto"
      >
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="bg-muted">
              <th class="border border-default px-2 py-1.5">
                Area / booth
              </th>
              <th class="border border-default px-2 py-1.5">
                PIC & man power
              </th>
              <th class="border border-default px-2 py-1.5">
                Posisi
              </th>
              <th class="border border-default px-2 py-1.5">
                Kebutuhan
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(x, i) in b.booth"
              :key="i"
              class="align-top"
            >
              <td class="border border-default px-2 py-1.5">
                <b>{{ x.area || '—' }}</b><span class="block">{{ x.booth }}</span>
              </td>
              <td class="whitespace-pre-line border border-default px-2 py-1.5">
                {{ [x.pic && `PIC: ${x.pic}`, x.manPower].filter(Boolean).join('\n') || '—' }}
              </td>
              <td class="border border-default px-2 py-1.5">
                {{ x.posisi || '—' }}
              </td>
              <td class="whitespace-pre-line border border-default px-2 py-1.5">
                {{ x.kebutuhan || '—' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <EventBriefingGambar
        v-else-if="s.id === 'layout'"
        :daftar="b.layoutImgs"
        class="mt-2"
      />

      <template v-else-if="s.id === 'rundown'">
        <EventBriefingGambar
          :daftar="b.rundownImgs"
          class="mt-2"
        />
        <table
          v-if="rundown.length"
          class="w-full border-collapse text-left"
        >
          <thead>
            <tr class="bg-muted">
              <th class="border border-default px-2 py-1.5">
                Waktu
              </th>
              <th class="border border-default px-2 py-1.5">
                Kegiatan
              </th>
              <th class="border border-default px-2 py-1.5">
                PIC
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(x, i) in rundown"
              :key="i"
            >
              <td class="whitespace-nowrap border border-default px-2 py-1.5 num">
                {{ x.time }}{{ x.endtime ? ` – ${x.endtime}` : '' }}
              </td>
              <td class="border border-default px-2 py-1.5">
                {{ x.activity }}<span
                  v-if="x.notes"
                  class="block text-xs text-muted"
                >{{ x.notes }}</span>
              </td>
              <td class="border border-default px-2 py-1.5">
                {{ x.pic }}
              </td>
            </tr>
          </tbody>
        </table>
      </template>

      <template v-else-if="s.id === 'aturan'">
        <EventBriefingGambar
          :daftar="b.gelangImgs"
          class="mt-2"
        />
        <template v-if="baris(b.aturan).length">
          <p class="mb-1 mt-3 font-semibold text-muted">
            Syarat masuk & aturan acara
          </p>
          <ul class="list-disc space-y-0.5 pl-5">
            <li
              v-for="(x, i) in baris(b.aturan)"
              :key="i"
            >
              {{ x }}
            </li>
          </ul>
        </template>
      </template>
    </section>
  </article>
</template>
