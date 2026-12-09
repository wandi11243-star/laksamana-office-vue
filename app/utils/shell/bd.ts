// Module chrome of `bd` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Task Management',
  layar: LAYAR_BD,
  // Old renderNav: My Task = my overdue tasks, Undangan & Notifikasi = what waits for me.
  lencana: () => useLencanaBd(),
}

export default shell
