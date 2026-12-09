// Module chrome of `service_excellent` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawab } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Service Excellent',
  layar: LAYAR_SERVICE_EXCELLENT,
  tambah: { label: 'Catat review', to: '/service_excellent/review?catat=1' },
  peran: me => LABEL_TINGKAT_SE[tingkatSe(me)],
  siapkan: () => {
    muatPeranSE()
    return terjawab(useSeCrew(), useSePerms())
  },
}

export default shell
