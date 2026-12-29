// Database Klien › Segmen tersimpan (owner, 25 Dec 2026, from the owner's CRM file): a set of the table's filters
// saved under a name ("VIP yang mulai jarang"), one list for the whole team, kept as `segmenKlien` in Marketing's
// `settings` document. A segment stores the FILTERS, never client ids, so who is in it follows the data. The table
// and Broadcast both filter through saringKlienMkt, so a segment means the same clients on both.
// Pure: no Vue, no API. Guard: tools/uji-marketing-segmen.mjs.
import type { ClientMkt, EventMkt } from '~/utils/marketing'
import { OPSI_RELASI_MKT, saringClientMkt } from '~/utils/marketing'
import { KOSONG_PROFIL_MKT, ROMBONGAN_MKT, cocokProfilMkt, perusahaanMkt } from '~/utils/marketing-profil'
import { KEAKTIFAN_MKT, TINGKAT_MKT, type RingkasKlienMkt } from '~/utils/marketing-tingkat'
import { cocokSaringUltah, type SaringUltah } from '~/utils/ulang-tahun'
import { KEMITRAAN_MKT, cocokKemitraanMkt, labelSaringKemitraanMkt } from '~/utils/klien-kemitraan'

/** Every filter of the client table; '' = not filtering on it. */
export interface SaringKlienMkt {
  q: string
  rel: string
  source: string
  industri: string
  rombongan: string
  acara: string
  ultah: SaringUltah
  /** '' | 'perorangan' | 'perusahaan' */
  jenis: '' | 'perorangan' | 'perusahaan'
  tingkat: string
  keaktifan: string
  /** '' | 'semua' | a mark of utils/klien-kemitraan.ts */
  kemitraan: string
}

export const SARING_KLIEN_KOSONG: Readonly<SaringKlienMkt> = {
  q: '', rel: '', source: '', industri: '', rombongan: '', acara: '', ultah: '', jenis: '', tingkat: '', keaktifan: '', kemitraan: '',
}
const KUNCI = Object.keys(SARING_KLIEN_KOSONG) as (keyof SaringKlienMkt)[]

export interface SegmenKlienMkt {
  id: string
  nama: string
  saring: SaringKlienMkt
  /** Who saved it (name). */
  oleh?: string
}

export const MAKS_SEGMEN_MKT = 30
export const MAKS_NAMA_SEGMEN_MKT = 60

/** The clients that pass every filter. */
export function saringKlienMkt(
  clients: ClientMkt[],
  events: EventMkt[],
  f: SaringKlienMkt,
  ringkas: (id: string) => Pick<RingkasKlienMkt, 'tingkat' | 'keaktifan'>,
  hari: string,
): ClientMkt[] {
  return saringClientMkt(clients, events, f).filter(c =>
    cocokProfilMkt(c, f)
    && cocokSaringUltah(c, f.ultah, hari)
    && (!f.tingkat || ringkas(c.id).tingkat === f.tingkat)
    && (!f.keaktifan || ringkas(c.id).keaktifan === f.keaktifan)
    && (!f.jenis || (perusahaanMkt(c) ? 'perusahaan' : 'perorangan') === f.jenis)
    && cocokKemitraanMkt(c, f.kemitraan))
}

// ---------------------------------------------------------------- reading and writing what is stored

/** A whole filter from whatever is stored: unknown keys dropped, anything that is not text is "not filtering". */
export function bacaSaringKlienMkt(v: unknown): SaringKlienMkt {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>
  const out = Object.fromEntries(KUNCI.map(k => [k, typeof o[k] === 'string' ? (o[k] as string).trim() : ''])) as unknown as SaringKlienMkt
  // A value the screen cannot show would filter in a way nobody can see.
  if (out.rel && !OPSI_RELASI_MKT.some(x => x.value === out.rel)) out.rel = ''
  if (out.ultah !== 'kosong') out.ultah = ''
  if (out.jenis !== 'perorangan' && out.jenis !== 'perusahaan') out.jenis = ''
  if (out.tingkat && !Object.hasOwn(TINGKAT_MKT, out.tingkat)) out.tingkat = ''
  if (out.keaktifan && !Object.hasOwn(KEAKTIFAN_MKT, out.keaktifan)) out.keaktifan = ''
  if (out.kemitraan && out.kemitraan !== 'semua' && !(KEMITRAAN_MKT as readonly string[]).includes(out.kemitraan)) out.kemitraan = ''
  return out
}

export const adaSaringKlienMkt = (f: SaringKlienMkt) => KUNCI.some(k => !!f[k].trim())

/** The same clients would show: the search ignores case and outer spaces. */
export const samaSaringKlienMkt = (a: SaringKlienMkt, b: SaringKlienMkt) =>
  KUNCI.every(k => a[k].trim().toLowerCase() === b[k].trim().toLowerCase())

/**
 * The saved segments, in the order they were made. Broken entries are skipped, and so is one with no filter
 * left: as a Broadcast group it would mean everyone.
 */
export function bacaSegmenKlienMkt(v: unknown): SegmenKlienMkt[] {
  return (Array.isArray(v) ? v : []).flatMap((x: unknown) => {
    const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>
    const id = typeof o.id === 'string' ? o.id : ''
    const nama = typeof o.nama === 'string' ? o.nama.trim() : ''
    const saring = bacaSaringKlienMkt(o.saring)
    if (!id || !nama || !adaSaringKlienMkt(saring)) return []
    return [{ id, nama, saring, ...(typeof o.oleh === 'string' ? { oleh: o.oleh } : {}) }]
  })
}

/** `segmenKlien` after adding one. */
export const tambahSegmenMkt = (lama: unknown, s: SegmenKlienMkt) => [...bacaSegmenKlienMkt(lama).filter(x => x.id !== s.id), s]
export const hapusSegmenMkt = (lama: unknown, id: string) => bacaSegmenKlienMkt(lama).filter(x => x.id !== id)
/** Renamed where it stands; its filters stay. */
export const gantiNamaSegmenMkt = (lama: unknown, id: string, nama: string) =>
  bacaSegmenKlienMkt(lama).map(x => (x.id === id ? { ...x, nama: nama.trim() } : x))

/** Why this name cannot be used; '' when it can. */
export function salahSegmenMkt(nama: string, ada: SegmenKlienMkt[]): string {
  const n = nama.trim()
  if (!n) return 'Beri nama segmennya.'
  if (n.length > MAKS_NAMA_SEGMEN_MKT) return `Nama segmen paling panjang ${MAKS_NAMA_SEGMEN_MKT} huruf.`
  if (ada.some(s => s.nama.toLowerCase() === n.toLowerCase())) return 'Nama ini sudah dipakai segmen lain.'
  if (ada.length >= MAKS_SEGMEN_MKT) return `Sudah ada ${MAKS_SEGMEN_MKT} segmen. Hapus yang tidak dipakai dulu.`
  return ''
}

/** The filters in words, so whoever picks a segment knows what is in it. */
export function ketSaringKlienMkt(f: SaringKlienMkt): string[] {
  const rombongan = f.rombongan === KOSONG_PROFIL_MKT
    ? 'Jumlah orang belum diisi'
    : ROMBONGAN_MKT.find(r => r.value === f.rombongan)?.label ?? f.rombongan
  return [
    f.jenis && (f.jenis === 'perusahaan' ? 'Perusahaan' : 'Perorangan'),
    f.q.trim() && `Cari "${f.q.trim()}"`,
    f.rel && (OPSI_RELASI_MKT.find(x => x.value === f.rel)?.label ?? f.rel),
    f.source && `Source: ${f.source}`,
    f.industri && (f.industri === KOSONG_PROFIL_MKT ? 'Industri belum diisi' : `Industri: ${f.industri}`),
    rombongan,
    f.acara && `Acara rutin: ${f.acara}`,
    f.ultah && 'Tanggal lahir belum diisi',
    f.kemitraan && `Kerja sama: ${labelSaringKemitraanMkt(f.kemitraan)}`,
    f.tingkat && `Tingkat: ${TINGKAT_MKT[f.tingkat as keyof typeof TINGKAT_MKT].label}`,
    f.keaktifan && `Keaktifan: ${KEAKTIFAN_MKT[f.keaktifan as keyof typeof KEAKTIFAN_MKT].label}`,
  ].filter((x): x is string => !!x)
}
