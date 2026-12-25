// The screens of Database Klien: the client table (pages/klien), owner 23 Dec 2026: "cukup di satu page",
// individuals and companies told apart by a filter instead of pages of their own; and, since 25 Dec 2026, the
// settings page. The features that use the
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

export const LAYAR_KLIEN: Layar[] = [
  { key: 'crm', label: 'Database Klien', desc: 'Semua klien, perorangan dan perusahaan, dalam satu tabel', icon: 'i-lucide-contact', to: '/klien', boleh: bolehMkt('crm') },
  // The controls have a page of their own (owner, 25 Dec 2026); it opens to whoever may open Marketing › Pengaturan.
  { key: 'pengaturan', label: 'Pengaturan', desc: 'Aturan tingkat, segmen, batas broadcast, dan usulan hadiah', icon: 'i-lucide-settings', to: '/klien/pengaturan', boleh: bolehMkt('settings') },
]
