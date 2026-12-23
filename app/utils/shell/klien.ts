// Module chrome of `klien` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawab } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Database Klien',
  layar: LAYAR_KLIEN,
  // The same line as in Marketing: the clients are Marketing's, and so are the rights over them.
  peran: (me) => {
    const u = sayaMkt(me, usePeranMkt().value.users)?.user
    if (!u) return ''
    return namaRoleMkt(u.role) + (u.div ? ` · ${u.div}` : '')
  },
  siapkan: () => {
    muatPeranMkt()
    return terjawab(useStateMkt())
  },
}

export default shell
