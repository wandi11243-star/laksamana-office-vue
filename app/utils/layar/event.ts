// The screens of the Event (EMS) panel, with the in-module role matrix.
//
// Four roles of its own (`EMS_PERAN :4507`), resolved from the Office roster:
// the Tim column of `useModulMembers('event')` maps to a role, an Office admin
// of `event` is always `manajemen`, unknown → `event` (`:4611-4614`).
//
// K-08: the `EMS_HALAMAN × EMS_PERAN` matrix is NEVER persisted — the old
// backend only kept `entertainmentRules`/`role`/`layoutTemplates`
// (`event-mysql/lib_event_mysql.php:430-433`) and v1 has no endpoint for it
// either. So this file carries the default (`emsPermBawaan :4531`), the matrix
// lives in a `useState` that resets on reload, exactly like the old client.
// `setIzin`/`resetIzin` only touch that in-memory copy.
import type { Me } from '~/composables/useMe'
import { isAdminOf } from '~/composables/useMe'
import type { Layar } from '~/utils/layar'

export type PeranEvent = 'manajemen' | 'event' | 'kasir' | 'lihat'

export const PERAN_EVENT: PeranEvent[] = ['manajemen', 'event', 'kasir', 'lihat']

export const PERAN_LABEL_EVENT: Record<PeranEvent, string> = {
  manajemen: 'Manajemen',
  event: 'Tim Event',
  kasir: 'Kasir / Ticketing',
  lihat: 'Hanya Lihat',
}

export const EMS_HALAMAN_LABEL: Record<string, string> = {
  dashboard: 'Dashboard',
  calendar: 'Kalender',
  talents: 'Talent Management',
  schedule: 'Talent Schedule',
  fee: 'Fee & Pembayaran',
  planning: 'Perencanaan Event',
  events: 'Event Management',
  ticketing: 'Ticketing',
  checkin: 'Check-In',
  ideas: 'Event Idea Bank',
  history: 'Event History',
  akses: 'Kelola Akses',
  approval: 'Approval Flow',
  performa: 'Report & Analytics › Performa',
  report: 'Report & Analytics',
  perfomset: 'Performa Omset & Bonus',
  jamtalent: 'Jam Talent',
  designreq: 'Request Design & Content',
  mitra: 'Database Mitra',
}

export type MatriksEvent = Record<string, Record<PeranEvent, 0 | 1 | 2>>

/** `emsPermBawaan()` (`:4531-4541`): usable without setup; cashiers only touch
 *  sales & the door; talent fees are not public consumption. */
export function permBawaanEvent(): MatriksEvent {
  const p: MatriksEvent = {}
  for (const h of Object.keys(EMS_HALAMAN_LABEL)) {
    p[h] = { manajemen: 2, event: 2, kasir: 1, lihat: 1 }
  }
  p.planning!.kasir = 0
  p.fee!.kasir = 0
  p.fee!.lihat = 0
  p.akses = { manajemen: 2, event: 0, kasir: 0, lihat: 0 }
  // default hours of the roster: management and the event team edit, nobody else sees it
  p.jamtalent = { manajemen: 2, event: 2, kasir: 0, lihat: 0 }
  // only the event team asks Konten for designs; cashiers do not see it
  p.designreq = { manajemen: 2, event: 2, kasir: 0, lihat: 1 }
  // partner contacts: the event team keeps them, cashiers do not see them
  p.mitra = { manajemen: 2, event: 2, kasir: 0, lihat: 1 }
  p.ticketing!.kasir = 2
  p.checkin!.kasir = 2
  return p
}

/** The in-memory matrix (K-08). Resets on reload, like the old client. */
export const useMatriksEvent = () => useState<MatriksEvent>('event-matriks', permBawaanEvent)

/** Reset to default (`resetIzin :6073`). In-memory only. */
export function resetMatriksEvent() {
  useMatriksEvent().value = permBawaanEvent()
}

/** Write one cell (`setIzin :6061`). In-memory only; needs `bisaUbah('akses')`. */
export function setIzinEvent(halaman: string, peran: PeranEvent, tingkat: 0 | 1 | 2) {
  useMatriksEvent().value[halaman]![peran] = tingkat
}

/** This person's role in this panel (`:4611-4614` + admin override). */
export function peranEvent(me: Me | null): PeranEvent {
  if (!me) return 'lihat'
  if (isAdminOf(me, 'event')) return 'manajemen'
  const tim = (me.keterangan || '').toLowerCase()
  if (/manajemen|owner|howandi|direk/.test(tim)) return 'manajemen'
  if (/kasir|ticketing|tiket/.test(tim)) return 'kasir'
  return 'event'
}

/** `bisaLihat(h)` — level ≥ 1. */
export const bolehBukaEvent = (halaman: string, peran: PeranEvent) =>
  (useMatriksEvent().value[halaman]?.[peran] ?? 1) >= 1

/** `bisaUbah(h)` — level ≥ 2 (`:4677`). */
export const bolehUbahEvent = (halaman: string, peran: PeranEvent) =>
  (useMatriksEvent().value[halaman]?.[peran] ?? 1) >= 2

/** Manajemen as the API counts it for ticket money: the Event module is needed too. */
export const manajemenEvent = (me: Me | null) => Boolean(me?.modules.includes('event')) && peranEvent(me) === 'manajemen'

/** `bisaSetujui()` — only `manajemen` decides (`:4680`). */
export const bolehSetujui = (peran: PeranEvent) => peran === 'manajemen'

/** The `boleh` of a screen, for `Layar`. */
export const bolehLayarEvent = (key: string) => (me: Me) => bolehBukaEvent(key, peranEvent(me))

/** The screens of the panel. Order and groups by the owner (Dec 2026), the
 *  groups named like Marketing's sidebar. Event Performance is a tab of
 *  Report & Analytics now (its matrix key `performa` stays for that tab);
 *  `ideas` and `history` keep their routes as tabs of Event Management. */
export const LAYAR_EVENT: Layar[] = [
  { key: 'dashboard', label: 'Dashboard', desc: 'Event hari ini, jadwal talent yang belum diisi, dan event 7 hari ke depan.', icon: 'i-lucide-layout-grid', to: '/event/dashboard', grup: 'Ruang Komando', boleh: bolehLayarEvent('dashboard') },
  { key: 'calendar', label: 'Kalender', desc: 'Kalender terpadu multi-sumber.', icon: 'i-lucide-calendar', to: '/event/calendar', grup: 'Ruang Komando', boleh: bolehLayarEvent('calendar') },
  { key: 'events', label: 'Event Management', desc: 'Perencanaan, tabel, papan Kanban, dan riwayat event.', icon: 'i-lucide-party-popper', to: '/event/events', grup: 'Event & Talent', boleh: me => bolehLayarEvent('events')(me) || bolehLayarEvent('planning')(me) },
  { key: 'designreq', label: 'Request Design & Content', desc: 'Ajukan desain atau video untuk event — masuk ke antrian modul Konten.', icon: 'i-lucide-palette', to: '/event/designreq', grup: 'Event & Talent', boleh: bolehLayarEvent('designreq') },
  { key: 'mitra', label: 'Database Mitra', desc: 'Mitra kerjasama event: kontak PIC, bidang, dan catatan.', icon: 'i-lucide-handshake', to: '/event/mitra', grup: 'Event & Talent', boleh: bolehLayarEvent('mitra') },
  { key: 'talents', label: 'Talent Management', desc: 'Kelola profil, jadwal & fee talent.', icon: 'i-lucide-users', to: '/event/talents', grup: 'Event & Talent', boleh: bolehLayarEvent('talents') },
  { key: 'schedule', label: 'Talent Schedule', desc: 'Kalender jadwal, anti double-booking, dan jadwal off.', icon: 'i-lucide-clock', to: '/event/schedule', grup: 'Event & Talent', boleh: bolehLayarEvent('schedule') },
  { key: 'approval', label: 'Approval Flow', desc: 'Meja putusan manajemen.', icon: 'i-lucide-circle-check', to: '/event/approval', grup: 'Finance & Kontrol', boleh: bolehLayarEvent('approval') },
  { key: 'fee', label: 'Fee & Pembayaran', desc: 'Rekap otomatis show done × fee.', icon: 'i-lucide-banknote', to: '/event/fee', grup: 'Finance & Kontrol', boleh: bolehLayarEvent('fee') },
  { key: 'ticketing', label: 'Ticketing', desc: 'Event ber-tiket yang sudah disetujui.', icon: 'i-lucide-ticket', to: '/event/ticketing', grup: 'Operasional', boleh: bolehLayarEvent('ticketing') },
  { key: 'checkin', label: 'Check-in', desc: 'Scan QR, kursi terisi langsung.', icon: 'i-lucide-scan-line', to: '/event/checkin', grup: 'Operasional', boleh: bolehLayarEvent('checkin') },
  { key: 'report', label: 'Report & Analytics', desc: 'Ringkasan, laporan omzet, tiket & kehadiran, dan performa event & talent.', icon: 'i-lucide-chart-column', to: '/event/report', grup: 'Analitik', boleh: me => bolehLayarEvent('report')(me) || bolehLayarEvent('performa')(me) },
  { key: 'perfomset', label: 'Performa Omset & Bonus', desc: 'Omset yang diakui tiap PIC event berikut skema bonusnya.', icon: 'i-lucide-trophy', to: '/event/perfomset', grup: 'Analitik', boleh: bolehLayarEvent('perfomset') },
  { key: 'jamtalent', label: 'Jam Talent', desc: 'Jam bawaan talent per kategori, untuk mengisi Talent Schedule otomatis.', icon: 'i-lucide-timer', to: '/event/jam-talent', grup: 'Sistem', boleh: bolehLayarEvent('jamtalent') },
  { key: 'akses', label: 'Kelola Akses', desc: 'Siapa berperan apa, dan peran itu boleh membuka apa.', icon: 'i-lucide-key-round', to: '/event/akses', grup: 'Sistem', boleh: bolehLayarEvent('akses') },
]
