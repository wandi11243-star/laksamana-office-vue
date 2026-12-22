/** GET /api/v1/me. `modules` is the server's truth for what this user may open. */
export interface Me {
  id: string
  name: string
  username: string
  keterangan: string
  modules: string[]
  adminModules: string[]
  headDivisi: string[]
  /** Beranda teams from the Tim column (laksamana-api AppSupportTim); several per person. */
  tim?: { key: string, label: string }[]
  /** Contact info from GET /me; absent on older backends. */
  email?: string
  noHp?: string
  ulid: string
  /** The PIN was set by someone else (new account, admin reset): /ganti-pin first. */
  harusGantiPin?: boolean
}

export const useMe = () => useState<Me | null>('me', () => null)

export async function fetchMe(): Promise<Me> {
  const { data } = await useApi()<Envelope<Me>>('/me')
  useMe().value = data
  return data
}

export async function login(login: string, pin: string): Promise<void> {
  const { data } = await useApi()<Envelope<{ token: string, user: Me }>>('/auth/login', {
    method: 'POST',
    body: { login, pin, device: 'office-vue' },
  })
  // Module states are kept between screens (cacheSegar); never show the
  // previous account's copy to the one signing in now.
  clearNuxtData()
  useToken().value = data.token
  await fetchMe()
}

export async function logout(): Promise<void> {
  try {
    await useApi()('/auth/logout', { method: 'POST' })
  }
  finally {
    useToken().value = null
    useMe().value = null
    await nextTick() // the cookie is written on the next tick; other tabs and the new page read it
    siarkanTab('auth-logout')
    await keLoginBersih()
  }
}

/**
 * Go to /login with a full page load. Module screens keep rows (crew phone
 * numbers among them) in useState and module variables, which clearNuxtData()
 * does not touch; only a new page forgets all of it. Clear the token first.
 */
export async function keLoginBersih(): Promise<void> {
  await nextTick()
  window.location.replace(useRouter().resolve('/login').href)
}

/** True when the user holds any of the access keys (a menu entry opens for any of them). */
export function hasAccess(me: Me | null, keys: string[]): boolean {
  return !!me && keys.some(k => me.modules.includes(k))
}

export const isAdminOf = (me: Me | null, key: string): boolean =>
  !!me && (me.adminModules.includes(key) || me.adminModules.includes('*'))

/** Admin of at least one module: the people who may also open Kantor Virtual (kantor.laksamanamuda.id uses the same rule). */
export const adminModulApa = (me: Me | null): boolean => !!me && me.adminModules.length > 0

/** Superadmin (admin of every module): the people who may open Database Klien while it holds sample data only. */
export const superadminSaja = (me: Me | null): boolean => isAdminOf(me, '*')

/** One `GET /me/badges` (api#311): `{modul: {layar: n}}` for the Beranda
 *  "Perlu tindakan" list, so it no longer opens 8–15 full states for a few
 *  numbers. Refreshed on every Beranda visit (tiny answer); module screens
 *  keep reading their own state.
 */
export type Badges = Record<string, Record<string, number>>
export const useBadges = () =>
  useAsyncData('me-badges', () => useApi()<Envelope<Badges>>('/me/badges').then(r => r.data ?? {}), {
    dedupe: 'defer',
    default: () => ({}) as Badges,
  })
export const refreshBadges = () => refreshNuxtData('me-badges')
