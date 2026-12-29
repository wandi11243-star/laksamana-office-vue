// The screens of Promo & Voucher, in the order of the owner's prototype. Which of them show depends on the
// role kept by the module (utils/promo.ts), loaded before the menu is drawn (utils/shell/promo.ts).
import type { Layar } from '~/utils/layar'
import { bisaPromo, type PromoHak, type PromoSaya } from '~/utils/promo-voucher'

const saya = () => useNuxtData<{ saya: PromoSaya }>('promo-state').data.value?.saya
const boleh = (hak: PromoHak) => () => bisaPromo(saya(), hak)

export const LAYAR_PROMO: Layar[] = [
  { key: 'hari', label: 'Hari ini', desc: 'Promo, voucher, dan kolaborasi yang jalan hari ini', icon: 'i-lucide-house', to: '/promo', grup: 'Operasional' },
  { key: 'cek', label: 'Cek & pakai', desc: 'Cek kode, hitung potongan, catat pemakaian', icon: 'i-lucide-scan-line', to: '/promo/cek', grup: 'Operasional', boleh: boleh('cek') },
  { key: 'briefing', label: 'Briefing saya', desc: 'Program baru atau berubah untuk divisimu', icon: 'i-lucide-list-checks', to: '/promo/briefing', grup: 'Operasional', boleh: () => saya()?.peran !== 'manajemen' },
  { key: 'program', label: 'Semua program', desc: 'Promo, voucher, sponsor, partner, dan loyalty', icon: 'i-lucide-tag', to: '/promo/program', grup: 'Program' },
  { key: 'kalender', label: 'Kalender', desc: 'Satu baris per program, dengan hari spesial', icon: 'i-lucide-calendar-days', to: '/promo/kalender', grup: 'Program' },
  { key: 'mitra', label: 'Mitra & sponsor', desc: 'Siapa yang kita ajak kerja sama', icon: 'i-lucide-handshake', to: '/promo/mitra', grup: 'Program', boleh: () => bisaPromo(saya(), 'baca') || saya()?.peran === 'finance' },
  { key: 'laporan', label: 'Laporan', desc: 'Berapa yang kita beri dan bill yang memakainya', icon: 'i-lucide-chart-column', to: '/promo/laporan', grup: 'Kelola', boleh: boleh('laporan') },
  { key: 'tamu', label: 'Tampilan tamu', desc: 'Yang dilihat pelanggan', icon: 'i-lucide-eye', to: '/promo/tamu', grup: 'Kelola' },
  { key: 'pengaturan', label: 'Pengaturan', desc: 'Batas persetujuan, pengingat, dan tim', icon: 'i-lucide-settings', to: '/promo/pengaturan', grup: 'Kelola', boleh: boleh('atur') },
]
