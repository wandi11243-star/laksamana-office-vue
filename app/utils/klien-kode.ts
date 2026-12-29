// Database Klien › kode klien (28 Dec 2026, BD task "Buat kode unik client event Laksamana Muda"; the format is the
// owner's CRM file, its nomorKlien(): "LM-" and five digits, one series for individuals and companies). A client
// keeps its code for good: it is stored on the client (`kode`), given when the client is added, and the clients that
// were there before get theirs once, oldest first, from Database Klien › Pengaturan.
//
// The next number comes from the clients this browser has loaded, so two people adding a client in the same second
// could get the same one. That is rare and it shows: Pengaturan counts the doubles, and the same button gives the
// newer client a new code while the older one keeps its own. Codes of merged clients (`gabungan`) count as used, so a
// code is not handed out again after a merge. A deleted client's code can come back only if it was the highest.
// Pure: no Vue, no API. Guard: tools/uji-klien-kode.mjs.
import type { ClientMkt } from '~/utils/marketing'

export const AWALAN_KODE_KLIEN = 'LM-'
const POLA = /^LM-(\d{5,})$/

/** 42 → "LM-00042". */
export const tulisKodeKlienMkt = (n: number) => `${AWALAN_KODE_KLIEN}${String(n).padStart(5, '0')}`

/** The number in a code ("LM-00042" → 42); null when it is not one of ours. Case and outer spaces do not matter. */
export function angkaKodeKlienMkt(kode: unknown): number | null {
  const m = POLA.exec(String(kode ?? '').trim().toUpperCase())
  return m ? Number(m[1]) : null
}

/** A client's code, written the one way; '' when it has none. */
export function kodeKlienMkt(c: Pick<ClientMkt, 'kode'> | null | undefined): string {
  const n = angkaKodeKlienMkt(c?.kode)
  return n === null ? '' : tulisKodeKlienMkt(n)
}

/** The highest number in use: every client's code, and the codes of the clients merged into them. */
export function angkaTertinggiMkt(clients: readonly ClientMkt[]): number {
  let maks = 0
  const lihat = (kode: unknown) => {
    const n = angkaKodeKlienMkt(kode)
    if (n !== null && n > maks) maks = n
  }
  for (const c of clients) {
    lihat(c.kode)
    for (const g of c.gabungan ?? []) lihat(g.data?.kode)
  }
  return maks
}

/** The codes for `n` clients added now, in the order they are added. */
export function kodeBaruMkt(clients: readonly ClientMkt[], n = 1): string[] {
  const awal = angkaTertinggiMkt(clients)
  return Array.from({ length: Math.max(0, n) }, (_, i) => tulisKodeKlienMkt(awal + i + 1))
}

/** The code for one client added now. */
export const kodeBerikutMkt = (clients: readonly ClientMkt[]) => tulisKodeKlienMkt(angkaTertinggiMkt(clients) + 1)

/**
 * When the client was added, comparable as text. Clients added here store the day ("2026-12-23"); the server fills
 * a timestamp in milliseconds when none was sent. A client with neither sorts first: those are the oldest records.
 */
function waktuDibuat(c: ClientMkt): string {
  const v: unknown = c.createdAt
  const ms = typeof v === 'number' ? v : /^\d{10,}$/.test(String(v ?? '').trim()) ? Number(v) : Number.NaN
  if (Number.isFinite(ms)) {
    const d = new Date(ms)
    return Number.isNaN(d.getTime()) ? '' : d.toISOString()
  }
  return String(v ?? '').trim()
}

export interface RencanaKodeMkt {
  /** Clients without a code, oldest first, with the code each gets. */
  beri: { c: ClientMkt, kode: string }[]
  /** Clients whose code an older client already holds, with the new code each gets. */
  ganti: { c: ClientMkt, lama: string, kode: string }[]
  /** Clients that hold a code of their own. */
  punya: number
}

/**
 * What Pengaturan's button writes: a code for every client without one, oldest first, and a new code for every
 * client whose code an older client holds. The numbers continue after the highest in use. Running it again after a
 * run that stopped half-way gives the rest, never a second code to a client that has one.
 */
export function rencanaKodeMkt(clients: readonly ClientMkt[]): RencanaKodeMkt {
  const urut = clients.slice().sort((a, b) => waktuDibuat(a).localeCompare(waktuDibuat(b)) || a.id.localeCompare(b.id))
  const dipakai = new Set<string>()
  const tanpa: ClientMkt[] = []
  const dobel: ClientMkt[] = []
  for (const c of urut) {
    const k = kodeKlienMkt(c)
    if (!k) tanpa.push(c)
    else if (dipakai.has(k)) dobel.push(c)
    else dipakai.add(k)
  }
  let n = angkaTertinggiMkt(clients)
  return {
    beri: tanpa.map(c => ({ c, kode: tulisKodeKlienMkt(++n) })),
    ganti: dobel.map(c => ({ c, lama: kodeKlienMkt(c), kode: tulisKodeKlienMkt(++n) })),
    punya: dipakai.size,
  }
}
