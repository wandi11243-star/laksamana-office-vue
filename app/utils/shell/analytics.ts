// Module chrome of `analytics` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Analytics',
  layar: LAYAR_ANALYTICS,
  tambah: { label: 'Unggah laporan', to: '/analytics/unggah' },
  peran: me => peranAnalyticsLabel(me),
  siapkan: () => {
    muatMatriksAnalytics()
    const akses = useAnalyticsAksesSiap()
    return () => akses.value !== null
  },
}

export default shell
