// Module chrome of `kantor` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Kantor Virtual',
  layar: LAYAR_KANTOR,
  peran: me => me?.keterangan || 'Admin',
}

export default shell
