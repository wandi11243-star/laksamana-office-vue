<!--
  Database Klien › Pengaturan (owner, 25 Dec 2026: "bagian kontrol ... terutama settings itu nanti wajib dengan
  halaman baru"): what the team decides once and everything else follows. Aturan tingkat, the saved segments
  (rename and delete; they are made on the client table, where the filters are), Broadcast's two limits and the
  birthday gift texts. All of it is in Marketing's settings document, so it opens to whoever may open Marketing ›
  Pengaturan. Data restore / reset from the owner's CRM file is left out on purpose, and access stays in
  Marketing › Kelola Akses.
-->
<script setup lang="ts">
import type { SegmenKlienMkt } from '~/utils/marketing-segmen'
import type { UsulanHadiahMkt } from '~/utils/ulang-tahun'
import { SETTING_MKT_BAWAAN } from '~/utils/marketing'
import {
  MAKS_NAMA_SEGMEN_MKT, bacaSegmenKlienMkt, gantiNamaSegmenMkt, hapusSegmenMkt, ketSaringKlienMkt, salahSegmenMkt,
  saringKlienMkt,
} from '~/utils/marketing-segmen'
import { BATAS_SIARAN_BAWAAN, bacaBatasSiaranMkt, salahBatasSiaranMkt } from '~/utils/marketing-siaran'
import { MAKS_USULAN_HADIAH, bacaUsulanHadiahMkt } from '~/utils/ulang-tahun'
import { KEAKTIFAN_MKT, TINGKAT_MKT, syaratTingkatMkt } from '~/utils/marketing-tingkat'
import { konfirm } from '~/composables/useKonfirm'
import { hariIni } from '~/utils/format'

definePageMeta({ access: ['marketing'] })

const toast = useToast()
const { data: st, error } = useStateMkt()
const { saya, can, canView } = useAksesMkt()
const { aturan, ringkas: tingkatKlien } = useTingkatKlienMkt()
const oleh = () => saya.value?.user.name ?? ''

const sibuk = ref('')
/** One key of Marketing's settings, written over the latest stored document, with a Log Activity line. */
async function simpanSetelan(kunci: string, nilai: (lama: unknown) => unknown, pesan: string, action: string, detail: string) {
  if (sibuk.value || !canView('settings')) return false
  sibuk.value = kunci
  const ok = await mktSimpan(
    () => tulisDokumenMkt<Record<string, unknown>>('settings', lama => ({ ...SETTING_MKT_BAWAAN, ...(lama ?? {}), [kunci]: nilai(lama?.[kunci]) })),
    pesan,
    { refType: 'setting', action, detail: `${detail} · oleh ${oleh()}` },
  )
  sibuk.value = ''
  return ok
}

// ---- aturan tingkat ----
const aturanBuka = ref(false)
const ringkasAturan = computed(() => [
  { label: TINGKAT_MKT.vip.label, isi: syaratTingkatMkt(aturan.value, 'vip') },
  { label: TINGKAT_MKT.loyal.label, isi: syaratTingkatMkt(aturan.value, 'loyal') },
  { label: TINGKAT_MKT.regular.label, isi: syaratTingkatMkt(aturan.value, 'regular') || 'tidak dipakai' },
  { label: KEAKTIFAN_MKT.aktif.label, isi: `sampai ${aturan.value.aktif} hari` },
  { label: KEAKTIFAN_MKT.tidur.label, isi: `setelah ${aturan.value.tidur} hari` },
])

// ---- segmen ----
const segmen = computed(() => bacaSegmenKlienMkt(st.value.settings.segmenKlien))
const jumlahSegmen = (s: SegmenKlienMkt) => saringKlienMkt(st.value.clients, st.value.events, s.saring, tingkatKlien, hariIni()).length
const namaBuka = ref(false)
const dipilih = ref<SegmenKlienMkt | null>(null)
const namaBaru = ref('')
function mulaiGanti(s: SegmenKlienMkt) {
  dipilih.value = s
  namaBaru.value = s.nama
  namaBuka.value = true
}
async function gantiNama() {
  const s = dipilih.value
  if (!s || !can('edit_client')) return
  const salah = salahSegmenMkt(namaBaru.value, segmen.value.filter(x => x.id !== s.id))
  if (salah) return toast.add({ title: 'Belum bisa disimpan', description: salah, color: 'error' })
  const nama = namaBaru.value.trim()
  if (nama === s.nama) {
    namaBuka.value = false
    return
  }
  if (await simpanSetelan('segmenKlien', lama => gantiNamaSegmenMkt(lama, s.id, nama), 'Nama segmen diganti.', 'Segmen klien diganti nama', `${s.nama} → ${nama}`))
    namaBuka.value = false
}
async function hapusSegmen(s: SegmenKlienMkt) {
  if (!can('edit_client')) return
  const ya = await konfirm({ judul: `Hapus segmen "${s.nama}"?`, isi: 'Segmen ini hilang untuk semua kru. Data kliennya tetap ada.', tombol: 'Ya, hapus segmen' })
  if (!ya) return
  await simpanSetelan('segmenKlien', lama => hapusSegmenMkt(lama, s.id), `Segmen "${s.nama}" dihapus.`, 'Segmen klien dihapus', s.nama)
}

// ---- broadcast ----
const batas = computed(() => bacaBatasSiaranMkt(st.value.settings.batasSiaran))
const fBatas = reactive({ jeda: '', maks: '' })
// Refilled only when the stored numbers change, so a reload does not wipe what is being typed.
watch(() => `${batas.value.jeda}|${batas.value.maks}`, () => Object.assign(fBatas, { jeda: String(batas.value.jeda), maks: String(batas.value.maks) }), { immediate: true })
const batasDiketik = computed(() => ({ jeda: Number(fBatas.jeda), maks: Number(fBatas.maks) }))
const salahBatas = computed(() => salahBatasSiaranMkt(batasDiketik.value))
const batasBerubah = computed(() => batasDiketik.value.jeda !== batas.value.jeda || batasDiketik.value.maks !== batas.value.maks)
async function simpanBatas() {
  if (salahBatas.value) return
  const nilai = batasDiketik.value
  await simpanSetelan('batasSiaran', () => nilai, 'Batas broadcast disimpan untuk semua kru.', 'Batas broadcast diubah', `jeda ${nilai.jeda} hari · ${nilai.maks} pesan per hari`)
}

// ---- hadiah ulang tahun ----
const USULAN: { k: keyof UsulanHadiahMkt, label: string }[] = [
  { k: 'vip', label: TINGKAT_MKT.vip.label },
  { k: 'loyal', label: TINGKAT_MKT.loyal.label },
  { k: 'regular', label: TINGKAT_MKT.regular.label },
  { k: 'baru', label: TINGKAT_MKT.baru.label },
  { k: 'hut', label: 'HUT perusahaan' },
]
const usulan = computed(() => bacaUsulanHadiahMkt(st.value.settings.usulanHadiah))
const fUsulan = reactive<UsulanHadiahMkt>({ ...usulan.value })
watch(() => JSON.stringify(usulan.value), () => Object.assign(fUsulan, usulan.value), { immediate: true })
const usulanBerubah = computed(() => USULAN.some(u => fUsulan[u.k].trim() !== usulan.value[u.k]))
async function simpanUsulan() {
  const nilai = bacaUsulanHadiahMkt(fUsulan)
  if (await simpanSetelan('usulanHadiah', () => nilai, 'Usulan hadiah disimpan untuk semua kru.', 'Usulan hadiah ulang tahun diubah', USULAN.map(u => `${u.label}: ${nilai[u.k]}`).join(' · ')))
    Object.assign(fUsulan, nilai)
}
</script>

<template>
  <AppPage
    title="Pengaturan"
    description="Aturan yang dipakai bersama semua kru untuk klien."
  >
    <MarketingGerbang
      layar="settings"
      tetap
    >
      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :title="`Gagal memuat data Marketing: ${apiErrorMessage(error)}`"
        class="mb-5"
      />
      <template v-else>
        <AppPanel
          title="Aturan tingkat klien"
          description="Menentukan tanda VIP, Loyal, Regular, dan keaktifan."
        >
          <template #actions>
            <UButton
              label="Ubah aturan"
              icon="i-lucide-pencil"
              color="neutral"
              variant="outline"
              @click="aturanBuka = true"
            />
          </template>
          <dl class="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div
              v-for="a in ringkasAturan"
              :key="a.label"
            >
              <dt class="text-xs text-muted">
                {{ a.label }}
              </dt>
              <dd>{{ a.isi }}</dd>
            </div>
          </dl>
        </AppPanel>

        <AppPanel
          title="Segmen tersimpan"
          :count="segmen.length"
          description="Buat segmen baru dari saringan di halaman Database Klien."
        >
          <p
            v-if="!segmen.length"
            class="text-sm text-muted"
          >
            Belum ada segmen.
          </p>
          <ul
            v-else
            class="divide-y divide-default"
          >
            <li
              v-for="s in segmen"
              :key="s.id"
              class="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
            >
              <span class="min-w-0">
                <b class="block break-words text-highlighted">{{ s.nama }}</b>
                <span class="block text-xs text-muted">{{ ketSaringKlienMkt(s.saring).join(' · ') }}</span>
                <span class="block text-xs text-muted">{{ jumlahSegmen(s) }} klien sekarang{{ s.oleh ? ` · dibuat ${s.oleh}` : '' }}</span>
              </span>
              <span
                v-if="can('edit_client')"
                class="flex gap-2"
              >
                <UButton
                  label="Ganti nama"
                  icon="i-lucide-pencil"
                  color="neutral"
                  variant="outline"
                  size="sm"
                  @click="mulaiGanti(s)"
                />
                <UButton
                  icon="i-lucide-trash-2"
                  color="error"
                  variant="outline"
                  size="sm"
                  :aria-label="`Hapus segmen ${s.nama}`"
                  :disabled="!!sibuk"
                  @click="hapusSegmen(s)"
                />
              </span>
            </li>
          </ul>
        </AppPanel>

        <AppPanel
          title="Broadcast WhatsApp"
          description="Penjaga supaya klien tidak diserbu promo dan nomor WhatsApp tidak diblokir."
        >
          <form
            class="space-y-3"
            @submit.prevent="simpanBatas"
          >
            <div class="grid gap-3 sm:grid-cols-2">
              <UFormField
                label="Jeda per klien (hari)"
                :help="`Bawaan ${BATAS_SIARAN_BAWAAN.jeda} hari.`"
              >
                <AppAngka
                  v-model="fBatas.jeda"
                  :desimal="0"
                  class="w-full"
                />
              </UFormField>
              <UFormField
                label="Batas pesan per orang per hari"
                :help="`Bawaan ${BATAS_SIARAN_BAWAAN.maks}. Makin besar, makin berisiko diblokir WhatsApp.`"
              >
                <AppAngka
                  v-model="fBatas.maks"
                  :desimal="0"
                  class="w-full"
                />
              </UFormField>
            </div>
            <p
              v-if="salahBatas"
              class="text-sm text-error"
              role="alert"
            >
              {{ salahBatas }}
            </p>
            <UButton
              type="submit"
              label="Simpan batas"
              icon="i-lucide-check"
              :disabled="!!salahBatas || !batasBerubah"
              :loading="sibuk === 'batasSiaran'"
            />
          </form>
        </AppPanel>

        <AppPanel
          title="Usulan hadiah ulang tahun"
          description="Tampil di Marketing › Ulang tahun klien. Yang dikosongkan kembali ke teks bawaan."
        >
          <form
            class="space-y-3"
            @submit.prevent="simpanUsulan"
          >
            <div class="grid gap-3 sm:grid-cols-2">
              <UFormField
                v-for="u in USULAN"
                :key="u.k"
                :label="u.label"
              >
                <UInput
                  v-model="fUsulan[u.k]"
                  :maxlength="MAKS_USULAN_HADIAH"
                  class="w-full"
                />
              </UFormField>
            </div>
            <UButton
              type="submit"
              label="Simpan usulan"
              icon="i-lucide-check"
              :disabled="!usulanBerubah"
              :loading="sibuk === 'usulanHadiah'"
            />
          </form>
        </AppPanel>

        <p
          v-if="canView('staff')"
          class="text-sm text-muted"
        >
          Siapa yang boleh membuka dan mengubah diatur di
          <NuxtLink
            to="/marketing/staff"
            class="font-semibold text-primary underline"
          >Marketing › Kelola Akses</NuxtLink>.
        </p>
      </template>
    </MarketingGerbang>

    <MarketingTingkatAturan v-model:open="aturanBuka" />

    <ResponsiveSheet
      v-model:open="namaBuka"
      title="Ganti nama segmen"
      :description="dipilih ? ketSaringKlienMkt(dipilih.saring).join(' · ') : ''"
    >
      <form
        id="form-nama-segmen"
        @submit.prevent="gantiNama"
      >
        <UFormField
          label="Nama segmen"
          required
        >
          <UInput
            v-model="namaBaru"
            :maxlength="MAKS_NAMA_SEGMEN_MKT"
            class="w-full"
          />
        </UFormField>
      </form>
      <template #footer>
        <UButton
          type="submit"
          form="form-nama-segmen"
          label="Simpan"
          icon="i-lucide-check"
          :loading="sibuk === 'segmenKlien'"
        />
        <UButton
          label="Batal"
          color="neutral"
          variant="outline"
          @click="namaBuka = false"
        />
      </template>
    </ResponsiveSheet>
  </AppPage>
</template>
