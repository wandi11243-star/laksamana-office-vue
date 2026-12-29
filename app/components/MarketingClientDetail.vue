<!--
  One client (old viewClient + delClient, deploy/marketing/index.html:6016-6122).
  Laid out after the owner's CRM file (25 Dec 2026): a wide side panel; head with initials and tags
  (stage, Repeat, level and activity, utils/marketing-tingkat.ts); the actions on top, staying while
  scrolling: WhatsApp, Follow Up and Edit (edit_client), delete (del_client); then one card each for the
  key figures (with why the level, the next follow-up and the note), Cocok ditawari (utils/klien-tawaran.ts, only when a package fits), Riwayat Event, Riwayat Reservasi,
  Data diri, Profil & izin (the answers marketing collects, in the form's order, with "Lengkapi" when some
  are missing, and which recurring events the team is reminded of and from when) and Riwayat Follow Up.

  Deleting (F.6, F.7): a client that still holds events CANNOT be deleted — the
  sheet lists them instead. Otherwise the name must be typed exactly; its
  follow-ups go with it, as before.
-->
<script setup lang="ts">
import { useKodeMember } from '~/composables/useReservasi'
import { normPhone } from '~/utils/dp-reservasi'
import { IKON_KEMITRAAN_MKT, bacaKemitraanMkt, tulisKemitraanMkt } from '~/utils/klien-kemitraan'
import type { ClientMkt } from '~/utils/marketing'
import type { AngkaReservasiKartu } from '~/utils/marketing-reservasi'
import { eventsClientMkt, menangClientMkt, namaCocok, peluangClientMkt, rentangTglMkt, selesaiClientMkt, tglMkt } from '~/utils/marketing'
import { belanjaClientMkt, eventFinance } from '~/utils/marketing-uang'
import { ikonStatusMkt, warnaStatusMkt } from '~/utils/status-marketing'
import { hariIni, rupiah } from '~/utils/format'
import { waTautan } from '~/utils/wa'
import { bacaAcaraRutinMkt, bacaPaxMkt, orangMkt, perusahaanMkt, profilDitanyaMkt, profilKosongMkt, tulisHutMkt } from '~/utils/marketing-profil'
import { jadwalPengingatMkt, ketPengingatMkt } from '~/utils/marketing-antrian'
import { KEAKTIFAN_MKT, TINGKAT_MKT, alasanTingkatMkt } from '~/utils/marketing-tingkat'
import { tawaranKlienMkt } from '~/utils/klien-tawaran'
import { kodeKlienMkt } from '~/utils/klien-kode'

const props = defineProps<{ clientId: string | null }>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ edit: [c: ClientMkt], followUp: [id: string] }>()

const router = useRouter()
const { data: st } = useStateMkt()
const { saya, can, canView } = useAksesMkt()
const toast = useToast()
// Reservation history holds guest data of Reservasi: only for accounts that may open it.
const me = useMe()
const bisaReservasi = computed(() => hasAccess(me.value, ['reservasi']))

const c = computed(() => st.value.clients.find(x => x.id === props.clientId) ?? null)
const evs = computed(() => (c.value ? eventsClientMkt(st.value.events, c.value.id) : []))
const fus = computed(() => st.value.followups.filter(f => f.clientId === props.clientId).sort((a, b) => String(b.at).localeCompare(String(a.at))))
const belanja = computed(() => (c.value ? belanjaClientMkt(st.value.events, st.value.settings, c.value.id) : 0))
const peluang = computed(() => (c.value ? peluangClientMkt(st.value.events, c.value.id) : []))
const selesai = computed(() => (c.value ? selesaiClientMkt(st.value.events, c.value.id).length : 0))
const pernahDeal = computed(() => (c.value ? menangClientMkt(st.value.events, c.value.id).length > 0 : false))
const namaUser = (id?: string) => st.value.users.find(u => u.id === id)?.name ?? '—'
const namaEvent = (id?: string) => st.value.events.find(e => e.id === id)?.nama
const grand = (id: string) => {
  const e = st.value.events.find(x => x.id === id)
  return e ? eventFinance(e, st.value.settings).grand : 0
}
const { ringkas } = useTingkatKlienMkt()
const tk = computed(() => (c.value ? ringkas(c.value.id) : null))
const wa = computed(() => (c.value ? waTautan(c.value.hp, `Halo ${c.value.nama}, dari tim Laksamana Muda 👋`) : ''))

// ---- angka ringkas ----
// Words that start with a letter or digit, so "Rina & Bagas" reads RB, not R&.
const inisial = computed(() => judul.value.split(/\s+/).filter(k => /^[\p{L}\p{N}]/u.test(k)).slice(0, 2).map(k => k[0]).join('').toUpperCase())
const angkaRsv = ref<AngkaReservasiKartu | null>(null)
const { data: kodeMember, refresh: muatKodeMember } = useKodeMember()
// Registered at the desk since this page loaded: ask again when a card opens.
watch(() => c.value?.id, id => id && muatKodeMember())
const angka = computed(() => {
  const x = tk.value
  const isi: { label: string, nilai: string, ket?: string }[] = [
    { label: 'Total belanja', nilai: belanja.value ? rupiah(belanja.value) : '—', ket: 'dari event selesai' },
    { label: 'Event', nilai: String(evs.value.length), ket: `${selesai.value} selesai` },
    {
      label: 'Event terakhir',
      nilai: x?.terakhir ? (x.hariSejak ? `${x.hariSejak} hari lalu` : 'Hari ini') : '—',
      ket: [x?.terakhir && tglMkt(x.terakhir), x?.berikut && `berikutnya ${tglMkt(x.berikut)}`].filter(Boolean).join(' · '),
    },
  ]
  if (!bisaReservasi.value) return isi
  // The history below reports these; until it has for this client, the boxes wait.
  const r = angkaRsv.value?.id === c.value?.id ? angkaRsv.value : null
  const tulis = (teks: string) => (!r || r.memuat ? '…' : r.tahu ? teks : '—')
  isi.push(
    { label: 'Datang lewat reservasi', nilai: tulis(`${r?.datang} kali`) },
    { label: 'Rombongan terbesar', nilai: tulis(r?.rombongan ? `${r.rombongan} orang` : '—'), ket: 'dalam satu reservasi' },
  )
  return isi
})

// ---- Profil & izin ----
const kosong = computed(() => (c.value ? profilKosongMkt(c.value) : []))
/** How many questions this client is asked: six for a company, three for a person (perorangan). */
const ditanya = computed(() => (c.value ? profilDitanyaMkt(c.value).length : 0))
/** A person without a company: industry and company anniversary rows show only when something is filled in. */
const perorangan = computed(() => !perusahaanMkt(c.value))
// The same two lines as the Database Klien table: the company on top and the person to talk to under it, or the
// person and "Perorangan"; then the marketing person in charge and the source.
const judul = computed(() => (c.value ? perusahaanMkt(c.value) || c.value.nama : 'Client'))
const keterangan = computed(() => {
  const x = c.value
  if (!x) return ''
  const orang = perusahaanMkt(x) ? orangMkt(x) || 'PIC belum diisi' : 'Perorangan'
  return [kodeKlienMkt(x), orang, `Marketing PIC ${namaUser(x.mktPIC)}`, x.source].filter(Boolean).join(' · ')
})
const izin = computed(() => {
  const v = c.value?.izinWa
  if (v === 'ya') return { label: 'Boleh dikirimi promo', color: 'success' as const, icon: 'i-lucide-circle-check' }
  if (v === 'tidak') return { label: 'Tidak mau dikirimi promo', color: 'error' as const, icon: 'i-lucide-circle-x' }
  return { label: 'Belum ditanya', color: 'neutral' as const, icon: 'i-lucide-circle-help' }
})
const acara = computed(() => bacaAcaraRutinMkt(c.value?.acaraRutin))
const pax = computed(() => bacaPaxMkt(c.value?.paxBiasa))
const hari = hariIni()
const pengingat = computed(() => (c.value ? jadwalPengingatMkt(c.value, hari) : []))

// ---- cocok ditawari ----
const { paket, bahan } = useKlienTawaran()
// Only while the card is open: it walks every client.
const cocok = computed(() => (open.value && c.value ? tawaranKlienMkt(paket.value, bahan.value, c.value.id) : []))
function lihatPaket(id: string) {
  open.value = false
  router.push({ path: '/klien/tawaran', query: { paket: id } })
}

function buka(id: string) {
  open.value = false
  router.push(`/marketing/event/${id}`)
}

// ---- hapus permanen ----
const hapusBuka = ref(false)
const ketik = ref('')
const sibuk = ref(false)
function mintaHapus() {
  ketik.value = ''
  hapusBuka.value = true
}
async function hapus() {
  const x = c.value
  if (!x || !can('del_client')) return
  if (!namaCocok(ketik.value, x.nama)) return
  const fu = st.value.followups.filter(f => f.clientId === x.id)
  // Re-checked at the moment of deleting: an event may have been added meanwhile.
  if (eventsClientMkt(st.value.events, x.id).length) return toast.add({ title: 'Client ini sekarang memegang event. Bereskan event-nya lebih dulu.', color: 'error' })
  sibuk.value = true
  const ok = await mktSimpan(async () => {
    await hapusMkt('clients', x.id, x.updatedAt)
    for (const f of fu) await hapusMkt('followups', f.id, f.updatedAt)
  }, `${x.nama} dihapus permanen.`, { refType: 'client', action: 'Client dihapus permanen', detail: `${x.nama}${x.perusahaan ? ` · ${x.perusahaan}` : ''} · ${fu.length} follow up · oleh ${saya.value?.user.name ?? ''}` })
  sibuk.value = false
  if (!ok) return
  hapusBuka.value = false
  open.value = false
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    :title="judul"
    samping
  >
    <template #title>
      <span class="flex items-start gap-3">
        <span
          aria-hidden="true"
          class="grid size-12 shrink-0 place-items-center rounded-xl bg-gold-soft text-base font-bold text-gold-deep"
        >{{ inisial }}</span>
        <span class="min-w-0">
          <span class="block text-xl leading-tight font-bold break-words">{{ judul }}</span>
          <span class="mt-0.5 block text-sm font-normal text-muted normal-case">{{ keterangan }}</span>
          <span
            v-if="c"
            class="mt-2 flex flex-wrap gap-1.5 normal-case"
          >
            <!-- Who they are to us comes first: reservation member, sponsor, branding. -->
            <AppStatus
              v-if="kodeMember.get(normPhone(c.hp))"
              color="gold"
              icon="i-lucide-id-card"
              size="sm"
            >Member {{ kodeMember.get(normPhone(c.hp)) }}</AppStatus>
            <AppStatus
              v-for="k in bacaKemitraanMkt(c.kemitraan)"
              :key="k"
              color="info"
              :icon="IKON_KEMITRAAN_MKT[k]"
              size="sm"
            >{{ k }}</AppStatus>
            <template v-if="tk">
              <AppStatus
                :color="TINGKAT_MKT[tk.tingkat].warna"
                :icon="TINGKAT_MKT[tk.tingkat].icon"
                size="sm"
              >{{ TINGKAT_MKT[tk.tingkat].label }}</AppStatus>
              <AppStatus
                :color="KEAKTIFAN_MKT[tk.keaktifan].warna"
                :icon="KEAKTIFAN_MKT[tk.keaktifan].icon"
                size="sm"
              >{{ KEAKTIFAN_MKT[tk.keaktifan].label }}</AppStatus>
            </template>
            <AppStatus
              v-if="selesai > 1"
              color="gold"
              icon="i-lucide-repeat"
              size="sm"
            >Repeat</AppStatus>
            <AppStatus
              v-else-if="pernahDeal"
              color="success"
              icon="i-lucide-handshake"
              size="sm"
            >Pernah deal</AppStatus>
            <AppStatus
              v-for="e in peluang.slice(0, 3)"
              :key="e.id"
              :color="warnaStatusMkt(e.status)"
              :icon="ikonStatusMkt(e.status)"
              size="sm"
            >{{ e.status }}</AppStatus>
            <UBadge
              v-if="peluang.length > 3"
              :label="`+${peluang.length - 3}`"
              color="neutral"
              variant="soft"
            />
          </span>
        </span>
      </span>
    </template>

    <template v-if="c">
      <div class="sticky top-0 z-10 -mx-4 flex flex-wrap gap-2 bg-muted px-4 py-3 sm:-mx-5 sm:px-5">
        <UButton
          label="WhatsApp"
          icon="i-lucide-message-circle"
          color="neutral"
          variant="outline"
          :to="wa"
          target="_blank"
        />
        <UButton
          v-if="can('edit_client')"
          label="Follow Up"
          icon="i-lucide-plus"
          @click="open = false; emit('followUp', c.id)"
        />
        <UButton
          v-if="can('edit_client')"
          label="Edit"
          icon="i-lucide-pencil"
          color="neutral"
          variant="outline"
          @click="open = false; emit('edit', c)"
        />
        <UButton
          v-if="can('del_client')"
          icon="i-lucide-trash-2"
          color="error"
          variant="outline"
          aria-label="Hapus client permanen"
          @click="mintaHapus"
        />
      </div>

      <AppPanel class="last:mb-0">
        <dl class="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
          <div
            v-for="a in angka"
            :key="a.label"
            class="min-w-0"
          >
            <dt class="text-xs text-muted">
              {{ a.label }}
            </dt>
            <dd class="num text-lg leading-snug font-bold break-words text-highlighted">
              {{ a.nilai }}
            </dd>
            <dd
              v-if="a.ket"
              class="text-xs text-muted"
            >
              {{ a.ket }}
            </dd>
          </div>
        </dl>
        <USeparator class="my-4" />
        <dl class="space-y-2 text-sm">
          <div v-if="tk">
            <dt class="text-xs text-muted">
              Alasan tingkat {{ TINGKAT_MKT[tk.tingkat].label }}
            </dt>
            <dd>{{ alasanTingkatMkt(tk) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted">
              Next follow up
            </dt>
            <dd>{{ tglMkt(c.nextFU) }}</dd>
          </div>
          <div v-if="c.catatan">
            <dt class="text-xs text-muted">
              Catatan
            </dt>
            <dd class="break-words whitespace-pre-line">
              {{ c.catatan }}
            </dd>
          </div>
        </dl>
      </AppPanel>

      <AppPanel
        v-if="cocok.length"
        title="Cocok ditawari"
        class="last:mb-0"
      >
        <ul class="divide-y divide-default text-sm">
          <li
            v-for="x in cocok"
            :key="x.p.id"
            class="flex items-start justify-between gap-3 py-2"
          >
            <span class="min-w-0">
              <b class="block break-words">{{ x.p.nama }}</b>
              <span class="text-xs text-muted">{{ x.calon.alasan.join(' · ') }}</span>
            </span>
            <!-- The list is a Database Klien screen; this card also opens from Marketing screens. -->
            <UButton
              v-if="canView('crm')"
              label="Lihat daftar"
              color="neutral"
              variant="outline"
              size="xs"
              class="shrink-0"
              @click="lihatPaket(x.p.id)"
            />
          </li>
        </ul>
      </AppPanel>

      <AppPanel
        title="Riwayat Event"
        class="last:mb-0"
      >
        <p
          v-if="!evs.length"
          class="text-sm text-muted"
        >
          Belum ada event.
        </p>
        <ul
          v-else
          class="divide-y divide-default"
        >
          <li
            v-for="e in evs"
            :key="e.id"
          >
            <button
              type="button"
              class="flex w-full items-start justify-between gap-3 py-2 text-left"
              @click="buka(e.id)"
            >
              <span class="min-w-0">
                <b class="block truncate">{{ e.nama }}</b>
                <span class="text-xs text-muted">{{ rentangTglMkt(e) }}</span>
              </span>
              <span class="shrink-0 text-right">
                <AppStatus
                  :color="warnaStatusMkt(e.status)"
                  :icon="ikonStatusMkt(e.status)"
                  size="sm"
                >{{ e.status }}</AppStatus>
                <span class="num block text-xs text-muted">{{ rupiah(grand(e.id)) }}</span>
              </span>
            </button>
          </li>
        </ul>
      </AppPanel>

      <MarketingRiwayatReservasi
        v-if="bisaReservasi"
        :client="c"
        class="last:mb-0"
        @angka="angkaRsv = $event"
      />

      <PromoRiwayatKlien :hp="String(c.hp ?? '')" />

      <AppPanel
        title="Data diri"
        class="last:mb-0"
      >
        <dl class="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
          <div class="min-w-0">
            <dt class="text-xs text-muted">
              No. HP
            </dt>
            <dd class="num break-words">
              {{ c.hp || '—' }}
            </dd>
          </div>
          <div class="min-w-0">
            <dt class="text-xs text-muted">
              Email
            </dt>
            <dd class="break-all">
              {{ c.email || '—' }}
            </dd>
          </div>
          <div class="min-w-0">
            <dt class="text-xs text-muted">
              Instagram
            </dt>
            <dd class="break-all">
              {{ c.ig || '—' }}
            </dd>
          </div>
          <div class="min-w-0">
            <dt class="text-xs text-muted">
              Alamat
            </dt>
            <dd class="break-words">
              {{ c.alamat || '—' }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-muted">
              Input
            </dt>
            <dd>{{ tglMkt(c.createdAt) }}</dd>
          </div>
          <div>
            <dt class="text-xs text-muted">
              Kontak terakhir
            </dt>
            <dd>{{ tglMkt(c.lastContact) }}</dd>
          </div>
        </dl>
      </AppPanel>

      <AppPanel
        title="Profil & izin"
        class="last:mb-0"
      >
        <template
          v-if="kosong.length"
          #actions
        >
          <span class="text-xs text-muted">{{ ditanya - kosong.length }} dari {{ ditanya }} terisi</span>
          <UButton
            v-if="can('edit_client')"
            label="Lengkapi"
            icon="i-lucide-pencil"
            color="neutral"
            variant="soft"
            size="xs"
            :title="`Belum diisi: ${kosong.join(', ')}`"
            @click="open = false; emit('edit', c)"
          />
        </template>
        <dl class="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt class="text-xs text-muted">
              Izin WhatsApp
            </dt>
            <dd>
              <AppStatus
                :color="izin.color"
                :icon="izin.icon"
                size="sm"
              >
                {{ izin.label }}
              </AppStatus>
            </dd>
          </div>
          <div class="min-w-0">
            <dt class="text-xs text-muted">
              Jabatan
            </dt>
            <dd class="break-words">
              {{ c.jabatan || '—' }}
            </dd>
          </div>
          <div
            v-if="!perorangan || c.industri"
            class="min-w-0"
          >
            <dt class="text-xs text-muted">
              Industri
            </dt>
            <dd class="break-words">
              {{ c.industri || '—' }}
            </dd>
          </div>
          <div v-if="!perorangan || tulisHutMkt(c.hut)">
            <dt class="text-xs text-muted">
              HUT perusahaan
            </dt>
            <dd>{{ tulisHutMkt(c.hut) || '—' }}</dd>
          </div>
          <div class="min-w-0">
            <dt class="text-xs text-muted">
              Member reservasi
            </dt>
            <dd class="num">
              {{ kodeMember.get(normPhone(c.hp)) || '—' }}
            </dd>
          </div>
          <div class="min-w-0">
            <dt class="text-xs text-muted">
              Kerja sama
            </dt>
            <dd class="break-words">
              {{ tulisKemitraanMkt(c.kemitraan) || '—' }}
            </dd>
          </div>
          <div class="min-w-0">
            <dt class="text-xs text-muted">
              Acara rutin
            </dt>
            <dd class="break-words">
              {{ acara.length ? acara.join(', ') : '—' }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-muted">
              Jumlah orang
            </dt>
            <dd>{{ pax ? `±\u00A0${pax} orang` : '—' }}</dd>
          </div>
          <div
            v-if="pengingat.length"
            class="sm:col-span-2"
          >
            <dt class="mb-1 text-xs text-muted">
              Pengingat
            </dt>
            <dd>
              <ul class="space-y-1.5">
                <li
                  v-for="r in pengingat"
                  :key="r.acara"
                  class="flex gap-1.5"
                >
                  <UIcon
                    :name="r.ingat && !r.kurang ? 'i-lucide-bell' : 'i-lucide-bell-off'"
                    class="mt-0.5 size-4 shrink-0"
                    :class="r.ingat && !r.kurang ? 'text-primary' : 'text-dimmed'"
                  />
                  <span class="min-w-0">
                    <span class="block text-highlighted">{{ r.acara }}</span>
                    <span class="block text-xs text-muted">{{ ketPengingatMkt(r, hari) }}</span>
                    <span
                      v-if="r.catatan"
                      class="block text-xs break-words text-muted italic"
                    >{{ r.catatan }}</span>
                  </span>
                </li>
              </ul>
            </dd>
          </div>
        </dl>
      </AppPanel>

      <AppPanel
        title="Riwayat Follow Up"
        class="last:mb-0"
      >
        <p
          v-if="!fus.length"
          class="text-sm text-muted"
        >
          Belum ada follow up.
        </p>
        <ol
          v-else
          class="space-y-3 border-s border-default ps-4"
        >
          <li
            v-for="f in fus"
            :key="f.id"
            class="text-sm"
          >
            <p class="text-xs text-muted">
              {{ String(f.at).replace('T', ' ') }} · {{ namaUser(f.by) }} · {{ namaEvent(f.eventId) || 'Umum / after-sales' }}
            </p>
            <p class="font-semibold">
              {{ f.action }} → {{ f.hasil }}
            </p>
            <p
              v-if="f.note"
              class="whitespace-pre-line text-muted"
            >
              {{ f.note }}
            </p>
          </li>
        </ol>
      </AppPanel>
    </template>
  </ResponsiveSheet>

  <ResponsiveSheet
    v-if="c"
    v-model:open="hapusBuka"
    title="Hapus Client Permanen"
    :description="`${c.nama} · ${perusahaanMkt(c) || 'Perorangan'}`"
  >
    <template v-if="evs.length">
      <UAlert
        color="error"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :title="`Client ini tidak bisa dihapus karena masih memegang ${evs.length} event${belanja ? ` dengan total belanja ${rupiah(belanja)}` : ''}.`"
        description="Menghapusnya akan membuat event-event itu kehilangan nama client di daftar event, pipeline, invoice, brief, dan laporan — tanpa pesan galat apa pun."
      />
      <p class="my-3 text-sm text-muted">
        Pindahkan event ke client lain, atau hapus event-nya lebih dulu (butuh izin hapus event). Sesudah client ini tidak memegang event mana pun, tombol hapus akan muncul.
      </p>
      <h4 class="mb-2 font-semibold">
        Event yang masih terhubung ({{ evs.length }})
      </h4>
      <ul class="divide-y divide-default">
        <li
          v-for="e in evs"
          :key="e.id"
          class="flex items-center justify-between gap-3 py-2"
        >
          <span class="min-w-0">
            <b class="block truncate">{{ e.nama }}</b>
            <span class="text-xs text-muted">{{ rentangTglMkt(e) }} · {{ e.status }}</span>
          </span>
          <UButton
            label="Buka"
            size="xs"
            color="neutral"
            variant="outline"
            @click="hapusBuka = false; buka(e.id)"
          />
        </li>
      </ul>
    </template>
    <template v-else>
      <UAlert
        color="warning"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        title="Tindakan ini permanen dan tidak bisa dibatalkan. Data di bawah ikut terhapus."
      />
      <dl class="mt-3 grid grid-cols-[9rem_1fr] gap-x-3 gap-y-1 text-sm">
        <dt class="text-muted">
          Kontak
        </dt>
        <dd class="num">
          {{ c.hp || '—' }}
        </dd>
        <dt class="text-muted">
          Source
        </dt>
        <dd>{{ c.source || '—' }}</dd>
        <dt class="text-muted">
          Event terhubung
        </dt>
        <dd class="num">
          0 · aman dihapus
        </dd>
        <dt class="text-muted">
          Riwayat follow up
        </dt>
        <dd
          class="num"
          :class="fus.length ? 'font-semibold text-error' : ''"
        >
          {{ fus.length }}{{ fus.length ? ' · ikut terhapus' : '' }}
        </dd>
        <dt class="text-muted">
          Terdaftar sejak
        </dt>
        <dd class="num">
          {{ tglMkt(c.createdAt) }}
        </dd>
      </dl>
      <UFormField
        :label="`Ketik ${c.nama} untuk konfirmasi`"
        required
        class="mt-4"
      >
        <UInput
          v-model="ketik"
          :placeholder="c.nama"
          autocomplete="off"
          class="w-full"
        />
      </UFormField>
    </template>
    <template #footer>
      <UButton
        v-if="!evs.length"
        label="Hapus permanen"
        icon="i-lucide-trash-2"
        color="error"
        :disabled="!namaCocok(ketik, c.nama)"
        :loading="sibuk"
        @click="hapus"
      />
      <UButton
        :label="evs.length ? 'Tutup' : 'Batal'"
        color="neutral"
        variant="outline"
        @click="hapusBuka = false"
      />
    </template>
  </ResponsiveSheet>
</template>
