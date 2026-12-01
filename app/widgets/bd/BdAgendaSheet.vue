<!--
  Agenda form (old `agendaModal`, deploy/bd/index.html:6161-6197). The data field
  is `date`; the SQL column is `tanggal` — the API keeps the app's own field name.

  Peserta may come from the whole Tim, not just BD crew: outsiders are stored
  as `o:<officeUserId>` with their name snapshotted in `pesertaNama`, never as
  DB people rows — so they are invited as guests and cannot answer (see
  `bisaJawab`). RSVP answers ride in `resp`; an empty map reads back as `[]`
  from PHP, so both the read (`normState`) and this form normalize defensively.

  Inviting is per-division AND per-person: a division button toggles every
  matched person at once, but only the person ids are stored. A division with
  nobody in the roster is drawn disabled with its reason, never hidden.
-->
<script setup lang="ts">
import type { BdAgenda, BdPerson, WaGrupBd } from '~/composables/useBd'
import { getWaGrupBd, listBd, nomorWa } from '~/composables/useBd'
import { bdSimpan, buatBd, hapusBd, tambalBd, ubahBd, versiBaris } from '~/composables/useBd'
import { isAdminOf } from '~/composables/useMe'
import { useRoster } from '~/composables/useRoster'
import {
  AGENDA_TIPE, RSVP_OPSI, TIM_UNDANG, timUndangDariKet, agBisaUbah, alasanTakBisaJawab, bisaJawab, calonUndang, divisiBawaan,
  idOrangLuar, inisial, jamAgendaBerubah, namaPeserta, normResp, officeIdDari, opsiDivisi, rentangJamSah, ringkasRsvp, todayISO,
  type RsvpNilai,
} from '~/utils/bd-rumus'
import BdKonfirmasi from '~/widgets/bd/BdKonfirmasi.vue'

const props = defineProps<{
  agenda?: BdAgenda | null
  people: BdPerson[]
  aku?: BdPerson | null
  /** Prefill for a fresh agenda drawn on the hour grid (date + start/end). */
  awal?: { date?: string, start?: string, end?: string } | null
}>()
const open = defineModel<boolean>('open', { default: false })
const toast = useToast()
const me = useMe()
const { data: roster } = useRoster()

/**
 * Only the organiser, a module admin, or (for team agendas) anyone may edit.
 * Everyone else gets the detail + their own answer — never a dead form.
 */
const bolehUbah = computed(() => agBisaUbah(props.agenda, props.aku?.id, isAdminOf(me.value, 'bd')))

/** Division choices: crew-used divisions first, then every Office Tim.
 * The edited row's own div is unioned in, so a stored legacy division never
 * drops out of the select even when no crew carries it any more. */
const opsiDiv = computed(() => opsiDivisi([...props.people, { div: props.agenda?.div }]))

const f = reactive({
  title: '',
  date: todayISO(),
  start: '',
  end: '',
  type: 'Meeting',
  div: '',
  lokasi: '',
  ket: '',
  peserta: [] as string[],
  pesertaNama: {} as Record<string, string>,
  resp: {} as Record<string, RsvpNilai>,
  waGrup: [] as string[],
  waPersonal: 'sisa' as 'semua' | 'sisa' | 'tidak',
  ulang: 'tidak' as 'tidak' | 'harian' | 'mingguan' | '2mingguan' | 'bulanan',
  ulangSampai: '',
})

// ---- recurring: one row per date (owner request, Nov 2026), so the calendar,
// RSVP, reminders and WhatsApp treat every date like a normal agenda.
const ULANG_OPSI = [
  { value: 'tidak', label: 'Tidak berulang' },
  { value: 'harian', label: 'Setiap hari' },
  { value: 'mingguan', label: 'Setiap minggu' },
  { value: '2mingguan', label: 'Setiap 2 minggu' },
  { value: 'bulanan', label: 'Setiap bulan (tanggal sama)' },
]
const MAKS_ULANG = 60
function tambahTgl(iso: string, pola: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  if (pola === 'harian') d.setUTCDate(d.getUTCDate() + n)
  else if (pola === 'mingguan') d.setUTCDate(d.getUTCDate() + 7 * n)
  else if (pola === '2mingguan') d.setUTCDate(d.getUTCDate() + 14 * n)
  else {
    const hari = d.getUTCDate()
    d.setUTCDate(1)
    d.setUTCMonth(d.getUTCMonth() + n)
    const akhir = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
    d.setUTCDate(Math.min(hari, akhir))
  }
  return d.toISOString().slice(0, 10)
}
/** Every date of the series, the first included, capped at MAKS_ULANG. */
const tanggalSeri = computed(() => {
  if (f.ulang === 'tidak' || !f.date || !f.ulangSampai || f.ulangSampai < f.date) return [f.date]
  const out: string[] = []
  for (let i = 0; i < MAKS_ULANG; i++) {
    const t = tambahTgl(f.date, f.ulang, i)
    if (t > f.ulangSampai) break
    out.push(t)
  }
  return out
})

// ---- WhatsApp: groups ticked by hand; members read from WhatsApp, so a
// peserta is only tagged in a group they are really in (owner request).
const waDaftar = ref<WaGrupBd[]>([])
const waGalat = ref('')
const waMuat = ref(false)
async function muatWa(segar = false) {
  waMuat.value = true
  waGalat.value = ''
  try {
    waDaftar.value = (await getWaGrupBd(segar)).data ?? []
  }
  catch (e) {
    waGalat.value = apiErrorMessage(e)
  }
  finally {
    waMuat.value = false
  }
}
/** Phone of a stored peserta id, from their Office user. */
function hpPeserta(id: string): string {
  const uid = idOrangLuar(id) ? officeIdDari(id) : props.people.find(p => p.id === id)?.officeUserId
  const kru = props.people.find(p => p.id === id)
  const u = (roster.value ?? []).find(r => (uid && String(r.id) === String(uid)) || (kru && namaRendah(r.name) === namaRendah(kru.name)))
  return nomorWa(u?.noHp)
}
const waPilihan = computed(() => waDaftar.value.filter(g => g.tampil || f.waGrup.includes(g.jid)))
/** Per ticked group: which peserta get tagged there. */
const waRencana = computed(() => waDaftar.value.filter(g => f.waGrup.includes(g.jid)).map(g => ({
  ...g,
  tag: f.peserta.filter(id => hpPeserta(id) && g.anggota.includes(hpPeserta(id))),
})))
const waTanpaHp = computed(() => f.peserta.filter(id => !hpPeserta(id)))
/** Peserta with a phone who are in none of the ticked groups. */
const waLuarGrup = computed(() => f.peserta.filter(id => hpPeserta(id) && !waRencana.value.some(g => g.tag.includes(id))))
/** Groups (shown or hidden) a peserta is in — the hint for whom to add. */
const grupDari = (id: string) => waDaftar.value.filter(g => g.anggota.includes(hpPeserta(id))).map(g => g.nama)
function waToggle(jid: string) {
  f.waGrup = f.waGrup.includes(jid) ? f.waGrup.filter(x => x !== jid) : [...f.waGrup, jid]
}
const hapusMau = ref(false)

/** Invite buttons: every Office team plus Office staff, each with its candidates. */
const undang = computed(() => TIM_UNDANG.map(t => ({
  ...t,
  calon: calonUndang(t.label, props.people, roster.value ?? []),
})))
const diundangSemua = (label: string) => {
  const calon = undang.value.find(u => u.label === label)?.calon ?? []
  return calon.length > 0 && calon.every(c => f.peserta.includes(c.id))
}
/** A division button toggles its people, but only person ids are stored. */
function undangToggle(label: string) {
  const calon = undang.value.find(u => u.label === label)?.calon ?? []
  if (!calon.length) return
  if (diundangSemua(label)) {
    const ids = new Set(calon.map(c => c.id))
    f.peserta = f.peserta.filter(id => !ids.has(id))
    buangSisa([...ids])
  }
  else {
    for (const c of calon) {
      if (!f.peserta.includes(c.id)) f.peserta.push(c.id)
      if (c.luar && !String(f.pesertaNama[c.id] || '').trim()) f.pesertaNama[c.id] = c.nama
    }
  }
}

const namaRendah = (s: unknown) => String(s || '').trim().toLowerCase()
// ---- People come from the Office users (owner request, Nov 2026): the BD
// crew list was kept by hand and fell behind. A user who is BD crew is stored
// by crew id (so they can answer); anyone else as a guest `o:<officeUserId>`.
const kruDariUser = (uid: string, nama: string) => props.people.find(p =>
  (p.officeUserId && String(p.officeUserId) === String(uid)) || namaRendah(p.name) === namaRendah(nama))
const idPesertaUser = (r: { id: string, name: string }) => kruDariUser(r.id, r.name)?.id ?? `o:${r.id}`
/** The Tim(s) of a stored peserta id, from their Office user's keterangan. */
function timPeserta(id: string): string[] {
  const uid = idOrangLuar(id)
    ? officeIdDari(id)
    : props.people.find(p => p.id === id)?.officeUserId
  const kru = props.people.find(p => p.id === id)
  const u = (roster.value ?? []).find(r => (uid && String(r.id) === String(uid)) || (kru && namaRendah(r.name) === namaRendah(kru.name)))
  return timUndangDariKet(u?.keterangan)
}
const cariOrang = ref('')
/** Every active Office user not invited yet, with their Tim, filtered by name or Tim. */
const orangBelum = computed(() => {
  const q = namaRendah(cariOrang.value)
  return (roster.value ?? [])
    .filter(r => r.active !== false)
    .map(r => ({ id: idPesertaUser(r), uid: r.id, nama: r.name, tim: timUndangDariKet(r.keterangan) }))
    .filter(o => !f.peserta.includes(o.id))
    .filter(o => !q || namaRendah(o.nama).includes(q) || o.tim.some(t => namaRendah(t).includes(q)))
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'))
})
function tambahOrang(o: { id: string, nama: string }) {
  if (!f.peserta.includes(o.id)) f.peserta.push(o.id)
  if (o.id.startsWith('o:')) f.pesertaNama[o.id] = o.nama
}
/** "Marketing 3 · Kitchen 2": which groups the invited people belong to. */
const ringkasGrup = computed(() => {
  const n: Record<string, number> = {}
  for (const id of f.peserta) {
    const t = timPeserta(id)
    for (const g of (t.length ? t : ['Tanpa Tim'])) n[g] = (n[g] ?? 0) + 1
  }
  return Object.entries(n).sort((a, b) => b[1] - a[1])
})

function buangPeserta(id: string) {
  f.peserta = f.peserta.filter(x => x !== id)
  buangSisa([id])
}
/**
 * Drop the traces of removed peserta — answers AND name snapshots — so a
 * re-invite starts clean instead of resurrecting stale RSVP answers.
 */
function buangSisa(ids: string[]) {
  if (ids.some(id => f.resp[id])) {
    const next = { ...f.resp }
    for (const id of ids) Reflect.deleteProperty(next, id)
    f.resp = next
  }
  if (ids.some(id => id in f.pesertaNama)) {
    const next = { ...f.pesertaNama }
    for (const id of ids) Reflect.deleteProperty(next, id)
    f.pesertaNama = next
  }
}
/** Record one RSVP answer; clicking the same answer again clears it. Outsiders and revoked crew cannot answer. */
function jawab(id: string, v: RsvpNilai) {
  if (!bisaJawab(props.people, id)) return
  const next = { ...f.resp }
  if (next[id] === v) Reflect.deleteProperty(next, id)
  else next[id] = v
  f.resp = next
}
const ringkas = computed(() => ringkasRsvp(f.resp))

watch(open, (o) => {
  if (!o) return
  const e = props.agenda
  if (e) {
    f.title = e.title
    f.date = e.date || todayISO()
    f.start = e.start || ''
    f.end = e.end || ''
    f.type = e.type || 'Meeting'
    f.div = e.div || opsiDiv.value[0]!
    f.lokasi = e.lokasi || ''
    f.ket = e.ket || ''
    f.peserta = Array.isArray(e.peserta) ? [...e.peserta] : []
    f.pesertaNama = e.pesertaNama && typeof e.pesertaNama === 'object' ? { ...e.pesertaNama } : {}
    f.resp = normResp(e.resp)
    f.waGrup = Array.isArray(e.wa?.grup) ? [...e.wa.grup] : []
    f.waPersonal = e.wa?.personal ?? 'tidak'
  }
  else {
    const aku = props.aku
    f.title = ''
    f.date = props.awal?.date || todayISO()
    f.start = props.awal?.start || ''
    f.end = props.awal?.end || ''
    f.type = 'Meeting'
    f.div = divisiBawaan(aku?.div, opsiDiv.value)
    f.lokasi = ''
    f.ket = ''
    f.peserta = []
    f.pesertaNama = {}
    f.resp = {}
    f.waGrup = []
    f.waPersonal = 'sisa'
  }
  f.ulang = 'tidak'
  f.ulangSampai = ''
  if (!waDaftar.value.length) muatWa()
})

async function simpan() {
  // Without edit rights the only thing saved is my own answer (see below).
  if (!bolehUbah.value) {
    await simpanJawabanSendiri()
    return
  }
  if (!f.title.trim()) {
    toast.add({ title: 'Judul agenda wajib diisi.', color: 'error' })
    return
  }
  if (!f.date) {
    toast.add({ title: 'Tanggal agenda wajib diisi.', color: 'error' })
    return
  }
  if (f.start && !f.end) {
    toast.add({ title: 'Jam selesai butuh jam mulai.', color: 'error' })
    return
  }
  if (!rentangJamSah(f.start, f.end)) {
    toast.add({ title: 'Jam selesai harus sesudah jam mulai.', color: 'error' })
    return
  }
  // The organiser never invites themselves.
  const milik = props.aku?.id
  const peserta = f.peserta.filter(id => id && id !== milik)
  const body: Partial<BdAgenda> = {
    title: f.title.trim(),
    date: f.date,
    start: f.start || '',
    end: f.start ? f.end || '' : '',
    type: f.type,
    div: f.div,
    lokasi: f.lokasi.trim(),
    ket: f.ket.trim(),
    peserta,
    pesertaNama: { ...f.pesertaNama },
    resp: { ...f.resp },
    wa: { grup: [...f.waGrup], personal: f.waPersonal },
  }
  const lama = props.agenda
  const ok = lama
    ? await bdSimpan(() => {
      // A moved schedule drops every answer: "hadir" for 10:00 is not
      // "hadir" for 14:00. Invitees are stamped again and asked anew.
        const geser = jamAgendaBerubah(lama, body as BdAgenda)
        const undang = { ...(lama.undang || {}) }
        const resp = { ...f.resp }
        const now = Date.now()
        for (const p of peserta) {
          if (!(p in undang)) undang[p] = { at: now }
          else if (geser) {
            undang[p] = { at: now, ubah: 1 }
            Reflect.deleteProperty(resp, p)
          }
        }
        return ubahBd<BdAgenda>('agenda', lama.id, { ...body, id: lama.id, owner: lama.owner || '', resp, undang }, versiBaris(lama))
      }, geserPesan(lama, body as BdAgenda))
    : await bdSimpan(() => {
        const now = Date.now()
        const undang: Record<string, { at: number }> = {}
        for (const p of peserta) undang[p] = { at: now }
        const tgl = tanggalSeri.value
        if (tgl.length <= 1) return buatBd<BdAgenda>('agenda', { ...body, owner: milik || '', undang, resp: {} })
        const seriId = `s${now.toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`
        const seriPola = `${ULANG_OPSI.find(o => o.value === f.ulang)?.label} s/d ${f.ulangSampai}`
        return (async () => {
          let akhir
          for (const [i, t] of tgl.entries()) {
            akhir = await buatBd<BdAgenda>('agenda', { ...body, date: t, owner: milik || '', undang, resp: {}, seriId, seriKe: i, seriPola })
          }
          return akhir!
        })()
      }, (tanggalSeri.value.length > 1 ? `${tanggalSeri.value.length} agenda berulang ditambahkan` : 'Agenda ditambahkan') + (peserta.length ? ` · ${peserta.length} peserta diundang` : ''))
  if (ok) open.value = false
}

/** Save toast: a moved schedule says the invitees are asked again. */
function geserPesan(lama: BdAgenda, baru: Partial<BdAgenda>): string {
  return jamAgendaBerubah(lama, baru as BdAgenda)
    ? 'Agenda diperbarui — jadwal berubah, peserta diminta menjawab ulang'
    : 'Agenda diperbarui'
}

/** Am I an invitee who may answer this agenda, but not edit it? */
const bisaKirimJawaban = computed(() => {
  const idku = props.aku?.id
  const e = props.agenda
  return !!e && !bolehUbah.value && !!idku && bisaJawab(props.people, idku)
    && Array.isArray(e.peserta) && e.peserta.includes(idku)
})

/**
 * An invitee's own answer, saved alone: a PATCH carrying ONLY my key merged
 * onto the live row, so another invitee's concurrent answer survives. The
 * membership check lives here, not just on the button — an invitee may never
 * write anyone else's key. The version guard reloads on conflict; an
 * unchanged answer just closes.
 */
async function simpanJawabanSendiri() {
  const idku = props.aku?.id
  const e = props.agenda
  if (!idku || !e || !bisaJawab(props.people, idku) || !(e.peserta || []).includes(idku)) {
    open.value = false
    return
  }
  const jawabanku = f.resp[idku]
  if (jawabanku === (e.resp || {})[idku]) {
    open.value = false
    return
  }
  const next = { ...(e.resp || {}) }
  if (jawabanku) next[idku] = jawabanku
  else Reflect.deleteProperty(next, idku)
  const ok = await bdSimpan(() => tambalBd<BdAgenda>('agenda', e.id, { resp: next }, versiBaris(e)), 'Jawaban terkirim')
  if (ok) open.value = false
}

async function hapus() {
  const lama = props.agenda
  if (!lama) return
  hapusMau.value = false
  const ok = await bdSimpan(() => hapusBd('agenda', lama.id, versiBaris(lama)), 'Agenda dihapus')
  if (ok) open.value = false
}
/** Delete this date and every later date of the same series. */
const hapusSeriMau = ref(false)
async function hapusSeri() {
  const lama = props.agenda
  if (!lama?.seriId) return
  hapusSeriMau.value = false
  const ok = await bdSimpan(async () => {
    const semua = (await listBd<BdAgenda>('agenda')).data ?? []
    const kena = semua.filter(e => e.seriId === lama.seriId && e.date >= lama.date)
    let akhir
    for (const e of kena) akhir = await hapusBd('agenda', e.id, versiBaris(e))
    return akhir!
  }, 'Agenda berulang dihapus (tanggal ini dan sesudahnya)')
  if (ok) open.value = false
}
</script>

<template>
  <ResponsiveSheet
    v-model:open="open"
    :title="agenda ? (bolehUbah ? 'Edit agenda' : 'Detail agenda') : 'Agenda baru'"
    description="Agenda internal tim BD."
    lebar
  >
    <p
      v-if="agenda && !bolehUbah"
      class="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-muted"
    >
      Hanya penyelenggara yang bisa mengubah agenda ini. Kamu tetap bisa menjawab undangan di bawah.
    </p>
    <div class="grid grid-cols-1 gap-4">
      <p
        v-if="agenda"
        class="text-xs text-muted"
      >
        Penyelenggara: <b class="text-highlighted">{{ agenda.owner ? (people.find(p => p.id === agenda!.owner)?.name || '—') : 'Agenda tim (tanpa undangan)' }}</b>
      </p>
      <UFormField label="Judul agenda">
        <UInput
          v-model="f.title"
          placeholder="mis. Meeting mingguan tim BD"
          class="w-full"
          :disabled="!bolehUbah"
        />
      </UFormField>
      <div class="grid gap-4 sm:grid-cols-3">
        <UFormField label="Tanggal">
          <AppTanggal
            v-model="f.date"
            class="w-full"
            :disabled="!bolehUbah"
          />
        </UFormField>
        <UFormField label="Mulai (kosong = sepanjang hari)">
          <AppJam
            v-model="f.start"
            class="w-full"
            :disabled="!bolehUbah"
          />
        </UFormField>
        <UFormField label="Selesai">
          <AppJam
            v-model="f.end"
            class="w-full"
            :disabled="!bolehUbah"
          />
        </UFormField>
      </div>
      <div class="grid gap-4 sm:grid-cols-3">
        <UFormField label="Jenis">
          <USelect
            v-model="f.type"
            :items="AGENDA_TIPE"
            class="w-full"
            :disabled="!bolehUbah"
          />
        </UFormField>
        <UFormField label="Divisi">
          <USelect
            v-model="f.div"
            :items="opsiDiv"
            class="w-full"
            :disabled="!bolehUbah"
          />
        </UFormField>
        <UFormField label="Lokasi / tautan">
          <UInput
            v-model="f.lokasi"
            placeholder="mis. Ruang meeting lt.2"
            class="w-full"
            :disabled="!bolehUbah"
          />
        </UFormField>
      </div>
      <div
        v-if="bolehUbah && !agenda"
        class="grid gap-3 sm:grid-cols-2"
      >
        <UFormField label="Ulangi">
          <USelect
            v-model="f.ulang"
            :items="ULANG_OPSI"
            class="w-full"
          />
        </UFormField>
        <UFormField
          v-if="f.ulang !== 'tidak'"
          label="Sampai tanggal"
          :hint="tanggalSeri.length > 1 ? `${tanggalSeri.length} agenda${tanggalSeri.length >= MAKS_ULANG ? ' (maks)' : ''}` : ''"
        >
          <AppTanggal
            v-model="f.ulangSampai"
            :min="f.date"
          />
        </UFormField>
      </div>
      <p
        v-if="agenda?.seriId"
        class="rounded-lg bg-muted px-3 py-2 text-xs text-muted"
      >
        Bagian dari agenda berulang ({{ agenda.seriPola || 'berulang' }}). Mengubah di sini hanya mengubah tanggal ini.
      </p>
      <UFormField
        v-if="bolehUbah || f.ket"
        label="Catatan"
      >
        <UTextarea
          v-model="f.ket"
          placeholder="Agenda rapat, yang perlu disiapkan…"
          class="w-full"
          :disabled="!bolehUbah"
        />
      </UFormField>
      <div v-if="bolehUbah">
        <p class="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">
          Undang per divisi
        </p>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="u in undang"
            :key="u.key"
            type="button"
            :disabled="!u.calon.length"
            :title="u.calon.length
              ? (diundangSemua(u.label) ? `Batalkan undangan ${u.label} (${u.calon.length} orang)` : `Undang seluruh ${u.label} (${u.calon.length} orang)`)
              : `${u.label}: belum ada kru Tim ini di roster — tombol mati, bukan hilang`"
            class="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors"
            :class="[
              !u.calon.length
                ? 'cursor-not-allowed border-default bg-muted text-dimmed opacity-60'
                : diundangSemua(u.label)
                  ? 'border-yellow-deep bg-yellow-light text-highlighted'
                  : 'border-default bg-default text-muted hover:border-accented',
            ]"
            @click="undangToggle(u.label)"
          >
            <UIcon
              :name="diundangSemua(u.label) ? 'i-lucide-check' : 'i-lucide-plus'"
              class="size-3.5"
            />
            {{ u.label }} · {{ u.calon.length }}
          </button>
        </div>
        <p class="mt-1 text-[11px] text-dimmed">
          Divisi 0 kru tampil mati dengan alasan — yang tersimpan tetap per orang di bawah.
        </p>
      </div>
      <div>
        <p class="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">
          Peserta{{ f.peserta.length ? ` · ${f.peserta.length} orang` : '' }}{{ ringkas ? ` · ${ringkas}` : '' }}
        </p>
        <div
          v-if="ringkasGrup.length"
          class="mb-2 flex flex-wrap gap-1.5 text-[11px]"
        >
          <span
            v-for="[g, n] in ringkasGrup"
            :key="g"
            class="rounded-full bg-muted px-2 py-0.5 font-semibold text-muted"
          >{{ g }} {{ n }}</span>
        </div>
        <div
          v-if="f.peserta.length"
          class="flex flex-wrap gap-1.5"
        >
          <span
            v-for="id in f.peserta"
            :key="id"
            class="inline-flex items-center gap-1.5 rounded-full border border-yellow-deep bg-yellow-light py-1 pl-2.5 pr-1.5 text-xs font-semibold text-highlighted"
            :title="idOrangLuar(id) ? `Tamu dari Tim (Office ${officeIdDari(id)})` : (props.people.find(p => p.id === id)?.name || id)"
          >
            <span class="flex size-5 items-center justify-center rounded-full bg-yellow-light text-[10px] font-bold text-yellow-dark">
              {{ inisial(namaPeserta(props.people, f.pesertaNama, id)) }}
            </span>
            {{ namaPeserta(props.people, f.pesertaNama, id) }}
            <span
              v-if="timPeserta(id).length"
              class="text-[10px] font-normal text-muted"
            >· {{ timPeserta(id).join(', ') }}</span>
            <span
              v-else-if="props.people.find(p => p.id === id)?.tanpaAkses"
              class="text-[10px] font-bold uppercase text-error"
            >tanpa akses</span>
            <UButton
              v-if="bolehUbah"
              icon="i-lucide-x"
              color="neutral"
              variant="ghost"
              size="xs"
              :aria-label="`Batalkan undangan ${namaPeserta(props.people, f.pesertaNama, id)}`"
              @click="buangPeserta(id)"
            />
          </span>
        </div>
        <p
          v-else
          class="text-xs text-muted"
        >
          Belum ada peserta — undang per divisi di atas, atau tambah satu per satu di bawah.
        </p>
      </div>
      <div v-if="bolehUbah">
        <p class="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">
          Tambah orang satu per satu
        </p>
        <UInput
          v-model="cariOrang"
          icon="i-lucide-search"
          placeholder="Cari nama atau Tim — mis. Wandi, Kitchen…"
          size="sm"
          class="w-full"
        />
        <div class="mt-1.5 grid max-h-60 gap-1 overflow-y-auto">
          <button
            v-for="o in orangBelum"
            :key="o.id"
            type="button"
            class="flex items-center gap-2 rounded-lg border border-default px-2 py-1.5 text-left text-xs hover:border-accented"
            @click="tambahOrang(o)"
          >
            <span class="flex size-5 shrink-0 items-center justify-center rounded-full bg-yellow-light text-[10px] font-bold text-yellow-dark">
              {{ inisial(o.nama) }}
            </span>
            <span class="min-w-0 flex-1 truncate font-semibold text-highlighted">{{ o.nama }}</span>
            <span class="shrink-0 text-[10px] text-muted">{{ o.tim.length ? o.tim.join(', ') : 'Tanpa Tim' }}</span>
          </button>
          <p
            v-if="!orangBelum.length"
            class="text-[11px] text-dimmed"
          >
            {{ cariOrang.trim() ? 'Tidak ada nama atau Tim yang cocok.' : 'Semua orang sudah diundang.' }}
          </p>
        </div>
        <p class="mt-1 text-[11px] text-dimmed">
          Daftar ini dari user Office yang aktif. Tim tiap orang mengikuti kolom Tim di data user — atur di Office › Kelola Akses.
        </p>
      </div>
      <div v-if="bolehUbah">
        <div class="mb-2 flex items-center justify-between gap-2">
          <p class="text-[11px] font-bold uppercase tracking-wider text-muted">
            Kirim lewat WhatsApp
          </p>
          <UButton
            label="Perbarui anggota grup"
            icon="i-lucide-refresh-cw"
            size="xs"
            color="neutral"
            variant="ghost"
            :loading="waMuat"
            @click="muatWa(true)"
          />
        </div>
        <p
          v-if="waGalat"
          class="text-xs text-error"
        >
          {{ waGalat }}
        </p>
        <template v-else>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="g in waPilihan"
              :key="g.jid"
              type="button"
              class="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors"
              :class="f.waGrup.includes(g.jid) ? 'border-yellow-deep bg-yellow-light text-highlighted' : 'border-default bg-default text-muted hover:border-accented'"
              @click="waToggle(g.jid)"
            >
              <UIcon
                :name="f.waGrup.includes(g.jid) ? 'i-lucide-check' : 'i-lucide-plus'"
                class="size-3.5"
              />
              {{ g.nama }} · {{ g.anggota.length }}
            </button>
          </div>
          <div
            v-if="waRencana.length"
            class="mt-2 grid gap-1 text-xs"
          >
            <p
              v-for="g in waRencana"
              :key="g.jid"
              class="rounded-lg border border-default px-2 py-1.5"
            >
              <b class="text-highlighted">{{ g.nama }}</b>
              <span class="text-muted"> → {{ g.tag.length ? 'tag ' + g.tag.map(id => namaPeserta(props.people, f.pesertaNama, id)).join(', ') : 'tidak ada peserta di grup ini (pesan tanpa tag)' }}</span>
            </p>
          </div>
          <p
            v-for="id in (f.waGrup.length ? waLuarGrup : [])"
            :key="id"
            class="mt-1 text-xs text-warning"
          >
            ⚠ {{ namaPeserta(props.people, f.pesertaNama, id) }} tidak ada di grup yang dipilih{{ grupDari(id).length ? ` — ada di: ${grupDari(id).join(', ')}` : '' }}.
          </p>
          <p
            v-for="id in waTanpaHp"
            :key="id"
            class="mt-1 text-xs text-error"
          >
            {{ namaPeserta(props.people, f.pesertaNama, id) }}: No. HP kosong — tidak bisa dikirim WhatsApp.
          </p>
          <UFormField
            label="Pesan pribadi"
            class="mt-2"
          >
            <USelect
              v-model="f.waPersonal"
              :items="[
                { value: 'sisa', label: 'Hanya ke peserta yang tidak ada di grup terpilih' },
                { value: 'semua', label: 'Ke semua peserta' },
                { value: 'tidak', label: 'Tidak' },
              ]"
              class="w-full"
            />
          </UFormField>
          <p class="mt-1 text-[11px] text-dimmed">
            Dikirim saat agenda disimpan{{ f.type === 'Reminder' ? ', lalu H-1 09.00, hari H 07.00, dan 30 menit sebelum mulai' : '' }}. Di grup hanya peserta yang benar-benar anggota grup itu yang di-tag.
          </p>
        </template>
      </div>
      <p
        v-if="f.type === 'Reminder'"
        class="rounded-xl border border-default bg-muted p-3 text-xs text-muted"
      >
        <b>Reminder</b> tidak butuh jawaban hadir/tidak. Peserta mendapat notifikasi di HP
        <b>H-1 jam 09.00</b>, <b>hari H jam 07.00</b>, dan <b>30 menit sebelum mulai</b> (bila jam mulai diisi).
      </p>
      <div v-else>
        <p class="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">
          RSVP{{ ringkas ? ` · ${ringkas}` : '' }}
        </p>
        <div
          v-if="f.peserta.length"
          class="grid grid-cols-1 gap-1"
        >
          <div
            v-for="id in f.peserta"
            :key="id"
            class="flex flex-wrap items-center gap-2 rounded-lg border border-default px-2 py-1.5"
            :title="bisaJawab(props.people, id) ? '' : alasanTakBisaJawab(id)"
          >
            <span class="min-w-0 flex-1 truncate text-xs font-semibold text-highlighted">
              {{ namaPeserta(props.people, f.pesertaNama, id) }}
              <span
                v-if="idOrangLuar(id)"
                class="font-normal text-dimmed"
              >· tamu</span>
            </span>
            <div
              v-if="bisaJawab(props.people, id)"
              class="flex gap-1"
            >
              <button
                v-for="o in RSVP_OPSI"
                :key="o.value"
                type="button"
                :aria-pressed="f.resp[id] === o.value"
                :disabled="!bolehUbah && id !== props.aku?.id"
                :title="`${o.label} — ${namaPeserta(props.people, f.pesertaNama, id)}`"
                class="rounded-full border px-2 py-0.5 text-[11px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                :class="f.resp[id] === o.value
                  ? o.value === 'hadir' ? 'border-success bg-success text-white'
                    : o.value === 'mungkin' ? 'border-yellow-deep bg-yellow-light text-highlighted'
                      : 'border-error bg-error text-white'
                  : 'border-default bg-default text-muted hover:border-accented'"
                @click="jawab(id, o.value)"
              >
                {{ o.label }}
              </button>
            </div>
            <span
              v-else
              class="text-[11px] text-dimmed"
            >{{ alasanTakBisaJawab(id) }}</span>
          </div>
        </div>
        <p
          v-else
          class="text-xs text-muted"
        >
          Undang peserta dulu — jawabannya menempel di sini dan tersimpan.
        </p>
      </div>
      <p class="rounded-xl border border-default bg-muted p-3 text-xs text-muted">
        Agenda di sini adalah agenda <b>internal tim BD</b>. Acara perusahaan (event klien, jadwal talent)
        tetap dikelola di modul Marketing dan Event — jadwal gabungannya dibaca di modul Radar.
        Agenda tanpa peserta adalah agenda <b>tim</b> — terlihat semua kru tanpa undangan.
        Mengubah tanggal atau jam membuat peserta diminta menjawab ulang.
      </p>
    </div>

    <template #footer>
      <UButton
        v-if="bolehUbah"
        label="Simpan"
        icon="i-lucide-check"
        loading-auto
        @click="simpan"
      />
      <UButton
        v-if="!bolehUbah && bisaKirimJawaban"
        label="Kirim jawaban"
        icon="i-lucide-check"
        loading-auto
        @click="simpan"
      />
      <UButton
        :label="bolehUbah ? 'Batal' : 'Tutup'"
        color="neutral"
        variant="outline"
        @click="open = false"
      />
      <UButton
        v-if="agenda?.seriId && bolehUbah"
        label="Hapus seri"
        icon="i-lucide-repeat"
        color="error"
        variant="ghost"
        @click="hapusSeriMau = true"
      />
      <UButton
        v-if="agenda && bolehUbah"
        label="Hapus"
        icon="i-lucide-trash-2"
        color="error"
        variant="soft"
        @click="hapusMau = true"
      />
    </template>
  </ResponsiveSheet>

  <BdKonfirmasi
    v-model:open="hapusMau"
    title="Hapus agenda ini?"
    @konfirmasi="hapus"
  />
  <BdKonfirmasi
    v-model:open="hapusSeriMau"
    title="Hapus agenda berulang ini mulai tanggal ini dan seterusnya?"
    @konfirmasi="hapusSeri"
  />
</template>
