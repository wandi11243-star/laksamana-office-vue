<!-- New partner or edit one. Emits the id, so the program form can pick the partner just made. -->
<script setup lang="ts">
import type { PromoMitra } from '~/utils/promo-voucher'
import { TIPE_MITRA } from '~/utils/promo-voucher'

const props = defineProps<{ mitra?: PromoMitra | null }>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ simpan: [id: string] }>()

const kosong = () => ({ nama: '', tipe: 'Komunitas', pic: '', hp: '', catatan: '' })
const isi = ref(kosong())
watch(open, (b) => {
  if (!b) return
  const m = props.mitra
  isi.value = m ? { nama: m.nama, tipe: m.tipe, pic: m.pic, hp: m.hp, catatan: m.catatan } : kosong()
})

const { sibuk, kirim } = usePromoKirim()
async function simpan() {
  let id = ''
  const ok = await kirim(async () => {
    const path = props.mitra ? `/promo/mitra/${props.mitra.id}` : '/promo/mitra'
    const { data } = await useApi()<Envelope<{ id: string }>>(path, { method: props.mitra ? 'PUT' : 'POST', body: isi.value })
    id = data.id
  }, 'Mitra tersimpan.')
  if (ok) {
    open.value = false
    emit('simpan', id)
  }
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    :title="mitra ? 'Ubah mitra' : 'Mitra baru'"
  >
    <div class="grid gap-3 sm:grid-cols-2">
      <UFormField
        label="Nama"
        class="sm:col-span-2"
        required
      >
        <UInput
          v-model="isi.nama"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Jenis"
        class="sm:col-span-2"
      >
        <USelect
          v-model="isi.tipe"
          :items="TIPE_MITRA"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Kontak">
        <UInput
          v-model="isi.pic"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Nomor HP">
        <UInput
          v-model="isi.hp"
          class="w-full"
          type="tel"
          inputmode="tel"
        />
      </UFormField>
      <UFormField
        label="Catatan"
        class="sm:col-span-2"
      >
        <UTextarea
          v-model="isi.catatan"
          class="w-full"
          :rows="3"
        />
      </UFormField>
    </div>
    <template #footer>
      <UButton
        :loading="sibuk"
        :disabled="!isi.nama.trim()"
        @click="simpan"
      >
        Simpan
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        @click="open = false"
      >
        Batal
      </UButton>
    </template>
  </ResponsiveSheet>
</template>
