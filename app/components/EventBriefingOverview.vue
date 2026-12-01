<!--
  Event detail › Overview: the briefing as one read-only document laid out like
  the hand-made "DETAIL EVENT - BRIEFING DOCUMENT" papers, ready to print or
  save as PDF. Empty sections are left out so the paper stays short.
-->
<script setup lang="ts">
import type { BriefingEvent } from '~/utils/event-briefing'
import { BENTUK_KERJASAMA, baris } from '~/utils/event-briefing'
import { fmtTglEms, jamWIB } from '~/utils/event-hitung'
import { rupiah } from '~/utils/format'

const props = defineProps<{
  acara: Record<string, unknown>
  b: BriefingEvent
  rundown: { time?: string, endtime?: string, activity?: string, pic?: string, notes?: string }[]
}>()

const jam = computed(() => {
  const a = jamWIB(props.acara.start_datetime as string)
  const z = jamWIB(props.acara.end_datetime as string)
  return `${a && a !== '—' ? a : '—'}${z && z !== '—' ? ` – ${z}` : ''} WIB`
})
const kepala = computed(() => [
  ['Tanggal acara', fmtTglEms(props.acara.start_datetime as string)],
  ['Jumlah pax', props.b.pax ? `${props.b.pax} orang` : '—'],
  ['Jam', jam.value],
  ['Lokasi', String(props.acara.venue || '—')],
  ['PIC', String(props.acara.pic || '—')],
  ['Penyelenggara', props.b.penyelenggara === 'kerjasama' ? `Kerjasama${props.b.mitra.nama ? ` dengan ${props.b.mitra.nama}` : ''}` : 'Internal Laksamana Muda'],
])
const bentuk = computed(() => {
  const m = props.b.mitra
  const t = BENTUK_KERJASAMA.find(x => x.v === m.bentuk)?.t ?? ''
  if (m.bentuk === 'bagihasil') return `${t}: ${m.persen}% untuk Laksamana`
  if (m.bentuk === 'sewa' || m.bentuk === 'minspend') return `${t}: ${rupiah(m.nominal)}`
  return t
})
/** Booths grouped by area, in the order they were typed. */
const perArea = computed(() => {
  const m = new Map<string, BriefingEvent['booth']>()
  for (const r of props.b.booth) {
    const k = r.area.trim() || 'Area lain'
    m.set(k, [...(m.get(k) ?? []), r])
  }
  return [...m.entries()]
})
const kontak = computed(() => props.b.kontak.filter(k => k.peran || k.nama))
const rundown = computed(() => props.rundown.filter(r => r.time || r.activity))

// Section numbers count only what is printed, like the papers (1, 2, 3 …).
const urut = computed(() => {
  const b = props.b
  const ada = {
    mitra: b.penyelenggara === 'kerjasama' && !!(b.mitra.nama || b.mitra.pic || b.mitra.bentuk || b.mitra.pegang),
    poin: baris(b.poinPenting).length > 0,
    kategori: b.kategori.length > 0 || !!b.catatanKategori || b.paket.length > 0 || b.posterMenu.length > 0 || b.flow.length > 0 || !!b.flowRingkas,
    booth: b.booth.length > 0 || !!b.ruangArtis,
    layout: b.layoutImgs.length > 0 || !!b.catatanLayout,
    rundown: rundown.value.length > 0,
    kontak: kontak.value.length > 0,
    aturan: !!b.warnaGelang || b.gelangImgs.length > 0 || baris(b.aturan).length > 0,
  }
  const no: Record<string, number> = {}
  let i = 0
  for (const [k, v] of Object.entries(ada)) if (v) no[k] = ++i
  return no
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
        <p class="text-xs font-bold uppercase tracking-wider text-muted">
          Detail event · Briefing document
        </p>
        <p class="font-display text-xl font-bold text-highlighted">
          {{ acara.title || '(tanpa judul)' }}
        </p>
      </div>
    </header>

    <dl class="mb-5 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
      <div
        v-for="[l, v] in kepala"
        :key="l"
        class="flex gap-2"
      >
        <dt class="w-32 shrink-0 text-muted">
          {{ l }}
        </dt>
        <dd class="font-semibold text-highlighted">
          : {{ v }}
        </dd>
      </div>
    </dl>

    <section
      v-if="urut.poin"
      class="mb-5 break-inside-avoid rounded-field border-l-4 border-brand-yellow bg-elevated/60 p-3"
    >
      <h3 class="mb-2 font-bold text-highlighted">
        {{ urut.poin }}. Poin penting
      </h3>
      <ul class="list-disc pl-5">
        <li
          v-for="(x, i) in baris(b.poinPenting)"
          :key="i"
        >
          {{ x }}
        </li>
      </ul>
    </section>

    <section
      v-if="urut.mitra"
      class="mb-5 break-inside-avoid"
    >
      <h3 class="mb-2 font-bold text-highlighted">
        {{ urut.mitra }}. Mitra kerjasama
      </h3>
      <ul class="space-y-1 pl-4">
        <li v-if="b.mitra.nama">
          Mitra: <b>{{ b.mitra.nama }}</b>
        </li>
        <li v-if="b.mitra.pic">
          PIC mitra: {{ b.mitra.pic }}{{ b.mitra.wa ? ` (${b.mitra.wa})` : '' }}
        </li>
        <li v-if="bentuk">
          {{ bentuk }}
        </li>
        <li
          v-if="b.mitra.pegang"
          class="whitespace-pre-line"
        >
          Dipegang mitra: {{ b.mitra.pegang }}
        </li>
        <li
          v-if="b.mitra.catatan"
          class="whitespace-pre-line"
        >
          Catatan: {{ b.mitra.catatan }}
        </li>
      </ul>
    </section>

    <section
      v-if="urut.kategori"
      class="mb-5 break-inside-avoid"
    >
      <h3 class="mb-2 font-bold text-highlighted">
        {{ urut.kategori }}. Kategori, paket F&B & flow masuk
      </h3>
      <div
        v-if="b.kategori.length"
        class="overflow-x-auto"
      >
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="bg-elevated">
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
                Jumlah pax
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
      <p
        v-if="b.catatanKategori"
        class="mt-2 whitespace-pre-line text-muted"
      >
        Catatan: {{ b.catatanKategori }}
      </p>
      <p
        v-if="b.paket.length || b.posterMenu.length"
        class="mb-2 mt-4 font-semibold"
      >
        Paket F&B
      </p>
      <EventBriefingGambar :daftar="b.posterMenu" />
      <div
        v-for="(p, i) in b.paket"
        :key="i"
        class="mb-3 break-inside-avoid rounded-field border border-default p-3"
      >
        <p class="font-bold text-highlighted">
          {{ p.nama || `Paket ${i + 1}` }}
        </p>
        <p class="text-muted">
          {{ [p.pax && `${p.pax} pax`, p.jam && `disajikan ${p.jam} WIB`, p.lokasi].filter(Boolean).join(' · ') }}
        </p>
        <div class="mt-2 grid gap-3 sm:grid-cols-2">
          <div v-if="p.makanan.some(m => m.menu)">
            <p class="font-semibold">
              Makanan
            </p>
            <ul class="list-disc pl-5">
              <li
                v-for="(m, j) in p.makanan.filter(x => x.menu)"
                :key="j"
              >
                <span
                  v-if="m.kategori"
                  class="text-muted"
                >{{ m.kategori }}: </span>{{ m.menu }}
              </li>
            </ul>
          </div>
          <div v-if="baris(p.minuman).length">
            <p class="font-semibold">
              Minuman
            </p>
            <ul class="list-disc pl-5">
              <li
                v-for="(m, j) in baris(p.minuman)"
                :key="j"
              >
                {{ m }}
              </li>
            </ul>
          </div>
        </div>
        <p
          v-if="p.catatan"
          class="mt-2 whitespace-pre-line"
        >
          <b>Catatan operasional:</b> {{ p.catatan }}
        </p>
      </div>
      <p
        v-if="b.flow.length || b.flowRingkas"
        class="mb-2 mt-4 font-semibold"
      >
        Flow masuk pengunjung
      </p>
      <div
        v-for="(f, i) in b.flow"
        :key="i"
        class="mb-2 break-inside-avoid"
      >
        <p class="font-semibold">
          {{ i + 1 }}. {{ f.jalur || 'Jalur' }}
        </p>
        <ul class="list-disc pl-10">
          <li
            v-for="(l, j) in baris(f.langkah)"
            :key="j"
          >
            {{ l }}
          </li>
        </ul>
      </div>
      <p v-if="b.flowRingkas">
        <b>Flow ringkas:</b> {{ b.flowRingkas }}
      </p>
    </section>

    <section
      v-if="urut.booth"
      class="mb-5"
    >
      <h3 class="mb-2 font-bold text-highlighted">
        {{ urut.booth }}. Persiapan area & kebutuhan event
      </h3>
      <div
        v-for="([area, rows], i) in perArea"
        :key="area"
        class="mb-3 break-inside-avoid"
      >
        <p class="font-semibold">
          {{ i + 1 }}. {{ area }}
        </p>
        <ul class="space-y-2 pl-5">
          <li
            v-for="(r, j) in rows"
            :key="j"
          >
            <b>{{ r.booth || 'Booth' }}</b>
            <ul class="list-[lower-alpha] pl-5 text-muted">
              <li v-if="r.pic">
                PIC: {{ r.pic }}
              </li>
              <li
                v-if="r.manPower"
                class="whitespace-pre-line"
              >
                Man power: {{ r.manPower }}
              </li>
              <li v-if="r.posisi">
                Posisi: {{ r.posisi }}
              </li>
              <li
                v-if="r.kebutuhan"
                class="whitespace-pre-line"
              >
                Kebutuhan: {{ r.kebutuhan }}
              </li>
            </ul>
          </li>
        </ul>
      </div>
      <p
        v-if="b.ruangArtis"
        class="whitespace-pre-line"
      >
        <b>Ruang artis / VIP:</b> {{ b.ruangArtis }}
      </p>
    </section>

    <section
      v-if="urut.layout"
      class="mb-5"
    >
      <h3 class="mb-2 font-bold text-highlighted">
        {{ urut.layout }}. Layout & seating plan
      </h3>
      <EventBriefingGambar :daftar="b.layoutImgs" />
      <p
        v-if="b.catatanLayout"
        class="mt-1 whitespace-pre-line"
      >
        {{ b.catatanLayout }}
      </p>
    </section>

    <section
      v-if="urut.rundown"
      class="mb-5 break-inside-avoid"
    >
      <h3 class="mb-2 font-bold text-highlighted">
        {{ urut.rundown }}. Rundown
      </h3>
      <table class="w-full border-collapse text-left">
        <thead>
          <tr class="bg-elevated">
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
            v-for="(r, i) in rundown"
            :key="i"
          >
            <td class="whitespace-nowrap border border-default px-2 py-1.5 num">
              {{ r.time }}{{ r.endtime ? ` – ${r.endtime}` : '' }}
            </td>
            <td class="border border-default px-2 py-1.5">
              {{ r.activity }}<span
                v-if="r.notes"
                class="block text-xs text-muted"
              >{{ r.notes }}</span>
            </td>
            <td class="border border-default px-2 py-1.5">
              {{ r.pic }}
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section
      v-if="urut.kontak"
      class="mb-5 break-inside-avoid"
    >
      <h3 class="mb-2 font-bold text-highlighted">
        {{ urut.kontak }}. Kontak penting
      </h3>
      <ul class="list-[lower-alpha] pl-5">
        <li
          v-for="(k, i) in kontak"
          :key="i"
        >
          {{ k.peran || '—' }}: <b>{{ k.nama }}</b>{{ k.wa ? ` (${k.wa})` : '' }}
        </li>
      </ul>
    </section>

    <section
      v-if="urut.aturan"
      class="break-inside-avoid"
    >
      <h3 class="mb-2 font-bold text-highlighted">
        {{ urut.aturan }}. Gelang & aturan masuk
      </h3>
      <p
        v-if="b.warnaGelang"
        class="mb-2"
      >
        <b>Warna gelang tiket:</b> {{ b.warnaGelang }}
      </p>
      <EventBriefingGambar
        :daftar="b.gelangImgs"
        class="mb-3"
      />
      <ul
        v-if="baris(b.aturan).length"
        class="list-disc pl-5"
      >
        <li
          v-for="(a, i) in baris(b.aturan)"
          :key="i"
        >
          {{ a }}
        </li>
      </ul>
      <p class="mt-4 text-center text-muted">
        Terima kasih, salam hangat Crew Laksamana Muda.
      </p>
    </section>
  </article>
</template>
