<!--
  Event › days off for talent on one date (owner request, Dec 2026): per
  category the whole day, or only some of its Jam talent slots, with a reason.
  Stored in the `jadwalOff` setting; the dashboard's "jadwal belum diisi"
  warning skips what is off. Saved schedules are never changed — a category
  marked off that already has talent that day is only pointed out.
-->
<script setup lang="ts">
import type { OffJadwal } from '~/utils/event-jadwal'
import { putJadwalOff, useJadwalOff, useJamTalentDoc, useStateEvent } from '~/composables/useEvent'
import { slotBerlaku } from '~/utils/event-jadwal'
import { TAL_CATS } from '~/utils/event-hitung'
import { tglPanjang } from '~/utils/format'
import { tanganiKonflik, versiDari } from '~/utils/versi'

const props = defineProps<{ tgl: string }>()
const open = defineModel<boolean>('open', { default: false })

const toast = useToast()
const { data: off, refresh: muatOff } = useJadwalOff()
const { data: jam } = useJamTalentDoc()
const { data: state } = useStateEvent()

/** Categories of Jam talent first (they have slots), then the other talent categories. */
const kategori = computed(() => [...new Set([...Object.keys(jam.value.kategori), ...TAL_CATS])])
const slotHari = (kat: string) => (jam.value.kategori[kat] ?? []).filter(s => slotBerlaku(s, props.tgl))

interface Draf { seharian: boolean, slot: string[], alasan: string }
const draf = ref<Record<string, Draf>>({})
function isiDraf() {
  const out: Record<string, Draf> = {}
  for (const k of kategori.value) out[k] = { seharian: false, slot: [], alasan: '' }
  for (const o of off.value.doc[props.tgl] ?? []) {
    const d = out[o.kategori] ??= { seharian: false, slot: [], alasan: '' }
    if (o.slot === '') d.seharian = true
    else d.slot.push(o.slot)
    if (o.alasan && !d.alasan) d.alasan = o.alasan
  }
  draf.value = out
}
watch([open, () => props.tgl], ([v]) => {
  if (v) isiDraf()
}, { immediate: true })

const aktif = (k: string) => !!draf.value[k] && (draf.value[k]!.seharian || draf.value[k]!.slot.length > 0)
function togglSlot(k: string, id: string) {
  const d = draf.value[k]!
  d.slot = d.slot.includes(id) ? d.slot.filter(x => x !== id) : [...d.slot, id]
}

/** Talent already scheduled that day per category: off does not cancel them. */
const sudahAda = computed(() => {
  const m: Record<string, number> = {}
  for (const j of state.value?.data?.schedules ?? []) {
    if (j.date === props.tgl && j.status !== 'Cancelled') m[j.performance_type] = (m[j.performance_type] ?? 0) + 1
  }
  return m
})

const menyimpan = ref(false)
async function simpan() {
  const isi: OffJadwal[] = []
  for (const [k, d] of Object.entries(draf.value)) {
    const alasan = d.alasan.trim()
    if (d.seharian) isi.push({ kategori: k, slot: '', alasan })
    else for (const id of d.slot) isi.push({ kategori: k, slot: id, alasan })
  }
  const doc = Object.fromEntries(Object.entries(off.value.doc).filter(([t]) => t !== props.tgl))
  if (isi.length) doc[props.tgl] = isi
  menyimpan.value = true
  try {
    const r = await putJadwalOff(doc, off.value.versi)
    off.value = { doc: { ...doc }, versi: versiDari(r) }
    toast.add({ title: isi.length ? 'Jadwal off disimpan' : 'Jadwal off dihapus', color: 'success' })
    open.value = false
  }
  catch (e) {
    if (await tanganiKonflik(e, muatOff)) isiDraf()
    else toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    menyimpan.value = false
  }
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    title="Atur jadwal off"
    :description="`${tglPanjang(tgl)} — kategori yang off tidak dihitung sebagai jadwal kosong.`"
    lebar="sedang"
  >
    <div class="grid gap-2">
      <div
        v-for="k in kategori"
        :key="k"
        class="rounded-lg border p-3"
        :class="aktif(k) ? 'border-yellow-deep bg-yellow-light' : 'border-default'"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="font-semibold text-highlighted">
            {{ k }}
          </p>
          <USwitch
            v-if="draf[k]"
            v-model="draf[k]!.seharian"
            label="Off seharian"
          />
        </div>
        <div
          v-if="draf[k] && !draf[k]!.seharian && slotHari(k).length"
          class="mt-2 flex flex-wrap gap-1.5"
        >
          <button
            v-for="s in slotHari(k)"
            :key="s.id"
            type="button"
            class="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors"
            :class="draf[k]!.slot.includes(s.id) ? 'border-yellow-deep bg-default text-highlighted' : 'border-default bg-default text-muted hover:border-accented'"
            @click="togglSlot(k, s.id)"
          >
            <UIcon
              :name="draf[k]!.slot.includes(s.id) ? 'i-lucide-check' : 'i-lucide-plus'"
              class="size-3.5"
            />
            Off {{ s.nama }} · {{ s.mulai }}–{{ s.selesai }}
          </button>
        </div>
        <UInput
          v-if="aktif(k)"
          v-model="draf[k]!.alasan"
          placeholder="Alasan (opsional)"
          size="sm"
          class="mt-2 w-full"
          :maxlength="200"
        />
        <p
          v-if="aktif(k) && sudahAda[k]"
          class="mt-1 text-xs text-warning"
        >
          Sudah ada {{ sudahAda[k] }} jadwal {{ k }} di tanggal ini — jadwalnya tidak dibatalkan otomatis.
        </p>
      </div>
    </div>

    <template #footer>
      <UButton
        label="Batal"
        color="neutral"
        variant="ghost"
        @click="open = false"
      />
      <UButton
        label="Simpan"
        icon="i-lucide-check"
        :loading="menyimpan"
        @click="simpan"
      />
    </template>
  </ResponsiveSheet>
</template>
