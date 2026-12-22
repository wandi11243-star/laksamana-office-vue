// One Marketing client saved at once (PATCH with the row's version), without loading the whole Marketing
// state again: the answer is the stored row, and that row goes into the shared state. Used where a click
// opens WhatsApp in front of this tab (Ucapkan on Ulang Tahun Klien, Kirim on Broadcast WhatsApp): a
// browser slows a hidden tab down, so the next click must not wait for the reload of the previous one.
import type { ClientMkt } from '~/utils/marketing'
import { tanganiKonflik } from '~/utils/versi'
import { siarkanTab } from '~/utils/tab-sync'

export function useSimpanKlienMkt() {
  const toast = useToast()
  const { data: st } = useStateMkt()
  /** Clients being saved: their rows wait, the others stay usable. */
  const sibuk = ref(new Set<string>())

  async function simpanKlien(c: ClientMkt, isi: Partial<ClientMkt>, sukses: string, action: string, detail = c.nama): Promise<boolean> {
    if (sibuk.value.has(c.id)) return false
    sibuk.value.add(c.id)
    try {
      const { data: tersimpan } = await tambalMkt<ClientMkt>('clients', c.id, isi, c.updatedAt)
      st.value = { ...st.value, clients: st.value.clients.map(x => (x.id === c.id ? tersimpan : x)) }
      toast.add({ title: sukses, color: 'success' })
      siarkanTab('marketing-state')
      void logDenganCobaLagi(() => logMkt('client', c.id, action, detail))
      return true
    }
    catch (e) {
      if (!(await tanganiKonflik(e, () => refreshNuxtData('marketing-state')))) toast.add({ title: apiErrorMessage(e), color: 'error' })
      return false
    }
    finally {
      sibuk.value.delete(c.id)
    }
  }

  return { sibuk, simpanKlien }
}
