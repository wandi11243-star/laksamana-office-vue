// Module chrome of `stock` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawabJanji } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Stock',
  layar: LAYAR_STOCK,
  peran: me => peranStock(me),
  lencana: () => useLencanaStock(),
  // The caller's own Ordering / Purchasing role drives the menu (GET /stock/me).
  siapkan: () => terjawabJanji(muatPeranStock()),
}

export default shell
