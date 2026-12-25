<!--
  Upgrade or downgrade: give up some tickets of an order and take the same
  number elsewhere. The crew decides what happens with the price difference:
  paid by the guest, kept as it is, or given back (Manajemen only).
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { METODE_TIKET } from '~/utils/event-denah'
import type { ObjekDenah, PesananTiket } from '~/utils/event-denah'
import { manajemenEvent } from '~/utils/layar/event'
import { rupiah } from '~/utils/format'

const props = defineProps<{ pesanan: PesananTiket, eventId: string }>()
const emit = defineEmits<{ tutup: [], selesai: [] }>()

const toast = useToast()
const me = useMe()
const loket = useLoketTiket(() => props.eventId)
const { data: denah, error, refresh } = useAsyncData(`event-tix-tukar-${props.eventId}`, () => loket.denah())
const buka = computed({ get: () => true, set: (v) => {
  if (!v) emit('tutup')
} })

const lunas = computed(() => props.pesanan.status === 'Paid')
const gratis = computed(() => props.pesanan.method === 'compliment')
const METODE = METODE_TIKET.filter(m => m.value !== 'compliment')
const metode = ref('qris_bri')
/** one key per opening: pressing again after a lost answer cannot swap twice */
const kunci = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

// ── what is given up ──
const lepas = ref(new Set<string>())
const lepasZona = ref<number>()
const jmlLepasZona = computed(() => Math.min(props.pesanan.standing ?? 0, Math.max(0, Math.floor(Number(lepasZona.value) || 0))))
function tandai(id: string) {
  const s = new Set(lepas.value)
  if (!s.delete(id)) s.add(id)
  lepas.value = s
}
const jmlLepas = computed(() => lepas.value.size + jmlLepasZona.value)
/** what the order was charged for the tickets given up */
const nilaiLama = computed(() => {
  let sisa = jmlLepasZona.value
  let total = 0
  for (const l of props.pesanan.lines ?? []) {
    if (l.seat_id) total += lepas.value.has(l.seat_id) ? l.price : 0
    else if (l.kind !== 'extra') {
      const n = Math.min(sisa, l.capacity)
      sisa -= n
      total += Math.floor(l.price * n / l.capacity)
    }
  }
  return total
})

// ── what is taken instead ──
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
/** A table takes as many of its free seats as are still needed. */
function tekanMeja(kursi: ObjekDenah[]) {
  const kosong = kursi.filter(k => perId.value.get(k.id)?.status === 'free').map(k => k.id)
  if (!kosong.length) return toast.add({ title: 'Meja ini sudah penuh.', color: 'error' })
  if (kosong.some(id => dipilih.value.has(id))) return ubah(kosong, false)
  const perlu = jmlLepas.value - jmlBaru.value
  if (perlu < 1) return toast.add({ title: 'Jumlah pengganti sudah cukup. Tandai dulu tiket lama kalau mau lebih.' })
  ubah(kosong.slice(0, perlu), true)
}
const nama = (id: string) => {
  const o = perId.value.get(id)
  return o ? `${o.meja ? `${o.meja} · ` : ''}${o.label}` : ''
}
const zona = computed(() => (denah.value?.classes ?? []).filter(c => !c.seated))
const jumlahZona = ref<Record<string, number | string>>({})
const qty = (id: string) => Math.max(0, Math.floor(Number(jumlahZona.value[id]) || 0))
const jmlBaru = computed(() => dipilih.value.size + zona.value.reduce((t, c) => t + qty(c.id), 0))
const nilaiBaru = computed(() => {
  const harga = new Map((denah.value?.classes ?? []).map(c => [c.id, c.price]))
  return [...dipilih.value].reduce((t, id) => t + (harga.get(perId.value.get(id)?.class_id ?? '') ?? 0), 0)
    + zona.value.reduce((t, c) => t + qty(c.id) * c.price, 0)
})
const cocok = computed(() => jmlLepas.value > 0 && jmlBaru.value === jmlLepas.value)

// ── the money ──
const beda = computed(() => (gratis.value || !cocok.value ? 0 : nilaiBaru.value - nilaiLama.value))
const cara = ref<'selisih' | 'tetap'>('tetap')
const nominal = ref('')
// an upgrade asks for the difference, a downgrade keeps the price, until the crew says otherwise
watch(beda, (b) => {
  cara.value = b > 0 ? 'selisih' : 'tetap'
  nominal.value = String(Math.abs(b))
})
const perubahan = computed(() => (cara.value === 'tetap' || !beda.value ? 0 : Math.sign(beda.value) * (Number(nominal.value) || 0)))
const kembali = computed(() => Math.max(0, props.pesanan.paid - (props.pesanan.total + perubahan.value)))
const bayarSekarang = computed(() => lunas.value && perubahan.value > 0)
const perluMetode = computed(() => bayarSekarang.value || kembali.value > 0)
const bolehKembali = computed(() => manajemenEvent(me.value))
const alasan = ref('')

const sibuk = ref(false)
async function simpan() {
  if (sibuk.value || !cocok.value) return
  sibuk.value = true
  try {
    await loket.tukar(props.pesanan.id, {
      key: kunci,
      give: { seat_ids: [...lepas.value], standing: jmlLepasZona.value },
      seats: [...dipilih.value].map(id => ({ id })),
      general: zona.value.filter(c => qty(c.id)).map(c => ({ class_id: c.id, qty: qty(c.id) })),
      change: perubahan.value,
      method: perluMetode.value ? metode.value : null,
      reason: alasan.value.trim(),
    })
    toast.add({ title: `${jmlLepas.value} tiket ${props.pesanan.name} ditukar.`, color: 'success' })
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
const tombol = computed(() => {
  if (!jmlLepas.value) return 'Tandai tiket lama dulu'
  if (!cocok.value) return `Pilih pengganti ${jmlBaru.value}/${jmlLepas.value}`
  if (kembali.value) return `Tukar & kembalikan ${rupiah(kembali.value)}`
  if (bayarSekarang.value) return `Terima ${rupiah(perubahan.value)} & tukar`
  return `Tukar ${jmlLepas.value} tiket`
})
</script>

<template>
  <ResponsiveSheet
    v-model:open="buka"
    :title="`Upgrade / downgrade · ${pesanan.name}`"
    description="Tandai tiket lama, lalu pilih penggantinya dengan jumlah yang sama."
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
      <AppSectionTitle title="1. Tiket yang ditukar" />
      <div
        v-if="pesanan.seats.some(k => k.id)"
        class="flex flex-wrap gap-2"
      >
        <UButton
          v-for="k in pesanan.seats.filter(k => k.id)"
          :key="k.id"
          :color="lepas.has(k.id) ? 'primary' : 'neutral'"
          :variant="lepas.has(k.id) ? 'solid' : 'outline'"
          :icon="lepas.has(k.id) ? 'i-lucide-check' : undefined"
          :aria-pressed="lepas.has(k.id)"
          class="min-h-11"
          @click="tandai(k.id)"
        >
          {{ nama(k.id) || k.label }}
        </UButton>
      </div>
      <UFormField
        v-if="pesanan.standing"
        :label="`Tiket tanpa kursi yang ditukar (punya ${pesanan.standing})`"
      >
        <UInput
          v-model="lepasZona"
          type="number"
          inputmode="numeric"
          min="0"
          :max="pesanan.standing"
          placeholder="0"
          class="w-full"
        />
      </UFormField>

      <AppSectionTitle title="2. Diganti dengan" />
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
        :help="`Sisa ${c.free} tiket`"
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

      <template v-if="cocok">
        <AppSectionTitle title="3. Harga" />
        <p class="rounded-field bg-muted p-3 text-base num">
          Tiket lama <b>{{ rupiah(nilaiLama) }}</b> · pengganti harga normal <b>{{ rupiah(nilaiBaru) }}</b>
        </p>
        <p
          v-if="gratis"
          class="text-sm text-muted"
        >
          Pesanan compliment tetap Rp 0.
        </p>
        <template v-else-if="beda">
          <AppSeg
            v-model="cara"
            :options="[{ value: 'selisih', label: beda > 0 ? 'Upgrade: bayar selisih' : 'Refund selisih' }, { value: 'tetap', label: 'Harga tetap' }]"
          />
          <UFormField
            v-if="cara === 'selisih'"
            :label="beda > 0 ? 'Selisih yang dibayar tamu' : 'Selisih yang dikurangi'"
            help="Boleh diubah."
          >
            <AppNominal
              v-model="nominal"
              class="w-full"
            />
          </UFormField>
        </template>
        <UAlert
          v-if="kembali && !bolehKembali"
          color="warning"
          variant="soft"
          title="Hanya Manajemen yang boleh mengembalikan uang. Pilih Harga tetap, atau minta Manajemen."
        />
        <div
          v-if="perluMetode"
          class="grid gap-2"
        >
          <p class="text-sm">
            {{ kembali ? `Uang ${rupiah(kembali)} dikembalikan lewat:` : 'Pesanan sudah lunas, selisihnya dibayar sekarang lewat:' }}
          </p>
          <div
            class="grid grid-cols-3 gap-2"
            role="radiogroup"
            aria-label="Metode"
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
        <UFormField label="Catatan (boleh kosong)">
          <UInput
            v-model="alasan"
            maxlength="200"
            class="w-full"
          />
        </UFormField>
        <p
          class="text-base num"
          role="status"
        >
          Total pesanan jadi <b>{{ rupiah(pesanan.total + perubahan) }}</b>
        </p>
      </template>
    </div>
    <template #footer>
      <UButton
        color="primary"
        class="col-span-2 min-h-12 justify-center"
        :loading="sibuk"
        :disabled="sibuk || !cocok || (kembali > 0 && !bolehKembali)"
        @click="simpan"
      >
        {{ sibuk ? 'Memproses…' : tombol }}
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
