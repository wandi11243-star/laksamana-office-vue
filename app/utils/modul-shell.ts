// The chrome of a module, as the old Office drew it (DESIGN.md › Shell): inside a
// module the sidebar becomes that module's own screen menu, and the top bar
// carries the module's search, its gold "+" and its bell.
//
//   laksamana-office deploy/reservasi/index.html:851-872  sidebar + appbar
//   (the old Reservasi bell was removed on the owner's request, Nov 2026)
//
// A module without an entry here keeps the Office sidebar (Beranda + modules).
//
// Each module's chrome lives in utils/shell/<key>.ts and is loaded only when
// that module is opened (shell.global middleware), so a page never downloads
// the other modules' composables (owner, Dec 2026: "sesuaikan halaman yang
// sedang dibuka").
import type { ComputedRef } from 'vue'
import type { NavigationMenuItem } from '@nuxt/ui'
import type { Me } from '~/composables/useMe'
import type { Layar } from '~/utils/layar'

export interface ModulShell {
  /** Small gold capitals under "Laksamana Muda" in the sidebar. */
  subjudul: string
  layar: Layar[]
  /** Top-bar search: submits to `to?q=<text>`. `realtime` updates while typing (Help). */
  cari?: { placeholder: string, to: string, realtime?: boolean }
  /** The gold "+" in the top bar: the module's most frequent new thing. */
  tambah?: { label: string, to: string }
  /** The bell in the top bar. */
  lonceng?: { label: string, to: string }
  /** The line under the user's name: their role inside this module. */
  peran?: (me: Me | null) => string
  /** Counts shown as red badges on menu items, by screen key; `lonceng` lights the bell dot. */
  lencana?: () => ComputedRef<Record<string, number>>
  /** Loads what the menu needs before it is drawn (the in-module role matrix) and
   *  returns a check that turns true once the server has answered, failure
   *  included. The menu shows a placeholder until then (useMenuNav), so rows the
   *  viewer may not open never appear. */
  siapkan?: () => PenandaSiap
  /** Extra sidebar groups after the module's screens (Help: held keys with no chapter). */
  navEkstra?: () => NavigationMenuItem[][]
  /** Replaces the logout power button in the sidebar foot (Help: "Keluar ke Office"). */
  kaki?: { label: string, to: string, icon?: string }
}

export type PenandaSiap = () => boolean

/** True once every one of these reads has succeeded or failed. */
export const terjawab = (...baca: { status: { value: string } }[]): PenandaSiap =>
  () => baca.every(b => b.status.value === 'success' || b.status.value === 'error')

/** The same for a loader that is a plain promise. */
export function terjawabJanji(janji: Promise<unknown>): PenandaSiap {
  const selesai = ref(false)
  void janji.finally(() => {
    selesai.value = true
  })
  return () => selesai.value
}

/** Loaders of each module's chrome, one chunk per module. */
const MUAT_SHELL: Record<string, () => Promise<{ default: ModulShell }>> = {
  akademi: () => import('~/utils/shell/akademi'),
  absensi: () => import('~/utils/shell/absensi'),
  reservasi: () => import('~/utils/shell/reservasi'),
  homepage: () => import('~/utils/shell/homepage'),
  radar: () => import('~/utils/shell/radar'),
  service_excellent: () => import('~/utils/shell/service_excellent'),
  help: () => import('~/utils/shell/help'),
  hlife: () => import('~/utils/shell/hlife'),
  bd: () => import('~/utils/shell/bd'),
  jadwal: () => import('~/utils/shell/jadwal'),
  dw: () => import('~/utils/shell/dw'),
  hr: () => import('~/utils/shell/hr'),
  cashier: () => import('~/utils/shell/cashier'),
  pos: () => import('~/utils/shell/pos'),
  finance: () => import('~/utils/shell/finance'),
  konten: () => import('~/utils/shell/konten'),
  marketing: () => import('~/utils/shell/marketing'),
  stock: () => import('~/utils/shell/stock'),
  event: () => import('~/utils/shell/event'),
  analytics: () => import('~/utils/shell/analytics'),
  investor: () => import('~/utils/shell/investor'),
  kantor: () => import('~/utils/shell/kantor'),
  ulang_tahun: () => import('~/utils/shell/ulang_tahun'),
  klien: () => import('~/utils/shell/klien'),
}

const shellTermuat = shallowReactive<Record<string, ModulShell>>({})

/** Loads (once) the chrome of a module; null for a module without one or when the chunk fails. */
export async function muatShell(key: string): Promise<ModulShell | null> {
  if (shellTermuat[key]) return shellTermuat[key]
  const muat = MUAT_SHELL[key]
  if (!muat) return null
  try {
    const m = await muat()
    shellTermuat[key] = markRaw(m.default)
    return m.default
  }
  catch {
    return null
  }
}

/** The module the current route belongs to, when it has its own chrome (loaded by the shell middleware). */
export function useModulShell() {
  const route = useRoute()
  const key = computed(() => route.path.split('/')[1] ?? '')
  const modul = computed(() => MODUL.find(m => m.key === key.value) ?? null)
  const shell = computed(() => shellTermuat[key.value] ?? null)
  return { key, modul, shell }
}
