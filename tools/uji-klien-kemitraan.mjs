/*
 * tools/uji-klien-kemitraan.mjs — guard for app/utils/klien-kemitraan.ts (the Sponsor / Branding mark on a client).
 *
 *   node tools/uji-klien-kemitraan.mjs      (Node 24: imports the .ts directly)
 *
 * What fails SILENTLY here: a mark lost because a file spells it differently, and a filter that shows the wrong clients.
 */
const K = await import('../app/utils/klien-kemitraan.ts')

let gagal = 0
const cek = (nama, dapat, harap) => {
  const sama = JSON.stringify(dapat) === JSON.stringify(harap)
  if (!sama) gagal++
  console.log(sama ? '  OK    ' + nama : `  GAGAL ${nama}  — dapat ${JSON.stringify(dapat)}, harusnya ${JSON.stringify(harap)}`)
}

cek('any case, any order, stored in one order', K.tulisKemitraanMkt('branding,SPONSOR'), 'Sponsor, Branding')
cek('a form list', K.tulisKemitraanMkt(['Branding']), 'Branding')
cek('unknown words and empties dropped', [K.tulisKemitraanMkt('media, -'), K.tulisKemitraanMkt(undefined)], ['', ''])
const klien = [{ kemitraan: 'Sponsor' }, { kemitraan: 'Sponsor, Branding' }, {}]
cek('filter', ['', 'semua', 'Sponsor', 'Branding'].map(v => klien.filter(c => K.cocokKemitraanMkt(c, v)).length), [3, 2, 2, 1])
cek('choices with counts', K.opsiSaringKemitraanMkt(klien).map(o => o.label), ['Semua klien', 'Sponsor atau branding (2)', 'Sponsor (2)', 'Branding (1)'])

console.log(gagal ? `\n${gagal} GAGAL` : '\nsemua lolos')
process.exit(gagal ? 1 : 0)
