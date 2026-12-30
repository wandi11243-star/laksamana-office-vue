<!--
  Catat Follow Up (old logFollowUp + saveFollowUp, deploy/marketing/index.html:6618-6684).
  The follow-up is FOR an open event of the client (its result moves that
  event's stage, HASIL_FU_MKT), for a new opportunity (creates the event as a
  Lead), or "Umum / after-sales" (no stage; the next date goes on the client).
  Deal/Lost clear the event's next follow-up date.

  Writes, in order: [new event] → follow-up row → client lastContact → event
  stage/next date. Each with its version; the activity lines follow as before.

  24 Dec 2026 (owner: the queue left clients hanging):
  - A result moves the stage under the board's own Quotation gate (tahapDariHasilMkt): an offer letter
    that is not approved keeps the stage where it is; the follow-up is still logged and the sheet says why.
  - "Umum / after-sales" with a result that would move a stage warns before saving (peringatanUmumMkt):
    a Deal written there books no event. "Jadikan peluang baru" switches the target.
  - The next date follows the target: +N days for a chase that goes on, empty for Deal/Lost and for an
    after-sales note (it used to offer +N days there too, so a closed client came back three days later).
    Once typed by hand it stays as typed.
  - Closing an event (Deal/Lost) also empties the client's own date when it is due or past
    (tutupJadwalKlienMkt), in the same client write.
  - A new opportunity's date starts empty: it is the event's day, and "today" was saved unchanged.

  Correction vs the old client: the follow-up time was written with
  toISOString() — UTC — so a follow-up before 07:00 WIB was dated yesterday
  and missed the Dashboard's "Follow Up Hari Ini". Here it is local time.
-->
<script setup lang="ts">
import type { ClientMkt, EventMkt, FollowupMkt } from '~/utils/marketing'
import { AKSI_FU_MKT, HASIL_FU_MKT, JENIS_EVENT_MKT, daftarJenisEventMkt, TAHAP_TUTUP_MKT, ingatTahapMkt, peluangClientMkt, peringatanUmumMkt, tahapDariHasilMkt, tglFuBerikut, tglMkt, tutupJadwalKlienMkt } from '~/utils/marketing'
import { hariIni } from '~/utils/format'

const props = defineProps<{
  clientId: string | null
  eventId?: string | null
  /** Start on "Umum / after-sales" when the client has no open event (a nurture date, Antrian Follow Up). */
  umum?: boolean
  /** Start on a new opportunity filled with these (an annual event offered again, Antrian Follow Up). */
  saran?: { nama: string, jenis?: string, tanggal?: string } | null
  /** Stay on the page after saving instead of going to the pipeline (working down a queue). */
  tetap?: boolean
}>()
const open = defineModel<boolean>('open', { default: false })

const toast = useToast()
const router = useRouter()
const { data: st } = useStateMkt()
const { bisa: bisaTambah, diDaftar, tambah: tambahPilihan } = useTambahPilihanMkt()
const daftarJenis = computed(() => daftarJenisEventMkt(st.value.settings.jenisEvent))
const opsiJenis = computed(() => daftarJenis.value.map(value => ({ value, label: value === 'Lainnya' && bisaTambah.value ? '+ Tambah jenis baru' : value })))
const { saya } = useAksesMkt()

const BARU = '__new__'
const UMUM = '__umum__'
const client = computed(() => st.value.clients.find(c => c.id === props.clientId) ?? null)
const terbuka = computed(() => (props.clientId ? peluangClientMkt(st.value.events, props.clientId) : []))
const riwayat = computed(() => st.value.followups.filter(f => f.clientId === props.clientId).sort((a, b) => String(b.at).localeCompare(String(a.at))))
const namaUser = (id?: string) => st.value.users.find(u => u.id === id)?.name ?? '—'
const namaEvent = (id?: string) => st.value.events.find(e => e.id === id)?.nama

const f = reactive({ target: BARU, nama: '', jenis: JENIS_EVENT_MKT[0]!, jenisLain: '', tanggal: '', action: AKSI_FU_MKT[0]!, hasil: Object.keys(HASIL_FU_MKT)[0]!, note: '', next: '' })
const sibuk = ref(false)

const opsiTarget = computed(() => [
  ...terbuka.value.map(e => ({ value: e.id, label: `${e.nama} · ${e.status} · ${tglMkt(e.tanggal)}` })),
  { value: BARU, label: '+ Peluang baru (buat event)' },
  { value: UMUM, label: 'Umum / after-sales (tidak mengubah status)' },
])

// ---- what the chosen result will do, shown before saving ----
/** The event the result lands on, as it is now; a new opportunity is a fresh Lead without an offer letter. */
const eventTarget = computed<Pick<EventMkt, 'status' | 'penawaran'> | null>(() => {
  if (f.target === UMUM) return null
  if (f.target === BARU) return { status: 'Lead' }
  return st.value.events.find(e => e.id === f.target) ?? null
})
const gerak = computed(() => tahapDariHasilMkt(eventTarget.value, f.hasil))
/** The event's stage after saving: the move, else where it already is. */
const tahapAkhir = computed(() => gerak.value.ke ?? eventTarget.value?.status ?? '')
/** Deal/Lost on an event: the chase is over, nothing more to schedule. */
const tutup = computed(() => !!eventTarget.value && TAHAP_TUTUP_MKT.includes(tahapAkhir.value))
const peringatanUmum = computed(() => (f.target === UMUM ? peringatanUmumMkt(f.hasil, terbuka.value.length > 0) : ''))
const aksiUmum = computed(() => (HASIL_FU_MKT[f.hasil] === 'Lost'
  ? []
  : [{ label: 'Jadikan peluang baru', icon: 'i-lucide-plus', color: 'warning' as const, variant: 'outline' as const, onClick: () => (f.target = BARU) }]))

// ---- the next date: offered from the target and result until typed by hand ----
const nextBawaan = computed(() => (f.target === UMUM || tutup.value ? '' : tglFuBerikut(hariIni(), +st.value.settings.fuNextDays)))
const nextDiketik = ref(false)
const nextField = computed({
  get: () => f.next,
  set: (v: string) => {
    f.next = v
    nextDiketik.value = true
  },
})
watch(nextBawaan, (v) => {
  if (!nextDiketik.value) f.next = v
})
const bantuanNext = computed(() => {
  if (tutup.value) return `${tahapAkhir.value} menutup peluang ini, jadi tidak ada jadwal follow up berikutnya.`
  if (f.target === UMUM) return 'Kosongkan kalau klien tidak perlu dihubungi lagi. Kalau diisi, klien muncul di Jadwal follow up pada tanggal itu.'
  return `Otomatis +${+st.value.settings.fuNextDays || 3} hari (atur di Pengaturan). Peluang yang masih terbuka selalu punya jadwal berikutnya.`
})

watch(open, (o) => {
  if (!o) return
  const s = props.saran
  Object.assign(f, {
    // An annual offer is a new opportunity even while another one is open.
    target: props.eventId || (s ? BARU : terbuka.value[0]?.id || (props.umum ? UMUM : BARU)),
    // The event's own day: an annual offer brings its expected day, otherwise marketing asks the client.
    nama: s?.nama ?? '', jenis: s?.jenis && daftarJenis.value.includes(s.jenis) ? s.jenis : JENIS_EVENT_MKT[0], tanggal: s?.tanggal || '',
    action: AKSI_FU_MKT[0], hasil: Object.keys(HASIL_FU_MKT)[0], note: '', jenisLain: '',
  })
  // After the target is set: the offered date depends on it.
  nextDiketik.value = false
  f.next = nextBawaan.value
}, { immediate: true })

/** 'YYYY-MM-DDTHH:mm' in local time. */
function sekarangLokal() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

async function simpan() {
  const c = client.value
  const me = saya.value?.user
  if (!c || !me) return
  if (f.target === BARU && !f.nama.trim()) return toast.add({ title: 'Nama event wajib', description: 'Isi nama peluang/event baru dulu.', color: 'error' })
  const hari = hariIni()
  const note = f.note.trim()
  const fuNext = tglFuBerikut(hari, +st.value.settings.fuNextDays)
  let ingat = ''
  let ditahan = ''
  let judulToast = ''
  sibuk.value = true
  // A new type joins the list and the event carries it; without that right it stays typed under "Lainnya".
  const jenisKetik = f.target === BARU && f.jenis === 'Lainnya' ? f.jenisLain.trim() : ''
  const terdaftar = jenisKetik ? await tambahPilihan('jenis', jenisKetik) : ''
  const jenis = terdaftar || f.jenis
  const jenisLain = terdaftar ? '' : jenisKetik
  const ok = await mktSimpan(async () => {
    let ev: EventMkt | null = null
    if (f.target === BARU) {
      const nama = f.nama.trim()
      const draf: Partial<EventMkt> = {
        clientId: c.id, nama, jenis, tanggal: f.tanggal, status: 'Lead', pipeCol: 'Lead', mktPIC: c.mktPIC || me.id,
        pax: 0, invoiceSent: false, createdAt: hari, detail: { jenis, jenisLain, tanggal: f.tanggal }, payments: [], tasks: {},
      }
      ev = (await buatMkt<EventMkt>('events', draf)).data
      const evBaru = ev
      await logDenganCobaLagi(() => logMkt('event', evBaru.id, 'Peluang baru dibuat (dari Follow Up)', nama))
    }
    else if (f.target !== UMUM) {
      ev = st.value.events.find(e => e.id === f.target) ?? null
    }
    // Decided from the event as stored, not from the sheet: the same rule the board keeps.
    const { ke, tolak } = tahapDariHasilMkt(ev, f.hasil)
    const status = ke ?? ev?.status ?? ''
    const selesai = !!ev && TAHAP_TUTUP_MKT.includes(status)
    // The date that is actually kept: none once closed, the client's own for an after-sales note
    // (empty = not again), and never empty while an opportunity is still open.
    const next = !ev ? f.next : selesai ? '' : (f.next || fuNext)
    await buatMkt<FollowupMkt>('followups', { clientId: c.id, eventId: ev?.id ?? '', by: me.id, action: f.action, hasil: f.hasil, note, at: sekarangLokal(), next })
    const klienUbah: Partial<ClientMkt> = ev
      ? { lastContact: hari, ...(selesai ? tutupJadwalKlienMkt(c, status, hari) : null) }
      : { lastContact: hari, nextFU: next }
    await tambalMkt<ClientMkt>('clients', c.id, klienUbah, c.updatedAt)
    if (ev) {
      const ubah: Partial<EventMkt> = {}
      if (ke) {
        ingat = ingatTahapMkt(ev, ke)
        ubah.status = ke
        ubah.pipeCol = ke
        await logDenganCobaLagi(() => logMkt('event', ev.id, `Follow up: ${f.action}`, `${f.hasil} · ${ev.status} → ${ke}${note ? ` · ${note}` : ''}`))
      }
      else {
        ditahan = tolak
        const tetap = tolak ? ` · tahap tetap ${ev.status}, Surat Penawaran belum disetujui` : ''
        await logDenganCobaLagi(() => logMkt('event', ev.id, `Follow up: ${f.action}`, f.hasil + tetap + (note ? ` · ${note}` : '')))
      }
      ubah.nextFU = next
      await tambalMkt<EventMkt>('events', ev.id, ubah, ev.updatedAt)
      judulToast = `${ev.nama} → ${f.hasil}`
    }
    else {
      await logDenganCobaLagi(() => logMkt('client', c.id, `Follow up umum: ${f.action}`, f.hasil + (note ? ` · ${note}` : '')))
      judulToast = `${c.nama} → ${f.hasil}`
    }
  })
  sibuk.value = false
  if (!ok) return
  open.value = false
  toast.add({ title: 'Follow up dicatat', description: judulToast, color: 'success' })
  if (ditahan) setTimeout(() => toast.add({ title: 'Tahapnya tidak berubah', description: ditahan, color: 'warning' }), 700)
  if (ingat) setTimeout(() => toast.add({ title: 'Data dasar belum lengkap', description: ingat, color: 'warning' }), 700)
  if (!props.tetap) router.push('/marketing/pipeline')
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    title="Catat Follow Up"
    :description="client?.nama"
    lebar="sedang"
  >
    <details
      v-if="riwayat.length"
      class="mb-4"
    >
      <summary class="cursor-pointer text-sm font-semibold text-muted">
        Riwayat follow up sebelumnya ({{ riwayat.length }})
      </summary>
      <ul class="mt-2 max-h-56 divide-y divide-default overflow-auto">
        <li
          v-for="x in riwayat"
          :key="x.id"
          class="py-2 text-xs"
        >
          <p class="text-muted">
            {{ String(x.at).replace('T', ' ') }} · {{ namaUser(x.by) }} · {{ namaEvent(x.eventId) || 'Umum / after-sales' }}
          </p>
          <p><b>{{ x.action }}</b> → {{ x.hasil }}</p>
          <p
            v-if="x.note"
            class="text-muted"
          >
            {{ x.note }}
          </p>
        </li>
      </ul>
    </details>

    <div class="grid gap-4 sm:grid-cols-2">
      <UFormField
        label="Follow up ini untuk"
        required
        help="Hasil follow up akan menggerakkan tahap event yang dipilih di Pipeline."
        class="sm:col-span-2"
      >
        <USelect
          v-model="f.target"
          :items="opsiTarget"
          class="w-full"
        />
      </UFormField>
      <template v-if="f.target === BARU">
        <UFormField
          label="Nama Event"
          required
        >
          <UInput
            v-model="f.nama"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Jenis Event">
          <USelect
            v-model="f.jenis"
            :items="opsiJenis"
            class="w-full"
          />
          <template v-if="f.jenis === 'Lainnya'">
            <UInput
              v-model="f.jenisLain"
              placeholder="Contoh: Akikah, Arisan"
              aria-label="Nama jenis event baru"
              class="mt-2 w-full"
            />
            <p
              v-if="bisaTambah && f.jenisLain.trim() && !diDaftar('jenis', f.jenisLain)"
              class="mt-1 text-xs text-muted"
            >
              Ditambahkan ke daftar jenis event saat disimpan.
            </p>
          </template>
        </UFormField>
        <UFormField
          label="Tanggal acara (perkiraan)"
          help="Kapan acaranya berlangsung, bukan tanggal follow up. Kosongkan kalau klien belum menentukan."
        >
          <AppTanggal
            v-model="f.tanggal"
            class="w-full"
          />
        </UFormField>
      </template>
      <UFormField label="Jenis Aktivitas">
        <USelect
          v-model="f.action"
          :items="AKSI_FU_MKT"
          class="w-full"
        />
      </UFormField>
      <UFormField label="Hasil">
        <USelect
          v-model="f.hasil"
          :items="Object.keys(HASIL_FU_MKT)"
          class="w-full"
        />
      </UFormField>
      <UAlert
        v-if="peringatanUmum"
        color="warning"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        title="Follow up umum tidak mengubah Pipeline"
        :description="peringatanUmum"
        :actions="aksiUmum"
        class="sm:col-span-2"
      />
      <UAlert
        v-if="gerak.tolak"
        color="warning"
        variant="subtle"
        icon="i-lucide-file-clock"
        :title="`Tahap tetap ${eventTarget?.status}`"
        :description="`${gerak.tolak} Follow up-nya tetap dicatat.`"
        class="sm:col-span-2"
      />
      <UFormField
        label="Catatan"
        class="sm:col-span-2"
      >
        <AppCatatan
          v-model="f.note"
          placeholder="Ringkasan hasil follow up..."
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Jadwalkan Follow Up Berikutnya"
        :help="bantuanNext"
        class="sm:col-span-2"
      >
        <AppTanggal
          v-model="nextField"
          :disabled="tutup"
          class="w-full"
        />
      </UFormField>
    </div>
    <template #footer>
      <UButton
        label="Simpan Follow Up"
        :loading="sibuk"
        @click="simpan"
      />
      <UButton
        label="Batal"
        color="neutral"
        variant="outline"
        @click="open = false"
      />
    </template>
  </ResponsiveSheet>
</template>
