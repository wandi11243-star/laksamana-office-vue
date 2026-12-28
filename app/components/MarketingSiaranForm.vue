<!--
  Buat broadcast / Ubah broadcast (owner's file: formSiar). Top to bottom in the order the decisions are
  made: the name, who gets it (with the count and why the rest is left out, so nobody wonders where a
  client went), then the text with what the first client will actually receive. "Buat daftar kirim"
  fixes the list; editing later changes only the name and the text.
  Saved in Marketing's settings (`kampanyeWa`), read-modify-write. Rules: utils/marketing-siaran.ts.
  `awal` starts a new one from a list picked elsewhere (Database Klien › Cocok ditawari, Perusahaan, Kategori):
  its name, text and clients; who of them may be sent to is still decided here.
  In "Lihat detail" each client left out takes two lines: the name and number, then the client's level tags
  (Loyal, VIP…, 28 Dec 2026) and why they are left out.
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import type { KampanyeWaMkt, LewatSiaranMkt, SaringSiaranMkt } from '~/utils/marketing-siaran'
import { SETTING_MKT_BAWAAN } from '~/utils/marketing'
import {
  PESAN_SIARAN_BAWAAN, asalSiaranMkt, bacaBatasSiaranMkt, cekPesanSiaranMkt, daftarKampanyeMkt, isiPesanSiaranMkt,
  judulKlienMkt, nomorWaMkt, rencanaSiaranMkt, simpanKampanyeMkt,
} from '~/utils/marketing-siaran'
import { opsiSaringAcaraMkt, opsiSaringIndustriMkt, opsiSaringRombonganMkt } from '~/utils/marketing-profil'
import { bacaSegmenKlienMkt, ketSaringKlienMkt, saringKlienMkt } from '~/utils/marketing-segmen'
import { fTglP, hariIni, tambahHari } from '~/utils/format'

const props = defineProps<{
  kampanye?: KampanyeWaMkt | null
  /** `ket` says where the list came from ("Cocok ditawari: Pesta ulang tahun"). */
  awal?: { nama: string, teks?: string, ids: string[], ket: string } | null
}>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ tersimpan: [id: string] }>()

const toast = useToast()
const { data: st } = useStateMkt()
const { saya } = useAksesMkt()
const { ringkas: tingkatKlien } = useTingkatKlienMkt()
// The level tags of the clients left out, worked out once for the form (only read while "Lihat detail" is open).
const tandaKlien = useTandaKlienMkt()
const hari = hariIni()

// Select items cannot hold '', so "everyone" is SEMUA on screen and '' in the filter.
const SEMUA = '__semua__'
const f = reactive({ nama: '', teks: '', segmen: SEMUA, industri: SEMUA, rombongan: SEMUA, acara: SEMUA, pic: SEMUA })
const sibuk = ref(false)
watch(open, (o) => {
  if (!o) return
  const k = props.kampanye
  const a = props.awal
  Object.assign(f, { nama: k?.nama ?? a?.nama ?? '', teks: k?.teks ?? (a?.teks || PESAN_SIARAN_BAWAAN), segmen: SEMUA, industri: SEMUA, rombongan: SEMUA, acara: SEMUA, pic: SEMUA })
}, { immediate: true })

// Saved in Database Klien; who is in one is worked out now, then fixed in the send list like any other group.
const daftarSegmen = computed(() => bacaSegmenKlienMkt(st.value.settings.segmenKlien))
const segmen = computed(() => daftarSegmen.value.find(s => s.id === f.segmen))
const opsiSegmen = computed(() => [{ value: SEMUA, label: 'Tanpa segmen' }, ...daftarSegmen.value.map(s => ({ value: s.id, label: s.nama }))])
const segmenSaring = computed<SaringSiaranMkt['segmen']>(() => {
  if (props.awal && !props.kampanye) return { nama: props.awal.ket, ids: new Set(props.awal.ids) }
  if (f.segmen === SEMUA) return undefined
  const s = segmen.value
  // Deleted by someone else while this form is open: nobody, not everybody.
  const isi = s ? saringKlienMkt(st.value.clients, st.value.events, s.saring, tingkatKlien, hari) : []
  return { nama: s?.nama ?? 'sudah dihapus', ids: new Set(isi.map(c => c.id)) }
})

const saring = computed<SaringSiaranMkt>(() => {
  const v = (x: string) => (x === SEMUA ? '' : x)
  return { segmen: segmenSaring.value, industri: v(f.industri), rombongan: v(f.rombongan), acara: v(f.acara), pic: v(f.pic) }
})
const namaUser = (id: string) => st.value.users.find(u => u.id === id)?.name ?? ''

// The choices count only clients who can be sent to at all, so a number means "this many get it".
const bisa = computed(() => st.value.clients.filter(c => c.izinWa === 'ya' && nomorWaMkt(c.hp)))
const keSemua = (o: { value: string, label: string }) => ({ ...o, value: o.value || SEMUA })
const opsiIndustri = computed(() => opsiSaringIndustriMkt(bisa.value).map(keSemua))
const opsiRombongan = computed(() => opsiSaringRombonganMkt(bisa.value).map(keSemua))
const opsiAcara = computed(() => opsiSaringAcaraMkt(bisa.value).map(keSemua))
const opsiPic = computed(() => [
  { value: SEMUA, label: 'Semua marketing' },
  ...st.value.users.filter(u => u.role === 'marketing').map(u => ({ value: u.id, label: u.name })).sort((a, b) => a.label.localeCompare(b.label)),
])

const jeda = computed(() => bacaBatasSiaranMkt(st.value.settings.batasSiaran).jeda)
const rencana = computed(() => rencanaSiaranMkt(st.value.clients, saring.value, hari, jeda.value))
const dilewati = computed(() => [
  { n: rencana.value.belumIzin, ket: 'belum ditanya izinnya' },
  { n: rencana.value.tidakMau, ket: 'tidak mau dikirimi promo' },
  { n: rencana.value.tanpaNomor, ket: 'tanpa nomor WhatsApp' },
  { n: rencana.value.baru, ket: `baru menerima broadcast kurang dari ${jeda.value} hari lalu` },
  { n: rencana.value.dobel, ket: 'nomornya sama dengan klien lain (dikirim sekali)' },
].filter(x => x.n))

// ---- "Lihat detail": who is left out, grouped by the same reasons ----
const detailBuka = ref(false)
watch(open, () => (detailBuka.value = false))
const namaKampanye = (id: string) => daftarKampanyeMkt(st.value.settings).find(k => k.id === id)?.nama ?? 'broadcast yang sudah dihapus'
const tanggalPendek = (t: string) => `${fTglP(t)} ${t.slice(0, 4)}`
function ketLewat(x: LewatSiaranMkt): string {
  if (x.alasan === 'baru' && x.kirim) {
    const lewat = x.kirim.ke.id === x.c.id ? '' : ` ke ${x.kirim.ke.nama} (nomornya sama)`
    return `Dikirimi ${tanggalPendek(x.kirim.tgl)} lewat ${namaKampanye(x.kirim.kampanyeId)}${lewat}. Bisa dikirimi lagi ${tanggalPendek(tambahHari(x.kirim.tgl, jeda.value))}.`
  }
  if (x.alasan === 'dobel' && x.sama) return `Nomornya sama dengan ${x.sama.nama}, cukup dikirim sekali.`
  if (x.alasan === 'tanpaNomor') return x.c.hp ? `Nomor "${x.c.hp}" bukan nomor WhatsApp.` : 'Nomor HP kosong.'
  return x.alasan === 'tidakMau' ? 'Tidak mau dikirimi promo.' : 'Izin WhatsApp belum ditanyakan.'
}
const siapa = (c: ClientMkt) => [judulKlienMkt(c), judulKlienMkt(c) === c.nama ? '' : c.nama].filter(Boolean).join(' · ')

// The preview is what a real client on the list receives; a sample until the list has someone.
const contoh = computed(() => {
  const c = props.kampanye
    ? st.value.clients.find(x => props.kampanye!.penerima.includes(x.id))
    : rencana.value.ok[0]
  return c ?? { nama: 'Bu Rina Wijaya', perusahaan: 'PT Maju Bersama' }
})
const hasil = computed(() => isiPesanSiaranMkt(f.teks, contoh.value))

async function simpan() {
  const nama = f.nama.trim()
  const lama = props.kampanye
  if (!nama) return toast.add({ title: 'Beri nama broadcastnya', description: 'Contoh: Promo Bukber 2027.', color: 'error' })
  const kembar = daftarKampanyeMkt(st.value.settings).some(k => k.id !== lama?.id && k.nama.trim().toLowerCase() === nama.toLowerCase())
  if (kembar) return toast.add({ title: 'Nama ini sudah dipakai', description: 'Buka broadcast itu dari daftar, atau beri nama lain.', color: 'error' })
  const salah = cekPesanSiaranMkt(f.teks)
  if (salah) return toast.add({ title: 'Pesan belum siap', description: salah, color: 'error' })
  if (!lama && !rencana.value.ok.length) return toast.add({ title: 'Belum ada penerima', description: 'Longgarkan pilihan penerima, atau lengkapi izin WhatsApp klien dulu.', color: 'error' })

  const k: KampanyeWaMkt = lama
    ? { ...lama, nama, teks: f.teks.trim() }
    : {
        id: `kw_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        nama, teks: f.teks.trim(), dibuat: hari, oleh: saya.value?.user.name ?? '',
        // A list picked elsewhere is named as it is, not as a segment.
        asal: props.awal ? asalSiaranMkt(saring.value, namaUser).replace(`Segmen: ${props.awal.ket}`, props.awal.ket) : asalSiaranMkt(saring.value, namaUser),
        penerima: rencana.value.ok.map(c => c.id),
      }
  sibuk.value = true
  const ok = await mktSimpan(
    () => tulisDokumenMkt<Record<string, unknown>>('settings', l => ({ ...SETTING_MKT_BAWAAN, ...(l ?? {}), kampanyeWa: simpanKampanyeMkt(l?.kampanyeWa, k) })),
    lama ? `Broadcast ${nama} diperbarui.` : `Daftar kirim ${nama} siap: ${k.penerima.length} klien.`,
    { refType: 'setting', action: lama ? 'Broadcast WhatsApp diubah' : 'Broadcast WhatsApp dibuat', detail: lama ? nama : `${nama} · ${k.penerima.length} penerima` },
  )
  sibuk.value = false
  if (!ok) return
  open.value = false
  emit('tersimpan', k.id)
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    :title="kampanye ? 'Ubah broadcast' : 'Buat broadcast'"
    :description="kampanye ? 'Nama dan isi pesan bisa diubah. Daftar penerimanya tetap.' : 'Hanya untuk klien yang sudah setuju dikirimi promo lewat WhatsApp.'"
    lebar="sedang"
  >
    <UFormField
      label="Nama broadcast"
      help="Hanya terlihat oleh tim."
      required
    >
      <UInput
        v-model="f.nama"
        placeholder="Contoh: Promo Bukber 2027"
        class="w-full"
      />
    </UFormField>

    <AppSectionTitle
      title="Penerima"
      icon="i-lucide-users-round"
      class="mt-6"
    />
    <p
      v-if="kampanye"
      class="text-sm text-muted"
    >
      {{ kampanye.asal }} · {{ kampanye.penerima.length }} klien. Untuk kelompok lain, buat broadcast baru.
    </p>
    <template v-else>
      <!-- Shown even with none saved (owner, 25 Dec 2026): a field that appears only later cannot be found. -->
      <p
        v-if="awal"
        class="mb-4 text-sm text-muted"
      >
        {{ awal.ket }} · {{ awal.ids.length }} klien dipilih. Pilihan di bawah hanya mempersempit.
      </p>
      <UFormField
        v-else
        label="Segmen tersimpan"
        :help="segmen ? ketSaringKlienMkt(segmen.saring).join(' · ') : daftarSegmen.length ? 'Disimpan dari Database Klien. Pilihan di bawahnya mempersempit lagi.' : 'Belum ada segmen, simpan dulu dari Database Klien.'"
        class="mb-4"
      >
        <USelect
          v-model="f.segmen"
          :items="opsiSegmen"
          :disabled="!daftarSegmen.length && f.segmen === SEMUA"
          class="w-full"
        />
      </UFormField>
      <div class="grid gap-4 sm:grid-cols-2">
        <UFormField label="Industri">
          <USelect
            v-model="f.industri"
            :items="opsiIndustri"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Jumlah orang">
          <USelect
            v-model="f.rombongan"
            :items="opsiRombongan"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Acara rutin">
          <USelect
            v-model="f.acara"
            :items="opsiAcara"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Marketing PIC">
          <USelect
            v-model="f.pic"
            :items="opsiPic"
            class="w-full"
          />
        </UFormField>
      </div>
      <div
        class="mt-4 rounded-xl p-4 text-sm"
        :class="rencana.ok.length ? 'bg-success/10' : 'bg-error/10'"
        role="status"
      >
        <p class="font-semibold text-highlighted">
          {{ rencana.ok.length ? `${rencana.ok.length} klien akan menerima` : 'Belum ada yang bisa dikirimi' }}
        </p>
        <p
          v-for="x in dilewati"
          :key="x.ket"
          class="mt-1 text-muted"
        >
          {{ x.n }} dilewati: {{ x.ket }}
        </p>
        <template v-if="rencana.dilewati.length">
          <UButton
            :label="detailBuka ? 'Tutup detail' : 'Lihat detail'"
            :trailing-icon="detailBuka ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
            color="neutral"
            variant="outline"
            size="sm"
            class="mt-3"
            :aria-expanded="detailBuka"
            @click="detailBuka = !detailBuka"
          />
          <ul
            v-if="detailBuka"
            class="mt-3 max-h-72 divide-y divide-default overflow-y-auto rounded-xl bg-default px-3"
          >
            <li
              v-for="x in rencana.dilewati"
              :key="x.c.id"
              class="py-2"
            >
              <p class="break-words [overflow-wrap:anywhere]">
                <span class="font-semibold text-highlighted">{{ siapa(x.c) }}</span>
                <span
                  v-if="x.c.hp"
                  class="num text-muted"
                > · {{ x.c.hp }}</span>
              </p>
              <p class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
                <KlienTanda :tanda="tandaKlien(x.c.id)" />
                <span class="min-w-0 break-words">{{ ketLewat(x) }}</span>
              </p>
            </li>
          </ul>
        </template>
      </div>
    </template>

    <AppSectionTitle
      title="Pesan"
      icon="i-lucide-message-square-text"
      class="mt-6"
    />
    <UFormField
      help="{sapaan} jadi “Halo Kak Rina” (atau “Halo” saja kalau nama klien berupa nama perusahaan). {perusahaan} jadi nama perusahaannya, atau “Kakak” kalau klien perorangan."
    >
      <UTextarea
        v-model="f.teks"
        :rows="9"
        class="w-full"
        aria-label="Isi pesan"
      />
    </UFormField>
    <p class="mt-4 mb-1.5 text-sm font-semibold text-muted">
      Contoh untuk {{ judulKlienMkt(contoh) }}
    </p>
    <p class="rounded-xl bg-success/10 p-4 text-sm break-words whitespace-pre-wrap">
      {{ hasil }}
    </p>

    <template #footer>
      <UButton
        :label="kampanye ? 'Simpan' : 'Buat daftar kirim'"
        :icon="kampanye ? 'i-lucide-check' : 'i-lucide-list-checks'"
        :loading="sibuk"
        @click="simpan"
      />
      <UButton
        label="Batal"
        color="neutral"
        variant="outline"
        @click="open = false"
      />
    </template>
  </ResponsiveSheet>
</template>
