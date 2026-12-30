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
cek('semua kursi ada', s.kursi.length === kursi2d.length && s.kursi.length === 383, String(s.kursi.length))
cek('semua meja ada', s.meja.length === 63, String(s.meja.length))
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
cek('U = sofa', ['U1', 'U2', 'U3'].every(l => jenis(l) === 'sofa-u'))
cek('BM = taplak hitam', ['BM 1', 'BM 7'].every(l => jenis(l) === 'bm'))
cek('31–35 = jati dengan bangku ungu', [31, 32, 33, 34, 35].every(n => jenis(String(n)) === 'jati-bangku'))
cek('EX 2 kursi = meja lipat, EX besar = meja panjang', jenis('EX 1') === 'lipat' && jenis('EX 14') === 'panjang')
cek('R5 dan 18 = jati, R2 dan 41 = jati bundar', jenis('R5') === 'jati' && jenis('18') === 'jati' && jenis('R2') === 'jati-bundar' && jenis('41') === 'jati-bundar')
const kursiMeja = label => s.kursi.filter(k => k.o.floor === '1' && k.o.meja === label)
cek('meja 5: sisi dinding = bangku panjang, sisi dalam = kursi', kursiMeja('5').filter(k => k.jenis === 'bangku-dinding').length === 3 && kursiMeja('5').filter(k => k.jenis === 'jati-lengan').length === 2)
cek('meja 31: dua bangku isi tiga, ujungnya ditandai', kursiMeja('31').length === 6 && kursiMeja('31').every(k => k.jenis === 'bangku-ungu') && kursiMeja('31').filter(k => k.ujung !== 0).length === 4)

// ── nothing of the plan inside the building's own parts ──────────────────────
const kena = []
for (const o of denah.filter(o => o.floor === '1' && o.kind !== 'area')) {
  for (const [nama, x0, y0, x1, y1] of R.HALANGAN) {
    if (o.x < x1 && o.x + o.w > x0 && o.y < y1 && o.y + o.h > y0) kena.push(`${o.label}@${nama}`)
  }
}
cek('tidak ada meja/kursi di dalam tangga, bar, atau tiang', !kena.length, kena.join(' '))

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
cek('jarak R3 ke bibir panggung sekitar 8 m', pt.jarak > 7 && pt.jarak < 10, String(pt.jarak))
cek('BM 1 di kiri panggung', ps.sisi < -10, String(ps.sisi))
cek('panggung lebih lebar dilihat dari tengah', pt.lebar > ps.lebar, `${pt.lebar} vs ${ps.lebar}`)

const diSamping = V.pandanganKursi(s.kursi.find(k => k.o.floor === '1' && k.o.label === '39'))
cek('kursi tepat di samping stage tidak ditulis sempit', diSamping.lebar > 30, String(diSamping.lebar))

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
const kiriman = G.pasangMejaReguler(denah, 'kelas-meja')
const jadi = kiriman.map((o, i) => ({ status: o.kind === 'seat' ? 'free' : undefined, ...o, id: o.id ?? `baru-${i}` }))
const baru2 = kiriman.filter(o => !o.id)
cek('26 meja, 104 kursi, 4 per meja', baru2.filter(o => o.kind === 'table').length === 26 && baru2.filter(o => o.kind === 'seat').length === 104
&& baru2.filter(o => o.kind === 'table').every(m => baru2.filter(o => o.meja === m.label).length === 4))
cek('nomor meja sama dengan Reservasi lantai 2', baru2.filter(o => o.kind === 'table').map(o => o.label).join() === '51,52,53,54,55,61,62,63,64,65,66,67,68,69,71,72,73,74,75,81,82,83,84,85,86,87')
cek('nomor kursi lanjut dari 83 dan tidak ada yang kembar', baru2.find(o => o.kind === 'seat').label === '84' && new Set(jadi.filter(o => o.kind === 'seat' && o.floor === '2').map(o => o.label)).size === 187)
cek('kursi lama tidak tersentuh', kursi2d.every((o) => {
  const k = kiriman.find(x => x.id === o.id)
  return k && k.label === o.label && k.x === o.x && k.y === o.y && k.class_id === o.class_id
}))
cek('yang dibuang hanya gambar kursi Reguler', denah.filter(o => !kiriman.some(x => x.id === o.id)).every(o => o.kind === 'area' && (o.shape === 'chair' || o.label === 'REGULER')) && denah.length - kiriman.filter(o => o.id).length === 148)
const lt2 = jadi.filter(o => o.floor === '2').map(o => ({ ...o, kunci: o.id }))
const tindih = [...E.bertumpuk(lt2)].map(k => lt2.find(o => o.kunci === k).label)
cek('meja Reguler tidak menindih apa pun di 2D', !tindih.length, tindih.join(' '))
const tanda2 = lt2.filter(o => o.kind === 'area' && o.shape === 'rect')
const nabrak = lt2.filter(o => o.class_id === 'kelas-meja').filter(o => tanda2.some(a => o.x < a.x + a.w && o.x + o.w > a.x && o.y < a.y + a.h && o.y + o.h > a.y)).map(o => `${o.meja || 'meja'} ${o.label}`)
cek('dan tidak menutup tangga, toilet, operator, atau void', !nabrak.length, nabrak.join(' '))
cek('2D tetap digambar apa adanya', D.rapatkanDenah(lt2) === lt2)
const s2 = P.susunDenah(jadi)
const lubangTangga = [[-150, 1830, 64, 2233], [3316, 1700, 3700, 2108]].map(([a, b, c, d]) => [R.keX(a) - 0.1, R.keZ(b) - 0.1, R.keX(c) + 0.1, R.keZ(d) + 0.1])
const jatuh = s2.kursi.filter(k => k.o.class_id === 'kelas-meja').filter(k => k.x < R.keX(R.GEDUNG.kiri) + 0.25 || k.x > R.keX(R.GEDUNG.kanan) - 0.25 || k.z > R.keZ(R.GEDUNG.belakang) - 0.25 || lubangTangga.some(([a, b, c, d]) => k.x > a - 0.25 && k.x < c + 0.25 && k.z > b - 0.25 && k.z < d + 0.25))
cek('di 3D tidak berdiri di lubang tangga atau di dinding', !jatuh.length, jatuh.map(k => `${k.o.meja}/${k.o.label}`).join(' '))
const jenis2 = l => s2.meja.find(m => m.o.label === l && m.o.floor === '2')
cek('perabot Reguler sesuai foto', [['53', 'kopi', 'sofa-ungu'], ['66', 'kecil', 'santai'], ['74', 'jati', 'bulat'], ['85', 'rangka', 'bangku-besi']].every(([l, m, k]) => jenis2(l).jenis === m && jenis2(l).kursi.every(x => x.jenis === k)))
cek('sekali saja: denah yang sudah punya meja Reguler tidak ditawari lagi', !G.bisaMejaReguler(jadi))
cek('total Regular tetap 200', G.sisaTanpaKursi({ total: 200, free: 171 }) + G.JUMLAH_KURSI_REGULER === 200)
cek('kuota tanpa kursi tidak pernah di bawah yang sudah dipesan', G.sisaTanpaKursi({ total: 200, free: 40 }) === 160)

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

console.log(`denah 3D: ${ok} OK, ${gagal} gagal`)
// ── perabot pilihan kru menang atas nama ──
const dipilih = (label, pilih) => P.susunDenah(denah.map(o => (o.kind === 'table' && o.floor === '1' && o.label === label ? { ...o, ...pilih } : o))).meja.find(m => m.o.floor === '1' && m.o.label === label)
const semuaKursi = (m, j) => m.kursi.length > 0 && m.kursi.every(k => k.jenis === j)
const m12 = dipilih('12', { jenis_meja: 'bm' })
cek('jenis meja dipilih: kursi ikut meja', m12.jenis === 'bm' && semuaKursi(m12, 'besi-kayu'))
cek('jenis kursi dipilih sendiri', semuaKursi(dipilih('12', { jenis_kursi: 'santai' }), 'santai') && dipilih('12', { jenis_kursi: 'santai' }).jenis === 'jati')
cek('pilihan kursi juga mengganti bangku dinding', semuaKursi(dipilih('5', { jenis_kursi: 'bulat' }), 'bulat'))
cek('kosong atau tak dikenal = dari nama', dipilih('12', { jenis_meja: '', jenis_kursi: 'x' }).jenis === 'jati' && semuaKursi(dipilih('12', { jenis_meja: '', jenis_kursi: 'x' }), 'jati-lengan'))

if (gagal) process.exit(1)
