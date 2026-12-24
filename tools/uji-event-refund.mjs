/*
 * tools/uji-event-refund.mjs — guard for app/utils/event-refund.ts.
 *
 *   node tools/uji-event-refund.mjs      (Node 24+: imports the .ts directly)
 *
 * The rules that once left real orders stuck (commit d7a682d in
 * laksamana-office):
 *   - refundAktif: the still-living request wins, never the last row;
 *   - refundGantung: Approved request + order not Refunded;
 */
import * as R from '../app/utils/event-refund.ts'

let ok = 0
let gagal = 0
const cek = (nama, syarat, ket = '') => {
  if (syarat) {
    ok++
    console.log('  OK    ' + nama)
  }
  else {
    gagal++
    console.log('  GAGAL ' + nama + (ket ? ' — ' + ket : ''))
  }
}

const refunds = [
  { id: 'r1', order_id: 'o1', status: 'Rejected' },
  { id: 'r2', order_id: 'o1', status: 'Approved' },
  { id: 'r3', order_id: 'o2', status: 'Pending' },
]

// refundAktif: living request first, not the last row
cek('aktif mengalahkan riwayat tolak', R.refundAktif('o1', refunds)?.id === 'r2', JSON.stringify(R.refundAktif('o1', refunds)))
cek('pending ikut aktif', R.refundAktif('o2', refunds)?.id === 'r3')
cek('tanpa pengajuan = undefined', R.refundAktif('o9', refunds) === undefined)
cek('hanya riwayat tolak = undefined', R.refundAktif('o1', [refunds[0]]) === undefined)

// refundGantung
cek('gantung: Approved + Paid', R.refundGantung({ id: 'r', status: 'Approved' }, { id: 'o', payment_status: 'Paid' }) === true)
cek('selesai: Approved + Refunded', R.refundGantung({ id: 'r', status: 'Approved' }, { id: 'o', payment_status: 'Refunded' }) === false)
cek('pending tidak gantung', R.refundGantung({ id: 'r', status: 'Pending' }, { id: 'o', payment_status: 'Paid' }) === false)
cek('tanpa pesanan tidak gantung', R.refundGantung({ id: 'r', status: 'Approved' }) === false)

console.log(`\n${ok} OK, ${gagal} GAGAL`)
process.exit(gagal ? 1 : 0)
