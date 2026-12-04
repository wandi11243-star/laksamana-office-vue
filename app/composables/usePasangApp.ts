/**
 * "Pasang aplikasi" (owner, 4 Dec 2026): put Office / Management Compass on the
 * home screen, on Android and iPhone.
 *
 * Android (and desktop Chrome/Edge) fire `beforeinstallprompt` once the page
 * qualifies; plugins/pasang-app.client.ts keeps that event so a button can
 * show the system install dialog later. iPhone Safari has no such API: the
 * only way is Share → Add to Home Screen, so the button opens those steps.
 */
interface InstallPrompt extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const promptTersimpan = shallowRef<InstallPrompt | null>(null)
const sudahPasang = ref(false)

/** Called by the plugin: remember the prompt, and note an install. */
export function pasangAppDengar() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    promptTersimpan.value = e as InstallPrompt
  })
  window.addEventListener('appinstalled', () => {
    promptTersimpan.value = null
    sudahPasang.value = true
  })
}

export function usePasangApp() {
  const iPhone = import.meta.client && (/iphone|ipad|ipod/i.test(navigator.userAgent)
    // iPadOS reports itself as a Mac; touch tells them apart
    || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1))
  const android = import.meta.client && /android/i.test(navigator.userAgent)
  const terpasang = computed(() => sudahPasang.value || (import.meta.client && (
    window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true)))
  /** The system dialog is ready (Android / Chrome). */
  const bisaLangsung = computed(() => !!promptTersimpan.value)
  /** Worth offering: not installed yet, and either the dialog is ready or the steps apply (iPhone, Android browsers without the event). */
  const bisa = computed(() => !terpasang.value && (bisaLangsung.value || iPhone || android))

  /** Shows the system dialog. true = installed, false = declined, null = no dialog here (show the steps). */
  async function pasang(): Promise<boolean | null> {
    const p = promptTersimpan.value
    if (!p) return null
    await p.prompt()
    const { outcome } = await p.userChoice
    promptTersimpan.value = null // one use only
    if (outcome === 'accepted') sudahPasang.value = true
    return outcome === 'accepted'
  }

  return { iPhone, android, terpasang, bisaLangsung, bisa, pasang }
}
