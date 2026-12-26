<!--
  The promos of one event: the crew fills them in here and picks one while
  booking. Saved as a whole list (PUT /event/events/{id}/promos).
-->
<script setup lang="ts">
import type { KelasDenah, PromoTiket } from '~/utils/event-denah'

const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ eventId: string, promos: PromoTiket[], kelas: KelasDenah[], segarkan: () => Promise<unknown> }>()

const loket = useLoketTiket(() => props.eventId)
const toast = useToast()

interface Draf { id?: string, name: string, type: PromoTiket['type'], class_ids: string[], active: boolean, tiers: { min: string, price: string }[], buy: string, free: string }
const draf = ref<Draf>()
const sibuk = ref(false)

watch(open, (v) => {
  if (!v) draf.value = undefined
})

const namaKelas = (ids: string[]) => props.kelas.filter(k => ids.includes(k.id)).map(k => k.name).join(', ')

function isi(p?: PromoTiket) {
  draf.value = {
    id: p?.id,
    name: p?.name ?? '',
    type: p?.type ?? 'bertingkat',
    class_ids: [...(p?.class_ids ?? [])],
    active: p?.active ?? true,
    tiers: p?.tiers.length ? p.tiers.map(t => ({ min: String(t.min), price: String(t.price) })) : [{ min: '', price: '' }],
    buy: String(p?.buy || ''),
    free: String(p?.free || ''),
  }
}
function pilihKelas(id: string, ya: boolean) {
  const d = draf.value!
  d.class_ids = ya ? [...d.class_ids, id] : d.class_ids.filter(x => x !== id)
}

async function kirim(daftar: unknown[], pesan: string) {
  if (sibuk.value) return
  sibuk.value = true
  try {
    await loket.simpanPromo(daftar)
    await props.segarkan()
    draf.value = undefined
    toast.add({ title: pesan, color: 'success' })
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    sibuk.value = false
  }
}

function simpan() {
  const d = draf.value!
  const tiers = d.tiers.filter(t => t.min || t.price).map(t => ({ min: Number(t.min), price: Number(t.price) }))
  const salah = !d.name.trim()
    ? 'Nama promo wajib diisi.'
    : !d.class_ids.length
        ? 'Pilih kategori tiket yang dapat promo.'
        : d.type === 'gratis'
          ? (Number(d.buy) >= 1 && Number(d.free) >= 1 ? '' : 'Isi jumlah beli dan jumlah gratis.')
          : tiers.length && tiers.every(t => t.min >= 1 && t.price >= 1) ? '' : 'Lengkapi jumlah tiket dan harga di tiap tingkat.'
  if (salah) return toast.add({ title: salah, color: 'error' })

  const baru = {
    id: d.id,
    name: d.name.trim(),
    type: d.type,
    class_ids: d.class_ids,
    active: d.active,
    ...(d.type === 'gratis' ? { buy: Number(d.buy), free: Number(d.free) } : { tiers }),
  }
  const daftar = d.id ? props.promos.map(p => (p.id === d.id ? baru : p)) : [...props.promos, baru]
  kirim(daftar, 'Promo tersimpan.')
}
const hapus = () => kirim(props.promos.filter(p => p.id !== draf.value?.id), 'Promo dihapus.')
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    detail
    :title="draf ? (draf.id ? 'Ubah promo' : 'Promo baru') : 'Promo event'"
    description="Dipilih saat memesan kursi atau tiket."
  >
    <template #default>
      <div
        v-if="!draf"
        class="flex flex-col gap-2"
      >
        <p
          v-if="!promos.length"
          class="text-sm text-muted"
        >
          Belum ada promo untuk event ini.
        </p>
        <button
          v-for="p in promos"
          :key="p.id"
          type="button"
          class="flex min-h-12 items-start justify-between gap-3 rounded-[10px] border border-default p-3 text-left"
          @click="isi(p)"
        >
          <span class="min-w-0">
            <span class="block font-semibold text-highlighted">{{ p.name }}</span>
            <span class="block text-sm text-muted">{{ ringkasPromo(p) }}</span>
            <span class="block text-xs text-muted">{{ namaKelas(p.class_ids) }}</span>
          </span>
          <AppStatus
            :color="p.active ? 'success' : 'neutral'"
            :icon="p.active ? 'i-lucide-check' : 'i-lucide-pause'"
          >
            {{ p.active ? 'Aktif' : 'Mati' }}
          </AppStatus>
        </button>
      </div>

      <div
        v-else
        class="flex flex-col gap-3"
      >
        <UFormField
          label="Nama promo"
          required
        >
          <UInput
            v-model="draf.name"
            placeholder="Mis. Bundling VIP"
            maxlength="60"
            class="w-full"
          />
        </UFormField>
        <AppSeg
          v-model="draf.type"
          :options="[{ value: 'bertingkat', label: 'Harga per jumlah' }, { value: 'gratis', label: 'Beli X gratis Y' }]"
        />
        <UFormField
          label="Berlaku untuk"
          required
        >
          <div class="flex flex-wrap gap-x-4">
            <UCheckbox
              v-for="k in kelas"
              :key="k.id"
              :model-value="draf.class_ids.includes(k.id)"
              :label="`${k.name} (${rupiah(k.price)})`"
              class="min-h-11 items-center"
              @update:model-value="pilihKelas(k.id, $event === true)"
            />
          </div>
        </UFormField>

        <template v-if="draf.type === 'bertingkat'">
          <div
            v-for="(t, i) in draf.tiers"
            :key="i"
            class="flex items-end gap-2"
          >
            <UFormField
              label="Mulai tiket ke"
              class="w-28"
            >
              <UInput
                v-model="t.min"
                type="number"
                min="1"
                class="w-full"
              />
            </UFormField>
            <UFormField
              label="Harga per tiket"
              class="min-w-0 flex-1"
            >
              <AppNominal
                v-model="t.price"
                class="w-full"
              />
            </UFormField>
            <UButton
              color="neutral"
              variant="ghost"
              icon="i-lucide-x"
              aria-label="Hapus tingkat"
              class="min-h-11"
              :disabled="draf.tiers.length === 1"
              @click="draf.tiers.splice(i, 1)"
            />
          </div>
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-plus"
            class="self-start"
            :disabled="draf.tiers.length >= 10"
            @click="draf.tiers.push({ min: '', price: '' })"
          >
            Tambah tingkat
          </UButton>
          <p class="text-sm text-muted">
            Jumlah di bawah tingkat pertama memakai harga biasa. Contoh: mulai 3 tiket, Rp 210.000 per tiket.
          </p>
        </template>
        <template v-else>
          <div class="grid grid-cols-2 gap-3">
            <UFormField label="Beli (tiket)">
              <UInput
                v-model="draf.buy"
                type="number"
                min="1"
                class="w-full"
              />
            </UFormField>
            <UFormField label="Gratis (tiket)">
              <UInput
                v-model="draf.free"
                type="number"
                min="1"
                class="w-full"
              />
            </UFormField>
          </div>
          <p class="text-sm text-muted">
            Pilih sekalian kursi gratisnya. Contoh beli 10 gratis 1: pilih 11 kursi, 1 di antaranya Rp 0.
          </p>
        </template>

        <UCheckbox
          v-model="draf.active"
          label="Promo aktif"
          class="min-h-11 items-center"
        />
        <UButton
          v-if="draf.id"
          color="error"
          variant="ghost"
          icon="i-lucide-trash-2"
          class="self-start"
          :disabled="sibuk"
          @click="hapus"
        >
          Hapus promo
        </UButton>
      </div>
    </template>
    <template #footer>
      <template v-if="draf">
        <UButton
          color="primary"
          class="col-span-2 min-h-12 justify-center"
          :loading="sibuk"
          :disabled="sibuk"
          @click="simpan"
        >
          {{ sibuk ? 'Memproses…' : 'Simpan promo' }}
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          class="col-span-2 justify-center"
          :disabled="sibuk"
          @click="draf = undefined"
        >
          Kembali
        </UButton>
      </template>
      <UButton
        v-else
        color="primary"
        icon="i-lucide-plus"
        class="col-span-2 min-h-12 justify-center"
        @click="isi()"
      >
        Tambah promo
      </UButton>
    </template>
  </ResponsiveSheet>
</template>
