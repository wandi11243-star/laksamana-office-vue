// What changed on the board between two reads, and by whom (no Vue, no API).
import type { BdTask } from '~/composables/useBd'

export interface PerubahanTask {
  id: string
  nama: string
  /** Who wrote it, as the server's task log has it. */
  oleh: string
  /** A task that was not on the board before. */
  baru: boolean
}

/** Changes nobody needs to be told about: only the card's place in the column. */
const SENYAP = ['urutan']

/**
 * Tasks somebody ELSE added or changed since `lama` was read. My own writes are
 * recognised by name in the server's log, system rows carry no name; both are
 * left out. An empty `lama` is the first read: everything would look new.
 */
export function perubahanOrangLain(lama: BdTask[], baru: BdTask[], namaku: string): PerubahanTask[] {
  if (!lama.length) return []
  const dulu = new Map(lama.map(t => [t.id, t]))
  const out: PerubahanTask[] = []
  for (const t of baru) {
    const l = dulu.get(t.id)
    const akhir = t.log?.at(-1)
    if (!akhir?.by || akhir.by === namaku) continue
    // The log entry must be newer than the copy already on screen.
    if (l && akhir.at <= (l.updatedAt ?? 0)) continue
    if (l && akhir.f?.length && akhir.f.every(k => SENYAP.includes(k))) continue
    out.push({ id: t.id, nama: t.name, oleh: akhir.by, baru: !l })
  }
  return out
}

/** One line for the changes in MY tasks: "Nico mengubah "Pesan bunga"", "Nico & Ayu mengubah 3 task kamu". */
export function kalimatPerubahan(p: PerubahanTask[]): string {
  if (!p.length) return ''
  const orang = [...new Set(p.map(x => String(x.oleh).split(' ')[0]))]
  const siapa = orang.length > 2 ? `${orang.length} orang` : orang.join(' & ')
  if (p.length === 1) return `${siapa} ${p[0]!.baru ? 'menambah' : 'mengubah'} “${p[0]!.nama}”`
  return `${siapa} mengubah ${p.length} task kamu`
}
