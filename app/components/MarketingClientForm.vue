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

  "+ Acara lain" (owner, 23 Dec 2026): marketing adds a recurring event the list lacks. It is ticked for this client,
  and once saved it is offered to every client (and in Broadcast) while one still holds it (acaraTambahanMkt).
  Anyone who may edit the client may add one. Rules: acaraBaruMkt.

  Nomor sudah tercatat (owner, 24 Dec 2026): a number another client already holds, however it is written (hpKunci),
  shows that client under No. HP (MarketingNomorSama). "Pakai data ini" turns the form into that client's Edit
  Client: what it holds stays, and what was typed only fills what it lacks. Saving a new client with the number
  needs the "Tetap simpan" tick. While editing, only a number changed to another client's is asked about.
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import { SOURCE_CLIENT_MKT, hpKunci, klienSeHpMkt } from '~/utils/marketing'
import { PANJANG_ACARA_MKT, PANJANG_CATATAN_ACARA_MKT, acaraBaruMkt, acaraTambahanMkt, bacaAcaraRutinMkt, bacaIndustriMkt, bacaPaxMkt, bacaPengingatAcaraMkt, daftarIndustriMkt, hutSahMkt, opsiAcaraRutinMkt, pengingatAcaraMkt, perusahaanMkt, tulisAcaraRutinMkt } from '~/utils/marketing-profil'
import type { JadwalPengingatMkt } from '~/utils/marketing-antrian'
import { jadwalPengingatMkt, ketPengingatMkt } from '~/utils/marketing-antrian'
import { BULAN, hariIni } from '~/utils/format'
import { kodeBerikutMkt, kodeKlienMkt } from '~/utils/klien-kode'
import { KEMITRAAN_MKT, bacaKemitraanMkt, tulisKemitraanMkt } from '~/utils/klien-kemitraan'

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
  hutHari: KOSONG, hutBulan: KOSONG, acara: [] as string[], pax: '' as string | number, mitra: [] as string[],
  // Reminder switches and months as marketing set them; a row not in here follows the default rule.
  ingat: {} as Record<string, boolean>, bulanAcara: {} as Record<string, string>, tglAcara: {} as Record<string, string>,
  ulang: {} as Record<string, string>, catatanAcara: {} as Record<string, string>,
})
const sibuk = ref(false)
/** The client "Pakai data ini" switched the form to; the form then edits it in place of props.client. */
const ganti = ref<ClientMkt | null>(null)
/** The client the form edits; null for a new one. */
const klien = computed(() => ganti.value ?? props.client ?? null)
/** "Tetap simpan" ticked for the number now typed (MarketingNomorSama). */
const tetapHp = ref(false)

const opsiPic = computed(() => st.value.users.filter(u => u.role === 'marketing').map(u => ({ label: u.name, value: u.id })))
const opsiSource = [{ label: '— pilih —', value: KOSONG }, ...SOURCE_CLIENT_MKT.map(s => ({ label: s, value: s })), { label: 'Lainnya — tulis sendiri', value: LAIN }]
const daftarIndustri = computed(() => daftarIndustriMkt(st.value.settings.industri))
const { bisa: bisaTambah, tambah: tambahPilihan } = useTambahPilihanMkt()
const opsiIndustri = computed(() => [{ label: '— pilih —', value: KOSONG }, ...daftarIndustri.value.map(s => ({ label: s, value: s })), { label: bisaTambah.value ? '+ Tambah industri baru' : 'Lainnya — tulis sendiri', value: LAIN }])
/** A name typed now, not the unlisted one the client already had: saving adds it to the list. */
const industriBaru = computed(() => {
  const n = bacaIndustriMkt(f.industriLain)
  return f.industri === LAIN && !!n && !diDaftar(n) && n !== bacaIndustriMkt(klien.value?.industri) ? n : ''
})
/** The list's own spelling of an industry, or undefined when it is not on the list. */
const diDaftar = (v: string) => daftarIndustri.value.find(i => i.toLowerCase() === v.toLowerCase())
const opsiIzin = [{ value: 'ya' as const, label: 'Boleh dikirimi promo', icon: 'i-lucide-circle-check' }, { value: 'tidak' as const, label: 'Tidak mau', icon: 'i-lucide-circle-x' }]
const opsiHari = [{ label: 'Tgl', value: KOSONG }, ...Array.from({ length: 31 }, (_, i) => ({ label: String(i + 1), value: String(i + 1) }))]
const opsiBulan = [{ label: 'Bulan', value: KOSONG }, ...BULAN.map((b, i) => ({ label: b, value: String(i + 1) }))]
const pad = (n: string) => n.padStart(2, '0')
const opsiUlang = [{ label: 'Tiap tahun', value: KOSONG }, { label: 'Tiap 6 bulan', value: '6' }, { label: 'Tiap 3 bulan', value: '3' }, { label: 'Tiap bulan', value: '1' }]
/**
 * Industry and company anniversary belong to a company: for a person (Perusahaan empty) they appear only
 * when something is already filled in, with a hint to clear it (owner, 23 Dec 2026).
 */
const perorangan = computed(() => !perusahaanMkt({ perusahaan: f.perusahaan }))
const adaIndustri = computed(() => f.industri !== KOSONG)
const adaHut = computed(() => f.hutHari !== KOSONG || f.hutBulan !== KOSONG)
const SARAN_PERORANGAN = 'Klien perorangan tidak punya ini. Kosongkan, atau isi Perusahaan / Organisasi di atas.'
/** A person is offered "Ulang tahun" (their own party, on the birth date), a company "HUT perusahaan". */
const opsiAcara = computed(() => opsiAcaraRutinMkt(perorangan.value, f.acara, acaraTambahanMkt(st.value.clients)))

// ---- "+ Acara lain": null = the button, text = the open field ----
const acaraLain = ref<string | null>(null)
function tambahAcara() {
  const r = acaraBaruMkt(acaraLain.value ?? '', perorangan.value, [...opsiAcara.value, ...f.acara])
  if ('galat' in r) return toast.add({ title: r.galat, color: 'error' })
  if (f.acara.some(a => a.toLowerCase() === r.nama.toLowerCase())) toast.add({ title: `${r.nama} sudah dipilih.`, color: 'info' })
  else f.acara = [...f.acara, r.nama]
  acaraLain.value = null
}

/** Fill the form from a client (or empty it for a new one). */
function isiForm(c: ClientMkt | null | undefined) {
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
    industri: !industri ? KOSONG : (diDaftar(industri) ?? LAIN), industriLain: industri && !diDaftar(industri) ? industri : '',
    hutHari: hut ? String(Number(hut.slice(3))) : KOSONG, hutBulan: hut ? String(Number(hut.slice(0, 2))) : KOSONG,
    acara: bacaAcaraRutinMkt(c?.acaraRutin), pax: c?.paxBiasa ?? '', mitra: bacaKemitraanMkt(c?.kemitraan),
  })
  const pengingat = Object.entries(bacaPengingatAcaraMkt(c?.pengingatAcara))
  f.ingat = Object.fromEntries(pengingat.map(([a, x]) => [a, x.ingat]))
  f.bulanAcara = Object.fromEntries(pengingat.filter(([, x]) => x.bulan).map(([a, x]) => [a, String(x.bulan)]))
  f.tglAcara = Object.fromEntries(pengingat.filter(([, x]) => x.tanggal).map(([a, x]) => [a, String(x.tanggal)]))
  f.ulang = Object.fromEntries(pengingat.filter(([, x]) => x.ulang).map(([a, x]) => [a, String(x.ulang)]))
  f.catatanAcara = Object.fromEntries(pengingat.filter(([, x]) => x.catatan).map(([a, x]) => [a, x.catatan!]))
}

watch(open, (o) => {
  if (!o) return
  acaraLain.value = null
  ganti.value = null
  tetapHp.value = false
  isiForm(props.client)
}, { immediate: true })

// ---- Nomor sudah tercatat ----
/** Other clients with the typed number; none while an edited client keeps its own number. */
const hpSama = computed(() => {
  const c = klien.value
  return c && hpKunci(f.hp) === hpKunci(c.hp) ? [] : klienSeHpMkt(st.value.clients, f.hp, c?.id)
})
// The tick answers one number: typing another asks again.
watch(() => hpKunci(f.hp), () => (tetapHp.value = false))
/** "Pakai data ini": edit that client instead. What it holds stays; what was typed fills only what it lacks. */
function pakaiKlien(c: ClientMkt) {
  const ketik = { ...f }
  ganti.value = c
  tetapHp.value = false
  isiForm(c)
  for (const k of ['perusahaan', 'pic', 'jabatan', 'alamat', 'birthday', 'nextFU', 'pax'] as const) {
    if (f[k] === '' && ketik[k] !== '') Object.assign(f, { [k]: ketik[k] })
  }
  const catatan = ketik.catatan.trim()
  if (catatan && !f.catatan.includes(catatan)) f.catatan = [f.catatan.trim(), catatan].filter(Boolean).join('\n')
  if (f.source === KOSONG) Object.assign(f, { source: ketik.source, sourceLain: ketik.sourceLain })
  if (f.industri === KOSONG) Object.assign(f, { industri: ketik.industri, industriLain: ketik.industriLain })
  if (f.hutHari === KOSONG && f.hutBulan === KOSONG) Object.assign(f, { hutHari: ketik.hutHari, hutBulan: ketik.hutBulan })
  f.izinWa ??= ketik.izinWa
  f.acara = [...new Set([...f.acara, ...ketik.acara])]
  f.mitra = [...new Set([...f.mitra, ...ketik.mitra])]
  f.ingat = { ...ketik.ingat, ...f.ingat }
  f.bulanAcara = { ...ketik.bulanAcara, ...f.bulanAcara }
  f.tglAcara = { ...ketik.tglAcara, ...f.tglAcara }
  f.ulang = { ...ketik.ulang, ...f.ulang }
  f.catatanAcara = { ...ketik.catatanAcara, ...f.catatanAcara }
  toast.add({ title: `Form sekarang mengubah data ${c.nama}`, description: 'Data yang sudah ada tidak diganti. Yang tadi kamu ketik hanya mengisi kolom yang masih kosong. Periksa, lalu tekan Simpan Perubahan.', color: 'info' })
}

// ---- Pengingat acara tahunan: the rows as the form stands, by the same rules as Acara tahunan ----
const hari = hariIni()
const barisPengingat = computed(() => {
  const hut = f.hutHari !== KOSONG && f.hutBulan !== KOSONG ? hutSahMkt(`${pad(f.hutBulan)}-${pad(f.hutHari)}`) : ''
  // A row with only a note or a repeat (switch never touched) keeps the default switch.
  const disentuh = [...new Set([...Object.keys(f.ingat), ...Object.keys(f.ulang), ...Object.keys(f.catatanAcara)])]
  const pengingatAcara = Object.fromEntries(disentuh.map((a) => {
    const ingat = f.ingat[a] ?? pengingatAcaraMkt({ hut, birthday: f.birthday }, a).ingat
    const b = Number(f.bulanAcara[a])
    const t = Number(f.tglAcara[a])
    const lain = { ulang: Number(f.ulang[a]) || undefined, catatan: f.catatanAcara[a] }
    return [a, b ? (t ? { ingat, bulan: b, tanggal: t, ...lain } : { ingat, bulan: b, ...lain }) : { ingat, ...lain }]
  }))
  return jadwalPengingatMkt({ id: klien.value?.id ?? '', nama: f.nama, hut, birthday: f.birthday, acaraRutin: tulisAcaraRutinMkt(f.acara), pengingatAcara } as ClientMkt, hari)
})
const ketBaris = (r: JadwalPengingatMkt) => ketPengingatMkt(r, hari)
/** The months a repeating event falls in, so the picked month reads as one of them. */
function ketGiliran(r: JadwalPengingatMkt) {
  if (!r.ulang) return ''
  if (r.ulang === 1) return 'Berulang setiap bulan.'
  if (!r.bulan) return 'Pilih salah satu bulannya; yang lain dihitung sendiri.'
  const bulan = Array.from({ length: 12 / r.ulang }, (_, i) => (r.bulan! - 1 + i * r.ulang!) % 12).sort((a, b) => a - b)
  return `Berulang di ${bulan.map(b => BULAN[b]).join(', ')}.`
}

async function simpan() {
  const t = (s: string) => s.trim()
  if (!t(f.nama) || !t(f.hp)) return toast.add({ title: 'Lengkapi data', description: 'Nama & No. HP wajib diisi.', color: 'error' })
  if (hpSama.value.length && !tetapHp.value) {
    return toast.add({ title: 'Nomor HP sudah tercatat', description: klien.value
      ? 'Periksa nomornya, atau centang Tetap simpan dengan nomor ini.'
      : 'Tekan Pakai data ini, atau centang Tetap simpan sebagai klien baru.', color: 'error' })
  }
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
    .map(r => [r.acara, {
      ingat: r.ingat,
      ...(r.bulan ? { bulan: r.bulan, ...(r.tanggal ? { tanggal: r.tanggal } : {}) } : {}),
      ...(r.ulang ? { ulang: r.ulang } : {}),
      ...(r.catatan ? { catatan: r.catatan } : {}),
    }]))
  // No lastContact here: correcting a client's data is not talking to them.
  const isi = {
    nama: t(f.nama), perusahaan: perusahaanMkt({ perusahaan: f.perusahaan }), pic: t(f.pic), hp: t(f.hp), alamat: t(f.alamat), source,
    mktPIC: f.mktPIC, birthday: f.birthday, nextFU: f.nextFU, catatan: t(f.catatan),
    jabatan: t(f.jabatan), izinWa: f.izinWa ?? '' as const,
    industri: f.industri === LAIN ? (diDaftar(bacaIndustriMkt(f.industriLain)) ?? bacaIndustriMkt(f.industriLain)) : (f.industri === KOSONG ? '' : f.industri),
    hut, acaraRutin: tulisAcaraRutinMkt(f.acara), pengingatAcara, paxBiasa: bacaPaxMkt(f.pax), kemitraan: tulisKemitraanMkt(f.mitra),
  }
  // Saved past the duplicate check: Log Activity says with whom it shares the number.
  const nomorSama = hpSama.value.length ? ` · nomor HP sama dengan ${hpSama.value.map(x => x.nama).join(', ')}` : ''
  const tambahan = industriBaru.value
  sibuk.value = true
  const c = klien.value
  let id = c?.id ?? ''
  const ok = c
    ? await mktSimpan(() => tambalMkt<ClientMkt>('clients', c.id, isi, c.updatedAt), `Data ${isi.nama} diperbarui.`, { refType: 'client', refId: c.id, action: 'Data client diperbarui', detail: isi.nama + nomorSama })
    : await mktSimpan(async () => {
        const r = await buatMkt<ClientMkt>('clients', { ...isi, kode: kodeBerikutMkt(st.value.clients), mktPIC: isi.mktPIC || saya.value?.user.id, createdAt: hariIni(), lastContact: hariIni(), email: '', ig: '' })
        id = r.data.id
        await logDenganCobaLagi(() => logMkt('client', id, 'Lead baru masuk', isi.nama + (source ? ` · ${source}` : '') + nomorSama))
      }, `Client ${isi.nama} tersimpan.`)
  // After the client is stored, so a failed save adds nothing to the list.
  if (ok && tambahan) await tambahPilihan('industri', tambahan)
  sibuk.value = false
  if (!ok) return
  open.value = false
  emit('tersimpan', id)
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    :title="klien ? 'Edit Client' : 'Client Baru'"
    :description="klien ? [kodeKlienMkt(klien), klien.nama].filter(Boolean).join(' · ') : 'Tambah kontak ke CRM. Kode klien dibuat otomatis saat disimpan. Tahapan Lead→Deal hidup di event, bukan di client.'"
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
      <MarketingNomorSama
        v-model:tetap="tetapHp"
        :klien="hpSama"
        :bisa-pakai="!klien"
        :label-tetap="klien ? 'Tetap simpan dengan nomor ini' : undefined"
        class="sm:col-span-2"
        @pakai="pakaiKlien"
      />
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
      <!-- At a company client it is the contact person's birthday; the company's is HUT perusahaan (24 Dec 2026). -->
      <UFormField
        :label="perorangan ? 'Tanggal Lahir (opsional)' : 'Tanggal Lahir PIC (opsional)'"
        :help="perorangan ? undefined : 'Tanggal lahir orang yang dihubungi, bukan perusahaan. Ulang tahun perusahaan diisi di HUT perusahaan (Profil & izin).'"
      >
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
      <UFormField
        v-if="!perorangan || adaIndustri"
        label="Industri"
        :help="perorangan ? SARAN_PERORANGAN : undefined"
      >
        <USelect
          v-model="f.industri"
          :items="opsiIndustri"
          class="w-full"
        />
        <UInput
          v-if="f.industri === LAIN"
          v-model="f.industriLain"
          :placeholder="bisaTambah ? 'Nama industri baru' : 'Tulis industrinya'"
          aria-label="Nama industri baru"
          class="mt-2 w-full"
          autofocus
        />
        <p
          v-if="bisaTambah && industriBaru"
          class="mt-1 text-xs text-muted"
        >
          Ditambahkan ke daftar industri saat disimpan.
        </p>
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
        v-if="!perorangan || adaHut"
        label="HUT perusahaan"
        :help="perorangan ? SARAN_PERORANGAN : 'Tanggal dan bulan berdirinya, tanpa tahun.'"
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
        label="Kerja sama"
        help="Tandai kalau klien ini sponsor atau pasang branding di event kita. Boleh keduanya; yang bukan, biarkan kosong."
        class="sm:col-span-2"
      >
        <AppChipsBanyak
          v-model="f.mitra"
          :options="[...KEMITRAAN_MKT]"
        />
      </UFormField>
      <UFormField
        label="Acara rutin"
        :help="perorangan
          ? 'Acara yang biasa mereka adakan berulang. Boleh pilih lebih dari satu. Ulang tahun = merayakan ulang tahunnya sendiri; tanggalnya dari Tanggal Lahir. Tidak ada di daftar? Tekan + Acara lain.'
          : 'Acara yang biasa mereka adakan berulang. Boleh pilih lebih dari satu. Tidak ada di daftar? Tekan + Acara lain.'"
        class="sm:col-span-2"
      >
        <AppChipsBanyak
          v-model="f.acara"
          :options="opsiAcara"
        >
          <!-- Dashed, so it reads as "add one" and not as one more event to tick. -->
          <button
            v-if="acaraLain === null"
            type="button"
            class="chip-btn inline-flex items-center gap-1 rounded-field border border-dashed border-accented px-3 py-1.5 text-[13px] font-semibold text-muted transition-[color,border-color,transform] duration-150 ease-laks hover:border-gold hover:text-gold-deep active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-primary"
            @click="acaraLain = ''"
          >
            <UIcon
              name="i-lucide-plus"
              class="size-3.5"
            />
            Acara lain
          </button>
          <div
            v-else
            class="flex w-full items-center gap-1.5 sm:w-auto"
          >
            <UInput
              v-model="acaraLain"
              autofocus
              :maxlength="PANJANG_ACARA_MKT"
              placeholder="Nama acaranya, mis. Family day"
              aria-label="Nama acara rutin lain"
              class="min-w-0 flex-1 sm:w-60"
              @keydown.enter.prevent="tambahAcara"
            />
            <UButton
              label="Tambah"
              size="sm"
              @click="tambahAcara"
            />
            <UButton
              icon="i-lucide-x"
              size="sm"
              color="neutral"
              variant="ghost"
              aria-label="Batal menambah acara"
              @click="acaraLain = null"
            />
          </div>
        </AppChipsBanyak>
      </UFormField>
      <UFormField
        label="Pengingat acara tahunan"
        help="Nyalakan untuk acara yang memang diulang klien. Yang menyala muncul di Antrian Follow Up › Acara tahunan: yang setahun sekali 90 hari sebelumnya, yang tiap 6 atau 3 bulan 21 hari, yang tiap bulan 7 hari. HUT perusahaan dan ulang tahun memakai tanggalnya sendiri. Untuk rapat, seminar, dan sejenisnya pilih bulannya; tanggal boleh kosong, nanti dihitung dari awal bulan."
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
              class="flex gap-2 pt-1.5 pb-1.5"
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
            <div
              v-if="r.ingat"
              class="space-y-2 pb-1.5"
            >
              <div
                v-if="r.pakaiBulan"
                class="flex flex-wrap items-center gap-x-2 gap-y-1"
              >
                <USelect
                  :model-value="f.ulang[r.acara] || KOSONG"
                  :items="opsiUlang"
                  :aria-label="`Seberapa sering ${r.acara}`"
                  class="w-40"
                  @update:model-value="(v: string) => (f.ulang[r.acara] = v === KOSONG ? '' : v)"
                />
                <span
                  v-if="r.ulang"
                  class="text-xs text-muted"
                >{{ ketGiliran(r) }}</span>
              </div>
              <UInput
                v-model="f.catatanAcara[r.acara]"
                :maxlength="PANJANG_CATATAN_ACARA_MKT"
                placeholder="Catatan, mis. rapat direksi, 30 orang, ruang VIP"
                :aria-label="`Catatan ${r.acara}`"
                class="w-full"
              />
            </div>
          </li>
        </ul>
        <p
          v-else
          class="text-sm text-muted"
        >
          {{ perorangan ? 'Pilih acara rutin di atas' : 'Isi HUT perusahaan atau pilih acara rutin di atas' }}, lalu atur di sini mana yang diingatkan.
        </p>
      </UFormField>
    </div>
    <template #footer>
      <UButton
        :label="klien ? 'Simpan Perubahan' : 'Simpan Client'"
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
