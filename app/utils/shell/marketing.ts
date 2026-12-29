// Module chrome of `marketing` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawab } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Marketing',
  layar: LAYAR_MARKETING,
  // The old top bar had no search and no "+": Lead Baru / Event Baru live on
  // their screens. Its bell (unread notifications) arrives with the
  // Notification Center (#60).
  lonceng: { label: 'Notifikasi', to: '/marketing/notifications' },
  // The bell, and the birthdays nobody has greeted yet on the Ulang tahun klien row and its tab.
  lencana: () => {
    const mkt = useLencanaMkt()
    const ultah = useLencanaUlangTahun()
    return computed(() => ({ ...mkt.value, ...ultah.value }))
  },
  // The old footer showed "<role> · <division>" (updateTopUser, :4813-4816).
  peran: (me) => {
    const u = sayaMkt(me, usePeranMkt().value.users)?.user
    if (!u) return ''
    return namaRoleMkt(u.role) + (u.div ? ` · ${u.div}` : '')
  },
  siapkan: () => {
    muatPeranMkt()
    useTutupEventLewat()
    return terjawab(useStateMkt())
  },
}

export default shell
