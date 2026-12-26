// Database Klien › Cocok ditawari: the packages and what the matching reads, for the page and the client card.
import { hariIni } from '~/utils/format'
import { eventFinance } from '~/utils/marketing-uang'
import { bacaPaketMkt } from '~/utils/klien-tawaran'
import type { BahanTawaranMkt } from '~/utils/klien-tawaran'
import type { EventMkt } from '~/utils/marketing'

export function useKlienTawaran() {
  const { data } = useStateMkt()
  const { ringkas } = useTingkatKlienMkt()
  const paket = computed(() => bacaPaketMkt(data.value.settings.paketTawaran))
  const nilai = (e: EventMkt) => eventFinance(e, data.value.settings).grand
  const bahan = computed<BahanTawaranMkt>(() => ({
    clients: data.value.clients,
    events: data.value.events,
    followups: data.value.followups,
    hari: hariIni(),
    ringkas,
    nilai,
  }))
  return { paket, bahan, nilai }
}
