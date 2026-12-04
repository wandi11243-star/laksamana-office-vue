// Keeps the install prompt for the "Pasang aplikasi" button (composables/usePasangApp.ts).
// A plugin, so the listener exists before the browser fires the event.
export default defineNuxtPlugin(() => {
  pasangAppDengar()
})
