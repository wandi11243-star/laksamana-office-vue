// Loads the chrome of the module being opened (utils/modul-shell.ts) before
// the page shows, so the sidebar, "+" and bell are ready on the first paint
// while other modules' code stays undownloaded. Runs after auth.global.
export default defineNuxtRouteMiddleware(async (to) => {
  if (to.meta.public) return
  await muatShell(to.path.split('/')[1] ?? '')
})
