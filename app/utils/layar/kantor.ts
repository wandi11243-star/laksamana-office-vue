// The screens of Kantor Virtual (kantor.laksamanamuda.id), as tabs in the Office sidebar.
//
// Kantor is a separate app shown in a frame (pages/kantor/[[halaman]].vue); its own sidebar is
// hidden there, so these entries are its menu. `kantor` is the page name Kantor uses in its
// address (#/agents …). Access is the module's own rule (admin of any module), so no screen
// carries `boleh`.
import type { Layar } from '~/utils/layar'

export const LAYAR_KANTOR: (Layar & { kantor: string })[] = [
  { key: 'office', label: 'Kantor', desc: 'Kantor 3D: siapa sedang bekerja.', icon: 'i-lucide-building-2', to: '/kantor', kantor: 'office' },
  { key: 'tasks', label: 'Tugas', desc: 'Beri tugas ke agent dan setujui hasilnya.', icon: 'i-lucide-list-checks', to: '/kantor/tugas', kantor: 'tasks' },
  { key: 'agents', label: 'Karyawan', desc: 'Kelompok workflow n8n sebagai karyawan.', icon: 'i-lucide-users', to: '/kantor/karyawan', kantor: 'agents' },
  { key: 'calendar', label: 'Jadwal', desc: 'Jadwal berikutnya tiap workflow.', icon: 'i-lucide-calendar-days', to: '/kantor/jadwal', kantor: 'calendar' },
  { key: 'activity', label: 'Aktivitas', desc: 'Eksekusi terbaru.', icon: 'i-lucide-activity', to: '/kantor/aktivitas', kantor: 'activity' },
  { key: 'usage', label: 'Token AI', desc: 'Pemakaian token dan saldo OpenAI.', icon: 'i-lucide-coins', to: '/kantor/token', kantor: 'usage' },
  { key: 'logs', label: 'Log', desc: 'Panggilan n8n dan galatnya.', icon: 'i-lucide-scroll-text', to: '/kantor/log', kantor: 'logs' },
  { key: 'settings', label: 'Pengaturan', desc: 'Saldo, harga model, dan kode akses.', icon: 'i-lucide-settings', to: '/kantor/pengaturan', kantor: 'settings' },
]
