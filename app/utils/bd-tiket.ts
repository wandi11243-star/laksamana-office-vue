// Tiket Sistem (Task Management): status and label look, and the time label.
import type { LabelTiket, StatusTiket } from '~/composables/useBd'

export const WARNA_TIKET: Record<StatusTiket, { warna: 'info' | 'warning' | 'success' | 'neutral', ikon: string }> = {
  Baru: { warna: 'info', ikon: 'i-lucide-circle-dot' },
  Diproses: { warna: 'warning', ikon: 'i-lucide-loader' },
  Selesai: { warna: 'success', ikon: 'i-lucide-check' },
  Ditolak: { warna: 'neutral', ikon: 'i-lucide-x' },
}

export const WARNA_LABEL_TIKET: Record<LabelTiket, 'error' | 'warning' | 'info' | 'success' | 'vip' | 'neutral'> = {
  'Bug': 'warning',
  'Revisi': 'info',
  'Fitur Baru': 'success',
  'Tampilan': 'vip',
  'Data': 'neutral',
  'Mendesak': 'error',
}

/** "16 Des 2026, 14.30" in WIB. */
export const waktuTiket = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }) : '—'
