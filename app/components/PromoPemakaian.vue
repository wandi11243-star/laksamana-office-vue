<!--
  Redemption rows: a table from lg up, cards below. Cancelling asks for a reason; the quota returns and a
  voucher can be used again.
-->
<script setup lang="ts">
import type { PromoPakai, PromoState } from '~/utils/promo-voucher'
import { waktuPromo } from '~/utils/promo-voucher'

const props = defineProps<{
  rows: PromoPakai[]
  st: PromoState
  /** Inside one program's tab: no program column. */
  tanpaProgram?: boolean
}>()

const bisaBatal = computed(() => bisaPromo(props.st.saya, 'batal'))
const program = (id: string) => props.st.program.find(p => p.id === id)
const batas = ref(30)
const tampil = computed(() => props.rows.slice(0, batas.value))
const potongan = (x: PromoPakai) => (x.potong ? rupiah(x.potong) : program(x.pid)?.manfaat.item || '—')

const batalBuka = ref(false)
const pilih = shallowRef<PromoPakai | null>(null)
const alasan = ref('')
const { sibuk, kirim } = usePromoKirim()
function mauBatal(x: PromoPakai) {
  pilih.value = x
  alasan.value = ''
  batalBuka.value = true
}
async function batalkan() {
  const x = pilih.value
  if (!x || !alasan.value.trim()) return
  const ok = await kirim(() => useApi()(`/promo/pemakaian/${x.id}/batal`, { method: 'POST', body: { alasan: alasan.value } }), 'Pemakaian dibatalkan.')
  if (ok) batalBuka.value = false
}
</script>

<template>
  <p
    v-if="!rows.length"
    class="py-6 text-center text-sm text-muted"
  >
    Belum ada pemakaian.
  </p>
  <template v-else>
    <div class="hidden overflow-x-auto lg:block">
      <table class="w-full text-sm">
        <thead class="text-left text-xs text-muted">
          <tr class="border-b border-default">
            <th class="py-2 pe-3 font-semibold">
              Waktu
            </th>
            <th
              v-if="!tanpaProgram"
              class="py-2 pe-3 font-semibold"
            >
              Program
            </th>
            <th class="py-2 pe-3 font-semibold">
              Bill
            </th>
            <th class="py-2 pe-3 font-semibold">
              Tamu
            </th>
            <th class="py-2 pe-3 text-right font-semibold">
              Subtotal
            </th>
            <th class="py-2 pe-3 text-right font-semibold">
              Potongan
            </th>
            <th class="py-2 pe-3 font-semibold">
              Kasir
            </th>
            <th v-if="bisaBatal" />
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="x in tampil"
            :key="x.id"
            class="border-b border-default align-top"
            :class="x.batal && 'text-dimmed line-through'"
          >
            <td class="py-2 pe-3 whitespace-nowrap">
              {{ waktuPromo(x.w) }}
            </td>
            <td
              v-if="!tanpaProgram"
              class="py-2 pe-3"
            >
              <b class="text-highlighted">{{ program(x.pid)?.nama ?? '—' }}</b>
              <span
                v-if="x.v"
                class="block text-xs text-muted"
              >{{ x.v }}</span>
            </td>
            <td class="py-2 pe-3">
              {{ x.bill }}
              <span
                v-if="tanpaProgram && x.v"
                class="block text-xs text-muted"
              >{{ x.v }}</span>
            </td>
            <td class="py-2 pe-3">
              {{ x.nama || 'Tanpa nama' }}
            </td>
            <td class="py-2 pe-3 text-right num">
              {{ x.sub ? rupiah(x.sub) : '—' }}
            </td>
            <td class="py-2 pe-3 text-right num">
              {{ potongan(x) }}
            </td>
            <td class="py-2 pe-3">
              {{ x.kasir }}
            </td>
            <td
              v-if="bisaBatal"
              class="py-1 text-right no-underline"
            >
              <AppStatus
                v-if="x.batal"
                size="sm"
              >
                Dibatalkan
              </AppStatus>
              <UButton
                v-else
                size="xs"
                color="neutral"
                variant="outline"
                @click="mauBatal(x)"
              >
                Batalkan
              </UButton>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <ul class="divide-y divide-default lg:hidden">
      <li
        v-for="x in tampil"
        :key="x.id"
        class="py-3"
      >
        <div class="flex items-start justify-between gap-2">
          <p
            class="min-w-0 flex-1 font-semibold text-highlighted"
            :class="x.batal && 'line-through'"
          >
            {{ tanpaProgram ? x.nama || 'Tanpa nama' : program(x.pid)?.nama ?? '—' }}
          </p>
          <!-- A free item is a long name: it wraps in its half instead of crushing the program's name. -->
          <b class="max-w-[50%] text-right text-highlighted num">{{ potongan(x) }}</b>
        </div>
        <p class="text-xs text-muted">
          {{ waktuPromo(x.w) }} · bill {{ x.bill }}{{ x.sub ? ` · subtotal ${rupiah(x.sub)}` : '' }}{{ x.v ? ` · ${x.v}` : '' }} · {{ x.kasir }}
        </p>
        <AppStatus
          v-if="x.batal"
          size="sm"
          class="mt-1"
        >
          Dibatalkan
        </AppStatus>
        <UButton
          v-else-if="bisaBatal"
          size="sm"
          color="neutral"
          variant="outline"
          class="mt-2 min-h-11"
          @click="mauBatal(x)"
        >
          Batalkan
        </UButton>
      </li>
    </ul>
    <UButton
      v-if="rows.length > batas"
      color="neutral"
      variant="ghost"
      class="mt-2"
      @click="batas += 30"
    >
      Tampilkan lagi ({{ rows.length - batas }})
    </UButton>
  </template>

  <ResponsiveSheet
    v-model:open="batalBuka"
    title="Batalkan pemakaian"
    :description="pilih ? `Bill ${pilih.bill}, ${waktuPromo(pilih.w)}. Kuota kembali${pilih.v ? ` dan voucher ${pilih.v} bisa dipakai lagi` : ''}.` : ''"
  >
    <UFormField
      label="Alasan"
      required
    >
      <UInput
        v-model="alasan"
        placeholder="Contoh: salah input bill"
        class="w-full"
        @keydown.enter="batalkan"
      />
    </UFormField>
    <template #footer>
      <UButton
        color="error"
        :loading="sibuk"
        :disabled="!alasan.trim()"
        @click="batalkan"
      >
        Batalkan pemakaian
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        @click="batalBuka = false"
      >
        Tutup
      </UButton>
    </template>
  </ResponsiveSheet>
</template>
