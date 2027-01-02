// How the hall is lit: warm lamps in the evening, not daylight.
//
// Dozens of real lamps would be too slow on a phone, so two painted pictures do
// the work, both seen from above and laid over the whole hall:
//   peta     the lamp light on each floor: every surface takes the tint of the
//            spot it stands on (warm under the lanterns, violet by the stage)
//   bayang   a soft dark under whatever stands on a floor; without it the
//            furniture seems to float
// One real light on top of that gives shapes and shadows.
import type { Material, Scene, Texture, WebGLRenderer } from 'three'
import {
  BackSide, BoxGeometry, CanvasTexture, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoColorSpace, PMREMGenerator, Scene as Panggung3, Vector4,
} from 'three'
import { type KursiRuang, type MejaRuang, rentangBangku } from './perabot'
import { BALKON, BANGKU_DINDING, GEDUNG, HALANGAN, PANGGUNG, RUANG_KACA, TANGGA_KANAN, TANGGA_KIRI, keX as X, keZ as Z, petaTitik } from './ruang'

/** The ground both pictures cover, metres. */
const LUAS = { x: -24, z: -1.2, w: 46, d: 29.4 }
/** Above this a surface belongs to Lantai 2. */
const BATAS_LANTAI = 3.35

type Warna = readonly [r: number, g: number, b: number]
const KUNING: Warna = [255, 190, 100]
const HANGAT: Warna = [255, 218, 156]
const PUTIH: Warna = [255, 236, 206]
const UNGU: Warna = [150, 92, 255]
const MERAH_MUDA: Warna = [255, 70, 158]
const BIRU: Warna = [70, 136, 255]

type Lukis = CanvasRenderingContext2D

/** A pool of light, metres. */
function kolam(c: Lukis, x: number, z: number, r: number, w: Warna, kuat: number) {
  const g = c.createRadialGradient(x, z, 0, x, z, r)
  g.addColorStop(0, `rgba(${w.join()},${kuat})`)
  g.addColorStop(0.4, `rgba(${w.join()},${kuat * 0.5})`)
  g.addColorStop(1, `rgba(${w.join()},0)`)
  c.fillStyle = g
  c.fillRect(x - r, z - r, 2 * r, 2 * r)
}
/** Dimmer from `a` on outwards, over `lebar` metres along one axis. */
function redupkan(c: Lukis, sumbu: 'x' | 'z', a: number, lebar: number, warna: string) {
  const g = sumbu === 'x' ? c.createLinearGradient(a, 0, a + lebar, 0) : c.createLinearGradient(0, a, 0, a + lebar)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(1, warna)
  c.fillStyle = g
  c.fillRect(LUAS.x, LUAS.z, LUAS.w, LUAS.d)
}

/** Lamp light of one floor. A value of 128 leaves a surface as it is. */
function lukisCahaya(c: Lukis, atas: boolean) {
  c.globalCompositeOperation = 'source-over'
  c.fillStyle = 'rgb(113,99,76)'
  c.fillRect(LUAS.x, LUAS.z, LUAS.w, LUAS.d)
  if (!atas) {
    // the balconies are a low ceiling: less light under them
    c.globalCompositeOperation = 'multiply'
    redupkan(c, 'x', X(BALKON.kiri) + 0.7, -2.4, '#c9bfb2')
    redupkan(c, 'x', X(BALKON.kanan) - 0.7, 2.4, '#cfc6ba')
    redupkan(c, 'z', Z(BALKON.belakang) - 0.9, 2.6, '#c6bbad')
  }
  c.globalCompositeOperation = 'lighter'
  // strings of bulbs over the open hall
  for (const z of [6.6, 11, 15.4]) for (const x of [-10.5, -5.4, 0, 5.4, 9.6]) kolam(c, x, z, 3.7, HANGAT, 0.22)
  // the stage: violet in the middle, pink and blue at its sides
  kolam(c, 0, 1.6, 6.4, UNGU, 0.3)
  kolam(c, X(PANGGUNG.x) - 0.6, 3.4, 4.4, MERAH_MUDA, 0.17)
  kolam(c, X(PANGGUNG.x + PANGGUNG.w) + 0.6, 3.4, 4.4, BIRU, 0.17)
  if (!atas) {
    for (const x of [720, 1180, 1480, 1780, 2320, 2830]) kolam(c, X(x), Z(GEDUNG.dinding) - 0.4, 3.2, KUNING, 0.46)
    // bar, till, photobooth corner, door
    kolam(c, X(-190), Z(760), 5, PUTIH, 0.46)
    kolam(c, X(-60), Z(300), 3.4, HANGAT, 0.3)
    kolam(c, X(-90), Z(1130), 2.6, HANGAT, 0.26)
    kolam(c, X(-90), Z(1490), 2.8, [255, 150, 200], 0.16)
    // strips under the treads
    kolam(c, X((TANGGA_KIRI[0] + TANGGA_KIRI[2]) / 2), Z((TANGGA_KIRI[1] + TANGGA_KIRI[3]) / 2), 3.2, KUNING, 0.36)
    kolam(c, X((TANGGA_KANAN[0] + TANGGA_KANAN[2]) / 2), Z((TANGGA_KANAN[1] + TANGGA_KANAN[3]) / 2), 3.6, KUNING, 0.38)
    // the glass room keeps its own, whiter light
    for (const y of [320, 660, 1000]) kolam(c, X((RUANG_KACA.kiri + RUANG_KACA.kanan) / 2), Z(y), 4, PUTIH, 0.26)
    kolam(c, X(GEDUNG.kanan - 180), Z(RUANG_KACA.belakang + 70), 2.4, PUTIH, 0.24)
  }
  else {
    for (const y of [180, 640, 1100, 1560]) {
      kolam(c, X(170), Z(y), 3.4, HANGAT, 0.2)
      kolam(c, X((BALKON.kanan + GEDUNG.kanan) / 2), Z(y), 3.6, KUNING, 0.26)
    }
    for (const x of [200, 640, 1080, 2200, 2700, 3200]) kolam(c, X(x), Z(GEDUNG.belakang - 70), 3.6, HANGAT, 0.27)
    kolam(c, X(1750), Z(GEDUNG.belakang - 120), 2.2, BIRU, 0.14)
  }
}

/** Soft black patch to stamp under a thing: solid under it, gone a little beyond. */
function noda(bulat: boolean): HTMLCanvasElement {
  const n = 64
  const el = document.createElement('canvas')
  el.width = el.height = n
  const c = el.getContext('2d')!
  const d = c.createImageData(n, n)
  const tepi = (v: number) => {
    const s = Math.min(1, Math.max(0, (Math.abs(v) - 0.5) / 0.5))
    return 1 - s * s * (3 - 2 * s)
  }
  for (let i = 0; i < n * n; i++) {
    const [u, v] = [((i % n) + 0.5) / n * 2 - 1, (Math.floor(i / n) + 0.5) / n * 2 - 1]
    d.data[i * 4 + 3] = 255 * (bulat ? tepi(Math.hypot(u, v)) : tepi(u) * tepi(v))
  }
  c.putImageData(d, 0, 0)
  return el
}

const PX_CAHAYA = 12
const PX_BAYANG = 30

function kanvas(px: number, lapis: number): { el: HTMLCanvasElement, lapisan: (i: number) => Lukis } {
  const el = document.createElement('canvas')
  el.width = Math.round(LUAS.w * px)
  el.height = Math.round(LUAS.d * px) * lapis
  const c = el.getContext('2d')!
  return { el, lapisan: (i) => {
    c.setTransform(px, 0, 0, px, -LUAS.x * px, -LUAS.z * px + i * el.height / lapis)
    return c
  } }
}
function tekstur(el: HTMLCanvasElement): CanvasTexture {
  const t = new CanvasTexture(el)
  // numbers to multiply with, not a colour picture; its top row is the stage wall
  t.colorSpace = NoColorSpace
  t.flipY = false
  t.anisotropy = 4
  return t
}

export type NamaLantai = '1' | '2'

export class Cahaya {
  private uniform: { uPeta: { value: Texture }, uLuas: { value: Vector4 }, uKuat: { value: number } }
  private bayang: Record<NamaLantai, { c: Lukis, t: CanvasTexture }>
  private langit = new HemisphereLight('#fff6e8', '#b8986e', 1)
  private kunci = new DirectionalLight('#ffeccb', 1)
  private kotak = noda(false)
  private bundar = noda(true)

  constructor(private scene: Scene, private renderer: WebGLRenderer) {
    const p = kanvas(PX_CAHAYA, 2)
    for (const i of [0, 1]) {
      const c = p.lapisan(i)
      c.save()
      c.beginPath()
      c.rect(LUAS.x, LUAS.z, LUAS.w, LUAS.d)
      c.clip()
      lukisCahaya(c, i === 1)
      c.restore()
    }
    const peta = tekstur(p.el)
    peta.generateMipmaps = false
    this.uniform = { uPeta: { value: peta }, uLuas: { value: new Vector4(LUAS.x, LUAS.z, LUAS.w, LUAS.d) }, uKuat: { value: 1 } }
    const lantai = () => {
      const k = kanvas(PX_BAYANG, 1)
      return { c: k.lapisan(0), t: tekstur(k.el) }
    }
    this.bayang = { 1: lantai(), 2: lantai() }

    const pmrem = new PMREMGenerator(renderer)
    const ruang = ruangPantul()
    scene.environment = pmrem.fromScene(ruang, 0.03).texture
    ruang.traverse((o) => {
      const m = o as Mesh
      m.geometry?.dispose()
      ;(m.material as Material | undefined)?.dispose()
    })
    pmrem.dispose()

    const k = this.kunci
    k.position.set(-15, 27, 28)
    k.target.position.set(0, 0, 11)
    k.castShadow = true
    k.shadow.mapSize.set(2048, 2048)
    Object.assign(k.shadow.camera, { left: -24, right: 24, top: 22, bottom: -22, near: 2, far: 76 })
    k.shadow.bias = -0.0003
    k.shadow.normalBias = 0.03
    scene.add(this.langit, k, k.target)
    this.suasana(false)
  }

  /** From above the plan must read at a glance; from a seat the house lights are down and the stage leads. */
  suasana(duduk: boolean) {
    this.langit.intensity = duduk ? 1.3 : 2.05
    this.kunci.intensity = duduk ? 0.95 : 2.5
    this.scene.environmentIntensity = duduk ? 0.75 : 0.6
    this.renderer.toneMappingExposure = duduk ? 1 : 1.05
    this.uniform.uKuat.value = duduk ? 1 : 0.82
  }

  /** Let surfaces take the light of the spot they stand on. The two floors also take their soft shadows. */
  tambal(bahan: Iterable<[string, Material]>) {
    for (const [nama, m] of bahan) {
      if (!(m instanceof MeshStandardMaterial)) continue
      const bayang = nama === 'lantai' ? this.bayang[1].t : nama === 'lantai2' ? this.bayang[2].t : null
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, this.uniform, bayang ? { uBayang: { value: bayang } } : {})
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vDunia;')
          .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
            vec4 dunia = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              dunia = instanceMatrix * dunia;
            #endif
            vDunia = (modelMatrix * dunia).xyz;`)
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', `#include <common>
            varying vec3 vDunia;
            uniform sampler2D uPeta;
            uniform vec4 uLuas;
            uniform float uKuat;
            ${bayang ? 'uniform sampler2D uBayang;' : ''}`)
          .replace('#include <aomap_fragment>', `#include <aomap_fragment>
            {
              vec2 di = clamp((vDunia.xz - uLuas.xy) / uLuas.zw, 0.004, 0.996);
              float atas = step(${BATAS_LANTAI.toFixed(2)}, vDunia.y);
              vec3 lampu = texture2D(uPeta, vec2(di.x, (di.y + atas) * 0.5)).rgb * 2.0;
              // brightest at the height of the lamps, dimmer up under the roof
              float tinggi = vDunia.y - atas * 3.5;
              lampu *= mix(0.94, 1.08, smoothstep(0.0, 1.9, tinggi)) * mix(1.0, 0.66, smoothstep(2.4, 5.6, tinggi));
              lampu = mix(vec3(1.0), lampu, uKuat);
              ${bayang ? 'float gelap = texture2D(uBayang, di).r; lampu *= gelap;' : ''}
              reflectedLight.indirectDiffuse *= lampu;
              reflectedLight.directDiffuse *= mix(vec3(1.0), lampu, 0.8);
              reflectedLight.indirectSpecular *= mix(vec3(1.0), lampu, 0.6);
            }`)
      }
      m.customProgramCacheKey = () => (bayang ? 'cahaya-lantai' : 'cahaya')
      m.needsUpdate = true
    }
  }

  /** Paint the soft shadows of a floor anew: furniture of the plan, then the parts of the building on it. */
  bayangkan(lantai: NamaLantai, meja: MejaRuang[], kursi: KursiRuang[]) {
    const { c, t } = this.bayang[lantai]
    c.globalAlpha = 1
    c.fillStyle = '#ffffff'
    c.fillRect(LUAS.x, LUAS.z, LUAS.w, LUAS.d)
    const cap = (x: number, z: number, w: number, d: number, putar: number, bulat: boolean, kuat: number) => {
      c.save()
      c.translate(x, z)
      c.rotate(-putar)
      c.globalAlpha = kuat
      c.drawImage(bulat ? this.bundar : this.kotak, -w / 2, -d / 2, w, d)
      c.restore()
    }
    for (const m of meja) cap(m.x, m.z, m.w * 1.45 + 0.1, m.d * 1.45 + 0.1, m.putar, m.o.shape === 'circle', m.jenis === 'bm' ? 0.6 : m.jenis === 'kaca' ? 0.24 : 0.42)
    for (const k of kursi) cap(k.x, k.z, 0.86, 0.86, k.arah, true, 0.4)

    /** A dark hem around something that stands on the floor. */
    const keliling = (x0: number, z0: number, x1: number, z1: number, lebar: number, kuat: number) => {
      c.globalAlpha = 1
      const hitam = `rgba(0,0,0,${kuat})`
      const sisi: [number, number, number, number, number, number, number, number][] = [
        [x0, 0, x0 - lebar, 0, x0 - lebar, z0, lebar, z1 - z0], [x1, 0, x1 + lebar, 0, x1, z0, lebar, z1 - z0],
        [0, z0, 0, z0 - lebar, x0, z0 - lebar, x1 - x0, lebar], [0, z1, 0, z1 + lebar, x0, z1, x1 - x0, lebar],
      ]
      for (const [ax, az, bx, bz, x, z, w, d] of sisi) {
        const g = c.createLinearGradient(ax, az, bx, bz)
        g.addColorStop(0, hitam)
        g.addColorStop(1, 'rgba(0,0,0,0)')
        c.fillStyle = g
        c.fillRect(x, z, w, d)
      }
    }
    const { kiri, kanan, depan, dinding, belakang } = GEDUNG
    // walls: the hem falls inwards from the edge of the floor
    const batas = lantai === '1' ? dinding : belakang
    keliling(X(kiri) - 3, Z(depan) - 3, X(kiri), Z(batas) + 3, 0.9, 0.34)
    keliling(X(kanan), Z(depan) - 3, X(kanan) + 3, Z(batas) + 3, 0.9, 0.34)
    keliling(X(kiri) - 3, Z(depan) - 3, X(kanan) + 3, Z(depan), 0.9, 0.34)
    keliling(X(kiri) - 3, Z(batas), X(kanan) + 3, Z(batas) + 3, 0.9, 0.34)
    if (lantai === '1') {
      keliling(X(PANGGUNG.x), Z(PANGGUNG.y) - 2, X(PANGGUNG.x + PANGGUNG.w), Z(PANGGUNG.y + PANGGUNG.h), 0.8, 0.5)
      for (const [nama, x0, y0, x1, y1] of HALANGAN) keliling(X(x0), Z(y0), X(x1), Z(y1), nama.startsWith('tiang') ? 0.25 : 0.4, 0.38)
      const bangku = rentangBangku(kursi)
      if (bangku) keliling(bangku[0], Z(BANGKU_DINDING.y0), bangku[1], Z(dinding), 0.45, 0.45)
    }
    else {
      const [ox0, oz0] = petaTitik('2', 1464, 1537)
      const [ox1] = petaTitik('2', 1714, 1537)
      keliling(ox0, oz0, ox1, Z(belakang), 0.6, 0.45)
      // the counters along the rail
      keliling(X(BALKON.kiri) - 0.56, Z(depan), X(BALKON.kiri), Z(BALKON.belakang), 0.6, 0.34)
      keliling(X(BALKON.kanan), Z(depan), X(BALKON.kanan) + 0.56, Z(BALKON.belakang), 0.6, 0.34)
      keliling(X(BALKON.kiri), Z(BALKON.belakang), X(BALKON.kanan), Z(BALKON.belakang) + 0.56, 0.6, 0.34)
    }
    t.needsUpdate = true
  }

  buang() {
    this.uniform.uPeta.value.dispose()
    for (const b of Object.values(this.bayang)) b.t.dispose()
    this.kunci.shadow.map?.dispose()
    this.scene.environment?.dispose()
  }
}

/** What shiny things mirror: a dark room, rows of warm bulbs, the violet of the stage on one side. */
function ruangPantul(): Scene {
  const s = new Panggung3()
  const kotak = (w: number, h: number, d: number, x: number, y: number, z: number, warna: string, kuat: number, dalam = false) => {
    const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(warna).multiplyScalar(kuat), ...(dalam ? { side: BackSide } : {}) }))
    m.position.set(x, y, z)
    s.add(m)
  }
  kotak(22, 9, 22, 0, 3.2, 0, '#8a6543', 0.55, true)
  kotak(22, 0.1, 22, 0, -1.2, 0, '#d9b88c', 0.62)
  for (const x of [-7, -3.5, 0, 3.5, 7]) for (const z of [-5, 0, 5]) kotak(0.7, 0.2, 0.7, x, 6.6, z, '#ffc98a', 16)
  kotak(9, 4.5, 0.2, 0, 3.4, -10.4, '#7a5cff', 2.6)
  return s
}
