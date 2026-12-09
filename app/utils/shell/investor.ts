// Module chrome of `investor` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawab } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Management Compass',
  layar: LAYAR_INVESTOR,
  // The old footer showed the name with "Akun Office" underneath
  // (investor/index.html: invStake).
  // the investor role from GET /investor/settings; the investor admin says so
  peran: () => {
    const s = useInvestorSetelan().data.value?.data?.saya
    if (!s) return 'Akun Office'
    return LABEL_PERAN_INVESTOR[s.peran] ?? 'Investor'
  },
  // the menu waits for the page matrix (GET /investor/settings)
  siapkan: () => terjawab(useInvestorSetelan()),
}

export default shell
