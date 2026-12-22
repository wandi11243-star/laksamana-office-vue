// The screens of Ulang Tahun Klien. The clients are Marketing's, so both follow the right to open
// Database Client (`crm`) in Marketing's own access matrix, loaded by the shell's `siapkan`.
import type { Me } from '~/composables/useMe'
import type { Layar } from '~/utils/layar'
import { bolehLihatMkt, usePeranMkt } from '~/composables/useMarketing'

const boleh = (me: Me) => {
  const p = usePeranMkt().value
  return bolehLihatMkt(me, p.users, p.roleAcc, 'crm')
}

export const LAYAR_ULANG_TAHUN: Layar[] = [
  { key: 'daftar', label: 'Klien & ulang tahun', desc: 'Semua klien, siapa yang ulang tahun, ucapan, dan hadiahnya.', icon: 'i-lucide-cake', to: '/ulang_tahun', boleh },
  { key: 'lengkapi', label: 'Lengkapi tanggal lahir', desc: 'Klien yang tanggal lahirnya belum terisi.', icon: 'i-lucide-calendar-plus', to: '/ulang_tahun/lengkapi', boleh },
]
