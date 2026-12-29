// Marketing › Broadcast WhatsApp (owner, Dec 2026; the design of the owner's Database Klien file,
// public/database-klien/app.html P.siar, on Marketing's real clients). One promo to a group of clients,
// sent one by one from the crew's own WhatsApp: there is no WhatsApp Business API here, and a wa.me link
// opens one chat. Only to clients who said yes (profile "Izin WhatsApp"), never twice to one number, not
// again within JEDA_SIARAN_MKT days, and at most MAKS_KIRIM_HARIAN_MKT a day per sender, so the number is
// not blocked by WhatsApp.
//
// A broadcast (campaign) is a name, a text and its send list, fixed when it is made; the list lives in
// Marketing's settings (`kampanyeWa`) so the whole crew works from one list. What happened per client is
// kept on the client row (`siaran[<campaign id>]`), one PATCH per click, so two people sending the same
// broadcast never overwrite each other.
// Pure: no Vue, no API. Guard: tools/uji-marketing-siaran.mjs.
import type { ClientMkt } from '~/utils/marketing'
import { sapaanMkt, siapaKlienMkt } from '~/utils/marketing-antrian'
import { ROMBONGAN_MKT, cocokProfilMkt, KOSONG_PROFIL_MKT, perusahaanMkt } from '~/utils/marketing-profil'
import { hariKe } from '~/utils/kalender'
import { panggilanKlien } from '~/utils/ulang-tahun'

/** No second broadcast to one number within this many days (owner's file: kirim.jedaHari). */
export const JEDA_SIARAN_MKT = 7
/** A day's sends per person before WhatsApp starts to treat the number as spam (owner's file: kirim.maksHari). */
export const MAKS_KIRIM_HARIAN_MKT = 80
/**
 * The two limits above as the team set them (Database Klien › Pengaturan, `batasSiaran` in Marketing's settings).
 * The ranges keep a typo from switching the protection off.
 */
export interface BatasSiaranMkt { jeda: number, maks: number }
export const BATAS_SIARAN_BAWAAN: Readonly<BatasSiaranMkt> = { jeda: JEDA_SIARAN_MKT, maks: MAKS_KIRIM_HARIAN_MKT }
const JEDA_PALING = 90
const MAKS_PALING = 200
const dalam = (n: number, atas: number) => Number.isInteger(n) && n >= 1 && n <= atas
export function bacaBatasSiaranMkt(v: unknown): BatasSiaranMkt {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>
  const jeda = Number(o.jeda)
  const maks = Number(o.maks)
  return {
    jeda: dalam(jeda, JEDA_PALING) ? jeda : BATAS_SIARAN_BAWAAN.jeda,
    maks: dalam(maks, MAKS_PALING) ? maks : BATAS_SIARAN_BAWAAN.maks,
  }
}
/** Why these numbers cannot be saved; '' when they can. */
export function salahBatasSiaranMkt(b: BatasSiaranMkt): string {
  if (!dalam(b.jeda, JEDA_PALING)) return `Jeda harus 1 sampai ${JEDA_PALING} hari.`
  if (!dalam(b.maks, MAKS_PALING)) return `Batas harian harus 1 sampai ${MAKS_PALING} pesan.`
  return ''
}
/** Broadcasts kept in settings; older ones leave the list, their marks stay on the clients. */
export const MAKS_KAMPANYE_MKT = 20

export interface KampanyeWaMkt {
  id: string
  nama: string
  teks: string
  /** YYYY-MM-DD */
  dibuat: string
  /** Who made it (name). */
  oleh: string
  /** Who it is for, in words ("Perbankan & keuangan · 20–49 orang"). */
  asal: string
  /** The clients on the send list, fixed when it was made. */
  penerima: string[]
}

/** 'lewati' = skipped (wrong number, not on WhatsApp); 'stop' = asked not to get promos any more. */
export type HasilSiaranMkt = 'lewati' | 'stop'
export interface KirimSiaranMkt {
  /** YYYY-MM-DD */
  tgl: string
  /** Who sent or skipped it (name). */
  oleh?: string
  /** Absent = sent. */
  hasil?: HasilSiaranMkt
}

// ---------------------------------------------------------------- reading what is stored

const tglSah = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v ?? '')) ? String(v) : '')

/** The broadcasts in Marketing's settings, the newest first; broken entries are skipped. */
export function daftarKampanyeMkt(settings: Record<string, unknown> | null | undefined): KampanyeWaMkt[] {
  const v = settings?.kampanyeWa
  return (Array.isArray(v) ? v : [])
    .filter((k): k is KampanyeWaMkt => !!k && typeof k === 'object'
      && typeof k.id === 'string' && !!k.id && typeof k.nama === 'string' && typeof k.teks === 'string')
    .map(k => ({ ...k, penerima: Array.isArray(k.penerima) ? k.penerima.filter((x): x is string => typeof x === 'string') : [] }))
    .sort((a, b) => String(b.dibuat ?? '').localeCompare(String(a.dibuat ?? '')))
}

/** `kampanyeWa` after saving one broadcast: a new one goes first, an edited one keeps its place. */
export function simpanKampanyeMkt(lama: unknown, k: KampanyeWaMkt): KampanyeWaMkt[] {
  const kini = daftarKampanyeMkt({ kampanyeWa: lama })
  const ada = kini.some(x => x.id === k.id)
  return (ada ? kini.map(x => (x.id === k.id ? k : x)) : [k, ...kini]).slice(0, MAKS_KAMPANYE_MKT)
}

export const hapusKampanyeMkt = (lama: unknown, id: string) => daftarKampanyeMkt({ kampanyeWa: lama }).filter(k => k.id !== id)

/** What happened to one broadcast for this client; null when nothing yet. */
export function kirimanMkt(c: Pick<ClientMkt, 'siaran'>, kampanyeId: string): KirimSiaranMkt | null {
  const v = (c.siaran as Record<string, unknown> | undefined)?.[kampanyeId] as KirimSiaranMkt | undefined
  if (!v || typeof v !== 'object' || !tglSah(v.tgl)) return null
  return { tgl: v.tgl, oleh: typeof v.oleh === 'string' ? v.oleh : undefined, hasil: v.hasil === 'lewati' || v.hasil === 'stop' ? v.hasil : undefined }
}

/** The client's `siaran` with one broadcast's entry changed (null removes it). The whole field is sent, so the others stay. */
export function siaranBaruMkt(c: Pick<ClientMkt, 'siaran'>, kampanyeId: string, isi: KirimSiaranMkt | null): Record<string, KirimSiaranMkt> {
  const lain = Object.entries(c.siaran ?? {}).filter(([id]) => id !== kampanyeId)
  return Object.fromEntries(isi ? [...lain, [kampanyeId, isi]] : lain)
}

/** The latest broadcast that actually went to this client; null when never. Skipped ones do not count. */
function kirimTerakhirMkt(c: Pick<ClientMkt, 'siaran'>): { tgl: string, kampanyeId: string } | null {
  let akhir: { tgl: string, kampanyeId: string } | null = null
  for (const id of Object.keys(c.siaran ?? {})) {
    const k = kirimanMkt(c, id)
    if (k && k.hasil !== 'lewati' && k.tgl > (akhir?.tgl ?? '')) akhir = { tgl: k.tgl, kampanyeId: id }
  }
  return akhir
}

// ---------------------------------------------------------------- numbers

/** "0812…", "+62 812…", "812…" → "62812…", the number WhatsApp knows; '' when too short to be one. */
export function nomorWaMkt(hp: unknown): string {
  const asli = String(hp ?? '').replace(/\D/g, '')
  if (asli.length < 9) return ''
  if (asli.startsWith('0')) return `62${asli.slice(1)}`
  return asli.startsWith('62') ? asli : `62${asli}`
}

/** The name a client goes by in the lists: the company, else the person. */
export const judulKlienMkt = (c?: Pick<ClientMkt, 'nama' | 'perusahaan'>) => perusahaanMkt(c) || c?.nama?.trim() || 'Klien'

// ---------------------------------------------------------------- the message

/** Marketing replaces this line with the promo; a broadcast cannot be made while it is still there. */
export const PETUNJUK_SIARAN_MKT = '(tulis promonya di sini: paketnya, harganya, dan sampai kapan berlaku)'
export const PESAN_SIARAN_BAWAAN = `{sapaan}, salam dari Laksamana Muda.\n\n${PETUNJUK_SIARAN_MKT}\n\n`
  + 'Kalau tertarik, balas pesan ini ya. Kalau tidak ingin menerima info promo lagi, balas STOP.'

const ISIAN = /\{(sapaan|panggilan|nama|perusahaan)\}/g

/**
 * The text for one client: {sapaan} "Halo Kak Rina" (just "Halo" when the name on file is a company),
 * {perusahaan} the company (else "Kakak"), {panggilan} and {nama} as in the birthday greeting.
 */
export function isiPesanSiaranMkt(teks: string, c: Pick<ClientMkt, 'nama' | 'perusahaan'>): string {
  const isi: Record<string, string> = {
    sapaan: sapaanMkt(c),
    panggilan: panggilanKlien(c.nama),
    nama: String(c.nama ?? '').trim(),
    perusahaan: siapaKlienMkt(c),
  }
  return teks.replace(ISIAN, (_, k: string) => isi[k]!)
}

/** Why the text cannot go out yet; '' when it can. */
export function cekPesanSiaranMkt(teks: string): string {
  const t = teks.trim()
  if (!t) return 'Tulis isi pesannya.'
  if (t.includes(PETUNJUK_SIARAN_MKT)) return 'Ganti tulisan dalam kurung dengan isi promonya.'
  const asing = t.replace(ISIAN, '').match(/\{[^{}\n]{1,30}\}/)
  if (asing) return `${asing[0]} tidak dikenal. Yang bisa dipakai: {sapaan} dan {perusahaan}.`
  if (t.length < 20) return 'Pesannya masih terlalu pendek.'
  return ''
}

// ---------------------------------------------------------------- who gets it

/** The groups a broadcast can go to; '' = everyone (KOSONG_PROFIL_MKT = not filled in, as in Database Klien). */
export interface SaringSiaranMkt {
  industri?: string
  rombongan?: string
  acara?: string
  pic?: string
  /** A saved segment: its name, and the clients in it now. An empty set is nobody, never everyone. */
  segmen?: { nama: string, ids: ReadonlySet<string> }
}

export function cocokSaringSiaranMkt(c: ClientMkt, s: SaringSiaranMkt): boolean {
  if (!cocokProfilMkt(c, s)) return false
  if (s.segmen && !s.segmen.ids.has(c.id)) return false
  return !s.pic || c.mktPIC === s.pic
}

/** The group in words, for the list of broadcasts. */
export function asalSiaranMkt(s: SaringSiaranMkt, namaPic: (id: string) => string): string {
  const kosong = (v: string | undefined, ket: string) => (v === KOSONG_PROFIL_MKT ? ket : v)
  const bagian = [
    s.segmen && `Segmen: ${s.segmen.nama}`,
    kosong(s.industri, 'Industri belum diisi'),
    s.rombongan === KOSONG_PROFIL_MKT ? 'Jumlah orang belum diisi' : ROMBONGAN_MKT.find(r => r.value === s.rombongan)?.label,
    s.acara && `Acara rutin: ${s.acara}`,
    s.pic && `Marketing: ${namaPic(s.pic) || s.pic}`,
  ].filter(Boolean)
  return bagian.join(' · ') || 'Semua klien yang setuju'
}

export interface RencanaSiaranMkt {
  /** One client per number, A–Z. */
  ok: ClientMkt[]
  /** Of the group: not asked yet. */
  belumIzin: number
  /** Said no (on any row with the same number). */
  tidakMau: number
  /** Said yes but no usable number. */
  tanpaNomor: number
  /** Got another broadcast less than the pause (`jeda` days) ago. */
  baru: number
  /** Rows whose number is already on the list. */
  dobel: number
  /** Who is behind those counts, A–Z, so marketing can look instead of guessing. */
  dilewati: LewatSiaranMkt[]
}

export type AlasanLewatMkt = 'belumIzin' | 'tidakMau' | 'tanpaNomor' | 'baru' | 'dobel'
export interface LewatSiaranMkt {
  c: ClientMkt
  alasan: AlasanLewatMkt
  /** 'baru': the latest broadcast to this number: its day, its id, and the client row it was sent to. */
  kirim?: { tgl: string, kampanyeId: string, ke: ClientMkt }
  /** 'dobel': the client with this number who is on the list. */
  sama?: ClientMkt
}

/**
 * The send list for a group, and why the rest of the group is left out (owner's file: periksaKirim).
 * A number is one person: a "no" on any of its rows wins, and it is sent to once. Without `hari` the
 * pause after the last broadcast is not checked.
 */
export function rencanaSiaranMkt(clients: ClientMkt[], s: SaringSiaranMkt, hari: string, jeda = JEDA_SIARAN_MKT): RencanaSiaranMkt {
  const out: RencanaSiaranMkt = { ok: [], belumIzin: 0, tidakMau: 0, tanpaNomor: 0, baru: 0, dobel: 0, dilewati: [] }
  const tolak = new Set<string>()
  const terakhir = new Map<string, NonNullable<LewatSiaranMkt['kirim']>>()
  for (const c of clients) {
    const no = nomorWaMkt(c.hp)
    if (!no) continue
    if (c.izinWa === 'tidak') tolak.add(no)
    const t = kirimTerakhirMkt(c)
    if (t && t.tgl > (terakhir.get(no)?.tgl ?? '')) terakhir.set(no, { ...t, ke: c })
  }
  const dipakai = new Map<string, ClientMkt>()
  const lewat = (c: ClientMkt, alasan: AlasanLewatMkt, ket: Partial<LewatSiaranMkt> = {}) => {
    out[alasan]++
    out.dilewati.push({ c, alasan, ...ket })
  }
  const urut = [...clients].sort((a, b) => judulKlienMkt(a).localeCompare(judulKlienMkt(b), 'id') || String(a.nama).localeCompare(String(b.nama), 'id'))
  for (const c of urut) {
    if (!cocokSaringSiaranMkt(c, s)) continue
    const no = nomorWaMkt(c.hp)
    const t = no ? terakhir.get(no) : undefined
    if (c.izinWa === 'tidak' || (no && tolak.has(no))) lewat(c, 'tidakMau')
    else if (c.izinWa !== 'ya') lewat(c, 'belumIzin')
    else if (!no) lewat(c, 'tanpaNomor')
    else if (dipakai.has(no)) lewat(c, 'dobel', { sama: dipakai.get(no) })
    else if (hari && t && hariKe(hari) - hariKe(t.tgl) < jeda) lewat(c, 'baru', { kirim: t })
    else {
      dipakai.set(no, c)
      out.ok.push(c)
    }
  }
  return out
}

/** Everyone who said yes and can be reached, one per number: the "Bisa dikirimi" figure. */
export const bisaDikirimiMkt = (clients: ClientMkt[]) => rencanaSiaranMkt(clients, {}, '').ok.length

// ---------------------------------------------------------------- one broadcast's list

export type StatusSiaranMkt = 'antri' | 'terkirim' | 'stop' | 'lewati' | 'batal'
export interface BarisSiaranMkt {
  c: ClientMkt
  status: StatusSiaranMkt
  kirim: KirimSiaranMkt | null
  /** Why a waiting client cannot be sent to any more ('batal'). */
  ket?: string
}

/**
 * The send list as it stands: waiting, sent, asked to stop, skipped, or no longer reachable (the client
 * said no or lost the number after the list was made). Deleted clients drop out.
 */
export function barisKampanyeMkt(k: KampanyeWaMkt, clients: ClientMkt[]): BarisSiaranMkt[] {
  const peta = new Map(clients.map(c => [c.id, c]))
  const out: BarisSiaranMkt[] = []
  for (const id of new Set(k.penerima)) {
    const c = peta.get(id)
    if (!c) continue
    const kirim = kirimanMkt(c, k.id)
    if (kirim) out.push({ c, kirim, status: kirim.hasil === 'stop' ? 'stop' : kirim.hasil === 'lewati' ? 'lewati' : 'terkirim' })
    else if (c.izinWa === 'tidak') out.push({ c, kirim, status: 'batal', ket: 'Tidak mau dikirimi promo' })
    else if (c.izinWa !== 'ya') out.push({ c, kirim, status: 'batal', ket: 'Izin WhatsApp dikosongkan' })
    else if (!nomorWaMkt(c.hp)) out.push({ c, kirim, status: 'batal', ket: 'Nomor HP kosong' })
    else out.push({ c, kirim, status: 'antri' })
  }
  return out.sort((a, b) => judulKlienMkt(a.c).localeCompare(judulKlienMkt(b.c), 'id') || String(a.c.nama).localeCompare(String(b.c.nama), 'id'))
}

export interface HitungSiaranMkt { total: number, antri: number, terkirim: number, stop: number, lewati: number }

/** Sent = went out (asked to stop afterwards included); skipped and unreachable are done but not sent. */
export function hitungSiaranMkt(baris: BarisSiaranMkt[]): HitungSiaranMkt {
  const n = (s: StatusSiaranMkt) => baris.filter(b => b.status === s).length
  return { total: baris.length, antri: n('antri'), terkirim: n('terkirim') + n('stop'), stop: n('stop'), lewati: n('lewati') + n('batal') }
}

/** What this person sent today, every broadcast together: the daily limit counts the phone, not the list. */
export function terkirimHariIniMkt(clients: ClientMkt[], hari: string, oleh: string): number {
  let n = 0
  for (const c of clients) {
    for (const id of Object.keys(c.siaran ?? {})) {
      const k = kirimanMkt(c, id)
      if (k && k.tgl === hari && k.hasil !== 'lewati' && k.oleh === oleh) n++
    }
  }
  return n
}
