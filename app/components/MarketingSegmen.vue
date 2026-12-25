<!--
  Database Klien › Segmen tersimpan: the saved filters as buttons above the table's filters, "Simpan segmen" for
  the filters on screen, and "Hapus segmen" while one is on (utils/marketing-segmen.ts). One list for the whole
  team. A segment is "on" when the filters on screen equal it, so changing any filter lets go of it by itself.
  Saving and deleting need the client edit right; everyone who sees the table can use one.
-->
<script setup lang="ts">
import type { SaringKlienMkt, SegmenKlienMkt } from '~/utils/marketing-segmen'
import { SETTING_MKT_BAWAAN } from '~/utils/marketing'
import {
  MAKS_NAMA_SEGMEN_MKT, SARING_KLIEN_KOSONG, adaSaringKlienMkt, bacaSegmenKlienMkt, hapusSegmenMkt,
  ketSaringKlienMkt, salahSegmenMkt, samaSaringKlienMkt, tambahSegmenMkt,
} from '~/utils/marketing-segmen'
import { konfirm } from '~/composables/useKonfirm'

const saring = defineModel<SaringKlienMkt>({ required: true })
/** How many clients the filters on screen show. */
defineProps<{ jumlah: number }>()

const toast = useToast()
const { data: st } = useStateMkt()
const { saya, can } = useAksesMkt()

const daftar = computed(() => bacaSegmenKlienMkt(st.value.settings.segmenKlien))
const aktif = computed(() => daftar.value.find(s => samaSaringKlienMkt(s.saring, saring.value)) ?? null)
const tersaring = computed(() => adaSaringKlienMkt(saring.value))
const boleh = computed(() => can('edit_client'))

function pakai(s: SegmenKlienMkt) {
  saring.value = { ...(aktif.value?.id === s.id ? SARING_KLIEN_KOSONG : s.saring) }
}
function bersihkan() {
  saring.value = { ...SARING_KLIEN_KOSONG }
}

const buka = ref(false)
const nama = ref('')
const sibuk = ref(false)
function mulaiSimpan() {
  nama.value = ''
  buka.value = true
}
const ubahSetelan = (ubah: (lama: unknown) => SegmenKlienMkt[]) =>
  tulisDokumenMkt<Record<string, unknown>>('settings', lama => ({ ...SETTING_MKT_BAWAAN, ...(lama ?? {}), segmenKlien: ubah(lama?.segmenKlien) }))

async function simpan() {
  if (sibuk.value || !boleh.value) return
  const salah = salahSegmenMkt(nama.value, daftar.value)
  if (salah) return toast.add({ title: 'Belum bisa disimpan', description: salah, color: 'error' })
  const s: SegmenKlienMkt = {
    id: `sg_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    nama: nama.value.trim(),
    saring: { ...saring.value, q: saring.value.q.trim() },
    oleh: saya.value?.user.name ?? '',
  }
  sibuk.value = true
  const ok = await mktSimpan(
    () => ubahSetelan(lama => tambahSegmenMkt(lama, s)),
    `Segmen "${s.nama}" tersimpan untuk semua kru.`,
    { refType: 'setting', action: 'Segmen klien disimpan', detail: `${s.nama} · ${ketSaringKlienMkt(s.saring).join(', ')} · oleh ${s.oleh}` },
  )
  sibuk.value = false
  if (ok) buka.value = false
}

async function hapus() {
  const s = aktif.value
  if (!s || sibuk.value || !boleh.value) return
  const ya = await konfirm({
    judul: `Hapus segmen "${s.nama}"?`,
    isi: 'Segmen ini hilang untuk semua kru. Data kliennya tetap ada.',
    tombol: 'Ya, hapus segmen',
  })
  if (!ya) return
  sibuk.value = true
  await mktSimpan(
    () => ubahSetelan(lama => hapusSegmenMkt(lama, s.id)),
    `Segmen "${s.nama}" dihapus.`,
    { refType: 'setting', action: 'Segmen klien dihapus', detail: `${s.nama} · oleh ${saya.value?.user.name ?? ''}` },
  )
  sibuk.value = false
}
</script>

<template>
  <div
    v-if="daftar.length || tersaring || boleh"
    class="mb-3 flex flex-wrap items-center gap-2"
  >
    <span class="text-sm font-semibold text-muted">Segmen</span>
    <UButton
      v-for="s in daftar"
      :key="s.id"
      :label="s.nama"
      :title="ketSaringKlienMkt(s.saring).join(' · ')"
      :icon="aktif?.id === s.id ? 'i-lucide-check' : 'i-lucide-bookmark'"
      :color="aktif?.id === s.id ? 'primary' : 'neutral'"
      :variant="aktif?.id === s.id ? 'solid' : 'outline'"
      :aria-pressed="aktif?.id === s.id"
      size="sm"
      class="max-w-full normal-case"
      @click="pakai(s)"
    />
    <span
      v-if="!daftar.length && !tersaring"
      class="text-sm text-muted"
    >Pilih saringan di bawah, lalu simpan supaya bisa dipakai lagi.</span>
    <UButton
      v-if="boleh && tersaring && !aktif"
      label="Simpan segmen"
      icon="i-lucide-bookmark-plus"
      color="neutral"
      variant="soft"
      size="sm"
      @click="mulaiSimpan"
    />
    <UButton
      v-if="boleh && aktif"
      label="Hapus segmen"
      icon="i-lucide-trash-2"
      color="error"
      variant="ghost"
      size="sm"
      :loading="sibuk"
      @click="hapus"
    />
    <UButton
      v-if="tersaring"
      label="Hapus filter"
      icon="i-lucide-x"
      color="neutral"
      variant="ghost"
      size="sm"
      @click="bersihkan"
    />
  </div>

  <ResponsiveSheet
    v-model:open="buka"
    title="Simpan segmen"
    description="Dipakai bersama semua kru, di Database Klien dan Broadcast."
  >
    <form
      id="form-segmen"
      class="space-y-4"
      @submit.prevent="simpan"
    >
      <UFormField
        label="Nama segmen"
        required
      >
        <UInput
          v-model="nama"
          :maxlength="MAKS_NAMA_SEGMEN_MKT"
          placeholder="Contoh: VIP yang mulai jarang"
          class="w-full"
        />
      </UFormField>
      <div class="text-sm">
        <p class="mb-1 font-semibold text-highlighted">
          Saringan yang disimpan
        </p>
        <ul class="list-disc pl-5 text-muted">
          <li
            v-for="k in ketSaringKlienMkt(saring)"
            :key="k"
          >
            {{ k }}
          </li>
        </ul>
        <p class="mt-2 text-muted">
          Sekarang {{ jumlah }} klien. Isinya ikut berubah saat data klien berubah.
        </p>
      </div>
    </form>
    <template #footer>
      <UButton
        type="submit"
        form="form-segmen"
        label="Simpan"
        icon="i-lucide-check"
        :loading="sibuk"
      />
      <UButton
        label="Batal"
        color="neutral"
        variant="outline"
        @click="buka = false"
      />
    </template>
  </ResponsiveSheet>
</template>
