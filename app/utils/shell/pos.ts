// Module chrome of `pos` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'POS',
  layar: LAYAR_POS,
  tambah: { label: 'Order baru', to: '/pos/kasir' },
  peran: me => (isAdminOf(me, 'pos') ? 'Admin modul' : 'Kasir'),
  lencana: () => useLencanaPos(),
  siapkan: () => {
    mulaiPos()
    return () => true // roles come from this device first: nothing to wait for
  },
}

export default shell
