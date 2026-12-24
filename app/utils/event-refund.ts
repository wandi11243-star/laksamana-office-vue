// Reading refund requests. Running one is the server's job since Dec 2026
// (POST /event/refunds/{id}/approve): all of it or nothing.
//
// Sources (laksamana-office/deploy/event/index.html): refundAktif :10097,
// refundGantung :10182.

export interface RefundBaris {
  id: string
  order_id?: string
  status?: string
  [key: string]: unknown
}

export interface OrderBaris {
  id: string
  payment_status?: string
  [key: string]: unknown
}

/** `refundAktif(oid)` (`:10097`): one living request per order — anything but
 *  Rejected. A rejected request frees the order for a fresh one. */
export function refundAktif(oid: string, refunds: RefundBaris[]): RefundBaris | undefined {
  return refunds.find(r => r.order_id === oid && (r.status ?? '') !== 'Rejected')
}

/** `refundGantung(r)` (`:10182`): Approved on paper, but the order is not
 *  Refunded yet — born from the old approval that only flipped the request
 *  status. Such an order is stuck: not paid, not refunded, not re-requestable,
 *  and its event looks undeletable. */
export function refundGantung(r: RefundBaris | undefined | null, order?: OrderBaris | null): boolean {
  if (!r || (r.status ?? '') !== 'Approved') return false
  if (!order) return false
  return (order.payment_status ?? '') !== 'Refunded'
}
