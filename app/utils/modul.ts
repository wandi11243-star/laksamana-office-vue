import type { Component } from 'vue'
import type { Me } from '~/composables/useMe'

/**
 * The module menu: one entry per screen group, the same entries and access keys
 * as the old Office launcher (laksamana-office deploy/index.html, BRANCHES).
 * An entry shows when the user holds ANY of its `access` keys.
 * An entry whose page does not exist yet shows as "Segera" (see useModulNav).
 *
 * Two entries, two keys, even though they share one Backend: `reservasi` and
 * `service_excellent` are separate cards in the old launcher too
 * (laksamana-office/deploy/index.html:1133-1141).
 *
 * Adding a module: add its page under app/pages/<key>/, then (optionally) its
 * home-screen widgets under app/widgets/<key>/ and list them in `widgets`.
 */
export interface Modul {
  key: string
  label: string
  desc: string
  icon: string
  group: ModulGroup
  access: string[]
  /**
   * A rule of its own in place of "holds one of `access`": for a module that is not an
   * access key in Kelola Akses (Kantor Virtual: admin of any module). The pages check it
   * in auth.global.ts; the API behind it enforces its own rule.
   */
  boleh?: (me: Me | null) => boolean
  /** The 403 text for someone `boleh` turns away. Omit = "hanya untuk admin sebuah modul". */
  tolak?: string
  /** Home-screen widgets, in order. Shown when the user holds the module. */
  widgets?: Component[]
  /** One live line on the module's Beranda card ("Dashboard tim"). Falls back to `desc`. */
  kartu?: Component
  /**
   * No old Office screen (homepage). The Help chapter guard does not demand a
   * guide for a module the old Office never documented.
   */
  greenfield?: boolean
  /**
   * Switched off: hidden from the launcher, sidebar, Beranda and Help, and its
   * pages answer 404. The code stays; delete the flag to bring the module back.
   */
  nonaktif?: boolean
}

// 'Lainnya' exists only to match the old launcher's GRUP list: the old Help
// card lived in group `lainnya` (deploy/index.html:1412), and U1 keeps the card
// where the crew expects it. It currently holds only Panduan Sistem.
export type ModulGroup = 'Operasional' | 'Tim & Kru' | 'Marketing & Event' | 'Bisnis & Target' | 'Lainnya'

// Card icons copy the old launcher's (deploy/index.html ICONS → `i-laks-*`, see
// nuxt.config.ts). Homepage and Howandi Life OS had no old card: Lucide.
export const MODUL: Modul[] = [
  // Off until the module is finished (Oct 2026).
  { key: 'absensi', label: 'Absensi', desc: 'Absen masuk & pulang', icon: 'i-laks-shift', group: 'Tim & Kru', access: ['absensi'], nonaktif: true,
    widgets: [defineAsyncComponent(() => import('~/widgets/absensi/AbsenHariIni.vue'))] },
  { key: 'jadwal', label: 'Roster', desc: 'Jadwal shift & daily worker', icon: 'i-laks-shift', group: 'Tim & Kru', access: ['jadwal', 'dw'] },
  { key: 'akademi', label: 'Akademi', desc: 'Training kru', icon: 'i-laks-academy', group: 'Tim & Kru', access: ['akademi'] },
  { key: 'hr', label: 'Staff Performance', desc: 'Human resource', icon: 'i-laks-users', group: 'Tim & Kru', access: ['hr'] },
  { key: 'stock', label: 'Stock', desc: 'Order, belanja & HPP', icon: 'i-laks-box', group: 'Operasional', access: ['ordering', 'purchasing', 'usage', 'hpp', 'breakloss', 'tree'] },
  { key: 'reservasi', label: 'Reservasi', desc: 'Booking dan tamu', icon: 'i-laks-calendar', group: 'Operasional', access: ['reservasi'],
    kartu: defineAsyncComponent(() => import('~/widgets/reservasi/KartuReservasi.vue')),
    widgets: [
      defineAsyncComponent(() => import('~/widgets/reservasi/ReservasiHariIni.vue')),
      defineAsyncComponent(() => import('~/widgets/reservasi/DpPerluVerifikasi.vue')),
    ] },
  { key: 'service_excellent', label: 'Service Excellent', desc: 'Review & feedback', icon: 'i-laks-star', group: 'Operasional', access: ['service_excellent'] },
  // Read-only board over Marketing, Event, Reservasi and BD. Built in for every
  // account since 27 Sep 2026 (laksamana-api OfficeAccess::builtinModules).
  { key: 'radar', label: 'Radar', desc: 'Pusat koordinasi', icon: 'i-laks-radar', group: 'Operasional', access: ['radar'] },
  { key: 'cashier', label: 'Cashier', desc: 'Setoran & dana masuk', icon: 'i-laks-register', group: 'Operasional', access: ['cashier'] },
  { key: 'pos', label: 'POS', desc: 'Kasir: order, bayar & struk', icon: 'i-laks-register', group: 'Operasional', access: ['pos'] },
  { key: 'konten', label: 'Konten', desc: 'Content operations', icon: 'i-laks-content', group: 'Marketing & Event', access: ['konten'] },
  { key: 'event', label: 'Event', desc: 'Event management', icon: 'i-laks-ticket', group: 'Marketing & Event', access: ['event'],
    kartu: defineAsyncComponent(() => import('~/widgets/event/KartuEvent.vue')) },
  // Greenfield (no old Office screen): the website's menu catalogue, news and
  // event switch. Three access keys so F&B can own the menu, marketing the news
  // and whoever runs Event the "tampil di website" switch.
  { key: 'homepage', label: 'Homepage', desc: 'Menu, berita & event website', icon: 'i-lucide-globe', group: 'Marketing & Event', access: ['menu', 'news', 'homepage'], greenfield: true },
  { key: 'marketing', label: 'Marketing', desc: 'CRM dan event', icon: 'i-laks-megaphone', group: 'Marketing & Event', access: ['marketing'] },
  // The owner's Promo & Voucher prototype (public/promo-voucher/app.html) in a frame: sample data kept in this
  // browser only, so superadmin only until it has a backend. Not for real vouchers.
  { key: 'promo', label: 'Promo & Voucher', desc: 'Prototipe promo dan voucher', icon: 'i-lucide-ticket-percent', group: 'Marketing & Event', access: ['promo'],
    boleh: me => Boolean(me?.adminModules.includes('*')), tolak: 'Promo & Voucher masih tahap uji coba dan baru dibuka untuk superadmin.', greenfield: true },
  // Marketing's clients and their birthdays had a card of their own, `ulang_tahun` (21-23 Dec 2026), removed on 23 Dec
  // (owner): its client list is Database Klien below, its birthday pages are Marketing › Ulang tahun klien.
  // Database Klien: the one page of client data (owner, 23 Dec 2026: "acuan semua datanya tetap ada di kartu database
  // klien"). Marketing's clients, individuals and companies, in one table (pages/klien); Marketing keeps the features
  // that use them, and its own Database Client menu moved here. Opens with Marketing's access key, and inside with
  // Marketing's Database Klien right (Kelola Akses), which the screen checks itself (utils/layar/klien.ts).
  // From 21 to 23 Dec 2026 this card showed the owner's CRM file in a frame, superadmin only; that file stays in
  // public/database-klien as the design reference for its features, which move into Marketing one by one.
  { key: 'klien', label: 'Database Klien', desc: 'Semua klien, perorangan & perusahaan', icon: 'i-lucide-contact', group: 'Marketing & Event', access: ['marketing'] },
  { key: 'finance', label: 'Finance', desc: 'Omset, kas kecil, brankas', icon: 'i-laks-wallet', group: 'Bisnis & Target', access: ['kompas', 'finance', 'brankas'] },
  { key: 'bd', label: 'Task Management', desc: 'Task, project & purchasing', icon: 'i-laks-briefcase', group: 'Bisnis & Target', access: ['bd'] },
  { key: 'hlife', label: 'Howandi Life OS', desc: 'Akses Nahkoda', icon: 'i-lucide-compass', group: 'Bisnis & Target', access: ['howandi_life'] },
  // Static: no backend, no data table, no endpoint (help.md). It carries its own
  // access key so its chapters can be filtered by the key of the module they
  // document (deploy/index.html:1394-1415).
  { key: 'help', label: 'Panduan Sistem', desc: 'Panduan tiap modul', icon: 'i-laks-book', group: 'Lainnya', access: ['help'] },
  // Management Compass: read-only figures for investors, summed server-side from
  // the omset daily map (docs/migrasi/investor.md). The card must exist so the
  // key is registered in Kelola Akses (deploy/index.html:1186-1194).
  { key: 'investor', label: 'Management Compass', desc: 'Ruang management', icon: 'i-laks-dollar', group: 'Bisnis & Target', access: ['investor'] },
  // Analytics reads the uploaded POS Sales Recapitulation in the browser and
  // answers top menus, hours, tables, talent, errors, promos and trends
  // (docs/migrasi/analytics.md). Its card must exist so the key registers in
  // Kelola Akses (laksamana-office/deploy/index.html:1204-1218).
  // Kantor Virtual (kantor.laksamanamuda.id) shown inside the Office: n8n workflows as a 3D team. Not an
  // access key: whoever administers any module may open it (`boleh`), the same rule Kantor checks itself.
  { key: 'kantor', label: 'Kantor Virtual', desc: 'Karyawan n8n & token AI', icon: 'i-lucide-building-2', group: 'Bisnis & Target', access: ['kantor'], boleh: adminModulApa, greenfield: true },
  { key: 'analytics', label: 'Analytics', desc: 'Analisa Penjualan', icon: 'i-laks-chart', group: 'Bisnis & Target', access: ['analytics'] },
]

/** Access keys whose module is switched off (`nonaktif`). */
export const KUNCI_NONAKTIF = new Set(MODUL.filter(m => m.nonaktif).flatMap(m => m.access))

export const MODUL_GROUPS: ModulGroup[] = ['Operasional', 'Tim & Kru', 'Marketing & Event', 'Bisnis & Target', 'Lainnya']
