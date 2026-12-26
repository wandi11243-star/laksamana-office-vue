// Database Klien › Perusahaan and Kategori & event (owner, 25 Dec 2026, from the owner's CRM file): the same
// clients seen as groups. A company is every client whose company name reads the same ("PT Maju" = "Maju"); a
// category is an event type, a recurring event written on clients, or any word in an event's name ("Boxing").
// All of it is read from the clients and events Marketing already has; nothing is stored.
// Pure: no Vue, no API. Guard: tools/uji-klien-kelompok.mjs.
import type { ClientMkt, EventMkt, SettingsMkt } from '~/utils/marketing'
import type { AturanTingkatMkt, RingkasKlienMkt } from '~/utils/marketing-tingkat'
import { STATUS_OMSET_MKT, jenisEvent } from '~/utils/marketing'
import { bacaAcaraRutinMkt, hutSahMkt, intiNamaMkt, perusahaanMkt } from '~/utils/marketing-profil'
import { ringkasKlienMkt } from '~/utils/marketing-tingkat'

type Nilai = (e: EventMkt) => number
const tglSah = (t?: string) => (/^\d{4}-\d{2}-\d{2}/.test(t ?? '') ? t!.slice(0, 10) : '')

/** The most common spelling; the first one seen wins a tie. */
function tersering(daftar: string[]): string {
  const n = new Map<string, number>()
  for (const x of daftar) n.set(x, (n.get(x) ?? 0) + 1)
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''
}

// ---------------------------------------------------------------- companies

export interface PerusahaanKlienMkt {
  kunci: string
  nama: string
  /** Other spellings in the data, to be tidied on the clients. */
  ejaan: string[]
  anggota: ClientMkt[]
  industri: string
  hut: string
  /** Finished events of every contact, all time, and their total. */
  nEvent: number
  nilai: number
  /** Level and activity of the company as a whole, by the same limits as one client. */
  ringkas: RingkasKlienMkt
}

export function perusahaanKlienMkt(clients: ClientMkt[], events: EventMkt[], st: SettingsMkt, aturan: AturanTingkatMkt, hari: string, nilai: Nilai): PerusahaanKlienMkt[] {
  const grup = new Map<string, ClientMkt[]>()
  for (const c of clients) {
    const pt = perusahaanMkt(c)
    if (!pt) continue
    const k = intiNamaMkt(pt) || pt.toLowerCase()
    const x = grup.get(k)
    if (x) x.push(c)
    else grup.set(k, [c])
  }
  const perKlien = new Map<string, EventMkt[]>()
  for (const e of events) {
    const x = perKlien.get(e.clientId)
    if (x) x.push(e)
    else perKlien.set(e.clientId, [e])
  }
  return [...grup].map(([kunci, anggota]) => {
    const es = anggota.flatMap(c => perKlien.get(c.id) ?? [])
    const selesai = es.filter(e => e.status === 'Event Done')
    const ejaanSemua = anggota.map(c => perusahaanMkt(c))
    const nama = tersering(ejaanSemua)
    return {
      kunci,
      nama,
      ejaan: [...new Set(ejaanSemua)].filter(x => x !== nama),
      anggota: [...anggota].sort((a, b) => String(a.nama).localeCompare(String(b.nama), 'id')),
      industri: tersering(anggota.map(c => String(c.industri ?? '').trim()).filter(Boolean)),
      hut: anggota.map(c => hutSahMkt(c.hut)).find(Boolean) ?? '',
      nEvent: selesai.length,
      nilai: selesai.reduce((n, e) => n + nilai(e), 0),
      ringkas: ringkasKlienMkt(es, st, aturan, hari),
    }
  }).sort((a, b) => b.nilai - a.nilai || b.nEvent - a.nEvent || a.nama.localeCompare(b.nama, 'id'))
}

// ---------------------------------------------------------------- categories

/** The event's type as a category: what was typed when the type is "Lainnya" (jenisEvent). */
export const jenisEventKlienMkt = (e: EventMkt): string => jenisEvent(e).trim() || 'Tanpa jenis'

/** Booked or held. `penawaran` also counts those only asked about (open stages and Lost). */
export const eventDihitungMkt = (e: EventMkt, penawaran = false) => penawaran || STATUS_OMSET_MKT.includes(e.status)

export interface PesertaMkt {
  c: ClientMkt
  /** Events of this category, the latest date, their names, and the total of the finished ones. */
  kali: number
  terakhir: string
  acara: string[]
  nilai: number
}

/** Who is in a category: the clients with a matching event, the latest first. */
export function pesertaMkt(clients: ClientMkt[], events: EventMkt[], cocok: (e: EventMkt) => boolean, nilai: Nilai, penawaran = false): PesertaMkt[] {
  const ada = new Map(clients.map(c => [c.id, c]))
  const hasil = new Map<string, PesertaMkt>()
  for (const e of events) {
    const c = ada.get(e.clientId)
    if (!c || !eventDihitungMkt(e, penawaran) || !cocok(e)) continue
    const p = hasil.get(c.id) ?? { c, kali: 0, terakhir: '', acara: [], nilai: 0 }
    p.kali++
    const t = tglSah(e.tanggal)
    if (t > p.terakhir) p.terakhir = t
    const nama = String(e.nama ?? '').trim()
    if (nama && !p.acara.includes(nama)) p.acara.push(nama)
    if (e.status === 'Event Done') p.nilai += nilai(e)
    hasil.set(c.id, p)
  }
  return [...hasil.values()].sort((a, b) => b.terakhir.localeCompare(a.terakhir) || String(a.c.nama).localeCompare(String(b.c.nama), 'id'))
}

/** Every word of the search appears in the text; a blank search matches nothing. */
function memuatKata(isi: string, q: string): boolean {
  const kata = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const teks = isi.toLowerCase()
  return kata.length > 0 && kata.every(k => teks.includes(k))
}

/** An event "about" a word: its name, its type or what was typed for "Lainnya". Every word must appear. */
export function cocokCariAcaraMkt(e: EventMkt, q: string): boolean {
  return memuatKata(`${e.nama ?? ''} ${e.jenis ?? ''} ${jenisEventKlienMkt(e)}`, q)
}

export interface HasilCariMkt extends PesertaMkt {
  /** Recurring events on the client's profile that match the search. */
  rutin: string[]
}

/** The search: who had a matching event, then who only wrote it down as a recurring event. */
export function cariPesertaMkt(clients: ClientMkt[], events: EventMkt[], q: string, nilai: Nilai, penawaran = false): HasilCariMkt[] {
  const rutinKlien = (c: ClientMkt) => bacaAcaraRutinMkt(c.acaraRutin).filter(a => memuatKata(a, q))
  const hasil = pesertaMkt(clients, events, e => cocokCariAcaraMkt(e, q), nilai, penawaran).map(p => ({ ...p, rutin: rutinKlien(p.c) }))
  const sudah = new Set(hasil.map(p => p.c.id))
  const lain = clients.flatMap((c) => {
    if (sudah.has(c.id)) return []
    const rutin = rutinKlien(c)
    return rutin.length ? [{ c, kali: 0, terakhir: '', acara: [], nilai: 0, rutin }] : []
  }).sort((a, b) => String(a.c.nama).localeCompare(String(b.c.nama), 'id'))
  return [...hasil, ...lain]
}

export interface KategoriMkt { label: string, klien: number, event: number, nilai: number }

/** One row per event type: how many clients, events and how much (finished events). */
export function kategoriJenisMkt(clients: ClientMkt[], events: EventMkt[], nilai: Nilai, penawaran = false): KategoriMkt[] {
  const ada = new Set(clients.map(c => c.id))
  const m = new Map<string, { ids: Set<string>, event: number, nilai: number }>()
  for (const e of events) {
    if (!ada.has(e.clientId) || !eventDihitungMkt(e, penawaran)) continue
    const label = jenisEventKlienMkt(e)
    const x = m.get(label) ?? { ids: new Set<string>(), event: 0, nilai: 0 }
    x.ids.add(e.clientId)
    x.event++
    if (e.status === 'Event Done') x.nilai += nilai(e)
    m.set(label, x)
  }
  return [...m].map(([label, x]) => ({ label, klien: x.ids.size, event: x.event, nilai: x.nilai }))
    .sort((a, b) => b.klien - a.klien || b.event - a.event || a.label.localeCompare(b.label, 'id'))
}

/** Recurring events written on clients, each with its clients. */
export function kategoriAcaraRutinMkt(clients: ClientMkt[]): { label: string, anggota: ClientMkt[] }[] {
  const m = new Map<string, { label: string, anggota: ClientMkt[] }>()
  for (const c of clients) {
    for (const a of new Set(bacaAcaraRutinMkt(c.acaraRutin))) {
      const x = m.get(a.toLowerCase()) ?? { label: a, anggota: [] }
      x.anggota.push(c)
      m.set(a.toLowerCase(), x)
    }
  }
  return [...m.values()].sort((a, b) => b.anggota.length - a.anggota.length || a.label.localeCompare(b.label, 'id'))
}
