// Module chrome of `konten` (see utils/modul-shell.ts), loaded only when the module is opened.
import type { ModulShell } from '~/utils/modul-shell'
import { terjawab } from '~/utils/modul-shell'

const shell: ModulShell = {
  subjudul: 'Konten',
  layar: LAYAR_KONTEN,
  tambah: { label: 'Konten baru', to: '/konten/detail/baru' },
  // The old footer showed the role short names, joined with "+" (roleShorts).
  peran: (me) => {
    const s = sayaKonten(me, usePeranKonten().value.users)
    if (!s) return ''
    return s.roles.map(r => (ROLES_KONTEN as Record<string, { short: string }>)[r]?.short ?? r).join(' + ')
  },
  // Profil Saya is outside the menu; the old user chip opened it (konten.md D.20).
  kaki: { label: 'Profil saya', to: '/konten/profile', icon: 'i-lucide-user-round' },
  // Red count on Approval: items waiting for approval, all brands (old updateApprovalBadge, :1683).
  lencana: () => useLencanaKonten(),
  siapkan: () => {
    muatPeranKonten()
    return terjawab(useDictKonten())
  },
}

export default shell
