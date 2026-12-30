// The camera of the 3D plan and every way to move it.
//
//   one finger / left drag     turn around the hall (in a seat: look around)
//   two fingers / right drag   slide over the floor
//   pinch / wheel              nearer and further, towards the cursor (Ctrl + wheel inside a form)
//   W A S D / arrows           slide over the floor
//   tap, double tap            handed to the caller; a drag is never a tap
//
// Two modes: 'jelajah' orbits a point on the floor, 'kursi' sits in a chair.
import type { PerspectiveCamera } from 'three'
import { Euler, MathUtils, Vector3 } from 'three'

export interface Sensitivitas { putar: number, geser: number, zoom: number }
/** Orbit: `azimut` 0 looks at the stage, `polar` 0 looks straight down. */
export interface Orbit { x: number, y: number, z: number, jarak: number, azimut: number, polar: number }
/** Seated: `yaw` 0 looks at the stage wall, `pitch` up is positive. */
export interface Duduk { x: number, y: number, z: number, yaw: number, pitch: number, fov: number }

const FOV_JELAJAH = 40
const GESER_KLIK = { mouse: 6, touch: 12 }
export const JEDA_KLIK_DUA = 330
const TOMBOL: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
}
const lembut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

/** Part of a flight, 0–1: from when to when something moves. */
type Jendela = readonly [mulai: number, akhir: number]
/** In or out of a seat: the way there and the turn of the head each have their own time. */
interface Selam { yaw: number, pitch: number, dYaw: number, dPitch: number, pindah: Jendela, tengok: Jendela }
const bagian = (t: number, [a, b]: Jendela) => lembut(MathUtils.clamp((t - a) / (b - a), 0, 1))

interface Terbang { selam?: Selam, t: number, lama: number, dariPos: Vector3, dariLihat: Vector3, dariFov: number, kePos: Vector3, keLihat: Vector3, keFov: number, lengkung: number, selesai: () => void }

export class KendaliKamera {
  readonly kamera: PerspectiveCamera
  readonly fovJelajah = FOV_JELAJAH
  sensitif: Sensitivitas = { putar: 1, geser: 1, zoom: 1 }
  mode: 'jelajah' | 'kursi' = 'jelajah'
  /** where the orbit point may go, metres */
  batas = { x0: -20, x1: 19, z0: 0, z1: 26 }
  jarakMin = 1.5
  jarakMaks = 78
  /** jump instead of fly (prefers-reduced-motion) */
  langsung = false
  /** false = the plan is part of a longer page: a plain scroll moves the page, Ctrl + scroll (or a pinch) the camera */
  rodaBebas = true

  /** every tap, at once: whoever listens decides whether it can wait for a second one */
  saatKlik: (x: number, y: number) => void = () => {}
  /** a second tap close behind the first; false = not the same thing, so it counts as a tap of its own */
  saatKlikDua: (x: number, y: number) => boolean = () => false
  /** mouse over the canvas; null = it left */
  saatArah: (p: { x: number, y: number } | null) => void = () => {}
  /** something moved: a new frame is needed */
  saatUbah: () => void = () => {}
  /** a plain scroll was left to the page (`rodaBebas` false) */
  saatRodaDitahan: () => void = () => {}

  private kini: Orbit = { x: 0, y: 0, z: 11, jarak: 34, azimut: 0, polar: 0.75 }
  private tuju: Orbit = { ...this.kini }
  private duduk: Duduk = { x: 0, y: 1.2, z: 10, yaw: 0, pitch: 0, fov: 62 }
  private dudukTuju: Duduk = { ...this.duduk }
  private terbang: Terbang | null = null

  private el: HTMLElement | null = null
  private wadah: HTMLElement | null = null
  private jari = new Map<number, { x: number, y: number }>()
  private mulai = { x: 0, y: 0, t: 0 }
  private bergerak = false
  private tombolGeser = false
  private ketukLalu: { x: number, y: number, t: number } | null = null
  private ditekan = new Set<string>()

  constructor(kamera: PerspectiveCamera) {
    this.kamera = kamera
    this.terapkan()
  }

  // ── asking for a view ──────────────────────────────────────────────────────

  get terbangSekarang() {
    return this.terbang !== null
  }

  /** How far the flight is, 0–1; 1 when there is none. */
  get kemajuan() {
    return this.terbang ? this.terbang.t : 1
  }

  /** The orbit view being shown or flown to. */
  get orbit(): Orbit {
    return { ...this.tuju }
  }

  /** Set the orbit view at once, without a flight. */
  pasangOrbit(o: Orbit) {
    this.terbang = null
    this.mode = 'jelajah'
    this.tuju = this.jepit({ ...o })
    this.kini = { ...this.tuju }
    this.terapkan()
    this.saatUbah()
  }

  keOrbit(o: Orbit, lama = 1.1): Promise<void> {
    const tujuan = this.jepit({ ...o })
    // the short way round
    tujuan.azimut = this.kini.azimut + MathUtils.euclideanModulo(tujuan.azimut - this.kini.azimut + Math.PI, 2 * Math.PI) - Math.PI
    // up from a seat: look down first, then rise
    const selam = this.mode === 'kursi' ? this.selam(tujuan.azimut, tujuan.polar - Math.PI / 2, [0.12, 1], [0, 0.6]) : undefined
    return this.lepasLandas(posOrbit(tujuan), new Vector3(tujuan.x, tujuan.y, tujuan.z), FOV_JELAJAH, lama, selam, () => {
      this.mode = 'jelajah'
      this.kini = { ...tujuan }
      this.tuju = { ...tujuan }
    })
  }

  keKursi(d: Duduk, lama = 1.7): Promise<void> {
    const pos = new Vector3(d.x, d.y, d.z)
    // straight at the seat, which grows where it is on screen; only close by does the head come up to the stage
    const selam = this.mode === 'jelajah' ? this.selam(d.yaw, d.pitch, [0, 0.86], [0.42, 1]) : this.selam(d.yaw, d.pitch, [0, 1], [0, 1])
    return this.lepasLandas(pos, arahDuduk(d).multiplyScalar(8).add(pos), d.fov, lama, selam, () => {
      this.mode = 'kursi'
      this.duduk = { ...d }
      this.dudukTuju = { ...d }
    })
  }

  private selam(yaw: number, pitch: number, pindah: Jendela, tengok: Jendela): Selam {
    const e = new Euler().setFromQuaternion(this.kamera.quaternion, 'YXZ')
    // the short way round
    return { yaw: e.y, pitch: e.x, dYaw: MathUtils.euclideanModulo(yaw - e.y + Math.PI, 2 * Math.PI) - Math.PI, dPitch: pitch - e.x, pindah, tengok }
  }

  private lepasLandas(kePos: Vector3, keLihat: Vector3, keFov: number, lama: number, selam: Selam | undefined, tiba: () => void): Promise<void> {
    const dariPos = this.kamera.position.clone()
    const maju = new Vector3()
    this.kamera.getWorldDirection(maju)
    const dariLihat = this.mode === 'jelajah' ? new Vector3(this.kini.x, this.kini.y, this.kini.z) : maju.multiplyScalar(8).add(dariPos)
    this.terbang?.selesai()
    this.ditekan.clear()
    return new Promise((beres) => {
      const selesai = () => {
        this.terbang = null
        tiba()
        this.terapkan()
        this.saatUbah()
        beres()
      }
      if (this.langsung || lama <= 0) return selesai()
      const jauh = dariPos.distanceTo(kePos)
      this.terbang = { selam, t: 0, lama, dariPos, dariLihat, dariFov: this.kamera.fov, kePos, keLihat, keFov, lengkung: Math.min(3, jauh * 0.08), selesai }
      this.saatUbah()
    })
  }

  /** Zoom buttons. >1 = further away. */
  zoom(kali: number) {
    if (this.mode === 'kursi') this.dudukTuju.fov = MathUtils.clamp(this.dudukTuju.fov * kali, 22, 85)
    else this.tuju = this.jepit({ ...this.tuju, jarak: this.tuju.jarak * kali })
    this.saatUbah()
  }

  // ── each frame ─────────────────────────────────────────────────────────────

  /** Move on by `dt` seconds; true while there is more to come. A flight keeps real time, also on a slow machine. */
  perbarui(dt: number): boolean {
    if (this.terbang) {
      const f = this.terbang
      f.t = Math.min(1, f.t + dt / f.lama)
      if (f.selam) {
        const { yaw, pitch, dYaw, dPitch, pindah, tengok } = f.selam
        const k = bagian(f.t, tengok)
        this.kamera.position.lerpVectors(f.dariPos, f.kePos, bagian(f.t, pindah))
        this.kamera.rotation.set(pitch + dPitch * k, yaw + dYaw * k, 0, 'YXZ')
        this.setFov(MathUtils.lerp(f.dariFov, f.keFov, k))
        if (f.t >= 1) f.selesai()
        return true
      }
      const e = lembut(f.t)
      this.kamera.position.lerpVectors(f.dariPos, f.kePos, e)
      this.kamera.position.y += Math.sin(Math.PI * e) * f.lengkung
      this.kamera.up.set(0, 1, 0)
      this.kamera.lookAt(new Vector3().lerpVectors(f.dariLihat, f.keLihat, e))
      this.setFov(MathUtils.lerp(f.dariFov, f.keFov, e))
      if (f.t >= 1) f.selesai()
      return true
    }
    if (this.ditekan.size && this.mode === 'jelajah') {
      let sx = 0
      let sy = 0
      for (const t of this.ditekan) {
        sx += TOMBOL[t]![0]
        sy += TOMBOL[t]![1]
      }
      const laju = Math.max(2.5, this.tuju.jarak * 0.62) * Math.min(dt, 0.05) * this.sensitif.geser
      this.geserLantai(sx * laju, sy * laju)
    }
    const k = 1 - Math.exp(-dt * 14)
    let sisa: number
    if (this.mode === 'jelajah') {
      sisa = susul(this.kini, this.tuju, k, ['x', 'y', 'z', 'jarak', 'azimut', 'polar'])
    }
    else {
      sisa = susul(this.duduk, this.dudukTuju, k, ['yaw', 'pitch', 'fov'])
    }
    this.terapkan()
    return sisa > 1e-4 || this.ditekan.size > 0
  }

  private terapkan() {
    this.kamera.up.set(0, 1, 0)
    if (this.mode === 'jelajah') {
      this.kamera.position.copy(posOrbit(this.kini))
      this.kamera.lookAt(this.kini.x, this.kini.y, this.kini.z)
      this.setFov(FOV_JELAJAH)
    }
    else {
      const p = new Vector3(this.duduk.x, this.duduk.y, this.duduk.z)
      this.kamera.position.copy(p)
      this.kamera.lookAt(arahDuduk(this.duduk).add(p))
      this.setFov(this.duduk.fov)
    }
  }

  private setFov(fov: number) {
    if (Math.abs(this.kamera.fov - fov) < 1e-3) return
    this.kamera.fov = fov
    this.kamera.updateProjectionMatrix()
  }

  private jepit(o: Orbit): Orbit {
    const b = this.batas
    o.x = MathUtils.clamp(o.x, b.x0, b.x1)
    o.z = MathUtils.clamp(o.z, b.z0, b.z1)
    o.jarak = MathUtils.clamp(o.jarak, this.jarakMin, this.jarakMaks)
    // never under the floor, never quite level with it
    o.polar = MathUtils.clamp(o.polar, 0.02, Math.min(1.48, Math.acos(Math.min(0.99, 0.35 / o.jarak))))
    return o
  }

  /** Slide the orbit point: metres to the right and away from the viewer. */
  private geserLantai(kanan: number, maju: number) {
    const a = this.tuju.azimut
    this.tuju = this.jepit({
      ...this.tuju,
      x: this.tuju.x + Math.cos(a) * kanan - Math.sin(a) * maju,
      z: this.tuju.z - Math.sin(a) * kanan - Math.cos(a) * maju,
    })
  }

  // ── fingers, mouse, keys ───────────────────────────────────────────────────

  /** `el` = the canvas, `wadah` = the box whose keys count (its buttons included). */
  pasang(el: HTMLElement, wadah: HTMLElement) {
    this.el = el
    this.wadah = wadah
    el.addEventListener('pointerdown', this.turun)
    el.addEventListener('pointermove', this.gerak)
    el.addEventListener('pointerup', this.naik)
    el.addEventListener('pointercancel', this.naik)
    el.addEventListener('pointerleave', this.pergi)
    el.addEventListener('wheel', this.roda, { passive: false })
    el.addEventListener('contextmenu', this.cegah)
    wadah.addEventListener('keydown', this.tekan)
    wadah.addEventListener('keyup', this.lepasTombol)
    wadah.addEventListener('focusout', this.lupaTombol)
  }

  lepas() {
    const { el, wadah } = this
    if (!el || !wadah) return
    el.removeEventListener('pointerdown', this.turun)
    el.removeEventListener('pointermove', this.gerak)
    el.removeEventListener('pointerup', this.naik)
    el.removeEventListener('pointercancel', this.naik)
    el.removeEventListener('pointerleave', this.pergi)
    el.removeEventListener('wheel', this.roda)
    el.removeEventListener('contextmenu', this.cegah)
    wadah.removeEventListener('keydown', this.tekan)
    wadah.removeEventListener('keyup', this.lepasTombol)
    wadah.removeEventListener('focusout', this.lupaTombol)
    this.el = null
    this.wadah = null
  }

  private cegah = (e: Event) => e.preventDefault()

  private titik(e: { clientX: number, clientY: number }) {
    const r = this.el!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  private turun = (e: PointerEvent) => {
    this.el?.focus({ preventScroll: true })
    try {
      this.el?.setPointerCapture?.(e.pointerId)
    }
    catch {
      // the finger is already gone: the drag simply ends at the edge
    }
    const p = this.titik(e)
    this.jari.set(e.pointerId, p)
    if (this.jari.size === 1) {
      this.mulai = { ...p, t: e.timeStamp }
      this.bergerak = false
      this.tombolGeser = e.button === 1 || e.button === 2 || e.shiftKey
    }
    // a second finger turns the gesture into sliding: no tap comes out of it
    else this.bergerak = true
    if (e.button === 1) e.preventDefault()
  }

  private gerak = (e: PointerEvent) => {
    const lama = this.jari.get(e.pointerId)
    const p = this.titik(e)
    if (!lama) {
      if (e.pointerType === 'mouse') this.saatArah(p)
      return
    }
    if (this.jari.size === 1) {
      const batas = e.pointerType === 'mouse' ? GESER_KLIK.mouse : GESER_KLIK.touch
      if (!this.bergerak && Math.hypot(p.x - this.mulai.x, p.y - this.mulai.y) > batas) {
        this.bergerak = true
        this.saatArah(null)
        // start from here, so the view does not jump by the dead zone
        this.jari.set(e.pointerId, p)
        return
      }
      if (this.bergerak) {
        if (this.tombolGeser) this.geserLayar(p.x - lama.x, p.y - lama.y)
        else this.putar(p.x - lama.x, p.y - lama.y)
      }
      this.jari.set(e.pointerId, p)
    }
    else if (this.jari.size === 2) {
      const lain = [...this.jari].find(([id]) => id !== e.pointerId)![1]
      const jarakLalu = Math.hypot(lama.x - lain.x, lama.y - lain.y)
      const jarakKini = Math.hypot(p.x - lain.x, p.y - lain.y)
      // the middle of the two fingers moves half as far as the one that moved
      this.geserLayar((p.x - lama.x) / 2, (p.y - lama.y) / 2)
      if (jarakLalu > 8 && jarakKini > 8) this.zoomKe((lama.x + lain.x) / 2, (lama.y + lain.y) / 2, (jarakLalu / jarakKini) ** this.sensitif.zoom)
      this.jari.set(e.pointerId, p)
    }
  }

  private naik = (e: PointerEvent) => {
    if (!this.jari.delete(e.pointerId)) return
    if (this.jari.size) return
    const p = this.titik(e)
    if (e.type === 'pointerup' && !this.bergerak && !this.tombolGeser && e.timeStamp - this.mulai.t < 600) this.ketuk(p.x, p.y, e.timeStamp)
    this.bergerak = false
  }

  private pergi = () => {
    if (!this.jari.size) this.saatArah(null)
  }

  private ketuk(x: number, y: number, t: number) {
    const lalu = this.ketukLalu
    this.ketukLalu = null
    if (lalu && t - lalu.t < JEDA_KLIK_DUA && Math.hypot(x - lalu.x, y - lalu.y) < 28 && this.saatKlikDua(x, y)) return
    this.ketukLalu = { x, y, t }
    this.saatKlik(x, y)
  }

  private putar(dx: number, dy: number) {
    if (this.terbang) return
    const s = this.sensitif.putar
    if (this.mode === 'kursi') {
      // the picture follows the finger, slower when zoomed in
      const r = MathUtils.degToRad(this.duduk.fov) / Math.max(200, this.el?.clientHeight ?? 600)
      this.dudukTuju.yaw += dx * r * s
      this.dudukTuju.pitch = MathUtils.clamp(this.dudukTuju.pitch + dy * r * s, -1.25, 1.25)
    }
    else {
      this.tuju = this.jepit({ ...this.tuju, azimut: this.tuju.azimut - dx * 0.0055 * s, polar: this.tuju.polar - dy * 0.0045 * s })
    }
    this.saatUbah()
  }

  /** Slide by a drag on screen: the floor stays under the finger. */
  private geserLayar(dx: number, dy: number) {
    if (this.terbang || this.mode === 'kursi') return
    const perPx = 2 * this.tuju.jarak * Math.tan(MathUtils.degToRad(FOV_JELAJAH / 2)) / Math.max(200, this.el?.clientHeight ?? 600)
    const s = this.sensitif.geser
    this.geserLantai(-dx * perPx * s, dy * perPx / Math.max(0.35, Math.cos(this.tuju.polar)) * s)
    this.saatUbah()
  }

  private roda = (e: WheelEvent) => {
    if (!this.rodaBebas && !e.ctrlKey && !e.metaKey) return this.saatRodaDitahan()
    e.preventDefault()
    if (this.terbang) return
    const p = this.titik(e)
    const d = MathUtils.clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1) * (e.ctrlKey ? 4 : 1), -400, 400)
    this.zoomKe(p.x, p.y, Math.exp(d * 0.0011 * this.sensitif.zoom))
  }

  /** Zoom so that the spot of floor under (x, y) stays there. */
  private zoomKe(x: number, y: number, kali: number) {
    if (this.terbang) return
    if (this.mode === 'kursi') return this.zoom(kali)
    const jarak = MathUtils.clamp(this.tuju.jarak * kali, this.jarakMin, this.jarakMaks)
    const f = jarak / this.tuju.jarak
    const p = this.lantaiDi(x, y)
    this.tuju = this.jepit({
      ...this.tuju,
      jarak,
      ...(p && f < 1 ? { x: p.x + (this.tuju.x - p.x) * f, z: p.z + (this.tuju.z - p.z) * f } : {}),
    })
    this.saatUbah()
  }

  /** The point of the orbit's floor under a spot on the canvas. */
  private lantaiDi(x: number, y: number): Vector3 | null {
    const el = this.el
    if (!el) return null
    const v = new Vector3((x / el.clientWidth) * 2 - 1, 1 - (y / el.clientHeight) * 2, 0.5).unproject(this.kamera).sub(this.kamera.position)
    if (v.y > -1e-3) return null
    const t = (this.kini.y - this.kamera.position.y) / v.y
    return t > 0 && t < 400 ? v.multiplyScalar(t).add(this.kamera.position) : null
  }

  private tekan = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !(e.code in TOMBOL) || mengetik(e.target)) return
    e.preventDefault()
    this.ditekan.add(e.code)
    this.saatUbah()
  }

  private lepasTombol = (e: KeyboardEvent) => {
    this.ditekan.delete(e.code)
  }

  private lupaTombol = () => this.ditekan.clear()
}

const mengetik = (t: EventTarget | null) => Boolean((t as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable="true"], [role="slider"]'))

export function posOrbit(o: Orbit): Vector3 {
  const s = Math.sin(o.polar)
  return new Vector3(o.x + o.jarak * s * Math.sin(o.azimut), o.y + o.jarak * Math.cos(o.polar), o.z + o.jarak * s * Math.cos(o.azimut))
}
export function arahDuduk(d: Pick<Duduk, 'yaw' | 'pitch'>): Vector3 {
  const c = Math.cos(d.pitch)
  return new Vector3(-Math.sin(d.yaw) * c, Math.sin(d.pitch), -Math.cos(d.yaw) * c)
}

/** Ease `kini` towards `tuju`; returns the largest step still to go. */
function susul<T extends object>(kini: T, tuju: T, k: number, kunci: (keyof T)[]): number {
  let sisa = 0
  for (const n of kunci) {
    const a = kini[n] as number
    const b = tuju[n] as number
    const d = b - a
    sisa = Math.max(sisa, Math.abs(d))
    ;(kini[n] as number) = Math.abs(d) < 1e-4 ? b : a + d * k
  }
  return sisa
}
