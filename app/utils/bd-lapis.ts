// Optimistic layer over GET /bd/state (no Vue, no API).
//
// A moved or edited row shows at once; its write travels behind. Until the
// server has answered AND a read that STARTED after that answer has landed,
// every read is overlaid with the local row — otherwise a poll that left
// before the write would make the card jump back for a second.
//
// Order is a logical clock (`detik`), never the wall clock or a version.

/**
 * Carried by an optimistic row: resolves to its version once saved, rejects if
 * refused. A symbol, so it survives `{ ...row }` and never enters the JSON.
 */
export const TUNDA: unique symbol = Symbol('bd-tunda')

export interface BarisLapis {
  id: string
  updatedAt?: number
  [TUNDA]?: Promise<number | undefined>
}

interface Lapis {
  /** Last row known from the server; undefined = a row not created yet. */
  dasar?: BarisLapis
  baris: BarisLapis
  token: number
  /** 0 while a write is still travelling, else the tick it was answered. */
  selesai: number
}

export function buatLapisan() {
  const isi = new Map<string, Lapis>()
  let detik = 0
  const kunci = (res: string, id: string) => `${res}:${id}`

  return {
    /** Call when a read STARTS; hand the result to `tindih`. */
    tanda: () => ++detik,
    /** Writes still travelling. */
    jumlah: () => [...isi.values()].filter(l => !l.selesai).length,

    /** Show `baris` from now on; the token names this write. */
    pasang(res: string, dasar: BarisLapis | undefined, baris: BarisLapis): number {
      const k = kunci(res, baris.id)
      const lama = isi.get(k)
      const token = ++detik
      isi.set(k, { dasar: lama && !lama.selesai ? lama.dasar : dasar, baris, token, selesai: 0 })
      return token
    },
    /** Saved. Returns the row to show: the server's, or a newer local one still travelling. */
    berhasil(res: string, token: number, server: BarisLapis): BarisLapis {
      const k = kunci(res, server.id)
      const l = isi.get(k)
      if (l && !l.selesai && l.token !== token) {
        l.dasar = server
        return l.baris
      }
      isi.set(k, { dasar: server, baris: server, token, selesai: ++detik })
      return server
    },
    /** Refused. Returns the row to put back (undefined = remove it); later writes on top of it fall with it. */
    gagal(res: string, id: string): BarisLapis | undefined {
      const k = kunci(res, id)
      const l = isi.get(k)
      isi.delete(k)
      return l?.dasar
    },
    /** Overlay a read that started at `mulai`. */
    tindih<T extends { id: string }>(res: string, baris: T[], mulai: number): T[] {
      let out = baris
      for (const [k, l] of isi) {
        if (!k.startsWith(`${res}:`)) continue
        if (l.selesai && l.selesai < mulai) {
          isi.delete(k)
          continue
        }
        out = gantiBaris(out, l.baris.id, l.baris as unknown as T)
      }
      return out
    },
  }
}

/** A copy with one row replaced, added at the end when absent, or removed (`baru` undefined). */
export function gantiBaris<T extends { id: string }>(daftar: T[], id: string, baru: T | undefined): T[] {
  if (!baru) return daftar.filter(x => x.id !== id)
  return daftar.some(x => x.id === id) ? daftar.map(x => (x.id === id ? baru : x)) : [...daftar, baru]
}
