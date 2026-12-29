import { Matrix4, type Camera, type MeshBasicNodeMaterial } from 'three/webgpu'
import { float, materialOpacity, max, positionView, smoothstep, texture, uniform, vec4 } from 'three/tsl'
import { frames } from '../../engine/frame'
import type { stage } from './stage'
import type { Portrait } from '../portrait'
import { layout } from './group'
import { make } from '../print'

export type Painting = { night: number; hats: number; rooms: number; who: Promise<(Portrait | null)[]>; /** by name, and what each was given: for the print */ ids?: string[]; given?: Record<string, string[]> }
type Kind = 'paint' | 'windows' | 'floor'
const inked = new WeakMap<Portrait, { width: number; height: number; foot: number; below: number }>()

/**
 * The shop's right front window in shop metres (tools/blender/scenes/game_shop.py, front_wall): the glass inside its frame,
 * the bars across it, the short curtain that hangs before its head and the three bottles that stand before its foot.
 */
export const WINDOW = {
  z: 3.572, glass: [1.578, 0.918, 4.022, 2.262],
  /** The two uprights and the crossbar: x0, y0, x1, y1. */ bars: [[2.362, 0.9, 2.404, 2.3], [3.196, 0.9, 3.238, 2.3], [1.5, 1.938, 4.1, 1.982]],
  cloth: { z: 3.44, y: 2.112 },
  /** game_shop.py: unit(1.85, 3.5, '-z', .89), one bottle every 10 cm towards the door. */ bottles: { z: 3.5, each: [[1.818, 0.89, 1.882, 1.115], [1.718, 0.89, 1.782, 1.165], [1.618, 0.89, 1.682, 1.08]] },
}
/** 1 on the glass of that window and 0 on everything else, for a sheet that hangs before the eye: each of its points is looked through at the window. */
function glassOnly(camera: Camera) {
  const to = uniform(new Matrix4()).onRenderUpdate((_, self) => { (self.value as Matrix4).multiplyMatrices(frames.shop.inv, camera.matrixWorld) }) as any
  const eye = to.mul(vec4(0, 0, 0, 1)).xyz, way = to.mul(vec4(positionView, 0)).xyz
  const at = (z: number) => eye.add(way.mul(float(z).sub(eye.z).div(way.z))).xy, soft = 0.008
  const inside = (p: any, [x0, y0, x1, y1]: number[]) => smoothstep(x0! - soft, x0! + soft, p.x).mul(smoothstep(x1! - soft, x1! + soft, p.x).oneMinus()).mul(smoothstep(y0! - soft, y0! + soft, p.y)).mul(smoothstep(y1! - soft, y1! + soft, p.y).oneMinus())
  const glass = at(WINDOW.z), cloth = at(WINDOW.cloth.z), front = at(WINDOW.bottles.z)
  let dry: any = float(0)
  for (const b of WINDOW.bars) dry = max(dry, inside(glass, b))
  for (const b of WINDOW.bottles.each) dry = max(dry, inside(front, b))
  return inside(glass, WINDOW.glass).mul(smoothstep(WINDOW.cloth.y - soft, WINDOW.cloth.y + soft, cloth.y).oneMinus()).mul(dry.oneMinus()).mul(way.z.greaterThan(0).select(1, 0))
}

/** What one touch of the brush leaves, going to the right: hairs side by side, some full of paint and some nearly dry. */
let hairy: HTMLCanvasElement | undefined
function touching(brush: number) {
  const touch = document.createElement('canvas'), c = touch.getContext('2d')!, hairs = 46, seed = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
  touch.width = touch.height = brush * 2
  for (let i = 0; i < hairs; i++) {
    const v = ((i + 0.5) / hairs) * 2 - 1, edge = 1 - Math.abs(v) ** 3, long = brush * (0.42 + 0.3 * seed(i + 11)) * Math.sqrt(1 - v * v), y = brush + v * brush * 0.97, x = brush + (seed(i + 31) - 0.5) * brush * 0.3
    const g = c.createLinearGradient(x - long, 0, x + long, 0), full = edge * (seed(i + 51) < 0.24 ? 0.07 : 0.2 + 0.4 * seed(i + 71)), ink = '#000000' + Math.round(255 * full).toString(16).padStart(2, '0')
    g.addColorStop(0, '#00000000'); g.addColorStop(0.35, ink); g.addColorStop(0.65, ink); g.addColorStop(1, '#00000000')
    c.fillStyle = g; c.fillRect(x - long, y - brush / hairs, long * 2, (brush / hairs) * 2 * (0.8 + 0.5 * seed(i + 91)))
  }
  return touch
}

/**
 * Something the hand uncovers. The scroll is a sheet of paper on the desk; the mist and the mud lie
 * over the whole view, and what is wiped away shows the real shop behind it.
 */
export function paper(s: ReturnType<typeof stage>, kind: Kind, painting?: Painting, fov = 62, camera?: Camera) {
  // the mist's sheet is taller than the others: it has to reach past the top and the foot of a window of any shape
  const W = 800, H = kind === 'windows' ? 1100 : 480
  // the painting is printed at twice the size, so it stays sharp when held up
  const F = kind === 'paint' ? 2 : 1
  const sheet = () => { const c = document.createElement('canvas'); c.width = W * F; c.height = H * F; return c.getContext('2d')! }
  const veil = kind !== 'paint', face = sheet(), art = sheet()
  const { map, mesh } = s.surface(face.canvas, veil ? 1.44 : 0.53, veil ? (1.44 * H) / W : 0.318, veil)
  if (kind === 'windows' && camera) {
    const paint = mesh.material as MeshBasicNodeMaterial, drawn = texture(map)
    paint.colorNode = drawn.rgb; paint.opacityNode = drawn.a.mul(materialOpacity).mul(glassOnly(camera))
  }
  const scale = veil ? W / 1.44 : (W * F) / 0.53, brush = veil ? 66 : 72 * F
  /** A point of the shop on this sheet, from where it stands in the picture (-0.5..0.5, right and down) at the usual lens. */
  const lens = Math.tan((31 * Math.PI) / 180) / Math.tan((fov * Math.PI) / 360), spot = (x: number, y: number): [number, number] => [W / 2 + x * 769 * lens, 215 + y * 432.6 * lens]
  const seed = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
  /** The brush leaves the dark lines; the colour soaks in a breath later. */
  let pulls: { image: HTMLCanvasElement; /** seconds behind the brush */ wait: number; done: number }[] = []
  /** Where the brush went, which way, and when. */
  const trail: { x: number; y: number; way: number; at: number }[] = []
  let clock = 0, way = 0, finishing = -1, shown = 0
  const DRY = 0.75
  if (kind === 'paint') {
    face.scale(F, F); blank(face); face.setTransform(1, 0, 0, 1, 0, 0); art.scale(F, F); blank(art)
    const old = () => { pulls = [{ image: art.canvas, wait: 0, done: 0 }]; paintNight(art, painting) }
    if (!painting?.ids) old()
    else void make({ night: painting.night, ids: painting.ids, given: painting.given, hats: painting.hats, rooms: painting.rooms }).then((p) => {
      if (!p) return old()
      art.setTransform(1, 0, 0, 1, 0, 0); art.drawImage(p.final, 0, 0)
      pulls = [{ image: keyLines(p.colour, p.final), wait: 0, done: 0 }, { image: art.canvas, wait: 0.5, done: 0 }]
    }, old)
  }
  else if (kind === 'windows') mist(face)
  else mud(face)

  function blank(c: CanvasRenderingContext2D) {
    c.fillStyle = '#f9eacf'; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? '#b98f5a14' : '#fffaf018'; c.fillRect(seed(i) * W, seed(i + 9000) * H, 5 + 9 * seed(i + 70), 1.3) }
  }
  function mist(c: CanvasRenderingContext2D) {
    // the whole sheet: what stays dry is cut out of it by glassOnly
    const g = c.createLinearGradient(0, (H - 480) / 2, 0, (H + 480) / 2); g.addColorStop(0, '#a9c3cfd0'); g.addColorStop(1, '#dbe6e0ee'); c.fillStyle = g; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 180; i++) { // breath, in soft clouds
      const x = seed(i) * W, y = seed(i + 40) * H, r = 40 + 90 * seed(i + 80), b = c.createRadialGradient(x, y, 0, x, y, r)
      b.addColorStop(0, i % 3 ? '#f1f6ee24' : '#7f9fb42a'); b.addColorStop(1, '#ffffff00'); c.fillStyle = b; c.fillRect(x - r, y - r, r * 2, r * 2)
    }
    c.globalCompositeOperation = 'destination-out' // drops that have run down
    for (let i = 0; i < 26; i++) { let x = seed(i + 300) * W, y = seed(i + 340) * H * 0.7; const n = 20 + 60 * seed(i + 380); c.fillStyle = '#0000001f'; for (let k = 0; k < n; k++) { c.beginPath(); c.arc(x, y, 2.2 + (k > n - 4 ? 2 : 0), 0, 7); c.fill(); y += 3; x += (seed(i * 90 + k) - 0.5) * 1.6 } }
    c.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 260; i++) { c.fillStyle = '#ffffff50'; c.beginPath(); c.arc(seed(i + 500) * W, seed(i + 800) * H, 0.8 + 1.8 * seed(i + 60), 0, 7); c.fill() }
  }
  function mud(c: CanvasRenderingContext2D) {
    // only the floor gets dirty: not the shelves, the signs or the door
    c.beginPath(); for (const [x, y] of [[-0.74, 0.333], [-0.463, 0.21], [-0.2, 0.06], [-0.148, -0.167], [-0.092, -0.231], [0.092, -0.231], [0.222, 0.046], [0.463, 0.231], [0.74, 0.389], [0.74, 0.832], [-0.74, 0.832]] as const) c.lineTo(...spot(x, y)); c.closePath(); c.clip()
    for (let i = 0; i < 80; i++) {
      const x = seed(i) * W, y = H * (0.12 + 0.95 * seed(i + 40)), r = (30 + 95 * seed(i + 80)) * (0.4 + y / H), b = c.createRadialGradient(x, y, r * 0.2, x, y, r)
      b.addColorStop(0, '#2d221c4c'); b.addColorStop(0.8, '#2d221c30'); b.addColorStop(1, '#2d221c00'); c.fillStyle = b; c.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (let w = 0; w < 4; w++) for (let i = 0; i < 9; i++) { // muddy steps that came in and went out again
      const d = i / 8, y = 70 + d * d * 420, k = 0.35 + d * 1.15, x = 400 + (w * 210 - 320 + (i % 2) * 54 + 26 * Math.sin(i + w * 2)) * k
      c.save(); c.translate(x, y); c.rotate((seed(w * 9 + i) - 0.5) * 0.5); c.scale(k, k * 0.62); sole(c, i % 2 ? 1 : -1, w * 9 + i)
      c.restore()
    }
    for (let i = 0; i < 46; i++) { const y = H * (0.14 + 0.86 * seed(i + 700)), k = (0.35 + y / H) * (1 + 2.4 * seed(i + 760) ** 4); c.fillStyle = '#2a1c1488'; c.beginPath(); c.ellipse(seed(i + 730) * W, y, 2.6 * k, 1.5 * k, 0, 0, 7); c.fill() } // drops off the hem
    for (let i = 0; i < 20; i++) { const y = H * (0.2 + 0.8 * seed(i + 610)), k = 0.45 + y / H; c.save(); c.translate(seed(i + 600) * W, y); c.scale(k, k * 0.72); c.rotate(seed(i + 620) * 7); leaf(c, i); c.restore() }
  }
  /** The print of a boot: a waisted sole and a heel, the bars of the tread left clean, more pressed on the outside. */
  function sole(c: CanvasRenderingContext2D, side: number, n: number) {
    c.fillStyle = '#2a1c14' + ['b0', '96', '80'][n % 3]
    c.beginPath(); c.moveTo(-4 * side, -41); c.bezierCurveTo(12 * side, -40, 16 * side, -16, 10 * side, 9); c.lineTo(-8 * side, 9); c.bezierCurveTo(-8 * side, -8, -16 * side, -34, -4 * side, -41)
    c.moveTo(-8 * side, 17); c.lineTo(10 * side, 17); c.bezierCurveTo(13 * side, 40, -11 * side, 40, -8 * side, 17); c.fill()
    c.save(); c.globalCompositeOperation = 'destination-out'; c.strokeStyle = '#000000b0'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath()
    for (let y = -31; y < 5; y += 7.5) { c.moveTo(-7, y + 2); c.lineTo(0, y - 1.5); c.lineTo(7, y + 2) }
    c.moveTo(-5, 25); c.lineTo(6, 25); c.stroke(); c.restore()
  }
  /** What blew in with them: a maple leaf, a ginkgo fan, a plain leaf half curled. Each lies on its own small shadow. */
  function leaf(c: CanvasRenderingContext2D, i: number) {
    const kind = i % 3, [paint, vein] = [['#a8482a', '#6d2a1c'], ['#c79a3a', '#8a6322'], ['#8a5a34', '#573420']][kind]!
    const shape = (dx: number, dy: number) => {
      c.beginPath()
      if (kind === 0) for (let k = 0; k <= 10; k++) { const a = Math.PI * (0.62 + (k / 10) * 1.76) + Math.PI, r = k % 2 ? [15, 18, 20, 18, 15][(k - 1) / 2]! : 7; c.lineTo(dx + Math.sin(a) * r, dy - Math.cos(a) * r) }
      else if (kind === 1) { c.moveTo(dx, dy + 13); c.quadraticCurveTo(dx - 9, dy, dx - 17, dy - 4); c.quadraticCurveTo(dx - 12, dy - 14, dx - 2, dy - 13); c.lineTo(dx, dy - 7); c.lineTo(dx + 3, dy - 13); c.quadraticCurveTo(dx + 13, dy - 13, dx + 17, dy - 3); c.quadraticCurveTo(dx + 8, dy, dx, dy + 13) }
      else { c.moveTo(dx - 17, dy + 2); c.quadraticCurveTo(dx - 4, dy - 13, dx + 18, dy - 3); c.quadraticCurveTo(dx + 4, dy + 9, dx - 17, dy + 2) }
      c.closePath(); c.fill()
    }
    c.fillStyle = '#1c120e70'; shape(2.5, 3.5); c.fillStyle = paint!; shape(0, 0)
    c.strokeStyle = vein!; c.lineWidth = 1.3; c.lineCap = 'round'; c.beginPath()
    if (kind === 2) { c.moveTo(-23, 4); c.quadraticCurveTo(-4, -3, 12, -3) } else { c.moveTo(kind ? 1 : 0, 22); c.lineTo(0, kind ? 8 : 0); for (const a of kind ? [-0.8, -0.3, 0.3, 0.8] : [-1.5, -0.75, 0, 0.75, 1.5]) { c.moveTo(0, kind ? 10 : 2); c.lineTo(Math.sin(a) * 11, (kind ? 6 : 2) - Math.cos(a) * 11) } }
    c.stroke()
  }

  let px = (W * F) / 2, py = (H * F) / 2
  const cells = new Set<number>()
  function wipe(a: number, b: number) {
    const g = face.createRadialGradient(a, b, brush * 0.45, a, b, brush); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); face.fillStyle = g; face.fillRect(a - brush, b - brush, brush * 2, brush * 2)
  }
  /** The dark lines of the print by themselves, at half its size: wet ink is softer than the print. */
  function keyLines(colour: HTMLCanvasElement, whole: HTMLCanvasElement) {
    const read = (from: HTMLCanvasElement) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(from, 0, 0, W, H); return [c, g, g.getImageData(0, 0, W, H)] as const }
    const [, , a] = read(colour), [out, g, b] = read(whole), p = a.data, q = b.data
    for (let i = 0; i < q.length; i += 4) {
      const darker = p[i]! + p[i + 1]! + p[i + 2]! - q[i]! - q[i + 1]! - q[i + 2]!
      q[i] = 46; q[i + 1] = 34; q[i + 2] = 44; q[i + 3] = Math.min(225, Math.max(0, darker - 24) * 1.7)
    }
    g.putImageData(b, 0, 0); return out
  }
  let wet: CanvasRenderingContext2D | undefined
  /** Each pull follows the brush, the colour a little behind the lines. */
  function reveal() {
    for (const q of pulls) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, to = q.done
      for (; to < trail.length && trail[to]!.at <= clock - q.wait; to++) { const t = trail[to]!; x0 = Math.min(x0, t.x); y0 = Math.min(y0, t.y); x1 = Math.max(x1, t.x); y1 = Math.max(y1, t.y) }
      if (to === q.done) continue
      wet ??= sheet(); hairy ??= touching(brush)
      const r = brush * 1.42; x0 = Math.max(0, Math.floor(x0 - r)); y0 = Math.max(0, Math.floor(y0 - r)); x1 = Math.min(W * F, Math.ceil(x1 + r)); y1 = Math.min(H * F, Math.ceil(y1 + r))
      const w = x1 - x0, h = y1 - y0, k = q.image.width / (W * F)
      wet.setTransform(1, 0, 0, 1, 0, 0); wet.globalCompositeOperation = 'source-over'; wet.clearRect(x0, y0, w, h)
      for (let i = q.done; i < to; i++) { const t = trail[i]!, c = Math.cos(t.way), s = Math.sin(t.way); wet.setTransform(c, s, -s, c, t.x, t.y); wet.drawImage(hairy, -brush, -brush) }
      wet.setTransform(1, 0, 0, 1, 0, 0); wet.globalCompositeOperation = 'source-in'; wet.save(); wet.beginPath(); wet.rect(x0, y0, w, h); wet.clip(); wet.drawImage(q.image, x0 * k, y0 * k, w * k, h * k, x0, y0, w, h); wet.restore()
      face.drawImage(wet.canvas, x0, y0, w, h, x0, y0, w, h)
      q.done = to
      map.needsUpdate = true
    }
  }
  /** The last of the mist gathers into a drop, and it runs down the glass. */
  let drop: { x: number; y: number; to: number; speed: number } | null = null
  function run(dt: number) {
    if (!drop || drop.y >= drop.to) return
    const { x, y } = drop, way = (v: number) => x + 5 * Math.sin(v * 0.021) + 2 * Math.sin(v * 0.07)
    drop.speed = Math.min(620, drop.speed + 900 * dt) * (Math.sin(y * 0.045) > 0.93 ? 0.6 : 1); drop.y = Math.min(drop.to, y + drop.speed * dt)
    face.save(); face.globalCompositeOperation = 'destination-out'; face.strokeStyle = '#000'; face.lineCap = 'round'; face.lineWidth = 13; face.beginPath(); face.moveTo(way(y - 5), y - 5) /* the drop of a moment ago goes with it */; for (let v = y; v < drop.y; v += 4) face.lineTo(way(v), v); face.lineTo(way(drop.y), drop.y); face.stroke(); face.restore()
    const cx = way(drop.y), cy = drop.y - 2
    face.fillStyle = '#e4f3f0b8'; face.beginPath(); face.ellipse(cx, cy, 4.6, 6.2, 0, 0, 7); face.fill()
    face.fillStyle = '#4c6f7e90'; face.beginPath(); face.ellipse(cx + 0.8, cy - 1.6, 3, 3.6, 0, 0, 7); face.fill()
    face.fillStyle = '#ffffff'; face.beginPath(); face.arc(cx - 1.6, cy - 3, 1.3, 0, 7); face.fill()
    map.needsUpdate = true
  }
  return {
    /** How far the hand can reach on this sheet, in the units of the hand. */
    reach: veil ? ([0.6, 0.32] as const) : ([0.253, 0.145] as const),
    fade(k: number) { if (veil) mesh.material.opacity = k },
    /** The paint dries and the drop runs, also while the hand is still. */
    update(dt: number) {
      if (veil) return run(dt)
      clock += dt
      if (pulls.length && finishing >= 0 && shown < 1) {
        // what the brush has not touched soaks in by itself, to the edges
        finishing += dt
        const k = Math.min(1, finishing / DRY), now = k * k * (3 - 2 * k)
        reveal(); face.globalAlpha = Math.min(1, (now - shown) / (1 - shown)); face.drawImage(art.canvas, 0, 0); face.globalAlpha = 1; shown = now; map.needsUpdate = true
      } else if (shown < 1) reveal()
    },
    /** Nearly all wiped: a drop from a corner that is still misty, the nearest to the hand. */
    gather() {
      if (drop || kind !== 'windows') return
      let best = 1e9, x = px, y = py - 30
      for (let u = 4; u < 16; u++) for (let v = 1; v < 7; v++) { const a = u * 40 + 20, b = v * 40 + 20 + (H - 480) / 2, d = Math.hypot(a - px, b - py); if (!cells.has(u + 20 * v) && d < best) { best = d; x = a; y = b } }
      drop = { x, y, to: Math.min(H, y + 330), speed: 60 }
    },
    draw(x: number, y: number, on: boolean, finish = false) {
      x = (W * F) / 2 + scale * x; y = (H * F) / 2 - scale * y
      if (on) {
        face.save()
        if (veil) face.globalCompositeOperation = 'destination-out'
        face.beginPath()
        const n = Math.ceil(Math.hypot(x - px, y - py) / (12 * F)) + 1
        for (let i = 0; i <= n; i++) {
          const a = px + ((x - px) * i) / n, b = py + ((y - py) * i) / n
          const t = trail[trail.length - 1]
          if (veil) wipe(a, b)
          else if (!t || Math.hypot(a - t.x, b - t.y) >= 10 * F) { if (t) { const to = Math.atan2(b - t.y, a - t.x); way += Math.atan2(Math.sin(to - way), Math.cos(to - way)) * 0.4 } trail.push({ x: a, y: b, way, at: clock }) }
          for (let u = 0; u < 20; u++) for (let v = 0; v < 12; v++) if (Math.hypot(a / F - u * 40 - 20, b / F - (H - 480) / 2 - v * 40 - 20) < brush / F) cells.add(u + 20 * v)
        }
        face.restore()
        if (!veil) {
          // at the end the whole sheet is there, to its edges
          if (finish && finishing < 0) finishing = 0
        } else map.needsUpdate = true
      }
      px = x; py = y
      return cells.size / 240
    },
  }

  /** How much of a portrait is paint: its canvas has empty edges, and a stick or a tail reaches far out. In metres. */
  function ink(v: Portrait) {
    let k = inked.get(v)
    if (!k) {
      const { width: w, height: h } = v.image, d = v.image.getContext('2d')!.getImageData(0, 0, w, h).data, metre = v.width / w
      let l = w, r = 0, t = h, b = 0
      for (let y = 0, q = 3; y < h; y++) for (let x = 0; x < w; x++, q += 4) if (d[q]! > 40) { if (x < l) l = x; if (x >= r) r = x + 1; if (y < t) t = y; b = y + 1 }
      inked.set(v, (k = { width: (r - l) * metre, height: (b - t) * metre, foot: v.foot - l * metre, /** from the top of the canvas to the lowest paint */ below: b * metre }))
    }
    return k
  }

  /** The night as the clerk will remember it: whoever came, in front of whatever the weather did. */
  function paintNight(c: CanvasRenderingContext2D, p?: Painting) {
    const n = p?.night ?? 1, last = n === 14
    const [wash, far, near, disc] = [['#9fb4b6', '#77989a', '#46606a', '#df5740'], ['#e0b98c', '#a98d86', '#5b5266', '#e8a13c'], ['#b9c3bd', '#93a5a5', '#66777d', '#f3efe0'], ['#9d9ec0', '#6f7099', '#3d3f66', '#f6dc9a'], ['#d49a86', '#9a6a72', '#533c55', '#df5740']][n % 5]!
    const hill = (y: number, h: number, f: number, color: string, alpha: number) => { c.globalAlpha = alpha; c.fillStyle = color; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 4) c.lineTo(x, y - h * Math.sin(x * f + n * 1.7) - h * 0.4 * Math.cos(x * f * 2.7 + n) + 2 * Math.sin(x * 0.7)); c.lineTo(W, H); c.fill(); c.globalAlpha = 1 }
    const sky = c.createLinearGradient(0, 0, 0, 330); sky.addColorStop(0, wash + 'aa'); sky.addColorStop(1, wash + '00'); c.fillStyle = sky; c.fillRect(0, 0, W, 340)
    c.globalAlpha = 0.9; c.fillStyle = disc; c.beginPath(); c.arc(120 + ((n * 173) % 560), 96 + ((n * 37) % 50), last ? 74 : 46, 0, 7); c.fill(); c.globalAlpha = 1
    hill(262, 40, 0.009, far, 0.55); hill(318, 26, 0.013, near, 0.6)
    // the leaning tower, one storey higher for every room that has grown
    const tx = n % 2 ? 660 : 130; let ty = 380
    for (let i = 0; i < 3 + (p?.rooms ?? 0); i++) { const w = 96 - i * 6, h = 34, x = tx + Math.sin(i * 1.9) * 7 - w / 2; c.fillStyle = '#3a2f42'; c.fillRect(x, ty - h, w, h); c.fillStyle = '#7d3a35'; c.beginPath(); c.moveTo(x - 9, ty - h + 4); c.lineTo(x + w / 2, ty - h - 9); c.lineTo(x + w + 9, ty - h + 4); c.fill(); c.fillStyle = '#ffcf72'; for (let k = 0; k < 3; k++) if (seed(i * 7 + k + n) > 0.25) c.fillRect(x + 12 + k * (w / 3.4), ty - h + 11, 13, 14); ty -= h }
    c.fillStyle = '#4a3b45'; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 6) c.lineTo(x, 384 + 6 * Math.sin(x * 0.02 + n) + 2 * Math.sin(x)); c.lineTo(W, H); c.fill(); c.globalAlpha = 1
    if (n === 1) for (let i = 0; i < 6; i++) { const x = (n % 2 ? 50 : 420) + i * 47, k = i === 5 ? 0.72 : 1; c.fillStyle = '#8b9088'; c.beginPath(); c.ellipse(x, 398 - 24 * k, 15 * k, 27 * k, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x, 398 - 56 * k, 13 * k, 0, 7); c.fill(); if (i < (p?.hats ?? 0)) { c.fillStyle = ['#d9503c', '#e0a13a', '#4f8f86', '#8c6bb0', '#d97a94', '#d9503c'][i]!; c.beginPath(); c.arc(x, 398 - 59 * k, 14.5 * k, Math.PI, 0); c.fill() } }
    void p?.who.then((all) => {
      const list = all.filter((v): v is Portrait => !!v), inks = list.map(ink)
      // the free part of the paper: beside the tower, and on the first night beside the statues too
      const left = tx < W / 2 ? tx + 40 : n === 1 ? 300 : 20, right = tx < W / 2 ? W - 20 : tx - 30
      const places = layout(inks, { left, right, floor: 462, top: 40 })
      for (let row = 2; row >= 0; row--) {
        const here = list.map((_, i) => i).filter((i) => places[i]!.row === row)
        if (!here.length) continue
        // with three rows the ones behind need something to stand on
        if (row && places.some((q) => q.row === 2)) bank(left - 6, right + 6, places[here[0]!]!.y - 8, row === 2 ? '#6b5560' : '#59475a')
        for (const i of here) {
          const v = list[i]!, k = inks[i]!, { x, y, size } = places[i]!
          c.fillStyle = '#1e162866'; c.beginPath(); c.ellipse(x - k.foot * size + (k.width * size) / 2, y - 2, k.width * size * 0.36, 7, 0, 0, 7); c.fill()
          c.drawImage(v.image, x - v.foot * size, y - k.below * size, v.width * size, v.height * size)
        }
      }
      grain()
    })
    function bank(x0: number, x1: number, y: number, color: string) { c.fillStyle = color; c.beginPath(); c.moveTo(x0 - 20, H); c.quadraticCurveTo(x0 - 6, y + 4, x0 + 34, y); for (let x = x0 + 40; x < x1 - 34; x += 6) c.lineTo(x, y + 3 * Math.sin(x * 0.03 + y) + Math.sin(x)); c.quadraticCurveTo(x1 + 6, y + 4, x1 + 20, H); c.fill() }
    function grain() { c.globalCompositeOperation = 'multiply'; c.fillStyle = '#f3d9ae'; c.globalAlpha = 0.45; c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  }
}
