// Writing in the 3D plan: a plate per table and a small tag per seat.
//
// Seats number in the hundreds, so their tags are one mesh with one picture
// (an atlas); a tag keeps its size on screen and fades out when far away.
import type { Color, Texture } from 'three'
import { CanvasTexture, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, PlaneGeometry, SRGBColorSpace, ShaderMaterial, Sprite, SpriteMaterial, Vector2 } from 'three'

const HURUF = '"Plus Jakarta Sans", "Noto Sans", sans-serif'

// ── tables ───────────────────────────────────────────────────────────────────
export interface IsiPlat { nama: string, teks: string, latar: string, tepi: string, tulis: string }
const PW = 224
const PH = 112

/** A table's name plate. The picture holds two versions: name only (far) and name with its seats left (near). */
export class PlatMeja {
  readonly sprite: Sprite
  private kanvas = document.createElement('canvas')
  private tekstur: CanvasTexture
  private isi = ''

  constructor(x: number, y: number, z: number) {
    this.kanvas.width = PW
    this.kanvas.height = PH * 2
    this.tekstur = new CanvasTexture(this.kanvas)
    this.tekstur.colorSpace = SRGBColorSpace
    this.tekstur.repeat.set(1, 0.5)
    this.sprite = new Sprite(new SpriteMaterial({ map: this.tekstur, sizeAttenuation: false, depthTest: false, transparent: true, toneMapped: false }))
    this.sprite.position.set(x, y, z)
    this.sprite.renderOrder = 20
  }

  tulis(p: IsiPlat) {
    const sama = JSON.stringify(p)
    if (sama === this.isi) return
    this.isi = sama
    const c = this.kanvas.getContext('2d')!
    c.clearRect(0, 0, PW, PH * 2)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const [y0, lengkap] of [[0, false], [PH, true]] as const) {
      c.fillStyle = p.latar
      c.strokeStyle = p.tepi
      c.lineWidth = 9
      c.beginPath()
      c.roundRect(8, y0 + 8, PW - 16, PH - 16, 26)
      c.fill()
      c.stroke()
      c.fillStyle = p.tulis
      const besar = lengkap && p.teks ? 50 : 62
      c.font = `800 ${besar}px ${HURUF}`
      c.fillText(p.nama, PW / 2, y0 + (lengkap && p.teks ? 41 : PH / 2 + 3), PW - 34)
      if (lengkap && p.teks) {
        c.font = `700 27px ${HURUF}`
        c.fillText(p.teks, PW / 2, y0 + 80, PW - 34)
      }
    }
    this.tekstur.needsUpdate = true
  }

  /** `px` = width on screen; `satuan` = world size of one pixel at distance 1. */
  ukuran(px: number, satuan: number, dekat: boolean) {
    this.sprite.scale.set(px * satuan, px * satuan * PH / PW, 1)
    this.tekstur.offset.y = dekat ? 0 : 0.5
  }

  redup(ya: boolean) {
    this.sprite.material.opacity = ya ? 0.35 : 1
  }

  buang() {
    this.tekstur.dispose()
    this.sprite.material.dispose()
  }
}

// ── seats ────────────────────────────────────────────────────────────────────
const SW = 96
const SH = 44
const KOLOM = 20

export class TandaKursi {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>
  private kanvas = document.createElement('canvas')
  private atlas: CanvasTexture
  private tulisan: string[]
  private baris: number

  constructor(posisi: [number, number, number][]) {
    const n = Math.max(1, posisi.length)
    this.baris = Math.ceil(n / KOLOM)
    this.tulisan = Array.from({ length: n }, () => '')
    this.kanvas.width = SW * KOLOM
    this.kanvas.height = SH * this.baris
    this.atlas = new CanvasTexture(this.kanvas)
    this.atlas.colorSpace = NoColorSpace
    this.atlas.minFilter = LinearMipmapLinearFilter
    this.atlas.magFilter = LinearFilter
    this.atlas.anisotropy = 4

    const g = new InstancedBufferGeometry()
    const p = new PlaneGeometry(1, 1)
    g.index = p.index
    g.setAttribute('position', p.attributes.position!)
    g.setAttribute('uv', p.attributes.uv!)
    g.instanceCount = posisi.length
    g.setAttribute('aPos', new InstancedBufferAttribute(new Float32Array(posisi.flat()), 3))
    g.setAttribute('aSel', new InstancedBufferAttribute(new Float32Array(posisi.flatMap((_, i) => [(i % KOLOM) / KOLOM, 1 - (Math.floor(i / KOLOM) + 1) / this.baris])), 2))
    for (const [nama, ukuran] of [['aLatar', 3], ['aTulis', 3], ['aTampak', 1]] as const) g.setAttribute(nama, new InstancedBufferAttribute(new Float32Array(n * ukuran), ukuran))

    const m = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uAtlas: { value: this.atlas as Texture },
        uSel: { value: new Vector2(1 / KOLOM, 1 / this.baris) },
        uPx: { value: new Vector2(40, 40 * SH / SW) },
        uLayar: { value: new Vector2(800, 600) },
        uJauh: { value: new Vector2(10, 15) },
      },
      vertexShader: `
        attribute vec3 aPos; attribute vec2 aSel; attribute vec3 aLatar; attribute vec3 aTulis; attribute float aTampak;
        uniform vec2 uSel, uPx, uLayar, uJauh;
        varying vec2 vUv; varying vec3 vLatar; varying vec3 vTulis; varying float vTampak;
        void main() {
          vec4 mv = modelViewMatrix * vec4(aPos, 1.0);
          float jarak = -mv.z;
          vTampak = aTampak * (1.0 - smoothstep(uJauh.x, uJauh.y, jarak));
          vec4 c = projectionMatrix * mv;
          c.xy += position.xy * uPx / uLayar * 2.0 * c.w;
          // a hair nearer than the chair it belongs to
          c.z -= 0.0006 * c.w;
          vUv = aSel + uv * uSel; vLatar = aLatar; vTulis = aTulis;
          gl_Position = vTampak < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : c;
        }`,
      fragmentShader: `
        uniform sampler2D uAtlas;
        varying vec2 vUv; varying vec3 vLatar; varying vec3 vTulis; varying float vTampak;
        void main() {
          // red = the letters, green = the plate under them
          vec4 t = texture2D(uAtlas, vUv);
          float a = t.g * vTampak;
          if (a < 0.03) discard;
          gl_FragColor = vec4(mix(vLatar, vTulis, t.r), a);
          #include <colorspace_fragment>
        }`,
    })
    this.mesh = new Mesh(g, m)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 10
  }

  atur(i: number, teks: string, latar: Color, tulis: Color, tampak: boolean) {
    const a = this.mesh.geometry.attributes
    ;(a.aLatar as InstancedBufferAttribute).setXYZ(i, latar.r, latar.g, latar.b)
    ;(a.aTulis as InstancedBufferAttribute).setXYZ(i, tulis.r, tulis.g, tulis.b)
    ;(a.aTampak as InstancedBufferAttribute).setX(i, tampak ? 1 : 0)
    if (this.tulisan[i] === teks) return
    this.tulisan[i] = teks
    const c = this.kanvas.getContext('2d')!
    const x = (i % KOLOM) * SW
    const y = Math.floor(i / KOLOM) * SH
    c.fillStyle = '#000000'
    c.fillRect(x, y, SW, SH)
    c.fillStyle = '#00ff00'
    c.beginPath()
    c.roundRect(x + 4, y + 4, SW - 8, SH - 8, 14)
    c.fill()
    c.fillStyle = '#ffff00'
    c.font = `800 28px ${HURUF}`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(teks, x + SW / 2, y + SH / 2 + 2, SW - 18)
    this.atlas.needsUpdate = true
  }

  selesai() {
    for (const n of ['aLatar', 'aTulis', 'aTampak']) this.mesh.geometry.attributes[n]!.needsUpdate = true
  }

  layar(w: number, h: number) {
    this.mesh.material.uniforms.uLayar!.value.set(w, h)
  }

  buang() {
    this.atlas.dispose()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
