// Promo & Voucher: types as laksamana-api sends them (docs/api/promo.md) and the pure rules the screens show
// (port of the owner's prototype, `LMInti`). The server decides; what is here is for labels, previews and
// wording. Every time is WIB and the operating day ends at 04.00.
import { BLN, BULAN, HARI, rupiah } from '~/utils/format'

export type PromoPeran = 'manajemen' | 'marketing' | 'spv' | 'kasir' | 'host' | 'finance' | 'kru'
export type PromoJenis = 'promo' | 'ultah' | 'hari' | 'voucher' | 'sponsor' | 'partner' | 'loyalty'
export type PromoStatusData = 'draft' | 'ajukan' | 'terbit' | 'jeda' | 'stop'
export type PromoFase = PromoStatusData | 'jadwal' | 'jalan' | 'habis' | 'berakhir'
export type PromoManfaat = 'persen' | 'potong' | 'gratis' | 'bxgy' | 'paket' | 'poin'
export type PromoKodeMode = 'tanpa' | 'umum' | 'unik'
export type PromoKanal = 'dine' | 'take' | 'reservasi' | 'event'

export interface PromoIsi {
  nama: string
  ringkas: string
  jenis: PromoJenis
  manfaat: { t: PromoManfaat, n: number | null, max: number | null, item: string, beli: number, dapat: number, qty: number, normal: number | null }
  syarat: {
    min: number | null
    hari: number[]
    jam: [string, string] | null
    kanal: PromoKanal[]
    kecuali: string[]
    ultah: number | null
    bukti: string
    gabung: boolean
    /** Reservation members only: the server checks the guest's number against the register. */
    member: boolean
    catatan: string
  }
  mulai: string
  selesai: string
  kuota: { total: number | null, hari: number | null, orang: number | null }
  kodeMode: PromoKodeMode
  kodeUmum: string
  awalan: string
  mitra: string
  event: { nama: string, tgl: string, lokasi: string }
  balik: { id?: string, t: string, ok: boolean }[]
  hpp: number | null
  div: string[]
  instr: Record<string, string>
  publik: boolean
  pic: string
}

export interface PromoHitung { n: number, hariIni: number, potong: number, hpp: number, omzet: number, orang: number }
export interface PromoJumlahVoucher { siap: number, bagi: number, pakai: number, batal: number }

export interface PromoProgram extends PromoIsi {
  id: string
  kode: string
  status: PromoStatusData
  versi: number
  version: number
  ubah: string
  oleh: string
  dibuat: string
  setuju: string
  tolak: { oleh: string, t: string } | null
  revisi: { data: PromoIsi, oleh: string, w: string, ubah: string } | null
  lihat: boolean
  hitung: PromoHitung
  voucher: PromoJumlahVoucher
}

export interface PromoMitra { id: string, nama: string, tipe: string, pic: string, hp: string, catatan: string, version: number }
export interface PromoAnggota { key: string, nama: string, jabatan: string, peran: PromoPeran, div: string[] }
export interface PromoSaya { key: string, nama: string, peran: PromoPeran, div: string[] }
export interface PromoSet { batasPersen: number, batasBiaya: number, sponsorSetuju: boolean, ingatHari: number, ingatKuota: number, rataBill: number }
export interface PromoPakai {
  id: string
  pid: string
  w: string
  ops: string
  bill: string
  kanal: PromoKanal
  nama: string
  hp: string
  sub: number
  potong: number
  hpp: number
  kasir: string
  v: string
  batal: boolean
  alasan: string
}
export interface PromoVoucherBaris { id: string, kode: string, st: 'siap' | 'bagi' | 'pakai' | 'batal', nama: string, w: string }
export interface PromoRiwayat { nama: string, t: string, w: string }
export interface PromoDetail { voucher: PromoVoucherBaris[], pakai: PromoPakai[], riwayat: PromoRiwayat[] }

export interface PromoState {
  saya: PromoSaya
  hariOps: string
  set: PromoSet
  program: PromoProgram[]
  mitra: PromoMitra[]
  hari: { id: string, n: string, t: string }[]
  anggota: PromoAnggota[]
  baca: Record<string, { v: number, w: string }>
  pakaiHariIni: PromoPakai[]
  nilaiBulanIni?: number
}

export interface PromoHasilCek {
  program: string
  voucher: string
  ok: boolean
  tolak: { t: string }[]
  kurang: { t: string }[]
  cek: { ok: boolean, t: string, isi: boolean }[]
  potong: number
  hpp: number
  bayar: number
}

/** The guest view's program (GET /promo/tamu): no costs, no crew text. */
export interface PromoTamu {
  kode: string
  nama: string
  jenis: PromoJenis
  ringkas: string
  status: 'berjalan' | 'segera'
  manfaat: Omit<PromoIsi['manfaat'], 'normal'>
  syarat: PromoIsi['syarat']
  mulai: string
  selesai: string
  kuota: PromoIsi['kuota']
  kodeMode: PromoKodeMode
  kodeUmum: string
  mitra: string
}

// ─────────────────────────── names ──

export const DIVISI_PROMO: Record<string, string> = {
  manajemen: 'Manajemen', marketing: 'Marketing & Sales', kasir: 'Kasir', host: 'Host & Reservasi', floor: 'Floor & Service',
  bar: 'Bar', kitchen: 'Kitchen', event: 'Event', konten: 'Sosmed & Konten', finance: 'Finance',
}
export const PERAN_PROMO: Record<PromoPeran, string> = {
  manajemen: 'Manajemen', marketing: 'Marketing', spv: 'Supervisor', kasir: 'Kasir', host: 'Host', finance: 'Finance', kru: 'Kru',
}
const BISA: Record<string, PromoPeran[]> = {
  buat: ['manajemen', 'marketing'],
  setuju: ['manajemen'],
  cek: ['manajemen', 'marketing', 'spv', 'kasir', 'host'],
  catat: ['manajemen', 'spv', 'kasir'],
  batal: ['manajemen', 'spv', 'finance'],
  laporan: ['manajemen', 'marketing', 'spv', 'finance'],
  bagi: ['manajemen', 'marketing', 'host'],
  biaya: ['manajemen', 'marketing', 'finance'],
  baca: ['manajemen', 'marketing', 'spv'],
  atur: ['manajemen'],
}
export type PromoHak = 'buat' | 'setuju' | 'cek' | 'catat' | 'batal' | 'laporan' | 'bagi' | 'biaya' | 'baca' | 'atur'
export const bisaPromo = (saya: PromoSaya | undefined | null, hak: PromoHak) => Boolean(saya && BISA[hak]!.includes(saya.peran))

export const JENIS_PROMO: Record<PromoJenis, { n: string, i: string, d: string, m: PromoManfaat }> = {
  promo: { n: 'Promo reguler', i: 'i-lucide-tag', d: 'Diskon atau penawaran harian, termasuk promo jam tertentu seperti pagi sampai sore.', m: 'persen' },
  ultah: { n: 'Promo ulang tahun', i: 'i-lucide-cake', d: 'Hadiah untuk tamu yang berulang tahun, dicek dari tanggal lahir.', m: 'gratis' },
  hari: { n: 'Hari spesial', i: 'i-lucide-calendar-heart', d: 'Kartini, Natal, Kemerdekaan, dan hari besar lain.', m: 'persen' },
  voucher: { n: 'Voucher', i: 'i-lucide-ticket', d: 'Kode umum untuk media sosial, atau kode unik sekali pakai.', m: 'potong' },
  sponsor: { n: 'Sponsor event', i: 'i-lucide-flag', d: 'Laksamana Muda jadi sponsor dan membagikan voucher di acara orang lain.', m: 'gratis' },
  partner: { n: 'Partner & komunitas', i: 'i-lucide-users', d: 'Diskon khusus anggota komunitas, kampus, atau perusahaan.', m: 'persen' },
  loyalty: { n: 'Loyalty & poin', i: 'i-lucide-star', d: 'Penukaran poin dan keuntungan member.', m: 'poin' },
}
export const TIPE_PROMO: Record<PromoManfaat, string> = {
  persen: 'Diskon persen', potong: 'Potongan rupiah', gratis: 'Gratis item', bxgy: 'Beli X gratis Y', paket: 'Harga paket khusus', poin: 'Tukar poin',
}
export const KANAL_PROMO: Record<PromoKanal, string> = { dine: 'Dine-in', take: 'Take away', reservasi: 'Reservasi', event: 'Event' }
export const FASE_PROMO: Record<PromoFase, { n: string, color: 'success' | 'warning' | 'info' | 'error' | 'neutral', i: string }> = {
  draft: { n: 'Draft', color: 'neutral', i: 'i-lucide-pencil' },
  ajukan: { n: 'Menunggu persetujuan', color: 'info', i: 'i-lucide-hourglass' },
  jadwal: { n: 'Akan datang', color: 'info', i: 'i-lucide-calendar-clock' },
  terbit: { n: 'Terbit', color: 'success', i: 'i-lucide-check' },
  jalan: { n: 'Berjalan', color: 'success', i: 'i-lucide-check' },
  habis: { n: 'Kuota habis', color: 'warning', i: 'i-lucide-battery-low' },
  jeda: { n: 'Dijeda', color: 'warning', i: 'i-lucide-pause' },
  stop: { n: 'Dihentikan', color: 'neutral', i: 'i-lucide-ban' },
  berakhir: { n: 'Berakhir', color: 'neutral', i: 'i-lucide-flag-off' },
}
export const VOUCHER_ST: Record<PromoVoucherBaris['st'], { n: string, color: 'neutral' | 'info' | 'success' | 'warning' }> = {
  siap: { n: 'Belum dibagikan', color: 'neutral' },
  bagi: { n: 'Sudah dibagikan', color: 'info' },
  pakai: { n: 'Terpakai', color: 'success' },
  batal: { n: 'Dibatalkan', color: 'warning' },
}
export const TIPE_MITRA = ['Komunitas', 'Event olahraga', 'Event musik', 'Kampus', 'Perusahaan', 'Instansi', 'Media', 'Lainnya']

/** Special days: "MM-DD" repeats every year; a full date does not (`kira` = still an estimate). */
const HARI_SPESIAL: [string, string, boolean?][] = [
  ['01-01', 'Tahun Baru'], ['02-14', 'Hari Valentine'], ['03-08', 'Hari Perempuan Internasional'], ['04-21', 'Hari Kartini'],
  ['05-02', 'Hari Pendidikan Nasional'], ['06-23', 'HUT Kota Pekanbaru'], ['08-09', 'HUT Provinsi Riau'], ['08-17', 'Hari Kemerdekaan RI'],
  ['10-01', 'Hari Kopi Internasional'], ['10-28', 'Hari Sumpah Pemuda'], ['11-10', 'Hari Pahlawan'], ['11-25', 'Hari Guru Nasional'],
  ['12-22', 'Hari Ibu'], ['12-25', 'Hari Natal'], ['12-31', 'Malam Tahun Baru'],
  ['2027-02-06', 'Tahun Baru Imlek'], ['2027-02-08', 'Awal Ramadan', true], ['2027-03-10', 'Idulfitri', true], ['2027-05-17', 'Iduladha', true],
]

// ─────────────────────────── time ──

const utc = (tgl: string) => new Date(`${tgl}T00:00:00Z`)
export const tambahTgl = (tgl: string, n: number) => {
  const d = utc(tgl)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export const jarakTgl = (a: string, b: string) => Math.round((+utc(b) - +utc(a)) / 864e5)
export const hariDalamMinggu = (tgl: string) => utc(tgl).getUTCDay()

export interface KiniWib { tanggal: string, jam: number, menit: number }
/** The WIB wall clock, whatever the device's zone is. */
export function kiniWib(now = new Date()): KiniWib {
  const d = new Date(+now + 7 * 36e5)
  return { tanggal: d.toISOString().slice(0, 10), jam: d.getUTCHours(), menit: d.getUTCMinutes() }
}
export const tanggalOps = (k: KiniWib) => (k.jam < 4 ? tambahTgl(k.tanggal, -1) : k.tanggal)

/** "29 Des 2026" */
export function tglPromo(s: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s ?? '')
  return m ? `${Number(m[3])} ${BLN[Number(m[2]) - 1]} ${m[1]}` : '—'
}
/** "29 Des 2026 · 14.05" */
export const waktuPromo = (s: string) => (s ? `${tglPromo(s)} · ${s.slice(11, 16).replace(':', '.')}` : '—')
/** "Selasa, 29 Desember 2026" */
export const tglLengkap = (tgl: string) => `${HARI[hariDalamMinggu(tgl)]}, ${Number(tgl.slice(8))} ${BULAN[Number(tgl.slice(5, 7)) - 1]} ${tgl.slice(0, 4)}`
const jamT = (s: string) => s.replace(':', '.')

// ─────────────────────────── words ──

const HR3 = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

export function manfaatT(p: Pick<PromoIsi, 'manfaat'>): string {
  const m = p.manfaat
  const it = (m.item || '').trim()
  switch (m.t) {
    case 'persen': return `Diskon ${m.n || 0}%${it ? ` untuk ${it}` : ''}${m.max ? `, maks ${rupiah(m.max)}` : ''}`
    case 'potong': return `Potongan ${rupiah(m.n)}${it ? ` untuk ${it}` : ''}`
    case 'gratis': return `Gratis ${m.qty > 1 ? `${m.qty} ` : ''}${it || 'item'}`
    case 'bxgy': return `Beli ${m.beli || 1} gratis ${m.dapat || 1}${it ? ` ${it}` : ''}`
    case 'paket': return `${it || 'Paket'} jadi ${rupiah(m.n)}`
    case 'poin': return `Tukar ${(m.n || 0).toLocaleString('id-ID')} poin dengan ${it || 'hadiah'}`
  }
  return '—'
}

/** The short headline on a card. */
export function manfaatS(p: Pick<PromoIsi, 'manfaat'>): string {
  const m = p.manfaat
  const n = m.n ?? 0
  const ribu = () => (n >= 1000 && n % 1000 === 0 ? `Rp${(n / 1000).toLocaleString('id-ID')}rb` : rupiah(n))
  switch (m.t) {
    case 'persen': return `${n}%`
    case 'potong':
    case 'paket': return ribu()
    case 'gratis': return 'Gratis'
    case 'bxgy': return `${m.beli || 1}+${m.dapat || 1}`
    case 'poin': return `${n.toLocaleString('id-ID')} poin`
  }
  return ''
}

export function hariT(h: number[] | undefined): string {
  if (!h || !h.length || h.length === 7) return 'Setiap hari'
  const s = [...h].sort((a, b) => (a || 7) - (b || 7))
  const k = s.join('')
  if (k === '12345') return 'Senin–Jumat'
  if (k === '60') return 'Sabtu–Minggu'
  if (k === '560') return 'Jumat–Minggu'
  if (k === '1234') return 'Senin–Kamis'
  return s.map(x => (s.length > 2 ? HR3[x] : HARI[x])).join(', ')
}
export const jamR = (p: Pick<PromoIsi, 'syarat'>) => (p.syarat.jam ? `${jamT(p.syarat.jam[0])}–${jamT(p.syarat.jam[1])}` : 'Sepanjang jam buka')
export const periodeT = (p: { mulai: string, selesai: string }) => (p.mulai === p.selesai ? tglPromo(p.mulai) : `${tglPromo(p.mulai)} – ${tglPromo(p.selesai)}`)

/** Terms and conditions, in guest language. */
export function snk(p: Pick<PromoIsi, 'syarat' | 'kuota' | 'kodeMode' | 'mulai' | 'selesai'>): string[] {
  const s = p.syarat
  const q = p.kuota
  const o = [`Berlaku ${periodeT(p)}, ${hariT(s.hari).replace('Setiap', 'setiap')}${s.jam ? `, pukul ${jamR(p)} WIB` : ''}.`]
  if (s.ultah != null) o.push(s.ultah === 0 ? 'Berlaku tepat di hari ulang tahun.' : `Berlaku ${s.ultah} hari sebelum sampai ${s.ultah} hari sesudah tanggal ulang tahun.`)
  if (s.min) o.push(`Minimum belanja ${rupiah(s.min)}, sebelum pajak dan service.`)
  if (s.kanal.length && s.kanal.length < 4) o.push(`Berlaku untuk ${s.kanal.map(k => KANAL_PROMO[k].toLowerCase()).join(', ')}.`)
  if (s.member) o.push('Khusus member: sebutkan nomor HP yang terdaftar ke kasir.')
  if (s.bukti) o.push(`Tunjukkan ${s.bukti} ke kasir.`)
  if (q.orang) o.push(`Maksimal ${q.orang} kali per orang${s.ultah != null ? ' selama periode promo' : ''}.`)
  if (q.total) o.push(`Kuota terbatas ${q.total.toLocaleString('id-ID')}${p.kodeMode === 'unik' ? ' voucher.' : ' pemakaian.'}`)
  if (q.hari) o.push(`Maksimal ${q.hari.toLocaleString('id-ID')} pemakaian per hari.`)
  if (s.kecuali.length) o.push(`Tidak berlaku pada ${s.kecuali.map(tglPromo).join(', ')}.`)
  o.push(s.gabung ? 'Bisa digabung dengan promo lain yang juga boleh digabung.' : 'Tidak bisa digabung dengan promo lain.')
  for (const x of (s.catatan || '').split('\n').map(x => x.trim()).filter(Boolean)) o.push(/[.!?]$/.test(x) ? x : `${x}.`)
  return o
}

// ─────────────────────────── state of a program ──

export const sisaKuota = (p: Pick<PromoProgram, 'kuota' | 'hitung'>) => (p.kuota.total ? Math.max(0, p.kuota.total - p.hitung.n) : null)

export function faseP(p: PromoProgram, k: KiniWib): PromoFase {
  if (p.status !== 'terbit') return p.status
  const t = tanggalOps(k)
  if (t > p.selesai) return 'berakhir'
  if (sisaKuota(p) === 0) return 'habis'
  return t < p.mulai ? 'jadwal' : 'jalan'
}

/** Do today and this hour fit? `nanti` = later today. */
export function waktuP(p: PromoIsi, k: KiniWib): { ok: boolean, m?: string, nanti?: boolean } {
  const s = p.syarat
  const t = tanggalOps(k)
  const d = hariDalamMinggu(t)
  if (t < p.mulai) return { ok: false, m: `Promo baru mulai ${tglPromo(p.mulai)}.` }
  if (t > p.selesai) return { ok: false, m: `Promo sudah berakhir ${tglPromo(p.selesai)}.` }
  if (s.kecuali.includes(t)) return { ok: false, m: 'Tanggal ini dikecualikan dari promo.' }
  if (s.hari.length && !s.hari.includes(d)) return { ok: false, m: `Hanya berlaku ${hariT(s.hari)}, sekarang ${HARI[d]}.` }
  if (s.jam) {
    const M = (x: string) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3, 5))
    const a = M(s.jam[0])
    let b = M(s.jam[1])
    if (b <= a) b += 1440
    const m = k.jam * 60 + k.menit + (k.jam < 4 ? 1440 : 0)
    if (m < a) return { ok: false, nanti: true, m: `Baru berlaku mulai pukul ${jamT(s.jam[0])}.` }
    if (m >= b) return { ok: false, m: `Jam promo sudah lewat (${jamR(p)}).` }
  }
  return { ok: true }
}

/** Warnings for a running program: ending soon, quota nearly gone. */
export function segeraP(p: PromoProgram, set: PromoSet, k: KiniWib): string[] {
  if (faseP(p, k) !== 'jalan') return []
  const h = jarakTgl(tanggalOps(k), p.selesai)
  const s = sisaKuota(p)
  const o: string[] = []
  if (h <= set.ingatHari) o.push(h === 0 ? 'Hari terakhir' : `Berakhir ${h} hari lagi`)
  if (s != null && p.kuota.total && (s / p.kuota.total) * 100 <= set.ingatKuota) o.push(`Sisa kuota ${s.toLocaleString('id-ID')}`)
  return o
}

/** Cost when the whole quota is used. */
export function risikoP(p: PromoIsi, set: PromoSet): { per: number, kali: number | null, maks: number | null } {
  const m = p.manfaat
  const q = p.kuota
  const per = m.t === 'persen'
    ? m.max || Math.round(Math.max(set.rataBill, p.syarat.min ?? 0) * (m.n ?? 0) / 100)
    : m.t === 'potong' ? m.n ?? 0 : m.t === 'paket' ? Math.max(0, (m.normal ?? 0) - (m.n ?? 0)) : p.hpp ?? 0
  let kali = q.total || null
  if (!kali && q.hari && p.mulai && p.selesai && p.selesai >= p.mulai) {
    let n = 0
    for (let i = 0, d = p.mulai; i < 1100 && d <= p.selesai; i++, d = tambahTgl(d, 1)) {
      if (!p.syarat.hari.length || p.syarat.hari.includes(hariDalamMinggu(d))) n++
    }
    kali = q.hari * n
  }
  return { per, kali, maks: kali ? per * kali : null }
}

/** Why Manajemen must approve; empty = may be published right away. */
export function perluSetuju(p: PromoIsi, set: PromoSet): string[] {
  const o: string[] = []
  const r = risikoP(p, set)
  if (p.manfaat.t === 'persen' && (p.manfaat.n ?? 0) >= set.batasPersen) o.push(`Diskon ${p.manfaat.n}%, batasnya di bawah ${set.batasPersen}%`)
  if (r.maks == null) o.push('Tanpa batas kuota, biayanya tidak bisa dihitung')
  else if (r.maks > set.batasBiaya) o.push(`Biaya maksimal ${rupiah(r.maks)}, batasnya ${rupiah(set.batasBiaya)}`)
  if (p.jenis === 'sponsor' && set.sponsorSetuju) o.push('Sponsor membawa nama Laksamana Muda ke luar')
  return o
}

// ─────────────────────────── crew briefing ──

export function autoInstr(p: PromoIsi, d: string): string {
  const m = p.manfaat
  const s = p.syarat
  const q = p.kuota
  const it = m.item || 'item'
  if (d === 'kasir') {
    const o = [p.kodeMode === 'unik'
      ? 'Buka Cek & Pakai, ketik atau scan kode voucher tamu.'
      : p.kodeMode === 'umum' ? `Tanya kode promonya (${p.kodeUmum || '…'}), lalu ketik di Cek & Pakai.` : 'Buka Cek & Pakai, pilih program ini.']
    if (s.member) o.push('Khusus member: isi nomor HP tamu, sistem yang memeriksa membernya.')
    if (s.bukti) o.push(`Minta ${s.bukti}.`)
    o.push(m.t === 'persen' || m.t === 'potong'
      ? 'Masukkan potongan di POS sesuai angka yang muncul di Cek & Pakai.'
      : m.t === 'paket' ? `Input paket di POS dengan harga ${rupiah(m.n)}.` : `Input ${it} di POS dengan harga Rp0 dan catatan "${p.nama || 'promo'}".`)
    o.push('Tekan Catat Pemakaian supaya kuota berkurang.')
    return o.join('\n')
  }
  if (d === 'host') {
    if (s.member) return `Tawarkan ke tamu yang sudah member: ${manfaatT(p)}. Yang belum member bisa didaftarkan di Input Reservasi.`
    return s.ultah != null
      ? 'Tanya tanggal lahir saat reservasi. Kalau tamu ulang tahun, info kasir dan tim event sebelum tamu datang.'
      : p.kodeMode === 'unik'
        ? 'Tamu yang membawa voucher diarahkan ke kasir. Voucher tidak perlu ditawarkan ke tamu lain.'
        : `Sebutkan saat menyambut tamu dan membalas chat: ${manfaatT(p)}, ${hariT(s.hari).replace('Setiap', 'setiap')}${s.jam ? ` pukul ${jamR(p)}` : ''}.`
  }
  if (d === 'floor') {
    return p.kodeMode === 'unik'
      ? 'Kalau tamu menunjukkan voucher, simpan vouchernya bersama pesanan dan serahkan ke kasir.'
      : 'Tawarkan saat mencatat pesanan. Syarat lengkap ada di bawah.'
  }
  if (d === 'bar' || d === 'kitchen') {
    return ['gratis', 'bxgy', 'poin', 'paket'].includes(m.t)
      ? `Siapkan stok ${it}${q.total ? ` untuk sampai ${q.total.toLocaleString('id-ID')} porsi` : ''} selama periode promo.`
      : 'Pesanan bisa naik selama jam promo, sesuaikan persiapan.'
  }
  const selesai = p.selesai ? tglPromo(p.selesai) : 'promo selesai'
  if (d === 'marketing') return `Pantau sisa kuota. ${q.total ? `Lapor ke manajemen kalau kuota habis sebelum ${selesai}.` : `Evaluasi hasilnya setelah ${selesai}.`}`
  if (d === 'konten') {
    return p.publik
      ? p.mulai && p.selesai ? `Siapkan konten sebelum ${tglPromo(p.mulai)} dan arsipkan setelah ${tglPromo(p.selesai)}.` : 'Siapkan konten sebelum promo mulai.'
      : 'Program ini tidak dipublikasikan di media sosial.'
  }
  if (d === 'event') {
    return p.event.nama
      ? `Koordinasi pembagian voucher di ${p.event.nama}${p.event.tgl ? ` tanggal ${tglPromo(p.event.tgl)}` : ''}.`
      : 'Info MC kalau promo ini perlu disebut di panggung.'
  }
  if (d === 'finance') return 'Cocokkan potongan di POS dengan laporan promo saat closing.'
  return 'Pantau hasilnya di Laporan.'
}
export const instrP = (p: PromoIsi, d: string) => (p.instr?.[d] ?? '').trim() || autoInstr(p, d)

/** The divisions a person shares with a program. */
export const divisiKu = (p: PromoIsi, saya: PromoSaya) => saya.div.filter(d => p.div.includes(d))
export const wajibBaca = (p: PromoProgram, a: { peran: PromoPeran, div: string[] }, k: KiniWib) =>
  p.status === 'terbit' && ['jalan', 'jadwal'].includes(faseP(p, k)) && a.peran !== 'manajemen' && a.div.some(d => p.div.includes(d))
export const sudahBaca = (st: PromoState, p: PromoProgram, key: string) => (st.baca[`${p.id}:${key}`]?.v ?? 0) >= p.versi
export const belumBaca = (st: PromoState, k: KiniWib) => st.program.filter(p => wajibBaca(p, st.saya, k) && !sudahBaca(st, p, st.saya.key))
export const pembacaP = (p: PromoProgram, anggota: PromoAnggota[]) => anggota.filter(a => a.peran !== 'manajemen' && a.div.some(d => p.div.includes(d)))

export const namaMitra = (st: PromoState, id: string) => st.mitra.find(m => m.id === id)?.nama ?? ''
export const namaAnggota = (st: PromoState, key: string) =>
  st.anggota.find(a => a.key === key)?.nama ?? (key === st.saya.key ? st.saya.nama : key ? 'Akun lain' : '—')

/** One program as a WhatsApp message for the crew group. */
export function teksProgramPromo(st: PromoState, p: PromoProgram): string {
  const q = sisaKuota(p)
  const mitra = namaMitra(st, p.mitra)
  return `*${p.nama}* (${p.kode})\n${mitra ? `Mitra: ${mitra}\n` : ''}Manfaat: ${manfaatT(p)}`
    + (p.kodeMode === 'umum' ? `\nKode: ${p.kodeUmum}` : p.kodeMode === 'unik' ? '\nVoucher kode unik, sekali pakai' : '')
    + (q != null ? `\nSisa kuota: ${q.toLocaleString('id-ID')} dari ${p.kuota.total!.toLocaleString('id-ID')}` : '')
    + `\n\n*Syarat*\n${snk(p).map(x => `- ${x}`).join('\n')}`
    + `\n\n*Kasir*\n${instrP(p, 'kasir').split('\n').map((x, i) => `${i + 1}. ${x}`).join('\n')}`
    + (p.div.includes('host') ? `\n\n*Host*\n${instrP(p, 'host')}` : '')
    + (p.pic ? `\n\nPIC: ${namaAnggota(st, p.pic)}` : '')
}

/** Today's briefing as a WhatsApp message. */
export function teksHarian(st: PromoState, k: KiniWib): string {
  const t = tanggalOps(k)
  const jalan = st.program.filter(p => p.lihat && faseP(p, k) === 'jalan')
  const a = jalan.filter((p) => {
    const w = waktuP(p, k)
    return w.ok || w.nanti
  })
  const sg = jalan.filter(p => segeraP(p, st.set, k).length)
  return `*Briefing promo ${tglLengkap(t)}*\n\n`
    + (a.length
      ? a.map((p, i) => `${i + 1}. *${p.nama}*\n   ${manfaatT(p)}${p.syarat.jam ? `, ${jamR(p)}` : ''}`
        + (p.kodeMode === 'umum' ? `, kode ${p.kodeUmum}` : p.kodeMode === 'unik' ? ', pakai kode voucher' : '')
        + (p.syarat.bukti ? `\n   Cek: ${p.syarat.bukti}` : '')).join('\n')
      : 'Tidak ada promo hari ini.')
    + (sg.length ? `\n\n*Perlu diperhatikan*\n${sg.map(p => `- ${p.nama}: ${segeraP(p, st.set, k).join(', ').toLowerCase()}`).join('\n')}` : '')
    + '\n\nSemua pemakaian dicatat lewat Cek & Pakai.'
}

// ─────────────────────────── calendar ──

export interface PromoHariSpesial { t: string, n: string, kira: boolean, program?: PromoProgram }
export function hariSpesial(st: PromoState, dari: string, sampai: string): PromoHariSpesial[] {
  const o: PromoHariSpesial[] = []
  const semua: [string, string, boolean?][] = [...HARI_SPESIAL, ...st.hari.map(x => [x.t, x.n] as [string, string])]
  for (const [t, n, kira] of semua) {
    if (t.length === 5) {
      for (let y = Number(dari.slice(0, 4)); y <= Number(sampai.slice(0, 4)); y++) o.push({ t: `${y}-${t}`, n, kira: false })
    }
    else o.push({ t, n, kira: Boolean(kira) })
  }
  return o.filter(x => x.t >= dari && x.t <= sampai).sort((a, b) => a.t.localeCompare(b.t)).map(x => ({
    ...x,
    // a "special day" program covering it: exactly that day, or a short window around it
    program: st.program.find(p => p.jenis === 'hari' && p.status !== 'stop' && p.mulai <= x.t && p.selesai >= x.t
      && (p.mulai === x.t || jarakTgl(p.mulai, p.selesai) <= 14)),
  }))
}
export const hariDepan = (st: PromoState, k: KiniWib, n: number) => {
  const t = tanggalOps(k)
  return hariSpesial(st, t, tambahTgl(t, 400)).filter(x => x.t > t).slice(0, n)
}

// ─────────────────────────── form & reports ──

export function programKosong(jenis: PromoJenis, saya?: PromoSaya): PromoIsi {
  const t = JENIS_PROMO[jenis].m
  return {
    nama: '',
    ringkas: '',
    jenis,
    manfaat: { t, n: null, max: null, item: '', beli: 1, dapat: 1, qty: 1, normal: null },
    syarat: {
      min: null,
      hari: [0, 1, 2, 3, 4, 5, 6],
      jam: null,
      kanal: ['dine', 'take'],
      kecuali: [],
      ultah: jenis === 'ultah' ? 3 : null,
      bukti: jenis === 'ultah' ? 'KTP atau identitas lain yang ada tanggal lahirnya' : jenis === 'partner' ? 'kartu atau bukti keanggotaan' : '',
      gabung: false,
      member: false,
      catatan: '',
    },
    mulai: '',
    selesai: '',
    kuota: { total: null, hari: null, orang: jenis === 'ultah' || jenis === 'voucher' ? 1 : null },
    kodeMode: jenis === 'sponsor' ? 'unik' : jenis === 'voucher' ? 'umum' : 'tanpa',
    kodeUmum: '',
    awalan: '',
    mitra: '',
    event: { nama: '', tgl: '', lokasi: '' },
    balik: [],
    hpp: null,
    div: ['kasir', 'host', 'marketing', 'floor', ...(['gratis', 'bxgy', 'poin'].includes(t) ? ['bar'] : [])],
    instr: {},
    publik: jenis !== 'sponsor',
    pic: saya?.key ?? '',
  }
}

/**
 * Ready-made programs marketing starts from, on top of an empty one. The figures are a starting point to
 * change, not a decision: the dates stay empty, and the usual approval rules apply.
 */
export const TEMPLATE_PROMO = {
  member: { jenis: 'loyalty', n: 'Diskon member', i: 'i-lucide-id-card', d: 'Diskon 10% (maksimal Rp25.000) khusus tamu yang sudah jadi member.' },
} as const satisfies Record<string, { jenis: PromoJenis, n: string, i: string, d: string }>
export type TemplatePromo = keyof typeof TEMPLATE_PROMO

export function programTemplate(t: TemplatePromo, saya?: PromoSaya): PromoIsi {
  const isi = programKosong(TEMPLATE_PROMO[t].jenis, saya)
  isi.nama = 'Diskon Member'
  isi.ringkas = 'Diskon 10% untuk member Laksamana Muda'
  isi.manfaat = { ...isi.manfaat, t: 'persen', n: 10, max: 25000 }
  isi.syarat = { ...isi.syarat, member: true, kanal: ['dine'] }
  isi.kuota = { total: 100, hari: null, orang: null }
  isi.div = ['kasir', 'host', 'marketing']
  return isi
}

/** A CSV cell that a spreadsheet will not run as a formula. */
export function csvPromo(rows: (string | number)[][]): string {
  return '\uFEFF' + rows.map(r => r.map((c) => {
    let s = String(c ?? '')
    if (typeof c !== 'number' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return `"${s.replace(/"/g, '""')}"`
  }).join(',')).join('\r\n')
}

export function barisPakaiCsv(st: PromoState, rows: PromoPakai[], biaya: boolean): (string | number)[][] {
  return [
    ['Waktu', 'Kode program', 'Program', 'Voucher', 'Bill', 'Jenis pesanan', 'Nama', 'HP', 'Subtotal', 'Potongan', 'HPP gratis', 'Kasir', 'Status'],
    ...rows.map((x) => {
      const p = st.program.find(p => p.id === x.pid)
      return [x.w.replace('T', ' '), p?.kode ?? '', p?.nama ?? '', x.v, x.bill, KANAL_PROMO[x.kanal] ?? '', x.nama, x.hp, x.sub, x.potong, biaya ? x.hpp : '', x.kasir, x.batal ? 'Dibatalkan' : 'Sah']
    }),
  ]
}

export interface PromoBarisLap { p: PromoProgram, n: number, potong: number, hpp: number, omzet: number, isi: number, nilai: number }
export function ringkasLaporan(st: PromoState, rows: PromoPakai[]): { sah: PromoPakai[], program: PromoBarisLap[] } {
  const sah = rows.filter(x => !x.batal)
  const jumlah = (a: PromoPakai[], f: (x: PromoPakai) => number) => a.reduce((s, x) => s + f(x), 0)
  const program = st.program.map((p) => {
    const a = sah.filter(x => x.pid === p.id)
    const potong = jumlah(a, x => x.potong)
    const hpp = jumlah(a, x => x.hpp)
    return { p, n: a.length, potong, hpp, omzet: jumlah(a, x => x.sub), isi: a.filter(x => x.sub > 0).length, nilai: potong + hpp }
  }).filter(x => x.n).sort((a, b) => b.nilai - a.nilai || b.n - a.n)
  return { sah, program }
}
