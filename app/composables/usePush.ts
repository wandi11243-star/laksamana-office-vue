/**
 * Web Push for the installed app (iPhone needs iOS 16.4+ and the app opened from the
 * home screen). Subscriptions live in the small `laksamana-push` service on the same
 * origin (`/push/*`), keyed by the signed-in Office user; n8n sends through it.
 *
 * A subscription is bound to the server's VAPID key. When that key is rotated, the old
 * subscription keeps "existing" in the browser but every push to it is rejected, so
 * `cek()` and `aktifkan()` compare keys and quietly re-subscribe with the new one.
 */
type Keadaan = 'tidak-didukung' | 'perlu-pasang' | 'ditolak' | 'mati' | 'aktif'

function b64keUint8(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, c => c.charCodeAt(0))
}

/** True when the subscription was made with this VAPID public key (unknown = assume yes). */
function kunciSama(sub: PushSubscription, key: string) {
  const ada = sub.options?.applicationServerKey
  if (!ada) return true
  const a = new Uint8Array(ada)
  const b = b64keUint8(key)
  return a.length === b.length && a.every((v, i) => v === b[i])
}

export function usePush() {
  const token = useToken()
  const keadaan = useState<Keadaan | null>('push-keadaan', () => null)
  const sibuk = ref(false)

  const iPhone = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
  const terpasang = () => window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true

  const kunciServer = async () => (await $fetch<{ key: string }>('/push/vapid')).key

  /** Subscribe with the server key (replacing a subscription made with an old key) and register it. */
  async function daftar(reg: ServiceWorkerRegistration, key: string) {
    let sub = await reg.pushManager.getSubscription()
    if (sub && !kunciSama(sub, key)) {
      await sub.unsubscribe().catch(() => {})
      sub = null
    }
    sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64keUint8(key) })
    await $fetch('/push/subscribe', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token.value}` },
      body: { subscription: sub.toJSON() },
    })
  }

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
    const sub = await reg.pushManager.getSubscription()
    if (!sub || Notification.permission !== 'granted') {
      keadaan.value = 'mati'
      return
    }
    try {
      const key = await kunciServer()
      if (!kunciSama(sub, key)) await daftar(reg, key)
      keadaan.value = 'aktif'
    }
    catch {
      keadaan.value = 'mati'
    }
  }

  async function aktifkan() {
    sibuk.value = true
    try {
      const izin = await Notification.requestPermission()
      if (izin !== 'granted') {
        keadaan.value = izin === 'denied' ? 'ditolak' : 'mati'
        return
      }
      const reg = await navigator.serviceWorker.ready
      await daftar(reg, await kunciServer())
      keadaan.value = 'aktif'
    }
    finally {
      sibuk.value = false
    }
  }

  return { keadaan, sibuk, cek, aktifkan, iPhone }
}
