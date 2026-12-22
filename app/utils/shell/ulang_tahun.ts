// Module chrome of `ulang_tahun` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawab } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Database & Ulang Tahun Klien',
  layar: LAYAR_ULANG_TAHUN,
  lencana: () => useLencanaUlangTahun(),
  // the menu waits for Marketing's access matrix, which comes with its shared state
  siapkan: () => {
    muatPeranMkt()
    return terjawab(useStateMkt())
  },
}

export default shell
