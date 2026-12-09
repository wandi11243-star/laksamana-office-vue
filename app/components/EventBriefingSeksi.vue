<!--
  One briefing section of the event detail (E.1–E.9 minus E.7 Rundown, which
  sits on the page). Edits the page's draft through
  v-model; the page saves the whole briefing with one button.
-->
<script setup lang="ts">
import type { BriefingEvent, YaTidak } from '~/utils/event-briefing'
import {
  ATURAN_BAWAAN, BENTUK_KERJASAMA, JENIS_KEGIATAN, bayarEvent,
  kategoriKosong, kontakKosong,
} from '~/utils/event-briefing'
import { useMitra } from '~/composables/useEvent'
import { fmtTglEms, jamWIB } from '~/utils/event-hitung'
import { rupiah } from '~/utils/format'

const opsiKerjasama: { value: string, label: string }[] = BENTUK_KERJASAMA.map(x => ({ value: x.v, label: x.t }))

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

const YA_TIDAK: { value: YaTidak, label: string }[] = [{ value: 'ya', label: 'Ya' }, { value: 'tidak', label: 'Tidak' }]
const TANYA_SEC = [['emergency', 'Emergency exit briefing'], ['medical', 'Medical staff stand-by'], ['bodyCheck', 'Perlu body checking?']] as const

// ---- E.2 partner picker: pick from Database Mitra, or type a new name ----
const { data: mitraDb } = useMitra()
const namaMitra = computed(() => mitraDb.value.rows.map(m => m.nama).sort((a, c) => a.localeCompare(c)))
function pilihMitra(nama: string) {
  b.value.mitra.nama = nama
  const m = mitraDb.value.rows.find(x => x.nama.toLowerCase() === nama.toLowerCase())
  if (!m) return
  // A picked partner fills the contact boxes that are still empty.
  if (!b.value.mitra.pic) b.value.mitra.pic = m.pic
  if (!b.value.mitra.wa) b.value.mitra.wa = m.wa
}
const mitraBaru = computed(() => {
  const n = b.value.mitra.nama.trim().toLowerCase()
  return !!n && !mitraDb.value.rows.some(m => m.nama.toLowerCase() === n)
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
        label="Jenis kegiatan"
        required
      >
        <USelect
          v-model="b.jenisKegiatan"
          :items="JENIS_KEGIATAN"
          :disabled="mati"
          placeholder="Pilih jenis kegiatan"
          class="w-full"
        />
        <UInput
          v-if="b.jenisKegiatan === 'Lainnya'"
          v-model="b.jenisLain"
          :disabled="mati"
          placeholder="Tulis jenis kegiatannya"
          class="mt-2 w-full"
        />
      </UFormField>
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
      <div class="flex items-start gap-3 rounded-field border border-default p-3 sm:col-span-2">
        <USwitch
          v-model="b.butuhDesain"
          :disabled="mati"
        />
        <div class="text-sm">
          <p class="font-semibold text-highlighted">
            Butuh design & marketing content
          </p>
          <p class="text-xs text-muted">
            Aktifkan untuk membuka seksi E.4: kebutuhan desain dan request langsung ke modul Konten. Bawaannya mati.
          </p>
        </div>
      </div>
    </div>
  </div>

  <!-- E.2 Mitra Kerjasama -->
  <div
    v-else-if="seksi === 'mitra'"
    class="grid gap-3 sm:grid-cols-2"
  >
    <UFormField
      label="Nama mitra / penyelenggara"
      :help="mitraBaru ? 'Mitra baru — otomatis masuk Database Mitra saat briefing disimpan.' : 'Pilih dari Database Mitra, atau ketik nama baru.'"
    >
      <UInputMenu
        :model-value="b.mitra.nama"
        :items="namaMitra"
        :disabled="mati"
        create-item
        placeholder="Riau Barber"
        class="w-full"
        @update:model-value="(v: unknown) => pilihMitra(String(v ?? ''))"
        @create="(v: string) => pilihMitra(v)"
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
        :items="opsiKerjasama"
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
      <EventUnggahGambar
        v-model="b.posterMenu"
        :disabled="mati"
        keterangan="Nama paket (Prasmanan panitia)"
      />
      <p class="text-xs text-muted">
        Upload poster/daftar menu paket. Tidak perlu diketik ulang.
      </p>
      <UFormField label="Catatan paket F&B">
        <UTextarea
          v-model="b.catatanPaket"
          :disabled="mati"
          :rows="3"
          placeholder="Jam saji, lokasi saji, jumlah pax, catatan dapur/bar."
          class="w-full"
        />
      </UFormField>
    </div>
    <div class="space-y-3 border-t border-default pt-5">
      <p class="text-sm font-bold text-highlighted">
        Flow masuk
      </p>
      <EventUnggahGambar
        v-model="b.flowImgs"
        :disabled="mati"
        keterangan="Jalur (Peserta / VIP / Walk-in)"
      />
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

  <!-- E.4 Design & Marketing Content (only when the toggle is on) -->
  <div
    v-else-if="seksi === 'desain'"
    class="space-y-4"
  >
    <EventDesainPermintaan :acara="acara" />
  </div>

  <!-- E.6 Security, Safety & Akses Parkir (Marketing D.5) -->
  <div
    v-else-if="seksi === 'security'"
    class="space-y-4"
  >
    <UFormField
      label="Tambahan security (jumlah & keperluan)"
      required
    >
      <UTextarea
        v-model="b.sec.tambahan"
        :disabled="mati"
        :rows="2"
        class="w-full"
      />
    </UFormField>
    <div class="grid gap-3 sm:grid-cols-3">
      <UFormField
        v-for="q in TANYA_SEC"
        :key="q[0]"
        :label="q[1]"
      >
        <AppSeg
          v-model="b.sec[q[0]]"
          :options="YA_TIDAK"
          size="sm"
          bisa-kosong
          :class="mati && 'pointer-events-none opacity-70'"
        />
      </UFormField>
    </div>
    <div class="grid gap-3 sm:grid-cols-2">
      <UFormField label="Loading vendor (jadwal masuk-keluar)">
        <UTextarea
          v-model="b.sec.loadVendor"
          :disabled="mati"
          :rows="2"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Barang yang masuk"
        help="Sebut barangnya beserta tanggal & jam masuk."
      >
        <UTextarea
          v-model="b.sec.loadBarang"
          :disabled="mati"
          :rows="2"
          class="w-full"
        />
      </UFormField>
    </div>
    <p class="border-t border-default pt-4 text-sm font-bold text-highlighted">
      Akses parkir
    </p>
    <div class="grid gap-3 sm:grid-cols-2">
      <UFormField
        label="Area parkir yang digunakan"
        required
      >
        <UInput
          v-model="b.sec.parkArea"
          :disabled="mati"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Valet / reservasi parkir tamu penting">
        <AppSeg
          v-model="b.sec.valet"
          :options="YA_TIDAK"
          size="sm"
          bisa-kosong
          :class="mati && 'pointer-events-none opacity-70'"
        />
      </UFormField>
      <UFormField
        label="VIP parking — plat & nama"
        class="sm:col-span-2"
      >
        <UTextarea
          v-model="b.sec.vipPark"
          :disabled="mati"
          :rows="2"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Security note"
        class="sm:col-span-2"
      >
        <UTextarea
          v-model="b.sec.catatan"
          :disabled="mati"
          :rows="2"
          class="w-full"
        />
      </UFormField>
    </div>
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

  <!-- E.8 Kontak Penting -->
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

  <!-- E.9 Gelang & Aturan Masuk -->
  <div
    v-else-if="seksi === 'aturan'"
    class="space-y-3"
  >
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
