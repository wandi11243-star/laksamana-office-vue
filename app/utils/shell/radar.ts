// Module chrome of `radar` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Pusat Koordinasi',
  layar: LAYAR_RADAR,
  // The old footer: the Tim column, or "Kru" (deploy/radar render()).
  peran: me => me?.keterangan || 'Kru',
}

export default shell
