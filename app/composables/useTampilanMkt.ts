// Marketing lists that can also be shown as a board (the user, 29 Dec 2026): which view each page was left on,
// kept on this device.
import { useLocalStorage } from '@vueuse/core'

export const OPSI_TAMPILAN_MKT: { value: 'daftar' | 'kanban', label: string, icon: string }[] = [
  { value: 'daftar', label: 'Daftar', icon: 'i-lucide-list' },
  { value: 'kanban', label: 'Kanban', icon: 'i-lucide-square-kanban' },
]

export const useTampilanMkt = (halaman: string) => useLocalStorage<'daftar' | 'kanban'>(`lm-mkt-tampilan-${halaman}`, 'daftar')
