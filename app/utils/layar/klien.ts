// The screens of Database Klien, as the Office sidebar shows them.
//
// The module is one self-contained page in a frame (public/database-klien/app.html, see
// pages/klien/[[halaman]].vue); its own sidebar is off, so these rows are its menu, in its order
// and groups. `key` is the page name that file uses (its HAL list): keep the two in step.
//
// The page has a role switch of its own (sample users). Until it has reported which screens the
// current role may open, every row shows.
import type { Layar } from '~/utils/layar'

const l = (key: string, label: string, desc: string, icon: string, grup: string, jalur: string): Layar => ({
  key,
  label,
  desc,
  icon,
  to: jalur ? `/klien/${jalur}` : '/klien',
  grup,
  boleh: () => useMenuKlien().value?.some(b => b.halaman === key) ?? true,
})

export const LAYAR_KLIEN: Layar[] = [
  l('ringkasan', 'Ringkasan', 'Angka utama dan pekerjaan hari ini.', 'i-lucide-layout-dashboard', 'Database', ''),
  l('klien', 'Semua klien', 'Daftar klien dengan filter dan segmen.', 'i-lucide-users', 'Database', 'semua'),
  l('brand', 'Perusahaan & brand', 'Klien perusahaan, sponsor, dan partner.', 'i-lucide-building-2', 'Database', 'perusahaan'),
  l('grup', 'Kategori & event', 'Klien per kategori kedatangan dan per event.', 'i-lucide-layers', 'Database', 'kategori'),
  l('data', 'Tarik data', 'Import Excel atau CSV, form tamu, dan data dobel.', 'i-lucide-upload', 'Database', 'tarik-data'),
  l('ultah', 'Ulang tahun', 'Ucapan dan hadiah ulang tahun klien.', 'i-lucide-cake', 'Loyalty', 'ulang-tahun'),
  l('member', 'Member & poin', 'Daftar member, saldo poin, dan penukaran hadiah.', 'i-lucide-star', 'Loyalty', 'member'),
  l('tawar', 'Siapa ditawari apa', 'Klien yang cocok untuk tiap produk.', 'i-lucide-target', 'Penjualan', 'tawaran'),
  l('lanjut', 'Follow up', 'Papan peluang dan jadwal follow up.', 'i-lucide-phone', 'Penjualan', 'follow-up'),
  l('siar', 'Broadcast', 'Pesan WhatsApp ke banyak klien.', 'i-lucide-megaphone', 'Penjualan', 'broadcast'),
  l('analitik', 'Analitik', 'Nilai per kategori dan klien yang kembali.', 'i-lucide-chart-column', 'Analisa', 'analitik'),
  l('atur', 'Pengaturan & akses', 'Aturan tingkat, poin, pesan, dan pengguna.', 'i-lucide-sliders-horizontal', 'Kontrol', 'pengaturan'),
  l('log', 'Log activity', 'Siapa mengubah apa, termasuk unduhan data.', 'i-lucide-history', 'Kontrol', 'log'),
]
