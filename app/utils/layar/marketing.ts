// The screens of the Marketing module, in the order and groups of the old
// sidebar (`NAV_DEF`, deploy/marketing/index.html:4826-4900; subtitles from
// TITLES :4940). Keys are the old view keys, unchanged.
//
// What a person may open comes from the module's own access matrix (`roleAcc`
// + per-person `acc`) through `bolehLihatMkt` — the old go() check. The matrix
// is loaded by the shell's `siapkan` (muatPeranMkt) before the menu is drawn;
// until it arrives the role defaults apply, exactly like the old client.
//
// Hidden rows (`events`, `brief`, `users`) are matrix rows, not menu items:
// `events` merged into Sales Pipeline, `users` into Kelola Akses, and the
// brief page is reached from the Internal/Client/Draft buttons (marketing.md C).
// The event detail (`/marketing/event/<id>`) has no menu row either.
import type { Me } from '~/composables/useMe'
import type { Layar } from '~/utils/layar'
import { bolehLihatMkt, usePeranMkt } from '~/composables/useMarketing'

const boleh = (key: string) => (me: Me) => {
  const p = usePeranMkt().value
  return bolehLihatMkt(me, p.users, p.roleAcc, key)
}

const l = (key: string, label: string, desc: string, icon: string, grup: string): Layar =>
  ({ key, label, desc, icon, to: `/marketing/${key}`, grup, boleh: boleh(key) })

// The client birthdays: ONE menu row with two tabs on top. Database Client was its first tab until it moved to
// the Database Klien card the same day (owner, 23 Dec 2026: the client data in one page, Marketing for the
// features); /marketing/crm goes there. The birthday screens, the follow-up queue and Broadcast still open with
// that screen's right (`crm`, "Database Klien" in Kelola Akses), so the access matrix keeps its old rows.
const K_ULTAH = { label: 'Ulang tahun klien', icon: 'i-lucide-cake' }

export const LAYAR_MARKETING: Layar[] = [
  l('dashboard', 'Dashboard', 'Ringkasan aktivitas & target hari ini', 'i-lucide-layout-grid', 'Ruang Komando'),
  // Not in the old Office (Dec 2026). Opens with the `crm` right (Database Klien), so the access matrix keeps
  // the old screens and its stored rows stay as they are.
  { key: 'followup', label: 'Antrian Follow Up', desc: 'Yang harus dihubungi hari ini, yang terlambat, lead baru, dan acara tahunan klien', icon: 'i-lucide-phone-call', to: '/marketing/followup', grup: 'Ruang Komando', boleh: boleh('crm') },
  // Also new (Dec 2026), beside the follow-ups: both are how marketing reaches clients.
  { key: 'broadcast', label: 'Broadcast WhatsApp', desc: 'Promo ke klien yang setuju dikirimi WhatsApp, satu per satu dan tanpa dobel', icon: 'i-lucide-megaphone', to: '/marketing/broadcast', grup: 'Ruang Komando', boleh: boleh('crm') },
  // Daily work like the follow-ups (24 Dec 2026: from Sistem, where marketing seldom looks).
  { key: 'ultah', label: 'Ulang tahun klien', desc: 'Siapa yang ulang tahun dan HUT perusahaan dua bulan ke depan, ucapan, dan hadiahnya', icon: 'i-lucide-cake', to: '/marketing/ultah', grup: 'Ruang Komando', kelompok: K_ULTAH, boleh: boleh('crm') },
  { key: 'ultah_lengkapi', label: 'Lengkapi tanggal lahir', desc: 'Klien yang tanggal lahirnya belum terisi', icon: 'i-lucide-calendar-plus', to: '/marketing/ultah/lengkapi', grup: 'Ruang Komando', kelompok: K_ULTAH, boleh: boleh('crm') },
  l('calendar', 'Kalender', 'Satu jadwal untuk seluruh venue', 'i-lucide-calendar', 'Ruang Komando'),
  l('pipeline', 'Sales Pipeline & Event', 'Papan peluang & daftar seluruh event — satu tempat', 'i-lucide-columns-3', 'Event'),
  l('vip', 'Reservasi VIP', 'Booking ruang VIP — langsung mengunci meja di modul Reservasi', 'i-lucide-star', 'Event'),
  l('designreq', 'Request Design & Video', 'Ajukan kebutuhan desain & video — masuk ke antrian modul Konten', 'i-lucide-palette', 'Event'),
  l('kalkulator', 'Menu Kalkulator', 'Hitung harga jual per pax & diskon dari harga deal customer', 'i-lucide-calculator', 'Finance & Kontrol'),
  l('invoices', 'Invoice & Payment', 'Siklus invoice & tracking pembayaran', 'i-lucide-receipt', 'Finance & Kontrol'),
  l('approvals', 'Approval Flow', 'Persetujuan negosiasi harga / diskon khusus', 'i-lucide-circle-check', 'Finance & Kontrol'),
  l('purchasing', 'Purchase Order', 'Kirim kebutuhan pembelian ke papan Purchasing BD OS', 'i-lucide-shopping-cart', 'Finance & Kontrol'),
  l('perfomset', 'Performa Omset & Bonus', 'Omset yang diakui tiap PIC berikut skema bonusnya — angkanya sama dengan panel Finance', 'i-lucide-trophy', 'Analitik'),
  l('reports', 'Reporting', 'Omset & jumlah event per kategori', 'i-lucide-chart-column', 'Analitik'),
  l('katalog', 'Katalog', 'Materi presentasi venue — gambar & deskripsi, bisa dijalankan layar penuh', 'i-lucide-presentation', 'Sistem'),
  l('notifications', 'Notification Center', 'Semua pengingat penting', 'i-lucide-bell', 'Sistem'),
  l('staff', 'Kelola Akses', 'Data pegawai dari database user Office sekaligus role & hak aksesnya', 'i-lucide-key-round', 'Sistem'),
  l('settings', 'Pengaturan', 'Aturan bisnis, tarif & data', 'i-lucide-settings', 'Sistem'),
  l('timeline', 'Log Activity', 'Jejak seluruh perubahan data', 'i-lucide-history', 'Sistem'),
]
