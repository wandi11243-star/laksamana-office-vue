// Module chrome of `akademi` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawab } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Akademi',
  layar: LAYAR_AKADEMI,
  // The old footer showed the crew member's Office title; "Kru" while the row
  // is not in the local crew list yet (roster sync is admin-only, see gap G-18).
  peran: me => kruSaya(me)?.title || 'Kru',
  siapkan: () => {
    muatAkademiKru()
    return terjawab(useAkademiState())
  },
}

export default shell
