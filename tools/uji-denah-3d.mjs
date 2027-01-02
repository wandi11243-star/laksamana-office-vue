/*
 * tools/uji-denah-3d.mjs — guard for the 3D ticket map (app/utils/event-3d).
 *
 *   node tools/uji-denah-3d.mjs      (Node 24+: imports the .ts directly)
 *
 * tools/data/denah-bawaan.json is the house plan of laksamana-api
 * (resources/ticketing/denah.json) in the shape GET seat-map answers with.
 * What fails SILENTLY here puts a guest on the wrong chair:
 *   - every seat of the 2D plan exists in 3D, where the plan has it;
 *   - a chair faces its table (or the stage), never the wall;
 *   - nothing of the plan stands inside the stairs, the bar or a column;
 *   - "cari kursi kosong" only ever answers with a seat that is really free.
 */
import { readFileSync } from 'node:fs'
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

const R = await import('../app/utils/event-3d/ruang.ts')
const P = await import('../app/utils/event-3d/perabot.ts')
const V = await import('../app/utils/event-3d/pandangan.ts')
const D = await import('../app/utils/event-denah.ts')
const G = await import('../app/utils/event-reguler.ts')
const T = await import('../app/utils/event-rombongan.ts')
const E = await import('../app/utils/event-editor.ts')

const denah = JSON.parse(readFileSync(new URL('./data/denah-bawaan.json', import.meta.url), 'utf8'))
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

// ── plan ↔ building ──────────────────────────────────────────────────────────
for (const [f, x, y] of [['1', 1850, 60], ['1', 120, 2130], ['2', 410, 50], ['2', 1567, 1439], ['2', 3000, 1700], ['2', 20, 1890]]) {
  const [X, Z] = R.petaTitik(f, x, y)
  const [a, b] = R.titikPeta(f, X, Z)
  cek(`bolak-balik lt${f} ${x},${y}`, dekat(a, x, 1e-6) && dekat(b, y, 1e-6), `${a},${b}`)
}
const tepi = (x, y) => R.petaTitik('2', x, y)
cek('tepi balkon kiri', dekat(tepi(574, 600)[0], (R.BALKON.kiri - R.PUSAT_X) / R.M))
cek('tepi balkon kanan', dekat(tepi(2616, 600)[0], (R.BALKON.kanan - R.PUSAT_X) / R.M))
cek('tepi balkon belakang', dekat(tepi(1500, 1333)[1], (R.BALKON.belakang - R.DEPAN_Y) / R.M))
cek('denah bawaan dikenali', R.cocokGedung(denah))
cek('denah lama tidak ditawarkan 3D', !R.cocokGedung(denah.map(o => ({ ...o, w: o.w * 0.4, h: o.h * 0.4, x: o.x * 0.4, y: o.y * 0.4 }))))
cek('tanpa panggung tidak ditawarkan', !R.cocokGedung(denah.filter(o => o.label !== 'STAGE')))

// ── every seat and table of the plan ─────────────────────────────────────────
const s = P.susunDenah(denah)
const kursi2d = denah.filter(o => o.kind === 'seat')
cek('semua kursi ada', s.kursi.length === kursi2d.length && s.kursi.length === 397, String(s.kursi.length))
cek('semua meja ada', s.meja.length === 66, String(s.meja.length))
cek('kursi tanpa nomor ikut digambar', s.lepas.length === 144, String(s.lepas.length))
const perId = new Map(s.kursi.map(k => [k.o.id, k]))
const geser = kursi2d.filter(o => o.floor === '1' && !R.RAPI[o.meja]).filter((o) => {
  const k = perId.get(o.id)
  return !dekat(k.x, (o.x + o.w / 2 - R.PUSAT_X) / R.M, 1e-6) || !dekat(k.z, (o.y + o.h / 2 - R.DEPAN_Y) / R.M, 1e-6)
})
cek('kursi lantai 1 tepat di tempat 2D-nya', !geser.length, geser.map(o => o.label).join(','))
cek('lantai 2 berdiri di balkon', s.kursi.filter(k => k.o.floor === '2').every(k => k.y === R.LANTAI_2))

const depan = k => [-Math.sin(k.arah), -Math.cos(k.arah)]
const salah = s.kursi.filter((k) => {
  const m = s.meja.find(t => t.o.floor === k.o.floor && t.o.label === k.o.meja)
  const [dx, dz] = m ? [m.x - k.x, m.z - k.z] : [(R.PUSAT_X - R.PUSAT_X) / R.M - k.x, 4.7 - k.z]
  const [fx, fz] = depan(k)
  return (dx * fx + dz * fz) / Math.hypot(dx, dz) < (m ? 0.3 : -0.05)
})
cek('kursi menghadap mejanya, kursi pagar menghadap panggung', !salah.length, salah.map(k => `${k.o.meja}/${k.o.label}`).join(' '))

const jenis = label => s.meja.find(m => m.o.floor === '1' && m.o.label === label)?.jenis
const mjl = l => s.meja.find(m => m.o.floor === '1' && m.o.label === l)
const mj9 = () => mjl('9')
cek('U = sofa', ['U1', 'U2', 'U3'].every(l => jenis(l) === 'sofa-u'))
cek('BM = taplak hitam', ['BM 1', 'BM 7'].every(l => jenis(l) === 'bm'))
cek('31–35 = jati dengan bangku ungu', [31, 32, 33, 34, 35].every(n => jenis(String(n)) === 'jati-bangku'))
cek('EX 2 kursi = meja lipat, EX besar = meja panjang', jenis('EX 1') === 'lipat' && jenis('EX 14') === 'panjang')
cek('R5 dan 18 = jati, R2 dan 41 = jati bundar', jenis('R5') === 'jati' && jenis('18') === 'jati' && jenis('R2') === 'jati-bundar' && jenis('41') === 'jati-bundar')
const kursiMeja = label => s.kursi.filter(k => k.o.floor === '1' && k.o.meja === label)
cek('meja 5: sisi dinding = bangku panjang, sisi dalam = kursi', kursiMeja('5').filter(k => k.jenis === 'bangku-dinding').length === 3 && kursiMeja('5').filter(k => k.jenis === 'jati-lengan').length === 2)
cek('meja 9: persegi lurus 92 cm, 4 kursi jati oval, satu di tiap sisi, tanpa bangku dinding', (() => {
  const m = mj9()
  return m.o.shape === 'rect' && m.o.w === 92 && m.o.h === 92 && m.jenis === 'jati' && m.putar === 0
    && kursiMeja('9').length === 4 && kursiMeja('9').every(k => k.jenis === 'jati-oval')
    && [[0, -1], [-1, 0], [1, 0], [0, 1]].every(([a, b]) => kursiMeja('9').some(k => Math.round((k.x - m.x) / 0.7) === a && Math.round((k.z - m.z) / 0.7) === b))
})())
cek('bangku dinding hanya di baris 1–8', ['1', '2', '3', '4', '5', '6', '7', '8'].every(l => kursiMeja(l).some(k => k.jenis === 'bangku-dinding'))
&& s.kursi.filter(k => k.jenis === 'bangku-dinding').every(k => /^[1-8]$/.test(k.o.meja)))
const bangku = P.rentangBangku(s.kursi)
cek('bangku dinding berhenti di meja 8, sebelum meja 9', !!bangku && bangku[1] < R.keX(mj9().o.x) && bangku[1] > R.keX(mjl('8').o.x + mjl('8').o.w), String(bangku))
cek('KC = meja kaca bundar 70 cm, 2 bangku bunga depan-belakang', ['KC 1', 'KC 2'].every((l) => {
  const m = mjl(l)
  return m.jenis === 'kaca' && m.o.shape === 'circle' && m.o.w === 70 && kursiMeja(l).length === 2
    && kursiMeja(l).every(k => k.jenis === 'bulat' && dekat(k.x, m.x, 0.05))
    && kursiMeja(l).some(k => k.z < m.z) && kursiMeja(l).some(k => k.z > m.z)
}))
// the owner's photos and own layout (31 Dec 2026): the two glass tables stand in a line in front of the steel door,
// KC 2 against the wall, KC 1 in front of it toward the hall, both beside the right stairs; it is that tight on site
cek('KC 2 tepat di depan pintu besi, mepet tembok, di samping tangga kanan', (() => {
  const m = mjl('KC 2').o
  const [cx, cy] = [m.x + m.w / 2, m.y + m.h / 2]
  return Math.abs(cx - R.PINTU_BESI) <= 53 && kursiMeja('KC 2').every(k => k.o.x + k.o.w < R.TANGGA_KANAN[0] && k.o.y + k.o.h < R.GEDUNG.dinding)
    && cy > R.GEDUNG.dinding - 250 && cy < R.GEDUNG.dinding
})())
cek('KC 1 segaris di depan KC 2, bangkunya tidak bertumpuk', (() => {
  const [a, b] = [mjl('KC 1'), mjl('KC 2')]
  const bawah = Math.max(...kursiMeja('KC 1').map(k => k.o.y + k.o.h))
  const atas = Math.min(...kursiMeja('KC 2').map(k => k.o.y))
  return dekat(a.x, b.x, 0.05) && a.z < b.z && bawah < atas && kursiMeja('KC 1').every(k => k.o.x + k.o.w < R.TANGGA_KANAN[0])
})())
cek('meja 9 di kanan meja 8, di kiri meja kaca', mj9().x > mjl('8').x && mj9().x < mjl('KC 2').x)
// the rows run from the left column to the entrance, as in the owner's photos (30 Dec 2026)
cek('baris 1, 11 dan 41 mulai di tiang kiri, ujung kanan di meja 9', ['1', '11', '41'].every(l => Math.min(...kursiMeja(l).map(k => k.o.x)) < 660) && kursiMeja('9').every(k => k.o.x + k.o.w < 2960))
cek('VIP 1–3 di dalam ruang kaca: jati, 6 kursi kuning', ['VIP 1', 'VIP 2', 'VIP 3'].every((l) => {
  const m = mjl(l)
  const [x, y] = [m.o.x + m.o.w / 2, m.o.y + m.o.h / 2]
  return R.diRuangKaca(x, y) && m.jenis === 'jati' && kursiMeja(l).length === 6 && kursiMeja(l).every(k => k.jenis === 'kuning' && R.diRuangKaca(k.o.x + 22, k.o.y + 22))
}))
// the right wall stands at the end of the right stairs, as the left wall at the left stairs (owner, 30 Dec 2026)
cek('dinding kanan di ujung tangga kanan, seperti tangga kiri', R.TANGGA_KANAN[2] === R.GEDUNG.kanan && R.TANGGA_KIRI[0] === R.GEDUNG.kiri && R.RUANG_KACA.kanan === R.GEDUNG.kanan)
cek('VIP 1–3 di tengah ruang kaca yang baru', ['VIP 1', 'VIP 2', 'VIP 3'].every(l => dekat(mjl(l).o.x + mjl(l).o.w / 2, (R.RUANG_KACA.kiri + R.RUANG_KACA.kanan) / 2, 1)))
cek('tidak ada meja atau kursi (Lantai 1 dan 2) di luar dinding kanan', [...s.meja, ...s.kursi].every(b => b.x < R.keX(R.GEDUNG.kanan)), String([...s.meja, ...s.kursi].filter(b => b.x >= R.keX(R.GEDUNG.kanan)).map(b => b.o.label)))
cek('VIP 4 tetap meja baris biasa', mjl('VIP 4').jenis === 'jati' && kursiMeja('VIP 4').every(k => k.jenis === 'jati-lengan'))
// the owner's red circle put it near 2960,1600; laid out again on the local plan (31 Dec 2026): 130 right, 20 back,
// then 246 forward with the back of the hall
cek('BM 7 keluar dari ruang kaca, di depan tangga kanan (tengah ~3090,1334)', (() => {
  const b = denah.filter(o => o.floor === '1' && (o.label === 'BM 7' || o.meja === 'BM 7'))
  const m = b.find(o => o.kind === 'table')
  return b.length === 7 && b.every(o => !R.diRuangKaca(o.x + o.w / 2, o.y + o.h / 2) && o.y > R.RUANG_KACA.belakang)
    && Math.hypot(m.x + m.w / 2 - 3090, m.y + m.h / 2 - 1334) < 40
})())
cek('baris 1–8 dan 11–19 berjarak sama: 2,80 m dan 2,65 m', ['1', '2', '3', '4', '5', '6', '7', '8'].every((l, i) => !i || dekat(mjl(l).x - mjl(String(i)).x, 2.8, 1e-6))
&& ['11', '12', '13', '14', '15', 'VIP 4', '17', '18', '19'].every((l, i, a) => !i || dekat(mjl(l).x - mjl(a[i - 1]).x, 2.65, 1e-6)))
// the owner's photos (31 Dec 2026): seen from table 19, table 9 stands straight ahead by the door, so row 11–19
// runs from the left column to table 9, table 19 flush with table 9 on the door side
cek('meja 19 segaris di depan meja 9, ujung sisi pintunya rata', (() => {
  const [a, b] = [mjl('19').o, mj9().o]
  return Math.abs(a.x + a.w - (b.x + b.w)) <= 2 && a.x < b.x && a.y + a.h < b.y
})())
// the owner counted the floor tiles (31 Dec 2026): 25 of 60 cm from the edge of the stage to the back wall
cek('dari tepi panggung sampai tembok belakang 15 m (25 ubin 60 cm)', R.GEDUNG.dinding - (R.PANGGUNG.y + R.PANGGUNG.h) === 1500)
// as the crew laid it out in Ubah denah (31 Dec 2026, evening): 31–35 one row whose middle is level with
// the back of U3, the white tables EX 1–7 one row in front of it
cek('barisan 31–35 sejajar, tengahnya segaris punggung U3; EX 1–7 satu baris di depannya', (() => {
  const u3 = mjl('U3')
  const baris = ['31', '32', '33', '34', '35'].map(mjl)
  const putih = ['EX 1', 'EX 2', 'EX 3', 'EX 4', 'EX 5', 'EX 6', 'EX 7'].map(mjl)
  return baris.every(m => dekat(m.z, baris[0].z, 1e-6) && Math.abs(m.z - (u3.z + R.SOFA_U.sisi)) < 0.1)
    && putih.every(m => dekat(m.z, putih[0].z, 1e-6) && m.z < baris[0].z)
})())
cek('meja putih EX seukuran meja lipat aslinya (±50 × 76 cm), rapat di depan 31–35', ['EX 1', 'EX 2', 'EX 3', 'EX 4', 'EX 5', 'EX 6', 'EX 7', 'EX 9', 'EX 10'].every(l => mjl(l).o.w === 50 && mjl(l).o.h === 76)
&& ['EX 1', 'EX 3', 'EX 5'].every(l => mjl(l).z < mjl('31').z) && mjl('31').o.y - (mjl('EX 1').o.y + mjl('EX 1').o.h) < 100 && mjl('EX 1').o.y - (R.PANGGUNG.y + R.PANGGUNG.h) <= 70)
cek('EX 8 menempel di papan belakang U3, bangkunya di kiri dan kanan', (() => {
  const [m, u3] = [mjl('EX 8'), mjl('U3')]
  const celah = m.z - m.d / 2 - (u3.z + R.SOFA_U.sisi)
  const k = kursiMeja('EX 8')
  return celah >= 0 && celah < 0.06 && k.length === 2 && k.some(x => x.x < m.x - m.w / 2) && k.some(x => x.x > m.x + m.w / 2)
})())
cek('EX 9 dan EX 10 di antara U3 dan bangku ungu meja 31, berbaris, bangkunya di sisi U3', (() => {
  const [u3, bangku] = [mjl('U3'), Math.min(...kursiMeja('31').map(k => k.x))]
  const [a, b] = [mjl('EX 9'), mjl('EX 10')]
  return dekat(a.x, b.x, 1e-6) && b.z > a.z && [a, b].every((m) => {
    const celah = bangku - 0.22 - (m.x + m.w / 2)
    return celah >= 0 && celah < 0.2 && Math.min(...kursiMeja(m.o.label).map(k => k.x)) - 0.22 > u3.x + u3.w / 2 && kursiMeja(m.o.label).every(k => k.x < m.x)
  })
})())
cek('denah yang dibuat sebelum aula diukur tidak dibuka di 3D sampai diperbarui', R.cocokGedung(denah)
&& !R.cocokGedung(denah.map(o => (o.floor === '1' && o.kind === 'seat' && o.y > 1500 ? { ...o, y: o.y + 246 } : o))))
cek('meja 31: dua bangku isi tiga, ujungnya ditandai', kursiMeja('31').length === 6 && kursiMeja('31').every(k => k.jenis === 'bangku-ungu') && kursiMeja('31').filter(k => k.ujung !== 0).length === 4)

// ── nothing of the plan inside the building's own parts ──────────────────────
const kena = []
for (const o of denah.filter(o => o.floor === '1' && o.kind !== 'area')) {
  for (const [nama, x0, y0, x1, y1] of R.HALANGAN) {
    if (o.x < x1 && o.x + o.w > x0 && o.y < y1 && o.y + o.h > y0) kena.push(`${o.label}@${nama}`)
  }
}
cek('tidak ada meja/kursi di dalam tangga, bar, atau tiang', !kena.length, kena.join(' '))
cek('tangga kanan segaris dinding kaca, menempel ke tembok belakang', R.TANGGA_KANAN[0] - R.RUANG_KACA.kiri > 15 && R.TANGGA_KANAN[0] - R.RUANG_KACA.kiri <= 30
&& R.TANGGA_KANAN[3] === R.GEDUNG.dinding)
cek('tidak ada tiang di samping tangga kanan', !R.TIANG.some(([x, y]) => Math.abs(x - R.TANGGA_KANAN[0]) < 60 && y > R.TANGGA_KANAN[1] && y < R.TANGGA_KANAN[3]))
cek('pintu besi di samping tangga kanan', R.PINTU_BESI + 53 < R.TANGGA_KANAN[0] && R.PINTU_BESI + 53 > R.TANGGA_KANAN[0] - 40)
const diLubang = s.kursi.filter(k => k.o.floor === '2').filter((k) => {
  const [x, y] = R.titikPeta('1', k.x, k.z)
  const [x0, y0, x1, y1] = R.LUBANG_TANGGA_KANAN
  return x + 22 > x0 && x - 22 < x1 && y + 22 > y0 && y - 22 < y1
})
cek('tidak ada kursi lantai 2 di atas lubang tangga kanan', !diLubang.length, diLubang.map(k => k.o.label).join(' '))

// ── the building, checked without a screen ───────────────────────────────────
const { buatGedung } = await import('../app/utils/event-3d/gedung.ts')
const { susunMeja } = await import('../app/utils/event-3d/model-meja.ts')
const { Tumpukan } = await import('../app/utils/event-3d/bangun.ts')
const { SPEAKER, kepalaLampu } = await import('../app/utils/event-3d/panggung.ts')
const { arahBeam } = await import('../app/utils/event-3d/lampu.ts')
const { CAT } = await import('../app/utils/event-3d/cat.ts')
cek('panggung sedikit di atas meja (0,76 m)', R.TINGGI_PANGGUNG > 0.8 && R.TINGGI_PANGGUNG <= 1)
const tp = R.HALANGAN.find(h => h[0] === 'tangga panggung')
cek('tangga panggung di sisi kanan, dekat dinding', tp[1] === R.PANGGUNG.x + R.PANGGUNG.w && (tp[2] + tp[4]) / 2 < R.PANGGUNG.y + R.PANGGUNG.h * 0.45)
cek('speaker gantung 5 kotak, lengkung akhirnya tetap 0,47 rad', SPEAKER.length === 5 && dekat(SPEAKER.at(-1), 0.47) && SPEAKER.every((a, i) => !i || a - SPEAKER[i - 1] >= (SPEAKER[i - 1] - (SPEAKER[i - 2] ?? 0)) - 1e-9))
// a colour or surface nobody defined only shows as a crash on screen
const isiBahan = readFileSync(new URL('../app/utils/event-3d/bahan.ts', import.meta.url), 'utf8')
const dikenal = new Set([...isiBahan.matchAll(/\b(?:std|nyala)\('([^']+)'/g)].map(m => m[1]))
const gedung3d = buatGedung(R.PANGGUNG)
const tumpuk = new Tumpukan()
for (const m of s.meja) susunMeja(tumpuk, m)
const dipakai = new Set([...Object.values(gedung3d).flatMap(g => [...g.keys()]), ...tumpuk.jadi().keys()])
cek('logo sponsor LA tidak ada di 3D', !dikenal.has('tanda-la') && !dipakai.has('tanda-la'))
cek('meja asli ruang kaca terpisah, bisa disembunyikan', gedung3d.perabotKaca.has('kuning') && !gedung3d.dasar.has('kuning'))
cek('semua bahan gedung dan meja ada', [...dipakai].every(n => dikenal.has(n)), [...dipakai].filter(n => !dikenal.has(n)).join(', '))
cek('nama cat tidak kembar dengan nama bahan', Object.keys(CAT).every(n => !dikenal.has(n)))
// the plan is read from above: no beam may lie over a seat, whatever the moment
const lampu = kepalaLampu(R.PANGGUNG)
const luar = []
for (let t = 0; t < 90; t += 0.37) {
  lampu.depan.forEach((_, i) => {
    const [x, z] = arahBeam(i, lampu.depan.length, t)
    if (x < R.keX(R.PANGGUNG.x) || x > R.keX(R.PANGGUNG.x + R.PANGGUNG.w) || z < 0 || z > R.keZ(R.PANGGUNG.y + R.PANGGUNG.h)) luar.push(`${i}@${t.toFixed(1)}`)
  })
}
cek('beam selalu jatuh di panggung, tidak menutup kursi', !luar.length, luar.slice(0, 5).join(' '))

// ── booths and BM tables, tidied for 3D ──────────────────────────────────────
const mj = l => s.meja.find(m => m.o.floor === '1' && m.o.label === l)
const sofa = ['U1', 'U2', 'U3'].map(mj)
cek('U1–U3 sama ukuran dan berjajar lurus', sofa.every(m => dekat(m.w, sofa[0].w) && dekat(m.d, sofa[0].d) && dekat(m.x, sofa[0].x)) && dekat(sofa[1].z - sofa[0].z, sofa[2].z - sofa[1].z))
cek('semua kursi sofa ada di dalam sofanya', sofa.every(m => m.kursi.every(k => k.x > m.x - R.SOFA_U.kiri && k.x < m.x + R.SOFA_U.kanan && Math.abs(k.z - m.z) < R.SOFA_U.sisi)) && sofa.map(m => m.kursi.length).join() === '7,8,9')
const tengahBm = ['BM 1', 'BM 2', 'BM 3'].map(l => mj(l).x)
const [barX, sofaX] = [R.keX(34), sofa[0].x - R.SOFA_U.kiri]
cek('BM 1–3 di tengah antara bar dan sofa', tengahBm.every(x => Math.abs(x - (barX + sofaX) / 2) < 0.1), tengahBm.join())
const kotakSofa = sofa.map(m => ['sofa', m.x - R.SOFA_U.kiri, m.z - R.SOFA_U.sisi, m.x + R.SOFA_U.kanan, m.z + R.SOFA_U.sisi])
const penghalang = R.HALANGAN.map(([n, a, b, c, d]) => [n, R.keX(a), R.keZ(b), R.keX(c), R.keZ(d)])
const kursi1 = s.kursi.filter(k => k.o.floor === '1')
const tabrak = [
  ...kursi1.filter(k => !k.o.meja.startsWith('U')).flatMap(k => [...penghalang, ...kotakSofa].filter(([, a, b, c, d]) => k.x > a - 0.2 && k.x < c + 0.2 && k.z > b - 0.2 && k.z < d + 0.2).map(p => `${k.o.label}@${p[0]}`)),
  ...kotakSofa.flatMap(([, a, b, c, d]) => penghalang.filter(p => a < p[3] && c > p[1] && b < p[4] && d > p[2]).map(p => `sofa@${p[0]}`)),
  ...kursi1.flatMap((k, i) => kursi1.slice(i + 1).filter(q => Math.hypot(k.x - q.x, k.z - q.z) < 0.42).map(q => `${k.o.label}~${q.o.label}`)),
]
cek('tidak ada yang bertabrakan sesudah dirapikan', !tabrak.length, tabrak.join(' '))
const pindahan = P.susunDenah(denah.map(o => (o.label === 'BM 2' || o.meja === 'BM 2' ? { ...o, x: o.x + 60 } : o))).meja.find(m => m.o.label === 'BM 2')
cek('meja yang digeser kru tetap di tempat gesernya', dekat(pindahan.x, R.keX(230)))

// ── the view from a seat ─────────────────────────────────────────────────────
const tengah = s.kursi.find(k => k.o.floor === '1' && k.o.meja === 'R3')
const samping = s.kursi.find(k => k.o.floor === '1' && k.o.meja === 'BM 1')
const pt = V.pandanganKursi(tengah)
const ps = V.pandanganKursi(samping)
cek('jarak R3 ke bibir panggung sekitar 7 m', pt.jarak > 6 && pt.jarak < 8, String(pt.jarak))
cek('BM 1 di kiri panggung', ps.sisi < -10, String(ps.sisi))
cek('panggung lebih lebar dilihat dari tengah', pt.lebar > ps.lebar, `${pt.lebar} vs ${ps.lebar}`)

const diSamping = V.pandanganKursi(s.kursi.find(k => k.o.floor === '1' && k.o.label === '39'))
cek('kursi tepat di samping stage tidak ditulis sempit', diSamping.lebar > 30, String(diSamping.lebar))
// the owner (31 Dec 2026): from the single seats at the rail of Lantai 2 the guest looks as if standing
const pagar = s.kursi.filter(k => k.o.floor === '2' && !k.o.meja)
cek('kursi satuan Lantai 2 (Regular+): mata setinggi orang berdiri', pagar.length === 83 && pagar.every(k => V.tinggiMata(k) >= V.TINGGI_MATA_BERDIRI) && V.TINGGI_MATA_BERDIRI > V.TINGGI_MATA + 0.3, String(pagar.length))
// the back rail faces the stage and sits farthest away: its view goes higher, over its counter and rail
const pagarBelakang = pagar.filter(k => k.arah === 0)
cek('kursi bar belakang Lantai 2 (menghadap stage) lebih tinggi lagi, bar samping tetap berdiri', pagarBelakang.length > 20 && pagarBelakang.every(k => V.tinggiMata(k) === V.TINGGI_MATA_BELAKANG) && V.TINGGI_MATA_BELAKANG > V.TINGGI_MATA_BERDIRI
&& pagar.filter(k => k.arah !== 0).every(k => V.tinggiMata(k) === V.TINGGI_MATA_BERDIRI), String(pagarBelakang.length))
// the house plan has no table seats on Lantai 2 (an event adds them): one stands in for 51-87
const dudukL1 = s.kursi.filter(k => k.o.floor === '1').every(k => V.tinggiMata(k) === V.TINGGI_MATA)
cek('kursi di meja Lantai 1 tetap setinggi orang duduk', dudukL1)
cek('kursi bernomor di meja Regular Lantai 2 (51–87, acara lama) melihat setinggi kursi bar belakang', ['51', '55', '61', '65', '69', '71', '75', '81', '87'].every(m => [0, Math.PI / 2].every(arah => V.tinggiMata({ o: { floor: '2', meja: m }, arah }) === V.TINGGI_MATA_BELAKANG)))

// ── finding a free seat ──────────────────────────────────────────────────────
const isi = (id, status) => ({ ...denah.find(o => o.id === id), status })
const penuh = s.kursi.map(k => ({ ...k, o: { ...k.o, status: 'paid' } }))
cek('habis: tidak ada kursi', V.kursiKosong(penuh, '1', '').length === 0 && V.kosongBerikut([], '') === null)
const satu = penuh.map(k => (k.o.floor === '2' && k.o.label === '42' ? { ...k, o: { ...k.o, status: 'free' } } : k))
cek('tinggal satu di lantai lain tetap ketemu', V.kosongBerikut(V.kursiKosong(satu, '1', ''), '')?.kursi.o.label === '42')
const semi = penuh.map((k, i) => (i % 50 ? { ...k, o: { ...k.o, status: ['locked', 'online', 'unpaid', 'partial', 'checked_in'][i % 5] } } : { ...k, o: { ...k.o, status: 'free' } }))
const daftar = V.kursiKosong(semi, '1', '')
cek('hanya yang benar-benar kosong', daftar.length === semi.filter(k => k.o.status === 'free').length && daftar.every(k => k.o.status === 'free'))
cek('lantai yang sedang dilihat didahulukan', daftar.findIndex(k => k.o.floor === '2') >= daftar.filter(k => k.o.floor === '1').length)
let kini = ''
const urut = new Set()
for (let i = 0; i < daftar.length; i++) {
  const n = V.kosongBerikut(daftar, kini)
  kini = n.kursi.o.id
  urut.add(kini)
}
cek('tekan lagi melewati semua kursi kosong lalu kembali ke awal', urut.size === daftar.length && V.kosongBerikut(daftar, kini).ke === 1)
cek('kursi yang tadi ditunjuk sudah dibeli: lanjut, tidak macet', V.kosongBerikut(daftar, 'sudah-hilang').ke === 1)
cek('mengikuti area', V.kursiKosong(s.kursi, '1', 'Sofa U').every(k => k.o.area === 'Sofa U') && V.kursiKosong(s.kursi, '1', 'Sofa U').length === 24)

// ── "Butuh berapa kursi?" ────────────────────────────────────────────────────
{
  const bebas = l => denah.filter(o => o.floor === l).map(o => (o.kind === 'seat' ? { ...o, status: 'free' } : o))
  const l1 = bebas('1')
  const empat = T.tempatRombongan(l1, 4)
  const muat = new Set([...new Set(l1.filter(o => o.kind === 'seat').map(o => o.meja))].filter(m => l1.filter(o => o.meja === m && o.kind === 'seat').length >= 4))
  cek('rombongan 4: semua meja yang muat, tidak lebih', empat.length === muat.size && empat.every(t => muat.has(t.kursi[0].meja)), `${empat.length} vs ${muat.size}`)
  cek('rombongan: jumlah kursinya pas, semeja, dan benar kosong', empat.every(t => new Set(t.kursi.map(k => k.id)).size === 4 && t.kursi.every(k => k.meja === t.kursi[0].meja && k.status === 'free')))
  cek('rombongan: terdekat ke stage lebih dulu', empat.every((t, i) => !i || t.jarak >= empat[i - 1].jarak) && !['1', '2', '9', 'BM 5'].includes(empat[0].kursi[0].meja), empat[0].nama)
  const pertama = empat[0].kursi[0]
  const terpakai = l1.map(o => (o.id === pertama.id ? { ...o, status: 'unpaid' } : o))
  const lagi = T.tempatRombongan(terpakai, l1.filter(o => o.kind === 'seat' && o.meja === pertama.meja).length)
  cek('meja yang sudah terisi satu tidak lagi dihitung penuh kosong', lagi.every(t => t.kursi[0].meja !== pertama.meja))
  const besar = T.tempatTerbesar(l1)
  cek('terlalu banyak orang: tidak ada tempat, yang terbesar disebut', T.tempatRombongan(l1, besar.kosong + 1).length === 0 && T.tempatRombongan(l1, besar.kosong).length > 0, JSON.stringify(besar))
  const l2 = bebas('2').filter(o => o.kind !== 'table' && !o.meja)
  const tiga = T.tempatRombongan(l2, 3)
  const rapat = t => t.kursi.every(k => t.kursi.some(l => l !== k && Math.hypot(k.x - l.x, k.y - l.y) <= k.w * 1.6))
  cek('kursi tanpa meja: tiga yang bersebelahan', tiga.length > 0 && tiga.every(rapat), tiga.map(t => t.nama).join('; '))
  cek('nol orang atau semua terisi: tidak ada saran', T.tempatRombongan(l1, 0).length === 0 && T.tempatRombongan(l1.map(o => ({ ...o, status: 'paid' })), 1).length === 0 && !T.tempatTerbesar(l1.map(o => ({ ...o, status: 'paid' }))))
  console.log('  contoh:', empat.slice(0, 5).map(t => `${t.nama} (${t.kosong.length})`).join(', '), '|', tiga.slice(0, 3).map(t => t.nama).join(', '), '|', JSON.stringify(besar))
}

// ── the "Penuh" filter, shared with 2D ───────────────────────────────────────
const saring = status => ({ q: '', kolom: 'semua', area: '', status })
cek('penuh = semua yang tidak kosong', ['unpaid', 'partial', 'paid', 'checked_in', 'locked', 'online'].every(x => D.cocokKursi(isi(kursi2d[0].id, x), saring('penuh'))) && !D.cocokKursi(isi(kursi2d[0].id, 'free'), saring('penuh')))
cek('saringan status biasa tidak berubah', D.cocokKursi(isi(kursi2d[0].id, 'paid'), saring('paid')) && !D.cocokKursi(isi(kursi2d[0].id, 'free'), saring('paid')))
cek('penuh dihitung sebagai saringan aktif', D.denahDisaring(saring('penuh')))

// ── Lantai 2 Regular as real tables ──────────────────────────────────────────
cek('denah bawaan bisa diberi meja Reguler', G.bisaMejaReguler(denah))
const kiriman = G.pasangMejaReguler(denah)
const tersimpan = kiriman.map((o, i) => ({ status: o.kind === 'seat' ? 'free' : undefined, ...o, id: o.id ?? `baru-${i}` }))
const hias = G.kursiHiasReguler(tersimpan)
const jadi = [...tersimpan, ...hias]
const baru2 = [...kiriman.filter(o => !o.id), ...hias]
const regulerSaja = o => G.mejaReguler(o) || o.id?.startsWith('hias-')
cek('26 meja, 86 kursi gambar: 2 di meja 61–69, 4 di meja lain', baru2.filter(o => o.kind === 'table').length === 26 && hias.length === 86 && G.JUMLAH_KURSI_REGULER === 86
&& baru2.filter(o => o.kind === 'table').every(m => baru2.filter(o => o.meja === m.label).length === (/^6\d$/.test(m.label) ? 2 : 4) && m.capacity === (/^6\d$/.test(m.label) ? 2 : 4)))
cek('nomor meja sama dengan Reservasi lantai 2', baru2.filter(o => o.kind === 'table').map(o => o.label).join() === '51,52,53,54,55,61,62,63,64,65,66,67,68,69,71,72,73,74,75,81,82,83,84,85,86,87')
cek('kursi Reguler tidak bernomor: yang dijual per kursi di Lantai 2 tetap 83', jadi.filter(o => o.kind === 'seat' && o.floor === '2').length === 83)
cek('kursi lama tidak tersentuh', kursi2d.every((o) => {
  const k = kiriman.find(x => x.id === o.id)
  return k && k.label === o.label && k.x === o.x && k.y === o.y && k.class_id === o.class_id
}))
cek('yang dibuang hanya gambar kursi Reguler', denah.filter(o => !kiriman.some(x => x.id === o.id)).every(o => o.kind === 'area' && (o.shape === 'chair' || o.label === 'REGULER')) && denah.length - kiriman.filter(o => o.id).length === 148)
// for the overlap check a drawn chair counts as a chair
const lt2 = jadi.filter(o => o.floor === '2').map(o => ({ ...o, kunci: o.id, ...(o.id.startsWith('hias-') ? { kind: 'seat', shape: 'circle' } : {}) }))
// Ubah denah, Shift+click (owner, 31 Dec 2026): tables picked together move as one, with their chairs
{
  const papan = denah.map(o => ({ ...o, kunci: o.id }))
  const kunci = l => papan.find(o => o.floor === '1' && o.kind === 'table' && o.label === l).kunci
  const ikut = papan.filter(o => o.floor === '1' && ((['41', 'R2'].includes(o.label) && o.kind === 'table') || ['41', 'R2'].includes(o.meja)))
  const awal = new Map(ikut.map(o => [o.kunci, [o.x, o.y]]))
  const kursi41 = papan.find(o => o.meja === '41')
  E.geserBersama(papan, [kunci('41'), kunci('R2'), kursi41.kunci], 100, -40)
  cek('Shift+klik: meja 41 dan R2 pindah bersama kursinya, kursi yang ikut dipilih tidak pindah dua kali', ikut.length === 10 && ikut.every(o => o.x === awal.get(o.kunci)[0] + 100 && o.y === awal.get(o.kunci)[1] - 40)
  && papan.filter(o => !awal.has(o.kunci)).every(o => denah.find(d => d.id === o.id).x === o.x))
  E.geserBersama(papan, [kunci('41'), kunci('R2')], -5000, 0)
  cek('Shift+klik: rombongan berhenti di tepi kiri denah, jaraknya tetap', Math.min(...ikut.map(o => o.x)) === 0 && ikut.every(o => o.x - ikut[0].x === awal.get(o.kunci)[0] - awal.get(ikut[0].kunci)[0]))
}
const tindih = [...E.bertumpuk(lt2)].map(k => lt2.find(o => o.kunci === k).label)
cek('meja Reguler tidak menindih apa pun di 2D', !tindih.length, tindih.join(' '))
const tanda2 = lt2.filter(o => o.kind === 'area' && o.shape === 'rect')
const nabrak = lt2.filter(regulerSaja).filter(o => tanda2.some(a => o.x < a.x + a.w && o.x + o.w > a.x && o.y < a.y + a.h && o.y + o.h > a.y)).map(o => `${o.meja || 'meja'} ${o.label}`)
cek('dan tidak menutup tangga, toilet, operator, atau void', !nabrak.length, nabrak.join(' '))
cek('2D tetap digambar apa adanya', D.rapatkanDenah(lt2) === lt2)
const s2 = P.susunDenah(jadi)
const lubangTangga = [[R.TANGGA_KIRI[0], R.TANGGA_KIRI[1], R.TANGGA_KIRI[2] + 4, R.TANGGA_KIRI[3] + 8], R.LUBANG_TANGGA_KANAN].map(([a, b, c, d]) => [R.keX(a) - 0.1, R.keZ(b) - 0.1, R.keX(c) + 0.1, R.keZ(d) + 0.1])
cek('kursi gambar tidak bisa dipilih di 3D', s2.kursi.every(k => k.o.kind === 'seat') && s2.lepas.length === 86)
const jatuh = s2.lepas.filter(k => k.x < R.keX(R.GEDUNG.kiri) + 0.25 || k.x > R.keX(R.GEDUNG.kanan) - 0.25 || k.z > R.keZ(R.GEDUNG.belakang) - 0.25 || lubangTangga.some(([a, b, c, d]) => k.x > a - 0.25 && k.x < c + 0.25 && k.z > b - 0.25 && k.z < d + 0.25))
cek('di 3D tidak berdiri di lubang tangga atau di dinding', !jatuh.length, jatuh.map(k => `${k.o.meja}/${k.o.label}`).join(' '))
// Lantai 2 after the owner's photos (30 Dec 2026)
const diLubang2 = (b, jarak) => lubangTangga.some(([a, c, d, e]) => b.x > a - jarak && b.x < d + jarak && b.z > c - jarak && b.z < e + jarak)
const meja2 = s2.meja.filter(m => m.o.floor === '2')
cek('Lantai 2: tidak ada meja di lubang tangga atau di luar tembok belakang', meja2.every(m => !diLubang2(m, 0.3) && m.z < R.keZ(R.GEDUNG.belakang) - 0.4), meja2.filter(m => diLubang2(m, 0.3) || m.z >= R.keZ(R.GEDUNG.belakang) - 0.4).map(m => m.o.label).join(' '))
const kursiMeja2 = l => s2.lepas.filter(k => k.o.floor === '2' && k.o.meja === l)
const meja2l = l => s2.meja.find(m => m.o.label === l && m.o.floor === '2')
const m87 = meja2l('87')
cek('meja 87 di belakang pagar tangga kanan, tidak menempel', m87.z - 0.5 > R.keZ(R.LUBANG_TANGGA_KANAN[3]) && kursiMeja2('87').every(k => k.z - 0.25 > R.keZ(R.LUBANG_TANGGA_KANAN[3]) + 0.05))
cek('meja 87 tidak menabrak meja 86', kursiMeja2('87').every(k => kursiMeja2('86').every(j => Math.hypot(k.x - j.x, k.z - j.z) > 0.6)))
const TANGGA_KIRI_Y1 = R.TANGGA_KIRI[3] + 8
const baris6 = ['61', '62', '63', '64', '65', '66', '67', '68', '69']
cek('meja 61–69 melebar ke samping, 1 kursi di ujung kiri dan 1 di ujung kanan', baris6.every((l) => {
  const m = meja2l(l)
  const k = kursiMeja2(l)
  return m.o.w > m.o.h && k.length === 2 && k.every(x => dekat(x.z, m.z, 0.01)) && k.some(x => x.x < m.x) && k.some(x => x.x > m.x)
}))
// as the crew left them in Ubah denah (30 Dec 2026, evening): 69, 61 and 62 behind the left stairs, 63–68 two a column
const belakangTangga = baris6.filter(l => meja2l(l).x < R.keX(R.TANGGA_KIRI[2]) + 0.5 && meja2l(l).z > R.keZ(TANGGA_KIRI_Y1))
cek('di belakang tangga kiri 3 meja (61, 62, 69)', belakangTangga.join() === '61,62,69', belakangTangga.join())
cek('63–68 dua meja per lajur, makin ke kanan', [['63', '64'], ['65', '66'], ['67', '68']].every(([a, b], i, l) => Math.abs(meja2l(a).x - meja2l(b).x) < 0.1 && meja2l(b).z > meja2l(a).z && (!i || meja2l(a).x - meja2l(l[i - 1][0]).x > 2)))
cek('61–69 di belakang tangga kiri dan di depan tembok belakang', baris6.every(l => kursiMeja2(l).every(k => k.z > R.keZ(TANGGA_KIRI_Y1) + 0.3 && k.z < R.keZ(R.GEDUNG.belakang) - 0.3)))
cek('di 2D meja 61–69 tidak bertumpuk', (() => {
  const m = baris6.map(l => baru2.find(o => o.kind === 'table' && o.label === l))
  return m.every((a, i) => m.every((b, j) => i === j || a.x >= b.x + b.w || b.x >= a.x + a.w || a.y >= b.y + b.h || b.y >= a.y + a.h))
})())
// 87 is as 86 (owner, 30 Dec 2026), in front of it (crew, Ubah denah 31 Dec 2026); 81–86 one row along the back wall
cek('meja 87 sama dengan meja 86, di depannya; 81–86 satu baris', (() => {
  const [a, b] = [meja2l('86'), meja2l('87')]
  return a.jenis === b.jenis && a.o.w === b.o.w && a.o.h === b.o.h && b.z < a.z && Math.abs(b.x - a.x) < 0.2 && kursiMeja2('87').length === 4 && kursiMeja2('87').every(k => k.jenis === kursiMeja2('86')[0].jenis)
    && ['81', '82', '83', '84', '85'].every(l => Math.abs(meja2l(l).z - a.z) < 0.1)
})())
cek('81–87 di depan tembok belakang dan sebelum tembok kanan', ['81', '82', '83', '84', '85', '86', '87'].every(l => kursiMeja2(l).every(k => k.x < R.keX(R.GEDUNG.kanan) - 0.2) && meja2l(l).z + meja2l(l).d / 2 < R.keZ(R.GEDUNG.belakang)))
// 81–86 pushed back to the wall by the crew (31 Dec 2026): the walkway came to ±2,75 m
cek('lorong di antara kursi bar belakang dan meja belakang ±1,5–3 m', (() => {
  const kb = s2.kursi.filter(k => k.o.floor === '2' && !k.o.meja && +k.o.label >= 24 && +k.o.label <= 60)
  const depan = Math.min(...['81', '82', '83', '84', '85', '86'].map(l => meja2l(l).z - meja2l(l).d / 2))
  const lorong = depan - (Math.max(...kb.map(k => k.z)) + 0.25)
  return lorong > 1.5 && lorong < 3
})())
cek('jalan di depan operator ±1,5–1,8 m dari sandaran kursi bar belakang', (() => {
  const kb = s2.kursi.filter(k => k.o.floor === '2' && !k.o.meja && +k.o.label >= 24 && +k.o.label <= 60)
  const lorong = R.keZ(R.OPERATOR_L2.depan) - (Math.max(...kb.map(k => k.z)) + 0.25)
  return lorong > 1.5 && lorong < 1.8 && R.GEDUNG.belakang - R.OPERATOR_L2.depan >= 240
})())
const bar2 = n => denah.find(o => o.floor === '2' && o.kind === 'seat' && o.label === String(n))
cek('kursi bar 61–83 satu baris rapat, 61 di tempat kursi 63 lama', bar2(61).y === 1138 && bar2(83).y === 50 && Array.from({ length: 23 }, (_, i) => bar2(61 + i)).every(o => o.x === 2721)
&& Array.from({ length: 22 }, (_, i) => bar2(61 + i).y - bar2(62 + i).y).every(d => d >= 47 && d <= 52))
cek('kursi bar terakhir tidak mepet tangga kanan', R.lurus(bar2(61).y + 44, [[49, 60], [1333, R.BALKON.belakang]], 0) < R.TANGGA_KANAN[1] - 50)
// Lantai 2's left floor is as wide as its right one (owner, 30 Dec 2026)
cek('lantai kiri Lantai 2 selebar dan simetris dengan lantai kanan', R.BALKON.kiri - R.GEDUNG.kiri === R.GEDUNG.kanan - R.BALKON.kanan)
cek('tiang Lantai 1 tetap di tempatnya (Lantai 1 tidak diubah), tidak kena meja dan kursi Lantai 1', R.TIANG.filter(([x]) => x < 1000).every(([x]) => x === 490)
&& R.TIANG.every(([x, y]) => [...s.kursi, ...s.meja].filter(b => b.o.floor === '1').every(b => Math.hypot(b.x - R.keX(x), b.z - R.keZ(y)) > 0.45 + ('d' in b ? Math.max(b.w, b.d) / 2 : 0))))
const kursiBar = n => s2.kursi.find(k => k.o.floor === '2' && !k.o.meja && k.o.label === String(n))
cek('kursi bar 24–60 lurus semua menghadap papan, di sepanjang papan belakang, jarak sama', (() => {
  const ks = Array.from({ length: 37 }, (_, i) => kursiBar(24 + i))
  const jarak = ks.slice(1).map((k, i) => k.x - ks[i].x)
  // the plan is kept in whole units (about 1 cm), so the gaps may differ by one
  return ks.every(k => k.arah === 0 && dekat(k.z, ks[0].z, 0.001)) && jarak.every(d => dekat(d, jarak[0], 0.02)) && jarak[0] > 0.6
    && ks[0].x - 0.25 > R.keX(R.BALKON.kiri) + 0.2 && ks[36].x + 0.25 < R.keX(R.BALKON.kanan) - 0.2
})())
cek('kursi 23 selajur dengan 22, menghadap papan kiri', dekat(kursiBar(23).x, kursiBar(22).x, 0.001) && kursiBar(23).arah === kursiBar(22).arah && kursiBar(23).z > kursiBar(22).z && kursiBar(23).z < R.keZ(R.BALKON.belakang) - 0.4)
cek('papan kanan berhenti di kursi 61, papan kiri di kursi 23, sama panjang', [61, 23].every(n => R.keZ(R.UJUNG_BAR_SAMPING) > kursiBar(n).z + 0.2 && R.keZ(R.UJUNG_BAR_SAMPING) < kursiBar(n).z + 0.6))
cek('kursi bar kiri 1–23 serapat dan secermin kursi kanan 61–83', Array.from({ length: 23 }, (_, i) => i + 1).every(n => dekat(kursiBar(n).z, kursiBar(84 - n).z, 0.001)))
const jenis2 = l => s2.meja.find(m => m.o.label === l && m.o.floor === '2')
cek('perabot Reguler sesuai foto', [['53', 'kopi', 'sofa-ungu'], ['66', 'kecil', 'santai'], ['74', 'jati', 'bulat'], ['85', 'rangka', 'bangku-besi']].every(([l, m, k]) => jenis2(l).jenis === m && kursiMeja2(l).every(x => x.jenis === k)))
cek('sekali saja: denah yang sudah punya meja Reguler tidak ditawari lagi', !G.bisaMejaReguler(jadi))
// plans of 30–31 Dec 2026 carry numbered seats at these tables
const bernomor = (status, nonaktif) => [...tersimpan.map(o => (nonaktif && G.mejaReguler(o) ? { ...o, nonaktif } : o)), ...hias.map((h, i) => ({ ...h, id: `n${i}`, kind: 'seat', label: `${84 + i}`, status, nonaktif }))]
cek('denah tanpa kursi bernomor tidak ditawari Gabungkan', !G.bisaGabungReguler(jadi) && !G.bisaGabungReguler(denah))
cek('kursi bernomor yang kosong atau nonaktif bisa digabung, yang dipesan tidak', G.bisaGabungReguler(bernomor('free')) && G.bisaGabungReguler(bernomor('locked', true)) && !G.bisaGabungReguler(bernomor('paid')) && !G.bisaGabungReguler(bernomor('locked')))
const gabung = G.gabungReguler(bernomor('locked', true))
cek('gabung: 86 kursi hilang, 26 meja tampil lagi, sisanya sama', gabung.length === tersimpan.length && gabung.filter(G.mejaReguler).every(o => o.nonaktif === false) && gabung.filter(G.mejaReguler).length === 26 && gabung.every((o, i) => o.id === tersimpan[i].id))
cek('gabung tidak menyentuh meja nonaktif lain', gabung.filter(o => !G.mejaReguler(o)).every(o => !('nonaktif' in o)))
cek('meja Reguler nonaktif tidak punya kursi gambar', !G.kursiHiasReguler(bernomor('locked', true)).length)

// ── camera: what a finger does ───────────────────────────────────────────────
const { PerspectiveCamera } = await import('three')
const K = await import('../app/utils/event-3d/kamera.ts')
/** just enough of an element for the listeners */
class Kanvas extends EventTarget {
  clientWidth = 800
  clientHeight = 600
  focus() {}
  getBoundingClientRect() {
    return { left: 0, top: 0, width: 800, height: 600 }
  }
}
function siapkan() {
  const el = new Kanvas()
  const k = new K.KendaliKamera(new PerspectiveCamera(40, 800 / 600, 0.1, 200))
  const hasil = { klik: 0, dua: 0 }
  k.saatKlik = () => hasil.klik++
  // the scene refuses a double tap whose two taps were on different things
  k.saatKlikDua = () => (hasil.tolak ? false : (hasil.dua++, true))
  k.pasang(el, el)
  k.pasangOrbit({ x: 0, y: 0, z: 11, jarak: 30, azimut: 0, polar: 0.7 })
  let jam = 1000
  const kirim = (type, id, x, y, lain = {}) => {
    const e = new Event(type, { cancelable: true })
    for (const [n, v] of Object.entries({ pointerId: id, clientX: x, clientY: y, pointerType: 'touch', button: 0, ...lain })) Object.defineProperty(e, n, { value: v })
    Object.defineProperty(e, 'timeStamp', { value: jam += 20 })
    el.dispatchEvent(e)
  }
  const diam = () => {
    for (let i = 0; i < 200; i++) k.perbarui(1 / 60)
  }
  return { k, hasil, kirim, diam, el }
}
const tunggu = ms => new Promise(r => setTimeout(r, ms))
{
  const { k, hasil, kirim, diam } = siapkan()
  kirim('pointerdown', 1, 400, 300)
  kirim('pointermove', 1, 460, 300)
  kirim('pointermove', 1, 520, 330)
  kirim('pointerup', 1, 520, 330)
  diam()
  const o = k.orbit
  cek('satu jari memutar, tidak menggeser', o.azimut !== 0 && o.polar !== 0.7 && o.x === 0 && o.z === 11, JSON.stringify(o))
  await tunggu(320)
  cek('menggeser jari bukan klik', hasil.klik === 0 && hasil.dua === 0)
}
{
  const { k, hasil, kirim, diam } = siapkan()
  kirim('pointerdown', 1, 300, 300)
  kirim('pointerdown', 2, 500, 300)
  for (let i = 1; i <= 10; i++) {
    kirim('pointermove', 1, 300 + i * 6, 300 + i * 4)
    kirim('pointermove', 2, 500 + i * 6, 300 + i * 4)
  }
  kirim('pointerup', 1, 360, 340)
  kirim('pointerup', 2, 560, 340)
  diam()
  const o = k.orbit
  cek('dua jari menggeser, tidak memutar', o.azimut === 0 && o.polar === 0.7 && o.x < -1 && o.z < 10.5, JSON.stringify(o))
  cek('dua jari sejajar tidak ikut zoom', Math.abs(o.jarak - 30) < 0.6, String(o.jarak))
  await tunggu(320)
  cek('gerakan dua jari bukan klik', hasil.klik === 0 && hasil.dua === 0)
}
{
  const { k, kirim, diam } = siapkan()
  kirim('pointerdown', 1, 380, 300)
  kirim('pointerdown', 2, 420, 300)
  for (let i = 1; i <= 10; i++) {
    kirim('pointermove', 1, 380 - i * 8, 300)
    kirim('pointermove', 2, 420 + i * 8, 300)
  }
  kirim('pointerup', 1, 300, 300)
  kirim('pointerup', 2, 500, 300)
  diam()
  cek('merenggangkan cubitan mendekatkan kamera', k.orbit.jarak < 10, String(k.orbit.jarak))
}
{
  const { hasil, kirim } = siapkan()
  kirim('pointerdown', 1, 400, 300)
  kirim('pointerup', 1, 402, 301)
  await tunggu(320)
  cek('ketuk sekali = satu klik', hasil.klik === 1 && hasil.dua === 0)
  hasil.klik = 0
  kirim('pointerdown', 1, 200, 200)
  kirim('pointerup', 1, 200, 200)
  cek('klik langsung terasa, tanpa menunggu klik kedua', hasil.klik === 1)
  await tunggu(400)
  kirim('pointerdown', 1, 400, 300)
  kirim('pointerup', 1, 400, 300)
  kirim('pointerdown', 1, 404, 302)
  kirim('pointerup', 1, 404, 302)
  await tunggu(320)
  cek('ketuk dua kali = klik lalu klik dua', hasil.klik === 2 && hasil.dua === 1, JSON.stringify(hasil))
  Object.assign(hasil, { klik: 0, dua: 0, tolak: true })
  for (const x of [100, 116, 132]) {
    kirim('pointerdown', 1, x, 100)
    kirim('pointerup', 1, x, 100)
  }
  cek('tiga kursi bersebelahan diklik cepat = tiga klik', hasil.klik === 3 && hasil.dua === 0, JSON.stringify(hasil))
}
{
  const { k, el, diam } = siapkan()
  const tekan = (type, code, target = el) => {
    const e = new Event(type, { cancelable: true, bubbles: true })
    Object.defineProperty(e, 'code', { value: code })
    if (target !== el) Object.defineProperty(e, 'target', { value: target })
    el.dispatchEvent(e)
  }
  tekan('keydown', 'KeyW')
  for (let i = 0; i < 20; i++) k.perbarui(1 / 60)
  tekan('keyup', 'KeyW')
  diam()
  cek('W maju ke arah panggung', k.orbit.z < 10 && k.orbit.x === 0, JSON.stringify(k.orbit))
  const z = k.orbit.z
  tekan('keydown', 'KeyS', { closest: () => true })
  for (let i = 0; i < 20; i++) k.perbarui(1 / 60)
  cek('mengetik S di kotak isian tidak menggerakkan kamera', k.orbit.z === z)
}
{
  const { k } = siapkan()
  let tiba = false
  k.keKursi({ x: 3, y: 1.2, z: 12, yaw: 0.2, pitch: 0, fov: 62 }, 1).then(() => (tiba = true))
  for (let i = 0; i < 70; i++) k.perbarui(1 / 60)
  await tunggu(0)
  // dive from straight above: the seat has to stay on screen until the camera is right over it
  const uk = siapkan().k
  uk.pasangOrbit({ x: 6, y: 0, z: 9, jarak: 30, azimut: 0, polar: 0.02 })
  void uk.keKursi({ x: 3, y: 1.2, z: 12, yaw: 0.4, pitch: 0, fov: 60 }, 1)
  let hilang = 0
  let miring = 0
  for (let i = 0; i < 58; i++) {
    uk.perbarui(1 / 60)
    uk.kamera.updateMatrixWorld()
    const v = uk.kamera.position.clone().set(3, 0.45, 12).project(uk.kamera)
    if (uk.kamera.position.y > 4 && (Math.abs(v.x) > 1 || Math.abs(v.y) > 1)) hilang++
    miring = Math.max(miring, Math.abs(uk.kamera.rotation.z))
  }
  cek('turun ke kursi: kursinya tetap di layar dan kamera tidak miring', hilang === 0 && miring < 1e-6, `${hilang} ${miring}`)
  cek('terbang sampai di kursi', tiba && k.mode === 'kursi' && Math.abs(k.kamera.position.x - 3) < 1e-6 && Math.abs(k.kamera.position.y - 1.2) < 1e-6)
  k.langsung = true
  await k.keOrbit({ x: 0, y: 0, z: 11, jarak: 30, azimut: 0, polar: 0.7 })
  cek('gerak dikurangi: langsung pindah', k.mode === 'jelajah' && !k.terbangSekarang)
}

{
  // the plan inside a long form: a plain scroll belongs to the page
  const { k, el, diam } = siapkan()
  const gulir = (deltaY, ctrlKey = false) => {
    const e = new Event('wheel', { cancelable: true })
    for (const [n, v] of Object.entries({ deltaY, deltaMode: 0, ctrlKey, metaKey: false, clientX: 400, clientY: 300 })) Object.defineProperty(e, n, { value: v })
    el.dispatchEvent(e)
    diam()
    return e.defaultPrevented
  }
  cek('scroll zoom seperti biasa kalau tidak diatur lain', gulir(-300) && k.orbit.jarak < 29, String(k.orbit.jarak))
  let ditahan = 0
  k.rodaBebas = false
  k.saatRodaDitahan = () => ditahan++
  const jarak = k.orbit.jarak
  cek('di dalam form: scroll biasa tetap menggulir halaman, dan orangnya diberi tahu', !gulir(-300) && k.orbit.jarak === jarak && ditahan === 1)
  cek('di dalam form: Ctrl + scroll zoom', gulir(-300, true) && k.orbit.jarak < jarak && ditahan === 1)
}

// ── perabot pilihan kru menang atas nama ──
const dipilih = (label, pilih) => P.susunDenah(denah.map(o => (o.kind === 'table' && o.floor === '1' && o.label === label ? { ...o, ...pilih } : o))).meja.find(m => m.o.floor === '1' && m.o.label === label)
const semuaKursi = (m, j) => m.kursi.length > 0 && m.kursi.every(k => k.jenis === j)
const m12 = dipilih('12', { jenis_meja: 'bm' })
cek('jenis meja dipilih: kursi ikut meja', m12.jenis === 'bm' && semuaKursi(m12, 'besi-kayu'))
cek('jenis kursi dipilih sendiri', semuaKursi(dipilih('12', { jenis_kursi: 'santai' }), 'santai') && dipilih('12', { jenis_kursi: 'santai' }).jenis === 'jati')
cek('pilihan kursi juga mengganti bangku dinding', semuaKursi(dipilih('5', { jenis_kursi: 'bulat' }), 'bulat'))
cek('kosong atau tak dikenal = dari nama', dipilih('12', { jenis_meja: '', jenis_kursi: 'x' }).jenis === 'jati' && semuaKursi(dipilih('12', { jenis_meja: '', jenis_kursi: 'x' }), 'jati-lengan'))

// the editor shows the real type of every table, never "automatic"
const meja1 = label => denah.find(o => o.kind === 'table' && o.floor === '1' && o.label === label)
const isiMeja = label => denah.filter(o => o.kind === 'seat' && o.floor === '1' && o.meja === label).length
const pEx2 = P.perabotMeja(meja1('EX 2'), isiMeja('EX 2'))
cek('EX 2 tertulis Meja lipat + Kursi bulat', pEx2.meja === 'lipat' && pEx2.kursi === 'bulat' && pEx2.mejaBawaan === 'lipat', JSON.stringify(pEx2))
const pU2 = P.perabotMeja(meja1('U2'), isiMeja('U2'))
cek('U2 tertulis Sofa U', pU2.meja === 'sofa-u' && pU2.kursi === 'sofa-u', JSON.stringify(pU2))
const pEx1 = P.perabotMeja({ ...meja1('EX 1'), jenis_meja: 'kopi' }, isiMeja('EX 1'))
cek('meja pilihan kru tertulis, bawaannya tetap dari nama', pEx1.meja === 'kopi' && pEx1.kursi === 'sofa-ungu' && pEx1.mejaBawaan === 'lipat' && pEx1.kursiBawaan === 'sofa-ungu')
cek('baris 1–8 tanpa pilihan: bangku dinding', P.perabotMeja(meja1('5'), isiMeja('5')).dinding && !P.perabotMeja({ ...meja1('5'), jenis_kursi: 'bulat' }, isiMeja('5')).dinding)

console.log(`denah 3D: ${ok} OK, ${gagal} gagal`)
if (gagal) process.exit(1)
