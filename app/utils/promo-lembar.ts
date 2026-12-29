// The printable sheet of unique vouchers (A4, two across), one QR per code. A file the browser downloads and
// prints on its own, so it carries its own styles (the app's colours as values: it is paper, not the app).
import qrcode from 'qrcode-generator'
import type { PromoProgram, PromoVoucherBaris } from '~/utils/promo-voucher'
import { hariT, jamR, KANAL_PROMO, manfaatT, periodeT } from '~/utils/promo-voucher'
import { rupiah } from '~/utils/format'

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]!))

export function svgQR(teks: string): string {
  const q = qrcode(0, 'M')
  q.addData(teks)
  q.make()
  const n = q.getModuleCount()
  let d = ''
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ${n + 2} ${n + 2}" shape-rendering="crispEdges"><path fill="white" d="M-1-1h${n + 2}v${n + 2}h-${n + 2}z"/><path fill="black" d="${d}"/></svg>`
}

export function lembarVoucher(p: PromoProgram, vouchers: PromoVoucherBaris[]): string {
  const siap = vouchers.filter(v => v.st === 'siap' || v.st === 'bagi')
  const s = [
    hariT(p.syarat.hari) + (p.syarat.jam ? `, pukul ${jamR(p)}` : ''),
    p.syarat.kanal.map(k => KANAL_PROMO[k]).join(' atau ') + (p.syarat.min ? `, minimum ${rupiah(p.syarat.min)}` : ''),
    'Sekali pakai, tidak bisa diuangkan',
  ]
  const css = '@page{size:A4;margin:10mm}*{box-sizing:border-box}body{font:11px/1.4 Arial,sans-serif;margin:0}'
    + '.g{display:grid;grid-template-columns:93mm 93mm;gap:4mm;width:190mm}'
    + '.v{border:1px dashed;border-radius:3mm;padding:4mm;display:grid;grid-template-columns:minmax(0,1fr) 27mm;gap:3mm;height:50mm;break-inside:avoid;overflow:hidden}'
    + '.v b{display:block;font:700 15px/1.2 Georgia,serif;margin:1mm 0 1.5mm}.v small{font-weight:700}.v p{margin:0;font-size:10px}'
    + '.v div:last-child{text-align:center}.v svg{width:27mm;height:27mm;display:block}.v code{font:700 11.5px Arial;letter-spacing:.3px}'
    + '.n{padding:10px;border:1px solid;margin-bottom:12px}@media print{.n{display:none}}'
  const kartu = siap.map(v => `<div class="v"><div><small>Laksamana Muda Coffee &amp; Live Space</small><b>${esc(manfaatT(p))}</b>`
    + `<p>${esc(p.event.nama ? `Kolaborasi ${p.event.nama}` : p.nama)}<br>Berlaku ${esc(periodeT(p))}<br>${s.map(esc).join('<br>')}<br>Jl. Soekarno Hatta No. 39, Pekanbaru</p></div>`
    + `<div>${svgQR(v.kode)}<code>${esc(v.kode)}</code></div></div>`).join('')
  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Voucher ${esc(p.nama)}</title><style>${css}</style></head>`
    + `<body><div class="n">${siap.length} voucher. Tekan Ctrl+P (Mac: Cmd+P), pilih kertas A4, lalu gunting di garis putus-putus.</div><div class="g">${kartu}</div></body></html>`
}

/** A file name from a program name. */
export const namaBerkasPromo = (s: string) => s.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().replace(/\s+/g, '_').slice(0, 60)
