// BD OS API calls + types — one Backend, everything mounted under /api/v1/bd.
//
// Field names are EXACTLY the ones stored in each row's `data` JSON, the same
// fields the old client wrote (laksamana-api/docs/api/bd.md "Envelope"). Nothing
// is renamed.
//
// Versioning (fondasi F1): a record's version IS its `updated_at` in ms (the API
// stamps it into `data.updatedAt` too). A list/state read carries no per-row
// `meta.version`, so use the row's `updatedAt`; a single read hands back
// `meta.version` + ETag. Every write sends it back as `If-Match`; without it the
// API answers 428, and a stale one 409 `version_conflict`.
//
//   try { await useBd().ubah('tasks', id, body, versi) }
//   catch (e) { if (!(await tanganiKonflik(e, refresh))) toast.add({ title: apiErrorMessage(e), color: 'error' }) }
//
// Not carried over on purpose (see docs/migrasi/bd.md, _pertanyaan.md):
// `ping`/`stats` (U3 — no screen uses them) and the legacy whole-state `saveAll`
// (T-25 → per-record CRUD).
import type { Versi } from '~/utils/versi'
import { ifMatch, tanganiKonflik, tulisBerVersi, versiDari } from '~/utils/versi'
import { TUNDA, buatLapisan, gantiBaris, type BarisLapis } from '~/utils/bd-lapis'
import { cariAku, cekBolehDone, deps, labelUlang, normalisasiStatus, normResp, pelaksana, penunggu, pesanTunggu, rantaiUlang, reviewers, segarkanProgress, selesai, urutanSisip } from '~/utils/bd-rumus'
import { isAdminOf, type Me } from '~/composables/useMe'
import { BATAS_TULIS_PARALEL, hitungBerhasilParalel, petaParalel } from '~/utils/paralel'
import type { RencanaPindah } from '~/utils/bd-pindah'
import { catatSimpan, kabarkanPerubahan, pasangTanda } from '~/composables/useBdTanda'
import { perubahanOrangLain } from '~/utils/bd-tanda'

/** API resource names (`docs/api/bd.md:40`). */
export type BdResource = 'people' | 'projects' | 'tasks' | 'routines' | 'coord-requests' | 'purchase-orders' | 'purchase-requests' | 'agenda'
/** Setting documents (`docs/api/bd.md:60-68`). */
export type BdSetting = 'focus' | 'approverSets' | 'promos' | 'tagWarna' | 'aksesHalaman' | 'waGrup'

/** One BD crew row. `ket/name/active/tanpaAkses` belong to the Office roster; `role/div/boss` are BD OS's. */
export interface BdPerson {
  id: string
  officeUserId?: string
  name: string
  ket?: string
  role: string
  div: string
  boss: string
  active: boolean
  /** Access revoked in Office: kept as a historical trace, never deleted. */
  tanpaAkses?: boolean
  createdAt?: number
  updatedAt?: number
}

export interface BdMilestone { t: string, date: string, done: boolean }

/** One sub-task, stored INSIDE its task (`subtasks`), never its own table. `d` is the optional sub-task deadline. */
export interface BdSubtask {
  id?: string
  t?: string
  done?: boolean
  d?: string
  /** The single crew member this sub-task is assigned to (empty = unassigned, never guessed). */
  p?: string
  /** Keterangan for this step (new in the Office, Nov 2026 — the old Panel has none). */
  note?: string
  /** Attachments: references to files on the server (`POST /bd/files`). */
  files?: BdLampiran[]
}

/** One sub-task attachment as `POST /bd/files` answered it. */
export interface BdLampiran {
  key: string
  name: string
  mime: string
  size: number
}

export interface BdProject {
  id: string
  businessGroup?: string
  businessGroupColor?: string
  name: string
  desc: string
  div: string
  type: string
  stage: string
  pics: string[]
  pic: string
  start: string
  end: string
  budget: number
  spent: number
  health: string
  milestones: BdMilestone[]
  createdAt?: number
  updatedAt?: number
}

export interface BdTask {
  id: string
  name: string
  desc: string
  div: string
  pics: string[]
  pic: string
  status: string
  priority: string
  type: string
  /** Optional start; plotted on the Timeline (VUE-11). Later than the deadline is refused. */
  start?: string
  deadline: string
  /** Optional deadline time ("HH:MM"), shown as info next to the due text — never an hour-grid (WS2b owns that). */
  jam?: string
  project: string | null
  important: boolean
  urgent: boolean
  progress: number
  /** Free-text tags, read by search (`tagsOf`). */
  tags?: string[]
  /** Sub-tasks (`subtasks [{id,t,done,d}]`), counted — never typed — into `progress`. */
  subtasks?: BdSubtask[]
  /** Ids of tasks that must be Done first. Only Done is held (`cekBolehDone`). */
  dependsOn?: string[]
  /** Daily Task: this task lives on the Daily board, never inside a project. */
  daily?: boolean
  /** Recurrence (`harian`|`kerja`|`mingguan`|`bulanan` + `bulanan_ke`|`bulanan_akhir`|`tahunan` + custom `k/…`); empty = one-off. */
  ulang?: string
  /** Guard: the Done task this recurrence was born from — reopening + Done again never twins. */
  ulangDari?: string
  /** Ended-series trace: the pattern parked here while `ulang` is empty. */
  ulangBerhenti?: { u: string, at: number, by: string }
  /** Missed dates of a self-rolling series (`gulirUlang`): still readable in Recurring. */
  terlewat?: { d: string, sub: string }[]
  /** Reviewers: crew ids asked to review (`reviewers [id kru]`, never the assignee). */
  reviewers?: string[]
  /** When the task entered Review — the "waiting for your review" notification
   *  stamp. Dropped when it leaves Review, so re-entering notifies again
   *  (LM Agenda 30 Okt 2026). Blob passthrough, never migrated. */
  reviewAt?: number
  /** The reviewer's verdict (`{s: 'ok'|'balik', by, at, catatan?}`). Blob passthrough. */
  reviewHasil?: { s: 'ok' | 'balik', by?: string, at?: number, catatan?: string }
  /** Who assigned whom (`{crewId: {by, at}}`), stamped when a NEW pic is added
   *  in the task form — the added person gets a notification. Self-assigns are
   *  never stamped. Blob passthrough, never migrated. */
  tugasOleh?: Record<string, { by: string, at: number }>
  /** Same as `tugasOleh`, for newly added reviewers. */
  reviewOleh?: Record<string, { by: string, at: number }>
  /** Drag marker: the column the card was dropped into + drag time (`dropBoard`). */
  pindahKe?: { st: string, at: number }
  /** Manual order key (ms scale, like createdAt). Missing = createdAt, so new tasks land at the bottom. */
  urutan?: number
  /** Stamped when the task becomes Done, dropped when reopened: a done deadline stops counting. */
  doneAt?: string
  createdAt?: number
  updatedAt?: number
  /** Server-written log (`buat`|`ubah`|`ulang`, `by` = name, `f` = changed fields); never sent back as truth. */
  log?: { at: number, by: string | null, aksi: string, f?: string[] }[]
}

export interface BdCoord {
  id: string
  title: string
  desc: string
  fromDiv: string
  toDiv: string
  /** Free text: the destination crew is not in the BD people table. */
  to: string
  by?: string
  status: string
  priority: string
  due: string
  project: string | null
  createdAt?: number
  updatedAt?: number
}

export interface BdRoutine {
  id: string
  name: string
  div: string
  pic: string
  freq: string
  time: string
  done: number
  total: number
  missed: number
  important: boolean
  urgent: boolean
  active: boolean
  createdAt?: number
  updatedAt?: number
}

export interface BdApproval { nama: string, at: string, oleh: string }

export interface BdPo {
  id: string
  item: string
  vendor: string
  amount: number
  qty: number
  unit: string
  needBy: string
  div: string
  /** Points back to the PR sheet; the item is never copied into the document. */
  prId: string | null
  pic: string
  by?: string
  /** Set when the row came from another module (Marketing) that has no BD crew id. */
  byName?: string
  /** Who typed it, when that differs from the requester. */
  input?: string
  at?: string
  status: string
  project: string | null
  note: string
  sumber?: string
  /** "Sudah diproses" marker, with its trace and the previous status. `null` clears it. */
  proses?: boolean
  prosesAt?: number | null
  prosesBy?: string | null
  statusSebelum?: string | null
  /** Filled by Purchasing / Finance; empty is NOT 0. */
  realisasi?: number | string | null
  createdAt?: number
  updatedAt?: number
}

export interface BdPr {
  id: string
  no: string
  nama: string
  dept: string
  tanggal: string
  weekStart: string
  status: string
  total: number
  approvals: Record<string, BdApproval>
  catatan: string
  setId?: string
  createdAt?: number
  updatedAt?: number
}

export interface BdAgenda {
  id: string
  title: string
  /** The OLD data field is `date`, the SQL column is `tanggal` (`:136`). */
  date: string
  type: string
  div: string
  /** Optional start/end time ("HH:MM"); empty = all-day (LM Agenda 30 Okt 2026). */
  start?: string
  end?: string
  /** Free-text place or link. */
  lokasi?: string
  /** Free-text notes. */
  ket?: string
  /** The organising crew member. Empty = team agenda: visible to all, editable by all. */
  owner?: string
  /** Invite stamps per peserta id (`{at, ubah?}`): when the schedule shifts,
   *  the stamp is renewed with `ubah: 1` and the answer is dropped, so the
   *  invitee is asked again. Blob passthrough, never migrated. */
  undang?: Record<string, { at: number, ubah?: 1 }>
  /** Invited people: BD crew ids plus whole-Tim outsiders as `o:<officeUserId>`. Never BD people rows. */
  peserta?: string[]
  /** Name snapshot for `o:` peserta, keyed by the same id. */
  pesertaNama?: Record<string, string>
  /**
   * RSVP answers by peserta id (`hadir`|`mungkin`|`tidak`). The API handles
   * JSON as PHP arrays, so an empty map reads back as `[]` — normalized to
   * `{}` on read (see `normState`).
   */
  resp?: Record<string, 'hadir' | 'mungkin' | 'tidak'>
  /**
   * WhatsApp sending (owner request, Nov 2026): the groups the organiser
   * ticked, and private messages — 'semua' each peserta, 'sisa' only those in
   * none of the ticked groups, 'tidak' never. Sent by the API scheduler.
   */
  wa?: { grup: string[], personal: 'semua' | 'sisa' | 'tidak' }
  /** Recurring series (owner request, Nov 2026): every copy shares `seriId`; `seriKe` 0 is the first. */
  seriId?: string
  seriKe?: number
  /** Label of the repeat rule, e.g. "Setiap minggu s/d 2027-03-01". */
  seriPola?: string
  createdAt?: number
  updatedAt?: number
}

export interface BdFocusEntry { teks: string, tgl: string }
export interface BdApproverSet { id: string, nama: string, orang: (string | null)[], bawaan?: boolean }

export interface BdPromo {
  id?: string
  nama: string
  tipe: string
  kategori: string
  benefit: string
  mulai: string
  selesai: string
  jamMulai: string
  jamSelesai: string
  hari: number[] | string
  outlet: string
  partner: string
  partnerPIC: string
  partnerKontak: string
  lmPIC: string
  kode: string
  kuota: number
  ketentuan: string
  poster: string
  paused?: boolean
  dibuatOleh?: string
  dibuatAt?: number
}

/** The whole board, the same shape as legacy `getAll` (`docs/api/bd.md:35`). */
export interface BdState {
  people: BdPerson[]
  projects: BdProject[]
  tasks: BdTask[]
  routines: BdRoutine[]
  coord: BdCoord[]
  po: BdPo[]
  pr: BdPr[]
  agenda: BdAgenda[]
  focus: Record<string, BdFocusEntry>
  approverSets: BdApproverSet[]
  promos: BdPromo[]
  _serverTs?: number
}

/** The three setting documents (`docs/api/bd.md:60-68`). */
export interface BdSettings {
  focus: Record<string, BdFocusEntry>
  approverSets: BdApproverSet[]
  promos: BdPromo[]
  /** Tag colours (`{lowercaseTag: hex}`); absent until the API carries it — readers fall back to the name hash. */
  tagWarna: Record<string, string>
  /** Kelola Akses: screens hidden per crew member, `{officeUserId: [screen keys]}`; absent = everything open. */
  aksesHalaman?: Record<string, string[]>
}

export const stateKosong = (): BdState => ({
  people: [],
  projects: [],
  tasks: [],
  routines: [],
  coord: [],
  po: [],
  pr: [],
  agenda: [],
  focus: {},
  approverSets: [],
  promos: [],
})

/**
 * The API keeps collection names from the legacy blob (`coord`, `po`, `pr`).
 * Accept both spellings so a documented name and a storage name never fight.
 */
export function normState(raw: unknown): BdState {
  const r = (raw ?? {}) as Record<string, unknown>
  const arr = <T>(...keys: string[]): T[] => {
    for (const k of keys) if (Array.isArray(r[k])) return r[k] as T[]
    return []
  }
  const tasks = arr<BdTask>('tasks')
  // Read mapping (old `normalize`): Backlog → To Do, Waiting → Doing, unknown
  // → To Do. A status without a column would lose its card without a trace.
  for (const t of tasks) t.status = normalisasiStatus(t.status)
  const agenda = arr<BdAgenda>('agenda')
  for (const e of agenda) {
    // Defensive: the API serves JSON as PHP arrays, so an empty RSVP map
    // reads back as `[]` — and legacy rows may carry none of these fields or
    // unknown answer values. One normalizer (`normResp`, shared with the
    // form) so a bad value never survives a reload only to be cleaned on open.
    const rp = (e as unknown as Record<string, unknown>).resp
    e.resp = normResp(rp)
    if (!Array.isArray(e.peserta)) e.peserta = []
    const pn = (e as unknown as Record<string, unknown>).pesertaNama
    e.pesertaNama = (pn && typeof pn === 'object' && !Array.isArray(pn) ? pn : {}) as Record<string, string>
    // LM Agenda time/owner fields: legacy rows simply lack them.
    if (typeof e.start !== 'string') e.start = ''
    if (typeof e.end !== 'string') e.end = ''
    if (typeof e.lokasi !== 'string') e.lokasi = ''
    if (typeof e.ket !== 'string') e.ket = ''
    if (typeof e.owner !== 'string') e.owner = ''
    const un = (e as unknown as Record<string, unknown>).undang
    e.undang = (un && typeof un === 'object' && !Array.isArray(un) ? un : {}) as Record<string, { at: number, ubah?: 1 }>
  }
  return {
    people: arr<BdPerson>('people'),
    projects: arr<BdProject>('projects'),
    tasks,
    routines: arr<BdRoutine>('routines'),
    coord: arr<BdCoord>('coord', 'coord-requests'),
    po: arr<BdPo>('po', 'purchase-orders'),
    pr: arr<BdPr>('pr', 'purchase-requests'),
    agenda,
    focus: (r.focus as Record<string, BdFocusEntry>) || {},
    approverSets: arr<BdApproverSet>('approverSets'),
    promos: arr<BdPromo>('promos'),
    _serverTs: typeof r._serverTs === 'number' ? r._serverTs : undefined,
  }
}

// ---------------------------------------------------------------- reads

/** GET /bd/state — the whole board, aggregated client-side like the old app. */
export const getBdState = () => useApi()<Envelope<BdState>>('/bd/state')

/** GET /bd/settings — the three documents with `meta.versions`. */
export const getBdSettings = () => useApi()<Envelope<BdSettings>>('/bd/settings')

/** GET /bd/{resource}?updatedSince — rows in legacy order. */
export const listBd = <T>(resource: BdResource, updatedSince?: number) =>
  useApi()<Envelope<T[]>>(`/bd/${resource}`, { query: { updatedSince } })

/** GET /bd/{resource}/{id} — one row with `meta.version` + ETag. */
export const getBd = <T>(resource: BdResource, id: string) =>
  useApi()<Envelope<T>>(`/bd/${resource}/${id}`)

/** Rows written from this tab that a read may not know yet (see `bd-lapis`). */
const lapisan = buatLapisan()
/** When the newest read started / the newest write was answered, on the layer's clock. */
let mulaiBaca = 0
let akhirTulis = 0

async function muatState(): Promise<BdState> {
  const mulai = mulaiBaca = lapisan.tanda()
  const s = normState((await getBdState()).data)
  const baru = { ...s, tasks: lapisan.tindih('tasks', s.tasks, mulai), projects: lapisan.tindih('projects', s.projects, mulai) }
  tandaiPerubahan(baru)
  return baru
}

/** Compare a fresh read with the board on screen and point out what others changed. */
function tandaiPerubahan(baru: BdState) {
  const app = tryUseNuxtApp()
  const lama = app?.payload.data['bd-state'] as BdState | undefined
  const me = app?.vueApp.runWithContext(() => useMe().value)
  if (!lama || !me) return
  const ubah = perubahanOrangLain(lama.tasks, baru.tasks, me.name)
  if (!ubah.length) return
  const aku = cariAku(baru.people, me)?.id
  const milikku = new Set(baru.tasks.filter(t => aku && (pelaksana(t).includes(aku) || reviewers(t).includes(aku))).map(t => t.id))
  kabarkanPerubahan(ubah, ubah.filter(p => milikku.has(p.id)))
}

/**
 * The reactive board every BD screen filters from. `key` keeps two screens on
 * one page from sharing one `useAsyncData` slot.
 */
export function useBdState(key = 'bd-state') {
  return useAsyncData(key, muatState, { dedupe: 'defer', default: stateKosong, getCachedData: cacheSegar() })
}

/** The setting documents with their envelope (a write needs `meta.versions`). */
export function useBdSettings() {
  return useAsyncData('bd-settings', () => getBdSettings(), { dedupe: 'defer', default: () => undefined })
}

/**
 * Tag colours (`tagWarna {lowercaseTag: hex}`): missing reads as no
 * overrides — `warnaTag` falls back to the stable name hash, so chips never
 * render grey while the document is still travelling.
 */
export function useTagWarna() {
  const { data: setelan } = useBdSettings()
  return computed(() => (setelan.value?.data.tagWarna || {}) as Record<string, string>)
}

// ---------------------------------------------------------------- writes

const headers = (versi?: Versi) => (versi === undefined ? undefined : ifMatch(versi))

/** GET /bd/purchase-orders | purchase-requests — also open to `finance` (Kas Kecil PO panel). */
export const daftarBd = <T>(resource: 'purchase-orders' | 'purchase-requests') =>
  useApi()<Envelope<T[]>>(`/bd/${resource}`)

/** POST /bd/{resource} — `id` is optional; the server generates one when absent. */
export const buatBd = <T>(resource: BdResource, body: Partial<T>) =>
  useApi()<Envelope<T>>(`/bd/${resource}`, { method: 'POST', body })

/** PUT /bd/{resource}/{id} — replace (createdAt kept). Needs a version. */
export const ubahBd = <T>(resource: BdResource, id: string, body: Partial<T>, versi?: Versi) =>
  useApi()<Envelope<T>>(`/bd/${resource}/${id}`, { method: 'PUT', body, headers: headers(versi) })

/** PATCH /bd/{resource}/{id} — shallow merge of top-level fields. Needs a version. */
export const tambalBd = <T>(resource: BdResource, id: string, fields: Partial<T>, versi?: Versi) =>
  useApi()<Envelope<T>>(`/bd/${resource}/${id}`, { method: 'PATCH', body: fields, headers: headers(versi) })

/** DELETE /bd/{resource}/{id} — needs a version. */
export const hapusBd = (resource: BdResource, id: string, versi?: Versi) =>
  useApi()<{ deleted: boolean }>(`/bd/${resource}/${id}`, { method: 'DELETE', headers: headers(versi) })

/** POST /bd/purchase-orders/batch — insert-only, ids server-made, status defaults to "Diajukan". */
export const tambahPurchaseOrders = (items: Partial<BdPo>[]) =>
  useApi()<Envelope<{ added: number, ids: string[] }>>('/bd/purchase-orders/batch', { method: 'POST', body: { items } })

/** PUT /bd/purchase-orders/{id}/realisasi — sets the amount, or clears it with "" / null. */
export const setRealisasi = (id: string, realisasi: number | '' | null) =>
  useApi()<Envelope<{ result: string, record: BdPo }>>(`/bd/purchase-orders/${id}/realisasi`, { method: 'PUT', body: { realisasi } })

/** One WhatsApp group of the company number, with members' phone numbers (62…). */
export interface WaGrupBd { jid: string, nama: string, anggota: string[], tampil: boolean }
/** GET /bd/wa/grup — `segar` reads WhatsApp again instead of the 10-minute cache. */
export const getWaGrupBd = (segar = false) =>
  useApi()<Envelope<WaGrupBd[]>>('/bd/wa/grup', { query: segar ? { segar: 1 } : {} })

/** PUT /bd/settings/{key} — replaces the whole document. Needs a version. */
export const putSetelan = <T>(key: BdSetting, value: T, versi?: Versi) =>
  useApi()<Envelope<T>>(`/bd/settings/${key}`, { method: 'PUT', body: { value }, headers: headers(versi) })

// ---------------------------------------------------------------- versions

/** A row's version: the API's `updated_at` ms (mirrored into `data.updatedAt`). */
export const versiBaris = (row?: { updatedAt?: number }): Versi | undefined => row?.updatedAt

/** One document's version out of `GET /settings` (`meta.versions[key]`). */
export function versiSetelan(res: { meta?: Record<string, unknown> } | null | undefined, key: BdSetting): Versi | undefined {
  const versions = res?.meta?.versions as Record<string, Versi> | undefined
  return versions?.[key]
}

// ---------------------------------------------------------------- write helper

/**
 * `useToast()` reached from an event handler: the Vue context is gone by then.
 * Step back into it, the same way `app/utils/versi.ts` does.
 */
function toastBd() {
  return tryUseNuxtApp()?.vueApp.runWithContext(() => useToast()) ?? null
}

/**
 * Run a versioned write, handle a 409/428 with `tanganiKonflik` (which reloads),
 * and toast the outcome. Every BD screen goes through here so no write silently
 * overwrites another person's work.
 */
export async function bdSimpan<T>(aksi: () => Promise<T>, sukses: string): Promise<boolean> {
  return catatSimpan(() => tulisBerVersi(aksi, { sukses, muatUlang: () => refreshNuxtData(['bd-state', 'bd-settings']) }), ok => ok)
}

/**
 * A versioned write with no success toast — for silent actions the old client
 * performed without a message (toggling a checkbox, dragging a card, auto-saving
 * the daily focus). A failure still speaks.
 */
export async function bdTulisDiam<T>(aksi: () => Promise<T>): Promise<boolean> {
  return catatSimpan(() => tulisBerVersi(aksi, { muatUlang: () => refreshNuxtData(['bd-state', 'bd-settings']) }), ok => ok)
}

// ---------------------------------------------------------------- instant writes
//
// Moving, ticking and editing a task or project shows on screen at once and is
// saved behind it. Refused = the row goes back and a toast says why. Money,
// approvals and deletes stay on `bdSimpan`: those wait for the server.

type BdLangsung = 'tasks' | 'projects'
type BarisLangsung = BarisLapis & { createdAt?: number, status?: string }

/** The write this one was built on was refused, so this one was never sent. */
class PendahuluGagal extends Error {}

/** Put one row on the open board (and in the cache the next screen starts from). */
function tampilkanBaris(res: BdLangsung, id: string, baris: BarisLapis | undefined) {
  const app = tryUseNuxtApp()
  const s = (app?._asyncData['bd-state']?.data.value ?? app?.payload.data['bd-state']) as BdState | undefined
  if (!app || !s) return
  const baru = { ...s, [res]: gantiBaris<{ id: string }>(s[res], id, baris) }
  app.payload.data['bd-state'] = baru
  if (app._asyncData['bd-state']) app._asyncData['bd-state'].data.value = baru
}

/** A row's version, waiting for its own write when that is still travelling. */
export async function versiTerkini(row?: object): Promise<Versi | undefined> {
  const r = row as BarisLapis | undefined
  return r?.[TUNDA] ? await r[TUNDA] : versiBaris(r)
}

/** Closing the tab while a write travels would lose it: let the browser ask first. */
let dijaga = false
function jagaTutup() {
  if (dijaga) return
  dijaga = true
  window.addEventListener('beforeunload', (e) => {
    if (lapisan.jumlah()) e.preventDefault()
  })
}

async function tulisLangsung(
  res: BdLangsung,
  dasar: BarisLangsung | undefined,
  baru: BarisLangsung,
  kirim: (versi?: Versi) => Promise<Envelope<unknown>>,
): Promise<void> {
  jagaTutup()
  const id = baru.id
  // Two quick changes to one row go out in order, the second on the version the first got.
  const tunggu = dasar?.[TUNDA]
  const jalan = (async () => {
    let versi = dasar?.updatedAt
    if (tunggu) {
      try {
        versi = await tunggu
      }
      catch {
        throw new PendahuluGagal('Perubahan sebelumnya di baris ini gagal, jadi yang ini ikut dibatalkan. Buka lagi lalu ulangi.')
      }
    }
    const r = await kirim(versi)
    const v = versiDari(r)
    return { ...(r.data as BarisLangsung), id, updatedAt: typeof v === 'number' ? v : (r.data as BarisLangsung).updatedAt }
  })()
  const janji = jalan.then(r => r.updatedAt)
  janji.catch(() => {})
  const baris = { ...baru, updatedAt: dasar?.updatedAt, [TUNDA]: janji }
  const token = lapisan.pasang(res, dasar, baris)
  tampilkanBaris(res, id, baris)
  pasangTanda(id, { jenis: 'menyimpan' })
  try {
    const server = await catatSimpan(() => jalan)
    if (res === 'tasks') server.status = normalisasiStatus(server.status)
    const tampil = lapisan.berhasil(res, token, server)
    tampilkanBaris(res, id, tampil)
    // A newer change to this row is still travelling: its own answer sets the tick.
    if (tampil === server) pasangTanda(id, { jenis: 'tersimpan' })
  }
  catch (e) {
    // The first refusal already put the row back.
    if (!(e instanceof PendahuluGagal)) tampilkanBaris(res, id, lapisan.gagal(res, id))
    pasangTanda(id, { jenis: 'gagal' })
    throw e
  }
  finally {
    akhirTulis = lapisan.tanda()
  }
}

/** Instant PUT: the whole row (dropped fields really go). Throws when refused. */
export function gantiLangsung<T extends BdTask | BdProject>(res: BdLangsung, t: T, body: Partial<T>): Promise<void> {
  const { updatedAt: _versi, ...kirim } = body
  return tulisLangsung(res, t, { ...kirim, id: t.id }, versi => ubahBd<T>(res, t.id, kirim as Partial<T>, versi))
}

/** Instant PATCH of some fields. Throws when refused. */
export const tambalLangsung = <T extends BdTask | BdProject>(res: BdLangsung, t: T, fields: Partial<T>): Promise<void> =>
  tulisLangsung(res, t, { ...t, ...fields }, versi => tambalBd<T>(res, t.id, fields, versi))

/** Instant create; the body brings its own id. Throws when refused. */
export const buatLangsung = <T extends BdTask | BdProject>(res: BdLangsung, body: Partial<T> & { id: string }): Promise<void> =>
  tulisLangsung(res, undefined, body, () => buatBd<T>(res, body))

/** Run instant writes: toast the outcome, then read the board again behind the screen. */
export async function bdLangsung(aksi: () => Promise<unknown>, sukses?: string): Promise<boolean> {
  try {
    await aksi()
    if (sukses) toastBd()?.add({ title: sukses, color: 'success' })
    return true
  }
  catch (e) {
    // Our own errors already say what did and did not happen; only an API refusal needs the heading.
    const milikKita = e instanceof Error && e.name !== 'FetchError'
    if (!(await tanganiKonflik(e, () => refreshNuxtData('bd-state')))) {
      toastBd()?.add(milikKita ? { title: e.message, color: 'error' } : { title: 'Perubahan tidak tersimpan', description: apiErrorMessage(e), color: 'error' })
    }
    return false
  }
  finally {
    void segarkanLatar()
  }
}

/** One read after the last write: brings what the server added itself (next recurring task, log). */
async function segarkanLatar() {
  if (lapisan.jumlah()) return
  await refreshNuxtData('bd-state')
  // A read already under way is reused; when it started before our write, ask once more.
  if (mulaiBaca < akhirTulis && !lapisan.jumlah()) await refreshNuxtData('bd-state')
}

/**
 * Flip a task Done ↔ To Do through the one guard (`toggleTask`, old
 * `toggleTask`). Done runs `cekBolehDone` (a held Done only toasts, never
 * writes); both directions go through `segarkanProgress`, so `doneAt` is
 * stamped once and dropped on reopen. PUT carries the whole row: reopening
 * must also drop `doneAt`, which a PATCH merge could not remove.
 */
export async function toggleTask(t: BdTask, semua: BdTask[]): Promise<boolean> {
  const toast = toastBd()
  const buka = selesai(t)
  if (!buka) {
    const cek = cekBolehDone(t, t.dependsOn, semua)
    if (!cek.boleh) {
      toast?.add({ title: pesanTunggu(t, cek.nama), color: 'error' })
      return false
    }
  }
  const body: Partial<BdTask> = { ...t, status: buka ? 'To Do' : 'Done' }
  delete body.updatedAt
  // The drag marker names its column: a checkbox flip is not a drag.
  delete body.pindahKe
  segarkanProgress(body)
  return bdLangsung(() => gantiLangsung('tasks', t, body))
}

/**
 * Approve a task waiting on my review: Done through the one guard
 * (`cekBolehDone`), with the verdict stamped so the PIC gets a notification.
 * Recurrence birth applies like any other Done.
 */
export async function setujuiReview(t: BdTask, semua: BdTask[], olehId: string): Promise<boolean> {
  const cek = cekBolehDone(t, t.dependsOn, semua)
  if (!cek.boleh) {
    toastBd()?.add({ title: pesanTunggu(t, cek.nama), color: 'error' })
    return false
  }
  const body: Partial<BdTask> = {
    ...t,
    status: 'Done',
    reviewHasil: { s: 'ok', by: olehId, at: Date.now() },
  }
  delete body.updatedAt
  delete body.pindahKe
  segarkanProgress(body)
  return bdTulisDiam(async () => ubahBd<BdTask>('tasks', t.id, body, await versiTerkini(t)))
}

/**
 * Send a task back to Doing with the reviewer's note, stamped so the PIC
 * gets a notification. Leaving Review drops `reviewAt`, so re-entering
 * notifies again.
 */
export async function kembalikanReview(t: BdTask, semua: BdTask[], olehId: string, catatan: string): Promise<boolean> {
  const body: Partial<BdTask> = {
    ...t,
    status: 'Doing',
    reviewHasil: { s: 'balik', by: olehId, at: Date.now(), catatan: catatan.slice(0, 300) },
  }
  delete body.updatedAt
  delete body.pindahKe
  segarkanProgress(body)
  return bdTulisDiam(async () => ubahBd<BdTask>('tasks', t.id, body, await versiTerkini(t)))
}

/**
 * Stamp who assigned whom: called with the pics/reviewers BEFORE the save
 * and the new lists, so only NEWLY added people are stamped. Self-assigns
 * are never stamped (nothing to tell). Blob passthrough, no migration.
 */
export function capPenugasan(
  body: Partial<BdTask>,
  picsLama: string[],
  revLama: string[],
  picsBaru: string[],
  revBaru: string[],
  olehId?: string | null,
): void {
  if (!olehId) return
  const now = Date.now()
  for (const id of picsBaru) {
    if (id !== olehId && !picsLama.includes(id)) {
      body.tugasOleh = { ...(body.tugasOleh || {}), [id]: { by: olehId, at: now } }
    }
  }
  for (const id of revBaru) {
    if (id !== olehId && !revLama.includes(id)) {
      body.reviewOleh = { ...(body.reviewOleh || {}), [id]: { by: olehId, at: now } }
    }
  }
}

/**
 * Who stopped a series (`ulangBerhenti.by`). Read through the Nuxt context
 * like `toastBd`: these writers run from event handlers where it is gone.
 */
function namaPenyetop(): string {
  try {
    const me = tryUseNuxtApp()?.vueApp.runWithContext(() => useMe().value) ?? null
    return me?.name ?? ''
  }
  catch {
    return ''
  }
}

/**
 * Stop a series: park the pattern in `ulangBerhenti` and empty `ulang` on
 * the head (old `hentikanUlang`). The running task stays; its Done just
 * births nothing more. PUT carries the whole row. The confirm sheet lives
 * in the Recurring screen (Task 3).
 */
export async function hentikanUlang(t: BdTask): Promise<boolean> {
  if (!t.ulang) return false
  const body: Partial<BdTask> = {
    ...t,
    ulang: '',
    ulangBerhenti: { u: t.ulang, at: Date.now(), by: namaPenyetop() },
  }
  delete body.updatedAt
  delete body.pindahKe
  return bdLangsung(() => gantiLangsung('tasks', t, body), 'Pengulangan dihentikan')
}

/**
 * Resume a stopped series (old `lanjutkanUlang`): refuse a Done head, take
 * the parked pattern else walk back down the chain for the newest valid one,
 * restore `ulang` and drop `ulangBerhenti`. PUT carries the whole row, since
 * a PATCH merge could not remove the trace.
 */
export async function lanjutkanUlang(t: BdTask, semua: BdTask[]): Promise<boolean> {
  if (selesai(t)) return false
  const pola = t.ulangBerhenti?.u
    || rantaiUlang(t, semua).slice().reverse().find(x => x.ulang && labelUlang(x.ulang))?.ulang
    || ''
  if (!labelUlang(pola, t.deadline)) return false
  const body: Partial<BdTask> = { ...t, ulang: pola }
  delete body.updatedAt
  delete body.pindahKe
  delete body.ulangBerhenti
  return bdLangsung(
    () => gantiLangsung('tasks', t, body),
    `Pengulangan dilanjutkan: ${labelUlang(pola, t.deadline)}`,
  )
}

/** Delete sentence for the confirm sheet: dependents are named by count. */
export function pesanHapusTask(t: BdTask, semua: BdTask[]): string {
  const n = penunggu(semua, t.id).length
  return 'Semua kru ikut kehilangan datanya.'
    + (n ? ` ${n} task lain menunggu task ini; urutannya ikut dilepas.` : '')
}

/**
 * Tick a sub-task straight from its row (`subLangsung`): no Done gate here,
 * then `segarkanProgress` recounts. PUT carries the whole row.
 */
export async function centangSub(t: BdTask, ix: number, on: boolean): Promise<boolean> {
  const subs = [...(t.subtasks ?? [])]
  if (!subs[ix]) return false
  subs[ix] = { ...subs[ix], done: on }
  const body: Partial<BdTask> = { ...t, subtasks: subs }
  delete body.updatedAt
  delete body.pindahKe
  segarkanProgress(body)
  return bdLangsung(() => gantiLangsung('tasks', t, body))
}

/**
 * Delete a task and release it from its waiters (old `hapusTask`). A deleted
 * prerequisite never blocks (see `penghalang`), but a stray id in the data
 * would lie about the order one day.
 *
 * The API has no batch write here, so the task is deleted FIRST: if a later
 * release fails, only a harmless stray id is left. Releasing first could
 * strip the order from waiters of a task that then failed to delete.
 */
export async function hapusTaskDenganUrutan(t: BdTask, semua: BdTask[]): Promise<boolean> {
  return bdSimpan(async () => {
    await hapusBd('tasks', t.id, await versiTerkini(t))
    // The releases are independent of each other, but every one of them must
    // be reported: a silent failure leaves a stray id that lies about the
    // order one day.
    const tunggu = penunggu(semua, t.id)
    const hasil = await petaParalel(tunggu, BATAS_TULIS_PARALEL, async d =>
      tambalBd<BdTask>('tasks', d.id, { dependsOn: deps(d).filter(x => x !== t.id) }, await versiTerkini(d)))
    const gagal = hasil.length - hitungBerhasilParalel(hasil)
    if (gagal) throw new Error(`${gagal} penunggu gagal dilepas`)
  }, 'Task dihapus')
}

/**
 * Move the tasks of a `rencanaPindah` to their new project. The API has no
 * batch write here, so every row is its own versioned PATCH (four at a time).
 * The moved tasks go FIRST and the released waiters after them: if a release
 * fails, only a harmless order across projects is left behind. The state is
 * reloaded whatever happened, so a half-done move is never hidden. A refused
 * row throws, and `bdSimpan` speaks the message.
 */
export async function pindahkanTask(rencana: RencanaPindah, semua: BdTask[], namaTujuan: string): Promise<boolean> {
  const n = rencana.dipindah.length
  const pindah = new Set(rencana.dipindah.map(t => t.id))
  const tulis = async (u: RencanaPindah['ubah'][number]) => {
    const t = semua.find(x => x.id === u.id)
    if (!t) throw new Error('Task tidak ditemukan')
    await tambalLangsung('tasks', t, u.fields)
  }
  return bdSimpan(async () => {
    try {
      const hasilPindah = await petaParalel(rencana.ubah.filter(u => pindah.has(u.id)), BATAS_TULIS_PARALEL, tulis)
      const sudah = hitungBerhasilParalel(hasilPindah)
      if (sudah < n) {
        throw new Error(`${sudah} dari ${n} task sudah pindah, ${n - sudah} gagal (baru saja diubah orang lain atau koneksi putus). Buka lagi lalu pindahkan sisanya.`)
      }
      const hasilLepas = await petaParalel(rencana.ubah.filter(u => !pindah.has(u.id)), BATAS_TULIS_PARALEL, tulis)
      const gagal = hasilLepas.length - hitungBerhasilParalel(hasilLepas)
      if (gagal) throw new Error(`${n} task sudah pindah, tapi ${gagal} task yang menunggu belum terlepas dari urutannya.`)
    }
    finally {
      await refreshNuxtData(['bd-state'])
    }
  }, `${n} task dipindah ke ${namaTujuan}`)
}

// ---------------------------------------------------------------- sub-task attachments (Nov 2026)

/** Same list and limit as the server (`BdFiles`): images, PDF, Office, TXT/CSV, 8 MB. */
export const LAMPIRAN_MAKS = 8 * 1024 * 1024
export const LAMPIRAN_TERIMA = 'image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv'
const EKSTENSI_LAMPIRAN = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv']

/** Why this file cannot be attached, or '' when it can (checked before the upload). */
export function tolakLampiran(f: File): string {
  const ext = (f.name.split('.').pop() || '').toLowerCase()
  if (!f.type.startsWith('image/') && !EKSTENSI_LAMPIRAN.includes(ext)) {
    return `${f.name}: jenis berkas tidak didukung. Pakai gambar, PDF, Word, Excel, PowerPoint, TXT atau CSV.`
  }
  if (f.size > LAMPIRAN_MAKS) return `${f.name}: lebih dari 8 MB.`
  return ''
}

/**
 * `POST /bd/files` — upload one file; the caller keeps the answer in the sub-task's `files`.
 * `tiket`: a Tiket Sistem attachment, kept apart from the sub-task files.
 */
export async function unggahLampiranBd(f: File, tiket = false): Promise<BdLampiran> {
  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(new Error('Berkas gagal dibaca.'))
    r.readAsDataURL(f)
  })
  const r = await useApi()<{ data: BdLampiran }>('/bd/files', {
    method: 'POST',
    body: { dataBase64, fileName: f.name, mimeType: f.type, ...(tiket ? { tiket: true } : {}) },
  })
  // A proxy or firewall can answer 2xx with an HTML page (e.g. a large photo):
  // never hand the form an attachment without a key — it would break the sheet.
  const d = (r as { data?: Partial<BdLampiran> } | null)?.data
  if (!d || typeof d.key !== 'string' || !d.key) {
    throw new Error('Server tidak mengembalikan berkas yang tersimpan. Coba lagi, atau pakai foto yang lebih kecil.')
  }
  return { key: d.key, name: String(d.name || f.name), mime: String(d.mime || f.type), size: Number(d.size) || f.size }
}

/** Only well-formed attachments (an object with a key): a broken entry must never reach a chip. */
export function lampiranSah(files: unknown): BdLampiran[] {
  return Array.isArray(files)
    ? files.filter((x): x is BdLampiran => !!x && typeof x === 'object' && typeof (x as BdLampiran).key === 'string' && !!(x as BdLampiran).key)
    : []
}

const urlLampiran = new Map<string, Promise<string>>()

/**
 * A `/bd/files/{key}` file as an object URL (the endpoint needs the Bearer
 * token, so a plain <img src> or link cannot load it). Cached per key.
 */
export function urlLampiranBd(key: string): Promise<string> {
  let p = urlLampiran.get(key)
  if (!p) {
    p = useApi()<Blob>(`/bd/files/${encodeURIComponent(key)}`, { responseType: 'blob' }).then(b => URL.createObjectURL(b))
    p.catch(() => urlLampiran.delete(key))
    urlLampiran.set(key, p)
  }
  return p
}

/** Open an attachment in a new tab (images and PDF show inline, other types download). */
export async function bukaLampiranBd(f: BdLampiran): Promise<void> {
  // Open the tab synchronously (pop-up blockers allow only that), then point it at the blob.
  const tab = window.open('', '_blank')
  try {
    const url = await urlLampiranBd(f.key)
    if (tab) tab.location.href = url
    else window.location.href = url
  }
  catch (e) {
    tab?.close()
    toastBd()?.add({ title: `Lampiran tidak bisa dibuka: ${apiErrorMessage(e)}`, color: 'error' })
  }
}

/** Short size label: "820 KB", "2,4 MB". */
export function ukuranLampiran(n: number): string {
  if (!(n > 0)) return ''
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`
  return `${(n / 1024 / 1024).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB`
}

export const lampiranGambar = (f: Pick<BdLampiran, 'mime'>) => String(f.mime || '').startsWith('image/')

// ---------------------------------------------------------------- Tiket Sistem (Dec 2026)

export const STATUS_TIKET = ['Baru', 'Diproses', 'Selesai', 'Ditolak'] as const
export type StatusTiket = typeof STATUS_TIKET[number]
/** Card labels, the same list as the API (`BdTiket::LABEL`). */
export const LABEL_TIKET = ['Bug', 'Revisi', 'Fitur Baru', 'Tampilan', 'Data', 'Mendesak'] as const
export type LabelTiket = typeof LABEL_TIKET[number]

/** A complaint or change request about the system. Every bd holder reads them all. */
export interface BdTiket {
  id: string
  judul: string
  deskripsi: string
  status: StatusTiket
  /** Absent only while the API still runs the version without labels. */
  label?: LabelTiket[]
  files: BdLampiran[]
  pelaporId: string
  pelaporNama: string
  /** The reporter while it is still Baru, or a Task Management admin. */
  bolehUbah: boolean
  version: number
  createdAt: string | null
  updatedAt: string | null
}
export type IsiTiket = Pick<BdTiket, 'judul' | 'deskripsi' | 'label' | 'files'>

/** GET /bd/tiket — newest first. */
export const useTiketBd = () => useAsyncData('bd-tiket', () =>
  useApi()<Envelope<BdTiket[]> & { meta: { total: number, admin: boolean } }>('/bd/tiket'))

export const buatTiketBd = (isi: IsiTiket) =>
  useApi()<Envelope<BdTiket>>('/bd/tiket', { method: 'POST', body: isi })
export const ubahTiketBd = (t: BdTiket, isi: Partial<IsiTiket & { status: StatusTiket }>) =>
  useApi()<Envelope<BdTiket>>(`/bd/tiket/${t.id}`, { method: 'PATCH', body: isi, headers: ifMatch(t.version) })
export const hapusTiketBd = (t: BdTiket) =>
  useApi()<Envelope<{ deleted: boolean }>>(`/bd/tiket/${t.id}`, { method: 'DELETE', headers: ifMatch(t.version) })

// ---------------------------------------------------------------- Kelola Akses (page access)

/**
 * Screens a BD admin can close per crew member. Dashboard (the landing page)
 * and Kelola Akses itself are not in the list: everyone keeps a home screen,
 * and only admins reach the access page anyway.
 */
export const LAYAR_DIATUR_BD = ['mytask', 'daily', 'recurring', 'projects', 'calendar', 'inbox', 'tiket', 'promo', 'purchasing'] as const

/** The screen keys hidden from this Office user (empty for BD admins and while settings load). */
export function layarTersembunyiBd(me: Me | null, akses?: Record<string, string[]>): string[] {
  if (!me || isAdminOf(me, 'bd')) return []
  const a = akses ?? (useNuxtData<{ data?: BdSettings }>('bd-settings').data.value?.data?.aksesHalaman)
  return Array.isArray(a?.[me.id]) ? a![me.id]! : []
}

// ---------------------------------------------------------------- WhatsApp (tombol, manual)

/** Crew phone numbers by office user id, from the module roster (any signed-in crew may read it). Only for the WhatsApp button; the n8n reminders are separate. */
export function useNomorWaBd() {
  const nomor = useState<Record<string, string> | null>('bd-nomor-wa', () => null)
  if (import.meta.client && nomor.value === null) {
    nomor.value = {}
    useApi()<Envelope<{ id: string, noHp?: string }[]> | { id: string, noHp?: string }[]>('/account/modules/bd/members')
      .then((r) => {
        const rows = Array.isArray(r) ? r : (r.data ?? [])
        nomor.value = Object.fromEntries(rows.filter(m => m.noHp).map(m => [String(m.id), String(m.noHp)]))
      })
      .catch(() => { nomor.value = {} })
  }
  return nomor
}

/** 08xx / +62 / 62 → 62xxxxxxxx, or '' when it is not a phone number (same rule as the n8n reminder). */
export function nomorWa(raw?: string): string {
  let v = String(raw || '').trim()
  if (!/^\+?[\d ().-]+$/.test(v)) return ''
  v = v.replace(/\D/g, '')
  if (v.startsWith('0')) v = '62' + v.slice(1)
  else if (v.startsWith('8')) v = '62' + v
  return /^[1-9]\d{8,14}$/.test(v) ? v : ''
}

/** Drop a task before another one (null = at the end) in the manual order: one PATCH of `urutan`. */
export async function sisipTask(daftar: BdTask[], t: BdTask, sebelum: string | null): Promise<boolean> {
  const urutan = urutanSisip(daftar, t.id, sebelum)
  if (urutan === null) return false
  return bdLangsung(() => tambalLangsung('tasks', t, { urutan }))
}

/** Recap text of ALL open tasks of one crew member (shown first, then copied or sent by hand). */
export function teksRekapWa(nama: string, tasks: BdTask[]): string {
  const baris = tasks.map((t, i) => `${i + 1}. *${t.name}* (${t.status || 'To Do'}${t.deadline ? `, deadline ${t.deadline}` : ''})`)
  return `Halo ${nama}, berikut task kamu yang masih terbuka (${tasks.length}):\n\n${baris.join('\n')}\n\nCek di Task Management: ${location.origin}/bd/mytask`
}

/** wa.me link with a ready text; '' when the number is not a phone number. */
export function linkWa(noHp: string, teks: string): string {
  const nomor = nomorWa(noHp)
  return nomor ? `https://wa.me/${nomor}?text=${encodeURIComponent(teks)}` : ''
}
