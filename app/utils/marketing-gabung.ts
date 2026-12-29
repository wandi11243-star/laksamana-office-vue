// Database Klien › "Data dobel": which client records look like the same person, and what one merged record
// holds (owner, 25 Des 2026). Merging keeps one record ("utama"), moves everything of the other onto it and
// deletes the other, which cannot be undone, so nothing a person typed may get lost on the way: a value that
// cannot be kept in its own field goes to Catatan, and the whole removed row is kept on the kept one (`gabungan`).
// Pure: no Vue, no API (components/MarketingGabungKlien.vue does the writes).
// Guard: tools/uji-marketing-gabung.mjs.
import { tulisKemitraanMkt } from '~/utils/klien-kemitraan'
import type { ClientMkt, EventMkt, FollowupMkt, GabunganMkt, UltahMkt, VipMkt } from '~/utils/marketing'
import { hpKunci } from '~/utils/marketing'
import {
  LABEL_IZIN_WA_MKT, bacaAcaraRutinMkt, bacaPengingatAcaraMkt, hutSahMkt, orangMkt, perusahaanMkt, tulisAcaraRutinMkt, tulisHutMkt,
} from '~/utils/marketing-profil'
import { daftarKampanyeMkt } from '~/utils/marketing-siaran'
import type { KampanyeWaMkt, KirimSiaranMkt } from '~/utils/marketing-siaran'
import { tglRingkas } from '~/utils/format'

// ---------------------------------------------------------------- who looks like the same person

export type SebabDobelMkt = 'hp' | 'email' | 'nama'
export const LABEL_SEBAB_DOBEL_MKT: Record<SebabDobelMkt, string> = { hp: 'Nomor HP sama', email: 'Email sama', nama: 'Nama sama' }
const URUTAN_SEBAB: SebabDobelMkt[] = ['hp', 'email', 'nama']

const teks = (v: unknown) => String(v ?? '').trim()
const rapi = (v: unknown) => teks(v).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
/** A company name without the legal form, so "PT Maju Jaya" and "Maju Jaya, PT" are one. */
const intiPt = (v: unknown) => rapi(v).replace(/\b(pt|cv|ud|pd|tbk|persero)\b/g, ' ').replace(/\s+/g, ' ').trim()

/** How people are addressed, not part of the name: "Pak Andi" and "Andi" are one. */
const SAPAAN = /^(bu|ibu|pak|bapak|bpk|kak|kakak|bang|mas|mbak|mba|ko|koh|ci|cici|uda|uni|dr|h|hj) /
function tanpaSapaan(nama: string): string {
  let s = nama
  while (SAPAAN.test(s)) s = s.replace(SAPAAN, '')
  return s
}

/**
 * What two records are the same name by: the person to talk to (not the company, which several people may
 * share). A company record with no person named is compared by the company, so the same company typed twice
 * without a PIC still shows. '' for names shorter than four letters, which too many people carry.
 */
export function kunciNamaDobelMkt(c: Pick<ClientMkt, 'nama' | 'pic' | 'perusahaan'>): string {
  const orang = tanpaSapaan(rapi(orangMkt(c)))
  const inti = orang || intiPt(perusahaanMkt(c))
  if (inti.replace(/ /g, '').length < 4) return ''
  return orang ? orang : `pt:${inti}`
}

const kunciEmail = (v: unknown) => {
  const s = teks(v).toLowerCase()
  return s.includes('@') ? s : ''
}

/** One pair of records, whichever order they are named in. */
export const kunciPasanganMkt = (a: string, b: string) => [a, b].sort().join('|')

/** The pairs marketing said are two different people, as stored in Marketing's settings (`bedaKlien`). */
export const bacaBedaKlienMkt = (v: unknown): string[] =>
  (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x.includes('|')))] : [])

export interface PasanganDobelMkt { kunci: string, a: ClientMkt, b: ClientMkt, sebab: SebabDobelMkt[] }

/**
 * Every pair of records with the same number, email or person name: `pasangan` still to be decided,
 * `diabaikan` already marked as two different people. Surest reason first.
 */
export function cariDobelMkt(clients: ClientMkt[], beda: string[] = []): { pasangan: PasanganDobelMkt[], diabaikan: PasanganDobelMkt[] } {
  const temu = new Map<string, PasanganDobelMkt>()
  const kunci: Record<SebabDobelMkt, (c: ClientMkt) => string> = {
    hp: c => hpKunci(c.hp),
    email: c => kunciEmail(c.email),
    nama: kunciNamaDobelMkt,
  }
  for (const sebab of URUTAN_SEBAB) {
    const kelompok = new Map<string, ClientMkt[]>()
    for (const c of clients) {
      const k = kunci[sebab](c)
      if (!k) continue
      const g = kelompok.get(k)
      if (g) g.push(c)
      else kelompok.set(k, [c])
    }
    for (const g of kelompok.values()) {
      for (let i = 0; i < g.length; i++) {
        for (let j = i + 1; j < g.length; j++) {
          const k = kunciPasanganMkt(g[i]!.id, g[j]!.id)
          const p = temu.get(k)
          if (p) p.sebab.push(sebab)
          else temu.set(k, { kunci: k, a: g[i]!, b: g[j]!, sebab: [sebab] })
        }
      }
    }
  }
  const abaikan = new Set(beda)
  const semua = [...temu.values()].sort((x, y) => URUTAN_SEBAB.indexOf(x.sebab[0]!) - URUTAN_SEBAB.indexOf(y.sebab[0]!)
    || y.sebab.length - x.sebab.length
    || teks(x.a.nama).localeCompare(teks(y.a.nama), 'id'))
  return { pasangan: semua.filter(p => !abaikan.has(p.kunci)), diabaikan: semua.filter(p => abaikan.has(p.kunci)) }
}

// ---------------------------------------------------------------- the merged record

/** Plain fields: the kept record wins, an empty one is filled from the other. */
const FIELD_BIASA = ['nama', 'pic', 'email', 'ig', 'alamat', 'source', 'mktPIC', 'birthday', 'jabatan', 'industri', 'paxBiasa'] as const

const kosong = (v: unknown) => v === null || v === undefined || (typeof v === 'string' && !v.trim())
const sama = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

const tglAwal = (a?: string, b?: string) => [a, b].map(teks).filter(Boolean).sort()[0] ?? ''
const tglAkhir = (a?: string, b?: string) => [a, b].map(teks).filter(Boolean).sort().at(-1) ?? ''

/** Asked to stop counts over sent, sent over skipped, so a promo never goes to the same person twice. */
const bobotKirim = (k: KirimSiaranMkt) => (k.hasil === 'stop' ? 3 : k.hasil === 'lewati' ? 1 : 2)

function gabungSiaran(a: ClientMkt['siaran'], b: ClientMkt['siaran']): ClientMkt['siaran'] {
  const out = { ...(a ?? {}) }
  for (const [id, k] of Object.entries(b ?? {})) {
    if (!out[id] || bobotKirim(k) > bobotKirim(out[id]!)) out[id] = k
  }
  return out
}

/** What was done for one year's birthday or anniversary: the newer year, or both notes of the same year. */
function gabungCatatanTahun(a?: UltahMkt, b?: UltahMkt): UltahMkt | undefined {
  if (!a || !b) return a ?? b
  if (a.tahun !== b.tahun) return a.tahun > b.tahun ? a : b
  const ucap = a.ucap ? a : b
  const hadiah = a.hadiah === 'beri' || b.hadiah === 'beri' ? 'beri' as const : a.hadiah ?? b.hadiah
  return {
    tahun: a.tahun,
    ...(ucap.ucap ? { ucap: ucap.ucap, ucapOleh: ucap.ucapOleh } : {}),
    ...(hadiah ? { hadiah } : {}),
  }
}

/** The values that lose their field because the kept record already has another one. */
function bedaNilai(utama: ClientMkt, lain: ClientMkt): string[] {
  const out: string[] = []
  const cek = (label: string, a: string, b: string, tulis: unknown) => {
    if (a && b && a !== b) out.push(`${label} ${teks(tulis)}`)
  }
  cek('nama', tanpaSapaan(rapi(utama.nama)), tanpaSapaan(rapi(lain.nama)), lain.nama)
  cek('perusahaan', intiPt(perusahaanMkt(utama)), intiPt(perusahaanMkt(lain)), lain.perusahaan)
  cek('PIC', tanpaSapaan(rapi(utama.pic)), tanpaSapaan(rapi(lain.pic)), lain.pic)
  cek('No. HP', hpKunci(utama.hp), hpKunci(lain.hp), lain.hp)
  cek('email', teks(utama.email).toLowerCase(), teks(lain.email).toLowerCase(), lain.email)
  cek('Instagram', teks(utama.ig).toLowerCase().replace(/^@/, ''), teks(lain.ig).toLowerCase().replace(/^@/, ''), lain.ig)
  cek('alamat', rapi(utama.alamat), rapi(lain.alamat), lain.alamat)
  cek('jabatan', rapi(utama.jabatan), rapi(lain.jabatan), lain.jabatan)
  cek('tanggal lahir', teks(utama.birthday), teks(lain.birthday), teks(lain.birthday) ? tglRingkas(teks(lain.birthday)) : '')
  cek('HUT perusahaan', hutSahMkt(utama.hut), hutSahMkt(lain.hut), tulisHutMkt(lain.hut))
  return out
}

/** The note about where the removed record's other values went. */
const ketGabung = (utama: ClientMkt, lain: ClientMkt, tgl: string) => {
  const beda = bedaNilai(utama, lain)
  return `Digabung dari data ${teks(lain.nama) || lain.id} (${tglRingkas(tgl)}).${beda.length ? ` Data lain: ${beda.join('; ')}.` : ''}`
}

/**
 * The kept record after taking in the other one. Running it again (after a merge that stopped half-way)
 * changes nothing more: the note is written only once per removed record.
 */
export function gabungKlienMkt(utama: ClientMkt, lain: ClientMkt, info: { tgl: string, oleh?: string }): ClientMkt {
  const out: Record<string, unknown> = { ...utama }
  // Anything the other record holds and this one does not, including fields this list does not name.
  for (const [k, v] of Object.entries(lain)) {
    if (k !== 'id' && k !== 'updatedAt' && kosong(out[k]) && !kosong(v)) out[k] = v
  }
  for (const k of FIELD_BIASA) {
    if (kosong(utama[k]) && !kosong(lain[k])) out[k] = lain[k]
  }
  if (!perusahaanMkt(utama) && perusahaanMkt(lain)) out.perusahaan = lain.perusahaan
  if (!hpKunci(utama.hp) && hpKunci(lain.hp)) out.hp = lain.hp
  if (!hutSahMkt(utama.hut) && hutSahMkt(lain.hut)) out.hut = lain.hut
  // A company typed as its own name with no PIC, merged with the record of the person there.
  const hasil = out as unknown as ClientMkt
  if (perusahaanMkt(hasil) && !orangMkt(hasil)) {
    const orang = orangMkt(lain)
    if (orang && intiPt(orang) !== intiPt(perusahaanMkt(hasil))) hasil.pic = orang
  }
  // "Tidak mau" from either side stands.
  if (utama.izinWa === 'tidak' || lain.izinWa === 'tidak') hasil.izinWa = 'tidak'
  else if (utama.izinWa === 'ya' || lain.izinWa === 'ya') hasil.izinWa = 'ya'

  const acara = bacaAcaraRutinMkt([utama.acaraRutin, lain.acaraRutin].filter(Boolean).join(','))
  if (acara.length) hasil.acaraRutin = tulisAcaraRutinMkt(acara)
  const mitra = tulisKemitraanMkt([utama.kemitraan, lain.kemitraan].filter(Boolean).join(','))
  if (mitra) hasil.kemitraan = mitra
  const pengingat = { ...bacaPengingatAcaraMkt(lain.pengingatAcara), ...bacaPengingatAcaraMkt(utama.pengingatAcara) }
  if (Object.keys(pengingat).length) hasil.pengingatAcara = pengingat
  const siaran = gabungSiaran(utama.siaran, lain.siaran)
  if (siaran && Object.keys(siaran).length) hasil.siaran = siaran
  const ultah = gabungCatatanTahun(utama.ultah, lain.ultah)
  if (ultah) hasil.ultah = ultah
  const hutCatatan = gabungCatatanTahun(utama.hutCatatan, lain.hutCatatan)
  if (hutCatatan) hasil.hutCatatan = hutCatatan

  // The earlier follow-up date, so neither record's schedule is forgotten.
  const nextFU = tglAwal(utama.nextFU, lain.nextFU)
  if (nextFU) hasil.nextFU = nextFU
  const lastContact = tglAkhir(utama.lastContact, lain.lastContact)
  if (lastContact) hasil.lastContact = lastContact
  const createdAt = tglAwal(utama.createdAt, lain.createdAt)
  if (createdAt) hasil.createdAt = createdAt

  const sudah = !!utama.gabungan?.some(g => g.id === lain.id)
  const catatan = [teks(utama.catatan)]
  if (!sudah) {
    const lama = teks(lain.catatan)
    if (lama && !catatan[0]!.includes(lama)) catatan.push(lama)
    catatan.push(ketGabung(utama, lain, info.tgl))
  }
  hasil.catatan = catatan.filter(Boolean).join('\n')

  const { gabungan: sebelumnya, ...data } = lain
  const riwayat: GabunganMkt[] = [...(utama.gabungan ?? []), ...(sebelumnya ?? [])].filter(g => g.id !== lain.id)
  hasil.gabungan = [...riwayat, { id: lain.id, tgl: info.tgl, oleh: info.oleh ?? '', data: data as Record<string, unknown> }]
  return hasil
}

/** Only the fields the merge changes on the kept record: what is PATCHed. */
export function tambalanGabungMkt(utama: ClientMkt, hasil: ClientMkt): Partial<ClientMkt> {
  const lama = utama as unknown as Record<string, unknown>
  return Object.fromEntries(Object.entries(hasil).filter(([k, v]) => k !== 'id' && k !== 'updatedAt' && !sama(lama[k], v))) as Partial<ClientMkt>
}

// ---------------------------------------------------------------- what moves with it

export interface PindahanMkt { events: EventMkt[], followups: FollowupMkt[], vip: VipMkt[], kampanye: KampanyeWaMkt[] }

/** Everything that points at one client. */
export function pindahanMkt(
  id: string,
  st: { events: EventMkt[], followups: FollowupMkt[], vip: VipMkt[], settings: Record<string, unknown> },
): PindahanMkt {
  return {
    events: st.events.filter(e => e.clientId === id),
    followups: st.followups.filter(f => f.clientId === id),
    vip: st.vip.filter(v => v.clientId === id),
    kampanye: daftarKampanyeMkt(st.settings).filter(k => k.penerima.includes(id)),
  }
}

/** "2 event · 1 follow up", '' when nothing points at the client. */
export function ketPindahanMkt(p: PindahanMkt): string {
  return [
    [p.events.length, 'event'],
    [p.followups.length, 'follow up'],
    [p.vip.length, 'reservasi VIP'],
    [p.kampanye.length, 'daftar penerima broadcast'],
  ].filter(([n]) => n).map(([n, apa]) => `${n} ${apa}`).join(' · ')
}

/** `kampanyeWa` with one recipient replaced by another, never twice on a list. */
export function gantiPenerimaMkt(lama: unknown, dari: string, ke: string): KampanyeWaMkt[] {
  return daftarKampanyeMkt({ kampanyeWa: lama }).map(k => (k.penerima.includes(dari)
    ? { ...k, penerima: [...new Set(k.penerima.map(x => (x === dari ? ke : x)))] }
    : k))
}

// ---------------------------------------------------------------- what the screen shows before merging

/**
 * Which record to propose as the one kept: the one with more events, then more follow ups and VIP bookings,
 * then more filled fields, then the older one. Marketing may pick the other.
 */
export function usulUtamaMkt(a: ClientMkt, b: ClientMkt, st: Parameters<typeof pindahanMkt>[1]): string {
  const nilai = (c: ClientMkt) => {
    const p = pindahanMkt(c.id, st)
    return [p.events.length, p.followups.length + p.vip.length, Object.values(c).filter(v => !kosong(v)).length]
  }
  const x = nilai(a)
  const y = nilai(b)
  const i = x.findIndex((n, j) => n !== y[j])
  if (i >= 0) return x[i]! > y[i]! ? a.id : b.id
  return teks(b.createdAt) && teks(b.createdAt) < teks(a.createdAt) ? b.id : a.id
}

export interface BarisHasilMkt { label: string, nilai: string, dariKedua: boolean }

/** The merged record field by field, with what came from the other record marked. Empty fields are left out. */
export function ringkasanHasilMkt(utama: ClientMkt, hasil: ClientMkt, namaUser: (id?: string) => string): BarisHasilMkt[] {
  const tgl = (v: unknown) => (teks(v) ? tglRingkas(teks(v)) : '')
  const kolom: [string, (c: ClientMkt) => string][] = [
    ['Nama', c => teks(c.nama)],
    ['Perusahaan', c => perusahaanMkt(c)],
    ['PIC', c => teks(c.pic)],
    ['No. HP', c => teks(c.hp)],
    ['Email', c => teks(c.email)],
    ['Instagram', c => teks(c.ig)],
    ['Alamat', c => teks(c.alamat)],
    ['Source', c => teks(c.source)],
    ['Marketing PIC', c => (c.mktPIC ? namaUser(c.mktPIC) : '')],
    ['Tanggal lahir', c => tgl(c.birthday)],
    ['Jabatan', c => teks(c.jabatan)],
    ['Izin WhatsApp', c => (c.izinWa ? LABEL_IZIN_WA_MKT[c.izinWa] : '')],
    ['Industri', c => teks(c.industri)],
    ['HUT perusahaan', c => tulisHutMkt(c.hut)],
    ['Acara rutin', c => teks(c.acaraRutin)],
    ['Kerja sama', c => teks(c.kemitraan)],
    ['Jumlah orang', c => teks(c.paxBiasa)],
    ['Next FU', c => tgl(c.nextFU)],
    ['Catatan', c => teks(c.catatan)],
  ]
  return kolom
    .map(([label, baca]) => ({ label, nilai: baca(hasil), dariKedua: baca(hasil) !== baca(utama) }))
    .filter(r => r.nilai)
}
