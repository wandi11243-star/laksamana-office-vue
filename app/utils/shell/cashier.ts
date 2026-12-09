// Module chrome of `cashier` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawabJanji } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Cashier',
  layar: LAYAR_CASHIER,
  tambah: { label: 'Report Daily', to: '/cashier/report' },
  peran: me => (isAdminOf(me, 'cashier') ? 'Admin modul' : 'Kasir'),
  siapkan: () => terjawabJanji(muatAksesCashier()),
}

export default shell
