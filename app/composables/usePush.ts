/**
 * Web Push for the installed app (iPhone needs iOS 16.4+ and the app opened from the
 * home screen). Subscriptions live in the small `laksamana-push` service on the same
 * origin (`/push/*`), keyed by the signed-in Office user; n8n sends through it.
 */
type Keadaan = 'tidak-didukung' | 'perlu-pasang' | 'ditolak' | 'mati' | 'aktif'

function b64keUint8(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, c => c.charCodeAt(0))
}

export function usePush() {
  const token = useToken()
  const keadaan = useState<Keadaan | null>('push-keadaan', () => null)
  const sibuk = ref(false)

  const iPhone = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
  const terpasang = () => window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true

  async function cek() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      keadaan.value = iPhone() && !terpasang() ? 'perlu-pasang' : 'tidak-didukung'
      return
    }
    if (Notification.permission === 'denied') {
      keadaan.value = 'ditolak'
      return
    }
    const reg = await navigator.serviceWorker.ready
    keadaan.value = (await reg.pushManager.getSubscription()) && Notification.permission === 'granted' ? 'aktif' : 'mati'
  }

  async function aktifkan() {
    sibuk.value = true
    try {
      const izin = await Notification.requestPermission()
      if (izin !== 'granted') {
        keadaan.value = izin === 'denied' ? 'ditolak' : 'mati'
        return
      }
      const { key } = await $fetch<{ key: string }>('/push/vapid')
      const reg = await navigator.serviceWorker.ready
      const sub = (await reg.pushManager.getSubscription())
        || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64keUint8(key) })
      await $fetch('/push/subscribe', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token.value}` },
        body: { subscription: sub.toJSON() },
      })
      keadaan.value = 'aktif'
    }
    finally {
      sibuk.value = false
    }
  }

  return { keadaan, sibuk, cek, aktifkan, iPhone }
}
