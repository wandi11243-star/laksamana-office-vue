// Event (EMS) API calls + types — the staff panel for events, talents, ticketing
// and check-in. The public ticket shop (Buyers, no Office session) is NOT part
// of Office Vue (T-26); only the staff screens are built here.
//
// Field names are exactly the ones the old client stored, kept as-is by the
// contract (laksamana-api/docs/api/event.md "Fields"). Nothing is renamed.
//
// Versioning (fondasi F1): a record's version IS its `updated_at` in ms.
// `GET /{res}/{id}` returns the authoritative one in `meta.version`; a list
// returns `meta.versions = {id: version}`. Every PUT/PATCH/DELETE sends it
// back as `If-Match`; without it the API answers 428, with a stale one 409
// (`error.details.current` carries the live record).
//
// Not ported on purpose (no v1 endpoint, see docs/migrasi/event.md E and
// _gap-api.md): `saveAll` (U4 — replaced by granular writes), `ping`/`stats`
// as screens (U3), `DB.perm` persistence (K-08 — in-memory default only),
// `resetData` (K-01/G-13 — whole-document reset), `ujiEmail` (ticketing dev).

import type { Versi } from '~/utils/versi'
import { ifMatch, versiDari } from '~/utils/versi'
import { statusPengajuan } from '~/utils/event-hitung'
import { apiErrorMessage } from '~/composables/useApi'
import type { JadwalOffDoc, JamTalentDoc, SusunanBatch } from '~/utils/event-jadwal'
import type { RequestDesainMkt } from '~/utils/marketing'
import type { ProgDesainMkt } from '~/utils/marketing-vip'
import { dokumenKosong, rapikanDokumen, rapikanOff } from '~/utils/event-jadwal'

/** The twelve record collections of `GET /state`. */
export type ResourceEvent
  = | 'talents' | 'events' | 'schedules' | 'recurring-rules' | 'talent-payments'
    | 'ticket-classes' | 'seats' | 'orders' | 'tickets' | 'ideas' | 'refunds'
    | 'calendar-extra'

/** EMS constants live in app/utils/event-hitung.ts (pure, tested) — import
 *  them from there, like stock pages import from app/utils/stock-*.ts. */

/** Submission state of a plan (`statusPengajuan`, `:4687`). */
export type StatusPengajuan = 'Belum diajukan' | 'Menunggu' | 'Disetujui' | 'Ditolak'
export interface Pengajuan {
  status: StatusPengajuan
  oleh?: string
  /** ISO string (legacy `ajukanRencana`); older Vue builds wrote epoch ms */
  pada?: string | number
  alasan?: string
  /** decider and decision time (`setujuiRencana` :4818) */
  penyetuju?: string
  disetujuiPada?: string
}

/** A talent row, exactly as the old client stored it (`:2522-2538`). */
export interface Talent {
  id: string
  name: string
  category: string
  phone: string
  whatsapp: string
  instagram: string
  email: string
  manager_name: string
  default_fee: number
  bank_name: string
  bank_account: string
  account_holder: string
  contract_status: string
  /** 'Active' | 'Inactive' — different from contract_status on purpose (`:2470`). */
  status: string
  notes: string
  docs: { ktp?: Berkas | null, npwp?: Berkas | null, contract?: Berkas | null, portfolio?: Berkas[] }
  createdAt: number
  updatedAt: number
  [key: string]: unknown
}

/** Pointer to an uploaded file (`POST /files` → `{key, name, size, at}`). */
export interface Berkas {
  key: string
  name: string
  size: number
  at: number
}

/** One talent appearance. Fee is per show day, stored PER ROW, never re-read
 *  from the profile (`:3865-3869`). */
export interface JadwalTalent {
  id: string
  talent_id: string
  event_id?: string
  date: string
  start_time: string
  end_time: string
  /** Performance type (a TAL_CATS value) — the legacy column name. */
  performance_type: string
  fee: number
  status: string
  /** where the row came from: manual / mingguan / recurring / monthly_generator / roster */
  source?: string
  /** Free note of the roster editor (no older reader uses a note on schedules). */
  notes?: string
  recurring_rule_id?: string | null
  createdAt: number
  updatedAt: number
  [key: string]: unknown
}

/** A recurring rule that generates schedules (`:3539-3604`). */
export interface AturanRutin {
  id: string
  /** one rule per talent (`genRecurring` :3732) */
  talent_id: string
  /** getDay() numbers, Sunday = 0 */
  days_of_week: number[]
  performance_type: string
  fee: number
  start_time: string
  end_time: string
  valid_from: string
  valid_to: string
  createdAt: number
  updatedAt: number
  [key: string]: unknown
}

/** One talent bill. The period key is 'YYYY-MM' for monthly, else
 *  'YYYY-MM-DD..YYYY-MM-DD' (`:3901`). */
export interface TagihanTalent {
  id: string
  talent_id: string
  period_month: string
  /** legacy columns (genPayment :4224) */
  show_count: number
  total_amount: number
  status: string
  bank?: string
  /** {key,name,size,type}; very old rows hold a bare file-name string */
  transfer_proof?: { key: string, name?: string, size?: number, type?: string } | string | null
  proof_amount?: number
  pic_finance?: string
  paid_at?: string | null
  created_at?: string
  createdAt: number
  updatedAt: number
  [key: string]: unknown
}

/** Uploaded poster of an event. */
export interface PosterEvent { key: string, name?: string, size?: number, type?: string }

/** An event row (`eventForm :6284`, `saveEvent :6313`). */
export interface Acara {
  id: string
  title: string
  /** {key,name,size,type} (new rows); old rows may hold a bare key string. */
  poster_img?: PosterEvent | string | null
  category: string
  theme: string
  venue: string
  capacity: number
  start_datetime: string
  end_datetime: string
  /** Locked to the creating account (`fieldPicEvent :6271`). */
  pic: string
  description: string
  is_ticketed: boolean
  status: StatusEvent | string
  pengajuan?: Pengajuan
  nominal?: number
  createdBy: string
  createdById: string
  createdAt: number
  updatedAt: number
  [key: string]: unknown
}

/** One event's detail document: rundown, vendors, budget, sponsors, tasks. */
export interface DetailAcara {
  rundown: { time: string, endtime: string, activity: string, pic: string, notes: string }[]
  vendors: { name: string, pic: string, phone: string, cost: number, status: string }[]
  budget: { item: string, type: string, budget: number, actual: number }[]
  sponsors: { name: string, package: string, nominal: number, agreement: string, status: string }[]
  tasks: { title: string, assignee: string, due: string, done: boolean }[]
  timeline?: Record<string, boolean>
  [key: string]: unknown
}

/** One ticket class of a ticketed event. */
export interface KelasTiket {
  id: string
  event_id: string
  name: string
  benefit: string
  price: number
  quota: number
  sold: number
  sale_start?: string
  sale_end?: string
  description?: string
  /** numbered seats (true) vs free standing — the legacy field, read by the seat map & customer site */
  is_seated?: boolean
  class_id?: string
  createdAt: number
  updatedAt: number
  [key: string]: unknown
}

/** One seat-map object. */
export interface Kursi {
  id: string
  event_id: string
  class_id?: string
  price?: number
  status?: string
  [key: string]: unknown
}

/** One EMS order (paid through the shop's webhook, never a button — F.10). */
export interface OrderTiket {
  id: string
  event_id: string
  total: number
  payment_status: string
  buyer_name?: string
  /** the legacy columns are `phone` / `email` (event_orders) — the customer
   *  site finds a buyer's tickets by `email`, so a sale without it is lost */
  phone?: string
  email?: string
  subtotal?: number
  fee?: number
  created: string
  createdAt: number
  updatedAt: number
  [key: string]: unknown
}

/** One issued e-ticket. `qr_token` is unique server-side (F.14). */
export interface Tiket {
  id: string
  event_id: string
  ticket_class_id?: string
  order_id?: string
  order_item_id?: string
  seat_id?: string
  qr_token: string
  status?: string
  checked_in_at?: string
  createdAt: number
  updatedAt: number
  [key: string]: unknown
}

/** One event idea with its evaluations (`:11119-11171`). */
export interface Ide {
  id: string
  name: string
  category: string
  /** legacy column name (saveIdea :11368) */
  target_market?: string
  frequency: string
  budget: number
  potential_revenue: number
  difficulty: string
  description: string
  evaluations: EvaluasiIde[]
  ever_executed?: boolean
  createdAt: number
  updatedAt: number
  [key: string]: unknown
}

/** One evaluation, in the shape `simpanEval` (:11372) writes. */
export interface EvaluasiIde {
  executed?: string
  tanggal: string
  omzet: number
  biaya: number
  profit: number
  attendance: number
  score: number
  ulang: string
  plus: string
  minus: string
  feedback: string
  at: string
  [key: string]: unknown
}

/** One e-ticket refund request. */
export interface Refund {
  id: string
  event_id?: string
  ticket_id?: string
  order_id?: string
  amount?: number
  reason?: string
  status: string
  createdAt: number
  updatedAt: number
  [key: string]: unknown
}

/** Holidays / birthdays on the unified calendar. */
export interface KalenderEkstra {
  id: string
  date: string
  type: string
  title: string
  createdAt: number
  updatedAt: number
  [key: string]: unknown
}

/** One attendance line. Append-only: no update, no delete (F.12). A row with
 *  `batalDari` is a cancellation correcting the named check-in (G-10); the
 *  trail stays intact and presence is newest-wins per ticket_id. */
export interface Checkin {
  id: string
  ticket_id: string
  gate?: string
  result?: string
  staff: string
  checked_in_at: string
  /** Set on cancellation rows: the id of the check-in being corrected. */
  batalDari?: string
  createdAt: number
  updatedAt: number
  [key: string]: unknown
}

/** The full state, the same shape as legacy `getAll` plus versions. */
export interface StateEvent {
  talents: Talent[]
  events: Acara[]
  schedules: JadwalTalent[]
  recurringRules: AturanRutin[]
  talentPayments: TagihanTalent[]
  ticketClasses: KelasTiket[]
  seats: Kursi[]
  orders: OrderTiket[]
  tickets: Tiket[]
  ideas: Ide[]
  refunds: Refund[]
  calendarExtra: KalenderEkstra[]
  checkins: Checkin[]
  eventDetails: Record<string, DetailAcara>
  entertainmentRules: unknown[]
  role: string
  layoutTemplates: unknown[]
  [key: string]: unknown
}

// ---------------------------------------------------------------- reads

/** GET /event/state — the full state + `meta.versions`. */
export const getStateEvent = () => useApi()<Envelope<StateEvent>>('/event/state')

/** The reactive full state every Event screen aggregates from client-side. */
export const useStateEvent = () =>
  useAsyncData('event-state', () => getStateEvent(), { dedupe: 'defer', default: () => null, getCachedData: cacheSegar() })

/** GET /event/stats — row counts, blob size, `versi`. Diagnostics only (U3). */
export const getStatsEvent = () => useApi()<Envelope<Record<string, unknown>>>('/event/stats')

/** GET /event/events-on/{date} — events of one day that actually happen
 *  (Planning/Draft/Cancelled dropped, F.8). Also read by Finance Omset. */
export const eventsOn = (date: string) =>
  useApi()<Envelope<{ id: string, nama: string, status: string, venue: string, picName: string, inputOleh: string, inputOlehId: string, mulai: string }[]>>(`/event/events-on/${date}`)

/** GET /event/{resource} — all records, in legacy order. */
export const listEvent = <T = Record<string, unknown>>(res: ResourceEvent, query?: Record<string, string>) =>
  useApi()<Envelope<T[]> & { meta: { total: number, versions: Record<string, Versi> } }>(`/event/${res}`, { query })

/** GET /event/{resource}/{id} — one record + authoritative `meta.version`. */
export const getEvent = <T = Record<string, unknown>>(res: ResourceEvent, id: string) =>
  useApi()<Envelope<T>>(`/event/${res}/${id}`)

/** Reactive list of one collection, refetched when the query changes. */
export const useDaftarEvent = <T = Record<string, unknown>>(
  res: ResourceEvent,
  query: Ref<Record<string, string>> | Record<string, string> = {},
  key?: string,
) => {
  const q = ref({ ...(isRef(query) ? query.value : query) })
  if (isRef(query)) watch(query, v => (q.value = { ...v }), { deep: true })
  return useAsyncData(
    key ?? `event-${res}`,
    () => listEvent<T>(res, q.value).then(r => ({ rows: r.data, versions: r.meta?.versions ?? {} as Record<string, Versi> })),
    { watch: [q], default: () => ({ rows: [] as T[], versions: {} as Record<string, Versi> }) },
  )
}

/** GET /event/event-details — map eventId → detail. */
export const getDetails = () =>
  useApi()<Envelope<Record<string, DetailAcara>>>('/event/event-details')

/** GET /event/event-details/{eventId} — one detail + version. */
export const getDetail = (eventId: string) =>
  useApi()<Envelope<DetailAcara>>(`/event/event-details/${eventId}`)

/** GET /event/checkins — newest first, at most 2000. */
export const listCheckins = (query?: Record<string, string | number>) =>
  useApi()<Envelope<Checkin[]>>('/event/checkins', { query })

export const useCheckins = (query?: Ref<Record<string, string>>) =>
  useAsyncData('event-checkins', () => listCheckins(query?.value).then(r => r.data), { watch: query ? [query] : [], default: () => [] as Checkin[] })

/** GET /event/settings — entertainmentRules, role, layoutTemplates. */
export const getSettings = () =>
  useApi()<Envelope<Record<string, unknown>>>('/event/settings')

export const getSetting = <T = unknown>(key: string) =>
  useApi()<Envelope<T>>(`/event/settings/${key}`)

/** GET /event/files/{key} — preview pointer. The file itself streams. */
export const fileEventUrl = (key: string) => {
  const { apiBase } = useRuntimeConfig().public as { apiBase: string }
  return `${apiBase.replace(/\/api\/v1\/?$/, '')}/api/v1/event/files/${key}`
}

/** GET /kompas/performa/event — recognised turnover + bonus per PIC (T-23).
 *  Lives in the kompas module, NOT here (`docs/api/event.md:32` is wrong, G-12).
 *  Range keys are `from`/`to` (`laksamana-api/docs/api/kompas.md` "performa"). */
export const performaEvent = (dari: string, sampai: string) =>
  useApi()<Envelope<unknown>>('/kompas/performa/event', { query: { from: dari, to: sampai } })

// ---------------------------------------------------------------- writes

const kepala = (versi?: Versi) => (versi === undefined ? undefined : ifMatch(versi))

/** POST /event/{resource}. `id` optional (uid shape generated when absent). */
export const createEvent = <T = Record<string, unknown>>(res: ResourceEvent, body: Record<string, unknown>) =>
  useApi()<Envelope<T>>(`/event/${res}`, { method: 'POST', body })

/** PUT /event/{resource}/{id} — replace (createdAt/createdBy kept). Needs a version. */
export const updateEvent = <T = Record<string, unknown>>(res: ResourceEvent, id: string, body: Record<string, unknown>, versi?: Versi) =>
  useApi()<Envelope<T>>(`/event/${res}/${id}`, { method: 'PUT', body, headers: kepala(versi) })

/** PATCH /event/{resource}/{id} — shallow merge of top-level fields. Needs a version. */
export const patchEvent = <T = Record<string, unknown>>(res: ResourceEvent, id: string, fields: Record<string, unknown>, versi?: Versi) =>
  useApi()<Envelope<T>>(`/event/${res}/${id}`, { method: 'PATCH', body: fields, headers: kepala(versi) })

/** DELETE /event/{resource}/{id} — that row only. Needs a version. */
export const removeEvent = (res: ResourceEvent, id: string, versi?: Versi) =>
  useApi()<{ deleted: boolean, id: string }>(`/event/${res}/${id}`, { method: 'DELETE', headers: kepala(versi) })

/** PUT /event/event-details/{eventId} — creates without version (201), replaces with. */
export const putDetail = (eventId: string, value: DetailAcara, versi?: Versi) =>
  useApi()<Envelope<DetailAcara>>(`/event/event-details/${eventId}`, { method: 'PUT', body: value, headers: kepala(versi) })

/** POST /event/checkins — `{ticket_id, gate?, result?}`. `staff` is the session
 *  user; the body cannot set it (F.12). No update, no delete. */
export const postCheckin = (body: { ticket_id: string, gate?: string, result?: string, id?: string }) =>
  useApi()<Envelope<Checkin>>('/event/checkins', { method: 'POST', body })

/** POST /event/checkins — cancellation `{batalDari: <id>, ticket_id?}` (G-10).
 *  Appends a correction row; nothing is deleted (owner decision 2026-09-29 —
 *  the old "Batalkan" deleted the row). `ticket_id` may be omitted (taken from
 *  the cancelled row); when sent it must match. Presence is newest-wins per
 *  ticket_id: the ticket counts as checked in only while its newest row has
 *  no `batalDari`. */
export const batalCheckin = (body: { batalDari: string, ticket_id?: string, id?: string }) =>
  useApi()<Envelope<Checkin>>('/event/checkins', { method: 'POST', body })

/** PUT /event/settings/{key} — body `{"value": …}`. Version required. */
export const putSetting = (key: string, value: unknown, versi?: Versi) =>
  useApi()<Envelope<unknown>>(`/event/settings/${key}`, { method: 'PUT', body: { value }, headers: kepala(versi) })

/** GET /event/settings/jamTalent — default hours per category and per talent
 *  (`{kategori, talent}`); `meta.version` is what the next PUT must send. The
 *  setting is outside `GET /settings` and `/state`. */
export const getJamTalent = () =>
  useApi()<Envelope<JamTalentDoc>>('/event/settings/jamTalent')

/** PUT /event/settings/jamTalent — body `{"value": …}`, version required.
 *  422 `validation_failed` lists the problems in `details.errors` (strings). */
export const putJamTalent = (value: JamTalentDoc, versi?: Versi) =>
  useApi()<Envelope<JamTalentDoc>>('/event/settings/jamTalent', { method: 'PUT', body: { value }, headers: kepala(versi) })

/** GET /event/settings/jadwalOff — talent days off per date (category or one slot). */
export const getJadwalOff = () =>
  useApi()<Envelope<JadwalOffDoc>>('/event/settings/jadwalOff')

/** PUT /event/settings/jadwalOff — body `{"value": …}`, version required (409 / 428). */
export const putJadwalOff = (value: JadwalOffDoc, versi?: Versi) =>
  useApi()<Envelope<JadwalOffDoc>>('/event/settings/jadwalOff', { method: 'PUT', body: { value }, headers: kepala(versi) })

/** One partner of Event › Database Mitra (settings/mitra). */
export interface MitraEvent { id: string, nama: string, pic: string, wa: string, email: string, bidang: string, alamat: string, catatan: string }

/** GET /event/settings/mitra — the partner list + version. */
export const getMitra = () =>
  useApi()<Envelope<MitraEvent[]>>('/event/settings/mitra')

/** PUT /event/settings/mitra — the whole list, version required (409 / 428). */
export const putMitra = (value: MitraEvent[], versi?: Versi) =>
  useApi()<Envelope<MitraEvent[]>>('/event/settings/mitra', { method: 'PUT', body: { value }, headers: kepala(versi) })

/** Shared read of the partner database (page + briefing picker). */
export const useMitra = () => useAsyncData('event-mitra', async () => {
  try {
    const r = await getMitra()
    return { rows: Array.isArray(r.data) ? r.data : [], versi: versiDari(r) }
  }
  catch (e) {
    return kosongBila404(e, { rows: [] as MitraEvent[], versi: undefined as Versi | undefined })
  }
}, { dedupe: 'defer', default: () => ({ rows: [] as MitraEvent[], versi: undefined as Versi | undefined }) })

// ---- Request Design & Content (owner request, Dec 2026) ----
// Event's requests live in Marketing's design-request store with asal=event,
// so Konten's Design / Editing Queue shows them; the API only hands Event its own.

/** GET /event/design-requests — rows (photos as stubs) + `meta.prog` {id: {status, picNama, at}} from Konten. */
export const listDesainEvent = () =>
  useApi()<{ data: RequestDesainMkt[], meta?: { prog?: ProgDesainMkt } }>('/event/design-requests')

/** GET /event/design-requests/{id} — one request WITH its photos. */
export const ambilDesainEvent = (id: string) =>
  useApi()<Envelope<RequestDesainMkt>>(`/event/design-requests/${encodeURIComponent(id)}`)

/** POST /event/design-requests — requester and `asal` are set by the server. */
export const buatDesainEvent = (body: Partial<RequestDesainMkt>) =>
  useApi()<Envelope<RequestDesainMkt>>('/event/design-requests', { method: 'POST', body })

/** PATCH /event/design-requests/{id} — version required (the row's updatedAt). */
export const tambalDesainEvent = (id: string, body: Partial<RequestDesainMkt>, versi?: Versi) =>
  useApi()<Envelope<RequestDesainMkt>>(`/event/design-requests/${encodeURIComponent(id)}`, { method: 'PATCH', body, headers: kepala(versi) })

/** DELETE /event/design-requests/{id} — gone from Konten's queue too. */
export const hapusDesainEvent = (id: string, versi?: Versi) =>
  useApi()(`/event/design-requests/${encodeURIComponent(id)}`, { method: 'DELETE', headers: kepala(versi) })

/** 404 = an API without that setting yet: read as empty, never as an error. */
const kosongBila404 = <T>(e: unknown, kosong: T): T => {
  if ((e as { statusCode?: number })?.statusCode === 404) return kosong
  throw e
}

/** Shared read of the days off (dashboard, Talent Schedule), with its version. */
export const useJadwalOff = () => useAsyncData('event-jadwal-off', async () => {
  try {
    const r = await getJadwalOff()
    return { doc: rapikanOff(r.data), versi: versiDari(r) }
  }
  catch (e) {
    return kosongBila404(e, { doc: {} as JadwalOffDoc, versi: undefined as Versi | undefined })
  }
}, { dedupe: 'defer', default: () => ({ doc: {} as JadwalOffDoc, versi: undefined as Versi | undefined }) })

/** Shared read of the saved Jam talent document (dashboard warning). */
export const useJamTalentDoc = () => useAsyncData('event-jam-talent', async () => {
  try {
    return rapikanDokumen((await getJamTalent()).data)
  }
  catch (e) {
    return kosongBila404(e, dokumenKosong())
  }
}, { dedupe: 'defer', default: dokumenKosong })

/** Answer of the schedule batch: the rows written, and the new version of each. */
export interface HasilBatchJadwal {
  data: { created: JadwalTalent[], updated: JadwalTalent[], deleted: string[] }
  meta: { versions: Record<string, Versi> }
}

/** POST /event/schedules/batch — create / update / delete up to 300 schedules in
 *  ONE transaction (all or nothing). Order on the server: update, delete, create.
 *  409 `version_conflict` {id, current}, 409 `jadwal_bentrok` {bentrok:[…]},
 *  422 `validation_failed` {baris:[{index, operation, reason}]}, 404 {id, index, operation}. */
export const batchJadwal = (body: Pick<SusunanBatch, 'create' | 'update' | 'delete'>) =>
  useApi()<HasilBatchJadwal>('/event/schedules/batch', { method: 'POST', body })

/** POST /event/files — images (jpg/png/webp/gif) or PDF, at most 8 MB. */
export const uploadFileEvent = (body: { dataBase64: string, fileName: string, mimeType: string }) =>
  useApi()<Envelope<Berkas>>('/event/files', { method: 'POST', body })

/**
 * The red counts of the Event chrome: plans waiting for a decision + pending
 * refunds, on the Approval menu item and as the bell dot
 * (`emsAntriApproval :2089`, same rule as the approval cards).
 */
export function useLencanaEvent() {
  const { data } = useStateEvent()
  return computed<Record<string, number>>(() => {
    const s = data.value?.data
    if (!s) return { approval: 0, lonceng: 0 }
    const rencana = s.events.filter(e => statusPengajuan({ pengajuan: e.pengajuan }) === 'Menunggu').length
    const refund = s.refunds.filter(r => (r.status ?? '') === 'Pending').length
    return { approval: rencana + refund, lonceng: rencana + refund }
  })
}

// ---------------------------------------------------------------- shared sums
// Browser-side arithmetic lives in app/utils/event-hitung.ts (pure, no API,
// no Vue — importable from plain node for tools/uji-event.mjs). Pages import
// it from there directly; only statusPengajuan is imported above for internal use.

const urlGambarEvent = new Map<string, Promise<string>>()
/**
 * A `/event/files/{key}` file as an object URL. The endpoint needs the Bearer
 * token, so a plain <img src> gets 401; cached per key for the session.
 */
export function gambarBerkasEvent(key: string): Promise<string> {
  let p = urlGambarEvent.get(key)
  if (!p) {
    p = useApi()<Blob>(`/event/files/${encodeURIComponent(key)}`, { responseType: 'blob' }).then(b => URL.createObjectURL(b))
    p.catch(() => urlGambarEvent.delete(key))
    urlGambarEvent.set(key, p)
  }
  return p
}

/** Open a `/event/files/{key}` file full size in a new tab (fetched with the token). */
export async function bukaBerkasEvent(key: string): Promise<void> {
  try {
    window.open(await gambarBerkasEvent(key), '_blank', 'noopener')
  }
  catch (e) {
    useToast().add({ title: `Berkas tidak bisa dibuka: ${apiErrorMessage(e)}`, color: 'error' })
  }
}

/**
 * Upload one attachment of a design request to Konten's file store
 * (POST /konten/files, open to Event since Dec 2026) with real progress:
 * `onPersen` gets 0–100 from the browser's upload events. Images or PDF, 8 MB.
 */
export function unggahFileKonten(file: File, onPersen: (p: number) => void): Promise<{ key: string, name: string }> {
  const token = useToken()
  const { apiBase } = useRuntimeConfig().public as { apiBase: string }
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest()
    x.open('POST', `${apiBase}/konten/files`)
    x.setRequestHeader('Accept', 'application/json')
    if (token.value) x.setRequestHeader('Authorization', `Bearer ${token.value}`)
    x.upload.onprogress = (e) => {
      if (e.lengthComputable) onPersen(Math.min(99, Math.round(e.loaded / e.total * 100)))
    }
    x.onload = () => {
      let j: { data?: { key: string, name: string }, error?: { message?: string } } = {}
      try {
        j = JSON.parse(x.responseText || '{}')
      }
      catch { /* empty body */ }
      if (x.status >= 200 && x.status < 300 && j.data?.key) {
        onPersen(100)
        resolve(j.data)
      }
      else reject(new Error(j.error?.message || `Unggah gagal (HTTP ${x.status})`))
    }
    x.onerror = () => reject(new Error('Koneksi ke server terputus saat mengunggah. Coba lagi.'))
    x.ontimeout = () => reject(new Error('Unggah terlalu lama. Coba lagi dengan koneksi yang lebih stabil.'))
    x.timeout = 5 * 60 * 1000
    const fd = new FormData()
    fd.append('file', file)
    x.send(fd)
  })
}

/** Open a /konten/files/{key} attachment in a new tab (fetched with the token). */
export async function bukaFileKonten(key: string): Promise<void> {
  try {
    const b = await useApi()<Blob>(`/konten/files/${encodeURIComponent(key)}`, { responseType: 'blob' })
    window.open(URL.createObjectURL(b), '_blank', 'noopener')
  }
  catch (e) {
    useToast().add({ title: `Lampiran tidak bisa dibuka: ${apiErrorMessage(e)}`, color: 'error' })
  }
}
