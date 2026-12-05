<!--
  Sales Pipeline › "Info Security" (owner request, Dec 2026): the security
  group's "Info Event & Loading" WhatsApp text, made by hand. Every upcoming
  event (not Lost, not done) is listed under its date; the sender ticks any of
  them (tomorrow's Deal events start ticked, like the automatic n8n broadcast),
  touches up the text, then copies it or opens WhatsApp and picks the group.
  Data comes from the Marketing state: the event's Data Dasar / Security fields.
-->
<script setup lang="ts">
import type { EventMkt } from '~/utils/marketing'
import { hMinusMkt, rentangTglMkt } from '~/utils/marketing'
import { hariIni, tambahHari } from '~/utils/format'
import { ikonStatusMkt, warnaStatusMkt } from '~/utils/status-marketing'
import type { KandidatSec } from '~/utils/info-security'
import { judulTglSec, kandidatSecurity, teksInfoSecurity, tglPendekSec } from '~/utils/info-security'

const props = defineProps<{ events: EventMkt[] }>()
const open = defineModel<boolean>('open', { default: false })
const toast = useToast()

const hari = ref(hariIni())
const pilih = ref<string[]>([])
const q = ref('')
const teks = ref('')
const diubah = ref(false)

const kandidat = computed(() => kandidatSecurity(props.events, hari.value))
const tampil = computed(() => {
  const c = q.value.trim().toLowerCase()
  return c ? kandidat.value.filter(k => k.e.nama.toLowerCase().includes(c)) : kandidat.value
})
const kelompok = computed(() => {
  const m = new Map<string, KandidatSec[]>()
  for (const k of tampil.value) m.set(k.kunci, [...(m.get(k.kunci) ?? []), k])
  return [...m.entries()].map(([tgl, isi]) => ({ tgl, isi }))
})
const terpilih = computed(() => kandidat.value.filter(k => pilih.value.includes(k.e.id)))
const teksOtomatis = computed(() => teksInfoSecurity(terpilih.value, hari.value))

watch(open, (v) => {
  if (!v) return
  hari.value = hariIni()
  q.value = ''
  const besok = tambahHari(hari.value, 1)
  pilih.value = kandidat.value.filter(k => k.e.status === 'Deal' && k.kunci === besok).map(k => k.e.id)
  diubah.value = false
})
// The text follows the ticks until someone types in it.
watch(teksOtomatis, (t) => {
  if (!diubah.value) teks.value = t
}, { immediate: true })

const dipilih = (id: string) => pilih.value.includes(id)
function alih(id: string, v: boolean) {
  pilih.value = v ? [...new Set([...pilih.value, id])] : pilih.value.filter(x => x !== id)
}
const semuaDipilih = (isi: KandidatSec[]) => isi.every(k => dipilih(k.e.id))
function alihTanggal(isi: KandidatSec[]) {
  const v = !semuaDipilih(isi)
  for (const k of isi) alih(k.e.id, v)
}
function kembalikan() {
  diubah.value = false
  teks.value = teksOtomatis.value
}

async function salin() {
  try {
    await navigator.clipboard.writeText(teks.value)
    toast.add({ title: 'Teks tersalin', description: 'Tinggal tempel di grup Security.', color: 'success' })
  }
  catch {
    toast.add({ title: 'Gagal menyalin', description: 'Pilih teksnya lalu salin manual.', color: 'error' })
  }
}
function bukaWa() {
  window.open(`https://wa.me/?text=${encodeURIComponent(teks.value)}`, '_blank', 'noopener')
}

const ringkas = (k: KandidatSec) => [
  k.d.mulaiSetup ? `Setup ${String(k.d.mulaiSetup)}` : '',
  k.e.pax ? `${k.e.pax} pax` : '',
  ...k.loading.map(l => `${l.label} ${tglPendekSec(l.tgl)}${l.jam ? ` ${l.jam}` : ''}`),
].filter(Boolean).join(' · ')
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    title="Info event untuk Security"
    description="Pilih event yang akan datang, lalu kirim ke grup Security lewat WhatsApp."
  >
    <div class="space-y-4">
      <div>
        <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <p class="text-xs font-bold tracking-wider text-muted uppercase">
            Event upcoming ({{ terpilih.length }} dipilih)
          </p>
          <UButton
            v-if="pilih.length"
            label="Kosongkan"
            size="xs"
            color="neutral"
            variant="ghost"
            @click="pilih = []"
          />
        </div>
        <UInput
          v-if="kandidat.length > 5"
          v-model="q"
          type="search"
          icon="i-lucide-search"
          placeholder="Cari event..."
          size="sm"
          class="mb-2 w-full"
        />
        <p
          v-if="!tampil.length"
          class="rounded-field bg-muted px-3 py-4 text-center text-sm text-muted"
        >
          {{ kandidat.length ? 'Tidak ada event yang cocok.' : 'Belum ada event yang akan datang.' }}
        </p>
        <div
          v-else
          class="max-h-[45dvh] space-y-3 overflow-y-auto pr-1"
        >
          <section
            v-for="g in kelompok"
            :key="g.tgl"
          >
            <div class="mb-1 flex items-center justify-between gap-2">
              <p class="text-sm font-semibold text-highlighted">
                {{ judulTglSec(g.tgl) }}
                <span class="text-xs font-normal text-muted">· {{ hMinusMkt(g.tgl, hari) }}</span>
              </p>
              <UButton
                :label="semuaDipilih(g.isi) ? 'Lepas semua' : 'Pilih semua'"
                size="xs"
                color="neutral"
                variant="link"
                @click="alihTanggal(g.isi)"
              />
            </div>
            <ul class="divide-y divide-default rounded-field border border-default">
              <li
                v-for="k in g.isi"
                :key="k.e.id"
                class="flex items-start gap-3 p-3"
              >
                <UCheckbox
                  :model-value="dipilih(k.e.id)"
                  :aria-label="k.e.nama"
                  class="mt-0.5"
                  @update:model-value="alih(k.e.id, $event === true)"
                />
                <div
                  class="min-w-0 flex-1 cursor-pointer"
                  @click="alih(k.e.id, !dipilih(k.e.id))"
                >
                  <span class="flex flex-wrap items-center gap-1.5 font-semibold text-highlighted">
                    {{ k.e.nama }}
                    <AppStatus
                      :color="warnaStatusMkt(k.e.status)"
                      :icon="ikonStatusMkt(k.e.status)"
                      size="sm"
                    >{{ k.e.status }}</AppStatus>
                  </span>
                  <span class="num block text-xs text-muted">{{ rentangTglMkt(k.e) }}</span>
                  <span
                    v-if="ringkas(k)"
                    class="block text-xs text-muted"
                  >{{ ringkas(k) }}</span>
                </div>
              </li>
            </ul>
          </section>
        </div>
      </div>

      <div>
        <div class="mb-1.5 flex items-center justify-between gap-2">
          <p class="text-xs font-bold tracking-wider text-muted uppercase">
            Pratinjau pesan
          </p>
          <UButton
            v-if="diubah"
            label="Kembalikan teks otomatis"
            icon="i-lucide-rotate-ccw"
            size="xs"
            color="neutral"
            variant="ghost"
            @click="kembalikan"
          />
        </div>
        <p
          v-if="!terpilih.length && !diubah"
          class="rounded-field bg-muted px-3 py-4 text-center text-sm text-muted"
        >
          Centang minimal satu event untuk membuat pesannya.
        </p>
        <UTextarea
          v-else
          v-model="teks"
          :rows="14"
          autoresize
          :maxrows="22"
          class="w-full font-mono text-xs"
          @update:model-value="diubah = true"
        />
        <p class="mt-1.5 text-xs text-muted">
          Event dikelompokkan per tanggal, loading masuk di tanggal loading-nya. Teks boleh diubah dulu sebelum dikirim.
        </p>
      </div>
    </div>

    <template #footer>
      <UButton
        label="Buka WhatsApp"
        icon="i-lucide-send"
        :disabled="!terpilih.length && !diubah"
        @click="bukaWa"
      />
      <UButton
        label="Salin teks"
        icon="i-lucide-copy"
        color="neutral"
        variant="outline"
        :disabled="!terpilih.length && !diubah"
        @click="salin"
      />
    </template>
  </ResponsiveSheet>
</template>
