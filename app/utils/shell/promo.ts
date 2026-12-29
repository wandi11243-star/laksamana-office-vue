// Module chrome of `promo` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawab } from '~/utils/modul-shell'
import { belumBaca, bisaPromo, kiniWib, PERAN_PROMO } from '~/utils/promo-voucher'

const shell: ModulShell = {
  subjudul: 'Promo & Voucher',
  layar: LAYAR_PROMO,
  cari: { placeholder: 'Cari promo, voucher, atau mitra…', to: '/promo/program' },
  peran: () => {
    const p = useStatePromo().data.value?.saya.peran
    return p ? PERAN_PROMO[p] : ''
  },
  lencana: () => {
    const { data } = useStatePromo()
    return computed<Record<string, number>>(() => {
      const st = data.value
      if (!st) return { briefing: 0, program: 0 }
      return {
        briefing: belumBaca(st, kiniWib()).length,
        program: bisaPromo(st.saya, 'setuju') ? st.program.filter(p => p.status === 'ajukan' || p.revisi).length : 0,
      }
    })
  },
  siapkan: () => terjawab(useStatePromo()),
}

export default shell
