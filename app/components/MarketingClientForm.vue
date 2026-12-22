<!--
  Client Baru / Edit Client (old clientForm + saveClient,
  deploy/marketing/index.html:5950-6015; marketing.md D.2). Same fields and
  order; Email & Instagram are no longer asked but stay in the data.
  Validation: "Lengkapi data — Nama & No. HP wajib diisi."

  Marketing PIC lists the users whose role is `marketing`, as before. A new
  client defaults to me when I am one of them — the old <select> silently took
  the FIRST name in the list, which handed new leads to whoever sorted first.

  Added Dec 2026 (owner): Jabatan beside the client PIC (same person), and a "Profil & izin" section
  AFTER the old fields, so the familiar order stays: what marketing asks the client, all optional.
  Industri follows the Source pattern (list + "Lainnya — tulis sendiri"); the anniversary is a day and
  a month without a year. Rules: utils/marketing-profil.ts.

  Pengingat acara tahunan (owner, Dec 2026): one row per recurring event (the anniversary first) with
  an "Ingatkan" switch, so marketing decides with the client who is asked again next year, and each
  row says from when it shows in Antrian Follow Up › Acara tahunan. An event without a season
  (meetings, seminars) asks for its month once switched on, and optionally its day (without one the
  whole month counts, from the 1st). Rules: jadwalPengingatMkt.
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import { SOURCE_CLIENT_MKT } from '~/utils/marketing'
import { ACARA_RUTIN_MKT, INDUSTRI_MKT, bacaAcaraRutinMkt, bacaIndustriMkt, bacaPaxMkt, bacaPengingatAcaraMkt, hutSahMkt, perusahaanMkt, tulisAcaraRutinMkt } from '~/utils/marketing-profil'
import type { JadwalPengingatMkt } from '~/utils/marketing-antrian'
import { jadwalPengingatMkt, ketPengingatMkt } from '~/utils/marketing-antrian'
import { BULAN, hariIni } from '~/utils/format'

const props = defineProps<{ client?: ClientMkt | null }>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ tersimpan: [id: string] }>()

const toast = useToast()
const { data: st } = useStateMkt()
const { saya } = useAksesMkt()

const KOSONG = '__kosong'
const LAIN = '__lain__'
const f = reactive({
  nama: '', perusahaan: '', pic: '', hp: '', alamat: '', source: KOSONG, sourceLain: '', mktPIC: '', birthday: '', nextFU: '', catatan: '',
  jabatan: '', izinWa: undefined as 'ya' | 'tidak' | undefined, industri: KOSONG, industriLain: '',
  hutHari: KOSONG, hutBulan: KOSONG, acara: [] as string[], pax: '' as string | number,
  // Reminder switches and months as marketing set them; a row not in here follows the default rule.
  ingat: {} as Record<string, boolean>, bulanAcara: {} as Record<string, string>, tglAcara: {} as Record<string, string>,
})
const sibuk = ref(false)

const opsiPic = computed(() => st.value.users.filter(u => u.role === 'marketing').map(u => ({ label: u.name, value: u.id })))
const opsiSource = [{ label: '— pilih —', value: KOSONG }, ...SOURCE_CLIENT_MKT.map(s => ({ label: s, value: s })), { label: 'Lainnya — tulis sendiri', value: LAIN }]
const opsiIndustri = [{ label: '— pilih —', value: KOSONG }, ...INDUSTRI_MKT.map(s => ({ label: s, value: s })), { label: 'Lainnya — tulis sendiri', value: LAIN }]
const opsiIzin = [{ value: 'ya' as const, label: 'Boleh dikirimi promo', icon: 'i-lucide-circle-check' }, { value: 'tidak' as const, label: 'Tidak mau', icon: 'i-lucide-circle-x' }]
const opsiHari = [{ label: 'Tgl', value: KOSONG }, ...Array.from({ length: 31 }, (_, i) => ({ label: String(i + 1), value: String(i + 1) }))]
const opsiBulan = [{ label: 'Bulan', value: KOSONG }, ...BULAN.map((b, i) => ({ label: b, value: String(i + 1) }))]
const pad = (n: string) => n.padStart(2, '0')

watch(open, (o) => {
  if (!o) return
  const c = props.client
  const lain = !!c?.source && !SOURCE_CLIENT_MKT.includes(c.source)
  const sayaId = saya.value?.user.id ?? ''
  Object.assign(f, {
    nama: c?.nama ?? '', perusahaan: perusahaanMkt(c), pic: c?.pic ?? '', hp: c?.hp ?? '', alamat: c?.alamat ?? '',
    source: lain ? LAIN : (c?.source || KOSONG), sourceLain: lain ? c!.source! : '',
    mktPIC: c ? (c.mktPIC ?? '') : (opsiPic.value.some(o => o.value === sayaId) ? sayaId : (opsiPic.value[0]?.value ?? '')),
    birthday: c?.birthday ?? '', nextFU: c?.nextFU ?? '', catatan: c?.catatan ?? '',
  })
  const industri = bacaIndustriMkt(c?.industri)
  const hut = hutSahMkt(c?.hut)
  Object.assign(f, {
    jabatan: c?.jabatan ?? '', izinWa: c?.izinWa === 'ya' || c?.izinWa === 'tidak' ? c.izinWa : undefined,
    industri: !industri ? KOSONG : INDUSTRI_MKT.includes(industri) ? industri : LAIN, industriLain: industri && !INDUSTRI_MKT.includes(industri) ? industri : '',
    hutHari: hut ? String(Number(hut.slice(3))) : KOSONG, hutBulan: hut ? String(Number(hut.slice(0, 2))) : KOSONG,
    acara: bacaAcaraRutinMkt(c?.acaraRutin), pax: c?.paxBiasa ?? '',
  })
  const pengingat = Object.entries(bacaPengingatAcaraMkt(c?.pengingatAcara))
  f.ingat = Object.fromEntries(pengingat.map(([a, x]) => [a, x.ingat]))
  f.bulanAcara = Object.fromEntries(pengingat.filter(([, x]) => x.bulan).map(([a, x]) => [a, String(x.bulan)]))
  f.tglAcara = Object.fromEntries(pengingat.filter(([, x]) => x.tanggal).map(([a, x]) => [a, String(x.tanggal)]))
}, { immediate: true })

// ---- Pengingat acara tahunan: the rows as the form stands, by the same rules as Acara tahunan ----
const hari = hariIni()
const barisPengingat = computed(() => {
  const hut = f.hutHari !== KOSONG && f.hutBulan !== KOSONG ? hutSahMkt(`${pad(f.hutBulan)}-${pad(f.hutHari)}`) : ''
  const pengingatAcara = Object.fromEntries(Object.entries(f.ingat).map(([a, ingat]) => {
    const b = Number(f.bulanAcara[a])
    const t = Number(f.tglAcara[a])
    return [a, b ? (t ? { ingat, bulan: b, tanggal: t } : { ingat, bulan: b }) : { ingat }]
  }))
  return jadwalPengingatMkt({ id: props.client?.id ?? '', nama: f.nama, hut, acaraRutin: tulisAcaraRutinMkt(f.acara), pengingatAcara } as ClientMkt, hari)
})
const ketBaris = (r: JadwalPengingatMkt) => ketPengingatMkt(r, hari)

async function simpan() {
  const t = (s: string) => s.trim()
  if (!t(f.nama) || !t(f.hp)) return toast.add({ title: 'Lengkapi data', description: 'Nama & No. HP wajib diisi.', color: 'error' })
  const source = f.source === LAIN ? t(f.sourceLain) : (f.source === KOSONG ? '' : f.source)
  // The anniversary needs both parts; half of one is a typo, not an answer.
  const adaHari = f.hutHari !== KOSONG
  const adaBulan = f.hutBulan !== KOSONG
  if (adaHari !== adaBulan) return toast.add({ title: 'HUT perusahaan belum lengkap', description: 'Pilih tanggal dan bulannya, atau kosongkan keduanya.', color: 'error' })
  const hut = adaHari ? hutSahMkt(`${pad(f.hutBulan)}-${pad(f.hutHari)}`) : ''
  if (adaHari && !hut) return toast.add({ title: 'Tanggal HUT tidak ada', description: `${BULAN[Number(f.hutBulan) - 1]} tidak punya tanggal ${f.hutHari}.`, color: 'error' })
  const tanpaBulan = barisPengingat.value.find(r => r.ingat && r.kurang === 'bulan')
  if (tanpaBulan) return toast.add({ title: `Pilih bulan ${tanpaBulan.acara}`, description: 'Atau matikan pengingatnya kalau tidak perlu diingatkan.', color: 'error' })
  // A day the month does not have (31 Februari) is dropped by the rules: say so instead of saving the month alone.
  const tglSalah = barisPengingat.value.find(r => r.ingat && r.bulan && Number(f.tglAcara[r.acara]) && !r.tanggal)
  if (tglSalah) return toast.add({ title: `Tanggal ${tglSalah.acara} tidak ada`, description: `${BULAN[tglSalah.bulan! - 1]} tidak punya tanggal ${f.tglAcara[tglSalah.acara]}.`, color: 'error' })
  // Every row as switched (the anniversary only once it has a date), so a later rule change never flips a decision.
  const pengingatAcara = Object.fromEntries(barisPengingat.value.filter(r => r.kurang !== 'tanggal')
    .map(r => [r.acara, r.bulan ? { ingat: r.ingat, bulan: r.bulan, ...(r.tanggal ? { tanggal: r.tanggal } : {}) } : { ingat: r.ingat }]))
  const isi = {
    nama: t(f.nama), perusahaan: perusahaanMkt({ perusahaan: f.perusahaan }), pic: t(f.pic), hp: t(f.hp), alamat: t(f.alamat), source,
    mktPIC: f.mktPIC, birthday: f.birthday, nextFU: f.nextFU, catatan: t(f.catatan), lastContact: hariIni(),
    jabatan: t(f.jabatan), izinWa: f.izinWa ?? '' as const,
    industri: f.industri === LAIN ? bacaIndustriMkt(f.industriLain) : (f.industri === KOSONG ? '' : f.industri),
    hut, acaraRutin: tulisAcaraRutinMkt(f.acara), pengingatAcara, paxBiasa: bacaPaxMkt(f.pax),
  }
  sibuk.value = true
  const c = props.client
  let id = c?.id ?? ''
  const ok = c
    ? await mktSimpan(() => tambalMkt<ClientMkt>('clients', c.id, isi, c.updatedAt), `Data ${isi.nama} diperbarui.`, { refType: 'client', refId: c.id, action: 'Data client diperbarui', detail: isi.nama })
    : await mktSimpan(async () => {
        const r = await buatMkt<ClientMkt>('clients', { ...isi, mktPIC: isi.mktPIC || saya.value?.user.id, createdAt: hariIni(), email: '', ig: '' })
        id = r.data.id
        await logDenganCobaLagi(() => logMkt('client', id, 'Lead baru masuk', isi.nama + (source ? ` · ${source}` : '')))
      }, `Lead ${isi.nama} masuk pipeline.`)
  sibuk.value = false
  if (!ok) return
  open.value = false
  emit('tersimpan', id)
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    :title="client ? 'Edit Client' : 'Client Baru'"
    :description="client ? client.nama : 'Tambah kontak ke CRM. Tahapan Lead→Deal hidup di event, bukan di client.'"
    lebar="sedang"
  >
    <div class="grid gap-4 sm:grid-cols-2">
      <UFormField
        label="Nama"
        required
      >
        <UInput
          v-model="f.nama"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Perusahaan / Organisasi">
        <UInput
          v-model="f.perusahaan"
          placeholder="Kosongkan kalau perorangan"
          class="w-full"
        />
      </UFormField>
      <UFormField label="PIC (sisi client)">
        <UInput
          v-model="f.pic"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Jabatan">
        <UInput
          v-model="f.jabatan"
          placeholder="Contoh: HRD, Sekretaris, GA"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="No. HP / WhatsApp"
        required
      >
        <UInput
          v-model="f.hp"
          inputmode="tel"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Alamat">
        <UInput
          v-model="f.alamat"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Source">
        <USelect
          v-model="f.source"
          :items="opsiSource"
          class="w-full"
        />
        <UInput
          v-if="f.source === LAIN"
          v-model="f.sourceLain"
          placeholder="Tulis sumbernya"
          class="mt-2 w-full"
          autofocus
        />
      </UFormField>
      <UFormField label="Marketing PIC">
        <USelect
          v-model="f.mktPIC"
          :items="opsiPic"
          placeholder="Belum ada user Marketing"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Tanggal Lahir (opsional)">
        <AppTanggal
          v-model="f.birthday"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Next Follow Up">
        <AppTanggal
          v-model="f.nextFU"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Catatan"
        class="sm:col-span-2"
      >
        <AppCatatan
          v-model="f.catatan"
          placeholder="Preferensi, sensitivitas harga, dsb."
          class="w-full"
        />
      </UFormField>

      <AppSectionTitle
        title="Profil & izin"
        icon="i-lucide-clipboard-list"
      />
      <p class="-mt-2 text-sm text-muted sm:col-span-2">
        Isi yang sudah ditanyakan ke klien. Yang belum ditanyakan, biarkan kosong.
      </p>
      <UFormField
        label="Izin WhatsApp"
        help="Hanya klien yang menjawab Boleh yang masuk daftar Broadcast. Kosongkan kalau belum ditanyakan; tekan pilihannya lagi untuk mengosongkan."
        class="sm:col-span-2"
      >
        <AppPilihan
          v-model="f.izinWa"
          :options="opsiIzin"
          name="izin-wa"
          bisa-kosong
        />
      </UFormField>
      <UFormField label="Industri">
        <USelect
          v-model="f.industri"
          :items="opsiIndustri"
          class="w-full"
        />
        <UInput
          v-if="f.industri === LAIN"
          v-model="f.industriLain"
          placeholder="Tulis industrinya"
          class="mt-2 w-full"
          autofocus
        />
      </UFormField>
      <UFormField
        label="Jumlah orang biasanya"
        help="Perkiraan besar rombongan setiap mereka mengadakan acara."
      >
        <AppAngka
          v-model="f.pax"
          :desimal="0"
          placeholder="Contoh: 40"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="HUT perusahaan"
        help="Tanggal dan bulan berdirinya, tanpa tahun."
      >
        <div class="grid grid-cols-[5.5rem_1fr] gap-2">
          <USelect
            v-model="f.hutHari"
            :items="opsiHari"
            aria-label="Tanggal HUT"
          />
          <USelect
            v-model="f.hutBulan"
            :items="opsiBulan"
            aria-label="Bulan HUT"
          />
        </div>
      </UFormField>
      <UFormField
        label="Acara rutin"
        help="Acara yang biasa mereka adakan setiap tahun. Boleh pilih lebih dari satu."
        class="sm:col-span-2"
      >
        <AppChipsBanyak
          v-model="f.acara"
          :options="ACARA_RUTIN_MKT"
        />
      </UFormField>
      <UFormField
        label="Pengingat acara tahunan"
        help="Nyalakan untuk acara yang memang diulang klien setiap tahun. Yang menyala muncul di Antrian Follow Up › Acara tahunan 60 hari sebelumnya; bukber dan halal bihalal 90 hari. Untuk rapat, seminar, dan sejenisnya pilih bulannya; tanggal boleh kosong, nanti dihitung dari awal bulan."
        class="sm:col-span-2"
      >
        <ul
          v-if="barisPengingat.length"
          class="divide-y divide-default rounded-xl border border-default"
        >
          <li
            v-for="r in barisPengingat"
            :key="r.acara"
            class="px-3 py-1.5"
          >
            <!-- Switch beside the name on every width; the day and month sit below once it is on. -->
            <div class="flex items-center gap-3">
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold break-words text-highlighted">
                  {{ r.acara }}
                </p>
                <p
                  class="text-xs break-words"
                  :class="r.ingat && r.kurang === 'bulan' ? 'text-warning' : 'text-muted'"
                >
                  {{ ketBaris(r) }}
                </p>
              </div>
              <USwitch
                :model-value="r.ingat && r.kurang !== 'tanggal'"
                :disabled="r.kurang === 'tanggal'"
                label="Ingatkan"
                :aria-label="`Ingatkan ${r.acara}`"
                class="min-h-11 shrink-0 items-center"
                :ui="{ label: 'cursor-pointer py-3' }"
                @update:model-value="(v: boolean) => (f.ingat[r.acara] = v)"
              />
            </div>
            <div
              v-if="r.pakaiBulan && r.ingat"
              class="flex gap-2 pb-1.5"
            >
              <USelect
                :model-value="f.tglAcara[r.acara] || KOSONG"
                :items="opsiHari"
                :aria-label="`Tanggal ${r.acara} (boleh kosong)`"
                class="w-20"
                @update:model-value="(v: string) => (f.tglAcara[r.acara] = v === KOSONG ? '' : v)"
              />
              <USelect
                :model-value="f.bulanAcara[r.acara] ?? KOSONG"
                :items="opsiBulan"
                :aria-label="`Bulan ${r.acara}`"
                class="w-36"
                @update:model-value="(v: string) => (f.bulanAcara[r.acara] = v)"
              />
            </div>
          </li>
        </ul>
        <p
          v-else
          class="text-sm text-muted"
        >
          Isi HUT perusahaan atau pilih acara rutin di atas, lalu atur di sini mana yang diingatkan.
        </p>
      </UFormField>
    </div>
    <template #footer>
      <UButton
        :label="client ? 'Simpan Perubahan' : 'Simpan Client'"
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
