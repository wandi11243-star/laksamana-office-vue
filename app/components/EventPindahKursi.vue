<!--
  Move an order's seats on the plan, like "Pindah Meja" in Reservasi: tap the
  guest's seat, tap a free seat of the same class, save. Several seats move in
  one go: all of them or none. Tapping an empty table takes as many as it holds.
-->
<script setup lang="ts">
import { apiErrorMessage } from '~/composables/useApi'
import { useLoketTiket } from '~/composables/useLoketTiket'
import type { ObjekDenah, PesananTiket } from '~/utils/event-denah'

const props = defineProps<{ pesanan: PesananTiket, eventId: string }>()
const emit = defineEmits<{ tutup: [], selesai: [] }>()

const toast = useToast()
const loket = useLoketTiket(() => props.eventId)
const { data: denah, error, refresh } = useAsyncData(`event-tix-pindah-${props.eventId}`, () => loket.denah())
const buka = computed({ get: () => true, set: (v) => {
  if (!v) emit('tutup')
} })

const semua = computed(() => denah.value?.objects ?? [])
const perId = computed(() => new Map(semua.value.map(o => [o.id, o])))
const milik = computed(() => props.pesanan.seats.map(k => perId.value.get(k.id)).filter((o): o is ObjekDenah => Boolean(o)))
const idMilik = computed(() => new Set(milik.value.map(o => o.id)))

/** from → to, not saved yet */
const pindah = ref(new Map<string, string>())
/** the seat waiting for its new place */
const aktif = ref('')
const belumDipilih = () => milik.value.find(o => !pindah.value.has(o.id))?.id ?? ''

// ── the plan as it will be after saving ──
const lantaiAda = computed(() => [...new Set(semua.value.map(o => o.floor))].sort())
const lantai = ref('1')
const tujuan = computed(() => new Map([...pindah.value].map(([dari, ke]) => [ke, dari])))
const tampil = computed(() => semua.value.filter(o => o.floor === lantai.value).map((o) => {
  if (pindah.value.has(o.id)) return { ...o, status: 'free' as const }
  const dari = tujuan.value.get(o.id)
  return dari ? { ...o, status: perId.value.get(dari)!.status } : o
}))
const bebas = (o: ObjekDenah, dari: ObjekDenah) => o.status === 'free' && !idMilik.value.has(o.id) && !tujuan.value.has(o.id) && o.class_id === dari.class_id
/** Everything the current step can touch; the rest is dimmed. */
const terang = computed(() => {
  const dari = perId.value.get(aktif.value)
  if (!dari) return null
  return new Set([...idMilik.value, ...tujuan.value.keys(), ...semua.value.filter(o => bebas(o, dari)).map(o => o.id)])
})
const dipilih = computed(() => new Set([...tujuan.value.keys(), ...(aktif.value ? [aktif.value] : [])]))

const peta = ref<{ keObjek: (o: ObjekDenah) => void }>()
const sudahBuka = ref(false)
watch(milik, async (m) => {
  if (!m.length || sudahBuka.value) return
  sudahBuka.value = true
  lantai.value = m[0]!.floor
  aktif.value = m[0]!.id
  await nextTick()
  peta.value?.keObjek(m[0]!)
}, { immediate: true })

function pasang(dari: string, ke: string) {
  pindah.value = new Map(pindah.value).set(dari, ke)
}
function urungkan(dari: string) {
  const m = new Map(pindah.value)
  m.delete(dari)
  pindah.value = m
  aktif.value = dari
}
function tekanKursi(k: ObjekDenah) {
  if (tujuan.value.has(k.id)) return urungkan(tujuan.value.get(k.id)!)
  if (pindah.value.has(k.id)) return urungkan(k.id)
  if (idMilik.value.has(k.id)) return void (aktif.value = k.id)
  const dari = perId.value.get(aktif.value)
  if (!dari) return toast.add({ title: 'Ketuk dulu kursi tamu yang mau dipindah.' })
  const asli = perId.value.get(k.id)!
  if (asli.status !== 'free') return toast.add({ title: `Kursi ${k.label} sudah terpakai.`, color: 'error' })
  if (asli.class_id !== dari.class_id) return toast.add({ title: 'Pindah hanya bisa ke kursi di kelas yang sama.', color: 'error' })
  pasang(dari.id, k.id)
  aktif.value = belumDipilih()
}
/** A table takes the waiting seats, starting with the chosen one, while it has room. */
function tekanMeja(kursi: ObjekDenah[]) {
  const antre = milik.value.filter(o => !pindah.value.has(o.id)).sort((a, b) => Number(b.id === aktif.value) - Number(a.id === aktif.value))
  const kosong = kursi.map(k => perId.value.get(k.id)!).filter(o => o.status === 'free' && !idMilik.value.has(o.id) && !tujuan.value.has(o.id))
  let pindahkan = 0
  for (const dari of antre) {
    const i = kosong.findIndex(o => o.class_id === dari.class_id)
    if (i < 0) continue
    pasang(dari.id, kosong.splice(i, 1)[0]!.id)
    pindahkan++
  }
  if (!pindahkan) toast.add({ title: 'Tidak ada kursi tamu yang bisa dipindah ke meja ini.' })
  aktif.value = belumDipilih()
}

const nama = (id: string) => {
  const o = perId.value.get(id)
  return o ? `${o.meja ? `${o.meja} · ` : ''}${o.label}` : ''
}

const sibuk = ref(false)
async function simpan() {
  if (sibuk.value || !pindah.value.size) return
  sibuk.value = true
  const moves = [...pindah.value].map(([from, to]) => ({ from, to }))
  try {
    await loket.pindah(props.pesanan.id, moves)
    toast.add({ title: `${moves.length} kursi dipindahkan. QR tiketnya tetap sama.`, color: 'success' })
    emit('selesai')
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
    pindah.value = new Map()
    await refresh()
    aktif.value = belumDipilih()
  }
  finally {
    sibuk.value = false
  }
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="buka"
    :title="`Pindah kursi · ${pesanan.name}`"
    description="Ketuk kursi tamu, lalu ketuk kursi kosong tujuannya."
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
      <div class="flex flex-wrap items-center gap-2 text-sm">
        <AppSeg
          v-model="lantai"
          :options="lantaiAda.map(l => ({ value: l, label: `Lantai ${l}` }))"
        />
        <span
          class="text-muted"
          role="status"
        >{{ aktif ? `Sedang memindahkan kursi ${nama(aktif)}.` : pindah.size ? 'Semua sudah punya tujuan.' : 'Ketuk kursi tamu yang mau dipindah.' }}</span>
      </div>
      <ul
        v-if="pindah.size"
        class="flex flex-wrap gap-2"
      >
        <li
          v-for="[dari, ke] in pindah"
          :key="dari"
        >
          <UButton
            color="primary"
            variant="soft"
            trailing-icon="i-lucide-x"
            class="min-h-11"
            :aria-label="`Urungkan pindah kursi ${nama(dari)}`"
            @click="urungkan(dari)"
          >
            {{ nama(dari) }} → {{ nama(ke) }}
          </UButton>
        </li>
      </ul>
      <EventDenahPeta
        ref="peta"
        :objek="tampil"
        :dipilih="dipilih"
        :cocok="terang"
        @kursi="tekanKursi"
        @meja="tekanMeja"
      />
    </div>
    <template #footer>
      <UButton
        color="primary"
        class="col-span-2 min-h-12 justify-center"
        :loading="sibuk"
        :disabled="sibuk || !pindah.size"
        @click="simpan"
      >
        {{ sibuk ? 'Memproses…' : pindah.size ? `Simpan ${pindah.size} pindahan` : 'Pilih kursi tujuan dulu' }}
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
