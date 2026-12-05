/**
 * "Info Event & Loading – Security" WhatsApp text, built by hand from the
 * Sales Pipeline (owner request, Dec 2026). Same layout as the n8n workflow
 * "Laksamana Info Event H-1 Security 16 WIB", but the sender picks any
 * upcoming events; the text groups them per date (event day and loading days).
 */
import type { EventMkt } from '~/utils/marketing'
import { BLN, BULAN, HARI, tambahHari } from '~/utils/format'

type Detail = Record<string, unknown>

export interface LoadingSec { label: string, tgl: string, jam: string, note: string[] }

/** One upcoming event the sender can tick. */
export interface KandidatSec {
  e: EventMkt
  d: Detail
  mulai: string
  akhir: string
  loading: LoadingSec[]
  /** First upcoming date this event touches (event day or loading): the list groups on it. */
  kunci: string
}

const isYmd = (x: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(x ?? ''))
const s = (x: unknown) => String(x ?? '').trim()
const jam = (x: unknown) => s(x).replace(':', '.')
const bersih = (t: unknown) => String(t ?? '').split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean)
const butir = (x: string, tanda: string) => (/^[•\-*]/.test(x) ? x : `${tanda} ${x}`)
export const tglPendekSec = (ymd: string) => {
  const p = ymd.split('-').map(Number)
  return `${p[2]} ${BLN[(p[1] ?? 1) - 1]}`
}
export function judulTglSec(ymd: string): string {
  const q = ymd.split('-').map(Number) as [number, number, number]
  const dt = new Date(q[0], q[1] - 1, q[2])
  return `${HARI[dt.getDay()]}, ${q[2]} ${BULAN[q[1] - 1]} ${q[0]}`
}

const LOADING: [string, string, string, string][] = [
  ['Loading Dekor', 'loadDekorTgl', 'loadDekorJam', 'loadDekorNote'],
  ['Loading In', 'loadInTgl', 'loadInJam', 'loadInNote'],
  ['Loading Out', 'loadOutTgl', 'loadOutJam', 'loadOutNote'],
]

const jamSetup = (d: Detail) => s(d.mulaiSetup || d.tamuDatang) || '99'

/** Every event still to come (not Lost, not done) that runs or loads from `hari` on, by date. */
export function kandidatSecurity(events: EventMkt[], hari: string): KandidatSec[] {
  const out: KandidatSec[] = []
  for (const e of events) {
    if (!e || e.status === 'Lost' || e.status === 'Event Done') continue
    const d = (e.detail ?? {}) as Detail
    const mulai = s(e.tanggal || d.tanggal)
    const akhir = isYmd(e.tanggalSelesai) ? String(e.tanggalSelesai) : isYmd(d.tanggalSelesai) ? String(d.tanggalSelesai) : mulai
    const loading = LOADING.filter(([, kt]) => isYmd(d[kt]) && String(d[kt]) >= hari)
      .map(([label, kt, kj, kn]) => ({ label, tgl: String(d[kt]), jam: jam(d[kj]), note: bersih(d[kn]) }))
    const jalan = isYmd(mulai) && akhir >= hari
    if (!jalan && !loading.length) continue
    const tgl = [...(jalan ? [mulai < hari ? hari : mulai] : []), ...loading.map(l => l.tgl)].sort()
    out.push({ e, d, mulai, akhir, loading, kunci: tgl[0]! })
  }
  return out.sort((a, b) => a.kunci.localeCompare(b.kunci) || jamSetup(a.d).localeCompare(jamSetup(b.d)) || a.e.nama.localeCompare(b.e.nama))
}

/** "(BESOK)" / "(HARI INI)" only when every line falls on that one day. */
function keterangan(tgl: string[], hari: string): string {
  if (tgl.length !== 1) return ''
  if (tgl[0] === tambahHari(hari, 1)) return ' (BESOK)'
  if (tgl[0] === hari) return ' (HARI INI)'
  return ''
}

export function teksInfoSecurity(pilih: KandidatSec[], hari: string): string {
  // Each event goes under its (first upcoming) event day; each loading under its own date.
  const perTgl = new Map<string, { acara: KandidatSec[], loading: (LoadingSec & { nama: string, mulai: string })[] }>()
  const slot = (t: string) => perTgl.get(t) ?? perTgl.set(t, { acara: [], loading: [] }).get(t)!
  for (const k of pilih) {
    if (isYmd(k.mulai) && k.akhir >= hari) slot(k.mulai < hari ? hari : k.mulai).acara.push(k)
    for (const l of k.loading) slot(l.tgl).loading.push({ ...l, nama: k.e.nama, mulai: k.mulai })
  }
  const tanggal = [...perTgl.keys()].sort()

  const L: string[] = [`‼️ *INFO EVENT & LOADING – SECURITY${keterangan(tanggal, hari)}* ‼️`, '']
  for (const tgl of tanggal) {
    const { acara, loading } = perTgl.get(tgl)!
    L.push(`*${judulTglSec(tgl).toUpperCase()}*`)
    acara.sort((a, b) => jamSetup(a.d).localeCompare(jamSetup(b.d)))
    acara.forEach(({ e, d, mulai, akhir }, i) => {
      const multi = akhir > mulai ? ` (${tglPendekSec(mulai)} – ${tglPendekSec(akhir)})` : ''
      L.push(`${i + 1}. *${e.nama || '-'}*${multi}`)
      if (s(d.mulaiSetup)) L.push(`- Setup: ${jam(d.mulaiSetup)}`)
      const rundown = Array.isArray(d.rundown) ? d.rundown as Detail[] : []
      const mulaiJam = s(d.tamuDatang) || s(rundown[0]?.mulai)
      const selesai = s(d.selesai)
      if (mulaiJam || selesai) L.push(`- Jam Event: ${jam(mulaiJam) || '?'}${selesai && !isYmd(selesai) ? ` – ${jam(selesai)}` : ' – selesai'}`)
      if (e.pax) L.push(`- Estimasi: ±${e.pax} pax`)
      if (s(d.area) || s(d.privacy)) L.push(`- Area: ${[s(d.area), s(d.privacy) ? `(${s(d.privacy)})` : ''].filter(Boolean).join(' ')}`)
      if (s(d.vipPark)) L.push(`- Parkir VIP: ${s(d.vipPark)}`)
      const sec = bersih(d.secNote)
      if (sec.length) {
        L.push('- *Catatan Khusus Security:*', '')
        sec.forEach(x => L.push(`  ${butir(x, '•')}`))
      }
      L.push('')
    })
    if (loading.length) {
      loading.sort((a, b) => a.jam.localeCompare(b.jam))
      loading.forEach((x) => {
        L.push(`• *${x.label} ${x.nama}:* ${x.jam || 'jam menyusul'}${x.mulai === tgl ? '' : ` (untuk event ${tglPendekSec(x.mulai)})`}`)
        x.note.forEach(n => L.push(`  ${butir(n, '-')}`))
      })
      L.push('')
    }
  }
  L.push('Mohon dibantu pengaturan akses, keamanan, loading in barang, area parkir, serta flow tamu selama event berlangsung ya pak. Terima kasih atas bantuan dan kerja samanya. 🙏')
  return L.join('\n')
}
