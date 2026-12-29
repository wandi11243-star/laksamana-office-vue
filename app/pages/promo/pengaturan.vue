<!-- Promo & Voucher › Pengaturan: when approval is needed, reminders, and who is who in the team. -->
<script setup lang="ts">
import type { PromoAnggota, PromoPeran, PromoSet } from '~/utils/promo-voucher'
import { DIVISI_PROMO, PERAN_PROMO } from '~/utils/promo-voucher'

definePageMeta({ access: ['promo'] })

const { data } = useStatePromo()
const boleh = usePromoHak()
const { sibuk, kirim } = usePromoKirim()

const set = ref<PromoSet | null>(null)
watch(() => data.value?.set, (s) => {
  if (s) set.value = { ...s }
}, { immediate: true })
const angka = (v: string | number) => Number(String(v).replace(/\D/g, '')) || 0
const berubah = computed(() => JSON.stringify(set.value) !== JSON.stringify(data.value?.set))
const simpanSet = () => kirim(() => useApi()('/promo/pengaturan', { method: 'PUT', body: set.value! }), 'Tersimpan.')

const { data: akun } = useAsyncData(
  'promo-akun',
  async () => (boleh('atur') ? (await useApi()<Envelope<{ key: string, nama: string }[]>>('/promo/akun')).data : []),
  { watch: [() => data.value?.saya.peran] },
)
const opsiAkun = computed(() => {
  const ada = new Set(data.value?.anggota.map(a => a.key) ?? [])
  return (akun.value ?? []).filter(a => !ada.has(a.key)).map(a => ({ value: a.key, label: a.nama }))
})

const buka = ref(false)
const lama = shallowRef<PromoAnggota | null>(null)
const form = ref({ key: '', jabatan: '', peran: 'kasir' as PromoPeran, div: ['kasir'] as string[] })
function ubah(a: PromoAnggota | null) {
  lama.value = a
  form.value = a ? { key: a.key, jabatan: a.jabatan, peran: a.peran, div: [...a.div] } : { key: '', jabatan: '', peran: 'kasir', div: ['kasir'] }
  buka.value = true
}
async function simpan() {
  const { key, ...body } = form.value
  if (await kirim(() => useApi()(`/promo/anggota/${encodeURIComponent(key)}`, { method: 'PUT', body }), 'Tersimpan.')) buka.value = false
}
async function hapus() {
  const a = lama.value
  if (!a || !await konfirm({ judul: 'Hapus anggota?', isi: `${a.nama} kembali menjadi kru tanpa divisi di modul ini. Akun Office-nya tetap ada.` })) return
  if (await kirim(() => useApi()(`/promo/anggota/${encodeURIComponent(a.key)}`, { method: 'DELETE' }), 'Anggota dihapus.')) buka.value = false
}
const opsiPeran = Object.entries(PERAN_PROMO).map(([value, label]) => ({ value, label }))
const opsiDivisi = Object.entries(DIVISI_PROMO).map(([value, label]) => ({ value, label }))
const pilihDivisi = (d: string) => (form.value.div = form.value.div.includes(d) ? form.value.div.filter(x => x !== d) : [...form.value.div, d])
</script>

<template>
  <AppPage
    kicker="Sistem"
    title="Pengaturan"
    description="Batas persetujuan, pengingat, dan anggota tim."
  >
    <PromoMuat
      v-slot="{ st }"
      hak="atur"
      tolak="Pengaturan hanya untuk Manajemen."
    >
      <div
        v-if="set"
        class="grid gap-4 lg:grid-cols-2 lg:items-start"
      >
        <AppPanel
          title="Kapan butuh persetujuan"
          icon="i-lucide-lock"
        >
          <div class="grid gap-3">
            <UFormField
              label="Diskon mulai dari (%)"
              help="Diskon sebesar ini atau lebih harus disetujui."
            >
              <UInput
                :model-value="set.batasPersen"
                class="w-full"
                inputmode="numeric"
                @update:model-value="v => set!.batasPersen = angka(v)"
              />
            </UFormField>
            <UFormField
              label="Biaya maksimal di atas"
              help="Kuota dikali biaya per pemakaian."
            >
              <AppNominal
                :model-value="set.batasBiaya"
                class="w-full"
                @update:model-value="v => set!.batasBiaya = angka(v)"
              />
            </UFormField>
            <UFormField
              label="Rata-rata bill"
              help="Untuk memperkirakan biaya diskon tanpa batas maksimal. Ganti dengan angka dari POS."
            >
              <AppNominal
                :model-value="set.rataBill"
                class="w-full"
                @update:model-value="v => set!.rataBill = angka(v)"
              />
            </UFormField>
            <UCheckbox
              v-model="set.sponsorSetuju"
              label="Semua sponsor event harus disetujui manajemen"
            />
          </div>
        </AppPanel>
        <AppPanel
          title="Pengingat"
          icon="i-lucide-triangle-alert"
        >
          <div class="grid gap-3">
            <UFormField
              label="Ingatkan sebelum berakhir (hari)"
              help="Muncul di Hari ini."
            >
              <UInput
                :model-value="set.ingatHari"
                class="w-full"
                inputmode="numeric"
                @update:model-value="v => set!.ingatHari = angka(v)"
              />
            </UFormField>
            <UFormField
              label="Ingatkan saat sisa kuota (%)"
              help="Muncul di Hari ini."
            >
              <UInput
                :model-value="set.ingatKuota"
                class="w-full"
                inputmode="numeric"
                @update:model-value="v => set!.ingatKuota = angka(v)"
              />
            </UFormField>
          </div>
          <UButton
            class="mt-4"
            :disabled="!berubah"
            :loading="sibuk"
            @click="simpanSet"
          >
            Simpan pengaturan
          </UButton>
        </AppPanel>
      </div>

      <AppPanel
        title="Anggota tim"
        icon="i-lucide-users"
        :count="st.anggota.length"
        description="Akun yang tidak ada di sini dianggap kru tanpa divisi. Admin modul selalu Manajemen."
      >
        <template #actions>
          <UButton
            size="sm"
            icon="i-lucide-plus"
            @click="ubah(null)"
          >
            Tambah
          </UButton>
        </template>
        <p
          v-if="!st.anggota.length"
          class="text-sm text-muted"
        >
          Belum ada anggota tim. Tambahkan kasir, host, dan kru lain supaya briefing sampai ke mereka.
        </p>
        <ul class="divide-y divide-default">
          <li
            v-for="a in st.anggota"
            :key="a.key"
            class="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5"
          >
            <div class="min-w-0 flex-1">
              <b class="text-highlighted">{{ a.nama }}</b>
              <span class="block text-xs text-muted">{{ a.jabatan ? `${a.jabatan} · ` : '' }}{{ a.div.map(d => DIVISI_PROMO[d]).join(', ') }}</span>
            </div>
            <AppStatus
              color="gold"
              size="sm"
            >
              {{ PERAN_PROMO[a.peran] }}
            </AppStatus>
            <UButton
              size="sm"
              color="neutral"
              variant="outline"
              @click="ubah(a)"
            >
              Ubah
            </UButton>
          </li>
        </ul>
      </AppPanel>
    </PromoMuat>

    <ResponsiveSheet
      v-model:open="buka"
      :title="lama ? `Ubah ${lama.nama}` : 'Anggota baru'"
    >
      <div class="grid gap-3">
        <UFormField
          v-if="!lama"
          label="Akun Office"
          required
        >
          <USelectMenu
            v-model="form.key"
            value-key="value"
            :items="opsiAkun"
            class="w-full"
            placeholder="Pilih akun"
          />
        </UFormField>
        <UFormField label="Jabatan">
          <UInput
            v-model="form.jabatan"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Hak akses">
          <USelect
            v-model="form.peran"
            :items="opsiPeran"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Divisi">
          <PromoPil
            :options="opsiDivisi"
            :aktif="d => form.div.includes(d)"
            @pilih="pilihDivisi"
          />
        </UFormField>
        <UButton
          v-if="lama"
          color="error"
          variant="soft"
          class="justify-self-start"
          @click="hapus"
        >
          Hapus anggota
        </UButton>
      </div>
      <template #footer>
        <UButton
          :loading="sibuk"
          :disabled="!form.key || !form.div.length"
          @click="simpan"
        >
          Simpan
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          @click="buka = false"
        >
          Batal
        </UButton>
      </template>
    </ResponsiveSheet>
  </AppPage>
</template>
