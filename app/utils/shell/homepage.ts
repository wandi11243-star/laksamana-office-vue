// Module chrome of `homepage` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Homepage',
  layar: LAYAR_HOMEPAGE,
  peran: me => [me?.modules.includes('menu') && 'Menu', me?.modules.includes('news') && 'Berita', me?.modules.includes('homepage') && 'Event & promo'].filter(Boolean).join(' · '),
}

export default shell
