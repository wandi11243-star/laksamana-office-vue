// The screens of Database Klien: the client table (pages/klien), owner 23 Dec 2026: "cukup di satu page",
// individuals and companies told apart by a filter; and, since 25 Dec 2026 (owner, from the CRM file), the
// overview, analytics, companies, categories, offers and settings; since 28 Dec 2026 the per-client analysis. The features that use the
// clients (follow up, broadcast, birthdays, pipeline) are Marketing's screens.
//
// It opens with Marketing's `crm` right (Kelola Akses › Database Klien), the right Marketing › Database Client had
// before it moved here; the matrix is loaded by this module's `siapkan` (utils/shell/klien.ts).
import type { Me } from '~/composables/useMe'
import type { Layar } from '~/utils/layar'
import { bolehLihatMkt, usePeranMkt } from '~/composables/useMarketing'

const bolehMkt = (layar: string) => (me: Me) => {
  const p = usePeranMkt().value
  return bolehLihatMkt(me, p.users, p.roleAcc, layar)
}

// Screens that belong together share one menu row and show each other as tabs. Menu labels stay short: the
// phone bar gives each about 70px.
const K_RINGKAS = { label: 'Ringkasan', icon: 'i-lucide-layout-dashboard' }
const K_GRUP = { label: 'Kelompok', icon: 'i-lucide-layers' }

export const LAYAR_KLIEN: Layar[] = [
  { key: 'ringkasan', label: 'Ringkasan', desc: 'Keadaan database klien dan yang perlu dikerjakan', icon: 'i-lucide-layout-dashboard', to: '/klien/ringkasan', kelompok: K_RINGKAS, boleh: bolehMkt('crm') },
  { key: 'analitik', label: 'Analitik', desc: 'Omset, asal klien, klien kembali, dan potensi', icon: 'i-lucide-chart-column', to: '/klien/analitik', kelompok: K_RINGKAS, boleh: bolehMkt('crm') },
  { key: 'crm', label: 'Klien', desc: 'Semua klien, perorangan dan perusahaan, dalam satu tabel', icon: 'i-lucide-contact', to: '/klien', boleh: bolehMkt('crm') },
  // Per client: events held, omset, the last one and how often (28 Dec 2026, BD task "Client analisa"). Its own
  // menu next to Klien: the user looked for it there, not under Ringkasan.
  { key: 'analisa', label: 'Analisa klien', desc: 'Per klien: jumlah acara, omset, acara terakhir, dan frekuensi', icon: 'i-lucide-table-properties', to: '/klien/analisa', boleh: bolehMkt('crm') },
  { key: 'perusahaan', label: 'Perusahaan', desc: 'Klien dikelompokkan per perusahaan', icon: 'i-lucide-building-2', to: '/klien/perusahaan', kelompok: K_GRUP, boleh: bolehMkt('crm') },
  { key: 'kategori', label: 'Kategori & event', desc: 'Siapa saja yang pernah event apa', icon: 'i-lucide-tags', to: '/klien/kategori', kelompok: K_GRUP, boleh: bolehMkt('crm') },
  { key: 'tawaran', label: 'Tawaran', desc: 'Klien yang cocok untuk tiap paket, beserta alasannya', icon: 'i-lucide-gift', to: '/klien/tawaran', boleh: bolehMkt('crm') },
  // The controls have a page of their own (owner, 25 Dec 2026); it opens to whoever may open Marketing › Pengaturan.
  { key: 'pengaturan', label: 'Pengaturan', desc: 'Aturan klien, paket, segmen, broadcast, hadiah, dan riwayat', icon: 'i-lucide-settings', to: '/klien/pengaturan', boleh: bolehMkt('settings') },
]
