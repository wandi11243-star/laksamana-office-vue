import type { PromoTiket } from '~/utils/event-denah'

/** Tickets of one booking line: a seat (qty 1) or the standing tickets of a class. */
export interface BarisPromo { classId: string, list: number, qty: number }

/**
 * What a promo makes of the lines, as a preview: the server prices the booking
 * itself (TicketPromo in laksamana-api, keep the two in step). A line outside
 * the promo is `null`. `pesan` says why the promo gives nothing.
 */
export function hargaPromo(promo: PromoTiket, baris: BarisPromo[]): { harga: (number | null)[], pesan: string } {
  const kena = baris.map((b, i) => ({ b, i })).filter(x => promo.class_ids.includes(x.b.classId))
  const harga: (number | null)[] = baris.map(() => null)
  if (!kena.length) return { harga, pesan: 'Promo ini tidak berlaku untuk tiket yang dipilih.' }
  const jumlah = kena.reduce((a, x) => a + x.b.qty, 0)

  if (promo.type === 'gratis') {
    let gratis = Math.floor(jumlah / (promo.buy + promo.free)) * promo.free
    const pesan = gratis ? '' : `Butuh minimal ${promo.buy + promo.free} tiket (sudah termasuk yang gratis).`
    for (const { b, i } of kena.sort((x, y) => x.b.list - y.b.list || x.i - y.i)) {
      const diberi = Math.min(gratis, b.qty)
      gratis -= diberi
      harga[i] = b.list * (b.qty - diberi)
    }
    return { harga, pesan }
  }

  const tingkat = [...promo.tiers].sort((a, b) => a.min - b.min).filter(t => jumlah >= t.min).at(-1)
  for (const { b, i } of kena) harga[i] = (tingkat?.price ?? b.list) * b.qty
  return { harga, pesan: tingkat ? '' : `Belum dapat potongan: mulai ${Math.min(...promo.tiers.map(t => t.min))} tiket.` }
}

/** One line under a promo's name. */
export function ringkasPromo(p: PromoTiket) {
  return p.type === 'gratis'
    ? `Beli ${p.buy} gratis ${p.free}`
    : p.tiers.map(t => `${t.min}+ tiket ${rupiah(t.price)}`).join(' · ')
}
