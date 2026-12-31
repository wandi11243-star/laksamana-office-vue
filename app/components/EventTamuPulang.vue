<!--
  "Tamu pulang": guests who are inside go home and their chairs are open for the
  next guests; tickets, money and the arrival count stay. With `balik` the same
  guests come back into the same chairs, as long as nobody took them. `meja`
  limits it to the chairs of one table.
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import { bolehUbahEvent, peranEvent } from '~/utils/layar/event'
import { bolehAksi, roleReservasi } from '~/utils/layar/reservasi'
import { judulEkstra, kelompokKursi, kunciMeja } from '~/utils/event-denah'
import type { PesananTiket, TamuPulang } from '~/utils/event-denah'
import { angka } from '~/utils/format'

defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ selesai: [] }>()
/** `segarkan` reads the screen again; the button stays busy until it has. */
const props = defineProps<{ pesanan: PesananTiket, eventId: string, segarkan: () => unknown, balik?: boolean, meja?: { floor: string, meja: string } }>()

const loket = useLoketTiket(() => props.eventId)
const me = useMe()
const toast = useToast()
const pulang = computed(() => props.pesanan.left ?? 0)
const berhak = computed(() => (me.value?.modules.includes('event')
  ? bolehUbahEvent('checkin', peranEvent(me.value))
  : bolehAksi('input', roleReservasi(me.value))))
const boleh = computed(() => berhak.value && props.pesanan.status === 'Paid'
  && (props.balik ? pulang.value : (props.pesanan.arrived ?? 0) - pulang.value) > 0)
const judul = computed(() => (props.balik ? 'Masuk lagi' : 'Tamu pulang'))

const buka = ref(false)
const memuat = ref(false)
const sibuk = ref(false)
const isi = ref<TamuPulang>()
const kursi = ref(new Set<string>())
const berdiri = ref(0)
const ekstra = ref(new Set<number>())
let kunci = ''
const kelompok = computed(() => kelompokKursi(isi.value?.seats ?? []))
const jumlah = computed(() => kursi.value.size + (Number(berdiri.value) || 0)
  + (isi.value?.extras ?? []).reduce((n, e) => n + (ekstra.value.has(e.line) ? e.qty : 0), 0))

async function tekan() {
  if (memuat.value) return
  memuat.value = true
  try {
    const d = await loket.tamuPulang(props.pesanan.id)
    const sisi = props.balik ? d.back : d.leave
    const diSini = (x: { floor: string, meja: string }) => !props.meja || kunciMeja(x) === kunciMeja(props.meja)
    const seats = sisi.seats.filter(diSini).sort((x, y) => x.label.localeCompare(y.label, 'id', { numeric: true }))
    isi.value = { seats, extras: sisi.extras.filter(diSini), standing: props.meja ? 0 : sisi.standing }
    kursi.value = new Set(isi.value.seats.map(k => k.id))
    ekstra.value = new Set(isi.value.extras.map(e => e.line))
    berdiri.value = isi.value.standing
    // one key per opening: pressing again after a lost answer changes nothing twice
    kunci = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
    buka.value = true
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    memuat.value = false
  }
}
function ganti<T>(asal: Set<T>, nilai: T) {
  const s = new Set(asal)
  if (!s.delete(nilai)) s.add(nilai)
  return s
}
async function simpan() {
  if (sibuk.value || !jumlah.value) return
  sibuk.value = true
  const { name, id } = props.pesanan
  const orang = angka(jumlah.value)
  const adaKursi = kursi.value.size > 0
  try {
    const body = { key: kunci, seat_ids: [...kursi.value], standing: Number(berdiri.value) || 0, extras: [...ekstra.value] }
    await (props.balik ? loket.masukLagi(id, body) : loket.pulang(id, body))
    await props.segarkan()
    buka.value = false
    emit('selesai')
    toast.add({ title: props.balik ? `✓ ${name}: ${orang} orang masuk lagi` : `✓ ${name}: ${orang} orang pulang, ${adaKursi ? 'kursinya' : 'tempatnya'} bisa dijual lagi`, color: 'success' })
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
  <UButton
    v-if="boleh"
    v-bind="$attrs"
    color="neutral"
    variant="outline"
    :icon="balik ? 'i-lucide-log-in' : 'i-lucide-log-out'"
    :loading="memuat"
    :disabled="memuat"
    @click.stop="tekan"
  >
    {{ judul }}
  </UButton>
  <ResponsiveSheet
    v-model:open="buka"
    :title="judul"
    :description="`${pesanan.name} · ${balik ? 'kursinya dipakai lagi selama belum diambil tamu lain' : 'kursinya kosong lagi untuk tamu berikutnya'}`"
  >
    <div class="grid gap-4">
      <p
        v-if="!isi?.seats.length && !isi?.standing && !isi?.extras.length"
        class="text-sm text-muted"
      >
        {{ balik ? 'Tidak ada tamu yang bisa masuk lagi.' : 'Belum ada tamu di sini yang ditandai masuk.' }}
      </p>
      <fieldset
        v-for="g in kelompok"
        :key="`${g.floor}|${g.nama}`"
        class="grid gap-2"
      >
        <legend class="mb-2 text-sm font-semibold text-highlighted">
          Lantai {{ g.floor }} · {{ g.nama }}
        </legend>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-for="k in isi!.seats.filter(k => k.floor === g.floor && (k.meja ?? '') === (g.meja ?? ''))"
            :key="k.id"
            :color="kursi.has(k.id) ? 'primary' : 'neutral'"
            :variant="kursi.has(k.id) ? 'solid' : 'outline'"
            :icon="kursi.has(k.id) ? 'i-lucide-check' : undefined"
            :aria-pressed="kursi.has(k.id)"
            :aria-label="`Kursi ${k.label}`"
            class="num min-h-11 min-w-14 justify-center"
            @click="kursi = ganti(kursi, k.id)"
          >
            {{ k.label }}
          </UButton>
        </div>
      </fieldset>
      <UFormField
        v-if="isi?.standing"
        :label="`Tiket tanpa kursi (maks. ${angka(isi.standing)})`"
      >
        <UInputNumber
          v-model="berdiri"
          :min="0"
          :max="isi.standing"
          size="xl"
          class="w-full"
        />
      </UFormField>
      <UCheckbox
        v-for="e in isi?.extras ?? []"
        :key="e.line"
        :model-value="ekstra.has(e.line)"
        :label="`${judulEkstra(e)} · ${angka(e.qty)} orang`"
        class="min-h-11 items-center"
        @update:model-value="ekstra = ganti(ekstra, e.line)"
      />
      <p class="text-sm text-muted">
        {{ balik ? 'Tiket dan pembayarannya tetap yang lama.' : 'Tiket, pembayaran, dan catatan masuknya tetap tersimpan.' }}
      </p>
    </div>
    <template #footer>
      <UButton
        color="primary"
        class="min-h-12 justify-center"
        :loading="sibuk"
        :disabled="sibuk || !jumlah"
        @click="simpan"
      >
        {{ sibuk ? 'Memproses…' : `${angka(jumlah)} orang ${balik ? 'masuk lagi' : 'pulang'}` }}
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        class="min-h-12 justify-center"
        @click="buka = false"
      >
        Tutup
      </UButton>
    </template>
  </ResponsiveSheet>
</template>
