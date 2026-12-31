/*
 * tools/uji-denah-3d-reservasi.mjs — guard for the daily Reservasi plan in 3D
 * (app/utils/event-3d/denah-reservasi.ts).
 *
 *   node tools/uji-denah-3d-reservasi.mjs      (Node 24+: imports the .ts directly)
 *
 * The 2D plan is a sketch the crew may change per template or per date. What
 * fails SILENTLY here sends a guest to the wrong table:
 *   - every table of the plan is in the hall, with as many chairs as it seats;
 *   - left stays left and front stays front;
 *   - no table stands in a column, the stage, the stairs, a wall or another table;
 *   - a plan the crew changed keeps all of the above.
 */
import { register } from 'node:module'

register('data:text/javascript,' + encodeURIComponent(`
  import { pathToFileURL } from 'node:url'
  import path from 'node:path'
  export async function resolve(spec, ctx, next) {
    if (spec.startsWith('~/')) return next(pathToFileURL(path.resolve('app', spec.slice(2) + '.ts')).href, ctx)
    if ((spec.startsWith('./') || spec.startsWith('../')) && !path.extname(spec) && ctx.parentURL?.endsWith('.ts')) return next(spec + '.ts', ctx)
    return next(spec, ctx)
  }
`))

const V = await import('../app/utils/venue-layouts.ts')
const R = await import('../app/utils/event-3d/ruang.ts')
const S = await import('../app/utils/event-3d/denah-reservasi.ts')

let ok = 0
let gagal = 0
const cek = (nama, syarat, ket = '') => {
  if (syarat) ok++
  else {
    gagal++
    console.error(`GAGAL ${nama}${ket ? ` — ${ket}` : ''}`)
  }
}
const dekat = (a, b, e = 1e-6) => Math.abs(a - b) <= e
const salin = o => structuredClone(o)
/** Building units (cm) of a spot in the hall. */
const kePeta = p => [p.x * R.M + R.PUSAT_X, p.z * R.M + R.DEPAN_Y]

// ── what nothing may stand in: [name, x0, y0, x1, y1] in building units ───────
const DINDING_KACA = [
  ['dinding kaca', 3010, 40, 3020, R.RUANG_KACA.belakang],
  ['dinding kaca belakang', 3015, R.RUANG_KACA.belakang - 5, R.RUANG_KACA.kanan, R.RUANG_KACA.belakang + 5],
]
const TERLARANG = {
  1: [...R.HALANGAN, ['stage', R.PANGGUNG.x, 0, R.PANGGUNG.x + R.PANGGUNG.w, R.PANGGUNG.y + R.PANGGUNG.h], ...DINDING_KACA],
  2: [
    ['void', R.BALKON.kiri, 0, R.BALKON.kanan, R.BALKON.belakang],
    ['lubang tangga kiri', R.TANGGA_KIRI[0], R.TANGGA_KIRI[1], R.TANGGA_KIRI[2] + 4, R.TANGGA_KIRI[3] + 8], ['lubang tangga kanan', ...R.LUBANG_TANGGA_KANAN],
    ['operator', R.OPERATOR_L2.kiri, R.OPERATOR_L2.depan, R.OPERATOR_L2.kanan, R.GEDUNG.belakang],
  ],
}
const BATAS = { 1: [-150, 40, R.GEDUNG.kanan, R.GEDUNG.dinding], 2: [-150, 40, R.GEDUNG.kanan, R.GEDUNG.belakang] }

/** Everything wrong with one arrangement, as readable lines. */
function periksa(s, lt1, lt2) {
  const salah = { hilang: [], kursi: [], hadap: [], terlarang: [], luar: [], tabrak: [], urutan: [] }
  for (const [f, l] of [['1', lt1], ['2', lt2]]) {
    const di = s.meja.filter(m => m.o.floor === f)
    const perId = new Map(di.map(m => [m.o.label, m]))
    for (const t of l?.tables ?? []) {
      const m = perId.get(String(t.id))
      if (!m) {
        salah.hilang.push(t.id)
        continue
      }
      if (m.kursi.length !== V.capMax(t.cap)) salah.kursi.push(`${t.id}: ${m.kursi.length} dari ${t.cap}`)
    }
    const kotakMeja = (m) => {
      const [x, y] = kePeta(m)
      // a square turned 45° is wider across
      const k = m.putar ? 1.25 : 1
      const [w, d] = [m.w * R.M / 2 * k, m.d * R.M / 2 * k]
      return [x - w, y - d, x + w, y + d]
    }
    for (const m of di) {
      const kotak = kotakMeja(m)
      for (const k of m.kursi) {
        const [dx, dz] = [m.x - k.x, m.z - k.z]
        const lihat = (dx * -Math.sin(k.arah) + dz * -Math.cos(k.arah)) / Math.hypot(dx, dz)
        // a chair at the rail looks over it, at the counter right in front
        if (lihat < 0.3 && m.jenis !== 'bar') salah.hadap.push(`${m.o.label} ${lihat.toFixed(2)}`)
      }
      const titik = m.kursi.map((k) => {
        const [x, y] = kePeta(k)
        return [x - 20, y - 20, x + 20, y + 20]
      })
      // the counter along the rail is part of the building
      const badan = m.jenis === 'bar' ? titik : [kotak, ...titik]
      for (const [a, b, c, d] of badan) {
        for (const [nama, x0, y0, x1, y1] of TERLARANG[f]) if (a < x1 - 1 && c > x0 + 1 && b < y1 - 1 && d > y0 + 1) salah.terlarang.push(`${m.o.label}@${nama}`)
        const [x0, y0, x1, y1] = BATAS[f]
        if (a < x0 || b < y0 || c > x1 || d > y1) salah.luar.push(m.o.label)
      }
    }
    for (const [i, m] of di.entries()) {
      for (const n of di.slice(i + 1)) {
        const rapat = m.kursi.some(k => n.kursi.some(q => Math.hypot(k.x - q.x, k.z - q.z) < 0.42))
        const [a, b] = [kotakMeja(m), kotakMeja(n)]
        const masuk = (k, [x0, y0, x1, y1]) => {
          const [x, y] = kePeta(k)
          return x > x0 - 5 && x < x1 + 5 && y > y0 - 5 && y < y1 + 5
        }
        const tindih = a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]
        if (rapat || tindih || m.kursi.some(k => masuk(k, b)) || n.kursi.some(k => masuk(k, a))) salah.tabrak.push(`${m.o.label}x${n.o.label}`)
      }
    }
    // tables next to each other on the plan stay in that order in the hall
    const t2 = (l?.tables ?? []).map(t => ({ id: String(t.id), x: Number(t.x) + Number(t.w) / 2, y: Number(t.y) + Number(t.h) / 2, w: Number(t.w), h: Number(t.h) })).filter(t => perId.has(t.id))
    for (const a of t2) {
      for (const b of t2) {
        const [p, q] = [perId.get(a.id), perId.get(b.id)]
        if (Math.abs(a.y - b.y) < Math.min(a.h, b.h) / 2 && b.x - a.x > (a.w + b.w) / 2 && q.x <= p.x) salah.urutan.push(`${a.id}→${b.id}`)
        if (Math.abs(a.x - b.x) < Math.min(a.w, b.w) / 2 && b.y - a.y > (a.h + b.h) / 2 && q.z <= p.z) salah.urutan.push(`${a.id}↓${b.id}`)
      }
    }
  }
  return salah
}
function cekDenah(nama, lt1, lt2) {
  const s = S.susunReservasi(lt1, lt2)
  const salah = periksa(s, lt1, lt2)
  const kata = {
    hilang: 'semua meja ada', kursi: 'jumlah kursi = kapasitas', hadap: 'kursi menghadap mejanya', terlarang: 'tidak di dalam tiang, stage, tangga, atau dinding kaca',
    luar: 'tidak keluar gedung', tabrak: 'tidak ada yang bertabrakan', urutan: 'urutan kiri–kanan dan depan–belakang sama dengan 2D',
  }
  for (const [k, isi] of Object.entries(salah)) cek(`${nama}: ${kata[k]}`, !isi.length, [...new Set(isi)].slice(0, 12).join(', '))
  return s
}

// ── the plans the venue ships with, and the one on the dev server ────────────
const { weekday, weekend, lantai2, lantai2_weekend: lantai2Weekend } = V.VENUE_LAYOUTS
const hariKerja = cekDenah('Weekday', weekday, lantai2)
const akhirPekan = cekDenah('Weekend', weekend, lantai2Weekend)
const dev = salin(weekday)
for (const [id, x, y] of [['34', 892, 355], ['35', 1040, 348], ['9', 1360, 985]]) Object.assign(dev.tables.find(t => t.id === id), { x, y })
cekDenah('Weekday yang digeser kru', dev, lantai2)

const mj = (s, f, id) => s.meja.find(m => m.o.floor === f && m.o.label === id)
const pusat = (s, f, id) => kePeta(mj(s, f, id))

// ── things that belong to one spot of the building ───────────────────────────
for (const [nama, s] of [['Weekday', hariKerja], ['Weekend', akhirPekan]]) {
  cek(`${nama}: U1–U3 di sofanya`, [['U1', 177], ['U2', 445], ['U3', 713]].every(([id, y]) => dekat(pusat(s, '1', id)[0], 670, 0.5) && dekat(pusat(s, '1', id)[1], y, 0.5) && mj(s, '1', id).jenis === 'sofa-u'))
  cek(`${nama}: VIP 1–4 di ruang kaca, masing-masing 6 kursi kuning`, [1, 2, 3, 4].every((n) => {
    const [x, y] = pusat(s, '1', `VIP ${n}`)
    const m = mj(s, '1', `VIP ${n}`)
    return x > R.RUANG_KACA.kiri && x < R.RUANG_KACA.kanan && y < R.RUANG_KACA.belakang && m.kursi.length === 6 && m.kursi.every(k => k.jenis === 'kuning')
  }))
  cek(`${nama}: baris 1–9 di bangku dinding`, Array.from({ length: 9 }, (_, i) => mj(s, '1', `${i + 1}`)).every(m => dekat(kePeta(m)[1], 1884, 0.5) && m.kursi.filter(k => k.jenis === 'bangku-dinding').length === 3 && m.kursi.filter(k => k.jenis === 'jati-lengan').length === 2))
  cek(`${nama}: M1–M40 di pagar balkon, menghadap ke bawah`, s.meja.filter(m => /^M\d/.test(m.o.label)).length === 37 && s.meja.filter(m => /^M\d/.test(m.o.label)).every(m => m.jenis === 'bar' && m.kursi.length === 2 && m.kursi.every((k) => {
    const [x, y] = kePeta(k)
    const kiri = dekat(x, R.BALKON.kiri - 105, 1) && dekat(-Math.sin(k.arah), 1, 1e-6)
    const kanan = dekat(x, 3120, 1) && dekat(-Math.sin(k.arah), -1, 1e-6)
    return kiri || kanan || (dekat(y, 1859, 1) && dekat(k.arah, 0))
  })))
  cek(`${nama}: lantai 2 berdiri di balkon`, s.kursi.every(k => k.y === (k.o.floor === '2' ? R.LANTAI_2 : 0)))
}
cek('perabot sesuai foto', [['1', 'R1', 'jati', 'jati-lengan'], ['1', 'R2', 'jati-bundar', 'jati-oval'], ['1', '33', 'jati-bangku', 'bangku-ungu'], ['2', '53', 'kopi', 'sofa-ungu'], ['2', '66', 'kecil', 'santai'], ['2', '74', 'jati', 'bulat'], ['2', '85', 'rangka', 'bangku-besi']]
  .every(([f, id, meja, kursi]) => mj(hariKerja, f, id).jenis === meja && mj(hariKerja, f, id).kursi.some(k => k.jenis === kursi)) && mj(akhirPekan, '1', 'EXT 1').jenis === 'lipat')
cek('42 miring di Weekday, lurus di Weekend', mj(hariKerja, '1', '42').putar > 0 && mj(akhirPekan, '1', '42').putar === 0)
cek('EXT 5 dan EXT 9 melintang seperti di 2D, EXT 1 membujur', mj(akhirPekan, '1', 'EXT 5').w > mj(akhirPekan, '1', 'EXT 5').d && mj(akhirPekan, '1', 'EXT 9').w > mj(akhirPekan, '1', 'EXT 9').d && mj(akhirPekan, '1', 'EXT 1').w < mj(akhirPekan, '1', 'EXT 1').d)
cek('meja di samping stage tetap di sampingnya', pusat(hariKerja, '1', '22')[0] < R.PANGGUNG.x && pusat(hariKerja, '1', '41')[0] > R.PANGGUNG.x + R.PANGGUNG.w)

// ── the DJ table of the weekend ──────────────────────────────────────────────
const dj = s => s.meja.find(m => m.jenis === 'dj')
cek('MEJA DJ digambar di depan stage, bukan meja yang bisa dipilih', dj(akhirPekan) && !dj(akhirPekan).kursi.length && kePeta(dj(akhirPekan))[1] > 530 && !dj(hariKerja))
const tanpaDj = salin(weekend)
tanpaDj.fixed.find(f => f.t === 'dj').hidden = true
cek('MEJA DJ yang dimatikan tidak digambar', !dj(S.susunReservasi(tanpaDj, null)))

// ── a plan the crew changed ──────────────────────────────────────────────────
const teks = salin(weekday)
for (const t of teks.tables) Object.assign(t, { x: String(t.x), y: String(t.y), w: String(t.w), h: String(t.h) })
for (const f of teks.fixed) Object.assign(f, { x: String(f.x), y: String(f.y), w: String(f.w), h: String(f.h) })
const dariTeks = S.susunReservasi(teks, null)
cek('koordinat tersimpan sebagai teks: letaknya sama', weekday.tables.every(t => dekat(mj(dariTeks, '1', t.id).x, mj(hariKerja, '1', t.id).x) && dekat(mj(dariTeks, '1', t.id).z, mj(hariKerja, '1', t.id).z)))

const digeser = salin(weekday)
digeser.tables.find(t => t.id === 'R6').x += 100
const s2 = S.susunReservasi(digeser, null)
cek('meja yang digeser ke kanan ikut ke kanan, yang lain diam', pusat(s2, '1', 'R6')[0] - pusat(hariKerja, '1', 'R6')[0] > 120 && dekat(pusat(s2, '1', 'R1')[0], pusat(hariKerja, '1', 'R1')[0]))
const sofaPindah = salin(weekday)
Object.assign(sofaPindah.tables.find(t => t.id === 'U1'), { x: 1000, y: 500 })
cek('sofa yang dipindah kru tidak dipaksa pulang', pusat(S.susunReservasi(sofaPindah, null), '1', 'U1')[0] > 1500)
const pagarPindah = salin(lantai2)
Object.assign(pagarPindah.tables.find(t => t.id === 'M5'), { x: 640, y: 780 })
const m5 = mj(S.susunReservasi(null, pagarPindah), '2', 'M5')
cek('meja M yang dipindah dari pagar jadi meja biasa', m5.jenis !== 'bar' && m5.kursi.length === 2)

const tambahan = salin(weekday)
tambahan.tables.push({ id: '99', x: 900, y: 500, w: 80, h: 80, cap: '4', zone: 'green' }, { id: 'Baru', x: 60, y: 560, w: 200, h: 80, cap: '14', zone: 'wood' }, { id: 'Kosong', x: 1300, y: 560, w: 60, h: 60, cap: '', zone: 'blue' })
const st = S.susunReservasi(tambahan, null)
cek('meja dengan nama baru: bentuk dari zonanya, kursi sesuai kapasitasnya', mj(st, '1', '99').jenis === 'jati-bundar' && mj(st, '1', '99').kursi.length === 4 && mj(st, '1', 'Baru').kursi.length === 14)
cek('meja tanpa kapasitas tetap ada dan bisa ditekan', mj(st, '1', 'Kosong')?.kursi.length > 0)
cek('meja baru tidak menabrak yang lain', !periksa(st, tambahan, null).tabrak.length && !periksa(st, tambahan, null).terlarang.length, periksa(st, tambahan, null).tabrak.concat(periksa(st, tambahan, null).terlarang).join(', '))

cek('tanpa denah: kosong, tidak rusak', S.susunReservasi(null, null).meja.length === 0 && S.susunReservasi({ name: 'x' }, { name: 'y', tables: [] }).kursi.length === 0)

/** The same "random" on every machine. */
let benih = 7
const acak = () => ((benih = (benih * 16807) % 2147483647) / 2147483647)
const rusak = []
for (let i = 0; i < 60; i++) {
  const [l1, l2] = [salin(i % 2 ? weekend : weekday), salin(lantai2)]
  for (const l of [l1, l2]) for (const t of l.tables) if (acak() < 0.25) Object.assign(t, { x: Math.round(acak() * (1600 - t.w)), y: Math.round(acak() * (1160 - t.h)) })
  const p = periksa(S.susunReservasi(l1, l2), l1, l2)
  // on a plan full of overlaps some tables may end up touching; none may vanish or stand in the building
  if (p.hilang.length || p.kursi.length || p.terlarang.length || p.luar.length) rusak.push(`#${i} ${[...p.hilang, ...p.kursi, ...new Set(p.terlarang), ...new Set(p.luar)].slice(0, 4).join(' ')}`)
}
cek('60 denah acak: tidak ada meja hilang, di dalam bangunan, atau di luar gedung', !rusak.length, rusak.slice(0, 6).join(' | '))

// ── when the hall has to be built anew ───────────────────────────────────────
const tapak = S.tapakReservasi(weekday, lantai2)
cek('disimpan ulang tanpa perubahan: tidak dibangun ulang', S.tapakReservasi({ ...weekday, _editAt: 1, _editBy: 'x', name: 'Lain' }, lantai2) === tapak)
cek('meja digeser atau kapasitas diubah: dibangun ulang', S.tapakReservasi(dev, lantai2) !== tapak && S.tapakReservasi({ ...weekday, tables: weekday.tables.map(t => (t.id === '11' ? { ...t, cap: '6' } : t)) }, lantai2) !== tapak)
cek('MEJA DJ dimatikan: dibangun ulang', S.tapakReservasi(tanpaDj, null) !== S.tapakReservasi(weekend, null))

// ── "View": the chair that looks at the stage ────────────────────────────────
const stage = { x: 0, z: 2.3 }
const arahStage = (k) => {
  const [dx, dz] = [stage.x - k.x, stage.z - k.z]
  return (dx * -Math.sin(k.arah) + dz * -Math.cos(k.arah)) / Math.hypot(dx, dz)
}
const kurang = hariKerja.meja.filter(m => m.kursi.length).filter((m) => {
  const v = S.kursiView(m)
  return !m.kursi.includes(v) || arahStage(v) < Math.max(...m.kursi.map(arahStage)) - 0.1
})
cek('View memakai kursi yang paling menghadap stage', !kurang.length, kurang.map(m => m.o.label).join(', '))
cek('View meja panjang dari tengah, bukan dari ujung', Math.abs(S.kursiView(mj(hariKerja, '1', 'R3')).x - mj(hariKerja, '1', 'R3').x) < 0.3)

// ── the models, checked without a screen: an unknown surface only shows as a crash ──
const { readFileSync } = await import('node:fs')
const { buatGedung } = await import('../app/utils/event-3d/gedung.ts')
const { susunMeja } = await import('../app/utils/event-3d/model-meja.ts')
const { kunciModel, modelKursi } = await import('../app/utils/event-3d/model-kursi.ts')
const { Tumpukan } = await import('../app/utils/event-3d/bangun.ts')
const isiBahan = readFileSync(new URL('../app/utils/event-3d/bahan.ts', import.meta.url), 'utf8')
const dikenal = new Set([...isiBahan.matchAll(/\b(?:std|nyala)\('([^']+)'/g)].map(m => m[1]))
const tumpuk = new Tumpukan()
for (const s of [hariKerja, akhirPekan, st]) for (const m of s.meja) susunMeja(tumpuk, m)
const bahanMeja = [...tumpuk.jadi().keys()]
cek('semua bahan meja ada', bahanMeja.every(n => dikenal.has(n)), bahanMeja.filter(n => !dikenal.has(n)).join(', '))
const kunciKursi = [...new Set([...hariKerja.kursi, ...akhirPekan.kursi, ...st.kursi].map(kunciModel))]
cek('semua jenis kursi punya bentuk yang bisa diwarnai statusnya', kunciKursi.every(k => modelKursi(k).some(b => b.status)), kunciKursi.join(', '))
const pagarSaja = new Tumpukan()
susunMeja(pagarSaja, mj(hariKerja, '2', 'M1'))
cek('meja pagar tidak digambar dua kali: sudah bagian gedung', pagarSaja.jadi().size === 0)
cek('meja asli ruang kaca terpisah dari gedung, bisa dikosongkan', buatGedung(R.PANGGUNG).perabotKaca.has('kuning') && !buatGedung(R.PANGGUNG).dasar.has('kuning'))

console.log(`denah 3D Reservasi: ${ok} OK, ${gagal} gagal`)
if (gagal) process.exit(1)
