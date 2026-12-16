// Tiket Sistem (Task Management): status look and the time label.
import type { StatusTiket } from '~/composables/useBd'

export const WARNA_TIKET: Record<StatusTiket, { warna: 'info' | 'warning' | 'success' | 'neutral', ikon: string }> = {
  Baru: { warna: 'info', ikon: 'i-lucide-circle-dot' },
  Diproses: { warna: 'warning', ikon: 'i-lucide-loader' },
  Selesai: { warna: 'success', ikon: 'i-lucide-check' },
  Ditolak: { warna: 'neutral', ikon: 'i-lucide-x' },
}

/** "16 Des 2026, 14.30" in WIB. */
export const waktuTiket = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }) : '—'
