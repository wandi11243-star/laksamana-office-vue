<!--
  Add seats to an order that exists (the group grew): tap free seats or a whole
  table, or count zone tickets, then save. A paid order takes the difference at
  once, so the QR codes its guests already hold keep working.
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { METODE_TIKET } from '~/utils/event-denah'
import type { ObjekDenah, PesananTiket } from '~/utils/event-denah'
import { angka, rupiah } from '~/utils/format'

const props = defineProps<{ pesanan: PesananTiket, eventId: string }>()
const emit = defineEmits<{ tutup: [], selesai: [] }>()

const toast = useToast()
const loket = useLoketTiket(() => props.eventId)
const { data: denah, error, refresh } = useAsyncData(`event-tix-tambah-${props.eventId}`, () => loket.denah())
const buka = computed({ get: () => true, set: (v) => {
  if (!v) emit('tutup')
} })

const lunas = computed(() => props.pesanan.status === 'Paid')
/** a compliment order stays free, whatever is added to it */
const gratis = computed(() => props.pesanan.method === 'compliment')
const METODE = METODE_TIKET.filter(m => m.value !== 'compliment')
const metode = ref('qris_bri')
/** one key per opening: pressing again after a lost answer cannot add twice */
const kunci = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

const semua = computed(() => denah.value?.objects ?? [])
const perId = computed(() => new Map(semua.value.map(o => [o.id, o])))
const lantaiAda = computed(() => [...new Set(semua.value.map(o => o.floor))].sort())
const lantai = ref('1')
const tampil = computed(() => semua.value.filter(o => o.floor === lantai.value))

const dipilih = ref(new Set<string>())
function ubah(ids: string[], pilih: boolean) {
  const s = new Set(dipilih.value)
  for (const id of ids) {
    if (pilih) s.add(id)
    else s.delete(id)
  }
  dipilih.value = s
}
function tekanKursi(k: ObjekDenah) {
  if (dipilih.value.has(k.id)) return ubah([k.id], false)
  if (perId.value.get(k.id)?.status !== 'free') return toast.add({ title: `Kursi ${k.label} sudah terpakai.`, color: 'error' })
  ubah([k.id], true)
}
/** A table takes all its free seats; pressed again it lets them go. */
function tekanMeja(kursi: ObjekDenah[]) {
  const kosong = kursi.filter(k => perId.value.get(k.id)?.status === 'free').map(k => k.id)
  if (!kosong.length) return toast.add({ title: 'Meja ini sudah penuh.', color: 'error' })
  ubah(kosong, !kosong.every(id => dipilih.value.has(id)))
}
const nama = (id: string) => {
  const o = perId.value.get(id)
  return o ? `${o.meja ? `${o.meja} · ` : ''}${o.label}` : ''
}

const zona = computed(() => (denah.value?.classes ?? []).filter(c => !c.seated))
const jumlahZona = ref<Record<string, number | string>>({})
const qty = (id: string) => Math.max(0, Math.floor(Number(jumlahZona.value[id]) || 0))
/** the classes being added, each with how many and the price typed for one */
const harga = ref<Record<string, string>>({})
const baris = computed(() => (denah.value?.classes ?? []).map(c => ({
  ...c,
  n: c.seated ? [...dipilih.value].filter(id => perId.value.get(id)?.class_id === c.id).length : qty(c.id),
})).filter(c => c.n > 0))
const hargaSatu = (c: { id: string, price: number }) => (gratis.value ? 0 : Number(harga.value[c.id] ?? c.price) || 0)
// ── extra chairs that are not drawn on the plan ──
const ekstra = ref({ note: '', qty: undefined as number | undefined, kelas: '', harga: null as string | null })
const kelasEkstra = computed(() => (denah.value?.classes ?? []).find(c => c.id === ekstra.value.kelas) ?? denah.value?.classes?.[0])
const qtyEkstra = computed(() => Math.max(0, Math.floor(Number(ekstra.value.qty) || 0)))
const hargaEkstra = computed(() => (gratis.value ? 0 : Number(ekstra.value.harga ?? kelasEkstra.value?.price) || 0))

const jumlah = computed(() => baris.value.reduce((t, c) => t + c.n, 0) + qtyEkstra.value)
const tambahan = computed(() => baris.value.reduce((t, c) => t + c.n * hargaSatu(c), 0) + qtyEkstra.value * hargaEkstra.value)
const bayarSekarang = computed(() => lunas.value && tambahan.value > 0)

const sibuk = ref(false)
async function simpan() {
  if (sibuk.value || !jumlah.value) return
  if (!gratis.value && baris.value.some(c => hargaSatu(c) <= 0)) return toast.add({ title: 'Harga per tiket belum diisi.', color: 'error' })
  if (qtyEkstra.value && !ekstra.value.note.trim()) return toast.add({ title: 'Isi catatan kursi ekstra, misalnya 88A meja 34.', color: 'error' })
  sibuk.value = true
  const rinci = (c: { id: string, price: number }) => ({
    price: hargaSatu(c),
    reason: hargaSatu(c) === c.price ? '' : 'Harga tambahan pesanan',
  })
  const n = jumlah.value
  try {
    await loket.tambah(props.pesanan.id, {
      key: kunci,
      seats: [...dipilih.value].map(id => ({ id, ...rinci(baris.value.find(c => c.id === perId.value.get(id)?.class_id)!) })),
      general: baris.value.filter(c => !c.seated).map(c => ({ class_id: c.id, qty: c.n, ...rinci(c) })),
      extra: qtyEkstra.value && kelasEkstra.value
        ? [{ class_id: kelasEkstra.value.id, qty: qtyEkstra.value, price: hargaEkstra.value, note: ekstra.value.note.trim() }]
        : [],
      ...(bayarSekarang.value ? { payment: { method: metode.value } } : {}),
    })
    toast.add({ title: `${n} tiket ditambahkan ke ${props.pesanan.name}.`, color: 'success' })
    emit('selesai')
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
    dipilih.value = new Set()
    await refresh()
  }
  finally {
    sibuk.value = false
  }
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="buka"
    :title="`Tambah kursi · ${pesanan.name}`"
    description="Ketuk meja atau kursi kosong. Tiketnya masuk ke pesanan ini."
    lebar="besar"
    detail
  >
    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      :title="apiErrorMessage(error)"
    >
      <template #actions>
        <UButton
          color="neutral"
          variant="outline"
          @click="refresh()"
        >
          Coba lagi
        </UButton>
      </template>
    </UAlert>
    <USkeleton
      v-else-if="!denah"
      class="h-96 w-full"
    />
    <div
      v-else
      class="grid grid-cols-1 gap-3"
    >
      <AppSeg
        v-model="lantai"
        :options="lantaiAda.map(l => ({ value: l, label: `Lantai ${l}` }))"
      />
      <EventDenahPeta
        :objek="tampil"
        :dipilih="dipilih"
        :cocok="null"
        @kursi="tekanKursi"
        @meja="tekanMeja"
      />
      <ul
        v-if="dipilih.size"
        class="flex flex-wrap gap-2"
      >
        <li
          v-for="id in dipilih"
          :key="id"
        >
          <UButton
            color="primary"
            variant="soft"
            trailing-icon="i-lucide-x"
            class="min-h-11"
            :aria-label="`Batal pilih kursi ${nama(id)}`"
            @click="ubah([id], false)"
          >
            {{ nama(id) }}
          </UButton>
        </li>
      </ul>
      <UFormField
        v-for="c in zona"
        :key="c.id"
        :label="`Tiket ${c.name} tanpa kursi`"
        :help="`Sisa ${angka(c.free)} tiket`"
      >
        <UInput
          v-model="jumlahZona[c.id]"
          type="number"
          inputmode="numeric"
          min="0"
          :max="c.free"
          placeholder="0"
          class="w-full"
        />
      </UFormField>
      <div class="grid gap-3 rounded-panel border border-default p-3">
        <p class="text-sm font-semibold text-highlighted">
          Kursi ekstra <span class="font-normal text-muted">(tidak digambar di denah)</span>
        </p>
        <UFormField label="Jumlah orang">
          <UInput
            v-model="ekstra.qty"
            type="number"
            inputmode="numeric"
            min="0"
            max="100"
            placeholder="0"
            class="w-full"
          />
        </UFormField>
        <template v-if="qtyEkstra">
          <UFormField
            label="Catatan"
            required
          >
            <UInput
              v-model="ekstra.note"
              maxlength="60"
              placeholder="Misalnya 88A, meja 34"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Kelas">
            <USelect
              :model-value="kelasEkstra?.id"
              :items="(denah.classes ?? []).map(c => ({ value: c.id, label: c.name }))"
              class="w-full"
              @update:model-value="ekstra.kelas = String($event)"
            />
          </UFormField>
          <UFormField
            v-if="!gratis"
            label="Harga per tiket"
            help="Isi 0 kalau free."
          >
            <AppNominal
              :model-value="ekstra.harga ?? String(kelasEkstra?.price ?? 0)"
              class="w-full"
              @update:model-value="ekstra.harga = String($event)"
            />
          </UFormField>
        </template>
      </div>
      <template v-if="!gratis">
        <UFormField
          v-for="c in baris"
          :key="c.id"
          :label="`Harga per tiket ${c.name} (${c.n} tiket)`"
          :help="`Harga normal ${rupiah(c.price)}. Ubah kalau grup ini dapat harga khusus.`"
        >
          <AppNominal
            :model-value="harga[c.id] ?? String(c.price)"
            class="w-full"
            @update:model-value="harga[c.id] = String($event)"
          />
        </UFormField>
      </template>
      <div
        v-if="bayarSekarang"
        class="grid gap-2"
      >
        <p class="text-sm">
          Pesanan ini sudah lunas, jadi tambahannya dibayar sekarang.
        </p>
        <div
          class="grid grid-cols-3 gap-2"
          role="radiogroup"
          aria-label="Metode bayar"
        >
          <UButton
            v-for="m in METODE"
            :key="m.value"
            :color="metode === m.value ? 'primary' : 'neutral'"
            :variant="metode === m.value ? 'solid' : 'outline'"
            role="radio"
            :aria-checked="metode === m.value"
            class="min-h-12 justify-center px-2 text-center text-xs whitespace-normal sm:text-sm"
            @click="metode = m.value"
          >
            {{ m.label }}
          </UButton>
        </div>
      </div>
      <p
        v-if="jumlah"
        class="rounded-field bg-muted p-3 text-base num"
        role="status"
      >
        Tambahan {{ jumlah }} tiket · <b>{{ rupiah(tambahan) }}</b> · total pesanan jadi <b>{{ rupiah(pesanan.total + tambahan) }}</b>
      </p>
    </div>
    <template #footer>
      <UButton
        color="primary"
        class="col-span-2 min-h-12 justify-center"
        :loading="sibuk"
        :disabled="sibuk || !jumlah"
        @click="simpan"
      >
        {{ sibuk ? 'Memproses…' : !jumlah ? 'Pilih kursi dulu' : bayarSekarang ? `Terima ${rupiah(tambahan)} & tambah` : `Tambah ${jumlah} tiket` }}
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        class="col-span-2"
        @click="emit('tutup')"
      >
        Batal
      </UButton>
    </template>
  </ResponsiveSheet>
</template>
