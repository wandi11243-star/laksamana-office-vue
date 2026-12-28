// Quiet signs on the Task Management board: what is being saved, what is saved,
// and what somebody else just changed. Nothing here blocks the screen.
import type { PerubahanTask } from '~/utils/bd-tanda'
import { kalimatPerubahan } from '~/utils/bd-tanda'

export type TandaTask
  = | { jenis: 'menyimpan' | 'tersimpan' | 'gagal' }
    | { jenis: 'orang', oleh: string, baru: boolean }

/** How long each sign stays (ms). Saving stays until the server answers. */
const LAMA = { tersimpan: 2500, gagal: 8000, orang: 60000, kabar: 20000 }

const tanda = shallowReactive(new Map<string, TandaTask>())
const jam = new Map<string, ReturnType<typeof setTimeout>>()

/** Sign of one row; null while nothing happens to it. */
export const tandaBaris = (id: string): TandaTask | null => tanda.get(id) ?? null

export function pasangTanda(id: string, t: TandaTask) {
  clearTimeout(jam.get(id))
  jam.delete(id)
  tanda.set(id, t)
  if (t.jenis === 'menyimpan') return
  jam.set(id, setTimeout(() => {
    jam.delete(id)
    tanda.delete(id)
  }, LAMA[t.jenis]))
}

// ---- the one line for the whole module ----
const berjalan = ref(0)
const hasil = ref<'tersimpan' | 'gagal' | null>(null)
let jamHasil: ReturnType<typeof setTimeout> | undefined
/** A failure in a burst of writes must not be covered by the last success. */
let adaGagal = false

/** Count one write from the moment it leaves until the server has answered. */
export async function catatSimpan<T>(jalan: () => Promise<T>, berhasil: (r: T) => boolean = () => true): Promise<T> {
  if (!berjalan.value++) adaGagal = false
  clearTimeout(jamHasil)
  hasil.value = null
  let ok = false
  try {
    const r = await jalan()
    ok = berhasil(r)
    return r
  }
  finally {
    if (!ok) adaGagal = true
    if (!--berjalan.value) {
      hasil.value = adaGagal ? 'gagal' : 'tersimpan'
      jamHasil = setTimeout(() => (hasil.value = null), adaGagal ? LAMA.gagal : LAMA.tersimpan)
    }
  }
}

const kabar = ref('')
let jamKabar: ReturnType<typeof setTimeout> | undefined

/** Mark every row somebody else changed; `milikku` are the ones worth a line of text. */
export function kabarkanPerubahan(semua: PerubahanTask[], milikku: PerubahanTask[]) {
  for (const p of semua) {
    if (tanda.get(p.id)?.jenis !== 'menyimpan') pasangTanda(p.id, { jenis: 'orang', oleh: p.oleh, baru: p.baru })
  }
  if (!milikku.length) return
  clearTimeout(jamKabar)
  kabar.value = kalimatPerubahan(milikku)
  jamKabar = setTimeout(() => (kabar.value = ''), LAMA.kabar)
}

export function useStatusBd() {
  return {
    status: computed(() => (berjalan.value ? 'menyimpan' : hasil.value)),
    kabar: readonly(kabar),
  }
}

// ---- fresh state about every 20 s, yielding to the crew ----

/**
 * Read the board again every 20 s and at once when the tab comes back into
 * view, so changes by others arrive by themselves. A tick is skipped (never
 * queued) while `tunda()` says a sheet is open, while a field has focus, during
 * a drag, or right after a scroll: a redraw must not land under the crew's hands.
 */
export function useBdSegar(muat: () => unknown, tunda: () => boolean = () => false) {
  let pewaktu: ReturnType<typeof setInterval> | undefined
  let menyeret = false
  let akhirGulir = 0
  function sibuk() {
    if (document.visibilityState !== 'visible' || tunda()) return true
    if (menyeret || Date.now() - akhirGulir < 2000) return true
    const el = document.activeElement as HTMLElement | null
    return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
  }
  const tik = () => {
    if (!sibuk()) void muat()
  }
  const mulai = () => {
    menyeret = true
  }
  const selesai = () => {
    menyeret = false
  }
  const gulir = () => {
    akhirGulir = Date.now()
  }
  onMounted(() => {
    window.addEventListener('dragstart', mulai)
    window.addEventListener('dragend', selesai)
    window.addEventListener('drop', selesai)
    window.addEventListener('scroll', gulir, { passive: true })
    document.addEventListener('visibilitychange', tik)
    pewaktu = setInterval(tik, 20000)
  })
  onUnmounted(() => {
    clearInterval(pewaktu)
    window.removeEventListener('dragstart', mulai)
    window.removeEventListener('dragend', selesai)
    window.removeEventListener('drop', selesai)
    window.removeEventListener('scroll', gulir)
    document.removeEventListener('visibilitychange', tik)
  })
}
