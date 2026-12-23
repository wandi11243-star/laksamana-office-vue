// The screen of Database Klien: one page, the client table (pages/klien), owner 23 Dec 2026: "cukup di satu
// page", individuals and companies told apart by a filter instead of pages of their own. The features that use the
// clients (follow up, broadcast, birthdays, pipeline) are Marketing's screens.
//
// It opens with Marketing's `crm` right (Kelola Akses › Database Klien), the right Marketing › Database Client had
// before it moved here; the matrix is loaded by this module's `siapkan` (utils/shell/klien.ts).
import type { Me } from '~/composables/useMe'
import type { Layar } from '~/utils/layar'
import { bolehLihatMkt, usePeranMkt } from '~/composables/useMarketing'

const bolehCrm = (me: Me) => {
  const p = usePeranMkt().value
  return bolehLihatMkt(me, p.users, p.roleAcc, 'crm')
}

export const LAYAR_KLIEN: Layar[] = [
  { key: 'crm', label: 'Database Klien', desc: 'Semua klien, perorangan dan perusahaan, dalam satu tabel', icon: 'i-lucide-contact', to: '/klien', boleh: bolehCrm },
]
