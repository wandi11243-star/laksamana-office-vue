<!--
  Database Klien › Kategori & event (owner, 25 Dec 2026): who has which kind of event with us. By event type,
  by the recurring events written on clients, or by a word in either ("siapa saja yang ikut Boxing").
  The list can be sent a broadcast. ?jenis= / ?acara= / ?cari= keep what is open, so Back works. Nothing is stored.
  Rules: utils/klien-kelompok.ts. Each client shows its level and activity tags under the name (KlienDaftar,
  28 Dec 2026).
-->
<script setup lang="ts">
import type { BarisKlien } from '~/components/KlienDaftar.vue'
import type { PesertaMkt } from '~/utils/klien-kelompok'
import {
  cariPesertaMkt, jenisEventKlienMkt, kategoriAcaraRutinMkt, kategoriJenisMkt, pesertaMkt,
} from '~/utils/klien-kelompok'
import { eventFinance } from '~/utils/marketing-uang'
import { LABEL_IZIN_WA_MKT } from '~/utils/marketing-profil'
import { tglMkt } from '~/utils/marketing'
import type { EventMkt } from '~/utils/marketing'
import { hariIni, rupiah } from '~/utils/format'

definePageMeta({ access: ['marketing'] })

const route = useRoute()
const router = useRouter()
const { data: st, error } = useStateMkt()
const { can } = useAksesMkt()
const hari = hariIni()
const kartu = useTemplateRef<{ lihat: (id: string) => void }>('kartu')
// Level and activity tags under each name, worked out once for the whole page.
const tandaKlien = useTandaKlienMkt()
const nilai = (e: EventMkt) => eventFinance(e, st.value.settings).grand

const teks = (v: unknown) => (typeof v === 'string' ? v : '')
const q = ref(teks(route.query.cari))
const penawaran = ref(false)
const jenis = computed(() => teks(route.query.jenis))
const acara = computed(() => teks(route.query.acara))
/** One choice at a time: a type, a recurring event, or the search. */
function pilihKategori(query: { jenis?: string, acara?: string }) {
  q.value = ''
  void router.replace({ query })
}
/** Typing opens the search. Not a watcher on `q`: that would undo the choice `pilihKategori` just made. */
function ketik(v: string) {
  q.value = v
  if (v.trim() || route.query.cari) void router.replace({ query: v.trim() ? { cari: v } : {} })
}
// Back, forward or a menu link change the address without reopening the page.
watch(() => teks(route.query.cari), (v) => {
  if (v.trim() !== q.value.trim()) q.value = v
})

const daftarJenis = computed(() => kategoriJenisMkt(st.value.clients, st.value.events, nilai, penawaran.value))
const daftarAcara = computed(() => kategoriAcaraRutinMkt(st.value.clients))

const terbuka = computed<{ judul: string, ket: string, baris: BarisKlien[] } | null>(() => {
  const baris = (p: PesertaMkt, rutin: string[] = []) => ({
    c: p.c,
    tanda: tandaKlien(p.c.id),
    ket: [
      ...(p.kali ? [p.acara.slice(0, 3).join(', ') + (p.acara.length > 3 ? ` +${p.acara.length - 3}` : ''), `${p.kali} event${p.terakhir ? ` · terakhir ${tglMkt(p.terakhir)}` : ''}`] : []),
      ...(rutin.length ? [`Acara rutin: ${rutin.join(', ')}`] : []),
    ].filter(Boolean),
    angka: p.nilai ? rupiah(p.nilai) : undefined,
  })
  const cari = q.value.trim()
  if (cari) {
    return {
      judul: `Hasil cari "${cari}"`,
      ket: 'Dari nama event, jenis event, dan acara rutin di profil klien.',
      baris: cariPesertaMkt(st.value.clients, st.value.events, cari, nilai, penawaran.value).map(p => baris(p, p.rutin)),
    }
  }
  if (jenis.value) {
    return {
      judul: jenis.value,
      ket: 'Klien yang punya event jenis ini.',
      baris: pesertaMkt(st.value.clients, st.value.events, e => jenisEventKlienMkt(e) === jenis.value, nilai, penawaran.value).map(p => baris(p)),
    }
  }
  if (!acara.value) return null
  const a = daftarAcara.value.find(x => x.label.toLowerCase() === acara.value.toLowerCase())
  return {
    judul: acara.value,
    ket: 'Klien yang mencatat ini sebagai acara rutin.',
    baris: (a?.anggota ?? []).map(c => ({ c, tanda: tandaKlien(c.id), ket: [LABEL_IZIN_WA_MKT[c.izinWa === 'ya' || c.izinWa === 'tidak' ? c.izinWa : '']] })),
  }
})

const siaranBuka = ref(false)
const awalSiaran = shallowRef<{ nama: string, ids: string[], ket: string } | null>(null)
function buatSiaran() {
  const t = terbuka.value
  if (!t) return
  const label = q.value.trim() || jenis.value || acara.value
  awalSiaran.value = { nama: `${label} ${tglMkt(hari)}`, ids: t.baris.map(b => b.c.id), ket: `Kategori: ${label}` }
  siaranBuka.value = true
}
</script>

<template>
  <AppPage
    title="Kategori & event"
    description="Lihat siapa saja yang pernah event apa, lalu kirimi yang cocok."
  >
    <MarketingGerbang
      layar="crm"
      tetap
    >
      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :title="`Gagal memuat data Marketing: ${apiErrorMessage(error)}`"
        class="mb-5"
      />
      <template v-else>
        <div class="mb-6 flex flex-wrap items-center gap-3">
          <UInput
            :model-value="q"
            icon="i-lucide-search"
            placeholder="Cari acara, misalnya Boxing"
            aria-label="Cari acara"
            class="w-full sm:max-w-sm"
            @update:model-value="(v) => ketik(String(v ?? ''))"
          />
          <UCheckbox
            v-model="penawaran"
            label="Termasuk yang masih penawaran atau batal"
          />
        </div>

        <AppPanel
          v-if="terbuka"
          :title="terbuka.judul"
          :count="terbuka.baris.length"
          :description="terbuka.ket"
        >
          <template #actions>
            <UButton
              v-if="can('edit_client') && terbuka.baris.length"
              label="Broadcast ke daftar ini"
              icon="i-lucide-megaphone"
              @click="buatSiaran"
            />
            <UButton
              label="Tutup"
              color="neutral"
              variant="outline"
              @click="pilihKategori({})"
            />
          </template>
          <KlienDaftar
            :baris="terbuka.baris"
            kosong="Tidak ada klien yang cocok."
            @lihat="(id) => kartu?.lihat(id)"
          />
        </AppPanel>

        <AppPanel
          title="Jenis event"
          description="Deal, Confirmed, dan Event Done."
        >
          <p
            v-if="!daftarJenis.length"
            class="text-sm text-muted"
          >
            Belum ada event.
          </p>
          <div
            v-else
            class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            <button
              v-for="k in daftarJenis"
              :key="k.label"
              type="button"
              :aria-pressed="jenis === k.label"
              class="rounded-xl border p-3 text-left"
              :class="jenis === k.label ? 'border-primary bg-gold-soft' : 'border-default bg-muted'"
              @click="pilihKategori({ jenis: k.label })"
            >
              <b class="block break-words text-highlighted">{{ k.label }}</b>
              <span class="num block text-xl font-bold text-highlighted">{{ k.klien }} <span class="text-sm font-normal text-muted">klien</span></span>
              <span class="block text-xs text-muted">{{ k.event }} event{{ k.nilai ? ` · ${rupiah(k.nilai)}` : '' }}</span>
            </button>
          </div>
        </AppPanel>

        <AppPanel
          title="Acara rutin"
          description="Yang dicatat di profil klien."
        >
          <p
            v-if="!daftarAcara.length"
            class="text-sm text-muted"
          >
            Belum ada klien yang diisi acara rutinnya.
          </p>
          <div
            v-else
            class="flex flex-wrap gap-2"
          >
            <UButton
              v-for="a in daftarAcara"
              :key="a.label"
              :label="`${a.label} (${a.anggota.length})`"
              color="neutral"
              :variant="acara === a.label ? 'solid' : 'outline'"
              class="normal-case"
              @click="pilihKategori({ acara: a.label })"
            />
          </div>
        </AppPanel>
      </template>
    </MarketingGerbang>

    <KlienKartu ref="kartu" />
    <MarketingSiaranForm
      v-model:open="siaranBuka"
      :awal="awalSiaran"
      @tersimpan="(id) => navigateTo({ path: '/marketing/broadcast', query: { k: id } })"
    />
  </AppPage>
</template>
