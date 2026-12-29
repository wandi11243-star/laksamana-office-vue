// The stage lights: moving heads on the truss and the beams they throw.
//
// From above they hold still over the stage, so the plan stays calm to work on.
// For someone in a seat they sweep slowly, and a second row shoots over the hall.
import type { Material, Texture } from 'three'
import {
  AdditiveBlending, BufferGeometry, CircleGeometry, Color, CylinderGeometry, DynamicDrawUsage, Float32BufferAttribute, Group, InstancedMesh, MathUtils, Matrix4,
  MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Points, PointsMaterial, Quaternion, ShaderMaterial, Vector3,
} from 'three'
import type { Titik } from './bangun'
import { PANGGUNG, TINGGI_PANGGUNG, keX, keZ } from './ruang'

/** From the middle head outwards. */
const WARNA = ['#ffe3b0', '#ffa94a', '#ff5aa5', '#9268ff', '#4ba6ff']
const BAWAH = new Vector3(0, -1, 0)
const SATU = new Vector3(1, 1, 1)

/**
 * Where beam `i` of `n` meets the stage after `t` seconds, metres [x, z]. Every
 * other head crosses to the far side; left and right mirror each other. Always
 * on the stage: from above a beam may never lie over a seat.
 */
export function arahBeam(i: number, n: number, t: number): [number, number] {
  const u = i / (n - 1) * 2 - 1
  const k = Math.abs(i - (n - 1) / 2)
  const ayun = (laju: number, fase: number) => Math.sin(t * laju + fase) - Math.sin(fase)
  const x = (k % 2 ? -u * 2.2 : u * 4.2) + Math.sign(u) * ayun(0.6, k) * 0.7
  const z = 1.2 + (k % 3) * 1.1 + ayun(0.45, k * 1.3) * 0.45
  const tepi = 0.35
  return [
    MathUtils.clamp(x, keX(PANGGUNG.x) + tepi, keX(PANGGUNG.x + PANGGUNG.w) - tepi),
    MathUtils.clamp(z, tepi, keZ(PANGGUNG.y + PANGGUNG.h) - tepi),
  ]
}

/** A cone of lit haze: full in its middle, nothing at its edge, fading on its way. Radius 1 at the far end, one unit long. */
function bahanSinar(kuat: number) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uKuat: { value: kuat } },
    vertexShader: `
      varying float vJauh; varying vec3 vSisi; varying vec3 vMata; varying vec3 vWarna;
      void main() {
        mat4 m = modelViewMatrix * instanceMatrix;
        vec4 p = m * vec4(position, 1.0);
        vJauh = -position.y;
        vSisi = mat3(m) * vec3(normalize(position.xz), 0.0).xzy;
        vMata = -p.xyz;
        vWarna = instanceColor;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform float uKuat;
      varying float vJauh; varying vec3 vSisi; varying vec3 vMata; varying vec3 vWarna;
      void main() {
        float tengah = pow(abs(dot(normalize(vSisi), normalize(vMata))), 2.6);
        float pudar = pow(1.0 - vJauh, 1.15) + 0.06 * (1.0 - vJauh);
        gl_FragColor = vec4(vWarna, clamp(tengah * pudar * uKuat, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
  })
}
const geometriSinar = () => new CylinderGeometry(0.11, 1, 1, 22, 1, true).translate(0, -0.5, 0)

/** The bright halo around a lamp, always turned to the viewer. */
export function pijarTitik(titik: Titik[], warna: Color[], ukuran: number, kuat: number, peta: Texture): Points<BufferGeometry, PointsMaterial> {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(titik.flat(), 3))
  g.setAttribute('color', new Float32BufferAttribute(titik.flatMap((_, i) => warna[i % warna.length]!.toArray()), 3))
  return new Points(g, new PointsMaterial({ map: peta, size: ukuran, opacity: kuat, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false }))
}

interface Baris { titik: Titik[], kepala: InstancedMesh, lensa: InstancedMesh, sinar: InstancedMesh }

export class LampuPanggung {
  readonly grup = new Group()
  private depan: Baris
  private belakang: Baris
  private kolam: InstancedMesh
  private grupBelakang = new Group()
  private sinarDepan = bahanSinar(0.62)
  private sinarBelakang = bahanSinar(0.3)

  constructor(titik: { depan: Titik[], belakang: Titik[] }, peta: Texture) {
    const warna = (i: number, n: number) => new Color(WARNA[Math.round(Math.abs(i - (n - 1) / 2)) % WARNA.length]!)
    const badan = new MeshStandardMaterial({ color: '#17181b', roughness: 0.6, metalness: 0.2 })
    const baris = (p: Titik[], sinar: ShaderMaterial, grup: Group): Baris => {
      const n = p.length
      const kepala = new InstancedMesh(new CylinderGeometry(0.095, 0.125, 0.34, 16).translate(0, -0.05, 0), badan, n)
      const lensa = new InstancedMesh(new CircleGeometry(0.105, 18).rotateX(Math.PI / 2).translate(0, -0.225, 0), new MeshBasicMaterial({ toneMapped: false }), n)
      const kerucut = new InstancedMesh(geometriSinar(), sinar, n)
      p.forEach((_, i) => {
        lensa.setColorAt(i, warna(i, n).lerp(new Color('#ffffff'), 0.45))
        kerucut.setColorAt(i, warna(i, n))
      })
      kerucut.renderOrder = 6
      for (const m of [kepala, lensa, kerucut]) {
        m.instanceMatrix.setUsage(DynamicDrawUsage)
        m.frustumCulled = false
        grup.add(m)
      }
      const halo = pijarTitik(p, p.map((_, i) => warna(i, n)), 1.05, 0.75, peta)
      halo.renderOrder = 7
      grup.add(halo)
      return { titik: p, kepala, lensa, sinar: kerucut }
    }
    this.depan = baris(titik.depan, this.sinarDepan, this.grup)
    this.belakang = baris(titik.belakang, this.sinarBelakang, this.grupBelakang)
    this.kolam = new InstancedMesh(new PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: peta, transparent: true, opacity: 0.5, depthWrite: false, blending: AdditiveBlending, toneMapped: false }), titik.depan.length)
    titik.depan.forEach((_, i) => this.kolam.setColorAt(i, warna(i, titik.depan.length)))
    this.kolam.frustumCulled = false
    this.kolam.renderOrder = 5
    this.grup.add(this.kolam, this.grupBelakang)
    this.gerak(0)
    this.suasana(false)
  }

  private arahkan(b: Baris, i: number, ke: Vector3, lebar: number) {
    const dari = new Vector3(...b.titik[i]!)
    const arah = ke.clone().sub(dari)
    const panjang = arah.length()
    const q = new Quaternion().setFromUnitVectors(BAWAH, arah.normalize())
    const m = new Matrix4().compose(dari, q, SATU)
    b.kepala.setMatrixAt(i, m)
    b.lensa.setMatrixAt(i, m)
    b.sinar.setMatrixAt(i, new Matrix4().compose(dari.addScaledVector(arah, 0.2), q, new Vector3(lebar, panjang - 0.2, lebar)))
  }

  /** Point every head where it looks after `t` seconds; 0 = the still picture for the plan. */
  gerak(t: number) {
    const n = this.depan.titik.length
    for (let i = 0; i < n; i++) {
      const [x, z] = arahBeam(i, n, t)
      this.arahkan(this.depan, i, new Vector3(x, TINGGI_PANGGUNG, z), 0.46)
      this.kolam.setMatrixAt(i, new Matrix4().makeTranslation(x, TINGGI_PANGGUNG + 0.02, z))
    }
    const m = this.belakang.titik.length
    for (let i = 0; i < m; i++) {
      const u = i / (m - 1) * 2 - 1
      const [x, y, z] = this.belakang.titik[i]!
      this.arahkan(this.belakang, i, new Vector3(x + u * 7 + Math.sin(t * 0.5 + i) * 2.2, y - 1.4 + Math.sin(t * 0.38 + i * 1.9) * 1.5, z + 17), 0.95)
    }
    for (const b of [this.depan, this.belakang]) for (const x of [b.kepala, b.lensa, b.sinar]) x.instanceMatrix.needsUpdate = true
    this.kolam.instanceMatrix.needsUpdate = true
  }

  /** `duduk` = seen from a seat, with the house lights down. */
  suasana(duduk: boolean) {
    this.grupBelakang.visible = duduk
    this.sinarDepan.uniforms.uKuat!.value = duduk ? 0.75 : 0.85
    ;(this.kolam.material as MeshBasicMaterial).opacity = duduk ? 0.6 : 0.5
  }

  buang() {
    this.grup.traverse((o) => {
      const m = o as InstancedMesh
      m.geometry?.dispose()
      ;(m.material as Material | undefined)?.dispose()
      if (m.isInstancedMesh) m.dispose()
    })
  }
}
