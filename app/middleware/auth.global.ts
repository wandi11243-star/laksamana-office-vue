// Every page needs a login unless it says `definePageMeta({ public: true })`.
// A page that belongs to a module says `definePageMeta({ access: ['absensi'] })`;
// users without any of those keys get a 403 page. The API enforces the same
// rule again, so this is only about not showing a screen that would fail.
import type { BdSettings } from '~/composables/useBd'
// Cashier / Task Management screen rules load only on their own routes, so
// every other page skips their code (dynamic imports below).

export default defineNuxtRouteMiddleware(async (to) => {
  if (to.meta.public) return

  // A switched-off module (MODUL[].nonaktif) has no pages, for anyone.
  if (MODUL.some(m => m.nonaktif && to.path.split('/')[1] === m.key)) {
    throw createError({ statusCode: 404, statusMessage: 'Halaman tidak ditemukan.' })
  }

  if (!useToken().value) {
    return navigateTo({ path: '/login', query: to.fullPath === '/' ? {} : { next: to.fullPath } })
  }

  const me = useMe()
  if (!me.value) {
    try {
      await fetchMe()
    }
    catch (e) {
      // A dead token (401) really means "log in again" — useApi() already
      // cleared it. Anything else (offline, 5xx) keeps the token and shows a
      // retryable error instead of bouncing between / and /login.
      if ((e as { statusCode?: number })?.statusCode === 401 || !useToken().value) {
        return navigateTo('/login')
      }
      throw createError({ statusCode: 503, statusMessage: 'Server tidak terjangkau. Periksa koneksi lalu coba lagi.' })
    }
  }

  // management.laksamanamuda.id is for holders of the investor module only (owner, 4 Dec 2026):
  // anyone else is signed out and turned away at its login.
  if (diDomainInvestor() && me.value && !bolehManagement(me.value)) {
    await useApi()('/auth/logout', { method: 'POST' }).catch(() => {}) // revoke the token too
    useToken().value = null
    useMe().value = null
    return navigateTo({ path: '/login', query: { tolak: '1' } })
  }

  // A PIN set by someone else (new account, admin reset): pick an own PIN before anything else.
  if (me.value?.harusGantiPin && to.path !== '/ganti-pin') {
    return navigateTo({ path: '/ganti-pin', query: to.fullPath === '/' ? {} : { next: to.fullPath } })
  }

  // A pure investor (Management Compass only) does not use Team Office: off to the management domain.
  // Locally (dev) the same account stays on /investor instead of leaving the dev server.
  if (!diDomainInvestor() && hanyaInvestor(me.value)) {
    if (import.meta.client && /(^|\.)laksamanamuda\.id$/.test(location.hostname)) {
      // Sign out here first: the investor logs in again on the investor domain, and this
      // browser must not keep bouncing every later visit of teamv1 (another account may
      // want to log in here).
      useToken().value = null
      useMe().value = null
      return navigateTo(URL_INVESTOR + (to.path.startsWith('/investor') ? to.fullPath : '/investor'), { external: true })
    }
    if (!to.path.startsWith('/investor') && !['/login', '/ganti-pin', '/profil'].includes(to.path)) return navigateTo('/investor')
  }

  // management.laksamanamuda.id is Management Compass only (utils/domain.ts)
  const arah = arahDomainInvestor(to.path)
  if (arah) return navigateTo(arah)

  if (to.meta.access && !hasAccess(me.value, to.meta.access)) {
    throw createError({ statusCode: 403, statusMessage: 'Anda belum punya akses ke modul ini. Minta admin membukanya di Kelola Akses.' })
  }

  // A module with its own rule (MODUL[].boleh, e.g. Kantor Virtual) is closed by URL the same way.
  const modulSendiri = MODUL.find(m => m.boleh && m.key === to.path.split('/')[1])
  if (modulSendiri && !modulSendiri.boleh!(me.value)) {
    throw createError({ statusCode: 403, statusMessage: modulSendiri.tolak ?? `${modulSendiri.label} hanya untuk admin sebuah modul. Minta admin membukanya di Kelola Akses.` })
  }

  // Cashier: same rule — a screen its admin closed in Kelola Akses stays closed by URL.
  if (to.path.startsWith('/cashier/') && me.value && !isAdminOf(me.value, 'cashier')) {
    const [{ LAYAR_CASHIER }, { layarTersembunyiCashier, muatAksesCashier }] = await Promise.all([
      import('~/utils/layar/cashier'),
      import('~/composables/useCashier'),
    ])
    const layar = LAYAR_CASHIER.find(l => to.path === l.to)
    if (layar?.key === 'akses') {
      throw createError({ statusCode: 403, statusMessage: 'Kelola Akses hanya untuk admin modul Cashier.' })
    }
    if (layar) {
      const akses = (await muatAksesCashier())?.value
      if (layarTersembunyiCashier(me.value, akses ?? {}).includes(layar.key)) {
        throw createError({ statusCode: 403, statusMessage: `${layar.label} belum dibuka untukmu. Minta admin modul Cashier membukanya di Kelola Akses.` })
      }
    }
  }

  // Task Management: a screen a BD admin closed for this crew member (Kelola
  // Akses) stays closed by URL too, not only in the menu. Detail pages follow
  // their list (a project → Projects, a PR sheet → Purchasing).
  if (to.path.startsWith('/bd/') && me.value && !isAdminOf(me.value, 'bd')) {
    const [{ LAYAR_BD }, { getBdSettings, layarTersembunyiBd }] = await Promise.all([
      import('~/utils/layar/bd'),
      import('~/composables/useBd'),
    ])
    const layar = LAYAR_BD.find(l => l.key !== 'dashboard' && (to.path === l.to || to.path.startsWith(`${l.to}/`) || to.path.startsWith(`${l.to}-`)))
    if (layar?.key === 'tim') {
      throw createError({ statusCode: 403, statusMessage: 'Kelola Akses hanya untuk admin Task Management.' })
    }
    if (layar) {
      const cache = useNuxtData<{ data?: BdSettings }>('bd-settings').data.value
      const akses = cache?.data?.aksesHalaman ?? (await getBdSettings().catch(() => null))?.data?.aksesHalaman
      if (layarTersembunyiBd(me.value, akses ?? {}).includes(layar.key)) {
        throw createError({ statusCode: 403, statusMessage: `${layar.label} belum dibuka untukmu. Minta admin Task Management membukanya di Kelola Akses.` })
      }
    }
  }
})
