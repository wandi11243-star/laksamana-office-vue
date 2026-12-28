// Quantities typed the Indonesian way: "1.250,5". Pure, so
// tools/uji-stock-catat.mjs runs it. The parent keeps a bare number string
// ("1250.5"), the same thing a plain `type="number"` input gave.

/** "1250.5" -> "1.250,5". Empty or not a number -> "". */
export function tulisAngka(v: unknown, desimal = 2): string {
  if (v === null || v === undefined || String(v).trim() === '') return ''
  const n = Number(v)
  return Number.isFinite(n) ? n.toLocaleString('id-ID', { maximumFractionDigits: desimal }) : ''
}

/**
 * The − / + buttons of an order line. Whole steps from 1 up; below 1 in tenths
 * (owner, Dec 2026: 0.1 is a valid order), never under 0.1.
 */
export function geserJumlah(qty: unknown, arah: 1 | -1): number {
  const n = Number(qty) || 0
  const langkah = arah > 0 ? (n < 1 ? 0.1 : 1) : (n > 1 ? 1 : 0.1)
  return Math.max(0.1, Math.round((n + arah * langkah) * 1000) / 1000)
}

/**
 * One keystroke or paste. `sebelumnya` is what the field showed before it, which
 * tells a thousands dot (ours) from a dot the person just typed as the decimal
 * mark. Returns what to show and the bare value; an unfinished "12," stays on
 * screen while its value is already 12.
 */
export function bacaKetik(ketikan: string, sebelumnya: string, desimal = 2, negatif = false): { teks: string, nilai: string } {
  let t = String(ketikan)
  const minus = negatif && t.trim().startsWith('-') ? '-' : ''
  if (desimal > 0 && !t.includes(',')) {
    // exactly one dot was added to what was there: the person means a decimal comma
    const i = [...t].findIndex((c, k) => c === '.' && t.slice(0, k) + t.slice(k + 1) === sebelumnya)
    if (i >= 0) t = `${t.slice(0, i)},${t.slice(i + 1)}`
    else if (/^-?0\.\d*$/.test(t)) t = t.replace('.', ',') // pasted "0.5"
  }
  const [bulat = '', ...sisa] = t.replace(/[^\d,]/g, '').split(',')
  const koma = desimal > 0 && sisa.length > 0
  const pecahan = koma ? sisa.join('').slice(0, desimal) : ''
  // without decimals everything typed is one whole number
  const utuh = (desimal > 0 ? bulat : bulat + sisa.join('')).replace(/^0+(?=\d)/, '')
  if (!utuh && !koma) return { teks: minus, nilai: '' }
  const depan = Number(utuh || '0').toLocaleString('id-ID')
  return {
    teks: minus + (koma ? `${depan},${pecahan}` : depan),
    nilai: minus + (pecahan ? `${utuh || '0'}.${pecahan}` : (utuh || '0')),
  }
}
