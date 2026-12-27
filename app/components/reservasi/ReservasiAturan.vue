<!--
  Reservasi › Dashboard › Aturan reservasi (owner, Dec 2026): per weekday or
  single date, (1) no bookings arriving from a set hour, (2) bookings that need
  a DP. Only for who may edit Kelola Akses; the API checks the same and enforces
  the rules on every booking.
-->
<script setup lang="ts">
import { putSection, useSectionVersi } from '~/composables/useReservasi'
import { apiErrorMessage } from '~/composables/useApi'
import { HARI_ATURAN, aturanKosong, ringkasHari, type AturanHari, type AturanReservasi } from '~/utils/aturan-reservasi'
import { hariIni, tglPendek } from '~/utils/format'
import { tanganiKonflik, versiDari } from '~/utils/versi'

const open = defineModel<boolean>('open', { default: false })
const toast = useToast()
const q = useSectionVersi<AturanReservasi | null>('aturanReservasi')
const draf = ref<AturanReservasi>(aturanKosong())
const tambah = reactive({ batasJam: '', wajibDp: '' })
const menyimpan = ref(false)
/** Nothing can be switched before the saved rules are in, or the load would wipe the clicks. */
const siap = ref(false)

const muatDraf = () => {
  const a = q.data.value?.data
  const k = aturanKosong()
  draf.value = JSON.parse(JSON.stringify({ batasJam: { ...k.batasJam, ...a?.batasJam }, wajibDp: { ...k.wajibDp, ...a?.wajibDp } }))
}
watch(open, async (v) => {
  siap.value = false
  if (!v) return
  await q.refresh()
  if (q.error.value) return
  muatDraf()
  siap.value = true
}, { immediate: true })

const ATURAN = [
  { kunci: 'batasJam', judul: 'Batas jam reservasi', ket: 'Reservasi dengan jam datang mulai jam ini tidak bisa dibuat.' },
  { kunci: 'wajibDp', judul: 'Wajib DP', ket: 'Reservasi baru harus diisi nominal dan bukti DP. Admin bisa melewati dengan menulis alasan.' },
] as const
type Kunci = typeof ATURAN[number]['kunci']
/** Monday first, as people read a week. */
const URUT_HARI = [1, 2, 3, 4, 5, 6, 0]

function pilihHari(a: AturanHari, h: number) {
  a.hari = a.hari.includes(h) ? a.hari.filter(x => x !== h) : [...a.hari, h].sort()
}
function tambahTanggal(k: Kunci, tgl: string) {
  const a = draf.value[k]
  if (/^\d{4}-\d{2}-\d{2}$/.test(tgl) && !a.tanggal.includes(tgl)) a.tanggal = [...a.tanggal, tgl].sort()
  void nextTick(() => (tambah[k] = ''))
}
const kurang = computed(() => {
  for (const { kunci, judul } of ATURAN) {
    const a = draf.value[kunci]
    if (a.aktif && !a.hari.length && !a.tanggal.length) return `${judul}: pilih minimal satu hari atau tanggal`
  }
  return draf.value.batasJam.aktif && !draf.value.batasJam.jam ? 'Isi jam batasnya' : ''
})

async function simpan() {
  if (menyimpan.value || kurang.value || !q.data.value) return
  menyimpan.value = true
  try {
    await putSection('aturanReservasi', { ...draf.value, batasJam: { ...draf.value.batasJam, jam: draf.value.batasJam.jam || '22:00' } }, versiDari(q.data.value))
    await q.refresh()
    toast.add({ title: 'Aturan reservasi disimpan', color: 'success' })
    open.value = false
  }
  catch (e) {
    const muat = async () => {
      await q.refresh()
      muatDraf()
    }
    if (!(await tanganiKonflik(e, muat))) toast.add({ title: 'Aturan belum tersimpan', description: apiErrorMessage(e), color: 'error' })
  }
  finally {
    menyimpan.value = false
  }
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    title="Aturan reservasi"
    description="Berlaku untuk reservasi baru dan yang dipindah jadwal. Reservasi yang sudah ada tidak berubah."
  >
    <div class="flex flex-col gap-4">
      <UAlert
        v-if="q.error.value"
        color="error"
        variant="subtle"
        title="Aturan gagal dimuat. Tutup lalu buka lagi."
      />
      <div
        v-else-if="!siap"
        class="flex flex-col gap-4"
        role="status"
        aria-label="Memuat aturan"
      >
        <USkeleton
          v-for="n in 2"
          :key="n"
          class="h-20 rounded-xl"
        />
      </div>
      <section
        v-for="r in siap ? ATURAN : []"
        :key="r.kunci"
        class="rounded-xl border border-default p-4"
      >
        <div class="flex items-start gap-3">
          <div class="min-w-0 flex-1">
            <h3 class="font-bold text-highlighted">
              {{ r.judul }}
            </h3>
            <p class="text-sm text-muted">
              {{ r.ket }}
            </p>
          </div>
          <USwitch
            v-model="draf[r.kunci].aktif"
            size="lg"
            :aria-label="r.judul"
          />
        </div>

        <div
          v-if="draf[r.kunci].aktif"
          class="mt-4 flex flex-col gap-4"
        >
          <UFormField
            v-if="r.kunci === 'batasJam'"
            label="Mulai jam"
          >
            <AppJam
              v-model="draf.batasJam.jam"
              :clearable="false"
              aria-label="Batas jam reservasi"
              class="w-40"
            />
          </UFormField>
          <UFormField label="Setiap hari">
            <div class="flex flex-wrap gap-1.5">
              <UButton
                v-for="h in URUT_HARI"
                :key="h"
                :label="HARI_ATURAN[h]"
                :color="draf[r.kunci].hari.includes(h) ? 'primary' : 'neutral'"
                :variant="draf[r.kunci].hari.includes(h) ? 'solid' : 'outline'"
                class="min-h-10"
                :aria-pressed="draf[r.kunci].hari.includes(h)"
                @click="pilihHari(draf[r.kunci], h)"
              />
            </div>
          </UFormField>
          <UFormField label="Tanggal khusus (opsional)">
            <AppTanggal
              v-model="tambah[r.kunci]"
              :min="hariIni()"
              placeholder="Tambah tanggal"
              @update:model-value="tambahTanggal(r.kunci, String($event ?? ''))"
            />
            <div
              v-if="draf[r.kunci].tanggal.length"
              class="mt-2 flex flex-wrap gap-1.5"
            >
              <UButton
                v-for="t in draf[r.kunci].tanggal"
                :key="t"
                :label="`${tglPendek(t)} ${t.slice(0, 4)}`"
                trailing-icon="i-lucide-x"
                color="neutral"
                variant="soft"
                class="min-h-10"
                :aria-label="`Hapus tanggal ${tglPendek(t)}`"
                @click="draf[r.kunci].tanggal = draf[r.kunci].tanggal.filter(x => x !== t)"
              />
            </div>
          </UFormField>
          <p
            v-if="ringkasHari(draf[r.kunci], tglPendek)"
            class="rounded-xl bg-muted px-3 py-2 text-sm text-default"
          >
            <template v-if="r.kunci === 'batasJam'">
              Hari {{ ringkasHari(draf.batasJam, tglPendek) }}: tidak bisa reservasi untuk jam datang {{ draf.batasJam.jam.replace(':', '.') }} ke atas, sampai jam 5 pagi.
            </template>
            <template v-else>
              Hari {{ ringkasHari(draf.wajibDp, tglPendek) }}: reservasi tidak bisa disimpan tanpa DP.
            </template>
          </p>
        </div>
      </section>
      <p class="text-xs text-muted">
        Tamu walk-in yang langsung duduk tetap bisa dicatat.
      </p>
    </div>
    <template #footer>
      <UButton
        label="Simpan aturan"
        icon="i-lucide-check"
        :loading="menyimpan"
        :disabled="!siap || !!kurang"
        @click="simpan"
      />
      <span
        v-if="kurang"
        class="me-auto self-center text-sm font-semibold text-error"
      >{{ kurang }}</span>
    </template>
  </ResponsiveSheet>
</template>
