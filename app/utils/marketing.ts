// Marketing — constants, record shapes, the in-module access matrix and the
// small readers every screen shares. Pure: no API, no Vue.
//
// Source: laksamana-office deploy/marketing/index.html (line numbers below),
// docs/migrasi/marketing.md B, C, F. Money rules live in marketing-uang.ts.
//
// Field names are the old app's (`nama`, `mktPIC`, `tanggal`, …): the v1 API
// stores each row's JSON as the old client wrote it (docs/api/marketing.md).
import { tulisKemitraanMkt } from '~/utils/klien-kemitraan'
import { BLN } from '~/utils/format'
import { bacaAcaraRutinMkt, bacaHutMkt, bacaIndustriMkt, bacaIzinWaMkt, bacaPaxMkt, perusahaanMkt, tulisAcaraRutinMkt, tulisHutMkt, tulisIzinWaMkt } from '~/utils/marketing-profil'

// ---------------------------------------------------------------- status & lists

/** Every event status, incl. 'Event Done' which has no kanban column (:3581). */
export const STATUS_EVENT_MKT = ['Lead', 'Prospect', 'Approval', 'Quotation Terkirim', 'Deal', 'Event Done', 'Lost'] as const

/** Kanban columns (:3574). 'Negotiation' was dropped; normEventMkt moves old rows. */
export const PIPE_COLS_MKT = ['Lead', 'Prospect', 'Approval', 'Quotation Terkirim', 'Deal', 'Lost'] as const

/** Stages that still count as an open opportunity (:3588). */
export const TAHAP_TERBUKA_MKT = ['Lead', 'Prospect', 'Approval', 'Quotation Terkirim']

/** Statuses whose value is revenue: closing, invoices, reports (:5000). */
export const STATUS_OMSET_MKT = ['Confirmed', 'Deal', 'Event Done']

/** Follow-up result → the stage it moves the event to; null = no move (:3589-3596). */
export const HASIL_FU_MKT: Record<string, string | null> = {
  'Tertarik / kebutuhan jelas': 'Prospect',
  'Nego harga': 'Quotation Terkirim',
  'Quotation dikirim': 'Quotation Terkirim',
  'Belum jawab / masih pikir': null,
  'Deal': 'Deal',
  'Lost': 'Lost',
}
export const AKSI_FU_MKT = ['Call', 'WA', 'Meeting', 'Visit', 'Email']

export const JENIS_EVENT_MKT = ['Wedding', 'Corporate Event', 'Birthday', 'Gathering', 'Seminar', 'Launching', 'Competition', 'Private Party', 'Collaboration Event', 'Compliment', 'Lainnya']
// The team adds its own types on Database Klien › Pengaturan (`jenisEvent` in Marketing's settings document). The
// built-in ones stay: the offers and the status colours know them by name. "Lainnya" (typed by hand) is always last.
export const MAKS_NAMA_JENIS_MKT = 40
const samaJenis = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
/** The types the team added: trimmed, once each, none that is built in. */
export function jenisTambahanMkt(v: unknown): string[] {
  return (Array.isArray(v) ? v : []).reduce<string[]>((ada, x) => {
    const n = String(x ?? '').trim()
    return n && ![...JENIS_EVENT_MKT, ...ada].some(j => samaJenis(j, n)) ? [...ada, n] : ada
  }, [])
}
/** The choices of an event's type. `terpilih` keeps the value of an event whose type was removed since. */
export function daftarJenisEventMkt(tambahan: unknown, terpilih = ''): string[] {
  const semua = [...JENIS_EVENT_MKT.filter(j => j !== 'Lainnya'), ...jenisTambahanMkt(tambahan)]
  if (terpilih && terpilih !== 'Lainnya' && !semua.includes(terpilih)) semua.push(terpilih)
  return [...semua, 'Lainnya']
}
/** Why a new type cannot be added; '' when it can. */
export function salahJenisEventMkt(nama: string, tambahan: unknown): string {
  const n = nama.trim()
  if (!n) return 'Isi nama jenisnya.'
  if (n.length > MAKS_NAMA_JENIS_MKT) return `Paling panjang ${MAKS_NAMA_JENIS_MKT} huruf.`
  return daftarJenisEventMkt(tambahan).some(j => samaJenis(j, n)) ? 'Jenis itu sudah ada di daftar.' : ''
}
export const SOURCE_CLIENT_MKT = ['Instagram', 'TikTok', 'Walk In', 'Referral', 'Google', 'Website', 'Repeat Customer', 'Event Organizer', 'Komunitas', 'Wedding', 'Corporate']
export const DIVISI_MKT = ['Kitchen', 'Bar', 'Floor', 'Design', 'Event', 'Security']
/** Seed of the F&B formats; the live list is `fbFormats` (:3613). */
export const FORMAT_FB_BAWAAN = ['Prasmanan', 'Set Menu', 'Coffee Break', 'Nasi Kotak']

/** Pengakuan Omset (:10104-10109). Empty is a STATE, never a third choice (F.2). */
export const MENU_FIX_MKT = [
  { v: 'tetap', t: 'Menu sudah ditetapkan', d: 'Paketnya disepakati sebelum hari-H. Omsetnya diakui untuk Marketing — di Finance → Breakdown Sumber Omset barisnya menyebut kasir yang menginput, dan saldo omset kasir itu dipotong sebesar nilainya.' },
  { v: 'ditempat', t: 'Menu dipilih di tempat', d: 'Tamu memesan sendiri di meja pada hari-H. Omsetnya tetap diakui kasir yang melayani — tidak ada kasir yang dipotong, dan barisnya di Breakdown tidak memakai pilihan kasir.' },
] as const
export const MENU_FIX_KOSONG_MKT = 'Selama belum dipilih, Finance tidak bisa tahu apakah omset acara ini memotong kasir atau tidak.'
export const menuFixMkt = (o?: { menuFix?: unknown } | null) => {
  const v = String(o?.menuFix ?? '')
  return MENU_FIX_MKT.some(x => x.v === v) ? v : ''
}

/** Business rules (:3399-3420), merged under the stored `settings` document. */
export const SETTING_MKT_BAWAAN = {
  dpPercent: 50, pb1: 10, serviceCharge: 5, fuTarget: 10,
  kwPrefix: 'KW/LM/2026/', kwSeq: 1, waBooking: '6285365234898', fuNextDays: 3, staleDays: 7,
}
export type SettingsMkt = typeof SETTING_MKT_BAWAAN & { freeTemplate?: string, [k: string]: unknown }

/** Deal/Confirmed events close themselves from H+2 (:4703). */
export const TENGGANG_TUTUP_MKT = 2

// ---------------------------------------------------------------- records

export interface UserMkt {
  id: string
  name: string
  role?: string
  active?: boolean
  div?: string
  jabatan?: string
  hp?: string
  /** Per-person override of the role matrix, {view: 0|1|2}. */
  acc?: Record<string, number>
  updatedAt?: number
}

/** What was done for one birthday of a client (module Ulang Tahun Klien). Stored on the client row, one year at a time. */
export interface UltahMkt {
  /** The year of that birthday: a note of an earlier year says nothing about the next one. */
  tahun: number
  /** The day the greeting went out, YYYY-MM-DD, and by whom. */
  ucap?: string
  ucapOleh?: string
  /** The gift: prepared, or handed over. */
  hadiah?: 'siap' | 'beri'
}

export interface ClientMkt {
  id: string
  /** The client's own code, "LM-00042" (utils/klien-kode.ts): given when the client is added, never changed. */
  kode?: string
  nama: string
  perusahaan?: string
  pic?: string
  hp?: string
  email?: string
  ig?: string
  alamat?: string
  source?: string
  mktPIC?: string
  birthday?: string
  ultah?: UltahMkt
  nextFU?: string
  catatan?: string
  // ---- profile asked by marketing (Dec 2026, utils/marketing-profil.ts) ----
  /** Job title of the contact person. */
  jabatan?: string
  /** May we send promotions on WhatsApp: 'ya' / 'tidak'; absent = not asked yet. Broadcast only sends to 'ya'. */
  izinWa?: 'ya' | 'tidak' | ''
  industri?: string
  /** Company anniversary, "MM-DD" (no year). */
  hut?: string
  /** What was done for the company anniversary of one year (greeting), like `ultah` for the person. */
  hutCatatan?: UltahMkt
  /** Events the company holds every year, comma separated ("Bukber, Gathering akhir tahun"). */
  acaraRutin?: string
  /** "Sponsor", "Branding" or both (utils/klien-kemitraan.ts). */
  kemitraan?: string
  /** Per recurring event (and "HUT perusahaan"): is the team reminded, and its month (and day, when known) when it has no season. */
  pengingatAcara?: Record<string, { ingat: boolean, bulan?: number, tanggal?: number, ulang?: 1 | 3 | 6, catatan?: string }>
  /** Usual group size (people). */
  paxBiasa?: number | ''
  /** Broadcasts (utils/marketing-siaran.ts) by id: the day it was sent or skipped, by whom; `hasil` absent = sent. */
  siaran?: Record<string, { tgl: string, oleh?: string, hasil?: 'lewati' | 'stop' }>
  /** Records merged into this one (utils/marketing-gabung.ts), as they were before they were deleted. */
  gabungan?: GabunganMkt[]
  createdAt?: string
  lastContact?: string
  /** Legacy: clients born as a Lead carry these; stages live on events. */
  status?: string
  pipeCol?: string
  updatedAt?: number
}

/** One client record that was merged into another: the day, by whom, and the whole row as it was. */
export interface GabunganMkt { id: string, tgl: string, oleh: string, data: Record<string, unknown> }

export interface PembayaranMkt { id?: string, no?: string, type?: string, amount?: number | string, method?: string, at?: string, receipt?: unknown, receiptUrl?: string, verified?: boolean, by?: string, dariDpForm?: boolean }
export type DetailEventMkt = Record<string, unknown>

/** One DP proof row of a VIP reservation (vipBuktiList). */
export interface BuktiVipMkt { id: string, nominal?: number | string, metode?: string, name?: string, key?: string, url?: string, by?: string, at?: string | number }

/** A supporting document (MoU, archive) on a VIP reservation or an offer letter. */
export interface LampiranMkt { key: string, name: string, size?: number, at?: string | number, by?: string }

/** One Reservasi VIP row (D.14). */
export interface VipMkt {
  id: string
  jenis?: string
  nominal?: number | string
  menuFix?: string
  nama?: string
  clientId?: string
  perusahaan?: string
  hp?: string
  tanggal?: string
  jamMulai?: string
  jamSelesai?: string
  paxMin?: number | string
  paxMax?: number | string
  layoutReq?: string
  tv?: boolean
  speaker?: boolean
  catatan?: string
  meja?: string[]
  mktPIC?: string
  resId?: string
  bukti?: BuktiVipMkt[]
  lampiran?: LampiranMkt[]
  batalAt?: string
  batalOleh?: string
  createdBy?: string
  createdAt?: string
  updatedAt?: number
}

/** One design/video request (D.13). Stays here; Konten only reads it. */
export interface RequestDesainMkt {
  id: string
  jenis?: string
  judul?: string
  brief?: string
  acara?: string
  deadline?: string
  prioritas?: string
  brand?: string
  brandNama?: string
  pic?: string
  picNama?: string
  platforms?: string[]
  /**
   * `GET /state` sends each photo as a stub — no `v`, `dipangkas: true`
   * (laksamana-api#341); the photos come from GET /design-requests/{id}.
   */
  refs?: { t: string, v: string, n?: string, dipangkas?: boolean }[]
  by?: string
  byNama?: string
  at?: string
  batalAt?: string
  updatedAt?: number
}

/** One DP row of a `vip-<id>` Reservasi record (vipDpsUntukReservasi). */
export interface DpVipMkt {
  id: string
  vipBuktiId?: string
  amount?: number
  method?: string
  proofData?: string
  proofName?: string
  by?: string
  at?: number
  [k: string]: unknown
}

/** Surat Penawaran on the event row (penawaranCard, :10088-10190). */
export interface PenawaranMkt {
  status?: string
  noSurat?: string
  validUntil?: string
  file?: { key?: string, name?: string, size?: number, at?: string | number, by?: string }
  /** Other documents beside the letter (MoU, archive); never part of the approval. */
  lampiran?: LampiranMkt[]
  note?: string
  revisiKe?: number
  revisiAlasan?: string
  revisiRiwayat?: { ke?: number, status?: string, alasan?: string, at?: string | number, by?: string, note?: string, sebelumnya?: Record<string, unknown> }[]
  sentAt?: string | number
  sentBy?: string
  sentVia?: string
  submittedBy?: string
  submittedAt?: string | number
  decidedBy?: string
  decidedAt?: string | number
  rejectNote?: string
  approvedBy?: string
  approvedAt?: string | number
}

export interface EventMkt {
  id: string
  clientId: string
  nama: string
  jenis?: string
  tanggal?: string
  tanggalSelesai?: string
  status: string
  pipeCol?: string
  mktPIC?: string
  pax?: number | string
  menuFix?: string
  invoiceSent?: boolean
  dpPercent?: number
  nextFU?: string
  createdAt?: string
  detail?: DetailEventMkt
  payments?: PembayaranMkt[]
  tasks?: Record<string, unknown>
  penawaran?: PenawaranMkt
  updatedAt?: number
}

export interface FollowupMkt {
  id: string
  clientId: string
  eventId?: string
  by?: string
  action?: string
  hasil?: string
  note?: string
  at: string
  next?: string
  updatedAt?: number
}

export interface AktivitasMkt { id?: string, refType?: string, refId?: string, action?: string, detail?: string, by?: string, at?: string }

// ---------------------------------------------------------------- access matrix
// One number per (screen, role): 0 Tak Terlihat · 1 Lihat · 2 Boleh Ubah
// (:3870-3966). Actions are tied to ONE screen (ACTION_VIEW); "may I do X" =
// edit level on that screen. Super Admin is always full.

export type LevelMkt = 0 | 1 | 2
export const OPSI_LEVEL_MKT = [{ value: 0, label: 'Tak Terlihat' }, { value: 1, label: 'Lihat' }, { value: 2, label: 'Boleh Ubah' }]

/** Every matrix row, in NAV_DEF order incl. the hidden `events`, `brief`, `users` (:4826-4900). Task Divisi & Template Task were removed (owner request, Nov 2026). */
export const VIEW_KEYS_MKT = ['dashboard', 'calendar', 'pipeline', 'events', 'brief', 'vip', 'designreq', 'kalkulator', 'invoices', 'approvals', 'purchasing', 'perfomset', 'reports', 'crm', 'katalog', 'notifications', 'staff', 'settings', 'timeline', 'users']

/** Roles and the screens each opens by default (:3620-3626). */
export const ROLES_MKT: Record<string, { t: string, nav: string[] }> = {
  super_admin: { t: 'Super Admin', nav: ['dashboard', 'crm', 'pipeline', 'events', 'vip', 'katalog', 'brief', 'kalkulator', 'calendar', 'invoices', 'staff', 'approvals', 'perfomset', 'reports', 'timeline', 'notifications', 'purchasing', 'users', 'settings'] },
  marketing: { t: 'Marketing', nav: ['dashboard', 'crm', 'pipeline', 'events', 'vip', 'katalog', 'brief', 'kalkulator', 'calendar', 'invoices', 'staff', 'perfomset', 'reports', 'timeline', 'notifications', 'purchasing', 'settings'] },
  finance: { t: 'Finance', nav: ['dashboard', 'crm', 'events', 'vip', 'katalog', 'brief', 'kalkulator', 'calendar', 'invoices', 'staff', 'perfomset', 'reports', 'timeline', 'notifications', 'purchasing', 'settings'] },
  manager: { t: 'Manager / Approver', nav: ['dashboard', 'crm', 'pipeline', 'events', 'vip', 'katalog', 'brief', 'kalkulator', 'calendar', 'invoices', 'staff', 'approvals', 'perfomset', 'reports', 'timeline', 'notifications', 'purchasing', 'settings'] },
  operational: { t: 'Operational', nav: ['dashboard', 'events', 'brief', 'kalkulator', 'calendar', 'staff', 'notifications', 'settings'] },
}

/** Empty role = a valid state: not yet allowed in (:3632-3635). */
export const namaRoleMkt = (role?: string) => (role ? ROLES_MKT[role]?.t ?? role : 'Belum ada akses')

/** Action → the screen that owns it. ORDER MATTERS: see permBawaanMkt (:3877-3885). */
export const ACTION_VIEW_MKT: Record<string, string> = {
  edit_client: 'crm', del_client: 'crm', del_event: 'events', edit_event: 'events',
  verify_payment: 'invoices', approve: 'approvals', manage_users: 'users',
  edit_staff: 'staff',
  edit_vip: 'vip', edit_designreq: 'designreq', edit_katalog: 'katalog',
}

/**
 * The default level of a role on a screen, used while the matrix was never
 * saved (:3891-3923). Only the FIRST action mapped to the screen counts — so
 * del_client (false for all) sits after edit_client.
 */
export function permBawaanMkt(role: string | undefined, view: string): LevelMkt {
  if (role === 'super_admin') return 2
  const r = role ?? ''
  const edit: Record<string, boolean> = {
    edit_client: r === 'marketing',
    del_client: false,
    del_event: false,
    edit_event: ['marketing', 'manager'].includes(r),
    verify_payment: r === 'finance',
    approve: r === 'manager',
    manage_users: false,
    edit_staff: ['marketing', 'manager'].includes(r),
    edit_vip: ['marketing', 'manager'].includes(r),
    edit_designreq: ['marketing', 'manager'].includes(r),
    edit_katalog: ['marketing', 'manager'].includes(r),
  }
  const action = Object.keys(ACTION_VIEW_MKT).find(a => ACTION_VIEW_MKT[a] === view)
  if (action && edit[action]) return 2
  return ROLES_MKT[r]?.nav.includes(view) ? 1 : 0
}

export const permBawaanRoleMkt = (role: string) =>
  Object.fromEntries(VIEW_KEYS_MKT.map(v => [v, permBawaanMkt(role, v)])) as Record<string, number>

export type RoleAccMkt = Record<string, Record<string, number>>

/** Old nav[]/perms[] arrays → a matrix row (:2328-2337). */
function dariNavLama(nav: unknown, perms: unknown): Record<string, number> {
  return Object.fromEntries(VIEW_KEYS_MKT.map((v) => {
    const action = Object.keys(ACTION_VIEW_MKT).find(a => ACTION_VIEW_MKT[a] === v)
    const edit = !!action && Array.isArray(perms) && perms.includes(action)
    return [v, edit ? 2 : (Array.isArray(nav) && nav.includes(v) ? 1 : 0)]
  }))
}

/**
 * The stored matrix brought up to date, as normalizeState did (:2597-2620):
 * built from the old roleNav/rolePerms when roleAcc was never saved, and every
 * screen added since filled with its role default.
 */
export function normRoleAccMkt(roleAcc: unknown, roleNav?: unknown, rolePerms?: unknown): RoleAccMkt {
  let acc: RoleAccMkt = {}
  if (roleAcc && typeof roleAcc === 'object' && !Array.isArray(roleAcc)) acc = structuredClone(roleAcc as RoleAccMkt)
  else if (roleNav || rolePerms) {
    const nav = (roleNav ?? {}) as Record<string, unknown>
    const perms = (rolePerms ?? {}) as Record<string, unknown>
    for (const r of new Set([...Object.keys(nav), ...Object.keys(perms)])) acc[r] = dariNavLama(nav[r], perms[r])
  }
  for (const [r, row] of Object.entries(acc)) {
    if (!row || typeof row !== 'object') continue
    for (const v of VIEW_KEYS_MKT) if (typeof row[v] !== 'number') row[v] = permBawaanMkt(r, v)
  }
  return acc
}

/** A user row brought up to date (:2617-2628): missing screens filled, old nav/perms moved to acc. */
export function normUserMkt(u: UserMkt & { nav?: unknown, perms?: unknown }): UserMkt {
  const { nav, perms, ...rest } = u
  let acc = rest.acc && typeof rest.acc === 'object' ? { ...rest.acc } : undefined
  if (!acc && (Array.isArray(nav) || Array.isArray(perms))) acc = dariNavLama(nav, perms)
  if (acc) for (const v of VIEW_KEYS_MKT) if (typeof acc[v] !== 'number') acc[v] = permBawaanMkt(rest.role, v)
  return acc ? { ...rest, acc } : rest
}

/** A role's row: the saved matrix overrides the defaults; Super Admin always full (:3895-3898). */
export function roleAccMkt(roleAcc: RoleAccMkt, role?: string): Record<string, number> {
  if (role === 'super_admin') return Object.fromEntries(VIEW_KEYS_MKT.map(v => [v, 2]))
  const row = role ? roleAcc[role] : undefined
  return row && typeof row === 'object' ? row : permBawaanRoleMkt(role ?? '')
}

/** A person's levels: their own override, else their role's (:3906-3910). */
export function userAccMkt(u: UserMkt | null | undefined, roleAcc: RoleAccMkt): Record<string, number> {
  if (!u) return {}
  if (u.role === 'super_admin') return roleAccMkt(roleAcc, 'super_admin')
  return u.acc && typeof u.acc === 'object' ? u.acc : roleAccMkt(roleAcc, u.role)
}

/** Level on one screen (:3952-3957). VIEW_TERBUKA is empty since 7 Sep 2026, so no floor. */
export function viewPermMkt(view: string, u: UserMkt | null | undefined, roleAcc: RoleAccMkt): LevelMkt {
  const v = userAccMkt(u, roleAcc)[view]
  return (v === 1 || v === 2 ? v : 0)
}

/** May this person do `action` (old can(), :3967). */
export function bolehAksiMkt(action: string, u: UserMkt | null | undefined, roleAcc: RoleAccMkt): boolean {
  if (!u) return false
  if (u.role === 'super_admin') return true
  const view = ACTION_VIEW_MKT[action]
  return !!view && viewPermMkt(view, u, roleAcc) >= 2
}

/**
 * May this person open a screen (go(), :4959-4986). Merged screens: Sales
 * Pipeline also opens on the `events` row, Pegawai & Akses on `users`. The
 * event detail page has no row and is open to anyone in the module.
 */
export function bolehBukaMkt(view: string, u: UserMkt | null | undefined, roleAcc: RoleAccMkt): boolean {
  if (view === 'event') return !!u
  const lihat = (v: string) => viewPermMkt(v, u, roleAcc) >= 1
  if (view === 'pipeline') return lihat('pipeline') || lihat('events')
  if (view === 'staff') return lihat('staff') || lihat('users')
  return lihat(view)
}

/** True when the person has at least one screen at all (:4987-4993 "Akses belum aktif"). */
export const punyaLayarMkt = (u: UserMkt | null | undefined, roleAcc: RoleAccMkt) =>
  VIEW_KEYS_MKT.some(v => viewPermMkt(v, u, roleAcc) >= 1)

/**
 * Is this person on the Marketing team (:20062-20076): a whole word
 * marketing/sales/penjualan in their Office title (or division).
 */
export function timMarketing(u?: UserMkt | null): boolean {
  const kata = String(u?.jabatan || u?.div || '').trim().toLowerCase().split(/[^a-z0-9]+/i).filter(Boolean)
  return kata.includes('marketing') || kata.includes('sales') || kata.includes('penjualan')
}

// ---------------------------------------------------------------- dates
// All dates are local wall-clock 'YYYY-MM-DD' (F.9: never toISOString()).

/** Whole days from `dari` to `ke` (both 'YYYY-MM-DD'); same as old daysBetween (:3466). */
export const hariAntaraMkt = (dari: string, ke: string) => Math.round((Date.parse(ke) - Date.parse(dari)) / 86_400_000)

/** End date of an event; one-day events have no tanggalSelesai (:3481). */
export const tglSelesaiEvent = (e?: EventMkt | null) => e?.tanggalSelesai || e?.tanggal || ''
export const multiHariEvent = (e?: EventMkt | null) => !!(e?.tanggal && e.tanggalSelesai && e.tanggalSelesai > e.tanggal)

/** Does the event touch this day (calendar draws a two-day event on BOTH days, :3485-3492). */
export function eventPadaTgl(e: EventMkt | null | undefined, tgl: string): boolean {
  if (!e?.tanggal || !tgl) return false
  const a = e.tanggal
  let b = tglSelesaiEvent(e)
  if (b < a) b = a
  return tgl >= a && tgl <= b
}

/** The type to SHOW: "Lainnya" is a marker for the typed text (:3598-3602). */
export function jenisEvent(e?: EventMkt | null): string {
  const j = e?.jenis ?? ''
  if (j !== 'Lainnya') return j
  return String(e?.detail?.jenisLain ?? '').trim() || 'Lainnya'
}

/** Typed-name confirmation for permanent deletes: spaces/nbsp folded, case-insensitive (:6459-6462, F.7). */
export function namaCocok(a: unknown, b: unknown): boolean {
  const n = (x: unknown) => String(x ?? '').replace(/[\s\u00A0]+/g, ' ').trim().toLowerCase()
  return n(a) === n(b)
}

/** A phone number's digits in the local form: "+62 812…", "62 0812…" and "812…" all read "0812…". */
function hpLokalMkt(t: unknown): string {
  const d = String(t ?? '').replace(/\D+/g, '')
  if (d.startsWith('62')) return `0${d.slice(2).replace(/^0+/, '')}`
  return d.startsWith('8') ? `0${d}` : d
}

/**
 * What two phone numbers are the same by (:5706-5710, widened 24 Dec 2026): digits only, 62… = 0…, and a mobile
 * number typed without its 0. '' when too short to be a number (fewer than 8 digits), so "-" or "0" match nobody.
 */
export function hpKunci(t: unknown): string {
  const d = hpLokalMkt(t)
  return d.length >= 8 ? d : ''
}

/** Clients that already hold this number, except `kecuali` (the one being edited). None for a number too short to be one. */
export function klienSeHpMkt(clients: ClientMkt[], hp: unknown, kecuali = ''): ClientMkt[] {
  const k = hpKunci(hp)
  return k ? clients.filter(c => c.id !== kecuali && hpKunci(c.hp) === k) : []
}

// ---------------------------------------------------------------- pipeline

/** The kanban column of an event (:6246-6256): Confirmed shows as Deal. */
export function kolomPipeMkt(e: EventMkt): string {
  if (e.status === 'Event Done') return 'Event Done'
  if (e.pipeCol) return e.pipeCol
  if (e.status === 'Confirmed') return 'Deal'
  return (PIPE_COLS_MKT as readonly string[]).includes(e.status) ? e.status : 'Lead'
}

export const penStatusMkt = (e?: EventMkt | null) => e?.penawaran?.status || null

/**
 * The ONE rule for moving to Quotation Terkirim, used by drag AND the stage
 * picker (:6380-6389, F.3): the offer letter must be approved first. '' = allowed.
 */
export function pindahBolehMkt(e: EventMkt, tujuan: string): string {
  if (tujuan !== 'Quotation Terkirim') return ''
  const st = penStatusMkt(e)
  if (st === 'Disetujui') return ''
  if (st === 'Menunggu Approval') return 'Surat Penawaran masih menunggu keputusan manajemen di Approval Flow.'
  if (st === 'Ditolak') return 'Surat Penawaran ditolak manajemen. Perbaiki lalu ajukan ulang dari kartu Penawaran.'
  return 'Surat Penawaran belum diajukan. Ajukan dulu dari kartu Penawaran di detail event.'
}

/** Stages where an opportunity is closed: nobody chases it any more, so it carries no follow-up date. */
export const TAHAP_TUTUP_MKT = ['Deal', 'Lost']

/**
 * What one follow-up result does to its event's stage (HASIL_FU_MKT), under the board's own rule
 * (pindahBolehMkt): Quotation Terkirim needs an approved offer letter, from the follow-up sheet too
 * (24 Dec 2026: "Nego harga" moved an unapproved offer past Approval Flow). The follow-up itself is
 * still logged; only the stage stays. No event (Umum / after-sales) never moves anything.
 * `ke` null = no move; `tolak` = why a move was held back ('' when none was).
 */
export function tahapDariHasilMkt(e: Pick<EventMkt, 'status' | 'penawaran'> | null, hasil: string): { ke: string | null, tolak: string } {
  const tujuan = HASIL_FU_MKT[hasil] ?? null
  if (!e || !tujuan || tujuan === e.status) return { ke: null, tolak: '' }
  const tolak = pindahBolehMkt(e as EventMkt, tujuan)
  return tolak ? { ke: null, tolak } : { ke: tujuan, tolak: '' }
}

/**
 * The client's own follow-up date once one of its opportunities closes (Deal/Lost). A date that is due or
 * past belonged to the chase that just ended: it goes, or the client comes back as an overdue "Follow up
 * klien" row in Antrian Follow Up the moment it has no open opportunity left (24 Dec 2026: rows hundreds
 * of days late). A later date is a nurture call someone planned on purpose: it stays. A date that is not
 * a real day is left alone — the queue already ignores it. null = nothing to change.
 */
export function tutupJadwalKlienMkt(c: Pick<ClientMkt, 'nextFU'> | null | undefined, tahap: string, hari: string): { nextFU: string } | null {
  if (!c || !TAHAP_TUTUP_MKT.includes(tahap)) return null
  const tgl = String(c.nextFU ?? '').trim().slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(tgl) && tgl <= hari ? { nextFU: '' } : null
}

/**
 * Where a result logged as "Umum / after-sales" (no event) leaves the pipeline: nowhere. Results that would
 * move a stage say so before saving, since a "Deal" written here books no event, no revenue and no invoice
 * (24 Dec 2026: two clients marked Deal this way never reached the Deal column). '' = nothing to warn.
 */
export function peringatanUmumMkt(hasil: string, adaPeluang: boolean): string {
  const tujuan = HASIL_FU_MKT[hasil] ?? null
  if (!tujuan) return ''
  if (tujuan === 'Deal') {
    return 'Hasil Deal di sini hanya masuk riwayat klien: tidak ada event di kolom Deal, omsetnya tidak terhitung, dan invoice tidak bisa terbit. '
      + (adaPeluang
        ? 'Kalau yang deal adalah event yang sedang dikejar, pilih event itu di atas; kalau acaranya baru, catat sebagai peluang baru.'
        : 'Kalau klien setuju mengadakan acara, catat sebagai peluang baru.')
  }
  if (tujuan === 'Lost') {
    return adaPeluang
      ? 'Hasil Lost di sini hanya masuk riwayat klien; event-nya tetap terbuka di Pipeline. Kalau yang batal adalah event itu, pilih event-nya di atas.'
      : 'Hasil Lost di sini hanya masuk riwayat klien. Tidak ada event yang berubah.'
  }
  return 'Follow up umum tidak menggerakkan Pipeline. Kalau klien tertarik dengan acara tertentu, catat sebagai peluang baru supaya bisa dikejar sampai Deal.'
}

/**
 * The required "core" fields of D.1 Informasi Dasar — the fields before its
 * first heading (missingBasic, :6529-6538; EVENT_SCHEMA :3973-4005). Read from
 * `detail`, a {v} wrapper unwrapped (getVal). #59 brings the whole schema;
 * this list must stay equal to its core part.
 */
const DASAR_WAJIB: { k: string, l: string, syarat?: string }[] = [
  { k: 'nama', l: 'Nama Event' }, { k: 'jenis', l: 'Jenis Event' }, { k: 'fbFormat', l: 'Format F&B' },
  { k: 'tanggal', l: 'Tanggal Event' }, { k: 'tanggalSelesai', l: 'Tanggal Selesai', syarat: 'multiHari' },
  { k: 'mulaiSetup', l: 'Mulai Setup' }, { k: 'tamuDatang', l: 'Tamu Datang / Jam Mulai' }, { k: 'selesai', l: 'Estimasi Selesai' },
  { k: 'pax', l: 'Estimasi Jumlah Tamu (Pax)' }, { k: 'privacy', l: 'Sifat Acara' }, { k: 'area', l: 'Lantai / Area' },
  { k: 'rundown', l: 'Rundown Acara' },
]
/** Kept on the event row by the form; `nama` never reaches detail, so read there it was always "missing". */
const DASAR_DI_BARIS = ['nama', 'jenis', 'tanggal', 'tanggalSelesai', 'pax']
const nilaiDetail = (e: EventMkt, k: string) => {
  const v = (DASAR_DI_BARIS.includes(k) && (e as unknown as Record<string, unknown>)[k]) || e.detail?.[k]
  return v && typeof v === 'object' && 'v' in v ? (v as { v: unknown }).v : v
}
export function kurangDasarMkt(e: EventMkt): string[] {
  return DASAR_WAJIB
    .filter(f => !f.syarat || !!nilaiDetail(e, f.syarat))
    .filter((f) => {
      const v = nilaiDetail(e, f.k)
      return v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) || (f.k === 'pax' && !Number(v))
    })
    .map(f => f.l)
}

/**
 * Moving to Quotation Terkirim or Deal with basic data missing: a reminder,
 * never a block (ingatkanStage, :6541-6545, F.10). '' = nothing to say.
 */
export function ingatTahapMkt(e: EventMkt, tahap: string): string {
  if (!['Quotation Terkirim', 'Deal'].includes(tahap)) return ''
  const k = kurangDasarMkt(e)
  if (!k.length) return ''
  return `Belum terisi: ${k.slice(0, 3).join(', ')}${k.length > 3 ? ` (+${k.length - 3} lagi)` : ''}. Tahapnya tetap naik — lengkapi kalau sempat.`
}

/** The one F&B format an event's to-do comes from, when it is a known format (:5310-5313). */
export function kategoriEventMkt(e: EventMkt, fbFormats: string[]): string[] {
  const f = e.detail?.fbFormat
  return typeof f === 'string' && f && fbFormats.includes(f) ? [f] : []
}

/** Moving to Deal opens a handover task per category, without touching existing ones (genTasks, :4743-4748). */
export function tugasDealMkt(e: EventMkt, fbFormats: string[]): Record<string, unknown> {
  const tasks = { ...(e.tasks ?? {}) }
  for (const k of kategoriEventMkt(e, fbFormats)) {
    if (!tasks[k]) tasks[k] = { status: 'Pending', progress: 0, by: '', at: '' }
  }
  return tasks
}

/** Next follow-up date: today + fuNextDays (:4730). */
export function tglFuBerikut(hari: string, fuNextDays: number): string {
  const d = new Date(`${hari}T00:00:00`)
  d.setDate(d.getDate() + (+fuNextDays || 3))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Event list period (BRIEF_PERIODE + month stepper, :11130-11169). */
export type PeriodeEventMkt = '' | 'upcoming' | 'hari' | 'minggu' | 'bulan' | 'pilih'
/** Daftar Event periods (owner request, Nov 2026): Upcoming first, then this month, then everything. */
export const PERIODE_EVENT_MKT: { value: PeriodeEventMkt, label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' }, { value: 'bulan', label: 'Per bulan' }, { value: '', label: 'Semua' },
]

/** The date range of a period; null = all dates. `bulan` is 'YYYY-MM' for 'pilih'. */
export function rentangPeriodeMkt(p: PeriodeEventMkt, hari: string, bulan: string): { a: string, b: string } | null {
  const f = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
  // Upcoming = today onwards (no end).
  if (p === 'upcoming') return { a: hari, b: '9999-12-31' }
  if (p === 'hari') return { a: hari, b: hari }
  if (p === 'minggu') {
    const d = new Date(`${hari}T00:00:00`)
    const sen = new Date(d)
    sen.setDate(d.getDate() - ((d.getDay() + 6) % 7))
    const min = new Date(sen)
    min.setDate(sen.getDate() + 6)
    return { a: f(sen), b: f(min) }
  }
  if (p === 'bulan' || p === 'pilih') {
    const bl = p === 'pilih' ? (bulan || hari.slice(0, 7)) : hari.slice(0, 7)
    const akhir = new Date(+bl.slice(0, 4), +bl.slice(5, 7), 0)
    return { a: `${bl}-01`, b: `${bl}-${String(akhir.getDate()).padStart(2, '0')}` }
  }
  return null
}

// ---------------------------------------------------------------- tables
// The shared table engine (tblUrut / tblPage, :5451-5530): click a header to
// sort, again to reverse; 10 rows a page; empty values always last.

export interface KolomMkt<T> {
  k: string
  t: string
  /** Sort value; omit = not sortable. */
  v?: (r: T) => unknown
  /** Sorts descending first (amounts, dates). */
  turun?: boolean
  /** The default sort column. */
  def?: boolean
}
export type UrutMkt = { k: string, arah: 1 | -1 }
export const PER_HAL_MKT = 10

/** The default sort: the `def` column, else the first sortable one (:5486-5497). */
export function urutAwalMkt<T>(kolom: KolomMkt<T>[]): UrutMkt | null {
  const bisa = kolom.filter(c => c.v)
  const d = bisa.find(c => c.def) ?? bisa[0]
  return d ? { k: d.k, arah: d.turun ? -1 : 1 } : null
}

/** Numbers as numbers, the rest as text with numeric collation (:5503-5516). */
export function urutMkt<T>(rows: T[], kolom: KolomMkt<T>[], s: UrutMkt | null): T[] {
  const c = s && kolom.find(x => x.k === s.k)
  if (!s || !c?.v) return rows
  const v = c.v
  return rows.slice().sort((a, b) => {
    const va = v(a)
    const vb = v(b)
    const kosongA = va == null || va === ''
    const kosongB = vb == null || vb === ''
    if (kosongA && kosongB) return 0
    if (kosongA) return 1
    if (kosongB) return -1
    const r = typeof va === 'number' && typeof vb === 'number'
      ? va - vb
      : String(va).localeCompare(String(vb), 'id', { numeric: true, sensitivity: 'base' })
    return r * s.arah
  })
}

// ---------------------------------------------------------------- date text

const HARI3 = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

/** "Sen, 7 Okt 2026" — a date ALWAYS names its day (fmtDate, :3473-3476). '' → "—". */
export function tglMkt(d?: string | number): string {
  if (!d) return '—'
  // the server stamps `createdAt` in milliseconds on a row it creates without one
  const x = typeof d === 'number' ? new Date(d) : new Date(`${String(d).slice(0, 10)}T00:00:00`)
  if (Number.isNaN(x.getTime())) return '—'
  return `${HARI3[x.getDay()]}, ${x.getDate()} ${BLN[x.getMonth()]} ${x.getFullYear()}`
}

/** One day, or "start – end" for a multi-day event (fmtRentang, :3501-3504). */
export const rentangTglMkt = (e?: EventMkt | null) =>
  (multiHariEvent(e) ? `${tglMkt(e!.tanggal)} – ${tglMkt(e!.tanggalSelesai)}` : tglMkt(e?.tanggal))

/** "Hari ini" / "H-3" / "lewat" against today. */
export function hMinusMkt(tgl: string | undefined, hari: string): string {
  if (!tgl) return ''
  const rd = hariAntaraMkt(hari, tgl)
  return rd >= 0 ? (rd === 0 ? 'Hari ini' : `H-${rd}`) : 'lewat'
}

// ---------------------------------------------------------------- clients (CRM)
// A client has no status of its own: everything is read from its events (:5600-5615).

export const eventsClientMkt = (events: EventMkt[], id: string) => events.filter(e => e.clientId === id)
export const peluangClientMkt = (events: EventMkt[], id: string) => events.filter(e => e.clientId === id && TAHAP_TERBUKA_MKT.includes(e.status))
export const menangClientMkt = (events: EventMkt[], id: string) => events.filter(e => e.clientId === id && STATUS_OMSET_MKT.includes(e.status))
export const selesaiClientMkt = (events: EventMkt[], id: string) => events.filter(e => e.clientId === id && e.status === 'Event Done')

/** The relation filter of the client table (Database Klien, pages/klien; old :5562-5567, crmData :5582-5594). */
export const OPSI_RELASI_MKT = [
  { value: 'open', label: 'Punya peluang aktif' },
  ...TAHAP_TERBUKA_MKT.map(s => ({ value: `stage:${s}`, label: `↳ tahap ${s}` })),
  { value: 'deal', label: 'Pernah deal' },
  { value: 'repeat', label: 'Repeat customer' },
  { value: 'nodeal', label: 'Belum pernah deal' },
]

export function saringClientMkt(clients: ClientMkt[], events: EventMkt[], f: { q: string, rel: string, source: string }): ClientMkt[] {
  const q = f.q.trim().toLowerCase()
  // A number is found however it was typed or stored: "62812", "+62 812" and "0812" find the same client.
  const qHp = /^[\d\s+().-]+$/.test(q) ? String(q).replace(/\D+/g, '').replace(/^62/, '0') : ''
  return clients.filter((c) => {
    const r = f.rel
    if (r === 'open' && !peluangClientMkt(events, c.id).length) return false
    if (r.startsWith('stage:')) {
      const s = r.slice(6)
      if (!events.some(e => e.clientId === c.id && e.status === s)) return false
    }
    if (r === 'deal' && !menangClientMkt(events, c.id).length) return false
    if (r === 'repeat' && selesaiClientMkt(events, c.id).length < 2) return false
    if (r === 'nodeal' && menangClientMkt(events, c.id).length) return false
    if (f.source && c.source !== f.source) return false
    // The PIC too: a company client whose Nama repeats the company is listed under its PIC's name (orangMkt).
    if (q && !`${c.kode || ''} ${c.nama} ${c.perusahaan || ''} ${c.pic || ''} ${c.hp || ''} ${c.email || ''} ${c.ig || ''}`.toLowerCase().includes(q)
      && !(qHp.length >= 4 && hpLokalMkt(c.hp).includes(qHp))) return false
    return true
  })
}

// ---- Export / Import Excel (CSV) — one column list both ways (:5662-5695) ----

/**
 * `b` = field; columns without `b` are read-once notes, written but never read back. `baca` turns the
 * cell into the stored value (null = unreadable: reported, the old value kept); `tulis` writes it.
 */
export interface KolomCsvClient {
  k: string
  b?: keyof ClientMkt
  baca?: (v: string) => string | number | null
  tulis?: (c: ClientMkt) => string | number
}
export const KOLOM_CSV_CLIENT: KolomCsvClient[] = [
  { k: 'ID', b: 'id' },
  // Written, never read back: a code is given by the system (utils/klien-kode.ts), not typed in a file.
  { k: 'Kode Klien', tulis: c => c.kode ?? '' },
  { k: 'Nama', b: 'nama' },
  // "Perorangan" or "-" in the cell means no company: stored empty, like the client form does.
  { k: 'Perusahaan', b: 'perusahaan', baca: v => perusahaanMkt({ perusahaan: v }), tulis: c => perusahaanMkt(c) },
  { k: 'PIC Client', b: 'pic' },
  { k: 'Jabatan', b: 'jabatan' },
  { k: 'No. HP', b: 'hp' },
  { k: 'Izin WA', b: 'izinWa', baca: bacaIzinWaMkt, tulis: c => tulisIzinWaMkt(c.izinWa) },
  { k: 'Email', b: 'email' }, { k: 'Instagram', b: 'ig' }, { k: 'Alamat', b: 'alamat' },
  { k: 'Industri', b: 'industri', baca: bacaIndustriMkt },
  { k: 'HUT Perusahaan', b: 'hut', baca: bacaHutMkt, tulis: c => tulisHutMkt(c.hut) },
  { k: 'Acara Rutin', b: 'acaraRutin', baca: v => tulisAcaraRutinMkt(bacaAcaraRutinMkt(v)) },
  { k: 'Jumlah Orang', b: 'paxBiasa', baca: bacaPaxMkt },
  { k: 'Kerja Sama', b: 'kemitraan', baca: tulisKemitraanMkt },
  { k: 'Source', b: 'source' }, { k: 'Marketing PIC', b: 'mktPIC' }, { k: 'Tanggal Lahir', b: 'birthday' },
  { k: 'Next Follow Up', b: 'nextFU' }, { k: 'Catatan', b: 'catatan' },
  { k: 'Jumlah Event' }, { k: 'Peluang Aktif' }, { k: 'Total Spending' }, { k: 'Tingkat' }, { k: 'Keaktifan' },
]
/** Header names compared lower-case, letters and digits only (:5700). */
export const kunciKolomCsv = (s: unknown) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '')

/** Rows → CSV text with the `sep=,` line Excel (id-ID) needs (:5738-5746); unduhCsv adds the BOM. */
export const csvTeksMkt = (baris: unknown[][]) =>
  `sep=,\r\n${baris.map(r => r.map(sel => `"${String(sel ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n')}`

/** Quote-aware CSV reader; separator from `sep=` or guessed from the header (:5751-5791). */
export function bacaCsvMkt(teks: string): string[][] {
  let t = String(teks || '').replace(/^\uFEFF/, '')
  let pisah = ''
  const m = /^sep=(.)\r?\n/i.exec(t)
  if (m) {
    pisah = m[1]!
    t = t.slice(m[0].length)
  }
  if (!pisah) {
    const kepala = t.split(/\r?\n/)[0] ?? ''
    const hit: Record<string, number> = { ',': 0, ';': 0, '\t': 0 }
    let luar = true
    for (const ch of kepala) {
      if (ch === '"') luar = !luar
      else if (luar && hit[ch] !== undefined) hit[ch]++
    }
    pisah = [',', ';', '\t'].sort((a, b) => hit[b]! - hit[a]!)[0]!
    if (!hit[pisah]) pisah = ','
  }
  const baris: string[][] = []
  let sel = ''
  let row: string[] = []
  let dalam = false
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]!
    if (dalam) {
      if (ch === '"') {
        if (t[i + 1] === '"') {
          sel += '"'
          i++
        }
        else dalam = false
      }
      else sel += ch
    }
    else if (ch === '"') dalam = true
    else if (ch === pisah) {
      row.push(sel)
      sel = ''
    }
    else if (ch === '\n') {
      row.push(sel)
      baris.push(row)
      row = []
      sel = ''
    }
    else if (ch !== '\r') sel += ch
  }
  if (sel !== '' || row.length) {
    row.push(sel)
    baris.push(row)
  }
  return baris.filter(r => r.some(x => String(x).trim() !== ''))
}

/** Tiered match: ID (certain), then phone (natural key), then name (:5877-5884). */
export function cariClientMkt(clients: ClientMkt[], id: string, hp: string, nama: string): ClientMkt | null {
  if (id) {
    const c = clients.find(x => x.id === id)
    if (c) return c
  }
  const k = hpKunci(hp)
  if (k) {
    const c = clients.find(x => hpKunci(x.hp) === k)
    if (c) return c
  }
  const n = nama.trim().toLowerCase()
  return clients.find(x => String(x.nama || '').trim().toLowerCase() === n) ?? null
}

export interface RencanaImporMkt {
  baru: { c: Partial<ClientMkt>, n: number }[]
  ubah: { c: ClientMkt, nilai: Partial<ClientMkt>, beda: string[], n: number }[]
  sama: string[]
  lewat: { n: number, sebab: string }[]
  ingat: string[]
}

/**
 * Read an import file into a plan, changing nothing (crmImportBaca, :5810-5871).
 * A column absent from the file is not touched; an empty Marketing PIC keeps the
 * old one (new rows: me); an unknown PIC name is reported and the old one kept.
 * Returns {judul, pesan} when the file cannot be used.
 */
export function rencanaImporClient(baris: string[][], clients: ClientMkt[], users: UserMkt[], sayaId: string): RencanaImporMkt | { judul: string, pesan: string } {
  if (baris.length < 2) return { judul: 'Berkas kosong', pesan: 'Tidak ada satu baris data pun di bawah baris judul.' }
  const kepala = baris[0]!.map(kunciKolomCsv)
  const idx: Partial<Record<keyof ClientMkt, number>> = {}
  for (const kol of KOLOM_CSV_CLIENT) {
    if (!kol.b) continue
    const i = kepala.indexOf(kunciKolomCsv(kol.k))
    if (i >= 0) idx[kol.b] = i
  }
  if (idx.nama === undefined) {
    return { judul: 'Kolom Nama tidak ditemukan', pesan: `Berkas ini berjudul kolom: ${baris[0]!.slice(0, 8).join(', ')}. Ekspor dulu dari tombol Export Excel supaya judul kolomnya benar.` }
  }
  const userId = (nama: string) => {
    const x = nama.trim().toLowerCase()
    return x ? users.find(u => String(u.name || '').trim().toLowerCase() === x)?.id ?? '' : ''
  }
  const out: RencanaImporMkt = { baru: [], ubah: [], sama: [], lewat: [], ingat: [] }
  /** Numbers of the rows that will become new clients, so a second row with one is not a second client. */
  const hpBaru = new Map<string, number>()
  baris.slice(1).forEach((r, i) => {
    const no = i + 2
    const amb = (b: keyof ClientMkt) => (idx[b] === undefined ? '' : String(r[idx[b]!] ?? '').trim())
    const nama = amb('nama')
    if (!nama) {
      out.lewat.push({ n: no, sebab: 'kolom Nama kosong' })
      return
    }
    const lama = cariClientMkt(clients, amb('id'), amb('hp'), nama)
    const nilai: Record<string, string | number> = {}
    for (const kol of KOLOM_CSV_CLIENT) {
      if (!kol.b || kol.b === 'id' || idx[kol.b] === undefined) continue
      let v: string | number = amb(kol.b)
      if (kol.baca) {
        const dibaca = kol.baca(v)
        if (dibaca === null) {
          out.ingat.push(`Baris ${no}: ${kol.k} "${v}" tidak terbaca — isinya tidak diubah.`)
          continue
        }
        v = dibaca
      }
      if (kol.b === 'mktPIC') {
        if (!v) {
          nilai.mktPIC = lama ? (lama.mktPIC || '') : sayaId
          continue
        }
        const id = userId(String(v))
        if (!id) {
          out.ingat.push(`Baris ${no}: Marketing PIC "${v}" tidak ada di daftar pegawai — PIC lamanya dipertahankan.`)
          nilai.mktPIC = lama ? (lama.mktPIC || '') : sayaId
          continue
        }
        v = id
      }
      nilai[kol.b] = v
    }
    if (lama) {
      const beda = Object.keys(nilai).filter(k => String(lama[k as keyof ClientMkt] ?? '') !== String(nilai[k]))
      if (!beda.length) out.sama.push(lama.nama)
      else out.ubah.push({ c: lama, nilai: nilai as Partial<ClientMkt>, beda, n: no })
    }
    else {
      const k = hpKunci(nilai.hp)
      const awal = k ? hpBaru.get(k) : undefined
      if (awal) {
        out.lewat.push({ n: no, sebab: `No. HP sama dengan baris ${awal} — satukan dulu di berkasnya` })
        return
      }
      if (k) hpBaru.set(k, no)
      out.baru.push({ c: { status: 'Lead', pipeCol: 'Lead', nama: '', perusahaan: '', pic: '', hp: '', email: '', ig: '', alamat: '', source: '', mktPIC: sayaId, birthday: '', nextFU: '', catatan: '', ...(nilai as Partial<ClientMkt>) }, n: no })
    }
  })
  return out
}
