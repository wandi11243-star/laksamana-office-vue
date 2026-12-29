// Marketing's lists split by who the client is (the user, 29 Dec 2026): a company, or a person on their own, told
// apart as Database Klien does (an empty or "Perorangan" company is a person).
import { perusahaanMkt } from '~/utils/marketing-profil'

export type JenisSaringMkt = 'semua' | 'perusahaan' | 'perorangan'

export const OPSI_JENIS_KLIEN_MKT: { value: JenisSaringMkt, label: string }[] = [
  { value: 'semua', label: 'Semua' },
  { value: 'perusahaan', label: 'Perusahaan' },
  { value: 'perorangan', label: 'Perorangan' },
]

export function useJenisKlienMkt() {
  const jenis = ref<JenisSaringMkt>('semua')
  const cocokJenis = (c?: { perusahaan?: string | null } | null) =>
    jenis.value === 'semua' || Boolean(perusahaanMkt(c)) === (jenis.value === 'perusahaan')
  return { jenis, cocokJenis }
}
