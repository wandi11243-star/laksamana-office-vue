// Module chrome of `finance` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Finance',
  layar: LAYAR_FINANCE,
  peran: me => peranFinance(me),
  siapkan: () => {
    muatPeranKas()
    muatPeranBrankas()
    const kas = useKasAksesSiap()
    const brankas = useBrankasAksesSiap()
    return () => kas.value !== null && brankas.value !== null
  },
}

export default shell
