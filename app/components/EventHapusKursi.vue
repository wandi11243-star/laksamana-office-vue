<!--
  Take places entered by mistake off an order that stays: seats, a whole table,
  zone tickets or extra chairs. Money recorded above the new total was either
  never received (default) or goes back to the guest (Manajemen only).
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { METODE_TIKET, judulEkstra, namaMeja } from '~/utils/event-denah'
import type { KursiEkstra, PesananTiket } from '~/utils/event-denah'
import { manajemenEvent } from '~/utils/layar/event'
import { angka, rupiah } from '~/utils/format'

const props = defineProps<{ pesanan: PesananTiket, eventId: string }>()
const emit = defineEmits<{ tutup: [], selesai: [], semua: [] }>()

const toast = useToast()
const me = useMe()
const loket = useLoketTiket(() => props.eventId)
const buka = computed({ get: () => true, set: (v) => {
  if (!v) emit('tutup')
} })
/** one key per opening: pressing again after a lost answer cannot remove twice */
const kunci = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

// ── what goes ──
const lepas = ref(new Set<string>())
const meja = computed(() => {
  const peta = new Map<string, { nama: string, kursi: PesananTiket['seats'] }>()
  for (const k of [...props.pesanan.seats].sort((a, b) => a.label.localeCompare(b.label, 'id', { numeric: true }))) {
    if (!k.id) continue
    const id = `${k.floor}|${k.meja ?? ''}`
    const g = peta.get(id) ?? { nama: k.meja ? namaMeja(k.meja) : 'Kursi', kursi: [] }
    g.kursi.push(k)
    peta.set(id, g)
  }
  return [...peta.values()]
})
const penuh = (kursi: PesananTiket['seats']) => kursi.every(k => lepas.value.has(k.id))
function tandai(ids: string[], pilih: boolean) {
  const s = new Set(lepas.value)
  for (const id of ids) {
    if (pilih) s.add(id)
    else s.delete(id)
  }
  lepas.value = s
}
const zona = ref<number>()
const ekstra = ref<Record<number, number | undefined>>({})
const batas = (n: unknown, maks: number) => Math.min(maks, Math.max(0, Math.floor(Number(n) || 0)))
const jmlZona = computed(() => batas(zona.value, props.pesanan.standing))
const jmlEkstra = (e: KursiEkstra) => batas(ekstra.value[e.line], e.qty)
const daftarEkstra = computed(() => props.pesanan.extras ?? [])
const jumlah = computed(() => lepas.value.size + jmlZona.value + daftarEkstra.value.reduce((t, e) => t + jmlEkstra(e), 0))
const isi = computed(() => props.pesanan.seats.length + props.pesanan.standing + daftarEkstra.value.reduce((t, e) => t + e.qty, 0))
const semua = computed(() => jumlah.value > 0 && jumlah.value >= isi.value)

// ── the money, counted the way the server does ──
const nilai = computed(() => {
  let sisa = jmlZona.value
  let total = daftarEkstra.value.reduce((t, e) => t + Math.floor(e.price * jmlEkstra(e) / e.qty), 0)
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
const totalBaru = computed(() => props.pesanan.total - nilai.value)
const lebih = computed(() => Math.max(0, props.pesanan.paid - totalBaru.value))
const bolehKembali = computed(() => manajemenEvent(me.value))
const uang = ref<'salah' | 'kembali'>('salah')
const METODE = METODE_TIKET.filter(m => m.value !== 'compliment')
const metode = ref('cash')
const alasan = ref('Salah input')

const sibuk = ref(false)
async function simpan() {
  if (sibuk.value || !jumlah.value || semua.value) return
  if (!alasan.value.trim()) return toast.add({ title: 'Isi alasannya.', color: 'error' })
  sibuk.value = true
  try {
    await loket.hapusKursi(props.pesanan.id, {
      key: kunci,
      reason: alasan.value.trim(),
      seat_ids: [...lepas.value],
      standing: jmlZona.value,
      extras: daftarEkstra.value.filter(e => jmlEkstra(e)).map(e => ({ line: e.line, note: e.note, qty: jmlEkstra(e) })),
      method: lebih.value && uang.value === 'kembali' ? metode.value : null,
    })
    toast.add({ title: `${angka(jumlah.value)} kursi dihapus dari ${props.pesanan.name}.`, color: 'success' })
    emit('selesai')
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    sibuk.value = false
  }
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="buka"
    :title="`Hapus kursi · ${pesanan.name}`"
    description="Tandai kursi yang salah input. Pesanannya tetap ada, kursinya kosong lagi."
    detail
  >
    <div class="grid grid-cols-1 gap-3">
      <section
        v-for="g in meja"
        :key="g.kursi[0]!.id"
        class="rounded-panel border border-default p-3"
      >
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <b class="min-w-0 break-words text-highlighted">{{ g.nama }}</b>
          <UButton
            color="neutral"
            variant="outline"
            class="min-h-11"
            @click="tandai(g.kursi.map(k => k.id), !penuh(g.kursi))"
          >
            {{ penuh(g.kursi) ? 'Batal pilih' : 'Pilih semua' }}
          </UButton>
        </div>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-for="k in g.kursi"
            :key="k.id"
            :color="lepas.has(k.id) ? 'error' : 'neutral'"
            :variant="lepas.has(k.id) ? 'solid' : 'outline'"
            :icon="lepas.has(k.id) ? 'i-lucide-trash-2' : undefined"
            :aria-pressed="lepas.has(k.id)"
            :aria-label="`Kursi ${k.label}`"
            class="min-h-11 min-w-11 justify-center num"
            @click="tandai([k.id], !lepas.has(k.id))"
          >
            {{ k.label }}
          </UButton>
        </div>
      </section>
      <UFormField
        v-for="e in daftarEkstra"
        :key="e.line"
        :label="judulEkstra(e)"
        :help="`Berapa orang yang dihapus, paling banyak ${angka(e.qty)}.`"
      >
        <UInput
          v-model="ekstra[e.line]"
          type="number"
          inputmode="numeric"
          min="0"
          :max="e.qty"
          placeholder="0"
          class="w-full"
        />
      </UFormField>
      <UFormField
        v-if="pesanan.standing"
        label="Tiket tanpa kursi"
        :help="`Berapa tiket yang dihapus, paling banyak ${angka(pesanan.standing)}.`"
      >
        <UInput
          v-model="zona"
          type="number"
          inputmode="numeric"
          min="0"
          :max="pesanan.standing"
          placeholder="0"
          class="w-full"
        />
      </UFormField>

      <UAlert
        v-if="semua"
        color="warning"
        variant="soft"
        title="Ini semua isi pesanannya, jadi pesanannya yang dihapus."
      />
      <template v-else-if="jumlah">
        <template v-if="lebih">
          <p class="text-sm font-semibold text-highlighted">
            Uang {{ rupiah(lebih) }} yang sudah tercatat
          </p>
          <AppSeg
            v-if="bolehKembali"
            v-model="uang"
            :options="[{ value: 'salah', label: 'Salah catat' }, { value: 'kembali', label: 'Dikembalikan' }]"
          />
          <p class="text-sm text-muted">
            {{ uang === 'kembali' ? 'Uangnya sudah diterima dan dikembalikan ke tamu lewat:'
              : `Uangnya memang tidak pernah diterima: pembayaran dikurangi ${rupiah(lebih)}.${bolehKembali ? '' : ' Kalau uangnya dikembalikan ke tamu, minta Manajemen.'}` }}
          </p>
          <div
            v-if="uang === 'kembali'"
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
        </template>
        <UFormField
          label="Alasan"
          required
        >
          <UInput
            v-model="alasan"
            maxlength="200"
            class="w-full"
          />
        </UFormField>
        <p
          class="rounded-field bg-muted p-3 text-base num"
          role="status"
        >
          Dihapus {{ angka(jumlah) }} kursi · <b>-{{ rupiah(nilai) }}</b> · total pesanan jadi <b>{{ rupiah(totalBaru) }}</b>
        </p>
      </template>
    </div>
    <template #footer>
      <UButton
        v-if="semua"
        color="error"
        class="min-h-12 justify-center"
        @click="emit('semua')"
      >
        Hapus pesanan
      </UButton>
      <UButton
        v-else
        color="error"
        class="min-h-12 justify-center"
        :loading="sibuk"
        :disabled="sibuk || !jumlah"
        @click="simpan"
      >
        {{ sibuk ? 'Memproses…' : jumlah ? `Hapus ${angka(jumlah)} kursi` : 'Pilih kursi dulu' }}
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        @click="emit('tutup')"
      >
        Batal
      </UButton>
    </template>
  </ResponsiveSheet>
</template>
