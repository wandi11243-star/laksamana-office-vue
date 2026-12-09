// Module chrome of `help` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { HELP_BAB } from '~/utils/help/registry'

const shell: ModulShell = {
  subjudul: 'Panduan Sistem',
  layar: LAYAR_HELP,
  // The old page searched in the sidebar as you typed; 180 ms debounce, live.
  cari: { placeholder: 'Cari panduan…', to: '/help', realtime: true },
  // Held keys with no chapter stay visible as "Belum ada di Help" (old
  // gambarNav), rather than disappearing as if the module did not exist.
  navEkstra: () => {
    const me = useMe()
    const mods = me.value?.modules ?? []
    if (mods.includes('*')) return []
    const dikenal = new Set(HELP_BAB.filter(b => b.izin).map(b => b.izin!))
    const asing = mods.filter(k => k !== 'help' && k !== '*' && !dikenal.has(k))
    if (!asing.length) return []
    return [[
      { label: 'Belum ada di Help', type: 'label' as const },
      ...asing.map((k: string) => ({ label: k, disabled: true })),
    ]]
  },
  // Old Help's power button: back to the Office, WITHOUT clearing the session
  // (deploy/help/index.html:688-713). Same meaning as the power button in the
  // other modules, so it must not end the session here either.
  kaki: { label: 'Keluar ke Office', to: '/', icon: 'i-lucide-power' },
}

export default shell
