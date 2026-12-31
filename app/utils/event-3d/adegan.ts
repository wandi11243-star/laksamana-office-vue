// The 3D plan on screen: the hall, the furniture, the colours of every seat,
// and what the pointer is on. It knows no booking rules: it reports clicks and
// paints what it is told. Seats are sold one by one (EventDenah3D.vue), or a
// chair answers for its whole table (`perMeja`, ReservasiDenah3D.vue).
//
// Drawn only when something changed, so an open plan costs nothing while idle.
import type { BufferGeometry, Material, Object3D } from 'three'
import {
  CircleGeometry, Color, ConeGeometry, CylinderGeometry, DynamicDrawUsage, Group, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, NeutralToneMapping, PCFSoftShadowMap, PerspectiveCamera, Raycaster, RingGeometry, Scene, ShapeGeometry, Vector2, Vector3, WebGLRenderer, BoxGeometry, DoubleSide,
} from 'three'
import type { ObjekDenah, StatusKursi } from '~/utils/event-denah'
import { STATUS_KURSI, kunciMeja, ringkasMeja } from '~/utils/event-denah'
import { mejaReguler } from '~/utils/event-reguler'
import type { KumpulanBahan } from './bahan'
import { buangBahan, buatBahan, buatBahanKursi, lingkarPijar, warnaToken } from './bahan'
import { Tumpukan, persegiBulat } from './bangun'
import type { Bagian } from './bangun'
import { Cahaya } from './cahaya'
import { bangkuDinding, bohlam, buatGedung } from './gedung'
import type { Orbit, Sensitivitas } from './kamera'
import { JEDA_KLIK_DUA, KendaliKamera, posOrbit } from './kamera'
import { PlatMeja, TandaKursi } from './label'
import { LampuPanggung, pijarTitik } from './lampu'
import type { BagianKursi } from './model-kursi'
import { kunciModel, modelKursi } from './model-kursi'
import { susunMeja } from './model-meja'
import type { Kotak } from './panggung'
import { kepalaLampu } from './panggung'
import { TITIK_PANDANG, tinggiMata } from './pandangan'
import type { JenisKursi, KursiRuang, MejaRuang, Susunan } from './perabot'
import { rentangBangku, susunDenah } from './perabot'
import { GEDUNG, PANGGUNG, diRuangKaca, keX, keZ, panggungDenah, tinggiLantai } from './ruang'

/** How a whole table looks (`perMeja`): its chairs, the band around it and its plate follow. */
export interface RupaMeja {
  /** a token of main.css; '' = free, so white */
  warna: string
  /** dark letters on that colour */
  gelap: boolean
  /** second line of the plate */
  teks: string
  terpilih: boolean
}
/** What the seats should look like right now. */
export interface Tampilan {
  dipilih: Set<string>
  /** seats (or tables, `perMeja`) that match the search or filter; null = nothing is filtered */
  cocok: Set<string> | null
  /** one colour for every matching seat (a token of main.css); '' = each keeps its status */
  sorot: string
  /** extra chairs per table (kunciMeja) */
  ekstra: Map<string, number>
  /** `perMeja`: the look of every table that can be picked, by the id of its plan object */
  meja?: Map<string, RupaMeja>
}
export interface Tunjuk { x: number, y: number, kursi?: KursiRuang, meja?: MejaRuang }
export interface OpsiAdegan {
  logo: HTMLImageElement | null
  kurangiGerak: boolean
  /** whole tables are picked, not seats: chairs carry no number, and a click on one is a click on its table */
  perMeja?: boolean
  /** the plan brings its own tables for the glass room */
  ruangKacaKosong?: boolean
  saatKursi: (k: KursiRuang) => void
  saatKursiDua: (k: KursiRuang) => void
  saatMeja: (m: MejaRuang) => void
  saatMejaDua: (m: MejaRuang) => void
  /** a click on the bare floor */
  saatKosong: () => void
  saatTunjuk: (t: Tunjuk | null) => void
  /** the graphics card gave up; the 3D view cannot go on */
  saatHilang: () => void
}

/** Status → token of main.css, the same colours as the 2D plan. */
const WARNA_STATUS: Record<StatusKursi, string> = {
  free: 'meja-kosong', unpaid: 'meja-pending', partial: 'meja-dp', paid: 'meja-confirmed', checked_in: 'meja-datang', locked: 'meja-lain', online: 'meja-sharing',
}

interface Kelompok { kursi: KursiRuang[], bagian: { mesh: InstancedMesh, b: BagianKursi, asli: Color }[] }
interface Lantai {
  grup: Group
  meja: MejaRuang[]
  kursi: KursiRuang[]
  kelompok: Kelompok[]
  cakram: InstancedMesh
  cincin: InstancedMesh
  panah: InstancedMesh
  sasaranKursi: InstancedMesh
  sasaranMeja: InstancedMesh
  plat: { p: PlatMeja, m: MejaRuang }[]
  tanda: TandaKursi
  /** things that only make sense from above: discs, rings, plates, tags */
  bantu: Group
  mejaMesh: Mesh[]
  /** `perMeja`: the table of each chair, and the bands around the picked ones */
  milik: Map<KursiRuang, MejaRuang>
  pita: Map<MejaRuang, Mesh>
}

const NOL = new Matrix4().makeScale(0, 0, 0)
/** A free cushion, cooler and brighter than white: the warm lamps would turn plain white into the colour of the floor. */
const PUTIH = new Color(1.5, 1.75, 2.4)
/** A seat's tag floats just over it: low for a stool or a bench without a back. */
const TINGGI_TANDA: Partial<Record<JenisKursi, number>> = { 'bulat': 0.62, 'bangku-besi': 0.62, 'bangku-dinding': 0.66, 'sofa-u': 0.86, 'bangku-ungu': 0.92 }

export class Adegan {
  readonly kendali: KendaliKamera
  private renderer: WebGLRenderer
  private scene = new Scene()
  private kamera = new PerspectiveCamera(40, 1, 0.08, 160)
  private cahaya: Cahaya
  private lampu: LampuPanggung | null = null
  /** seconds the stage lights have been moving; they only move for someone in a seat */
  private jamLampu = 0
  private lukisan = 0
  private pijar = lingkarPijar()
  private bahan: KumpulanBahan
  private bahanKursi: KumpulanBahan
  private bahanRedup = new MeshStandardMaterial({ color: '#d9d4ca', roughness: 0.9 })
  private model = new Map<string, BagianKursi[]>()
  private gedung: { dasar: Group, lantai2: Group, dalam: Group, perabotKaca: Group }
  private lantai = new Map<string, Lantai>()
  private perId = new Map<string, KursiRuang>()
  private tapak = ''
  private aktif = '1'
  private suasana: 'atas' | 'kursi' = 'atas'
  private gantiSuasana: { ke: 'atas' | 'kursi', saat: number } | null = null
  private tampilan: Tampilan = { dipilih: new Set(), cocok: null, sorot: '', ekstra: new Map() }
  private suar: Group
  private suarDi: KursiRuang | null = null
  private sorotan: Mesh
  private raf = 0
  private lalu = 0
  private diam = true
  private mati = false
  private lebar = 1
  private tinggi = 1
  private penunjuk = new Raycaster()
  private kejadian = { x: -1, y: -1, tunda: 0 }
  /** id of what the last tap was on, and the tap that still waits */
  private ketukan = ''
  private tunggu: ReturnType<typeof setTimeout> | undefined
  private status = new Map<StatusKursi, { latar: Color, tulis: Color }>()
  /** picked seats: not gold, which is what an unpaid seat looks like */
  private pilihan = warnaToken('denah-pilih')
  private putih = new Color('#ffffff')
  private bahanPita = new MeshBasicMaterial({ color: this.pilihan, transparent: true, depthWrite: false, toneMapped: false })
  /** outline on the floor per table, made when it is first needed */
  private garis = new Map<MejaRuang, BufferGeometry>()
  private token = new Map<string, Color>()

  constructor(private kanvas: HTMLCanvasElement, wadah: HTMLElement, private opsi: OpsiAdegan) {
    this.renderer = new WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.toneMapping = NeutralToneMapping
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFSoftShadowMap
    this.renderer.shadowMap.autoUpdate = false
    kanvas.addEventListener('webglcontextlost', this.hilang)

    this.scene.background = warnaToken('shell')
    this.cahaya = new Cahaya(this.scene, this.renderer)
    this.bahan = buatBahan(opsi.logo)
    this.bahanKursi = buatBahanKursi()
    this.cahaya.tambal([...this.bahan, ...this.bahanKursi, ['redup', this.bahanRedup]])
    for (const s of Object.keys(STATUS_KURSI) as StatusKursi[]) {
      this.status.set(s, { latar: s === 'free' ? new Color('#ffffff') : warnaToken(WARNA_STATUS[s]), tulis: ['free', 'unpaid'].includes(s) ? warnaToken('meja-pending-ink') : new Color('#ffffff') })
    }
    this.gedung = { dasar: new Group(), lantai2: new Group(), dalam: new Group(), perabotKaca: new Group() }
    this.scene.add(this.gedung.dasar, this.gedung.lantai2, this.gedung.dalam, this.gedung.perabotKaca)

    // the colour of picking, not the green of "Lunas" that may be all around it
    this.suar = buatSuar(this.pilihan)
    this.suar.visible = false
    this.sorotan = new Mesh(new RingGeometry(0.3, 0.37, 36).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }))
    this.sorotan.visible = false
    this.scene.add(this.suar, this.sorotan)

    this.kendali = new KendaliKamera(this.kamera)
    this.kendali.langsung = opsi.kurangiGerak
    this.kendali.batas = { x0: keX(GEDUNG.kiri), x1: keX(GEDUNG.kanan), z0: keZ(GEDUNG.depan), z1: keZ(GEDUNG.belakang) }
    this.kendali.saatUbah = () => this.minta()
    this.kendali.saatKlik = (x, y) => this.klik(x, y)
    this.kendali.saatKlikDua = (x, y) => this.klikDua(x, y)
    this.kendali.saatArah = p => this.arah(p)
    this.kendali.pasang(kanvas, wadah)
  }

  // ── the plan ───────────────────────────────────────────────────────────────

  /** Take a plan. Furniture is rebuilt only when something moved or changed its type; a new status is only paint. */
  muat(objek: ObjekDenah[]) {
    const tapak = objek.map(o => [o.id, o.kind, o.shape, o.label, o.meja, o.floor, o.x, o.y, o.w, o.h, o.jenis_meja, o.jenis_kursi].join(',')).join(';')
    if (tapak === this.tapak) {
      const baru = new Map(objek.map(o => [o.id, o]))
      for (const k of this.perId.values()) k.o = baru.get(k.o.id) ?? k.o
      this.cat()
      return
    }
    this.bangun(tapak, susunDenah(objek), [...new Set(objek.map(o => o.floor))], panggungDenah(objek) ?? PANGGUNG)
  }

  /** Take furniture that already has its place in the hall; `tapak` tells whether anything of it changed. */
  muatSusunan(tapak: string, susun: () => Susunan) {
    if (tapak !== this.tapak) this.bangun(tapak, susun(), ['1', '2'], PANGGUNG)
  }

  private bangun(tapak: string, s: Susunan, lantai: string[], letak: Kotak) {
    const pertama = !this.tapak
    this.tapak = tapak
    if (pertama) {
      const g = buatGedung(letak)
      for (const n of ['dasar', 'lantai2', 'dalam', 'perabotKaca'] as const) this.pasangBagian(this.gedung[n], g[n], n !== 'dalam')
      this.lampu = new LampuPanggung(kepalaLampu(letak), this.pijar)
      this.scene.add(this.lampu.grup)
      this.gedung.dalam.add(pijarTitik(bohlam(), [new Color('#ffb765')], 1.3, 0.55, this.pijar))
    }
    // the glass room keeps its own two tables only while the plan puts none of its own there
    this.gedung.perabotKaca.visible = !(this.opsi.ruangKacaKosong || s.meja.some(m => m.o.floor === '1' && diRuangKaca(m.o.x + m.o.w / 2, m.o.y + m.o.h / 2)))
    for (const l of this.lantai.values()) this.buangLantai(l)
    this.lantai.clear()
    this.perId.clear()
    for (const f of lantai) {
      this.lantai.set(f, this.buatLantai(s.meja.filter(m => m.o.floor === f), s.kursi.filter(k => k.o.floor === f), s.lepas.filter(k => k.o.floor === f)))
    }
    for (const k of s.kursi) this.perId.set(k.o.id, k)
    for (const f of ['1', '2'] as const) this.cahaya.bayangkan(f, s.meja.filter(m => m.o.floor === f && m.jenis !== 'bar'), [...s.kursi, ...s.lepas].filter(k => k.o.floor === f))
    if (this.suarDi && !this.perId.has(this.suarDi.o.id)) this.tandai(null)
    this.sorotan.visible = false
    this.terapkanSuasana()
  }

  kursi(id: string) {
    return this.perId.get(id)
  }

  semuaKursi() {
    return [...this.perId.values()]
  }

  private pasangBagian(g: Group, isi: Bagian, bayangan: boolean): Mesh[] {
    return [...isi].map(([nama, geo]) => {
      const bahan = this.bahan.get(nama)
      if (!bahan) throw new Error(`Bahan 3D "${nama}" tidak ada.`)
      const m = new Mesh(geo, bahan)
      const tembus = nama === 'kaca' || bahan instanceof MeshBasicMaterial
      m.castShadow = bayangan && !tembus && !['lantai', 'dinding', 'dinding-bar', 'langit-bar', 'jaring'].includes(nama)
      m.receiveShadow = !tembus
      m.matrixAutoUpdate = false
      g.add(m)
      return m
    })
  }

  private buatLantai(meja: MejaRuang[], kursi: KursiRuang[], lepas: KursiRuang[]): Lantai {
    const grup = new Group()
    const bantu = new Group()
    const t = new Tumpukan()
    for (const m of meja) susunMeja(t, m)
    const bangku = rentangBangku(kursi)
    if (bangku) bangkuDinding(t, ...bangku)
    const mejaMesh = this.pasangBagian(grup, t.jadi(), true)

    const kelompok: Kelompok[] = []
    const perKunci = new Map<string, KursiRuang[]>()
    for (const k of [...kursi, ...lepas]) perKunci.set(kunciModel(k), [...(perKunci.get(kunciModel(k)) ?? []), k])
    for (const [kunci, isi] of perKunci) {
      if (!this.model.has(kunci)) this.model.set(kunci, modelKursi(kunci))
      const bagian = this.model.get(kunci)!.map((b) => {
        const mesh = new InstancedMesh(b.geometri, this.bahanKursi.get(b.bahan)!, isi.length)
        isi.forEach((k, i) => mesh.setMatrixAt(i, letakKursi(k)))
        mesh.castShadow = true
        mesh.receiveShadow = true
        mesh.computeBoundingSphere()
        grup.add(mesh)
        return { mesh, b, asli: new Color(b.warna) }
      })
      kelompok.push({ kursi: isi, bagian })
    }

    const n = Math.max(1, kursi.length)
    const cakram = new InstancedMesh(new CircleGeometry(0.32, 28).rotateX(-Math.PI / 2), new MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }), n)
    const cincin = new InstancedMesh(new RingGeometry(0.35, 0.43, 36).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: this.pilihan, transparent: true, depthWrite: false, toneMapped: false }), n)
    // an arrow over every picked seat, to find them again from far away
    const panah = new InstancedMesh(new ConeGeometry(0.15, 0.34, 16).rotateX(Math.PI).translate(0, 1.5, 0), new MeshBasicMaterial({ color: this.pilihan, toneMapped: false }), n)
    for (const m of [cakram, cincin, panah]) {
      m.frustumCulled = false
      m.instanceMatrix.setUsage(DynamicDrawUsage)
      bantu.add(m)
    }
    const kotak = new BoxGeometry(1, 1, 1)
    const sasaranKursi = new InstancedMesh(kotak, this.bahanRedup, n)
    kursi.forEach((k, i) => sasaranKursi.setMatrixAt(i, new Matrix4().makeScale(0.56, 0.9, 0.56).setPosition(k.x, k.y + 0.45, k.z)))
    const sasaranMeja = new InstancedMesh(kotak, this.bahanRedup, Math.max(1, meja.length))
    meja.forEach((m, i) => sasaranMeja.setMatrixAt(i, new Matrix4().makeRotationY(m.putar).multiply(new Matrix4().makeScale(m.w, 0.85, m.d)).setPosition(m.x, m.y + 0.43, m.z)))
    // empty slots must not be hit, nor show
    if (!kursi.length) for (const m of [sasaranKursi, cakram, cincin, panah]) m.setMatrixAt(0, NOL)
    if (!meja.length) sasaranMeja.setMatrixAt(0, NOL)

    // a Regular table has no seats to sell, but its number is still what a guest is sent to
    const plat = meja.filter(m => m.kursi.length || (!this.opsi.perMeja && mejaReguler(m.o))).map((m) => {
      const p = new PlatMeja(m.x, m.y + 1.12, m.z)
      bantu.add(p.sprite)
      return { p, m }
    })
    const tanda = new TandaKursi((this.opsi.perMeja ? [] : kursi).map(k => [k.x + Math.sin(k.arah) * 0.05, k.y + (TINGGI_TANDA[k.jenis] ?? 0.98), k.z + Math.cos(k.arah) * 0.05]))
    tanda.mesh.visible = !this.opsi.perMeja
    bantu.add(tanda.mesh)
    grup.add(bantu)
    this.scene.add(grup)
    tanda.layar(this.lebar, this.tinggi)
    const milik = new Map(meja.flatMap(m => m.kursi.map(k => [k, m] as const)))
    return { grup, meja, kursi, kelompok, cakram, cincin, panah, sasaranKursi, sasaranMeja, plat, tanda, bantu, mejaMesh, milik, pita: new Map() }
  }

  private buangLantai(l: Lantai) {
    this.scene.remove(l.grup)
    for (const m of l.mejaMesh) m.geometry.dispose()
    for (const k of l.kelompok) for (const b of k.bagian) b.mesh.dispose()
    for (const m of [l.cakram, l.cincin, l.panah, l.sasaranKursi, l.sasaranMeja]) {
      m.geometry.dispose()
      m.dispose()
    }
    ;(l.cakram.material as Material).dispose()
    ;(l.cincin.material as Material).dispose()
    ;(l.panah.material as Material).dispose()
    for (const { p } of l.plat) p.buang()
    l.tanda.buang()
    for (const m of l.meja) {
      this.garis.get(m)?.dispose()
      this.garis.delete(m)
    }
  }

  // ── colours ────────────────────────────────────────────────────────────────

  tampil(t: Tampilan) {
    this.tampilan = t
    this.cat()
  }

  private cat() {
    if (this.opsi.perMeja) return this.catMeja()
    const { dipilih, cocok, sorot, ekstra } = this.tampilan
    const terang = sorot ? warnaToken(sorot) : null
    const sorotKosong = sorot === 'denah-kosong'
    // white seats need a darker crowd around them to stand out
    const redup = new Color(sorotKosong ? '#a59d90' : '#d3cec4')
    const redupGelap = new Color(sorotKosong ? '#938b7e' : '#bfb9ae')
    this.bahanRedup.color.set(sorotKosong ? '#b3ab9e' : '#d9d4ca')
    // someone in a seat sees the furniture as it is
    const duduk = this.suasana === 'kursi'
    const c = new Color()
    for (const l of this.lantai.values()) {
      const nomor = new Map(l.kursi.map((k, i) => [k, i]))
      for (const g of l.kelompok) {
        g.kursi.forEach((k, i) => {
          const s = k.o.status ?? 'free'
          const terpilih = dipilih.has(k.o.id)
          const mati = cocok !== null && !cocok.has(k.o.id) && !terpilih
          const kosong = s === 'free' && !terpilih && !mati
          const warna = terpilih ? this.pilihan : mati || (kosong && duduk) ? null : terang && cocok ? terang : this.status.get(s)!.latar
          for (const { mesh, b, asli } of g.bagian) {
            if (mati) c.copy(b.status ? redup : redupGelap)
            else if (kosong && warna && b.status) c.copy(PUTIH)
            else if (warna && b.status) c.copy(warna)
            else if (warna && !terpilih && terang && !sorotKosong) c.copy(asli).lerp(warna, 0.5)
            else c.copy(asli)
            mesh.setColorAt(i, c)
          }
          const n = nomor.get(k)
          if (n === undefined) return
          // a free seat shows by its white cushion; only taken and picked ones stand on a disc
          const tampak = Boolean(warna) && !kosong
          l.cakram.setMatrixAt(n, tampak ? datar(k, 0.014) : NOL)
          l.cakram.setColorAt(n, warna ?? redup)
          l.cincin.setMatrixAt(n, terpilih ? datar(k, 0.02) : NOL)
          l.panah.setMatrixAt(n, terpilih ? datar(k, 0) : NOL)
          const st = this.status.get(s)!
          const pakai = terpilih ? { latar: this.pilihan, tulis: this.putih } : terang && cocok && !sorotKosong ? { latar: terang, tulis: this.status.get('paid')!.tulis } : st
          const tandaStatus = STATUS_KURSI[s].tanda
          l.tanda.atur(n, `${k.o.label}${tandaStatus ? ` ${tandaStatus}` : ''}`, pakai.latar, pakai.tulis, !mati)
        })
        for (const { mesh } of g.bagian) if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      }
      for (const m of [l.cakram, l.cincin, l.panah]) {
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
      l.tanda.selesai()
      for (const m of l.mejaMesh) {
        m.userData.asli ??= m.material
        m.material = cocok ? this.bahanRedup : m.userData.asli as Material
      }
      for (const { p, m } of l.plat) {
        const r = ringkasMeja(m.kursi.map(k => k.o))
        // while one status is lit, a plate keeps out of it: white, edged in that colour
        const penuh = r.total > 0 && r.kosong === 0 && !terang
        const satu = penuh && r.keadaan !== 'penuh' && r.keadaan !== 'tanpa' && r.keadaan !== 'kosong' && r.keadaan !== 'sisa' ? this.status.get(r.keadaan) : null
        const n = ekstra.get(kunciMeja({ floor: m.o.floor, meja: m.o.label }))
        p.tulis({
          nama: `${m.o.label}${n ? ` +${n}` : ''}`,
          teks: r.total ? r.teks : 'Regular',
          latar: satu ? `#${satu.latar.getHexString()}` : penuh ? `#${warnaToken('meja-kosong-ink').getHexString()}` : '#ffffff',
          tepi: terang && !sorotKosong ? `#${terang.getHexString()}` : satu ? `#${satu.latar.getHexString()}` : `#${warnaToken(r.keadaan === 'sisa' ? 'meja-sisa' : 'meja-kosong-ink').getHexString()}`,
          tulis: satu ? `#${satu.tulis.getHexString()}` : penuh ? '#ffffff' : `#${warnaToken('meja-pending-ink').getHexString()}`,
        })
        p.redup(cocok !== null && !m.kursi.some(k => cocok.has(k.o.id)))
      }
    }
    this.minta()
  }

  private warna(nama: string): Color {
    let c = this.token.get(nama)
    if (!c) this.token.set(nama, c = warnaToken(nama))
    return c
  }

  /** `perMeja`: chairs, discs, band, arrow and plate all take the look of their table. */
  private catMeja() {
    const { cocok, meja: rupa } = this.tampilan
    const [redup, redupGelap] = [new Color('#d3cec4'), new Color('#bfb9ae')]
    const duduk = this.suasana === 'kursi'
    const c = new Color()
    for (const l of this.lantai.values()) {
      const nomor = new Map(l.kursi.map((k, i) => [k, i]))
      for (const g of l.kelompok) {
        g.kursi.forEach((k, i) => {
          const m = l.milik.get(k)!
          const r = rupa?.get(m.o.id)
          const mati = cocok !== null && !cocok.has(m.o.id) && !r?.terpilih
          const warna = r?.warna && !mati ? this.warna(r.warna) : null
          for (const { mesh, b, asli } of g.bagian) {
            if (mati) c.copy(b.status ? redup : redupGelap)
            else if (!b.status) c.copy(asli)
            // someone at a table sees the free chairs as they are
            else c.copy(warna ?? (duduk ? asli : PUTIH))
            mesh.setColorAt(i, c)
          }
          const n = nomor.get(k)!
          l.cakram.setMatrixAt(n, warna ? datar(k, 0.014) : NOL)
          l.cakram.setColorAt(n, warna ?? redup)
          l.cincin.setMatrixAt(n, NOL)
          // one arrow per picked table, big enough to stand clear of its plate
          l.panah.setMatrixAt(n, r?.terpilih && k === m.kursi[0] ? new Matrix4().makeScale(1.7, 1.7, 1.7).setPosition(m.x, m.y - 0.45, m.z) : NOL)
        })
        for (const { mesh } of g.bagian) if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      }
      for (const m of [l.cakram, l.cincin, l.panah]) {
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
      for (const m of l.mejaMesh) {
        m.userData.asli ??= m.material
        m.material = cocok ? this.bahanRedup : m.userData.asli as Material
      }
      const tinta = `#${this.warna('meja-pending-ink').getHexString()}`
      for (const { p, m } of l.plat) {
        const r = rupa?.get(m.o.id)
        const latar = r?.warna ? `#${this.warna(r.warna).getHexString()}` : '#ffffff'
        p.tulis({ nama: m.o.label, teks: r?.teks ?? '', latar, tepi: r?.warna ? latar : `#${this.warna('meja-kosong-ink').getHexString()}`, tulis: r?.warna && !r.gelap ? '#ffffff' : tinta })
        p.redup(cocok !== null && !cocok.has(m.o.id) && !r?.terpilih)
        let pita = l.pita.get(m)
        if (r?.terpilih && !pita) {
          l.pita.set(m, pita = new Mesh(this.garisMeja(m), this.bahanPita))
          letakkan(pita, m, 0.018)
          l.bantu.add(pita)
        }
        if (pita) pita.visible = Boolean(r?.terpilih)
      }
    }
    this.minta()
  }

  private garisMeja(m: MejaRuang): BufferGeometry {
    let g = this.garis.get(m)
    if (!g) this.garis.set(m, g = pitaMeja(m))
    return g
  }

  // ── views ──────────────────────────────────────────────────────────────────

  /** Pixels at the top of the canvas that the status bar covers, and at the bottom that a bar of buttons does. */
  ruangAtas = 62
  ruangBawah = 22

  get lantaiAktif() {
    return this.aktif
  }

  /** Show one floor from above. */
  keLantai(f: string, terbang = true) {
    if (!this.lantai.has(f)) return
    const ganti = f !== this.aktif
    this.aktif = f
    if (this.suasana === 'atas') this.terapkanSuasana()
    if (ganti || !terbang) this.semua(terbang)
  }

  /** The whole floor, the stage at the top. */
  semua(terbang = true) {
    const o = this.bingkai(this.aktif)
    if (!terbang) {
      this.suasana = 'atas'
      this.gantiSuasana = null
      this.terapkanSuasana()
      this.kendali.pasangOrbit(o)
      return
    }
    this.turun(0.3)
    void this.kendali.keOrbit(o)
  }

  /** The view that holds a whole floor between the buttons, whatever the shape of the screen. */
  private bingkai(f: string): Orbit {
    const [x0, x1] = [keX(GEDUNG.kiri), keX(GEDUNG.kanan)]
    const y = tinggiLantai(f)
    const [z0, z1] = [keZ(GEDUNG.depan), keZ(f === '2' ? GEDUNG.belakang : GEDUNG.dinding)]
    // a phone held upright shows the middle of the hall; the rest is a swipe away
    const tegak = this.lebar < this.tinggi
    const tengah = (x0 + x1) / 2
    const sisi = (x1 - x0) / 2 * (tegak ? 0.5 : 1)
    const titik = [[tengah - sisi, y, z0], [tengah + sisi, y, z0], [tengah - sisi, y, z1], [tengah + sisi, y, z1], [-3.4, 5, z0], [3.4, 5, z0]] as const
    const o: Orbit = { x: tengah, y, z: (z0 + z1) / 2, jarak: 36, azimut: 0, polar: tegak ? 0.5 : f === '2' ? 0.6 : 0.68 }
    // room for the buttons along the top and the bottom, in half screens
    const atas = 1 - 2 * this.ruangAtas / this.tinggi
    const bawah = -1 + 2 * this.ruangBawah / this.tinggi
    const kamera = new PerspectiveCamera(this.kendali.fovJelajah, this.lebar / this.tinggi, 0.1, 500)
    const v = new Vector3()
    for (let i = 0; i < 14; i++) {
      kamera.position.copy(posOrbit(o))
      kamera.lookAt(o.x, o.y, o.z)
      kamera.updateMatrixWorld()
      let [l, r, b, t] = [Infinity, -Infinity, Infinity, -Infinity]
      for (const [px, py, pz] of titik) {
        v.set(px, py, pz).project(kamera)
        l = Math.min(l, v.x)
        r = Math.max(r, v.x)
        b = Math.min(b, v.y)
        t = Math.max(t, v.y)
      }
      const perlu = Math.max((r - l) / 1.95, (t - b) / (atas - bawah))
      // half a screen up or down is about this much floor
      const setengah = o.jarak * Math.tan(MathUtils.degToRad(this.kendali.fovJelajah / 2)) / Math.cos(o.polar)
      o.z -= ((t + b) / 2 - (atas + bawah) / 2) * setengah * 0.8
      o.jarak *= perlu
    }
    return o
  }

  /**
   * Straight above a seat, so that it lies at (x, y) of the canvas with `px`
   * pixels to a metre: the spot where the 2D plan shows it.
   */
  atasKursi(k: KursiRuang, di?: { x: number, y: number, px: number }): Orbit {
    const px = di?.px ?? 44
    const jarak = MathUtils.clamp(this.tinggi / (2 * px * Math.tan(MathUtils.degToRad(this.kendali.fovJelajah / 2))), 9, 60)
    return { x: k.x - ((di?.x ?? this.lebar / 2) - this.lebar / 2) / px, y: k.y, z: k.z - ((di?.y ?? this.tinggi / 2) - this.tinggi / 2) / px, jarak, azimut: 0, polar: 0.02 }
  }

  /** Be at a view from above at once, on the floor of `k`. */
  mulaiDari(k: KursiRuang, o: Orbit) {
    this.aktif = k.o.floor
    this.suasana = 'atas'
    this.gantiSuasana = null
    this.terapkanSuasana()
    this.kendali.pasangOrbit(o)
  }

  /** Rise from a seat to a view from above. */
  naik(k: KursiRuang, o: Orbit): Promise<void> {
    this.aktif = k.o.floor
    this.turun(0.22)
    return this.kendali.keOrbit(o, 1.2)
  }

  /** Sit down in a seat and look at the stage. */
  duduk(k: KursiRuang): Promise<void> {
    const mata = new Vector3(k.x, k.y + tinggiMata(k), k.z)
    const ke = new Vector3(TITIK_PANDANG.x, TITIK_PANDANG.y, TITIK_PANDANG.z).sub(mata)
    this.gantiSuasana = { ke: 'kursi', saat: 0.72 }
    this.minta()
    const tegak = this.lebar < this.tinggi
    return this.kendali.keKursi({
      x: mata.x, y: mata.y, z: mata.z,
      yaw: Math.atan2(-ke.x, -ke.z), // upright, the seat's card covers the lower half: look lower, so the stage moves up over it
      pitch: Math.atan2(ke.y, Math.hypot(ke.x, ke.z)) - (tegak ? 0.24 : 0),
      fov: tegak ? 72 : 60,
    })
  }

  /** Come close to a chair or a table, from the side the camera is on. */
  dekati(p: { x: number, y: number, z: number, o: ObjekDenah }, jarak = 4.2): Promise<void> {
    if (p.o.floor !== this.aktif) this.aktif = p.o.floor
    this.turun(0.25)
    const azimut = this.suasana === 'atas' ? MathUtils.clamp(((this.kendali.orbit.azimut + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, -0.9, 0.9) : 0
    return this.kendali.keOrbit({ x: p.x, y: p.y + 0.35, z: p.z, jarak: this.lebar < this.tinggi ? jarak * 1.3 : jarak, azimut, polar: 0.82 }, 1.2)
  }

  /** Back to a view from before sitting down. */
  kembali(o: Orbit) {
    this.turun(0.3)
    void this.kendali.keOrbit(o)
  }

  /** Leave the seat view on the way, `saat` = how far into the flight. */
  private turun(saat: number) {
    if (this.suasana === 'kursi' || this.gantiSuasana?.ke === 'kursi') this.gantiSuasana = { ke: 'atas', saat }
    else this.terapkanSuasana()
  }

  get sedangDuduk() {
    return this.suasana === 'kursi'
  }

  /** From above one floor lies open; from a seat the whole building closes around you. */
  private terapkanSuasana() {
    const duduk = this.suasana === 'kursi'
    this.gedung.lantai2.visible = duduk || this.aktif === '2'
    this.gedung.dalam.visible = duduk
    for (const [f, l] of this.lantai) {
      l.grup.visible = duduk || f === this.aktif || f === '1'
      l.bantu.visible = !duduk && f === this.aktif
    }
    this.scene.background = duduk ? new Color('#17181a') : warnaToken('shell')
    this.suar.visible = Boolean(this.suarDi) && !duduk && this.suarDi?.o.floor === this.aktif
    this.cahaya.suasana(duduk)
    this.lampu?.suasana(duduk)
    this.cat()
    if (!duduk && this.jamLampu) this.lampu?.gerak(this.jamLampu = 0)
    this.renderer.shadowMap.needsUpdate = true
    this.minta()
  }

  /** A light beam on one seat ("this one is free"). */
  tandai(k: KursiRuang | null) {
    this.suarDi = k
    if (k) this.suar.position.set(k.x, k.y, k.z)
    this.suar.visible = Boolean(k) && this.suasana === 'atas' && k?.o.floor === this.aktif
    this.minta()
  }

  sensitif(s: Sensitivitas) {
    this.kendali.sensitif = s
  }

  // ── pointer ────────────────────────────────────────────────────────────────

  private bidik(x: number, y: number, sentuh: number): { kursi?: KursiRuang, meja?: MejaRuang } | null {
    const b = this.bidikBenda(x, y, sentuh)
    if (!b || !this.opsi.perMeja) return b
    const meja = b.meja ?? this.lantai.get(this.aktif)?.milik.get(b.kursi!)
    // furniture that is not for picking, like the DJ desk, has no look
    return meja && this.tampilan.meja?.has(meja.o.id) ? { meja } : null
  }

  private bidikBenda(x: number, y: number, sentuh: number): { kursi?: KursiRuang, meja?: MejaRuang } | null {
    const l = this.lantai.get(this.aktif)
    if (!l || this.suasana === 'kursi') return null
    this.penunjuk.setFromCamera(new Vector2((x / this.lebar) * 2 - 1, 1 - (y / this.tinggi) * 2), this.kamera)
    const kena = this.penunjuk.intersectObject(l.sasaranKursi)[0]
    const kenaMeja = this.penunjuk.intersectObject(l.sasaranMeja)[0]
    if (kena?.instanceId !== undefined && (!kenaMeja || kena.distance <= kenaMeja.distance + 0.02)) return { kursi: l.kursi[kena.instanceId] }
    if (kenaMeja?.instanceId !== undefined) return { meja: l.meja[kenaMeja.instanceId] }
    // a name plate stands for its table, and a near miss on a small screen for the nearest chair
    let dekat: { jarak: number, kursi?: KursiRuang, meja?: MejaRuang } | null = null
    const v = new Vector3()
    const ukur = (px: number, py: number, pz: number) => {
      v.set(px, py, pz).project(this.kamera)
      return v.z > 1 ? Infinity : Math.hypot((v.x + 1) / 2 * this.lebar - x, (1 - v.y) / 2 * this.tinggi - y)
    }
    for (const { m } of l.plat) {
      const j = ukur(m.x, m.y + 1.12, m.z)
      if (j < 15 && (!dekat || j < dekat.jarak)) dekat = { jarak: j, meja: m }
    }
    if (sentuh) {
      for (const k of l.kursi) {
        const j = ukur(k.x, k.y + 0.5, k.z)
        if (j < sentuh && (!dekat || j < dekat.jarak)) dekat = { jarak: j, kursi: k }
      }
    }
    return dekat
  }

  /**
   * A free seat or an empty table answers at once. Anything that opens a sheet
   * waits a moment, or the sheet would swallow the second tap of a double one.
   */
  private klik(x: number, y: number) {
    clearTimeout(this.tunggu)
    const b = this.bidik(x, y, 22)
    this.ketukan = b?.kursi?.o.id ?? b?.meja?.o.id ?? ''
    const kerja = () => (b?.kursi ? this.opsi.saatKursi(b.kursi) : b?.meja ? this.opsi.saatMeja(b.meja) : this.opsi.saatKosong())
    if (this.opsi.perMeja) return kerja()
    const terisi = b?.kursi ? b.kursi.o.status !== 'free' : b?.meja?.kursi.some(k => k.o.status !== 'free')
    if (terisi) this.tunggu = setTimeout(kerja, JEDA_KLIK_DUA)
    else kerja()
  }

  private klikDua(x: number, y: number): boolean {
    const b = this.bidik(x, y, 22)
    const id = b?.kursi?.o.id ?? b?.meja?.o.id
    // two neighbours picked in a hurry are two taps
    if (!id || id !== this.ketukan) return false
    clearTimeout(this.tunggu)
    // the first tap picked the table; a hasty second one does not let it go again
    if (this.opsi.perMeja) return true
    if (b?.kursi) this.opsi.saatKursiDua(b.kursi)
    else if (b?.meja) this.opsi.saatMejaDua(b.meja)
    return true
  }

  private arah(p: { x: number, y: number } | null) {
    this.kejadian.x = p ? p.x : -1
    this.kejadian.y = p ? p.y : -1
    // one look per frame is enough, however fast the mouse is
    this.kejadian.tunda ||= requestAnimationFrame(() => {
      this.kejadian.tunda = 0
      if (this.mati) return
      const { x, y } = this.kejadian
      const b = x < 0 || this.kendali.terbangSekarang ? null : this.bidik(x, y, 0)
      this.kanvas.style.cursor = b ? 'pointer' : 'grab'
      const k = b?.kursi ?? (this.opsi.perMeja ? b?.meja : undefined)
      const berubah = this.sorotan.visible !== Boolean(k) || (k && this.sorotan.position.distanceToSquared(new Vector3(k.x, k.y + 0.022, k.z)) > 1e-6)
      this.sorotan.visible = Boolean(k)
      if (k) this.sorotan.position.set(k.x, k.y + 0.022, k.z)
      if (this.opsi.perMeja && b?.meja) {
        this.sorotan.geometry = this.garisMeja(b.meja)
        this.sorotan.rotation.y = b.meja.putar
      }
      if (berubah) this.minta()
      this.opsi.saatTunjuk(b ? { x, y, ...b } : null)
    })
  }

  // ── drawing ────────────────────────────────────────────────────────────────

  ukuran() {
    const w = Math.max(1, this.kanvas.clientWidth)
    const h = Math.max(1, this.kanvas.clientHeight)
    if (w === this.lebar && h === this.tinggi) return
    this.lebar = w
    this.tinggi = h
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    this.renderer.setSize(w, h, false)
    this.kamera.aspect = w / h
    this.kamera.updateProjectionMatrix()
    for (const l of this.lantai.values()) l.tanda.layar(w, h)
    this.minta()
  }

  private minta() {
    if (this.raf || this.mati) return
    // after a rest the clock starts here, not at the last picture
    if (this.diam) this.lalu = performance.now()
    this.diam = false
    this.raf = requestAnimationFrame(this.gambar)
  }

  private gambar = (waktu: number) => {
    this.raf = 0
    if (this.mati) return
    const dt = MathUtils.clamp((waktu - this.lalu) / 1000, 0.001, 1)
    this.lalu = waktu
    const lagi = this.kendali.perbarui(dt)
    const g = this.gantiSuasana
    if (g && (!this.kendali.terbangSekarang || this.kendali.kemajuan >= g.saat)) {
      this.gantiSuasana = null
      this.suasana = g.ke
      this.terapkanSuasana()
    }
    const sapu = this.suasana === 'kursi' && !this.kendali.langsung
    if (sapu) {
      this.jamLampu += dt
      // lights that sweep on their own need no more than 30 pictures a second
      if (!lagi && !this.gantiSuasana && waktu - this.lukisan < 30) return this.minta()
      this.lampu?.gerak(this.jamLampu)
    }
    this.lukisan = waktu
    this.sesuaikan(waktu)
    this.renderer.render(this.scene, this.kamera)
    if (lagi || sapu || this.gantiSuasana || (this.suar.visible && !this.kendali.langsung)) this.minta()
    else this.diam = !this.raf
  }

  /** Plates keep a readable size: bigger and more detailed when the camera is near. */
  private sesuaikan(waktu: number) {
    if (this.suar.visible) {
      const d = this.kendali.langsung ? 0.5 : (Math.sin(waktu / 260) + 1) / 2
      this.suar.children[1]!.scale.setScalar(1 + d * 0.35)
      this.suar.children[2]!.position.y = 1.75 + d * 0.18
    }
    const l = this.lantai.get(this.aktif)
    if (!l || !l.bantu.visible) return
    const satuan = 2 * Math.tan(MathUtils.degToRad(this.kamera.fov / 2)) / this.tinggi
    const pos = this.kamera.position
    const o = this.kendali.orbit
    // close by, the blue seats speak for themselves
    l.panah.visible = pos.distanceTo(new Vector3(o.x, o.y, o.z)) > 9
    for (const { p, m } of l.plat) {
      const jarak = pos.distanceTo(p.sprite.position)
      const pxMeter = 1 / (satuan * jarak)
      // as wide as the table it names, within what an eye can read
      p.ukuran(MathUtils.clamp(pxMeter * Math.min(1.35, Math.max(m.w, m.d) * 0.85), 25, 74), satuan, pxMeter > 46)
    }
  }

  private hilang = (e: Event) => {
    e.preventDefault()
    this.opsi.saatHilang()
  }

  /** For tests and screenshots: how much is being drawn. */
  info() {
    const { calls, triangles } = this.renderer.info.render
    return { calls, triangles, suasana: this.suasana, orbit: this.kendali.orbit }
  }

  buang() {
    this.mati = true
    clearTimeout(this.tunggu)
    cancelAnimationFrame(this.raf)
    cancelAnimationFrame(this.kejadian.tunda)
    this.kendali.lepas()
    this.kanvas.removeEventListener('webglcontextlost', this.hilang)
    for (const l of this.lantai.values()) this.buangLantai(l)
    for (const g of Object.values(this.gedung)) g.children.forEach(m => (m as Mesh).geometry.dispose())
    this.lampu?.buang()
    this.pijar.dispose()
    this.cahaya.buang()
    for (const m of this.model.values()) m.forEach(b => b.geometri.dispose())
    const buangi = (o: Object3D) => o.traverse((x) => {
      const m = x as Mesh<BufferGeometry, Material>
      m.geometry?.dispose()
      m.material?.dispose()
    })
    buangi(this.suar)
    buangi(this.sorotan)
    this.bahanPita.dispose()
    buangBahan(this.bahan)
    buangBahan(this.bahanKursi)
    this.bahanRedup.dispose()
    this.renderer.dispose()
    // a browser keeps only a handful of 3D contexts: give this one back now, not at garbage collection
    this.renderer.forceContextLoss()
  }
}

/** Lay something flat on the floor under a table, turned with it. */
function letakkan(o: Object3D, m: MejaRuang, y: number) {
  o.position.set(m.x, m.y + y, m.z)
  o.rotation.y = m.putar
}
/** A band on the floor around a table and its chairs, in the table's own frame. */
function pitaMeja(m: MejaRuang): BufferGeometry {
  const [c, s] = [Math.cos(m.putar), Math.sin(m.putar)]
  let [x0, x1, z0, z1] = [-m.w / 2, m.w / 2, -m.d / 2, m.d / 2]
  for (const k of m.kursi) {
    const [dx, dz] = [k.x - m.x, k.z - m.z]
    const [x, z] = [dx * c - dz * s, dx * s + dz * c]
    x0 = Math.min(x0, x - 0.32)
    x1 = Math.max(x1, x + 0.32)
    z0 = Math.min(z0, z - 0.32)
    z1 = Math.max(z1, z + 0.32)
  }
  const [w, d] = [x1 - x0, z1 - z0]
  const luar = persegiBulat(w + 0.14, d + 0.14, 0.3)
  luar.holes.push(persegiBulat(w, d, 0.23))
  return new ShapeGeometry(luar, 6).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2)
}
const letakKursi = (k: KursiRuang) => new Matrix4().makeRotationY(k.arah).setPosition(k.x, k.y, k.z)
const datar = (k: KursiRuang, y: number) => new Matrix4().makeTranslation(k.x, k.y + y, k.z)

/** The beacon over a free seat: a beam, a pulsing ring, an arrow. */
function buatSuar(warna: Color): Group {
  const g = new Group()
  const bahan = (opacity: number) => new MeshBasicMaterial({ color: warna, transparent: true, opacity, depthWrite: false, toneMapped: false, side: DoubleSide })
  const sinar = new Mesh(new CylinderGeometry(0.34, 0.34, 9, 28, 1, true).translate(0, 4.5, 0), bahan(0.2))
  const cincin = new Mesh(new RingGeometry(0.42, 0.55, 40).rotateX(-Math.PI / 2).translate(0, 0.03, 0), bahan(0.95))
  const panah = new Mesh(new ConeGeometry(0.17, 0.36, 20).rotateX(Math.PI), bahan(1))
  panah.position.y = 1.8
  for (const m of [sinar, cincin, panah]) m.renderOrder = 15
  g.add(sinar, cincin, panah)
  return g
}
