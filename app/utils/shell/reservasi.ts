// Module chrome of `reservasi` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawab } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Reservasi',
  layar: LAYAR_RESERVASI,
  cari: { placeholder: 'Cari nama tamu, no. HP…', to: '/reservasi/dashboard' },
  peran: me => ROLE_LABEL_RESERVASI[roleReservasi(me)],
  lencana: () => useLencanaReservasi(),
  siapkan: () => {
    muatPeranReservasi()
    return terjawab(useSection('users'), useSection('perms'))
  },
}

export default shell
