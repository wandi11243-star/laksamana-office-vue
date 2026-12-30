// Picking a table on the booking form's plan: who holds it, what a click on it
// asks, and what the 3D picture writes on it.
//
// The 2D plan (DenahPeta, mode 'pilih') and the 3D one (ReservasiDenah3D) both
// ask here, so they can never answer differently for the same table. The lock
// rules themselves are in kunci-meja.ts.
//
// Pure: no Vue, no API. Checked by tools/uji-denah.mjs.
import type { Reservasi } from '~/composables/useReservasi'
import type { RupaMeja } from '~/utils/event-3d/adegan'
import type { StatusMeja } from '~/utils/kunci-meja'
import { TUMPANG_MEPET_MIN, absMin, fmtMenit, isSeated, occupiedMap } from '~/utils/kunci-meja'

/** The form's own date and time: every gap is measured from these. */
export interface SaatPilih { tanggal: string, jam?: string }

export interface PermintaanTumpang {
  meja: string
  tanggal: string
  jam: string
  lawan: Reservasi
  /** Locked outright: no question, nothing the crew can answer. */
  kunci: boolean
  /** Within 2 hours: the party will practically meet at the same table. */
  mepet: boolean
  pesan: string
}

/**
 * Who holds each table at the form's time (`occ`), and the day's LATER bookings
 * (owner, Dec 2026: the form's plan must match the dashboard's, "takutnya
 * double"). Beyond the ±3h window those do not lock the table, but it is drawn
 * booked with their time, and picking it asks first. An earlier one has long
 * left by then, so it is not drawn.
 */
export function petaPilih(rows: Reservasi[], o: SaatPilih & { kecualiId?: string | null, dineEst: number }): { occ: Map<string, Reservasi[]>, later: Map<string, Reservasi[]> } {
  const { tanggal, jam, kecualiId: exceptId, dineEst } = o
  const occ = occupiedMap(rows, { date: tanggal, time: jam, exceptId, dineEst })
  const later = new Map<string, Reservasi[]>()
  if (jam) {
    const t = absMin(tanggal, jam)
    for (const [id, list] of occupiedMap(rows, { date: tanggal, exceptId, dineEst })) {
      const hari = list.filter(r => r.date === tanggal && absMin(r.date, r.time) > t && !occ.get(id)?.includes(r))
      if (hari.length) later.set(id, hari)
    }
  }
  return { occ, later }
}

/** What a click on this table has to ask or refuse first; null = pick it, or let it go when it was picked. */
export function tanyaPilih(stat: StatusMeja, meja: string, { tanggal, jam = '' }: SaatPilih): PermintaanTumpang | null {
  if (stat.state === 'terpilih') return null
  const r0 = stat.list[0]
  if (r0) {
    // Locked tables are refused, and overridable ones ask first. A button that
    // does nothing at all reads as a broken screen, so the caller gets the
    // message either way.
    const { kunci } = stat
    const beda = Math.abs(absMin(r0.date, r0.time) - absMin(tanggal, jam))
    return {
      meja, tanggal, jam, lawan: r0, kunci,
      mepet: !kunci && beda <= TUMPANG_MEPET_MIN,
      pesan: kunci
        ? (isSeated(r0)
            ? `Meja ${meja} sedang diduduki ${r0.name} — tandai "Selesai" dulu kalau tamunya sudah pulang.`
            : `Meja ${meja} terkunci — ${r0.name} jam ${r0.time}, tinggal ${fmtMenit(beda)} lagi.`)
        : `Meja ${meja} sudah dipesan ${r0.name} jam ${r0.time}. Kalau tetap dipakai, kamu yang memastikan mejanya kosong tepat waktu.`,
    }
  }
  const r1 = stat.next
  if (!r1) return null
  return {
    meja, tanggal, jam, lawan: r1, kunci: false, mepet: false,
    pesan: `Meja ${meja} juga dipesan ${r1.name} jam ${r1.time} di tanggal ini (lebih dari 3 jam dari jam yang kamu pilih). Kalau tetap dipakai, pastikan mejanya sudah kosong sebelum jam itu.`,
  }
}

// --- the 3D picture ------------------------------------------------------------

export type KelompokMeja = 'kosong' | 'terpilih' | 'pending' | 'confirmed' | 'datang' | 'sharing' | 'dipesan' | 'terkunci'

/** The status bar over the 3D plan: every group, always, because it explains the colours too. `warna` = a token of main.css. */
export const KELOMPOK_MEJA: { nilai: KelompokMeja, label: string, warna: string, titik: string, isi: string }[] = [
  { nilai: 'kosong', label: 'Kosong', warna: 'denah-kosong', titik: 'bg-denah-kosong ring-1 ring-meja-kosong-ink', isi: 'bg-meja-kosong-ink text-white' },
  { nilai: 'terpilih', label: 'Terpilih', warna: 'denah-pilih', titik: 'bg-denah-pilih', isi: 'bg-denah-pilih text-white' },
  { nilai: 'pending', label: 'Pending', warna: 'meja-pending', titik: 'bg-meja-pending', isi: 'bg-meja-pending text-meja-pending-ink' },
  { nilai: 'confirmed', label: 'Confirmed', warna: 'meja-confirmed', titik: 'bg-meja-confirmed', isi: 'bg-meja-confirmed-line text-white' },
  { nilai: 'datang', label: 'Sudah datang', warna: 'meja-datang', titik: 'bg-meja-datang', isi: 'bg-meja-datang text-white' },
  { nilai: 'sharing', label: 'Sharing', warna: 'meja-sharing', titik: 'bg-meja-sharing', isi: 'bg-meja-sharing text-white' },
  { nilai: 'dipesan', label: 'Dipesan nanti', warna: 'meja-dipesan-line', titik: 'bg-meja-dipesan-line', isi: 'bg-meja-dipesan-line text-white' },
  { nilai: 'terkunci', label: 'Terkunci', warna: 'meja-lain', titik: 'bg-meja-lain', isi: 'bg-meja-lain text-white' },
]

/** Booked and still possible keeps its status colour; too close to its time counts as locked, whatever the status. */
function kelompok({ state, kunci }: StatusMeja): KelompokMeja {
  if (state === 'pending' || state === 'confirmed') return kunci ? 'terkunci' : state
  return state === 'mepet' ? 'terkunci' : state
}

/** "4-5" → "4 - 5 pax"; '' for a table without a capacity. */
export const paxTeks = (cap: unknown) => (String(cap ?? '').trim() ? `${String(cap).trim().replace(/\s*-\s*/g, ' - ')} pax` : '')

/**
 * One table on the 3D plan. The plate carries the status and the time, NEVER a
 * name: the crew may turn this screen to the guest who is choosing (owner, Dec 2026).
 */
export function rupaMeja(stat: StatusMeja, cap: string, tanggal: string): RupaMeja & { kelompok: KelompokMeja } {
  const k = kelompok(stat)
  const r = stat.list[0] ?? stat.next
  const jam = r ? (r.date === tanggal ? r.time : `${r.time} (${r.date.slice(8, 10)})`) : ''
  const teks: Record<KelompokMeja, string> = {
    kosong: paxTeks(cap) || 'Kosong',
    terpilih: 'Terpilih',
    pending: `Pending ${jam}`,
    confirmed: `Confirmed ${jam}`,
    datang: 'Sudah datang',
    sharing: stat.list.length > 1 ? `Sharing · ${stat.list.length} grup` : 'Sharing',
    dipesan: `Dipesan ${jam}`,
    terkunci: `Terkunci ${jam}`,
  }
  return {
    kelompok: k,
    warna: k === 'kosong' ? '' : KELOMPOK_MEJA.find(x => x.nilai === k)!.warna,
    gelap: k === 'pending',
    teks: teks[k].trim(),
    terpilih: k === 'terpilih',
  }
}
