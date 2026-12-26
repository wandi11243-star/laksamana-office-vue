<!--
  Database Klien › Pengaturan › "Aturan tingkat": the limits behind VIP / Loyal / Regular / Baru and Aktif / Mulai jarang /
  Klien tidur (utils/marketing-tingkat.ts). One set for the whole team, kept as `tingkatKlien` in Marketing's
  settings document, so it opens to whoever may open Marketing › Pengaturan. Before saving, the sheet counts how
  many clients each choice would give, because the right numbers depend on what an event here costs.
-->
<script setup lang="ts">
import type { AturanTingkatMkt, KeaktifanMkt, TingkatMkt } from '~/utils/marketing-tingkat'
import {
  ATURAN_TINGKAT_BAWAAN, KEAKTIFAN_MKT, TINGKAT_MKT, ringkasPerKlienMkt, salahAturanTingkatMkt, syaratTingkatMkt,
} from '~/utils/marketing-tingkat'
import { SETTING_MKT_BAWAAN } from '~/utils/marketing'
import { hariIni } from '~/utils/format'

const open = defineModel<boolean>('open', { default: false })
const { data: st } = useStateMkt()
const { saya, canView } = useAksesMkt()
const { aturan } = useTingkatKlienMkt()

const keForm = (a: AturanTingkatMkt) => ({
  vipN: String(a.vip.n), vipNilai: String(a.vip.nilai), loyalN: String(a.loyal.n), loyalNilai: String(a.loyal.nilai),
  regularN: String(a.regular.n), aktif: String(a.aktif), tidur: String(a.tidur),
})
const f = ref(keForm(ATURAN_TINGKAT_BAWAAN))
// Filled when the sheet opens, not on every reload, so a save by someone else does not wipe what is being typed.
watch(open, (o) => {
  if (o) f.value = keForm(aturan.value)
}, { immediate: true })

const angka = (s: string) => Math.round(Number(s) || 0)
const diketik = computed<AturanTingkatMkt>(() => ({
  vip: { n: angka(f.value.vipN), nilai: angka(f.value.vipNilai) },
  loyal: { n: angka(f.value.loyalN), nilai: angka(f.value.loyalNilai) },
  regular: { n: angka(f.value.regularN) },
  aktif: angka(f.value.aktif),
  tidur: angka(f.value.tidur),
}))
const salah = computed(() => salahAturanTingkatMkt(diketik.value))

/** How many clients each level and activity would have with what is typed now. */
const pratinjau = computed(() => {
  if (!open.value || salah.value) return null
  const r = ringkasPerKlienMkt(st.value.events, st.value.settings, diketik.value, hariIni())
  const semua = st.value.clients.map(c => r(c.id))
  return {
    total: semua.length,
    tingkat: (Object.keys(TINGKAT_MKT) as TingkatMkt[]).map(k => ({ ...TINGKAT_MKT[k], n: semua.filter(x => x.tingkat === k).length })),
    keaktifan: (Object.keys(KEAKTIFAN_MKT) as KeaktifanMkt[]).map(k => ({ ...KEAKTIFAN_MKT[k], n: semua.filter(x => x.keaktifan === k).length })),
  }
})

const sibuk = ref(false)
async function simpan() {
  if (salah.value || !canView('settings')) return
  const nilai = diketik.value
  sibuk.value = true
  const ok = await mktSimpan(
    () => tulisDokumenMkt<Record<string, unknown>>('settings', lama => ({ ...SETTING_MKT_BAWAAN, ...(lama ?? {}), tingkatKlien: nilai })),
    'Aturan tingkat disimpan untuk semua kru.',
    {
      refType: 'setting',
      action: 'Aturan tingkat klien diubah',
      detail: [
        `VIP ${syaratTingkatMkt(nilai, 'vip')}`, `Loyal ${syaratTingkatMkt(nilai, 'loyal')}`,
        `Regular ${syaratTingkatMkt(nilai, 'regular') || 'tidak dipakai'}`,
        `Aktif sampai ${nilai.aktif} hari`, `Klien tidur setelah ${nilai.tidur} hari`, `oleh ${saya.value?.user.name ?? ''}`,
      ].join(' · '),
    },
  )
  sibuk.value = false
  if (ok) open.value = false
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    title="Aturan tingkat klien"
    description="Dipakai semua kru: tabel, kartu klien, dan usulan hadiah ulang tahun."
    lebar="sedang"
  >
    <div class="space-y-4">
      <p class="text-sm text-muted">
        Tingkat dihitung dari event yang sudah selesai (<em>Event Done</em>) dalam 12 bulan terakhir. Cukup salah satu
        syarat terpenuhi. Isi 0 untuk tidak memakai sebuah syarat.
      </p>

      <div
        v-for="t in [{ k: 'vip' as const, n: 'vipN' as const, nilai: 'vipNilai' as const }, { k: 'loyal' as const, n: 'loyalN' as const, nilai: 'loyalNilai' as const }]"
        :key="t.k"
      >
        <AppStatus
          :color="TINGKAT_MKT[t.k].warna"
          :icon="TINGKAT_MKT[t.k].icon"
          size="sm"
          class="mb-2"
        >
          {{ TINGKAT_MKT[t.k].label }}
        </AppStatus>
        <div class="grid gap-3 sm:grid-cols-2">
          <UFormField label="Jumlah event, minimal">
            <AppAngka
              v-model="f[t.n]"
              :desimal="0"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Atau total belanja, minimal">
            <AppNominal
              v-model="f[t.nilai]"
              class="w-full"
            />
          </UFormField>
        </div>
      </div>

      <div>
        <AppStatus
          :color="TINGKAT_MKT.regular.warna"
          :icon="TINGKAT_MKT.regular.icon"
          size="sm"
          class="mb-2"
        >
          Regular
        </AppStatus>
        <div class="grid gap-3 sm:grid-cols-2">
          <UFormField label="Jumlah event, minimal">
            <AppAngka
              v-model="f.regularN"
              :desimal="0"
              class="w-full"
            />
          </UFormField>
        </div>
      </div>

      <USeparator />
      <div>
        <p class="font-semibold text-highlighted">
          Keaktifan
        </p>
        <p class="mb-2 text-sm text-muted">
          Dihitung dari hari terakhir klien datang. Di antara kedua batas ditandai <em>Mulai jarang</em>. Klien yang
          punya event berikutnya selalu <em>Aktif</em>.
        </p>
        <div class="grid gap-3 sm:grid-cols-2">
          <UFormField label="Aktif sampai (hari)">
            <AppAngka
              v-model="f.aktif"
              :desimal="0"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Klien tidur setelah (hari)">
            <AppAngka
              v-model="f.tidur"
              :desimal="0"
              class="w-full"
            />
          </UFormField>
        </div>
      </div>

      <UAlert
        v-if="salah"
        color="error"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :title="salah"
      />
      <div
        v-else-if="pratinjau"
        class="space-y-2 rounded-field bg-muted p-3"
        aria-live="polite"
      >
        <p class="text-sm font-semibold text-highlighted">
          Dengan angka ini, {{ pratinjau.total }} klien menjadi:
        </p>
        <div
          v-for="(baris, i) in [pratinjau.tingkat, pratinjau.keaktifan]"
          :key="i"
          class="flex flex-wrap gap-x-4 gap-y-1 text-sm"
        >
          <span
            v-for="x in baris"
            :key="x.label"
          >{{ x.label }} <b class="num">{{ x.n }}</b></span>
        </div>
      </div>
    </div>
    <template #footer>
      <UButton
        label="Simpan aturan"
        icon="i-lucide-check"
        :disabled="!!salah"
        :loading="sibuk"
        @click="simpan"
      />
      <UButton
        label="Pakai angka bawaan"
        color="neutral"
        variant="outline"
        @click="f = keForm(ATURAN_TINGKAT_BAWAAN)"
      />
      <UButton
        label="Batal"
        color="neutral"
        variant="ghost"
        @click="open = false"
      />
    </template>
  </ResponsiveSheet>
</template>
