// Module chrome of `hr` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawab } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Staff Performance',
  layar: LAYAR_HR,
  peran: me => peranHrLabel(me),
  siapkan: () => {
    muatPeranHr()
    return terjawab(useHrState())
  },
}

export default shell
