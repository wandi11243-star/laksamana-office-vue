<!--
  One briefing section of the event detail (E.1–E.10 minus E.8 Rundown, which
  keeps its own live table on the page). Edits the page's draft through
  v-model; the page saves the whole briefing with one button.
-->
<script setup lang="ts">
import type { BriefingEvent } from '~/utils/event-briefing'
import {
  ATURAN_BAWAAN, BENTUK_KERJASAMA, bayarEvent, boothKosong, flowKosong,
  kategoriKosong, kontakKosong, paketKosong,
} from '~/utils/event-briefing'
import { fmtTglEms, jamWIB } from '~/utils/event-hitung'
import { rupiah } from '~/utils/format'

const props = defineProps<{
  seksi: string
  acara: Record<string, unknown>
  /** false = read-only (no edit right, or Event Done). */
  bisaUbah: boolean
}>()
const b = defineModel<BriefingEvent>({ required: true })
const mati = computed(() => !props.bisaUbah)
const berbayar = computed(() => bayarEvent(props.acara) === 'berbayar')

const waktu = computed(() => {
  const a = jamWIB(props.acara.start_datetime as string)
  const z = jamWIB(props.acara.end_datetime as string)
  return `${a && a !== '—' ? a : '—'}${z && z !== '—' ? ` – ${z}` : ''} WIB`
})

function hapus<T>(l: T[], i: number) {
  l.splice(i, 1)
}
</script>

<template>
  <!-- E.1 Informasi Dasar -->
  <div
    v-if="seksi === 'dasar'"
    class="space-y-4"
  >
    <dl class="grid gap-x-6 gap-y-2.5 rounded-field bg-elevated/60 p-3 text-sm sm:grid-cols-2">
      <div>
        <dt class="text-xs text-muted">
          Tanggal acara
        </dt>
        <dd class="font-semibold text-highlighted">
          {{ fmtTglEms(acara.start_datetime as string) }}
        </dd>
      </div>
      <div>
        <dt class="text-xs text-muted">
          Jam
        </dt>
        <dd class="font-semibold text-highlighted">
          {{ waktu }}
        </dd>
      </div>
      <div>
        <dt class="text-xs text-muted">
          Lokasi
        </dt>
        <dd class="font-semibold text-highlighted">
          {{ acara.venue || '—' }}
        </dd>
      </div>
      <div>
        <dt class="text-xs text-muted">
          PIC
        </dt>
        <dd class="font-semibold text-highlighted">
          {{ acara.pic || '—' }}
        </dd>
      </div>
      <p class="text-xs text-dimmed sm:col-span-2">
        Tanggal, jam, lokasi, dan PIC diubah lewat tombol Edit di atas.
      </p>
    </dl>
    <div class="grid gap-3 sm:grid-cols-2">
      <UFormField
        label="Jumlah pax"
        help="Boleh rentang, mis. 350 - 500."
      >
        <UInput
          v-model="b.pax"
          :disabled="mati"
          placeholder="150 - 250"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Penyelenggara"
        required
      >
        <AppSeg
          v-if="!mati"
          v-model="b.penyelenggara"
          :options="[{ value: 'internal', label: 'Internal Laksamana' }, { value: 'kerjasama', label: 'Kerjasama' }]"
        />
        <p
          v-else
          class="py-1.5 text-sm font-semibold text-highlighted"
        >
          {{ b.penyelenggara === 'kerjasama' ? 'Kerjasama' : b.penyelenggara === 'internal' ? 'Internal Laksamana' : '—' }}
        </p>
      </UFormField>
      <UFormField
        label="Poin penting"
        help="Hal yang wajib diketahui semua tim, satu per baris."
        class="sm:col-span-2"
      >
        <UTextarea
          v-model="b.poinPenting"
          :disabled="mati"
          :rows="3"
          class="w-full"
        />
      </UFormField>
    </div>
  </div>

  <!-- E.2 Mitra Kerjasama -->
  <div
    v-else-if="seksi === 'mitra'"
    class="grid gap-3 sm:grid-cols-2"
  >
    <UFormField label="Nama mitra / penyelenggara">
      <UInput
        v-model="b.mitra.nama"
        :disabled="mati"
        placeholder="Riau Barber"
        class="w-full"
      />
    </UFormField>
    <UFormField label="PIC mitra">
      <UInput
        v-model="b.mitra.pic"
        :disabled="mati"
        class="w-full"
      />
    </UFormField>
    <UFormField label="No. WA PIC mitra">
      <UInput
        v-model="b.mitra.wa"
        :disabled="mati"
        inputmode="tel"
        class="w-full"
      />
    </UFormField>
    <UFormField label="Bentuk kerjasama">
      <USelect
        v-model="b.mitra.bentuk"
        :items="BENTUK_KERJASAMA.map(x => ({ value: x.v, label: x.t }))"
        :disabled="mati"
        placeholder="Pilih bentuk"
        class="w-full"
      />
    </UFormField>
    <UFormField
      v-if="b.mitra.bentuk === 'bagihasil'"
      label="Bagi hasil untuk Laksamana (%)"
    >
      <UInput
        v-model.number="b.mitra.persen"
        type="number"
        min="0"
        max="100"
        :disabled="mati"
        class="w-full"
      />
    </UFormField>
    <UFormField
      v-else-if="b.mitra.bentuk === 'sewa' || b.mitra.bentuk === 'minspend'"
      :label="b.mitra.bentuk === 'sewa' ? 'Nilai sewa tempat' : 'Minimum spend F&B'"
      :help="b.mitra.nominal ? rupiah(b.mitra.nominal) : undefined"
    >
      <UInput
        v-model.number="b.mitra.nominal"
        type="number"
        min="0"
        :disabled="mati"
        class="w-full"
      />
    </UFormField>
    <UFormField
      label="Yang dipegang mitra"
      help="Mis. registrasi peserta, booth sponsor, penukaran voucher F&B."
      class="sm:col-span-2"
    >
      <UTextarea
        v-model="b.mitra.pegang"
        :disabled="mati"
        :rows="2"
        class="w-full"
      />
    </UFormField>
    <UFormField
      label="Catatan kesepakatan"
      class="sm:col-span-2"
    >
      <UTextarea
        v-model="b.mitra.catatan"
        :disabled="mati"
        :rows="2"
        class="w-full"
      />
    </UFormField>
  </div>

  <!-- E.3 Kategori, Paket F&B & Flow Masuk (one group) -->
  <div
    v-else-if="seksi === 'tiket'"
    class="space-y-6"
  >
    <div class="space-y-3">
      <p class="text-sm font-bold text-highlighted">
        Kategori & voucher
      </p>
      <p class="text-xs text-muted">
        Satu baris per kategori: VIP / Reguler, atau Peserta / Panitia / Penonton.
        <template v-if="berbayar">
          Harga tiket yang dijual tetap diatur di <ULink
            :to="`/event/ticketing/${acara.id}`"
            class="font-semibold text-primary-700"
          >Ticketing</ULink>.
        </template>
      </p>
      <div
        v-for="(k, i) in b.kategori"
        :key="i"
        class="grid gap-2 rounded-field border border-default p-3 sm:grid-cols-6"
      >
        <UInput
          v-model="k.nama"
          :disabled="mati"
          placeholder="Kategori (VIP)"
          class="sm:col-span-2"
        />
        <UInput
          v-model="k.area"
          :disabled="mati"
          placeholder="Area / fasilitas kursi (Lantai 1)"
          class="sm:col-span-2"
        />
        <UInput
          v-model="k.kuota"
          :disabled="mati"
          placeholder="Jumlah pax"
          class="sm:col-span-2"
        />
        <UInput
          v-model="k.paket"
          :disabled="mati"
          placeholder="Paket / voucher (Main course + soft drink)"
          class="sm:col-span-3"
        />
        <UInput
          v-model.number="k.harga"
          type="number"
          min="0"
          :disabled="mati || k.free"
          placeholder="Harga"
          class="sm:col-span-2"
        />
        <div class="flex items-center justify-between gap-2 sm:col-span-1">
          <UCheckbox
            v-model="k.free"
            label="Free"
            :disabled="mati"
          />
          <UButton
            v-if="!mati"
            color="error"
            variant="ghost"
            size="sm"
            icon="i-lucide-trash-2"
            aria-label="Hapus kategori"
            @click="hapus(b.kategori, i)"
          />
        </div>
      </div>
      <UButton
        v-if="!mati"
        color="neutral"
        variant="outline"
        size="sm"
        icon="i-lucide-plus"
        @click="b.kategori.push(kategoriKosong())"
      >
        Kategori
      </UButton>
      <UFormField label="Catatan">
        <UTextarea
          v-model="b.catatanKategori"
          :disabled="mati"
          :rows="2"
          placeholder="Harga sudah termasuk PPN. Makanan diantar ke meja setelah registrasi."
          class="w-full"
        />
      </UFormField>
    </div>

    <div class="space-y-3 border-t border-default pt-5">
      <p class="text-sm font-bold text-highlighted">
        Paket F&B
      </p>
      <UFormField
        label="Poster menu"
        help="Upload poster/daftar menu paket, tidak perlu diketik ulang."
      >
        <EventUnggahGambar
          v-model="b.posterMenu"
          :disabled="mati"
        />
      </UFormField>
      <div
        v-for="(p, i) in b.paket"
        :key="i"
        class="space-y-2 rounded-field border border-default p-3"
      >
        <div class="grid gap-2 sm:grid-cols-4">
          <UInput
            v-model="p.nama"
            :disabled="mati"
            placeholder="Nama paket (Prasmanan panitia)"
            class="sm:col-span-2"
          />
          <UInput
            v-model="p.pax"
            :disabled="mati"
            placeholder="Jumlah pax"
          />
          <AppJam
            v-model="p.jam"
            :disabled="mati"
          />
          <UInput
            v-model="p.lokasi"
            :disabled="mati"
            placeholder="Lokasi saji (Ruangan VIP)"
            class="sm:col-span-4"
          />
        </div>
        <p class="pt-1 text-xs font-semibold text-muted">
          Makanan
        </p>
        <div
          v-for="(m, j) in p.makanan"
          :key="j"
          class="flex gap-2"
        >
          <UInput
            v-model="m.kategori"
            :disabled="mati"
            placeholder="Kategori (Protein ayam)"
            class="w-2/5"
          />
          <UInput
            v-model="m.menu"
            :disabled="mati"
            placeholder="Menu (Ayam serundeng)"
            class="flex-1"
          />
          <UButton
            v-if="!mati"
            color="neutral"
            variant="ghost"
            size="sm"
            icon="i-lucide-x"
            aria-label="Hapus menu"
            @click="hapus(p.makanan, j)"
          />
        </div>
        <UButton
          v-if="!mati"
          color="neutral"
          variant="ghost"
          size="xs"
          icon="i-lucide-plus"
          @click="p.makanan.push({ kategori: '', menu: '' })"
        >
          Menu
        </UButton>
        <div class="grid gap-2 sm:grid-cols-2">
          <UFormField label="Minuman (satu per baris)">
            <UTextarea
              v-model="p.minuman"
              :disabled="mati"
              :rows="3"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Catatan operasional">
            <UTextarea
              v-model="p.catatan"
              :disabled="mati"
              :rows="3"
              placeholder="Semua makanan & minuman ready 12.30."
              class="w-full"
            />
          </UFormField>
        </div>
        <UButton
          v-if="!mati"
          color="error"
          variant="ghost"
          size="sm"
          icon="i-lucide-trash-2"
          @click="hapus(b.paket, i)"
        >
          Hapus paket
        </UButton>
      </div>
      <UButton
        v-if="!mati"
        color="neutral"
        variant="outline"
        size="sm"
        icon="i-lucide-plus"
        @click="b.paket.push(paketKosong())"
      >
        Paket F&B
      </UButton>
    </div>
    <div class="space-y-3 border-t border-default pt-5">
      <p class="text-sm font-bold text-highlighted">
        Flow masuk
      </p>
      <div
        v-for="(f, i) in b.flow"
        :key="i"
        class="space-y-2 rounded-field border border-default p-3"
      >
        <div class="flex gap-2">
          <UInput
            v-model="f.jalur"
            :disabled="mati"
            placeholder="Jalur (Peserta kompetisi / Tiket VIP / Walk-in)"
            class="flex-1"
          />
          <UButton
            v-if="!mati"
            color="error"
            variant="ghost"
            size="sm"
            icon="i-lucide-trash-2"
            aria-label="Hapus jalur"
            @click="hapus(b.flow, i)"
          />
        </div>
        <UTextarea
          v-model="f.langkah"
          :disabled="mati"
          :rows="4"
          placeholder="Satu langkah per baris"
          class="w-full"
        />
      </div>
      <UButton
        v-if="!mati"
        color="neutral"
        variant="outline"
        size="sm"
        icon="i-lucide-plus"
        @click="b.flow.push(flowKosong())"
      >
        Jalur
      </UButton>
      <UFormField
        label="Flow ringkas"
        help="Mis. Tiket → Registrasi → Input paket & kursi → Kitchen/Bar → Waitress antar → Acara dimulai."
      >
        <UInput
          v-model="b.flowRingkas"
          :disabled="mati"
          class="w-full"
        />
      </UFormField>
    </div>
  </div>

  <!-- E.4 Persiapan Area & Booth -->
  <div
    v-else-if="seksi === 'booth'"
    class="space-y-3"
  >
    <div
      v-for="(r, i) in b.booth"
      :key="i"
      class="grid gap-2 rounded-field border border-default p-3 sm:grid-cols-3"
    >
      <UInput
        v-model="r.area"
        :disabled="mati"
        placeholder="Area (Lobby)"
      />
      <UInput
        v-model="r.booth"
        :disabled="mati"
        placeholder="Booth / keperluan (Registrasi peserta)"
        class="sm:col-span-2"
      />
      <UInput
        v-model="r.pic"
        :disabled="mati"
        placeholder="PIC"
      />
      <UInput
        v-model="r.posisi"
        :disabled="mati"
        placeholder="Posisi (Depan meja lobby)"
        class="sm:col-span-2"
      />
      <UTextarea
        v-model="r.manPower"
        :disabled="mati"
        :rows="2"
        placeholder="Man power (Registrasi ulang: PDJI)"
        class="sm:col-span-3"
      />
      <div class="flex items-start gap-2 sm:col-span-3">
        <UTextarea
          v-model="r.kebutuhan"
          :disabled="mati"
          :rows="2"
          placeholder="Kebutuhan (1 meja, 2 kursi, 2 queue line)"
          class="flex-1"
        />
        <UButton
          v-if="!mati"
          color="error"
          variant="ghost"
          size="sm"
          icon="i-lucide-trash-2"
          aria-label="Hapus booth"
          @click="hapus(b.booth, i)"
        />
      </div>
    </div>
    <UButton
      v-if="!mati"
      color="neutral"
      variant="outline"
      size="sm"
      icon="i-lucide-plus"
      @click="b.booth.push(boothKosong())"
    >
      Booth
    </UButton>
    <UFormField
      label="Ruang artis / ruang VIP"
      help="Fungsi ruangan, makanan & minuman artis, jam standby."
    >
      <UTextarea
        v-model="b.ruangArtis"
        :disabled="mati"
        :rows="3"
        placeholder="Open bill (compliment), fruit platter & mineral 6 btl standby jam 21.00."
        class="w-full"
      />
    </UFormField>
  </div>

  <!-- E.5 Layout & Seating Plan -->
  <div
    v-else-if="seksi === 'layout'"
    class="space-y-3"
  >
    <UFormField
      label="Gambar layout"
      help="Upload denah per lantai/sesi. Boleh lebih dari satu."
    >
      <EventUnggahGambar
        v-model="b.layoutImgs"
        :disabled="mati"
        keterangan="Keterangan (Lantai 1 · Workshop)"
      />
    </UFormField>
    <UFormField
      label="Catatan Layout & Seating Plan"
      help="Stage, VIP area, buffet, registrasi, meja khusus, kapasitas kursi, emergency exit."
    >
      <UTextarea
        v-model="b.catatanLayout"
        :disabled="mati"
        :rows="5"
        class="w-full"
      />
    </UFormField>
  </div>

  <!-- E.7 Kontak Penting -->
  <div
    v-else-if="seksi === 'kontak'"
    class="space-y-2"
  >
    <div
      v-for="(k, i) in b.kontak"
      :key="i"
      class="grid grid-cols-[1fr_1fr_auto] gap-2 sm:grid-cols-[1.2fr_1fr_1fr_auto]"
    >
      <UInput
        v-model="k.peran"
        :disabled="mati"
        placeholder="Peran (PIC Tiket & Registrasi)"
        class="col-span-3 sm:col-span-1"
      />
      <UInput
        v-model="k.nama"
        :disabled="mati"
        placeholder="Nama"
      />
      <UInput
        v-model="k.wa"
        :disabled="mati"
        inputmode="tel"
        placeholder="No. WA"
      />
      <UButton
        v-if="!mati"
        color="error"
        variant="ghost"
        size="sm"
        icon="i-lucide-trash-2"
        aria-label="Hapus kontak"
        @click="hapus(b.kontak, i)"
      />
    </div>
    <UButton
      v-if="!mati"
      color="neutral"
      variant="outline"
      size="sm"
      icon="i-lucide-plus"
      @click="b.kontak.push(kontakKosong())"
    >
      Kontak
    </UButton>
  </div>

  <!-- E.8 Gelang & Aturan Masuk -->
  <div
    v-else-if="seksi === 'aturan'"
    class="space-y-3"
  >
    <UFormField label="Warna gelang tiket">
      <UInput
        v-model="b.warnaGelang"
        :disabled="mati"
        placeholder="VIP emas, Reguler+ biru, Reguler putih"
        class="w-full"
      />
    </UFormField>
    <UFormField
      label="Gambar gelang"
      help="Upload foto tiap gelang dan tulis kategorinya."
    >
      <EventUnggahGambar
        v-model="b.gelangImgs"
        :disabled="mati"
        keterangan="Kategori (VIP)"
      />
    </UFormField>
    <UFormField
      label="Syarat masuk & aturan acara (satu per baris)"
    >
      <UTextarea
        v-model="b.aturan"
        :disabled="mati"
        :rows="10"
        class="w-full"
      />
    </UFormField>
    <UButton
      v-if="!mati && b.aturan !== ATURAN_BAWAAN"
      color="neutral"
      variant="ghost"
      size="xs"
      icon="i-lucide-rotate-ccw"
      @click="b.aturan = ATURAN_BAWAAN"
    >
      Pakai aturan bawaan
    </UButton>
  </div>
</template>
