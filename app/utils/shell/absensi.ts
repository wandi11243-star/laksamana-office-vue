// Module chrome of `absensi` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawab } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Absensi',
  layar: LAYAR_ABSENSI,
  peran: () => (useAbsensiSiapa().value?.hr ? 'HR Absensi' : 'Kru'),
  lencana: () => useLencanaAbsensi(),
  siapkan: () => {
    muatAbsensiSiapa()
    return terjawab(useAbsensiContext())
  },
}

export default shell
