<!--
  One client (old viewClient + delClient, deploy/marketing/index.html:6016-6122).
  Tags, level and activity (utils/marketing-tingkat.ts), contact, Profil & izin (Dec 2026, the answers marketing collects, in the form's order, with
  "Lengkapi" when some are missing, and which recurring events the team is reminded of and from
  when), Riwayat Event, Riwayat Follow Up; footer: delete (del_client),
  WhatsApp, Edit and Follow Up (edit_client).

  Deleting (F.6, F.7): a client that still holds events CANNOT be deleted — the
  sheet lists them instead. Otherwise the name must be typed exactly; its
  follow-ups go with it, as before.
-->
<script setup lang="ts">
import type { ClientMkt } from '~/utils/marketing'
import { eventsClientMkt, menangClientMkt, namaCocok, peluangClientMkt, rentangTglMkt, selesaiClientMkt, tglMkt } from '~/utils/marketing'
import { belanjaClientMkt, eventFinance } from '~/utils/marketing-uang'
import { ikonStatusMkt, warnaStatusMkt } from '~/utils/status-marketing'
import { hariIni, rupiah } from '~/utils/format'
import { waTautan } from '~/utils/wa'
import { bacaAcaraRutinMkt, bacaPaxMkt, orangMkt, perusahaanMkt, profilDitanyaMkt, profilKosongMkt, tulisHutMkt } from '~/utils/marketing-profil'
import { jadwalPengingatMkt, ketPengingatMkt } from '~/utils/marketing-antrian'
import { KEAKTIFAN_MKT, TINGKAT_MKT, alasanTingkatMkt, ketKeaktifanMkt } from '~/utils/marketing-tingkat'

const props = defineProps<{ clientId: string | null }>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ edit: [c: ClientMkt], followUp: [id: string] }>()

const router = useRouter()
const { data: st } = useStateMkt()
const { saya, can } = useAksesMkt()
const toast = useToast()
// Reservation history holds guest data of Reservasi: only for accounts that may open it.
const me = useMe()
const bisaReservasi = computed(() => hasAccess(me.value, ['reservasi']))

const c = computed(() => st.value.clients.find(x => x.id === props.clientId) ?? null)
const evs = computed(() => (c.value ? eventsClientMkt(st.value.events, c.value.id) : []))
const fus = computed(() => st.value.followups.filter(f => f.clientId === props.clientId).sort((a, b) => String(b.at).localeCompare(String(a.at))))
const belanja = computed(() => (c.value ? belanjaClientMkt(st.value.events, st.value.settings, c.value.id) : 0))
const peluang = computed(() => (c.value ? peluangClientMkt(st.value.events, c.value.id) : []))
const repeat = computed(() => (c.value ? selesaiClientMkt(st.value.events, c.value.id).length > 1 : false))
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
  return [orang, `Marketing PIC ${namaUser(x.mktPIC)}`, x.source].filter(Boolean).join(' · ')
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
    :description="keterangan"
  >
    <template v-if="c">
      <div class="mb-4 flex flex-wrap gap-1.5">
        <AppStatus
          v-for="e in peluang.slice(0, 3)"
          :key="e.id"
          :color="warnaStatusMkt(e.status)"
          :icon="ikonStatusMkt(e.status)"
          size="sm"
        >
          {{ e.status }}
        </AppStatus>
        <UBadge
          v-if="peluang.length > 3"
          :label="`+${peluang.length - 3}`"
          color="neutral"
          variant="soft"
        />
        <AppStatus
          v-if="repeat"
          color="gold"
          icon="i-lucide-repeat"
          size="sm"
        >
          Repeat
        </AppStatus>
        <AppStatus
          v-else-if="pernahDeal"
          color="success"
          icon="i-lucide-handshake"
          size="sm"
        >
          Pernah deal
        </AppStatus>
        <UBadge
          :label="`${evs.length} event`"
          color="neutral"
          variant="soft"
        />
        <UBadge
          v-if="belanja"
          :label="`Total ${rupiah(belanja)}`"
          variant="soft"
        />
      </div>
      <dl class="grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1.5 text-sm">
        <template v-if="tk">
          <dt class="text-muted">
            Tingkat
          </dt>
          <dd>
            <AppStatus
              :color="TINGKAT_MKT[tk.tingkat].warna"
              :icon="TINGKAT_MKT[tk.tingkat].icon"
              size="sm"
            >
              {{ TINGKAT_MKT[tk.tingkat].label }}
            </AppStatus>
            <span class="mt-0.5 block text-xs text-muted">{{ alasanTingkatMkt(tk) }}</span>
          </dd>
          <dt class="text-muted">
            Keaktifan
          </dt>
          <dd>
            <AppStatus
              :color="KEAKTIFAN_MKT[tk.keaktifan].warna"
              :icon="KEAKTIFAN_MKT[tk.keaktifan].icon"
              size="sm"
            >
              {{ KEAKTIFAN_MKT[tk.keaktifan].label }}
            </AppStatus>
            <span class="mt-0.5 block text-xs text-muted">{{ ketKeaktifanMkt(tk, tglMkt) }}</span>
          </dd>
        </template>
        <dt class="text-muted">
          Kontak
        </dt>
        <dd>{{ [c.hp, c.email, c.ig].filter(Boolean).join(' · ') }}</dd>
        <dt class="text-muted">
          Alamat
        </dt>
        <dd>{{ c.alamat || '—' }}</dd>
        <dt class="text-muted">
          Input
        </dt>
        <dd>{{ tglMkt(c.createdAt) }}</dd>
        <dt class="text-muted">
          Kontak terakhir
        </dt>
        <dd>{{ tglMkt(c.lastContact) }}</dd>
        <dt class="text-muted">
          Next follow up
        </dt>
        <dd>{{ tglMkt(c.nextFU) }}</dd>
        <dt class="text-muted">
          Catatan
        </dt>
        <dd class="whitespace-pre-line">
          {{ c.catatan || '—' }}
        </dd>
      </dl>

      <USeparator class="my-4" />
      <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h4 class="font-semibold text-highlighted">
          Profil & izin
        </h4>
        <div
          v-if="kosong.length"
          class="flex items-center gap-2"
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
        </div>
      </div>
      <dl class="grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1.5 text-sm">
        <dt class="text-muted">
          Jabatan
        </dt>
        <dd>{{ c.jabatan || '—' }}</dd>
        <dt class="text-muted">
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
        <template v-if="!perorangan || c.industri">
          <dt class="text-muted">
            Industri
          </dt>
          <dd>{{ c.industri || '—' }}</dd>
        </template>
        <template v-if="!perorangan || tulisHutMkt(c.hut)">
          <dt class="text-muted">
            HUT perusahaan
          </dt>
          <dd>{{ tulisHutMkt(c.hut) || '—' }}</dd>
        </template>
        <dt class="text-muted">
          Acara rutin
        </dt>
        <dd>{{ acara.length ? acara.join(', ') : '—' }}</dd>
        <template v-if="pengingat.length">
          <dt class="text-muted">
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
        </template>
        <dt class="text-muted">
          Jumlah orang
        </dt>
        <dd>{{ pax ? `±\u00A0${pax} orang` : '—' }}</dd>
      </dl>

      <USeparator class="my-4" />
      <h4 class="mb-2 font-semibold text-highlighted">
        Riwayat Event
      </h4>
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

      <template v-if="bisaReservasi">
        <USeparator class="my-4" />
        <MarketingRiwayatReservasi :client="c" />
      </template>

      <USeparator class="my-4" />
      <h4 class="mb-2 font-semibold text-highlighted">
        Riwayat Follow Up
      </h4>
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
    </template>
    <template #footer>
      <template v-if="c">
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
          label="WhatsApp"
          icon="i-lucide-message-circle"
          color="neutral"
          variant="outline"
          :to="wa"
          target="_blank"
        />
        <UButton
          v-if="can('del_client')"
          icon="i-lucide-trash-2"
          color="error"
          variant="outline"
          aria-label="Hapus client permanen"
          @click="mintaHapus"
        />
      </template>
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
