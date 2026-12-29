import * as THREE from 'three/webgpu'
import { attribute, float, max, mix, mx_noise_float, positionGeometry, smoothstep, time, uniform, uv, vec2, vec3 } from 'three/tsl'
import { facing, type Effect } from './common'

export type FlameOptions = { height?: number; seed?: number }

const DRAWINGS = 8 // one second of animation at 8 steps a second

/** One curling tongue of fire, in units of the flame's height. Angles lean from straight up, + = right. */
type Tongue = { x: number; y: number; len: number; wide: number; lean: number; hook: number; wave: number; phase: number }

// The design of the flame: one tall S-shaped body, with tongues that sprout from it at different
// heights and turn upward. The body is last, so it lies in front.
const TONGUES: Tongue[] = [
  { x: -0.07, y: 0.14, len: 0.6, wide: 0.095, lean: -1.05, hook: 2.3, wave: 0.35, phase: 0.1 },
  { x: 0.08, y: 0.2, len: 0.66, wide: 0.09, lean: 0.95, hook: -1.7, wave: -0.4, phase: 0.55 },
  { x: -0.04, y: 0.36, len: 0.56, wide: 0.075, lean: -0.7, hook: 1.5, wave: 0.6, phase: 0.8 },
  { x: 0.05, y: 0.12, len: 0.46, wide: 0.085, lean: 0.9, hook: 1.9, wave: -0.3, phase: 0.3 },
  { x: 0.0, y: 0.11, len: 1.12, wide: 0.17, lean: -0.12, hook: 1.7, wave: 0.8, phase: 0.0 },
]

const INK = new THREE.Color('#2a0f12'), DEEP = new THREE.Color('#d8431b'), ORANGE = new THREE.Color('#f7891f'), YELLOW = new THREE.Color('#ffd352')

function random(seed: number) {
  let s = (Math.floor(seed * 7919) + 1) >>> 0
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

function build(seed: number) {
  const pos: number[] = [], col: number[] = [], frame: number[] = [], index: number[] = []
  const rnd = random(seed)
  let current = 0
  const vertex = (x: number, y: number, z: number, c: THREE.Color) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); frame.push(current); return pos.length / 3 - 1 }

  /** A brush shape around a curling spine. `grow` swells it outwards, which makes the ink edge. */
  const tongue = (t: Tongue, z: number, c: THREE.Color, grow: number, length = 1, breadth = 1) => {
    const N = 26, len = t.len * length, rows: number[][] = []
    let x = t.x, y = t.y
    for (let i = 0; i <= N; i++) {
      const s = i / N
      const a = t.lean * (1 - s * 0.6) + t.wave * Math.sin(s * Math.PI * 1.7 + t.phase * 6.28) * s + t.hook * s ** 3.2
      const dx = Math.sin(a), dy = Math.cos(a)
      // round belly low down, drawn out to a fine point
      const w = t.wide * breadth * Math.pow(1 - s, 0.85) * (0.72 + 0.7 * Math.sin(Math.min(1, s * 2.2) * Math.PI * 0.6))
      const g = grow * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, s * 1.15)))
      const r = w + g
      rows.push([vertex(x - dy * r, y + dx * r, z, c), vertex(x + dy * r, y - dx * r, z, c)])
      x += (dx * len) / N; y += (dy * len) / N
    }
    for (let i = 0; i < N; i++) {
      const [a, b] = rows[i]!, [d, e] = rows[i + 1]!
      index.push(a!, b!, e!, a!, e!, d!)
    }
    // rounded foot
    const centre = vertex(t.x, t.y, z, c), r = t.wide * breadth * 0.72 + grow * 0.55
    const fan: number[] = []
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI + (i / 12) * Math.PI, ca = Math.cos(t.lean), sa = Math.sin(t.lean)
      const px = Math.cos(a) * r, py = Math.sin(a) * r * 0.85
      fan.push(vertex(t.x + px * ca + py * sa, t.y - px * sa + py * ca, z, c))
    }
    for (let i = 0; i < 12; i++) index.push(centre, fan[i]!, fan[i + 1]!)
  }

  for (current = 0; current < DRAWINGS; current++) {
    const beat = current / DRAWINGS
    // Each drawing moves the whole design on a step, with a small slip of the hand.
    const now = TONGUES.map((t, i): Tongue => ({
      ...t,
      len: t.len * (1 + 0.13 * Math.sin((beat + t.phase) * Math.PI * 4) + (rnd() - 0.5) * 0.1),
      lean: t.lean + 0.14 * Math.sin((beat + t.phase) * Math.PI * 2) + (rnd() - 0.5) * 0.1,
      hook: t.hook * (1 + 0.28 * Math.sin((beat * 2 + i * 0.37) * Math.PI * 2)),
      wave: t.wave + 0.3 * Math.cos((beat + t.phase) * Math.PI * 2),
      // the S of each tongue sways; it does not turn inside out
      phase: t.phase + 0.16 * Math.sin((beat + i * 0.21) * Math.PI * 2),
    }))
    const main = now[4]!
    let z = 0.004
    for (const t of now) tongue(t, z, INK, 0.019)
    z += 0.004
    for (const t of now.slice(0, 4)) tongue(t, z, DEEP, 0)
    for (const t of now.slice(0, 3)) tongue(t, (z += 0.004), ORANGE, 0, 0.6, 0.45)
    tongue(main, (z += 0.004), INK, 0.008)
    tongue(main, (z += 0.004), DEEP, 0)
    tongue({ ...main, y: main.y - 0.01 }, (z += 0.004), ORANGE, 0, 0.74, 0.7)
    tongue({ ...main, x: main.x + 0.07, y: main.y + 0.1, lean: 0.35, hook: -2.2, wave: 0.4 }, (z += 0.004), ORANGE, 0, 0.42, 0.4)
    tongue({ ...main, y: main.y - 0.02 }, (z += 0.004), YELLOW, 0, 0.46, 0.48)
    // Torn-off licks that climb and shrink.
    for (let k = 0; k < 3; k++) {
      const life = (beat + k / 3 + rnd() * 0.04) % 1, side = k === 1 ? -1 : 1
      const lick: Tongue = {
        x: side * (0.09 + 0.1 * life) + (k - 1) * 0.03, y: 0.8 + 0.42 * life, len: 0.19 * (1 - life * 0.65), wide: 0.042 * (1 - life * 0.7),
        lean: side * 0.35, hook: -side * 2.4, wave: 0.3, phase: life,
      }
      tongue(lick, (z += 0.004), INK, 0.012)
      tongue(lick, (z += 0.004), life < 0.4 ? ORANGE : DEEP, 0)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('ink', new THREE.Float32BufferAttribute(col, 3))
  g.setAttribute('drawing', new THREE.Float32BufferAttribute(frame, 1))
  g.setIndex(index)
  return g
}

/**
 * Torch fire as a woodblock print draws it: flat tones, ink edge, redrawn 8 times a second.
 * Origin = the top of the torch; `height` in metres. Turns about Y to face the camera. One draw call.
 */
export function flame({ height = 0.45, seed = 1 }: FlameOptions = {}): Effect {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false })
  const now = time.mul(8).add(Math.floor(seed * 3)).floor().mod(DRAWINGS)
  const shown = attribute<'float'>('drawing', 'float').sub(now).abs().lessThan(0.5).select(1, 0)
  const f = facing(vec3(0))
  const p = positionGeometry.mul(height)
  // Drawings that are not due collapse to a point and draw nothing.
  m.positionNode = f.right.mul(p.x).add(vec3(0, p.y, 0)).add(f.to.mul(p.z.mul(0.4))).mul(shown)
  m.colorNode = attribute<'vec3'>('ink', 'vec3')

  const mesh = new THREE.Mesh(build(seed), m)
  mesh.name = 'flame'
  mesh.frustumCulled = false
  return { object: mesh, update: () => {} }
}

/** A candle's flame, painted: one calm drop with the wick dark inside it and a soft edge. Origin = the foot of the wick.
 *  `paint` can change the colour before it is drawn (the candle takes its own light back out of it).
 *  `clock` stands still while nothing may move. */
export function candleFlame(height = 0.08, paint: (c: any) => any = (c) => c) {
  const clock = uniform(0), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })
  const f = facing(vec3(0)), x = positionGeometry.x, y = positionGeometry.y
  m.positionNode = f.right.mul(x.mul(height * 0.5)).add(vec3(0, y.mul(height), 0))
  const v: any = uv().y, t: any = clock
  // it breathes: a little taller and shorter, and the tip leans over while the foot stays on the wick
  const tall = t.mul(7.3).sin().mul(t.mul(3.1).sin()).mul(0.06).add(1)
  const lean = t.mul(2.3).sin().mul(0.09).add(t.mul(5.9).sin().mul(0.04)).add(0.07)
  const h: any = v.sub(0.04).div(tall.mul(0.94)).clamp(0, 1)
  const u: any = uv().x.mul(2).sub(1).sub(lean.mul(h.mul(h)).mul(1.6))
  const brush: any = mx_noise_float(vec3(u.mul(2.6), v.mul(4).sub(t.mul(1.3)), 2))
  const half: any = h.pow(0.55).mul(float(1).sub(h).pow(0.95)).mul(1.42) // round below, drawn out to a soft point
  const across: any = u.abs().add(brush.mul(0.07)).div(half.max(0.001))
  const body = smoothstep(1.08, 0.78, across).mul(smoothstep(0, 0.03, h)).mul(smoothstep(1, 0.9, h))
  // flat tones that meet softly: orange rim, gold, a pale heart low down, a breath of blue at the foot
  const heart = vec2(u.div(0.3), h.sub(0.28).div(0.2)).length().add(brush.mul(0.15))
  let c: any = mix(vec3(1.7, 0.3, 0.0), vec3(3.0, 1.35, 0.06), smoothstep(0.95, 0.5, across.add(h.mul(0.25))))
  c = mix(c, vec3(3.6, 2.8, 1.1), smoothstep(1.2, 0.55, heart))
  c = mix(c, vec3(0.22, 0.26, 0.6), smoothstep(0.17, 0.03, h).mul(0.8))
  // the wick, standing in the heart of it
  const wick: any = smoothstep(0.11, 0.05, uv().x.mul(2).sub(1).sub(h.mul(h).mul(0.5)).abs()).mul(smoothstep(0.3, 0.22, v))
  m.colorNode = paint(mix(c, vec3(0.012, 0.006, 0.004), wick))
  m.opacityNode = max(body.mul(mix(float(0.9), float(1), smoothstep(0.1, 0.35, h))), wick.mul(0.95))
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 1, 1, 8).translate(0, 0.5, 0), m); mesh.name = 'flame'; mesh.frustumCulled = false
  return { object: mesh, clock }
}
