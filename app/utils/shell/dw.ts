// Module chrome of `dw` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawab } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Daily Worker',
  layar: LAYAR_DW,
  tambah: { label: 'Minta DW', to: '/dw/permintaan?minta=1' },
  peran: me => peranDwLabel(me),
  lencana: () => useLencanaDw(),
  siapkan: () => {
    muatPeranDw()
    return terjawab(useDwOverview())
  },
}

export default shell
