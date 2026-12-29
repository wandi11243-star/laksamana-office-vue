// Database Klien › Analisa klien (28 Dec 2026, BD task "Marketing Page (CRM) All CUSTOMER": "Client analisa (nama
// client, total buat acara di LM, omset, PIC)" and "Bisa filter client event (by frekuensi, omset, berapa event,
// detail event)"; the user chose a tab next to Ringkasan and Analitik). One row per client: the events they held with
// us in the period, their omset and average, the event type they hold most, and, over all time, when they last held
// one and how often a year they do.
//
// An event counts once it is held (Event Done), and its omset is the event's grand total: the same as the client
// table's Total Spending and Analitik, so the three never disagree. The Marketing dashboard counts closings
// (Confirmed / Deal too), which is why its omset can be higher; booked events show here as "akan datang".
// Pure: no Vue, no API. Guard: tools/uji-klien-analisa.mjs.
import type { ClientMkt, EventMkt } from '~/utils/marketing'
import { hariAntaraMkt } from '~/utils/marketing'
import { jenisEventKlienMkt } from '~/utils/klien-kelompok'
import { orangMkt, perusahaanMkt } from '~/utils/marketing-profil'
import { kodeKlienMkt } from '~/utils/klien-kode'
import { cocokKemitraanMkt, tulisKemitraanMkt } from '~/utils/klien-kemitraan'
import { KUADRAN_MKT } from '~/utils/klien-analitik'
import type { KuadranMkt } from '~/utils/klien-analitik'

type Nilai = (e: EventMkt) => number
const tglSah = (t?: string) => (/^\d{4}-\d{2}-\d{2}/.test(t ?? '') ? t!.slice(0, 10) : '')

export interface BarisAnalisaMkt {
  c: ClientMkt
  // ---- in the period ----
  /** Events held (Event Done), their omset, and the omset per event (rounded; 0 when none). */
  acara: number
  nilai: number
  rata: number
  /** Event types held, most held first (on a tie, the latest held first). */
  jenis: string[]
  // ---- all time ----
  /** Events held ever. */
  total: number
  /** Day of the first and the last held event ('' when none is dated), and the last one's type and name. */
  pertama: string
  terakhir: string
  jenisTerakhir: string
  namaTerakhir: string
  /** Held events a year since the first one (a year at least); null below two events, when there is no rhythm yet. */
  perTahun: number | null
  /** Confirmed or Deal events from today on. */
  akan: number
}

/**
 * Every client's row. `dari` = first day of the period ('' = all time, which also counts held events without a
 * date, as Total Spending does), `sampai` = its last day (a past year ends on 31 December; default today).
 * `hari` = today, for "akan datang" and how often a year.
 */
export function barisAnalisaMkt(clients: readonly ClientMkt[], events: readonly EventMkt[], nilai: Nilai, dari: string, hari: string, sampai = hari): BarisAnalisaMkt[] {
  const per = new Map<string, EventMkt[]>()
  for (const e of events) {
    if (!e.clientId) continue
    const l = per.get(e.clientId)
    if (l) l.push(e)
    else per.set(e.clientId, [e])
  }
  const dalam = (t: string) => !dari || (!!t && t >= dari && t <= sampai)
  return clients.map((c) => {
    const evs = per.get(c.id) ?? []
    const selesai = evs.filter(e => e.status === 'Event Done')
    const periode = selesai.filter(e => dalam(tglSah(e.tanggal)))
    const nilaiP = periode.reduce((n, e) => n + nilai(e), 0)

    const hitung = new Map<string, { n: number, akhir: string }>()
    for (const e of periode) {
      const j = jenisEventKlienMkt(e)
      const x = hitung.get(j) ?? { n: 0, akhir: '' }
      x.n++
      const t = tglSah(e.tanggal)
      if (t > x.akhir) x.akhir = t
      hitung.set(j, x)
    }
    const jenis = [...hitung]
      .sort((a, b) => b[1].n - a[1].n || b[1].akhir.localeCompare(a[1].akhir) || a[0].localeCompare(b[0], 'id'))
      .map(([j]) => j)

    const bertanggal = selesai.filter(e => tglSah(e.tanggal)).sort((a, b) => tglSah(a.tanggal).localeCompare(tglSah(b.tanggal)))
    const akhir = bertanggal.at(-1)
    const pertama = tglSah(bertanggal[0]?.tanggal)
    const total = selesai.length
    return {
      c,
      acara: periode.length,
      nilai: nilaiP,
      rata: periode.length ? Math.round(nilaiP / periode.length) : 0,
      jenis,
      total,
      pertama,
      terakhir: tglSah(akhir?.tanggal),
      jenisTerakhir: akhir ? jenisEventKlienMkt(akhir) : '',
      namaTerakhir: String(akhir?.nama ?? '').trim(),
      perTahun: total >= 2 && pertama ? total / Math.max(1, hariAntaraMkt(pertama, hari) / 365.25) : null,
      akan: evs.filter(e => (e.status === 'Confirmed' || e.status === 'Deal') && tglSah(e.tanggal) >= hari).length,
    }
  })
}

// ---------------------------------------------------------------- filters

export interface SaringAnalisaMkt {
  q: string
  /** '' | 'perorangan' | 'perusahaan' */
  jenisKlien: string
  /** Events held in the period: '' any, 'belum' none, or at least this many. */
  acara: string
  /** Omset in the period of at least this many rupiah; '' any. */
  omset: string
  /** Held this type of event in the period; '' any. */
  jenisAcara: string
  /** Last held event (all time): within this many days, or 'lama' = more than a year ago; '' any. */
  terakhir: string
  /** 'sekali' = held one event ever, or at least this many a year; '' any. */
  frekuensi: string
  /** Marketing PIC's user id, or KOSONG_PIC for none; '' any. */
  pic: string
  /** Potential group (Analitik's Kembangkan / Jaga / Hargai / Rawat, klien-analitik.ts); '' any. Analitik's group
   *  cards open this page with it set, so the people behind a count live in one list. */
  potensi: string
  /** '' | 'semua' | a mark of utils/klien-kemitraan.ts */
  kemitraan: string
}

export const KOSONG_PIC_ANALISA = '__kosong'

/** Opens on the clients who held an event: that is what the page is about. */
export const SARING_ANALISA_AWAL: Readonly<SaringAnalisaMkt> = {
  q: '', jenisKlien: '', acara: '1', omset: '', jenisAcara: '', terakhir: '', frekuensi: '', pic: '', potensi: '', kemitraan: '',
}

export const OPSI_ACARA_ANALISA = [
  { value: '', label: 'Semua klien' },
  { value: 'belum', label: 'Belum ada acara selesai' },
  { value: '1', label: 'Minimal 1 acara' },
  { value: '2', label: 'Minimal 2 acara' },
  { value: '3', label: 'Minimal 3 acara' },
  { value: '5', label: 'Minimal 5 acara' },
  { value: '10', label: 'Minimal 10 acara' },
]
export const OPSI_OMSET_ANALISA = [
  { value: '', label: 'Semua omset' },
  { value: '1000000', label: 'Omset minimal Rp1 juta' },
  { value: '5000000', label: 'Omset minimal Rp5 juta' },
  { value: '10000000', label: 'Omset minimal Rp10 juta' },
  { value: '25000000', label: 'Omset minimal Rp25 juta' },
  { value: '50000000', label: 'Omset minimal Rp50 juta' },
  { value: '100000000', label: 'Omset minimal Rp100 juta' },
]
export const OPSI_TERAKHIR_ANALISA = [
  { value: '', label: 'Acara terakhir kapan saja' },
  { value: '90', label: 'Terakhir dalam 3 bulan' },
  { value: '180', label: 'Terakhir dalam 6 bulan' },
  { value: '365', label: 'Terakhir dalam 12 bulan' },
  { value: 'lama', label: 'Terakhir lebih dari 12 bulan lalu' },
]
export const OPSI_FREKUENSI_ANALISA = [
  { value: '', label: 'Semua frekuensi' },
  { value: 'sekali', label: 'Baru sekali acara' },
  { value: '1', label: 'Minimal 1× setahun' },
  { value: '2', label: 'Minimal 2× setahun' },
  { value: '4', label: 'Minimal 4× setahun' },
]

/** The potential groups in Analitik's order, for the filter. */
export const URUT_POTENSI_ANALISA: readonly KuadranMkt[] = ['kembangkan', 'jaga', 'hargai', 'rawat']
export const OPSI_POTENSI_ANALISA = [
  { value: '', label: 'Semua kelompok potensi', ket: '' },
  ...URUT_POTENSI_ANALISA.map(k => ({ value: k as string, label: `Potensi: ${KUADRAN_MKT[k].label}`, ket: KUADRAN_MKT[k].ket })),
]

/**
 * The rows that pass every filter, in the order given. `kuadran` = each client's potential group (client id →
 * group, from potensiSemuaMkt); without it the potential filter lets every row through.
 */
export function saringAnalisaMkt(rows: readonly BarisAnalisaMkt[], f: SaringAnalisaMkt, hari: string, kuadran?: ReadonlyMap<string, string>): BarisAnalisaMkt[] {
  const q = f.q.trim().toLowerCase()
  const minAcara = Number(f.acara) || 0
  const minOmset = Number(f.omset) || 0
  const minFrek = Number(f.frekuensi) || 0
  const hariTerakhir = Number(f.terakhir) || 0
  return rows.filter((r) => {
    const c = r.c
    if (q && !`${kodeKlienMkt(c)} ${c.nama} ${c.perusahaan || ''} ${c.pic || ''} ${c.hp || ''}`.toLowerCase().includes(q)) return false
    if (f.jenisKlien && (perusahaanMkt(c) ? 'perusahaan' : 'perorangan') !== f.jenisKlien) return false
    if (f.acara === 'belum' ? r.acara > 0 : r.acara < minAcara) return false
    if (r.nilai < minOmset) return false
    if (f.jenisAcara && !r.jenis.includes(f.jenisAcara)) return false
    if (f.terakhir) {
      if (!r.terakhir) return false
      const lalu = hariAntaraMkt(r.terakhir, hari)
      if (f.terakhir === 'lama' ? lalu <= 365 : lalu > hariTerakhir) return false
    }
    if (f.frekuensi === 'sekali' ? r.total !== 1 : minFrek && (r.perTahun ?? 0) < minFrek) return false
    if (f.pic && (f.pic === KOSONG_PIC_ANALISA ? !!c.mktPIC : c.mktPIC !== f.pic)) return false
    if (f.potensi && kuadran && kuadran.get(c.id) !== f.potensi) return false
    if (!cocokKemitraanMkt(c, f.kemitraan)) return false
    return true
  })
}

/** How many filters differ from where the page opens. */
export const jumlahSaringAnalisaMkt = (f: SaringAnalisaMkt) =>
  (Object.keys(SARING_ANALISA_AWAL) as (keyof SaringAnalisaMkt)[]).filter(k => f[k].trim() !== SARING_ANALISA_AWAL[k]).length

/** The event types held in the period, with how many clients held each, most first. */
export function opsiJenisAnalisaMkt(rows: readonly BarisAnalisaMkt[]): { value: string, label: string, klien: number }[] {
  const n = new Map<string, number>()
  for (const r of rows) for (const j of r.jenis) n.set(j, (n.get(j) ?? 0) + 1)
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'id')).map(([j, k]) => ({ value: j, label: `${j} (${k})`, klien: k }))
}

// ---------------------------------------------------------------- totals and words

export interface RingkasAnalisaMkt { klien: number, klienAcara: number, acara: number, nilai: number, rataKlien: number, rataAcara: number }

export function ringkasAnalisaMkt(rows: readonly BarisAnalisaMkt[]): RingkasAnalisaMkt {
  let acara = 0
  let nilai = 0
  let klienAcara = 0
  for (const r of rows) {
    acara += r.acara
    nilai += r.nilai
    if (r.acara) klienAcara++
  }
  return {
    klien: rows.length,
    klienAcara,
    acara,
    nilai,
    rataKlien: klienAcara ? Math.round(nilai / klienAcara) : 0,
    rataAcara: acara ? Math.round(nilai / acara) : 0,
  }
}

/** "2,5× setahun", "Baru sekali", or '' when nothing was held. */
export function teksFrekuensiMkt(r: Pick<BarisAnalisaMkt, 'perTahun' | 'total'>): string {
  if (r.perTahun !== null) return `${(Math.round(r.perTahun * 10) / 10).toLocaleString('id-ID')}× setahun`
  return r.total === 1 ? 'Baru sekali' : ''
}

/** The rows as an Excel sheet (header first), in the order shown. */
export function barisCsvAnalisaMkt(rows: readonly BarisAnalisaMkt[], namaUser: (id?: string) => string): unknown[][] {
  return [
    ['Kode Klien', 'Nama', 'Perusahaan', 'PIC Client', 'Marketing PIC', 'Acara Selesai', 'Omset', 'Rata-rata per Acara',
      'Jenis Acara', 'Acara Pertama', 'Acara Terakhir', 'Jenis Acara Terakhir', 'Total Acara Selama Ini', 'Frekuensi per Tahun', 'Akan Datang', 'Kerja Sama'],
    ...rows.map(r => [
      kodeKlienMkt(r.c), r.c.nama, perusahaanMkt(r.c), perusahaanMkt(r.c) ? orangMkt(r.c) : '', r.c.mktPIC ? namaUser(r.c.mktPIC) : '',
      r.acara, r.nilai, r.rata, r.jenis.join(', '), r.pertama, r.terakhir, r.jenisTerakhir, r.total,
      // Written "2,5": Excel in Indonesian reads a comma as the decimal point.
      r.perTahun === null ? '' : (Math.round(r.perTahun * 10) / 10).toLocaleString('id-ID'), r.akan, tulisKemitraanMkt(r.c.kemitraan),
    ]),
  ]
}
