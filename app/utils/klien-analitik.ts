// Database Klien › Analitik and the potential score (owner, 25 Dec 2026, from the owner's CRM file). Counted from
// the clients, events and follow-ups Marketing already has. The score is rules, not a guess: every point comes
// with its reason, and its weights are `potensiKlien` in Marketing's `settings` document.
// Pure: no Vue, no API. Guard: tools/uji-klien-analitik.mjs.
import type { ClientMkt, EventMkt, FollowupMkt } from '~/utils/marketing'
import { hariAntaraMkt } from '~/utils/marketing'
import { eventJadiDatangMkt, tglBatalMkt } from '~/utils/klien-tawaran'
import { jenisEventKlienMkt } from '~/utils/klien-kelompok'
import { perusahaanMkt } from '~/utils/marketing-profil'

type Nilai = (e: EventMkt) => number
const tglSah = (t?: string) => (/^\d{4}-\d{2}-\d{2}/.test(t ?? '') ? t!.slice(0, 10) : '')

// ---------------------------------------------------------------- analytics

export interface BulanAnalitikMkt { bulan: string, event: number, nilai: number, klienBaru: number }

/** The last `n` months ending with this one: finished events, their total, and clients added. */
export function perBulanMkt(clients: ClientMkt[], events: EventMkt[], nilai: Nilai, hari: string, n = 12): BulanAnalitikMkt[] {
  const [y, m] = hari.split('-').map(Number) as [number, number]
  const bulan = Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(y, m - n + i, 1))
    return { bulan: d.toISOString().slice(0, 7), event: 0, nilai: 0, klienBaru: 0 }
  })
  const di = new Map(bulan.map(b => [b.bulan, b]))
  for (const e of events) {
    if (e.status !== 'Event Done') continue
    const b = di.get(tglSah(e.tanggal).slice(0, 7))
    if (!b) continue
    b.event++
    b.nilai += nilai(e)
  }
  for (const c of clients) {
    const b = di.get(tglSah(c.createdAt).slice(0, 7))
    if (b) b.klienBaru++
  }
  return bulan
}

export interface SumberAnalitikMkt { sumber: string, klien: number, pernahEvent: number, nilai: number }

export interface AnalitikKlienMkt {
  /** Finished events in the period, their total, and who held them. */
  event: number
  nilai: number
  klienEvent: number
  /** Of those who ever finished an event: how many came more than once (all time, whatever the period). */
  pernah: number
  berulang: number
  sumber: SumberAnalitikMkt[]
  jenis: { label: string, event: number, nilai: number }[]
  teratas: { c: ClientMkt, event: number, nilai: number }[]
  /** Deals that fell through in the period, with the note written then. */
  lost: { c: ClientMkt, acara: string, tgl: string, catatan: string }[]
}

/** `dari` = first day of the period ('' = all time). */
export function analitikKlienMkt(clients: ClientMkt[], events: EventMkt[], followups: FollowupMkt[], nilai: Nilai, dari: string, hari: string): AnalitikKlienMkt {
  const ada = new Map(clients.map(c => [c.id, c]))
  const dalam = (t: string) => !dari || (!!t && t >= dari && t <= hari)
  const semua = new Map<string, number>()
  const periode = new Map<string, { event: number, nilai: number }>()
  const jenis = new Map<string, { event: number, nilai: number }>()
  for (const e of events) {
    if (e.status !== 'Event Done' || !ada.has(e.clientId)) continue
    semua.set(e.clientId, (semua.get(e.clientId) ?? 0) + 1)
    if (!dalam(tglSah(e.tanggal))) continue
    const v = nilai(e)
    const p = periode.get(e.clientId) ?? { event: 0, nilai: 0 }
    p.event++
    p.nilai += v
    periode.set(e.clientId, p)
    const j = jenisEventKlienMkt(e)
    const q = jenis.get(j) ?? { event: 0, nilai: 0 }
    q.event++
    q.nilai += v
    jenis.set(j, q)
  }
  // Sources are about clients: who came in during the period, and whether they ever held an event.
  const sumber = new Map<string, SumberAnalitikMkt>()
  for (const c of clients) {
    if (!dalam(tglSah(c.createdAt))) continue
    const nama = String(c.source ?? '').trim() || 'Belum diisi'
    const s = sumber.get(nama) ?? { sumber: nama, klien: 0, pernahEvent: 0, nilai: 0 }
    s.klien++
    if (semua.has(c.id)) s.pernahEvent++
    s.nilai += events.filter(e => e.clientId === c.id && e.status === 'Event Done').reduce((n, e) => n + nilai(e), 0)
    sumber.set(nama, s)
  }
  const lost = events.flatMap((e) => {
    const c = ada.get(e.clientId)
    if (!c || e.status !== 'Lost') return []
    const f = followups.filter(x => x.eventId === e.id && x.hasil === 'Lost').sort((a, b) => String(b.at).localeCompare(String(a.at)))[0]
    const tgl = tglBatalMkt(e, String(f?.at ?? '').slice(0, 10))
    return dalam(tgl) ? [{ c, acara: String(e.nama ?? ''), tgl, catatan: String(f?.note ?? '').trim() }] : []
  }).sort((a, b) => b.tgl.localeCompare(a.tgl))
  return {
    event: [...periode.values()].reduce((n, p) => n + p.event, 0),
    nilai: [...periode.values()].reduce((n, p) => n + p.nilai, 0),
    klienEvent: periode.size,
    pernah: semua.size,
    berulang: [...semua.values()].filter(n => n > 1).length,
    sumber: [...sumber.values()].sort((a, b) => b.klien - a.klien || b.nilai - a.nilai || a.sumber.localeCompare(b.sumber, 'id')),
    jenis: [...jenis].map(([label, x]) => ({ label, ...x })).sort((a, b) => b.nilai - a.nilai || b.event - a.event),
    teratas: [...periode].map(([id, x]) => ({ c: ada.get(id)!, ...x })).sort((a, b) => b.nilai - a.nilai || b.event - a.event).slice(0, 10),
    lost,
  }
}

// ---------------------------------------------------------------- potential

export interface SetelanPotensiMkt {
  /** Points for each sign, and the score from which a client counts as high potential. */
  perusahaan: number
  rombongan: number
  naik: number
  ragam: number
  izin: number
  ambang: number
  /** The top share (%) of spenders in 12 months counts as high spending. */
  persenTinggi: number
}

export const POTENSI_BAWAAN: Readonly<SetelanPotensiMkt> = {
  perusahaan: 30, rombongan: 25, naik: 20, ragam: 15, izin: 10, ambang: 45, persenTinggi: 10,
}

export function bacaPotensiMkt(v: unknown): SetelanPotensiMkt {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>
  const out = { ...POTENSI_BAWAAN } as SetelanPotensiMkt
  for (const k of Object.keys(out) as (keyof SetelanPotensiMkt)[]) {
    const x = o[k]
    const n = x === null || x === '' || x === undefined ? Number.NaN : Number(x)
    const min = k === 'ambang' || k === 'persenTinggi' ? 1 : 0
    if (Number.isInteger(n) && n >= min && n <= 100) out[k] = n
  }
  return out
}

export function salahPotensiMkt(s: SetelanPotensiMkt): string {
  const angka = Object.values(s)
  if (angka.some(n => !Number.isInteger(n) || n < 0 || n > 100)) return 'Semua angka harus bulat, 0 sampai 100.'
  if (s.ambang < 1) return 'Batas potensi tinggi minimal 1.'
  if (s.persenTinggi < 1) return 'Porsi belanja tinggi minimal 1%.'
  if (s.ambang > Math.min(100, s.perusahaan + s.rombongan + s.naik + s.ragam + s.izin)) return 'Batas potensi tinggi lebih besar daripada jumlah semua poin, jadi tidak akan pernah tercapai.'
  return ''
}

export type KuadranMkt = 'jaga' | 'kembangkan' | 'hargai' | 'rawat'
export const KUADRAN_MKT: Record<KuadranMkt, { label: string, ket: string }> = {
  jaga: { label: 'Jaga', ket: 'Belanja tinggi, potensi tinggi' },
  kembangkan: { label: 'Kembangkan', ket: 'Belanja belum tinggi, potensi tinggi' },
  hargai: { label: 'Hargai', ket: 'Belanja tinggi, potensi biasa' },
  rawat: { label: 'Rawat', ket: 'Cukup lewat promo dan broadcast' },
}

export interface PotensiKlienMkt {
  c: ClientMkt
  skor: number
  alasan: string[]
  nilai12: number
  kuadran: KuadranMkt
}

function skorPotensi(c: ClientMkt, es: EventMkt[], s: SetelanPotensiMkt, hari: string) {
  let skor = 0
  const alasan: string[] = []
  const tambah = (n: number, ket: string) => {
    if (!n) return
    skor += n
    alasan.push(ket)
  }
  const jadi = es.filter(e => eventJadiDatangMkt(e, hari))
  const pt = perusahaanMkt(c)
  if (pt) tambah(s.perusahaan, `Terhubung ke ${pt}`)
  const pax = Math.max(Number(c.paxBiasa) || 0, ...jadi.map(e => Number(e.pax) || 0))
  if (pax >= 10) tambah(s.rombongan, `Rombongan sampai ${pax} orang`)
  else if (pax >= 6) tambah(Math.round(s.rombongan * 0.4), `Rombongan sampai ${pax} orang`)
  const umur = jadi.map(e => (tglSah(e.tanggal) ? hariAntaraMkt(tglSah(e.tanggal), hari) : Number.NaN))
  const baru = umur.filter(n => n >= 0 && n < 90).length
  const lama = umur.filter(n => n >= 90 && n < 180).length
  if (baru >= 2 && baru > lama) tambah(s.naik, `Makin sering: ${baru} event dalam 90 hari, sebelumnya ${lama}`)
  const ragam = new Set(jadi.map(jenisEventKlienMkt)).size
  if (ragam >= 2) tambah(s.ragam, `Sudah ${ragam} jenis event`)
  if (c.izinWa === 'ya') tambah(s.izin, 'Boleh dikirimi promo')
  return { skor: Math.min(100, skor), alasan }
}

/** Every client with score and quadrant, the highest score first. `batas` = the spending that counts as high. */
export function potensiSemuaMkt(clients: ClientMkt[], events: EventMkt[], s: SetelanPotensiMkt, nilai: Nilai, hari: string): { daftar: PotensiKlienMkt[], batas: number } {
  const per = new Map<string, EventMkt[]>()
  for (const e of events) {
    const x = per.get(e.clientId)
    if (x) x.push(e)
    else per.set(e.clientId, [e])
  }
  const belanja12 = (es: EventMkt[]) => es.reduce((n, e) => {
    const t = tglSah(e.tanggal)
    return e.status === 'Event Done' && t && hariAntaraMkt(t, hari) <= 365 ? n + nilai(e) : n
  }, 0)
  const nilai12 = new Map(clients.map(c => [c.id, belanja12(per.get(c.id) ?? [])]))
  const urut = [...nilai12.values()].filter(n => n > 0).sort((a, b) => b - a)
  const batas = urut.length ? urut[Math.max(0, Math.ceil(urut.length * s.persenTinggi / 100) - 1)]! : 0
  const daftar = clients.map((c) => {
    const p = skorPotensi(c, per.get(c.id) ?? [], s, hari)
    const n = nilai12.get(c.id) ?? 0
    const belanjaTinggi = batas > 0 && n >= batas
    const potensiTinggi = p.skor >= s.ambang
    const kuadran: KuadranMkt = belanjaTinggi ? (potensiTinggi ? 'jaga' : 'hargai') : (potensiTinggi ? 'kembangkan' : 'rawat')
    return { c, ...p, nilai12: n, kuadran }
  }).sort((a, b) => b.skor - a.skor || b.nilai12 - a.nilai12)
  return { daftar, batas }
}
