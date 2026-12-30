// Database Klien › Siapa ditawari apa (owner, 25 Dec 2026, from the owner's CRM file): pick a package and see
// which clients fit it, each with the reason from their own history. Read from the clients and events Marketing
// already has; sending goes through Broadcast WhatsApp, so consent, numbers, the pause and the daily limit hold.
// The packages are `paketTawaran` in Marketing's `settings` document, edited on Database Klien › Pengaturan.
// Pure: no Vue, no API. Guard: tools/uji-klien-tawaran.mjs.
import type { ClientMkt, EventMkt, FollowupMkt } from '~/utils/marketing'
import type { RingkasKlienMkt } from '~/utils/marketing-tingkat'
import { JENIS_EVENT_MKT, STATUS_OMSET_MKT, TAHAP_TERBUKA_MKT, hariAntaraMkt, jenisEvent } from '~/utils/marketing'
import { hijriahMkt, ikutRamadanMkt } from '~/utils/marketing-antrian'
import { bacaAcaraRutinMkt, hutBerikutMkt, intiNamaMkt, perusahaanMkt } from '~/utils/marketing-profil'
import { cekPesanSiaranMkt } from '~/utils/marketing-siaran'
import { ultahBerikut } from '~/utils/ulang-tahun'
import { tambahHari, ymdLokal } from '~/utils/format'

// ---------------------------------------------------------------- packages

/** How a package finds its people. The first four have rules of their own; 'kriteria' uses what was picked. */
export type PolaPaketMkt = 'bukber' | 'gathering' | 'ultah' | 'kangen' | 'kriteria'

export interface KriteriaPaketMkt {
  jenisKlien: '' | 'perorangan' | 'perusahaan'
  /** An event type the client has held with us. */
  jenisEvent: string
  /** A recurring event written on the client. */
  acara: string
}

export interface PaketMkt {
  id: string
  nama: string
  pola: PolaPaketMkt
  /** The WhatsApp text, with the fields Broadcast knows ({sapaan}, {perusahaan}). */
  pesan: string
  aktif: boolean
  kriteria: KriteriaPaketMkt
}

export const MAKS_PAKET_MKT = 20
export const MAKS_NAMA_PAKET_MKT = 60
/** A client who just said no to the same kind of event is left alone this long. */
export const JEDA_TOLAK_HARI = 60

const KRITERIA_KOSONG: KriteriaPaketMkt = { jenisKlien: '', jenisEvent: '', acara: '' }

export const PAKET_BAWAAN: readonly PaketMkt[] = [
  {
    id: 'bukber', nama: 'Buka puasa bersama', pola: 'bukber', aktif: true, kriteria: KRITERIA_KOSONG,
    pesan: '{sapaan}, Ramadan sebentar lagi. Laksamana Muda bisa menyiapkan acara buka puasa bersama untuk {perusahaan}. Boleh kami bantu cek tanggal dan paketnya?',
  },
  {
    id: 'gathering', nama: 'Gathering perusahaan', pola: 'gathering', aktif: true, kriteria: KRITERIA_KOSONG,
    pesan: '{sapaan}, kami ingin menawarkan Laksamana Muda untuk acara {perusahaan} berikutnya, mulai dari gathering sampai perayaan HUT perusahaan. Boleh kami kirim pilihan paketnya?',
  },
  {
    id: 'ultah', nama: 'Pesta ulang tahun', pola: 'ultah', aktif: true, kriteria: KRITERIA_KOSONG,
    pesan: '{sapaan}, sebentar lagi ulang tahun ya. Kalau mau dirayakan bersama keluarga atau teman, kami bisa bantu siapkan tempat dan acaranya di Laksamana Muda. Mau kami bantu atur?',
  },
  {
    id: 'kangen', nama: 'Ajak datang lagi', pola: 'kangen', aktif: true, kriteria: KRITERIA_KOSONG,
    pesan: '{sapaan}, sudah lama kita tidak bertemu di Laksamana Muda. Kalau ada rencana acara dalam waktu dekat, kabari kami ya, kami bantu siapkan.',
  },
]

const teks = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

/**
 * The stored packages, safe to use. The four built-in ones are always there (switched off rather than deleted),
 * with their rule fixed; anything unreadable is left out. An empty string comes back from the API as null.
 */
export function bacaPaketMkt(v: unknown): PaketMkt[] {
  const isi = Array.isArray(v) ? v : []
  const hasil: PaketMkt[] = []
  for (const x of isi) {
    if (!x || typeof x !== 'object') continue
    const o = x as Record<string, unknown>
    const id = teks(o.id)
    const nama = teks(o.nama)
    if (!id || !nama || hasil.some(p => p.id === id)) continue
    const bawaan = PAKET_BAWAAN.find(p => p.id === id)
    const k = (o.kriteria && typeof o.kriteria === 'object' ? o.kriteria : {}) as Record<string, unknown>
    const jenisKlien = k.jenisKlien === 'perorangan' || k.jenisKlien === 'perusahaan' ? k.jenisKlien : ''
    hasil.push({
      id,
      nama: nama.slice(0, MAKS_NAMA_PAKET_MKT),
      pola: bawaan?.pola ?? 'kriteria',
      pesan: teks(o.pesan) || bawaan?.pesan || '',
      aktif: o.aktif !== false,
      kriteria: bawaan ? { ...KRITERIA_KOSONG } : { jenisKlien, jenisEvent: teks(k.jenisEvent), acara: teks(k.acara) },
    })
  }
  const kurang = PAKET_BAWAAN.filter(b => !hasil.some(p => p.id === b.id))
  return [...kurang.map(p => ({ ...p, kriteria: { ...p.kriteria } })), ...hasil]
    .sort((a, b) => urutan(a.id) - urutan(b.id))
}
const urutan = (id: string) => {
  const i = PAKET_BAWAAN.findIndex(p => p.id === id)
  return i < 0 ? PAKET_BAWAAN.length : i
}

export const simpanPaketMkt = (lama: unknown, p: PaketMkt): PaketMkt[] => {
  const semua = bacaPaketMkt(lama)
  return semua.some(x => x.id === p.id) ? semua.map(x => (x.id === p.id ? p : x)) : [...semua, p]
}
/** Only the packages the team added can be deleted. */
export const hapusPaketMkt = (lama: unknown, id: string) =>
  bacaPaketMkt(lama).filter(p => p.id !== id || PAKET_BAWAAN.some(b => b.id === id))

/** What stops a package from being saved; '' when fine. */
export function salahPaketMkt(p: PaketMkt, semua: PaketMkt[]): string {
  const nama = p.nama.trim()
  if (!nama) return 'Beri nama paketnya.'
  if (nama.length > MAKS_NAMA_PAKET_MKT) return `Nama paket maksimal ${MAKS_NAMA_PAKET_MKT} huruf.`
  if (semua.some(x => x.id !== p.id && x.nama.trim().toLowerCase() === nama.toLowerCase())) return 'Nama ini sudah dipakai paket lain.'
  if (!semua.some(x => x.id === p.id) && semua.length >= MAKS_PAKET_MKT) return `Paket maksimal ${MAKS_PAKET_MKT}.`
  if (p.pola === 'kriteria' && !p.kriteria.jenisKlien && !p.kriteria.jenisEvent && !p.kriteria.acara) return 'Pilih minimal satu syarat klien.'
  return cekPesanSiaranMkt(p.pesan)
}

/** The rule in words, under the package's name. */
export function ketPaketMkt(p: PaketMkt): string {
  if (p.pola === 'bukber') return 'Pernah bukber atau gathering, atau bukber tercatat sebagai acara rutin.'
  if (p.pola === 'gathering') return 'Klien perusahaan yang gathering terakhirnya sudah lewat 150 hari, HUT-nya dekat, atau gathering jadi acara rutinnya.'
  if (p.pola === 'ultah') return 'Berulang tahun dalam 1 sampai 45 hari ke depan.'
  if (p.pola === 'kangen') return 'Pernah event di sini, lalu mulai jarang atau sudah lama tidak datang.'
  const k = p.kriteria
  return [
    k.jenisKlien === 'perorangan' ? 'Perorangan' : k.jenisKlien === 'perusahaan' ? 'Perusahaan' : '',
    k.jenisEvent ? `Pernah event ${k.jenisEvent}` : '',
    k.acara ? `Acara rutin ${k.acara}` : '',
  ].filter(Boolean).join(' · ')
}

// ---------------------------------------------------------------- the season

/**
 * The first day of the Ramadan running or coming next, about (the calendar can differ by a day from the official
 * date); '' when the browser has no Islamic calendar.
 */
export function ramadanBerikutMkt(hari: string): string {
  const h = hijriahMkt(hari)
  if (!h) return ''
  if (h.bulan === 9) return tambahHari(hari, 1 - h.hari)
  for (let n = 1; n <= 390; n++) {
    const t = tambahHari(hari, n)
    if (hijriahMkt(t)?.bulan === 9) return t
  }
  return ''
}

export interface MusimPaketMkt { sedang: boolean, ket: string }

/** When to offer it: only buka puasa has a season, the others run all year. */
export function musimPaketMkt(p: PaketMkt, hari: string, tgl: (d: string) => string): MusimPaketMkt {
  if (p.pola !== 'bukber') return { sedang: false, ket: 'Sepanjang tahun' }
  const awal = ramadanBerikutMkt(hari)
  if (!awal) return { sedang: false, ket: 'Menjelang Ramadan' }
  const sisa = hariAntaraMkt(hari, awal)
  if (sisa <= 0) return { sedang: sisa >= -25, ket: 'Sedang Ramadan' }
  return { sedang: sisa <= 60, ket: `Ramadan sekitar ${tgl(awal)}, ${sisa} hari lagi` }
}

// ---------------------------------------------------------------- who fits

export interface CalonMkt {
  c: ClientMkt
  /** 1–100, only to order the list. */
  skor: number
  alasan: string[]
  /** Total of their finished events (the company's, where the package is for the company). */
  nilai: number
}

export interface HasilTawaranMkt {
  calon: CalonMkt[]
  /** Fit, but left out: already being worked on, said no lately, or asked not to get promos. */
  berjalan: number
  menolak: number
  tidakMau: number
}

export interface BahanTawaranMkt {
  clients: ClientMkt[]
  events: EventMkt[]
  followups: FollowupMkt[]
  hari: string
  ringkas: (id: string) => RingkasKlienMkt
  nilai: (e: EventMkt) => number
}

const tglSah = (t?: string) => (/^\d{4}-\d{2}-\d{2}/.test(t ?? '') ? t!.slice(0, 10) : '')
/**
 * The day an opportunity was lost: the follow-up that said so, else the event's last change (a card dragged to
 * Lost on the board writes no follow-up), else when it was made.
 */
export const tglBatalMkt = (e: EventMkt, dariFollowUp: string): string =>
  dariFollowUp || (e.updatedAt ? ymdLokal(Number(e.updatedAt)) : '') || tglSah(e.createdAt)
/** They came: a finished event, or a booked one whose day has passed. */
export const eventJadiDatangMkt = (e: EventMkt, hari: string) =>
  e.status === 'Event Done' || (STATUS_OMSET_MKT.includes(e.status) && !!tglSah(e.tanggal) && tglSah(e.tanggal) <= hari)
/** Still being worked on, or booked and still to come. A lead whose date passed over a month ago no longer blocks. */
export const eventBerjalanMkt = (e: EventMkt, hari: string) => {
  const t = tglSah(e.tanggal)
  if (TAHAP_TERBUKA_MKT.includes(e.status)) return !t || hariAntaraMkt(t, hari) <= 30
  return e.status !== 'Event Done' && STATUS_OMSET_MKT.includes(e.status) && (!t || t > hari)
}

const JENIS_GATHERING = ['Gathering', 'Corporate Event']
const sejenis: Record<PolaPaketMkt, (e: EventMkt, p: PaketMkt) => boolean> = {
  bukber: e => ikutRamadanMkt(e),
  gathering: e => JENIS_GATHERING.includes(e.jenis ?? ''),
  ultah: e => e.jenis === 'Birthday',
  kangen: () => true,
  kriteria: (e, p) => !p.kriteria.jenisEvent || jenisEvent(e) === p.kriteria.jenisEvent,
}

/** People of one company are one customer for company offers; everyone else stands alone. */
const kunciPt = (c: ClientMkt) => {
  const pt = perusahaanMkt(c)
  return pt ? `pt:${intiNamaMkt(pt) || pt.toLowerCase()}` : `id:${c.id}`
}

function indeks(b: BahanTawaranMkt) {
  const perKlien = new Map<string, EventMkt[]>()
  for (const e of b.events) {
    const x = perKlien.get(e.clientId)
    if (x) x.push(e)
    else perKlien.set(e.clientId, [e])
  }
  const perPt = new Map<string, EventMkt[]>()
  const anggota = new Map<string, ClientMkt[]>()
  for (const c of b.clients) {
    const k = kunciPt(c)
    perPt.set(k, [...(perPt.get(k) ?? []), ...(perKlien.get(c.id) ?? [])])
    anggota.set(k, [...(anggota.get(k) ?? []), c])
  }
  // The day a client said no, per event: the follow-up that marked it Lost.
  const lost = new Map<string, string>()
  for (const f of b.followups) {
    if (f.hasil === 'Lost' && f.eventId && String(f.at).slice(0, 10) > (lost.get(f.eventId) ?? '')) lost.set(f.eventId, String(f.at).slice(0, 10))
  }
  return { perKlien, perPt, anggota, lost }
}

interface Sinyal { skor: number, alasan: string[] }
const jumlah = (s: Sinyal, n: number, alasan: string) => {
  s.skor += n
  s.alasan.push(alasan)
}
/** "Pernah 2 gathering, terakhir 2025". */
const terbaru = (es: EventMkt[]) => es.reduce((a, e) => (tglSah(e.tanggal) > a ? tglSah(e.tanggal) : a), '')

function sinyalMkt(p: PaketMkt, c: ClientMkt, es: EventMkt[], b: BahanTawaranMkt, anggota: ClientMkt[]): Sinyal | null {
  const s: Sinyal = { skor: 0, alasan: [] }
  const jadi = es.filter(e => eventJadiDatangMkt(e, b.hari))
  const rutin = bacaAcaraRutinMkt(c.acaraRutin)
  const pt = perusahaanMkt(c)
  if (p.pola === 'bukber') {
    const ramadan = jadi.filter(e => ikutRamadanMkt(e))
    const awal = ramadanBerikutMkt(b.hari)
    // Already held this Ramadan's: nothing to offer until next year.
    if (awal && ramadan.some(e => tglSah(e.tanggal) >= tambahHari(awal, -5))) return null
    const t = terbaru(ramadan)
    if (ramadan.length) jumlah(s, 60, t ? `Pernah acara Ramadan di sini, terakhir ${t.slice(0, 4)}` : 'Pernah acara Ramadan di sini')
    if (rutin.some(a => a === 'Bukber' || a === 'Halal bihalal')) jumlah(s, 50, 'Bukber atau halal bihalal jadi acara rutinnya')
    const g = jadi.filter(e => JENIS_GATHERING.includes(e.jenis ?? '') && !ikutRamadanMkt(e))
    if (pt && g.length) jumlah(s, 25, `Pernah gathering ${g.length} kali`)
    // Group size alone is not a reason: it only strengthens one.
    if (s.skor && Number(c.paxBiasa) >= 20) jumlah(s, 15, `Biasa datang ${c.paxBiasa} orang`)
  }
  else if (p.pola === 'gathering') {
    if (!pt) return null
    const g = jadi.filter(e => JENIS_GATHERING.includes(e.jenis ?? ''))
    const t = terbaru(g)
    const lalu = t ? hariAntaraMkt(t, b.hari) : null
    if (lalu !== null && lalu < 150) return null
    if (lalu !== null) jumlah(s, 50, `Gathering terakhir ${lalu} hari lalu`)
    const hut = anggota.map(x => hutBerikutMkt(x.hut, b.hari)).filter((x): x is string => !!x).sort()[0]
    if (hut && hariAntaraMkt(b.hari, hut) <= 90) jumlah(s, 40, `HUT perusahaan ${hariAntaraMkt(b.hari, hut)} hari lagi`)
    const acara = anggota.flatMap(x => bacaAcaraRutinMkt(x.acaraRutin)).find(a => /gathering|rapat|meeting/i.test(a))
    if (acara) jumlah(s, 30, `Acara rutin: ${acara}`)
  }
  else if (p.pola === 'ultah') {
    const u = ultahBerikut(c.birthday, b.hari)
    if (!u) return null
    const n = hariAntaraMkt(b.hari, u)
    if (n < 1 || n > 45) return null
    jumlah(s, 40, `Ulang tahun ${n} hari lagi`)
    if (jadi.some(e => e.jenis === 'Birthday')) jumlah(s, 35, 'Pernah merayakan di sini')
    if (Number(c.paxBiasa) >= 5) jumlah(s, 15, `Biasa datang ${c.paxBiasa} orang`)
    if (b.ringkas(c.id).tingkat === 'vip') jumlah(s, 10, 'Klien VIP')
  }
  else if (p.pola === 'kangen') {
    const r = b.ringkas(c.id)
    if (r.keaktifan !== 'jarang' && r.keaktifan !== 'tidur') return null
    // Someone else of the same company came lately: the company is not gone.
    if (anggota.some(x => b.ringkas(x.id).keaktifan === 'aktif')) return null
    const own = jadi.filter(e => e.clientId === c.id)
    if (!own.length) return null
    jumlah(s, r.keaktifan === 'jarang' ? 50 : 30, `Terakhir datang ${r.hariSejak} hari lalu`)
    jumlah(s, Math.min(40, own.length * 10), `${own.length} event dalam riwayat`)
  }
  else {
    const k = p.kriteria
    if (!k.jenisKlien && !k.jenisEvent && !k.acara) return null
    if (k.jenisKlien && (pt ? 'perusahaan' : 'perorangan') !== k.jenisKlien) return null
    if (k.jenisKlien) jumlah(s, 20, pt ? 'Klien perusahaan' : 'Klien perorangan')
    if (k.jenisEvent) {
      const n = jadi.filter(e => e.clientId === c.id && jenisEvent(e) === k.jenisEvent).length
      if (!n) return null
      jumlah(s, 40 + Math.min(20, n * 5), `Pernah event ${k.jenisEvent} ${n} kali`)
    }
    if (k.acara) {
      if (!rutin.some(a => a.toLowerCase() === k.acara.toLowerCase())) return null
      jumlah(s, 40, `Acara rutin: ${k.acara}`)
    }
  }
  return s.skor ? s : null
}

/** The clients who fit one package, best first. */
export function tawaranMkt(p: PaketMkt, b: BahanTawaranMkt, idx = indeks(b)): HasilTawaranMkt {
  const out: HasilTawaranMkt = { calon: [], berjalan: 0, menolak: 0, tidakMau: 0 }
  const perPt = p.pola === 'bukber' || p.pola === 'gathering'
  const sudah = new Set<string>()
  const grup = perPt
    ? [...idx.anggota.entries()].map(([k, anggota]) => ({ anggota, events: idx.perPt.get(k) ?? [] }))
    : b.clients.map(c => ({ anggota: [c], events: idx.perKlien.get(c.id) ?? [] }))
  for (const g of grup) {
    // The person to offer: whoever fits best, preferring someone who may be messaged.
    const boleh = g.anggota.filter(c => c.izinWa !== 'tidak')
    let pilih: { c: ClientMkt, s: Sinyal } | null = null
    let cocokDitolak = false
    for (const c of g.anggota) {
      const rekan = perPt ? g.anggota : (idx.anggota.get(kunciPt(c)) ?? [c])
      const s = sinyalMkt(p, c, g.events, b, rekan)
      if (!s) continue
      if (!boleh.includes(c)) {
        cocokDitolak = true
        continue
      }
      const lebih = !pilih || s.skor > pilih.s.skor || (s.skor === pilih.s.skor && c.izinWa === 'ya' && pilih.c.izinWa !== 'ya')
      if (lebih) pilih = { c, s }
    }
    if (!pilih) {
      if (cocokDitolak) out.tidakMau++
      continue
    }
    if (sudah.has(pilih.c.id)) continue
    sudah.add(pilih.c.id)
    const es = g.events.filter(e => sejenis[p.pola](e, p))
    if (es.some(e => eventBerjalanMkt(e, b.hari))) {
      out.berjalan++
      continue
    }
    const baruMenolak = es.some((e) => {
      if (e.status !== 'Lost') return false
      const t = tglBatalMkt(e, idx.lost.get(e.id) ?? '')
      return !!t && hariAntaraMkt(t, b.hari) <= JEDA_TOLAK_HARI
    })
    if (baruMenolak) {
      out.menolak++
      continue
    }
    const nilai = g.events.filter(e => e.status === 'Event Done').reduce((n, e) => n + b.nilai(e), 0)
    out.calon.push({ c: pilih.c, skor: Math.min(100, pilih.s.skor), alasan: pilih.s.alasan, nilai })
  }
  out.calon.sort((x, y) => y.skor - x.skor || y.nilai - x.nilai || String(x.c.nama).localeCompare(String(y.c.nama), 'id'))
  return out
}

/** Every switched-on package at once (the page's list): the events are walked one time. */
export function semuaTawaranMkt(paket: PaketMkt[], b: BahanTawaranMkt) {
  const idx = indeks(b)
  return paket.filter(p => p.aktif).map(p => ({ p, ...tawaranMkt(p, b, idx) }))
}

const JENIS_PELUANG: Partial<Record<PolaPaketMkt, string>> = { bukber: 'Gathering', gathering: 'Gathering', ultah: 'Birthday' }

/** The type of the client's latest event that happened; "Lainnya" (typed by hand) when there is none to go by. */
function jenisTerakhirMkt(events: EventMkt[], hari: string, jenisAda: string[]): string {
  const jadi = events.filter(e => eventJadiDatangMkt(e, hari)).sort((a, b) => tglSah(b.tanggal).localeCompare(tglSah(a.tanggal)))
  const jenis = jadi[0]?.jenis ?? ''
  return jenisAda.includes(jenis) ? jenis : 'Lainnya'
}

/**
 * What "Catat peluang" starts the event form with. The new event must count as this package's kind, or the client
 * stays on the list: a renamed buka puasa package keeps the words that mark a Ramadan event in the event's name.
 */
export function awalPeluangMkt(p: PaketMkt, events: EventMkt[] = [], hari = '', jenisAda: string[] = JENIS_EVENT_MKT): { nama: string, jenis: string } {
  const ramadan = ikutRamadanMkt({ nama: p.nama, jenis: '', tanggal: '' })
  return {
    // "Ajak datang lagi" is not an event: the name is typed.
    nama: p.pola === 'kangen' ? '' : p.pola === 'bukber' && !ramadan ? `Buka puasa bersama · ${p.nama}` : p.nama,
    // Never left to the form's first option: that saved a "Wedding" nobody asked for.
    jenis: JENIS_PELUANG[p.pola] ?? (p.kriteria.jenisEvent || jenisTerakhirMkt(events, hari, jenisAda)),
  }
}

/** The packages that fit one client, for the client card. */
export function tawaranKlienMkt(paket: PaketMkt[], b: BahanTawaranMkt, clientId: string) {
  return semuaTawaranMkt(paket, b).flatMap((x) => {
    const calon = x.calon.find(y => y.c.id === clientId)
    return calon ? [{ p: x.p, calon }] : []
  }).sort((a, b2) => b2.calon.skor - a.calon.skor)
}
