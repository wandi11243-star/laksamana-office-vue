// Surfaces of the 3D hall, matched to the owner's photos. These are the colours
// of real wood, cloth and steel, not interface colours: those stay tokens in
// main.css, and the status colours of a seat are read from there (warnaToken).
//
// Every texture is painted here on a canvas: no image files to download.
import type { Material, Texture } from 'three'
import { AdditiveBlending, CanvasTexture, Color, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three'
import { acak } from './bangun'

/** A token of main.css as a three.js colour. */
export function warnaToken(nama: string): Color {
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--color-${nama}`).trim()
  return new Color(v || '#888888')
}

/** The house's ship for the signs; null when it cannot be loaded, the hall does without. */
export const muatLogo = () => new Promise<HTMLImageElement | null>((beres) => {
  const i = new Image()
  i.onload = () => beres(i)
  i.onerror = () => beres(null)
  i.src = '/mark.png'
})

function kanvas(w: number, h: number, lukis: (c: CanvasRenderingContext2D) => void, ulang?: [number, number]): CanvasTexture {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  lukis(el.getContext('2d')!)
  const t = new CanvasTexture(el)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  if (ulang) {
    t.wrapS = t.wrapT = RepeatWrapping
    // texture coordinates are metres: `ulang` = the metres one picture covers
    t.repeat.set(1 / ulang[0], 1 / ulang[1])
  }
  return t
}

/** Wood with the grain along U. */
function kayu(dasar: string, urat: string, benih: number, rapat: number, papan = 0): CanvasTexture {
  return kanvas(1024, 512, (c) => {
    const r = acak(benih)
    c.fillStyle = dasar
    c.fillRect(0, 0, 1024, 512)
    if (papan) {
      for (let y = 0; y < 512; y += 512 / papan) {
        c.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,220,170'},${0.04 + r() * 0.08})`
        c.fillRect(0, y, 1024, 512 / papan)
      }
    }
    for (let i = 0; i < rapat; i++) {
      const y = r() * 512
      const a = 4 + r() * 14
      const f = 0.004 + r() * 0.006
      const s = r() * 6
      c.strokeStyle = urat
      c.globalAlpha = 0.05 + r() * 0.22
      c.lineWidth = 0.5 + r() * 2.2
      // drawn three times, so the picture closes on itself top to bottom
      for (const geser of [-512, 0, 512]) {
        c.beginPath()
        for (let x = 0; x <= 1024; x += 32) c.lineTo(x, y + geser + a * Math.sin(2 * Math.PI * Math.round(f * 1024 / 2) * x / 1024 + s))
        c.stroke()
      }
    }
    c.globalAlpha = 1
    if (papan) {
      c.fillStyle = 'rgba(0,0,0,0.35)'
      for (let y = 0; y < 512; y += 512 / papan) c.fillRect(0, y, 1024, 1.5)
    }
  }, [2.4, 1.2])
}

function ubin(dasar: string, nat: string, benih: number): CanvasTexture {
  return kanvas(1024, 1024, (c) => {
    const r = acak(benih)
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        c.fillStyle = dasar
        c.fillRect(x * 256, y * 256, 256, 256)
        c.fillStyle = `rgba(${r() < 0.5 ? '90,70,45' : '255,255,255'},${r() * 0.07})`
        c.fillRect(x * 256, y * 256, 256, 256)
        for (let i = 0; i < 26; i++) {
          c.fillStyle = `rgba(120,100,75,${r() * 0.05})`
          c.beginPath()
          c.ellipse(x * 256 + r() * 256, y * 256 + r() * 256, 8 + r() * 46, 4 + r() * 16, r() * 3, 0, 7)
          c.fill()
        }
      }
    }
    c.strokeStyle = nat
    c.lineWidth = 3
    for (let i = 0; i <= 4; i++) {
      c.beginPath()
      c.moveTo(i * 256, 0)
      c.lineTo(i * 256, 1024)
      c.moveTo(0, i * 256)
      c.lineTo(1024, i * 256)
      c.stroke()
    }
  }, [2.4, 2.4])
}

function plester(dasar: string, benih: number): CanvasTexture {
  return kanvas(512, 512, (c) => {
    const r = acak(benih)
    c.fillStyle = dasar
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 130; i++) {
      c.fillStyle = `rgba(${r() < 0.55 ? '70,65,60' : '255,255,255'},${r() * 0.035})`
      c.beginPath()
      c.ellipse(r() * 512, r() * 512, 20 + r() * 90, 10 + r() * 50, r() * 3, 0, 7)
      c.fill()
    }
  }, [5, 5])
}

/** Expanded metal of the balcony rails: black diamonds on nothing. */
function jaring(): CanvasTexture {
  return kanvas(128, 64, (c) => {
    c.clearRect(0, 0, 128, 64)
    c.strokeStyle = '#17181a'
    c.lineWidth = 9
    for (const [a, b, d, e] of [[0, 32, 64, 0], [64, 0, 128, 32], [128, 32, 64, 64], [64, 64, 0, 32]] as const) {
      c.beginPath()
      c.moveTo(a, b)
      c.lineTo(d, e)
      c.stroke()
    }
  }, [0.12, 0.06])
}

/** The flower-punched seat of the round stools. */
function lubangBunga(): CanvasTexture {
  return kanvas(256, 256, (c) => {
    c.fillStyle = '#ffffff'
    c.beginPath()
    c.arc(128, 128, 127, 0, 7)
    c.fill()
    c.globalCompositeOperation = 'destination-out'
    const bunga = (x: number, y: number, r: number) => {
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5
        c.beginPath()
        c.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.3, r * 0.11, a, 0, 7)
        c.fill()
      }
      c.beginPath()
      c.arc(x, y, r * 0.13, 0, 7)
      c.fill()
    }
    bunga(128, 128, 44)
    for (let i = 0; i < 6; i++) bunga(128 + Math.cos(i * Math.PI / 3) * 78, 128 + Math.sin(i * Math.PI / 3) * 78, 36)
  })
}

/** What the LED wall shows between acts: the house's own name. */
function layarLed(logo: HTMLImageElement | null): CanvasTexture {
  return kanvas(1280, 720, (c) => {
    const g = c.createLinearGradient(0, 0, 1280, 720)
    g.addColorStop(0, '#0d2f63')
    g.addColorStop(0.55, '#0a1d44')
    g.addColorStop(1, '#3a1a4f')
    c.fillStyle = g
    c.fillRect(0, 0, 1280, 720)
    const r = acak(7)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(255,214,130,${r() * 0.3})`
      c.beginPath()
      c.arc(r() * 1280, r() * 720, 1 + r() * 4, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 5; i++) {
      c.strokeStyle = `rgba(245,196,90,${0.16 + i * 0.05})`
      c.lineWidth = 5
      c.beginPath()
      for (let x = 0; x <= 1280; x += 20) c.lineTo(x, 560 + i * 26 + Math.sin(x / 130 + i) * 24)
      c.stroke()
    }
    if (logo) c.drawImage(logo, 540, 88, 200, 200)
    c.textAlign = 'center'
    c.fillStyle = '#ffffff'
    c.font = '800 104px "Plus Jakarta Sans", "Noto Sans", sans-serif'
    c.fillText('Laksamana Muda', 640, 410)
    c.fillStyle = '#f5cf7a'
    c.font = '600 44px "Plus Jakarta Sans", "Noto Sans", sans-serif'
    c.fillText('Coffee & Live Space', 640, 480)
  })
}

function tandaLa(): CanvasTexture {
  return kanvas(512, 512, (c) => {
    c.clearRect(0, 0, 512, 512)
    c.fillStyle = '#c69a3e'
    c.beginPath()
    c.arc(256, 256, 254, 0, 7)
    c.fill()
    for (let ring = 0; ring < 4; ring++) {
      const r = 238 - ring * 17
      const n = Math.round(r / 5)
      for (let i = 0; i < n; i++) {
        const a = i * 2 * Math.PI / n + ring * 0.05
        c.fillStyle = ring % 2 ? '#7a5518' : '#fff1c4'
        c.beginPath()
        c.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 4.6, 0, 7)
        c.fill()
      }
    }
    c.fillStyle = '#5a4632'
    c.beginPath()
    c.arc(256, 256, 164, 0, 7)
    c.fill()
    c.strokeStyle = '#ffe9a8'
    c.lineWidth = 9
    c.stroke()
    c.fillStyle = '#fff3cf'
    c.font = 'italic 700 170px Georgia, serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('L·A', 250, 268)
  })
}

function bulan(): CanvasTexture {
  return kanvas(256, 256, (c) => {
    const r = acak(31)
    c.clearRect(0, 0, 256, 256)
    c.save()
    c.beginPath()
    c.arc(128, 128, 126, 0, 7)
    c.clip()
    c.fillStyle = '#f7f1df'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 34; i++) {
      const [x, y, s] = [r() * 256, r() * 256, 5 + r() * 26]
      c.fillStyle = `rgba(150,140,115,${0.12 + r() * 0.22})`
      c.beginPath()
      c.arc(x, y, s, 0, 7)
      c.fill()
    }
    c.restore()
  })
}

/** Painted canvases on the walls: colour fields that read as a painting from a chair, not copies of the real ones. */
function lukisan(benih: number, warna: string[]): CanvasTexture {
  return kanvas(256, 340, (c) => {
    const r = acak(benih)
    c.fillStyle = warna[0]!
    c.fillRect(0, 0, 256, 340)
    for (let i = 0; i < 46; i++) {
      c.fillStyle = warna[1 + Math.floor(r() * (warna.length - 1))]!
      c.globalAlpha = 0.25 + r() * 0.5
      c.beginPath()
      c.ellipse(r() * 256, r() * 340, 10 + r() * 60, 8 + r() * 30, r() * 3, 0, 7)
      c.fill()
    }
    c.globalAlpha = 1
  })
}

/** A sign: one line of words on a flat colour; `h` = its height for a width of 512. */
export function papanTulisan(teks: string, tulis: string, latar: string, h = 112, huruf = '700 56px "Plus Jakarta Sans", "Noto Sans", sans-serif'): CanvasTexture {
  return kanvas(512, h, (c) => {
    c.fillStyle = latar
    c.fillRect(0, 0, 512, h)
    c.fillStyle = tulis
    c.font = huruf
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(teks, 256, h / 2 + 4, 480)
  })
}

/** Lamp light with a soft edge; tinted by whoever uses it. */
export function lingkarPijar(): CanvasTexture {
  return kanvas(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [s, a] of [[0, 1], [0.16, 0.62], [0.42, 0.2], [0.72, 0.05], [1, 0]] as const) g.addColorStop(s, `rgba(255,255,255,${a})`)
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}

/** The old map behind the bar, with the house's ship and name burnt into it. */
function petaTua(logo: HTMLImageElement | null): CanvasTexture {
  return kanvas(1024, 468, (c) => {
    const r = acak(83)
    const g = c.createRadialGradient(512, 234, 60, 512, 234, 640)
    g.addColorStop(0, '#dfb469')
    g.addColorStop(0.55, '#b67c35')
    g.addColorStop(1, '#5d3414')
    c.fillStyle = g
    c.fillRect(0, 0, 1024, 468)
    for (let i = 0; i < 150; i++) {
      c.fillStyle = `rgba(${r() < 0.6 ? '84,46,16' : '244,208,138'},${r() * 0.13})`
      c.beginPath()
      c.ellipse(r() * 1024, r() * 468, 12 + r() * 90, 8 + r() * 46, r() * 3, 0, 7)
      c.fill()
    }
    c.strokeStyle = 'rgba(70,36,12,0.5)'
    c.lineWidth = 3
    for (let i = 0; i < 4; i++) {
      c.beginPath()
      let [x, y] = [r() * 1024, r() * 468]
      c.moveTo(x, y)
      for (let k = 0; k < 14; k++) c.lineTo(x += (r() - 0.45) * 80, y += (r() - 0.5) * 60)
      c.stroke()
    }
    c.fillStyle = '#2b180a'
    c.textAlign = 'center'
    if (logo) {
      const s = document.createElement('canvas')
      s.width = s.height = 190
      const k = s.getContext('2d')!
      k.drawImage(logo, 0, 0, 190, 190)
      k.globalCompositeOperation = 'source-in'
      k.fillStyle = '#2b180a'
      k.fillRect(0, 0, 190, 190)
      c.drawImage(s, 417, 28)
    }
    c.font = '700 92px Georgia, serif'
    c.fillText('LAKSAMANA', 512, 306)
    c.fillText('MUDA', 512, 396)
  })
}

/** The printed plan of the hall taped to the operator's booth. */
function denahTempel(): CanvasTexture {
  return kanvas(256, 216, (c) => {
    c.fillStyle = '#f3eccb'
    c.fillRect(0, 0, 256, 216)
    c.fillStyle = '#9ed27a'
    c.fillRect(42, 34, 172, 124)
    c.fillStyle = '#2a2620'
    c.fillRect(92, 14, 72, 34)
    c.fillStyle = '#7c9bb5'
    for (let i = 0; i < 9; i++) {
      c.fillRect(14, 34 + i * 14, 14, 9)
      c.fillRect(228, 34 + i * 14, 14, 9)
    }
    for (let i = 0; i < 14; i++) c.fillRect(20 + i * 16, 176, 10, 14)
  })
}

export type KumpulanBahan = Map<string, Material>

/** Everything the building and the tables are made of, by name. */
export function buatBahan(logo: HTMLImageElement | null): KumpulanBahan {
  const b: KumpulanBahan = new Map()
  const std = (nama: string, warna: string, kasar: number, lain: Partial<MeshStandardMaterial> = {}) => {
    const m = new MeshStandardMaterial({ color: warna, roughness: kasar, metalness: 0 })
    Object.assign(m, lain)
    b.set(nama, m)
  }
  /** lit from within: signs, lamps, screens */
  const nyala = (nama: string, warna: string, map?: Texture, lain: Partial<MeshBasicMaterial> = {}) => {
    const m = new MeshBasicMaterial({ color: warna, map: map ?? null, toneMapped: false })
    Object.assign(m, lain)
    b.set(nama, m)
  }
  const putih = '#ffffff'

  // wood
  std('jati', putih, 0.34, { map: kayu('#94512a', '#4a1f0b', 3, 190) })
  std('jati-kaki', '#6f3c1f', 0.5)
  std('jati-samping', '#8a5230', 0.55)
  std('lapis', putih, 0.6, { map: kayu('#86664a', '#4c3422', 11, 420) })
  std('lapis-tepi', '#a37a50', 0.5)
  std('papan-gelap', putih, 0.62, { map: kayu('#4b3c31', '#1e1510', 17, 260, 4) })
  std('cokelat', putih, 0.6, { map: kayu('#8c5a41', '#5a3423', 23, 120) })
  std('cokelat-tepi', '#a08a63', 0.7)
  std('marmer', putih, 0.42, { map: kayu('#4a4c4e', '#8d9092', 29, 160) })
  // cloth, leather, plastic
  std('kulit', '#191718', 0.42)
  std('taplak', '#161517', 0.92, { side: DoubleSide })
  std('kuning', '#b39a1c', 0.9)
  std('plastik', '#eceae6', 0.45)
  std('oranye', '#f0901d', 0.4)
  std('tirai', '#0f1011', 0.98)
  std('tirai-hijau', '#173b31', 0.95)
  // steel
  std('besi', '#1b1c1f', 0.5, { metalness: 0.45 })
  std('baja', '#202226', 0.6, { metalness: 0.3 })
  std('krom', '#c9ccd0', 0.2, { metalness: 0.9 })
  std('emas', '#c89b3c', 0.32, { metalness: 0.75 })
  std('abu', '#6d7176', 0.6, { metalness: 0.2 })
  // everything in cat.ts: the colour comes with the shape
  std('cat', putih, 0.58, { vertexColors: true })
  std('hitam', '#121315', 0.75)
  // building
  std('lantai', putih, 0.38, { map: ubin('#d9d2c5', '#aaa294', 41) })
  std('lantai2', putih, 0.42, { map: ubin('#ddd4bf', '#b3a68a', 43) })
  std('dinding', putih, 0.9, { map: plester('#c6c3be', 47) })
  std('beton', putih, 0.85, { map: plester('#d6d4cf', 53) })
  std('dinding-bar', putih, 0.9, { map: plester('#b3b3b8', 97) })
  std('langit-bar', '#f1eee8', 0.95)
  std('anak-tangga', putih, 0.55, { map: plester('#cfc6b6', 59) })
  std('langit', '#26282b', 0.95)
  std('atap', '#1d1e20', 0.95)
  std('panggung', putih, 0.5, { map: plester('#23262b', 61) })
  std('gelap', '#0c0d0f', 1)
  std('dj', putih, 0.5, { map: plester('#4d5355', 67) })
  std('merah', '#4e1620', 0.55)
  std('drum', '#7c1220', 0.28, { metalness: 0.35 })
  std('pink', '#e2307c', 0.5)
  std('daun', '#4e8a35', 0.8, { side: DoubleSide })
  std('daun-tua', '#2c5e2a', 0.85, { side: DoubleSide })
  std('kaca', '#d5e8ee', 0.06, { transparent: true, opacity: 0.17, depthWrite: false, side: DoubleSide, metalness: 0.1 })
  std('kaca-malam', '#16222e', 0.15, { metalness: 0.4 })
  std('kerai', '#dcd8cf', 0.95, { side: DoubleSide })
  std('jaring', putih, 0.6, { map: jaring(), transparent: true, alphaTest: 0.12, side: DoubleSide, metalness: 0.3 })
  std('lukisan-1', putih, 0.8, { map: lukisan(71, ['#b8602a', '#e2a13c', '#2f5d3a', '#7c2f1a', '#f0d9a8']) })
  std('lukisan-2', putih, 0.8, { map: lukisan(73, ['#2a6b62', '#d2b25a', '#1c3f5a', '#e6e0c4', '#8b3b2a']) })
  std('lukisan-3', putih, 0.8, { map: lukisan(79, ['#c98a2b', '#3a2418', '#f1d27a', '#74451f', '#2a4a7a']) })
  std('peta-tua', putih, 0.75, { map: petaTua(logo) })
  std('poster-denah', putih, 0.8, { map: denahTempel() })
  std('es-krim', putih, 0.6, { map: papanTulisan('Es krim', '#ffffff', '#1d2454', 222, 'italic 700 104px Georgia, serif') })
  // light
  nyala('pijar', '#ffb45e', lingkarPijar(), { transparent: true, opacity: 0.55, depthWrite: false, blending: AdditiveBlending })
  nyala('putih-dingin', '#f2f7ff')
  nyala('hijau-neon', '#45ff86')
  nyala('snap', putih, papanTulisan('SNAP BABY SNAP', '#161412', '#fff3d2'))
  nyala('roti-tulis', putih, papanTulisan('Bakery', '#5a2b10', '#f4b63c', 170, 'italic 800 104px "Plus Jakarta Sans", "Noto Sans", sans-serif'))
  nyala('kasir', putih, papanTulisan('CASHIER', '#ffffff', '#3f9ad6', 316, '800 96px "Plus Jakarta Sans", "Noto Sans", sans-serif'))
  nyala('led', putih, layarLed(logo))
  nyala('lampu', '#ffd9a0')
  nyala('lampu-tangga', '#ffdf9c')
  nyala('neon', '#fdeff6')
  nyala('biru', '#4c86ff')
  nyala('tanda-la', putih, tandaLa(), { transparent: true })
  nyala('bulan', putih, bulan(), { transparent: true })
  nyala('masuk', putih, papanTulisan('Pintu masuk', '#ffffff', '#187574'))
  nyala('non-smoking', putih, papanTulisan('Ruang non-smoking', '#ffffff', '#2a2620'))
  if (logo) {
    const t = kanvas(256, 256, c => c.drawImage(logo, 0, 0, 256, 256))
    nyala('logo', putih, t, { transparent: true })
  }
  else nyala('logo', '#c89b3c')
  return b
}

/** Chair parts are painted per seat, so their own colour stays white. */
export function buatBahanKursi(): KumpulanBahan {
  const b: KumpulanBahan = new Map()
  const std = (nama: string, kasar: number, logam = 0, lain: Partial<MeshStandardMaterial> = {}) => {
    const m = new MeshStandardMaterial({ color: '#ffffff', roughness: kasar, metalness: logam })
    Object.assign(m, lain)
    b.set(nama, m)
  }
  std('kayu', 0.48)
  std('kain', 0.92)
  std('kulit', 0.4)
  std('logam', 0.45, 0.35)
  std('lubang', 0.5, 0.25, { map: lubangBunga(), alphaTest: 0.5, side: DoubleSide })
  return b
}

export function buangBahan(k: KumpulanBahan) {
  for (const m of k.values()) {
    const map = (m as MeshStandardMaterial).map
    map?.dispose()
    m.dispose()
  }
  k.clear()
}
