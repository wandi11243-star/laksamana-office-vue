/**
 * Confirmation modal, promise style — the in-app replacement for `confirm()`
 * (owner, Dec 2026: every delete asks first, in a modal).
 *
 *   if (!await konfirm({ judul: 'Hapus bahan?', isi: 'Bahan Gula dihapus.' })) return
 *
 * One `<AppKonfirm />` in app.vue renders it. Resolves true on the confirm
 * button, false on cancel / close. A second call while one is open cancels
 * the first.
 */
export interface OpsiKonfirm {
  judul: string
  isi?: string
  /** Lines shown as a list under the text (e.g. the rows about to be sent). */
  daftar?: string[]
  /** Order-sheet look: a two-column summary card (who / when) on top… */
  ringkasan?: { label: string, nilai: string, sub?: string }[]
  /** …and the goods list with a quantity chip, titled "Daftar barang (n) — pastikan benar". */
  barang?: { nama: string, jumlah: string }[]
  /** Cancel button label; defaults to "Batal". */
  batal?: string
  /** Icon on the confirm button. */
  ikon?: string
  /** Confirm button label; defaults to "Hapus" (or "Lanjut" when `nada: 'biasa'`). */
  tombol?: string
  /** 'hapus' = red destructive (default), 'biasa' = primary. */
  nada?: 'hapus' | 'biasa'
}

interface KonfirmAktif extends OpsiKonfirm {
  selesai: (ya: boolean) => void
}

export function useKonfirmState() {
  return useState<KonfirmAktif | null>('konfirm-aktif', () => null)
}

export function konfirm(opsi: OpsiKonfirm): Promise<boolean> {
  const aktif = useKonfirmState()
  aktif.value?.selesai(false)
  return new Promise((resolve) => {
    aktif.value = { ...opsi, selesai: resolve }
  })
}
