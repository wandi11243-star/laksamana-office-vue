// management.laksamanamuda.id (owner, Nov 2026; was investor.laksamanamuda.id
// until Des 2026): the same app, but on that host it is Management Compass
// only — "/" and every other module land on /investor, and
// the "Beranda Office" links are hidden. teamv1 keeps the whole Office.
// Locally, `?domain=investor` (remembered for the tab) simulates the host.

const HAL_UMUM = ['/login', '/ganti-pin', '/profil']

export function diDomainInvestor(): boolean {
  if (!import.meta.client) return false
  const host = location.hostname
  // investor. is the old host, kept only until its DNS is switched off.
  if (host.startsWith('management.') || host.startsWith('investor.')) return true
  try {
    const q = new URLSearchParams(location.search).get('domain')
    if (q === 'investor') sessionStorage.setItem('lm-domain', 'investor')
    if (q === 'office') sessionStorage.removeItem('lm-domain')
    return sessionStorage.getItem('lm-domain') === 'investor'
  }
  catch {
    return false
  }
}

/** On the investor host: where a path outside Management Compass must go instead, or null. */
export function arahDomainInvestor(path: string): string | null {
  if (!diDomainInvestor()) return null
  if (path === '/investor' || path.startsWith('/investor/') || HAL_UMUM.includes(path)) return null
  return '/investor'
}

/** Built-in modules every account holds (laksamana-api OfficeAccess::builtinModules) plus Help. */
const BAWAAN = ['radar', 'hris', 'help', 'jadwal', 'dw']

/**
 * A pure investor: Management Compass is the only module besides the built-ins
 * (owner, 28 Nov 2026). Such an account uses management.laksamanamuda.id only —
 * no Team Office — and gets no Radar-based calendar.
 */
export function hanyaInvestor(me: { modules?: string[] } | null | undefined): boolean {
  const m = me?.modules ?? []
  return m.includes('investor') && m.every(k => k === 'investor' || BAWAAN.includes(k))
}

export const URL_INVESTOR = 'https://management.laksamanamuda.id'

/** Kantor Virtual (3D office of the n8n workflows). The Office embeds it; it must list this app's origin in KANTOR_FRAME_ANCESTORS. */
export const URL_KANTOR = 'https://kantor.laksamanamuda.id'

/**
 * May this account use the management domain (owner, 4 Dec 2026)? Only holders
 * of the investor module: a Team crew member without it is turned away at the
 * login there, not shown an empty Management Compass. The API checks again.
 */
export function bolehManagement(me: { modules?: string[] } | null | undefined): boolean {
  const m = me?.modules ?? []
  return m.includes('investor') || m.includes('*')
}

export const PESAN_TOLAK_MANAGEMENT = 'Akun ini tidak punya akses Management Compass. Kru Team masuk lewat team.laksamanamuda.id; '
  + 'akses Management dibuka admin dengan mencentang modul Investor di Kelola Akses.'
