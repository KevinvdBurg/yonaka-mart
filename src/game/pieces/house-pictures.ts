// The three pictures of the house on the stairs, each a floor taller than the last (tools/blender/scenes/brush.py, `tower`). Baked with the
// wall they had a few dots a centimetre and stood there in blocks from close by: here they are painted again, on a sheet of their own. The
// paper and the light on it are those of the wall: every corner takes the paint of a bare spot of its own picture. Shop coordinates.
import * as THREE from 'three/webgpu'
import { attribute, color, texture } from 'three/tsl'
import { drawn, noise, type V3 } from './kit'
import { cloth } from './mend'

/** Middle of each picture, its size, and how high above its foot the paper is bare. */
const BACK = -4.62 + 0.014 + 0.0255 + 0.001, HUNG = [{ x: 3.02, w: 0.3, h: 0.36, bare: 0.75 }, { x: 2.42, w: 0.32, h: 0.42, bare: 0.92 }, { x: 1.78, w: 0.32, h: 0.5, bare: 1.15 }].map((p) => ({ ...p, y: ((3.6 - p.x) / (2.85 / 14)) * (3.2 / 15) + 1.65 + p.h / 2 }))
const PX = 480, HIGH = 780, PAPER = '#f1e4c6'
type P = [number, number]

function paintHouse(x: CanvasRenderingContext2D, n: number, h: number) {
  let dice = n * 97 + 5; const any = () => noise(dice++), at = ([a, b]: P): P => [a * PX, (h - b) * PX]
  const along = (p: P[]) => { const c = new THREE.CatmullRomCurve3(p.map(([a, b]) => new THREE.Vector3(a, b, 0)), false, 'centripetal'); return c.getPoints(40) }
  /** A filled wash, a little uneven at its edge and in its tone. */
  const wash = (p: P[], tone: string, k = 0.9) => {
    x.save(); x.beginPath(); p.forEach((a, i) => { const b = p[(i + 1) % p.length]!; for (let u = 0; u < 1; u += 0.125) { const [X, Y] = at([a[0] + (b[0] - a[0]) * u + (any() - 0.5) * 0.004, a[1] + (b[1] - a[1]) * u + (any() - 0.5) * 0.004]); if (i || u) x.lineTo(X, Y); else x.moveTo(X, Y) } })
    x.closePath(); x.globalAlpha = k; x.fillStyle = tone; x.fill(); x.clip()
    for (let i = 0; i < 26; i++) { const [X, Y] = at([any(), any() * h]); x.globalAlpha = 0.1; x.strokeStyle = i % 2 ? '#fff0cc' : '#2a1c20'; x.lineWidth = 8 + 22 * any(); x.beginPath(); x.moveTo(X - 90, Y); x.quadraticCurveTo(X, Y - 12, X + 90, Y + 8); x.stroke() }
    x.restore()
  }
  /** One pull of the brush: hairs side by side, which run dry toward the end. */
  const pull = (p: P[], wide: number, tone: string, dry = 0) => {
    const line = p.length > 2 ? along(p) : Array.from({ length: 41 }, (_, i) => new THREE.Vector3(p[0]![0] + ((p[1]![0] - p[0]![0]) * i) / 40, p[0]![1] + ((p[1]![1] - p[0]![1]) * i) / 40, 0)), hairs = Math.max(5, Math.round(wide * 210)); x.save(); x.strokeStyle = tone; x.lineCap = 'round'
    for (let j = 0; j < hairs; j++) {
      const side = ((j + 0.5) / hairs - 0.5) * 2, stop = 40 * (1 - dry * any() * 0.9), gap = dry ? 26 + any() * 14 : 99; x.lineWidth = ((wide * PX) / hairs) * 1.75; x.globalAlpha = 0.8 + 0.2 * any(); x.beginPath(); let off = true
      for (let i = 0; i <= stop; i++) {
        const a = line[Math.max(0, i - 1)]!, b = line[Math.min(40, i + 1)]!, L = Math.hypot(b.x - a.x, b.y - a.y) || 1, press = Math.min(1, 0.35 + i / 7, 0.25 + (40 - i) / 7) * wide * 0.5 * side
        if (i > gap && i < gap + 3) { off = true; continue }
        const [X, Y] = at([line[i]!.x - ((b.y - a.y) / L) * press, line[i]!.y + ((b.x - a.x) / L) * press]); if (off) x.moveTo(X, Y); else x.lineTo(X, Y); off = false
      }
      x.stroke()
    }
    x.restore()
  }
  x.fillStyle = PAPER; x.fillRect(0, 0, PX, h * PX)
  for (let i = 0; i < 60; i++) { x.globalAlpha = 0.05; x.fillStyle = i % 2 ? '#a8794a' : '#fffbe8'; x.beginPath(); x.ellipse(any() * PX, any() * h * PX, 10 + 60 * any(), 4 + 16 * any(), any() * 3, 0, 7); x.fill() } x.globalAlpha = 1
  const k = [1.3, 1.08, 1][n]!, [sx, sy] = at([0.8, h - 0.24]); let y = 0.17
  pull([[0.06, 0.15], [0.5, 0.13], [0.95, 0.16]], 0.06, '#6d8a4a', 0.5)
  x.globalAlpha = 0.9; x.fillStyle = '#e8836b'; x.beginPath(); for (let i = 0; i < 40; i++) { const r = 0.09 * PX * (1 + 0.025 * Math.sin(i * 1.1) + 0.015 * any()), a = (i / 40) * Math.PI * 2; x.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r) } x.fill(); x.globalAlpha = 1
  for (let f = 0; f <= n; f++) {
    const w = (0.27 - f * 0.045) * k, t = 0.2 * k, o = 0.48 + [0, 0.015, -0.012][f]!
    wash([[o - w, y], [o - w * 0.96, y + t], [o + w * 0.97, y + t * 1.02], [o + w, y - 0.004]], ['#b0714a', '#c98a5e', '#a9805a'][(f + n) % 3]!)
    pull([[o - w, y], [o - w * 0.96, y + t]], 0.018, '#3a2a30'); pull([[o + w * 0.97, y + t], [o + w, y]], 0.018, '#3a2a30')
    for (const s of f ? [0] : [-0.45, 0.45]) wash([[o + s * w - 0.05 * k, y + 0.055 * k], [o + s * w - 0.048 * k, y + 0.145 * k], [o + s * w + 0.052 * k, y + 0.15 * k], [o + s * w + 0.05 * k, y + 0.05 * k]], '#f2b544', 1)
    y += t; const r = w * 1.45
    wash([[o - r * 0.9, y + 0.02 * k], [o - r * 0.45, y + 0.1 * k], [o + r * 0.45, y + 0.1 * k], [o + r * 0.9, y + 0.02 * k]], '#34506a')
    pull([[o - r, y + 0.045 * k], [o - r * 0.7, y + 0.012 * k], [o, y + 0.02 * k], [o + r * 0.7, y + 0.008 * k], [o + r, y + 0.05 * k]], 0.05 * k, '#2a3047', 0.25); y += 0.075 * k
  }
  pull([[0.47, y + 0.02], [0.49, y + 0.08]], 0.022, '#2a3047')
}

/** Laid a millimetre in front of the pictures in the mesh of the stairs, under the red seal that stands proud of them. */
export function housePictures(stairs: THREE.Mesh) {
  const own = stairs.material as THREE.MeshBasicNodeMaterial
  const o = cloth(stairs, new THREE.Matrix4()).faces(HUNG.map(({ x, y, w, h, bare }) => {
    const W = w * 0.48, H = h * 0.485, up = y - H + bare * w * 0.96, at: V3[] = [[x - W, y - H, BACK], [x + W, y - H, BACK], [x + W, y + H, BACK], [x - W, y + H, BACK]]
    return { at, like: at.map(([X]) => [x + (X - x) * 0.88, up, BACK - 0.001] as V3) }
  }))
  const g = o.geometry, spots: number[] = [], tall = HUNG.map(({ w, h }) => (h * 0.97) / (w * 0.96)), p = g.attributes.position!
  for (let i = 0; i < p.count; i++) { const n = Math.floor(i / 6), { x, y, w, h } = HUNG[n]!, u = (p.getX(i) - x) / (w * 0.96) + 0.5, v = (p.getY(i) - y) / (h * 0.97) + 0.5; spots.push((n + THREE.MathUtils.clamp(u, 0.003, 0.997)) / 3, 1 - ((1 - THREE.MathUtils.clamp(v, 0.003, 0.997)) * tall[n]! * PX) / HIGH) }
  g.setAttribute('sheet', new THREE.Float32BufferAttribute(spots, 2))
  const art = drawn(PX * 3, HIGH, (x) => tall.forEach((h, n) => { x.save(); x.translate(n * PX, 0); x.beginPath(); x.rect(0, 0, PX, HIGH); x.clip(); paintHouse(x, n, h); x.restore() }))
  const m = new THREE.MeshBasicNodeMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, side: THREE.DoubleSide }); m.maskNode = own.maskNode
  m.colorNode = (own.colorNode as any).mul(texture(art, attribute('sheet', 'vec2') as any).rgb.div(color(PAPER) as any))
  o.material = m; o.name = 'house pictures'; return o
}
