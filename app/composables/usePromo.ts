// Promo & Voucher module. Field names exactly as laksamana-api sends them (docs/api/promo.md). One read
// (`/promo/state`) feeds every screen; a write refreshes it.
import type { PromoDetail, PromoHak, PromoState } from '~/utils/promo-voucher'
import { bisaPromo, kiniWib } from '~/utils/promo-voucher'

export function useStatePromo() {
  return useAsyncData('promo-state', async () => (await useApi()<Envelope<PromoState>>('/promo/state')).data)
}

export function useDetailPromo(id: MaybeRefOrGetter<string>) {
  return useAsyncData('promo-detail', async () => {
    const k = toValue(id)
    if (!k) return null
    return { id: k, ...(await useApi()<Envelope<PromoDetail>>(`/promo/program/${k}`)).data }
  }, { watch: [() => toValue(id)] })
}

/** The WIB clock, moving once a minute, so "Berlaku sekarang" follows the hour. */
export function useKiniPromo() {
  const k = ref(kiniWib())
  let t: ReturnType<typeof setInterval> | undefined
  onMounted(() => {
    k.value = kiniWib()
    t = setInterval(() => (k.value = kiniWib()), 30_000)
  })
  onBeforeUnmount(() => clearInterval(t))
  return k
}

/** What I may do here (the server checks again). */
export function usePromoHak() {
  const { data } = useStatePromo()
  return (hak: PromoHak) => bisaPromo(data.value?.saya, hak)
}

/** One write: busy flag, a toast, and a fresh state. False when the server refused. */
export function usePromoKirim() {
  const toast = useToast()
  const sibuk = ref(false)
  async function kirim(tulis: () => Promise<unknown>, sukses?: string): Promise<boolean> {
    if (sibuk.value) return false
    sibuk.value = true
    try {
      await tulis()
      await Promise.all([refreshNuxtData('promo-state'), refreshNuxtData('promo-detail')])
      if (sukses) toast.add({ title: sukses, color: 'success' })
      return true
    }
    catch (e) {
      toast.add({ title: apiErrorMessage(e), color: 'error' })
      // someone else changed it: show what is there now
      if (apiErrorCode(e) === 'conflict') await Promise.all([refreshNuxtData('promo-state'), refreshNuxtData('promo-detail')])
      return false
    }
    finally {
      sibuk.value = false
    }
  }
  return { sibuk, kirim }
}

export function useSalinPromo() {
  const toast = useToast()
  return async (teks: string, pesan = 'Tersalin.') => {
    try {
      await navigator.clipboard.writeText(teks)
      toast.add({ title: pesan, color: 'success' })
    }
    catch {
      toast.add({ title: 'Browser ini tidak mengizinkan menyalin otomatis.', color: 'error' })
    }
  }
}

export function unduhBerkas(nama: string, isi: string, mime: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([isi], { type: mime }))
  a.download = nama
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
