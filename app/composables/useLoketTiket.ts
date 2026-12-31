// The office ticket counter (laksamana-api docs/api/event.md "Box office").
import type { Envelope } from '~/composables/useApi'
import type { DenahTiket, OrderLoket, PerbaruanDenah, PesananTiket, RekapTiket, TamuPulang, TemplatDenah, TiketPesanan } from '~/utils/event-denah'

export function useLoketTiket(eventId: MaybeRefOrGetter<string>) {
  const api = useApi()
  const acara = () => `/event/events/${toValue(eventId)}`
  const kirim = <T = OrderLoket>(path: string, body?: Record<string, unknown>) =>
    api<Envelope<T>>(path, { method: 'POST', body }).then(r => r.data)

  return {
    denah: () => api<Envelope<DenahTiket>>(`${acara()}/seat-map`).then(r => r.data),
    booking: (body: Record<string, unknown>) => kirim(`${acara()}/bookings`, body),
    bayar: (orderId: string, body: Record<string, unknown>) => kirim(`/event/bookings/${orderId}/payments`, body),
    batal: (orderId: string, reason: string, forfeit = false) => kirim(`/event/bookings/${orderId}/cancel`, { reason, forfeit }),
    kunci: (seat_ids: string[], locked: boolean, reason: string) => kirim(`${acara()}/seat-locks`, { seat_ids, locked, reason }),
    pasangDenah: (template_id?: string, replace = false) => kirim(`${acara()}/seat-map/template`, { template_id, replace }),
    simpanDenah: (version: string, objects: unknown[]) => api(`${acara()}/seat-map`, { method: 'PUT', body: { version, objects } }),
    perbaruiDenah: (version?: string) => kirim<PerbaruanDenah>(`${acara()}/seat-map/refresh`, { version }),
    templat: () => api<Envelope<TemplatDenah[]>>('/event/seat-templates'),
    simpanTemplat: (name: string) => kirim('/event/seat-templates', { name, event_id: toValue(eventId) }),
    hapusTemplat: (id: string) => api(`/event/seat-templates/${id}`, { method: 'DELETE' }),
    pesanan: (query: Record<string, unknown>) => api<Envelope<PesananTiket[]>>(`${acara()}/bookings`, { query }),
    rekap: (query: Record<string, unknown>) => api<Envelope<RekapTiket>>('/event/ticket-recap', { query }),
    rekapCsv: (query: Record<string, unknown>) => api<Blob>('/event/ticket-recap.csv', { query, responseType: 'blob' }),
    pindah: (orderId: string, moves: { from: string, to: string }[]) => kirim(`/event/bookings/${orderId}/move`, { moves }),
    tambah: (orderId: string, body: Record<string, unknown>) => kirim(`/event/bookings/${orderId}/seats`, body),
    tukar: (orderId: string, body: Record<string, unknown>) => kirim(`/event/bookings/${orderId}/exchange`, body),
    ajukanRefund: (orderId: string, body: { amount: number, method: string, reason: string }) => kirim(`/event/bookings/${orderId}/refunds`, body),
    setujuiRefund: (refundId: string) => kirim(`/event/refunds/${refundId}/approve`),
    /** Photos are shrunk first: a phone shot is several MB and uploads crawl. */
    unggahBukti: async (orderId: string, file: File) => {
      const data = await buktiKeDataUri(file)
      return kirim(`/event/bookings/${orderId}/proofs`, { dataBase64: data, fileName: namaBukti(file, data), mimeType: data.slice(5, data.indexOf(';')) })
    },
    bukti: (orderId: string, key: string) => api<Blob>(`/event/bookings/${orderId}/proofs/${key}`, { responseType: 'blob' }),
    hapusBukti: (orderId: string, key: string) => api(`/event/bookings/${orderId}/proofs/${key}`, { method: 'DELETE' }),
    simpanPromo: (promos: unknown[]) => api(`${acara()}/promos`, { method: 'PUT', body: { promos } }),
    masuk: (orderId: string, arrived: number) => kirim<{ arrived: number, tickets: number }>(`/event/bookings/${orderId}/arrivals`, { arrived }),
    batalMasuk: (orderId: string, arrived: number) => kirim<{ arrived: number, tickets: number }>(`/event/bookings/${orderId}/arrivals/undo`, { arrived }),
    tamuPulang: (orderId: string) => api<Envelope<{ leave: TamuPulang, back: TamuPulang }>>(`/event/bookings/${orderId}/departures`).then(r => r.data),
    pulang: (orderId: string, body: Record<string, unknown>) => kirim<{ left: number, tickets: number }>(`/event/bookings/${orderId}/departures`, body),
    masukLagi: (orderId: string, body: Record<string, unknown>) => kirim<{ left: number, tickets: number }>(`/event/bookings/${orderId}/departures/undo`, body),
    hapusKursi: (orderId: string, body: Record<string, unknown>) => kirim(`/event/bookings/${orderId}/seats/remove`, body),
    mejaEkstra: (orderId: string, line: number, meja: string, floor: string) => kirim(`/event/bookings/${orderId}/extras/table`, { line, meja, floor }),
    batalTambah: (orderId: string, key: string) => kirim(`/event/bookings/${orderId}/seats/undo`, { key }),
    pulihkan: (orderId: string) => kirim(`/event/bookings/${orderId}/restore`),
    kontak: (orderId: string, body: { name: string, phone: string, jenis?: string, voucher?: string }) => kirim(`/event/bookings/${orderId}/contact`, body),
    koreksi: (orderId: string, body: { reason: string, total?: number, remove?: boolean, payment?: { key: string, method: string, amount: number } }) => kirim(`/event/bookings/${orderId}/corrections`, body),
    tiket: (orderId: string) => api<Envelope<TiketPesanan[]>>(`/event/bookings/${orderId}/tickets`).then(r => r.data),
    batalBayar: (orderId: string, reason: string, key?: string) => kirim(`/event/bookings/${orderId}/void`, { reason, key }),
  }
}
