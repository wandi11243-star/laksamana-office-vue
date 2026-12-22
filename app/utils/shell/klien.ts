// Module chrome of `klien` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Database Klien',
  layar: LAYAR_KLIEN,
  // the red counts come from the framed page itself (Ulang tahun, Follow up)
  lencana: () => {
    const menu = useMenuKlien()
    return computed(() => Object.fromEntries((menu.value ?? []).map(b => [b.halaman, b.lencana])))
  },
}

export default shell
