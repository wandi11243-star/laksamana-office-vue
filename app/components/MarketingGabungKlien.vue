<!--
  Database Klien › "Data dobel" (owner, 25 Des 2026): the pairs of records that look like the same person
  (utils/marketing-gabung.ts). Marketing either marks a pair as two different people, or picks the record to
  keep, sees what the merged one will hold and what moves, and merges. Opens only to whoever may delete a
  client (del_client), because merging deletes one and cannot be undone.

  The writes go one record at a time, the deletion last: a merge that stops half-way leaves both records, and
  running it again finishes it.
-->
<script setup lang="ts">
import type { ClientMkt, EventMkt, FollowupMkt, VipMkt } from '~/utils/marketing'
import type { PasanganDobelMkt } from '~/utils/marketing-gabung'
import {
  LABEL_SEBAB_DOBEL_MKT, bacaBedaKlienMkt, cariDobelMkt, gabungKlienMkt, gantiPenerimaMkt, ketPindahanMkt, pindahanMkt,
  ringkasanHasilMkt, tambalanGabungMkt, usulUtamaMkt,
} from '~/utils/marketing-gabung'
import { SETTING_MKT_BAWAAN, tglMkt } from '~/utils/marketing'
import { orangMkt, perusahaanMkt } from '~/utils/marketing-profil'
import { hariIni } from '~/utils/format'

const open = defineModel<boolean>('open', { default: false })
const { data: st } = useStateMkt()
const { saya, can } = useAksesMkt()
const toast = useToast()

const boleh = computed(() => can('del_client'))
const dobel = computed(() => (open.value
  ? cariDobelMkt(st.value.clients, bacaBedaKlienMkt(st.value.settings.bedaKlien))
  : { pasangan: [], diabaikan: [] }))
const namaUser = (id?: string) => st.value.users.find(u => u.id === id)?.name ?? '—'
const oleh = () => saya.value?.user.name ?? ''

/** What one record shows, so the two can be told apart. */
function kartu(c: ClientMkt) {
  const pt = perusahaanMkt(c)
  const p = pindahanMkt(c.id, st.value)
  return {
    judul: pt || c.nama,
    sub: pt ? orangMkt(c) || 'PIC belum diisi' : 'Perorangan',
    kontak: [c.hp, c.email].filter(Boolean).join(' · ') || 'Tanpa nomor dan email',
    isi: ketPindahanMkt(p) || 'Belum ada event atau follow up',
    ket: [c.mktPIC ? `Marketing PIC ${namaUser(c.mktPIC)}` : '', c.createdAt ? `terdaftar ${tglMkt(c.createdAt)}` : ''].filter(Boolean).join(' · '),
  }
}
/** One line naming a record in a confirmation. */
const namaKartu = (c: ClientMkt) => [kartu(c).judul, kartu(c).sub, c.hp].filter(Boolean).join(' · ')

// A number typed for many clients (a dummy, an office line) makes hundreds of pairs: show them in batches.
const SEKALI = 20
const batas = ref(SEKALI)
const daftar = computed(() => dobel.value.pasangan.slice(0, batas.value).map(p => ({ p, dua: [kartu(p.a), kartu(p.b)] })))

// ---- one pair being merged ----
const kunci = ref('')
const utamaId = ref('')
const tampilBeda = ref(false)
const sibuk = ref(false)
watch(open, (o) => {
  if (!o) return
  kunci.value = ''
  tampilBeda.value = false
  batas.value = SEKALI
})
const dipilih = computed(() => dobel.value.pasangan.find(p => p.kunci === kunci.value) ?? null)
function pilih(p: PasanganDobelMkt) {
  kunci.value = p.kunci
  utamaId.value = usulUtamaMkt(p.a, p.b, st.value)
}

const pihak = computed(() => {
  const p = dipilih.value
  if (!p) return null
  const [utama, lain] = utamaId.value === p.b.id ? [p.b, p.a] : [p.a, p.b]
  return { utama, lain }
})
const hasil = computed(() => (pihak.value ? gabungKlienMkt(pihak.value.utama, pihak.value.lain, { tgl: hariIni(), oleh: oleh() }) : null))
const barisHasil = computed(() => (pihak.value && hasil.value ? ringkasanHasilMkt(pihak.value.utama, hasil.value, namaUser) : []))
const ikutPindah = computed(() => (pihak.value ? ketPindahanMkt(pindahanMkt(pihak.value.lain.id, st.value)) : ''))

async function gabungkan() {
  const p = pihak.value
  if (!p || !boleh.value || sibuk.value) return
  const { utama: u, lain: l } = p
  const ya = await konfirm({
    judul: 'Gabungkan dua data ini?',
    isi: 'Penggabungan tidak bisa dibatalkan.',
    daftar: [
      `Dipakai: ${namaKartu(u)}`,
      `Dihapus: ${namaKartu(l)}`,
      `Ikut dipindahkan: ${ikutPindah.value || 'tidak ada'}`,
    ],
    tombol: 'Ya, gabungkan',
    ikon: 'i-lucide-merge',
  })
  if (!ya || sibuk.value) return
  sibuk.value = true
  try {
    const baca = async () => normStateMkt((await getStateMkt()).data)
    // Read again right before writing: the preview must still be true, and the versions must be current.
    const s = await baca()
    const utama = s.clients.find(c => c.id === u.id)
    const lain = s.clients.find(c => c.id === l.id)
    if (!utama || !lain || utama.updatedAt !== u.updatedAt || lain.updatedAt !== l.updatedAt) {
      await refreshNuxtData('marketing-state')
      return toast.add({ title: 'Data klien ini baru saja berubah', description: 'Periksa lagi hasilnya, lalu gabungkan.', color: 'warning' })
    }
    const pindah = pindahanMkt(lain.id, s)
    const ket = ketPindahanMkt(pindah)
    const gabung = gabungKlienMkt(utama, lain, { tgl: hariIni(), oleh: oleh() })
    let tersisa = ''
    const ok = await mktSimpan(async () => {
      await tambalMkt<ClientMkt>('clients', utama.id, tambalanGabungMkt(utama, gabung), utama.updatedAt ?? 0)
      for (const e of pindah.events) await tambalMkt<EventMkt>('events', e.id, { clientId: utama.id }, e.updatedAt ?? 0)
      for (const f of pindah.followups) await tambalMkt<FollowupMkt>('followups', f.id, { clientId: utama.id }, f.updatedAt ?? 0)
      for (const v of pindah.vip) await tambalMkt<VipMkt>('vip', v.id, { clientId: utama.id }, v.updatedAt ?? 0)
      if (pindah.kampanye.length) {
        await tulisDokumenMkt<Record<string, unknown>>('settings', lama => ({ ...SETTING_MKT_BAWAAN, ...(lama ?? {}), kampanyeWa: gantiPenerimaMkt(lama?.kampanyeWa, lain.id, utama.id) }))
      }
      // Looked at once more before deleting: something may have been added to the second record meanwhile.
      tersisa = ketPindahanMkt(pindahanMkt(lain.id, await baca()))
      if (!tersisa) await hapusMkt('clients', lain.id, lain.updatedAt ?? 0)
    })
    if (!ok) return
    if (tersisa) {
      return toast.add({ title: 'Belum selesai', description: `Data kedua baru saja mendapat ${tersisa}. Tekan Gabungkan sekali lagi.`, color: 'warning' })
    }
    toast.add({ title: 'Dua data sudah digabung', color: 'success' })
    logDenganCobaLagi(() => logMkt('client', utama.id, 'Dua data client digabung',
      [`${lain.nama} (${lain.hp || 'tanpa nomor'}) digabung ke ${utama.nama} (${utama.hp || 'tanpa nomor'})`, ket ? `dipindah: ${ket}` : '', `oleh ${oleh()}`].filter(Boolean).join(' · ')))
    kunci.value = ''
  }
  catch (e) {
    toast.add({ title: apiErrorMessage(e), color: 'error' })
  }
  finally {
    sibuk.value = false
  }
}

// ---- "bukan orang yang sama" ----
async function tandaiBeda(p: PasanganDobelMkt, beda: boolean) {
  if (!boleh.value || sibuk.value) return
  // Only marking is asked about: bringing a pair back changes nothing by itself.
  if (beda && !await konfirm({
    judul: 'Keduanya orang yang berbeda?',
    isi: 'Data kliennya tidak berubah. Pasangan ini tidak muncul lagi di daftar seluruh tim.',
    daftar: [namaKartu(p.a), namaKartu(p.b)],
    nada: 'biasa',
    tombol: 'Ya, berbeda',
  })) return
  if (sibuk.value) return
  sibuk.value = true
  await mktSimpan(
    () => tulisDokumenMkt<Record<string, unknown>>('settings', (lama) => {
      const kini = bacaBedaKlienMkt(lama?.bedaKlien)
      return { ...SETTING_MKT_BAWAAN, ...(lama ?? {}), bedaKlien: beda ? [...new Set([...kini, p.kunci])] : kini.filter(k => k !== p.kunci) }
    }),
    beda ? 'Ditandai sebagai dua orang berbeda.' : 'Pasangan masuk lagi ke daftar periksa.',
    {
      refType: 'client',
      refId: p.a.id,
      action: beda ? 'Ditandai bukan data dobel' : 'Tanda bukan data dobel dibatalkan',
      detail: `${p.a.nama} dan ${p.b.nama} · oleh ${oleh()}`,
    },
  )
  sibuk.value = false
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    :title="dipilih ? 'Gabungkan data' : 'Data dobel'"
    :description="dipilih ? 'Satu data dipakai, yang lain dipindahkan ke situ lalu dihapus.' : 'Klien yang nomor, email, atau namanya sama. Periksa satu per satu.'"
    detail
  >
    <!-- ---- one pair ---- -->
    <div
      v-if="pihak && hasil"
      class="space-y-4"
    >
      <UButton
        label="Kembali ke daftar"
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="link"
        class="px-0"
        :disabled="sibuk"
        @click="kunci = ''"
      />

      <div>
        <p class="mb-2 text-sm font-semibold text-highlighted">
          Data mana yang dipakai?
        </p>
        <div
          class="grid gap-2 sm:grid-cols-2"
          role="radiogroup"
          aria-label="Data yang dipakai"
        >
          <button
            v-for="c in [dipilih!.a, dipilih!.b]"
            :key="c.id"
            type="button"
            role="radio"
            :aria-checked="utamaId === c.id"
            :disabled="sibuk"
            class="min-w-0 cursor-pointer rounded-card border p-3 text-left [overflow-wrap:anywhere]"
            :class="utamaId === c.id ? 'border-primary bg-gold-soft' : 'border-default'"
            @click="utamaId = c.id"
          >
            <span class="flex items-start justify-between gap-2">
              <b class="text-highlighted">{{ kartu(c).judul }}</b>
              <UIcon
                :name="utamaId === c.id ? 'i-lucide-circle-check' : 'i-lucide-circle'"
                class="size-5 shrink-0"
                :class="utamaId === c.id ? 'text-gold-deep' : 'text-muted'"
              />
            </span>
            <span class="block text-sm text-muted">{{ kartu(c).sub }}</span>
            <span class="block text-sm">{{ kartu(c).kontak }}</span>
            <span class="block text-xs text-muted">{{ kartu(c).isi }}</span>
            <span class="block text-xs text-muted">{{ kartu(c).ket }}</span>
          </button>
        </div>
      </div>

      <div>
        <p class="mb-2 text-sm font-semibold text-highlighted">
          Hasil setelah digabung
        </p>
        <dl class="divide-y divide-default rounded-field border border-default text-sm">
          <div
            v-for="r in barisHasil"
            :key="r.label"
            class="grid gap-x-3 px-3 py-2 sm:grid-cols-[9rem_minmax(0,1fr)]"
          >
            <dt class="text-muted">
              {{ r.label }}
            </dt>
            <dd class="min-w-0 whitespace-pre-line text-highlighted [overflow-wrap:anywhere]">
              {{ r.nilai }}
              <UBadge
                v-if="r.dariKedua"
                label="dari data kedua"
                color="info"
                variant="soft"
                size="sm"
                class="ml-1 align-middle"
              />
            </dd>
          </div>
        </dl>
      </div>

      <p class="text-sm">
        <b class="text-highlighted">Ikut dipindahkan:</b>
        {{ ikutPindah || 'tidak ada event atau follow up di data kedua' }}.
      </p>

      <UAlert
        color="warning"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :title="`Data kedua (${pihak.lain.nama}) akan dihapus. Penggabungan tidak bisa dibatalkan.`"
      />
    </div>

    <!-- ---- the list ---- -->
    <div
      v-else
      class="space-y-3"
    >
      <p
        v-if="!daftar.length"
        class="py-6 text-center text-sm text-muted"
      >
        <b class="block text-base text-highlighted">Tidak ada data dobel</b>
        Tidak ada dua klien dengan nomor, email, atau nama yang sama.
      </p>
      <p
        v-else
        class="text-sm text-muted"
      >
        {{ dobel.pasangan.length }} pasangan perlu diperiksa.
      </p>

      <article
        v-for="{ p, dua } in daftar"
        :key="p.kunci"
        class="rounded-card border border-default p-3"
      >
        <div class="mb-2 flex flex-wrap gap-1.5">
          <AppStatus
            v-for="s in p.sebab"
            :key="s"
            color="warning"
            icon="i-lucide-copy"
            size="sm"
          >
            {{ LABEL_SEBAB_DOBEL_MKT[s] }}
          </AppStatus>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div
            v-for="(k, i) in dua"
            :key="i"
            class="min-w-0 rounded-field bg-muted p-3 [overflow-wrap:anywhere]"
          >
            <b class="block text-highlighted">{{ k.judul }}</b>
            <span class="block text-sm text-muted">{{ k.sub }}</span>
            <span class="block text-sm">{{ k.kontak }}</span>
            <span class="block text-xs text-muted">{{ k.isi }}</span>
            <span class="block text-xs text-muted">{{ k.ket }}</span>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <UButton
            label="Gabungkan"
            icon="i-lucide-merge"
            :disabled="sibuk"
            @click="pilih(p)"
          />
          <UButton
            label="Bukan orang yang sama"
            icon="i-lucide-user-x"
            color="neutral"
            variant="outline"
            :disabled="sibuk"
            @click="tandaiBeda(p, true)"
          />
        </div>
      </article>

      <UButton
        v-if="dobel.pasangan.length > daftar.length"
        :label="`Tampilkan lagi (${dobel.pasangan.length - daftar.length} pasangan)`"
        icon="i-lucide-chevron-down"
        color="neutral"
        variant="outline"
        block
        @click="batas += SEKALI"
      />

      <div v-if="dobel.diabaikan.length">
        <UButton
          :label="tampilBeda ? 'Sembunyikan yang ditandai beda' : `Lihat ${dobel.diabaikan.length} pasangan yang ditandai beda`"
          :icon="tampilBeda ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
          color="neutral"
          variant="link"
          class="px-0"
          @click="tampilBeda = !tampilBeda"
        />
        <ul
          v-if="tampilBeda"
          class="space-y-2"
        >
          <li
            v-for="p in dobel.diabaikan"
            :key="p.kunci"
            class="flex flex-wrap items-center justify-between gap-2 rounded-field bg-muted px-3 py-2 text-sm"
          >
            <span class="min-w-0 [overflow-wrap:anywhere]">{{ kartu(p.a).judul }} · {{ kartu(p.a).sub }} dan {{ kartu(p.b).judul }} · {{ kartu(p.b).sub }}</span>
            <UButton
              label="Periksa lagi"
              color="neutral"
              variant="outline"
              size="sm"
              :disabled="sibuk"
              @click="tandaiBeda(p, false)"
            />
          </li>
        </ul>
      </div>
    </div>

    <template
      v-if="pihak"
      #footer
    >
      <UButton
        label="Gabungkan"
        icon="i-lucide-merge"
        :disabled="!boleh"
        :loading="sibuk"
        @click="gabungkan"
      />
      <UButton
        label="Batal"
        color="neutral"
        variant="outline"
        :disabled="sibuk"
        @click="kunci = ''"
      />
    </template>
  </ResponsiveSheet>
</template>
