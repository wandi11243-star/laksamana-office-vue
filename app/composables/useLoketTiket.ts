// The office ticket counter (laksamana-api docs/api/event.md "Box office").
import type { Envelope } from '~/composables/useApi'
import type { DenahTiket, OrderLoket } from '~/utils/event-denah'

export function useLoketTiket(eventId: MaybeRefOrGetter<string>) {
  const api = useApi()
  const acara = () => `/event/events/${toValue(eventId)}`
  const kirim = <T = OrderLoket>(path: string, body?: Record<string, unknown>) =>
    api<Envelope<T>>(path, { method: 'POST', body }).then(r => r.data)

  return {
    denah: () => api<Envelope<DenahTiket>>(`${acara()}/seat-map`).then(r => r.data),
    booking: (body: Record<string, unknown>) => kirim(`${acara()}/bookings`, body),
    bayar: (orderId: string, body: Record<string, unknown>) => kirim(`/event/bookings/${orderId}/payments`, body),
    batal: (orderId: string, reason: string) => kirim(`/event/bookings/${orderId}/cancel`, { reason }),
    kunci: (seat_ids: string[], locked: boolean, reason: string) => kirim(`${acara()}/seat-locks`, { seat_ids, locked, reason }),
    pasangDenah: () => kirim(`${acara()}/seat-map/template`),
  }
}
