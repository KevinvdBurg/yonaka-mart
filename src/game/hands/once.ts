// The five jobs that happen once, each on its own night (`do NAME` in the story). No timer, no score, nothing to get wrong:
// a press or a stroke is one movement, and the work waits for the next one. What they leave behind in the shop is told by rest().
import { vec3 } from 'three/tsl'
import { knocks } from '../pieces/evenings'
import { POST, TALL } from '../pieces/post'
import { timber, woodPaint } from '../pieces/stall'
import * as T from 'three/webgpu'
import { attribute, uniform } from 'three/tsl'
import { frames } from '../../engine/frame'
import type { Packs } from '../pieces/shop'
import type { Hands, HandsHost } from '../contracts'
import { onceJobs, type OnceJob } from '../story/parse'
import type { State } from '../story/engine'
import { grips, thin } from './grips'
import type { Order, V3 } from './hand'
import { liquid } from './bench'
import { keepThere, panOf } from './shop'
import { stage } from './stage'

export const isOnce = (a: string): a is OnceJob => (onceJobs as readonly string[]).includes(a)
const clamp = (v: number, max = 1, min = 0) => T.MathUtils.clamp(v, min, max), soft = T.MathUtils.smoothstep, ease = (v: number) => soft(v, 0, 1), mix = T.MathUtils.lerp
/** A hill: 0 at both ends, 1 in the middle. */
const hump = (v: number) => Math.sin(clamp(v) * Math.PI)
/** Soft noise over a floor, -1 to 1. */
const rough = (x: number, z: number, seed = 0) => { const i = Math.floor(x), j = Math.floor(z), u = ease(x - i), v = ease(z - j), n = (a: number, b: number) => noise(a * 57 + b * 113 + seed * 31) * 2 - 1; return mix(mix(n(i, j), n(i + 1, j), u), mix(n(i, j + 1), n(i + 1, j + 1), u), v) }
const noise = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }

// ---- what lies there before and after -------------------------------------------------------------------------
/** The step outside the shop door, in the coordinates of the shop: half its width, from and to, its height and that of the pavement. */
const STEP = { x: 0.86, z0: 3.7, z1: 4.31, y: 0.02, low: -0.07 }, LANES = [-0.65, -0.22, 0.22, 0.65], FAR = 0.86
type Snow = { group: T.Group; /** How far each stroke has come, 0 to 1. */ set(strokes: number[], gone?: number): void }
let snow: Snow | undefined
const cold = uniform(new T.Color())
function makeSnow(): Snow {
  const group = new T.Group(), paint = new T.MeshBasicNodeMaterial(), NX = 96, NZ = 38, wide = 2 * STEP.x, deep = STEP.z1 - STEP.z0 + 0.05
  group.name = 'snow on the step'; paint.colorNode = attribute<'vec3'>('color', 'vec3').mul(cold)
  const g = new T.PlaneGeometry(wide, deep, NX, NZ).rotateX(-Math.PI / 2).translate(0, 0, STEP.z0 + deep / 2), p = g.attributes.position as T.BufferAttribute, flat = p.clone()
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(p.count * 3), 3))
  const shade = new T.Color('#5f7ba3'), bright = new T.Color('#b3c6db'), c = new T.Color(), n = new T.Vector3(), sun = new T.Vector3(-0.35, 0.8, -0.5).normalize(), v0 = new T.Vector3()
  const deepBlue = new T.Color('#3d5a8c'), lamp = new T.Color('#e6cfae')
  /** `ground`: the sheet itself, where hollows go blue and the lamp of the shop reaches out over the sill. */
  const light = (geo: T.BufferGeometry, ground = false) => { geo.computeVertexNormals(); const N = geo.attributes.normal!, C = geo.attributes.color as T.BufferAttribute, P = geo.attributes.position!, R = NX + 1; for (let i = 0; i < N.count; i++) { n.fromBufferAttribute(N, i); c.copy(shade).lerp(bright, clamp(1.7 * n.dot(sun) - 0.55))
    if (ground) { const y = P.getY(i), up = (k: number) => Math.max(STEP.y, P.getY(clamp(i + k, N.count - 1))), low = (up(2) + up(-2) + up(2 * R) + up(-2 * R)) / 4 - Math.max(STEP.y, y), thin = 1 - clamp((y - STEP.y) / 0.02); c.lerp(deepBlue, clamp(low * 34 + 0.25 * thin, 0.6)); c.lerp(lamp, 0.34 * clamp(1 - (P.getZ(i) - STEP.z0) / 0.2) * clamp(n.y)) }
    C.setXYZ(i, c.r, c.g, c.b) } C.needsUpdate = true }
  // three broken pieces of snow, none of them round; no two lie the same way or are as large
  const CLODS = 11, ASIDE = 7, shapes = [0, 1, 2].map((k) => {
    const lump = new T.IcosahedronGeometry(1, 2), L = lump.attributes.position!
    for (let i = 0; i < L.count; i++) { n.fromBufferAttribute(L, i); const cut = 1 - 0.34 * clamp(n.dot(sun.clone().set(Math.sin(k * 2.1), 0.5 - 0.3 * k, Math.cos(k * 2.1)).normalize()) * 2.2 - 1.1); n.multiplyScalar(cut * (0.9 + 0.2 * rough(n.x * 1.9 + k * 7 + 20, n.z * 1.9 + n.y * 2.3 + 20, k) + 0.09 * rough(n.x * 5 + 40, n.z * 5 + n.y * 4 + 40, k + 3))); L.setXYZ(i, n.x * [1, 1.25, 0.86][k]!, n.y * [0.72, 0.6, 0.85][k]!, n.z) }
    lump.setAttribute('color', new T.BufferAttribute(new Float32Array(L.count * 3), 3)); light(lump); const m = new T.InstancedMesh(lump, paint, CLODS + ASIDE); m.frustumCulled = false; group.add(m); return m
  })
  /** Each belongs to a stroke, and goes over the edge at its own moment: a few big ones, more that are only crumbs. */
  const clods = Array.from({ length: 3 * CLODS }, (_, i) => { const lane = i % 4, r = noise(i * 3 + 1); return { lane, x: LANES[lane]! + 0.42 * (noise(i * 5 + 2) - 0.5), size: 0.011 + 0.062 * r ** 2.6, out: 0.02 + 0.3 * noise(i * 7 + 3) ** 1.6, when: 0.56 + 0.26 * noise(i * 11 + 4), yaw: 6.28 * noise(i * 13 + 5), lean: 0.5 * (noise(i * 17 + 6) - 0.5), flat: 0.6 + 0.5 * noise(i * 19 + 7) } })
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3()
  /** Others jump aside over the edge of the strip. There they lie until the next stroke takes them along; what went to the outside stays. */
  const aside = Array.from({ length: 3 * ASIDE }, (_, i) => { const lane = i % 4, way = lane === 0 && i % 8 === 0 ? -1 : 1, r = noise(i * 23 + 8); return { lane, way, from: LANES[lane]! + way * 0.08, x: Math.min(STEP.x - 0.05, Math.max(0.05 - STEP.x, LANES[lane]! + way * (0.225 + 0.075 * noise(i * 29 + 9)))), z: STEP.z0 + 0.1 + 0.42 * noise(i * 31 + 10), size: 0.012 + 0.024 * r * r, yaw: 6.28 * noise(i * 37 + 11), flat: 0.6 + 0.4 * noise(i * 41 + 12) } })
  // somebody came to the door, saw that it was shut, and went: two feet side by side, one on the way
  const FEET: [x: number, z: number, turn: number][] = [[-0.13, 3.93, 0.12], [0.09, 3.96, -0.16], [0.3, 4.2, 0.5]]
  /** How deep a boot has gone in here, 0 to 1, and how much it pushed up round itself. */
  const trodden = (x: number, z: number) => { let deep = 0, rim = 0; for (const [fx, fz, t] of FEET) { const u = (x - fx) * Math.cos(t) + (z - fz) * Math.sin(t), v = (z - fz) * Math.cos(t) - (x - fx) * Math.sin(t), a = Math.hypot(u / 0.049, (v + 0.035) / 0.1), b = Math.hypot(u / 0.041, (v - 0.09) / 0.052), d = -Math.log(Math.exp(-5 * a) + Math.exp(-5 * b)) / 5; deep = Math.max(deep, 1 - soft(d, 0.74, 1.05)); rim = Math.max(rim, soft(d, 0.95, 1.2) * (1 - soft(d, 1.2, 1.6)) * (0.4 + 0.6 * noise(Math.round(Math.atan2(u, v) * 2) + 40))) } return { deep, rim } }
  /** The lumps it breaks into: which one a spot belongs to, how near it is to a crack, and how that lump comes to lie. */
  const lumps = (x: number, z: number) => { const S = 0.115, i = Math.floor(x / S), j = Math.floor(z / S); let one = 9, two = 9, id = 0, cx = 0, cz = 0; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const k = a * 71 + b * 193, px = (a + 0.15 + 0.7 * noise(k)) * S, pz = (b + 0.15 + 0.7 * noise(k + 5)) * S, d = Math.hypot(x - px, z - pz); if (d < one) { two = one; one = d; id = k; cx = px; cz = pz } else if (d < two) two = d } return { crack: 1 - soft(two - one, 0.006, 0.03), lift: 0.024 * noise(id + 9) - 0.004 + (x - cx) * 0.5 * (noise(id + 13) - 0.5) + (z - cz) * 0.5 * (noise(id + 17) - 0.5) } }
  // what does not change: how the wind has laid it, how far each edge is bitten into, where the broom leaves a little, how it breaks
  const grid = Array.from({ length: p.count }, (_, i) => { const x = flat.getX(i), z = flat.getZ(i), foot = trodden(x, z)
    // blown up against the posts of the door, low in the middle where people go, and rubbed thin where the door slides
    const bank = soft(Math.abs(x + 0.08), 0.18, 0.8), wind = 0.5 + 0.5 * rough(x * 2.6 + 30, z * 3.4, 7), fine = 0.5 * rough(x * 9 + 40, z * 9, 8) + 0.25 * rough(x * 25 + 40, z * 25, 13), sill = soft(z - STEP.z0 - 0.03 * rough(x * 7 + 20, 3, 14), 0.015, 0.2)
    const side = STEP.x - 0.01 - 0.16 * clamp(0.45 + 0.6 * rough(z * 6 + 30, x > 0 ? 3 : 9, 1)) - 0.035 * rough(z * 26 + 30, x > 0 ? 5 : 1, 2) - Math.abs(x), front = STEP.z1 - 0.01 - 0.2 * clamp(0.4 + 0.75 * rough(x * 3.7 + 30, 2, 3)) - 0.045 * rough(x * 15 + 60, 4, 4) - z
    const edge = Math.sqrt(clamp(side / 0.13) * clamp(front / 0.15)), lie = (0.016 + 0.05 * bank + 0.034 * wind + 0.011 * fine) * edge * (0.14 + 0.86 * sill) - 0.004 * (1 - clamp(edge * 3))
    return { side, front, sill: clamp((z - STEP.z0) / 0.06), lie: (lie + 0.007 * foot.rim * edge) * (1 - 0.74 * foot.deep), ...lumps(x, z),
    lane: 0.045 * rough(z * 9, x * 3 + 9, 5) + 0.02 * rough(z * 27 + 40, x * 6 + 20, 6),
    rest: 0.011 * clamp(rough(x * 26 + 50, z * 5, 9) * 1.5 + 0.55 * rough(x * 6 + 50, z * 4, 10) - 0.42), heap: clamp(0.75 + 0.55 * rough(x * 13 + 50, z * 13, 11) + 0.35 * rough(x * 31 + 50, z * 31, 12), 1.5) } })
  const sheet = new T.Mesh(g, paint); group.add(sheet); let was = ''
  const it: Snow = { group, set(strokes, gone = 0) {
    const now = strokes.map((s) => s.toFixed(4)).join() + gone.toFixed(3); if (now === was) return; was = now
    for (let i = 0; i < p.count; i++) {
      const x = flat.getX(i), z = flat.getZ(i), q = grid[i]!
      let left = 1, pile = 0, loose = 0
      strokes.forEach((s, k) => {
        if (!s) return; const at = STEP.z0 - 0.06 + s * FAR, over = k === 0 && x < LANES[0]! || k === 3 && x > LANES[3]! ? 1 : soft(0.29 + q.lane - Math.abs(x - LANES[k]!), 0, 0.035)
        // first it cracks before the broom and the lumps shift, then they are pushed up into a ridge, and what is behind is bare but for a streak
        loose = Math.max(loose, over * soft(s, 0.02, 0.16) * (1 - soft(z - at - 1.4 * q.lane, 0.14, 0.34)))
        left = Math.min(left, 1 - over * soft(at - z + q.lane, -0.02, 0.025)); pile = Math.max(pile, over * 0.1 * soft(s, 0, 0.35) * Math.exp(-(((z - at - 0.07 - q.lane) / 0.06) ** 2)) * (q.heap * 0.75 + 12 * q.lift) * (1 - 0.7 * q.crack) * clamp((STEP.z1 - 0.01 - z) / 0.035) * clamp(q.sill * 2))
      })
      const broken = q.lie <= 0.004 ? q.lie : (q.lie + q.lift * clamp(q.lie / 0.03)) * (1 - 0.9 * q.crack), h = Math.max(mix(q.lie, broken, loose) * left, pile, left < 1 ? q.rest * clamp(q.front / 0.05) * clamp(q.side / 0.05) * clamp(q.sill * 2 - 1.2) : 0) * (1 - gone); p.setY(i, STEP.y + (h < 0.003 ? h * 21 - 0.06 : h))
    }
    p.needsUpdate = true; light(g, true); sheet.visible = gone < 1
    clods.forEach((c, i) => {
      const u = clamp((strokes[c.lane]! - c.when) / 0.18), r = u > 0 && gone < 1 ? c.size * (1 - gone) : 0 // off the edge, down, and into the snow that lies there
      E.set(c.lean + (1 - u) * 2.4, c.yaw, 0); S.set(r, r * c.flat, r)
      M.compose(v0.set(c.x, mix(STEP.y + 0.05, STEP.low + r * 0.4 * c.flat, u * u), STEP.z1 + 0.01 + c.out * u), Q.setFromEuler(E), S); shapes[i % 3]!.setMatrixAt((i / 3) | 0, M)
    })
    aside.forEach((c, i) => {
      const at = (k: number) => STEP.z0 - 0.06 + (strokes[k] ?? 0) * FAR, u = clamp((at(c.lane) + 0.03 - c.z) / 0.13), next = c.way > 0 && c.lane < 3 ? c.lane + 1 : -1, taken = next >= 0 && strokes[next]! > 0 && at(next) + 0.05 > c.z
      const r = u > 0 && !taken && gone < 1 ? c.size : 0, on = next >= 0 ? 0.03 : 0
      E.set(0.3 + (1 - u) * 2.8, c.yaw, 0.2 * c.way); S.set(r, r * c.flat, r)
      M.compose(v0.set(mix(c.from, c.x, u), STEP.y + mix(0.03, on, u) + r * 0.45 * c.flat + 0.07 * hump(u), c.z + 0.05 * u), Q.setFromEuler(E), S); shapes[i % 3]!.setMatrixAt(CLODS + ((i / 3) | 0), M)
    })
    for (const m of shapes) { m.instanceMatrix.needsUpdate = true; m.visible = gone < 1 && strokes.some((s) => s > 0) }
  } }
  it.set([0, 0, 0, 0]); return it
}
/** Pushed right up to the counter until you have drawn it out; the place it comes to is the one it always had. */
const STOOL = { x: -1.9, z: -0.8, in: 0.14 }
let stoolOut = 0, busy: OnceJob | null = null, melt = 0
const later: { left: number; back: () => void }[] = []
/** What a finished job still has to put right, a moment later. */
export function tidy(dt: number) { for (const l of later.slice()) if ((l.left -= dt) <= 0) { later.splice(later.indexOf(l), 1); l.back() } }
/** Every frame, in the light of the street: keeps what these jobs change as the story has it. */
export function rest(dt: number, s?: State) {
  if (snow) {
    if (!snow.group.parent) frames.shop.group.add(snow.group)
    const lies = busy === 'sweep_snow' || (s?.night === 4 && s.phase === 'dusk' && !s.facts.did_sweep_snow), on = snow.group.visible
    cold.value.copy(frames.street.tint)
    if (busy !== 'sweep_snow') { melt = lies ? 0 : Math.min(1, melt + dt / 0.8); if (lies) snow.set([0, 0, 0, 0]); else if (on && melt < 1) snow.set([...swept], melt) }
    snow.group.visible = lies || melt < 1
  }
  if (busy !== 'draw_stool') stoolOut = s?.night === 13 && !s.facts.did_draw_stool ? 0 : 1
  for (const o of frames.shop.group.children) if (o.name === 'loose shop') for (const q of o.children) if (q.name === 'stool') { const z = STOOL.z - STOOL.in * (1 - stoolOut); if (q.position.z !== z) { q.position.z = z; q.updateMatrixWorld(true) }
    // the picture of all goods in one (goods.ts), left standing after everything was made ready once, would show a second stool where this one was
    if (q.children[0]?.layers.isEnabled(0)) for (const one of o.children) if (one.name === 'goods as one') one.visible = false }
}
let swept = [0, 0, 0, 0]
/** As soon as the shop is there, so that its paint is made ready with everything else. */
export function lay() { if (!snow) { snow = makeSnow(); melt = 1; frames.shop.group.add(snow.group) } }

// ---- the packets that face the wall: the piece that stands them there turns them, one by one -------------------------
const FACE = 1.66
function packets(): Packs | null { return (frames.shop.group.getObjectByName('goods_turned')?.parent?.userData.packs as Packs | undefined) ?? null }

// ---- the flask, open ------------------------------------------------------------------------------------------
const cuts = new Map<T.BufferGeometry, { body: T.BufferGeometry; cap: T.BufferGeometry }>()
/** The flask stands beside its origin, as its handle counts too. Where it opens, from its foot, and how wide it is there. */
const AXIS = -0.031, NECK = 0.2085, RIM = 0.0466
/** The painted bands were modelled as closed discs: their flat ends lie across the inside, where nobody could look while the cap was on. */
const lid = (p: T.BufferAttribute | T.InterleavedBufferAttribute, t: number[]) => t.every((k) => p.getY(k) > 0.03 && p.getY(k) < NECK - 0.005 && Math.abs(p.getY(k) - p.getY(t[0]!)) < 0.0005)
  && t.some((k, j) => { const n = t[(j + 1) % 3]!; return [0.25, 0.5, 0.75].some((q) => Math.hypot(p.getX(k) * (1 - q) + p.getX(n) * q - AXIS, p.getZ(k) * (1 - q) + p.getZ(n) * q) < 0.036) })
function half(model: T.Object3D, part: 'body' | 'cap') {
  model.traverse((o) => {
    const m = o as T.Mesh; if (!m.isMesh) return
    let c = cuts.get(m.geometry)
    if (!c) {
      const g = m.geometry, p = g.attributes.position!, ix = g.index!, sides: { body: number[]; cap: number[] } = { body: [], cap: [] }
      for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (lid(p, t)) continue; sides[t.every((k) => p.getY(k) >= NECK - 0.0008) ? 'cap' : 'body'].push(...t) }
      const make = (index: number[]) => { const out = new T.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) out.setAttribute(k, a); out.setIndex(index); out.computeBoundingSphere(); return out }
      cuts.set(g, (c = { body: make(sides.body), cap: make(sides.cap) }))
    }
    m.geometry = c[part]
  })
  return model
}

type Work = { /** Seconds of each movement. */ long: number[]; tips: string[]; /** Movements that begin by themselves. */ self?: number[]; begin(i: number): void; /** `of(i)`: how far movement i is, 0 to 1. */ draw(of: (i: number) => number, now: number, dt: number): void; /** Seconds in which the hands go away. */ end?: number; undo?(cancelled: boolean): void }

export function once(host: HandsHost, parent: T.Group, a: OnceJob | 'hold_post', auto: boolean, resolve: (r: Awaited<ReturnType<Hands['start']>>) => void, orders?: Order[]) {
  /** Really at work: not written down for the hands, and not a sample to make the paint ready. Only then does anything in the shop change. */
  const real = !orders && !auto
  const s = stage(parent, host, orders), { group } = s, set = host.settings(), still = set.reducedMotion, single = set.singlePress || auto
  const eye = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3(), q1 = new T.Quaternion()
  let age = 0, away = 0, ending = -1, pointer: [number, number] = [0, 0]
  /** Coming up at the start and going down at the end: 0 in the picture, 1 out of it. */
  const out = () => (still ? (ending > 0.3 ? 1 : 0) : Math.max(1 - ease(age / 0.45), ease(ending / 0.45)))
  /** Where a point of the shop is seen from here, on the plane where a hand works; the answer is how much smaller things are there. */
  const seen = (at: T.Vector3, z: number, to: T.Vector3) => {
    s.root.updateWorldMatrix(true, false); s.root.worldToLocal(host.camera.getWorldPosition(eye)); s.root.worldToLocal(to.copy(at).applyMatrix4(frames.shop.group.matrix))
    const near = (z - eye.z) / Math.min(-0.05, to.z - eye.z); to.sub(eye).multiplyScalar(near).add(eye); return near
  }
  const rodAlongY = (r: number, long = 0.3) => (): V3[] => Array.from({ length: 900 }, (_, i) => { const t = i * 2.39996; return [Math.cos(t) * r, long * (i / 899 - 0.5), Math.sin(t) * r] })

  const works: Record<OnceJob | 'hold_post', () => Work> = {
    sweep_snow() {
      const there = group(), head = group(0, 0, 0, there), fan = group(0, 0, 0, head)
      // a garden broom: a fan of bamboo twigs, bound twice, on a long stick
      const twigs = s.turned('#b98a4a', [[0, 0], [0.17, 0], [0.162, 0.06], [0.112, 0.2], [0.05, 0.33], [0.022, 0.42], [0, 0.425]], 0, 0, 0, fan); twigs.scale.z = 0.34
      for (let i = 0; i < 21; i++) { const k = (i / 20 - 0.5) * 2, t = s.turned(i % 2 ? '#8d6330' : '#d9b06c', [[0, 0], [0.007, 0], [0.005, 0.27], [0, 0.27]], k * 0.165, -0.03 + 0.02 * noise(i), 0.045 * Math.sin(i * 2.3), fan); t.rotation.z = k * 0.46; t.rotation.x = 0.1 * Math.sin(i * 1.7) }
      for (const [y, r] of [[0.25, 0.088], [0.32, 0.056]] as const) s.turned('#a83a2c', [[r, 0], [r + 0.004, 0.005], [r + 0.004, 0.012], [r, 0.017]], 0, y, 0, fan).scale.z = 0.42
      const pole = s.turned('#c9a25e', [[0, 0], [0.0125, 0], [0.0135, 1], [0, 1]], 0, 0, 0, there), fist = group()
      s.hold('mop pole', 1, rodAlongY(0.0108), { ...grips.wrap, ...thin, arm: [0.1, -0.78, -0.6] }, fist)
      const foot = new T.Vector3(-0.6, 0.1, 3.5), goal = new T.Vector3(), top = new T.Vector3(), hand = new T.Vector3(), way = new T.Vector3(), right = new T.Vector3(), lean = new T.Vector3(), joint = new T.Vector3(), m = new T.Matrix4(); let first = true
      swept = [0, 0, 0, 0]
      return {
        long: [1.8, 1.8, 1.8, 1.8], tips: ['Push the snow off the step'], begin: () => host.sound('cloth'),
        draw(of, now, dt) {
          keepThere(there); s.root.updateWorldMatrix(true, false)
          LANES.forEach((_, i) => { swept[i] = ease(clamp((of(i) - 0.08) / 0.7)) }); if (real) snow?.set(swept)
          const i = Math.min(3, Math.floor(now)), u = now >= 4 ? 1 : of(i), next = Math.min(3, i + (u >= 1 ? 1 : 0))
          // down at the sill, out over the edge, and back in the air to the next strip
          const push = ease(clamp((u - 0.08) / 0.7)), home = ease(clamp((u - 0.8) / 0.2)), x = mix(LANES[i]!, LANES[Math.min(3, i + 1)]!, home)
          goal.set(x + 0.05 * pointer[0] * (u > 0 && u < 1 ? 0 : 1), STEP.y + 0.012 + 0.13 * hump(home) + (u <= 0 ? 0.03 : 0), STEP.z0 - 0.1 + FAR * push * (1 - home)); void next
          const go = out(); goal.x -= 0.5 * go; goal.y += 0.1 * go; goal.z -= 0.5 * go
          if (first) { foot.copy(goal); first = false } else foot.lerp(goal, 1 - Math.exp(-dt * 26))
          head.position.copy(foot); hand.set(0.15 - 0.13 * foot.x + 0.3 * go, -0.23 + 0.05 * push * (1 - home) - 0.3 * go, 0) /* you look out of the door: across is the other way round */; fist.position.copy(hand)
          s.root.localToWorld(top.copy(hand)).applyMatrix4(frames.shop.inv); way.copy(top).sub(foot).normalize(); lean.set(0, 1, 0).addScaledVector(way, 0.75).normalize(); joint.copy(foot).addScaledVector(lean, 0.4); way.copy(top).sub(joint); const long = way.length(); way.normalize()
          s.root.localToWorld(right.set(1, 0, 0)).sub(s.root.localToWorld(v1.set(0, 0, 0))).applyQuaternion(q1.setFromRotationMatrix(frames.shop.inv)).normalize()
          // the fan lies across the push, its stick leaning back to the hand
          const back = v1.crossVectors(right, lean).normalize(); right.crossVectors(lean, back); head.quaternion.setFromRotationMatrix(m.makeBasis(right, lean, back))
          pole.position.copy(joint); pole.quaternion.setFromUnitVectors(v2.set(0, 1, 0), way); pole.scale.y = long + 0.05
          way.copy(s.root.worldToLocal(v2.copy(foot).applyMatrix4(frames.shop.group.matrix))).sub(hand).normalize(); v1.set(0, 1, 0).addScaledVector(way, -way.y).normalize(); fist.quaternion.setFromRotationMatrix(m.makeBasis(right.crossVectors(way, v1), way, v1))
        },
      }
    },

    pour_flask() {
      const K = 0.92, pan = panOf(), place = group(); if (pan) { place.add(pan.object); keepThere(place) }
      const flask = group(-0.12, -0.245, 0.1), body = group(0, 0, 0, flask); flask.rotation.x = 0.55; body.scale.setScalar(K); body.rotation.y = 0.25
      s.goods(half(host.prop('soup_flask'), 'body'), body).position.x = -AXIS
      s.well(RIM - 0.003, 0.12, body, 1.08).position.y = NECK + 0.0006
      const soup = s.own(new T.CircleGeometry(RIM - 0.0045, 36).rotateX(-Math.PI / 2), liquid('#e9b45c', '#a8651f', 0.8), body)
      s.grip(-1, 0.0535 * K, 0, flask).position.y = 0.09 * K
      const cap = group(0, 0, 0, flask), capIn = group(0, 0, 0, cap); capIn.scale.setScalar(K); s.goods(half(host.prop('soup_flask'), 'cap'), capIn).position.x = -AXIS
      const twist = group(0, 0, 0, flask); s.grip(1, 0.052 * K, 0, twist)
      const wrist = group(), ladle = group(0, 0, 0, wrist); wrist.rotation.x = -0.42
      s.prop('ladle', 0.298, 0.108, 0.016, 0.018, ladle).rotation.x = 0.89
      s.grip(1, 0.009, -1.43, ladle, [0.66, -0.74, -0.16], 1.05).position.set(0.192, 0.032, 0.036)
      const load = s.own(new T.CircleGeometry(0.031, 28), liquid('#e2a84c', '#b87628', 0.25), ladle); load.position.set(-0.002, -0.002, 0.014); load.rotation.x = -0.68
      const stream = s.stream('#c98432'), dip = new T.Vector3(), over = new T.Vector3(), mouth = new T.Vector3()
      return {
        long: [2.1, 2.1, 2.1, 1.9], tips: ['Dip the ladle and fill the flask', 'Once more', 'And one for the walk', 'Turn the cap on'],
        begin: (i) => host.sound(i < 3 ? 'ladle' : 'flip'), end: 0.9,
        draw(of) {
          if (pan) { keepThere(place); pan.alone() }
          const go = out(), i = of(2) >= 1 ? 3 : of(1) >= 1 ? 2 : of(0) >= 1 ? 1 : 0, u = i < 3 ? of(i) : 1
          flask.position.y = -0.245 - 0.5 * go; s.root.updateWorldMatrix(true, true)
          s.root.worldToLocal(flask.localToWorld(mouth.set(0, NECK * K, 0)))
          seen(v1.set(-1.12, 1.03, -1.55), 0.1, dip); dip.x = clamp(dip.x, 0.24, 0.05); dip.y = clamp(dip.y, 0.16, -0.1)
          const down = hump(clamp(u / 0.3)), across = soft(u, 0.28, 0.55) * (1 - soft(u, 0.84, 1)), tilt = soft(u, 0.52, 0.66) * (1 - soft(u, 0.78, 0.9)), leave = i === 3 ? ease(of(3) / 0.18 + (of(3) > 0 ? 0.2 : 0)) : 0
          over.set(mouth.x + 0.062, mouth.y + 0.062, mouth.z + 0.02)
          wrist.position.copy(dip).lerp(over, across); wrist.position.y += 0.075 * (1 - down) * (1 - across) + 0.03 * hump(across) - 0.5 * go - 0.55 * leave; wrist.position.x += 0.2 * leave
          ladle.rotation.z = -0.42 + 1.2 * tilt; wrist.visible = leave < 1
          load.visible = u > 0.16 && u < 0.74 && i < 3; { const left = soft(u, 0.58, 0.74); load.scale.set(1 - 0.35 * left, 1 - 0.6 * left, 1 - 0.6 * left); load.position.x = -0.002 - 0.012 * left }
          const fill = [0, 1, 2].reduce((n, k) => n + soft(of(k), 0.58, 0.82), 0) / 3
          soup.visible = fill > 0; soup.position.y = NECK - 0.098 + 0.086 * fill
          stream.visible = i < 3 && u > 0.58 && u < 0.79
          s.root.worldToLocal(flask.localToWorld(v2.set(0, soup.position.y * K, 0))); stream.position.set(mouth.x + 0.018, wrist.position.y - 0.01, mouth.z + 0.012); stream.scale.set(1.5, Math.max(0.01, stream.position.y - v2.y) * soft(u, 0.58, 0.64), 1.5)
          // the cap comes from the counter on the right, goes down on the neck and round
          const c = of(3), come = ease(c / 0.4), turn = c < 0.42 ? 0 : (c - 0.42) / 0.58, t = turn * 2, k = t % 1, part = Math.min(2, Math.floor(t) + (k < 0.62 ? ease(k / 0.62) : 1))
          cap.visible = c > 0; cap.position.set(0.34 * (1 - come), 0.03 * (1 - ease(c / 0.52)) + 0.16 * hump(come) * (1 - come) + (turn < 1 ? 0.009 * (1 - part / 2) : 0) * K, 0.12 * (1 - come)); cap.rotation.y = -(1 - part / 2) * 2.4 + 0.25
          const swing = still ? 0 : turn > 0 && turn < 1 ? (k < 0.62 ? ease(k / 0.62) : 1 - ease((k - 0.62) / 0.38)) : 0, let_go = ease((ending - 0.05) / 0.4)
          twist.visible = c > 0; twist.position.copy(cap.position).setY(cap.position.y + 0.232 * K); twist.position.x += 0.2 * let_go; twist.position.y -= 0.3 * let_go; twist.rotation.y = -0.45 + 0.9 * swing
        },
      }
    },

    turn_packets() {
      const packs = real ? packets() : null, palm = s.hand(1, 0.1, 0.45), at = new T.Vector3(), spot = new T.Vector3()
      // one sweep of the hand takes a board of them, or half of one; a single carton on the top board is left for last
      const all = (packs?.items ?? []).map((q, i) => ({ ...q, i })), last = all.filter((q) => q.row === 2).at(-2)
      const board = (row: number, from: number, to: number) => { const q = all.filter((x) => x.row === row && x !== last); return q.slice(Math.round(q.length * from), Math.round(q.length * to)).map((x) => x.i) }
      const sweeps = [board(2, 0, 1), board(1, 0, 0.5), board(1, 0.5, 1), board(0, 0, 0.5), board(0, 0.5, 1), [last?.i ?? 0]], order: number[] = [], xy = (i: number): [number, number] => (packs ? [packs.items[i]!.x, packs.items[i]!.y] : [0, 0])
      const near = () => { let best = -1, far = 1e9; for (let k = 0; k < 5; k++) if (!order.includes(k)) { const row = sweeps[k]!, [x, y] = xy(row[row.length >> 1]!), d = Math.hypot(x + 2.3 - pointer[0], (y - 0.62 - pointer[1] * 0.4) * 2); if (d < far - 0.001) { far = d; best = k } } return best < 0 ? 5 : best }
      let first = true, chosen = 0
      pointer = [-1, 0.6]
      return {
        long: [1.25, 1.25, 1.25, 1.25, 1.25, 2], self: [5], tips: ['Turn the packets round', 'Turn the packets round', 'Turn the packets round', 'Turn the packets round', 'Turn the packets round', 'One more'],
        begin(i) { order.push(near()); host.sound(i < 5 ? 'bag' : 'step') }, end: 1.1,
        draw(of, now, dt) {
          const busyWith = order.length - 1, u = busyWith >= 0 ? of(busyWith) : 0
          order.forEach((k, n) => sweeps[k]!.forEach((i, j) => { const w = k === 5 ? clamp((of(n) - 0.42) / 0.3) : clamp((of(n) * 1.05 - 0.1 - (0.5 * j) / Math.max(1, sweeps[k]!.length - 1)) / 0.4); packs?.turn(i, w) }))
          if (!order.length || u >= 1) chosen = near(); else chosen = order[busyWith]!
          const row = sweeps[chosen]!, working = u > 0 && u < 1, [x0, y] = xy(row[0]!), [x1] = xy(row.at(-1)!), along = working && chosen !== 5 ? soft(u, 0.05, 0.72) : 0
          at.set(mix(x0 - 0.1, x1 + 0.06, along), y - 0.03, FACE + 0.05)
          seen(at, 0.066, spot); spot.x += 0.035; spot.y -= 0.075
          if (chosen === 5) spot.lerp(v1.set(0.24, -0.34, 0.066), 0.52 + 0.4 * soft(u, 0.6, 1)) // on its way there, and then it stops
          spot.y -= 0.55 * out(); spot.x += 0.12 * out()
          if (first) { palm.position.copy(spot); first = false } else palm.position.lerp(spot, 1 - Math.exp(-dt * (working && chosen !== 5 ? 18 : chosen === 5 ? 3.2 : 8)))
          palm.rotation.z = 0.5 + (still || !working || chosen === 5 ? 0 : -0.28 * hump(along))
        },
        undo: (cancelled) => { if (cancelled) packs?.reset() }, // done: they stay as they are until the story puts the shelf away
      }
    },

    tap_dent() {
      const R = 0.235, S = 1.42, POT_Y = -0.15, pot = group(-0.06, POT_Y, -0.27), belly = new T.SphereGeometry(1, 84, 60), P = belly.attributes.position as T.BufferAttribute, unit = P.clone()
      const mesh = s.solid(belly, '#c0703a', 0, 0, 0, pot), C = belly.attributes.color as T.BufferAttribute
      // so that it reads as a teapot: a spout on the left, the lid with its knob above, a band round its middle
      pot.scale.setScalar(S); const copper = '#b0622f', spout = new T.CatmullRomCurve3([new T.Vector3(-0.2, -0.03, 0.03), new T.Vector3(-0.27, 0.0, 0.05), new T.Vector3(-0.3, 0.09, 0.06), new T.Vector3(-0.36, 0.14, 0.07)]), tube = new T.TubeGeometry(spout, 26, 0.036, 16), tp = tube.attributes.position!
      for (let i = 0; i < tp.count; i++) { const k = Math.floor(i / 17) / 26; spout.getPointAt(k, v1); const f = 1.35 - 0.75 * k; tp.setXYZ(i, v1.x + (tp.getX(i) - v1.x) * f, v1.y + (tp.getY(i) - v1.y) * f, v1.z + (tp.getZ(i) - v1.z) * f) }
      tube.computeVertexNormals(); s.solid(tube, copper, 0, 0, 0, pot)
      s.turned('#a4582a', [[0.125, -0.012], [0.133, -0.004], [0.133, 0.006], [0.12, 0.014], [0.07, 0.034], [0.02, 0.041], [0, 0.042]], 0, 0.192, 0, pot); s.turned('#5a3326', [[0.012, 0], [0.012, 0.012], [0.026, 0.024], [0.028, 0.036], [0.016, 0.047], [0, 0.049]], 0, 0.232, 0, pot)
      // the other hand has it by the side, low down, under the spout
      const by = group(0, 0, 0, pot); by.scale.setScalar(1 / S)
      s.hold('pot side', -1, () => Array.from({ length: 2600 }, (_, i) => { const y = 1 - (2 * i + 1) / 2600, r = Math.sqrt(1 - y * y), t = i * 2.39996; return [Math.cos(t) * r * R * S, y * R * S * 0.9, Math.sin(t) * r * R * S] as V3 }), { ...grips.carry, fingers: [-0.62, 0.25, -0.74], palm: [-0.72, 0.62, 0.3], arm: [0.55, -0.62, 0.56], at: [-0.8 * R * S, -0.3 * R * S * 0.9, 0.46 * R * S] }, by)
      const hammer = group(), top = group(-0.165, 0.045, 0, hammer), wood = s.turned('#a9713c', [[0, -0.048], [0.024, -0.048], [0.0285, -0.043], [0.0275, 0], [0.0285, 0.043], [0.024, 0.048], [0, 0.048]], 0, 0, 0, top); wood.rotation.x = Math.PI / 2
      for (const z of [-0.036, 0.036]) s.turned('#7a4a26', [[0.0282, -0.003], [0.0298, 0], [0.0282, 0.003]], 0, 0, z, top).rotation.x = Math.PI / 2
      s.turned('#c99a5e', [[0, -0.035], [0.0092, -0.035], [0.0092, 0.1], [0.0112, 0.2], [0.009, 0.232], [0, 0.234]], -0.165, 0.045, 0, hammer).rotation.z = -1.83
      s.grip(1, 0.0105, -1.31 - Math.PI / 2 + 1.31, hammer, [0.66, -0.74, -0.16], 0.9).position.set(-0.012, 0.004, 0)
      const base = new T.Color('#c0703a'), deep = new T.Color('#6e3219'), glow = new T.Color('#f2b878'), c = new T.Color(), d = new T.Vector3(), mid = new T.Vector3(), AT = [[0.2, 0.05], [0.11, 0.12], [0.24, 0.17], [0.15, 0.09]], DEEP = [0.062, 0.05, 0.036, 0.024, 0]; let was = ''
      const shapeIt = (depth: number, x: number, y: number, wide: number) => {
        const key = [depth, x, y, wide].map((n) => n.toFixed(4)).join(); if (key === was) return; was = key
        mid.set(x, y, 0.95).normalize()
        for (let i = 0; i < P.count; i++) {
          d.fromBufferAttribute(unit, i); const ang = Math.acos(clamp(d.dot(mid), 1, -1)) / wide, w = (1 + 0.13 * Math.sin(Math.atan2(d.y - y, d.x - x) * 3 + 1)), k = ang / w, hole = Math.exp(-(k ** 3.2)), lip = Math.exp(-(((k - 1.28) / 0.24) ** 2))
          const r = R * (1 + 0.0035 * Math.sin(d.x * 37) * Math.sin(d.y * 41 + d.z * 9)) - depth * hole + depth * 0.13 * lip
          P.setXYZ(i, d.x * r, d.y * r * 0.9, d.z * r)
          const under = clamp(depth / 0.05) * hole, band = Math.abs(d.y + 0.36) < 0.022 ? 0.72 : 1
          c.copy(base).lerp(deep, 0.75 * under * (0.55 + 0.75 * clamp((d.y - y) / wide + 0.45))).lerp(glow, 0.7 * clamp(depth / 0.05) * lip * clamp(0.35 - (d.y - y) * 2) + 0.35 * Math.exp(-(((d.x + 0.42) / 0.16) ** 2) - ((d.y - 0.42) / 0.2) ** 2)).multiplyScalar(band * (0.93 + 0.2 * d.y + 0.05 * Math.sin(i * 42))); C.setXYZ(i, c.r, c.g, c.b)
        }
        P.needsUpdate = C.needsUpdate = true; belly.computeVertexNormals(); void mesh
      }
      let hits = 0
      return {
        long: [1.35, 1.35, 1.35, 1.5], tips: ['Tap the dent, softly', 'A little further', 'Nearly', 'And the last one'],
        begin() {}, end: 1.25,
        draw(of, now) {
          const go = out(), i = Math.min(3, Math.floor(now)), u = now >= 4 ? 1 : of(i), HIT = 0.4, hit = [0, 1, 2, 3].filter((k) => of(k) >= HIT).length
          if (hit > hits) { hits = hit; host.sound(hit < 4 ? 'stone' : 'drop') }
          pot.position.y = POT_Y - 0.85 * go
          const after = clamp((u - HIT) / 0.22), from = u >= HIT ? i : Math.max(0, i), to = Math.min(3, i + 1), s1 = u >= HIT ? ease(after) : 0
          let depth = mix(DEEP[from]!, DEEP[u >= HIT ? i + 1 : from]!, s1); if (hit === 4 && !still) { const p = (u - HIT) * 0.95; depth = u < 1 || ending < 0.4 ? -0.016 * Math.exp(-p * 7) * Math.sin(p * 34) * (p < 0.6 ? 1 : 0) + (p < 0.05 ? DEEP[3]! * (1 - p / 0.05) : 0) : 0 }
          const a0 = AT[from]!, a1 = AT[to]!, x = mix(a0[0]!, a1[0]!, i < 3 ? s1 : 0), y = mix(a0[1]!, a1[1]!, i < 3 ? s1 : 0); shapeIt(depth, x, y, mix(0.4, 0.27, clamp((hits - 1 + s1) / 3)))
          if (hit === 4 && !still) pot.rotation.z = 0.02 * Math.exp(-(u - HIT) * 6) * Math.sin(u * 30)
          // back, down on it, and it springs off again
          const lift = u <= 0 || u >= 1 ? 1 : u < HIT ? (u < 0.22 ? 1 + 0.35 * ease(u / 0.22) : 1.35 * (1 - ((u - 0.22) / (HIT - 0.22)) ** 2)) : ease((u - HIT) / 0.42)
          mid.set(x, y, 0.95).normalize(); hammer.position.set(pot.position.x + mid.x * R * S + 0.165, POT_Y + mid.y * R * S * 0.9 - 0.045 - 0.5 * go, pot.position.z + (mid.z * R - depth * 0.6) * S + 0.052)
          hammer.rotation.y = 0.5 * lift; hammer.position.z += 0.025 * lift
        },
      }
    },

    hold_post() {
      // the post of the stall (pieces/post.ts), drawn once more in the light of the hands, exactly over where it stands and as wide; somebody else hits it
      const R = 0.0223, pole = group(), low = group(), high = group(), top = new T.Vector3()
      const beam = timber('#9a6440', [R * 2, 1.2, R * 2], [0, -0.6, 0]); s.own(beam, woodPaint(vec3(0.32, 0.3, 0.34)), pole)
      s.hold('post low', -1, rodAlongY(R * 1.32), { ...grips.wrap, arm: [0.35, -0.8, 0.5] }, low); s.hold('post high', 1, rodAlongY(R * 1.32), { ...grips.wrap, arm: [0.35, -0.8, 0.5] }, high)
      let hits = 0
      return {
        long: [1.1, 1.1, 1.3], tips: ['Hold the pole', 'Keep hold of it', 'Once more'], end: 0.7,
        begin() { if (real) knocks.held = true },
        draw(of) {
          const go = out(), done = [0, 1, 2].filter((i) => of(i) >= 0.5).length
          if (done > hits) { hits = done; if (real) { knocks.n++; host.sound('put') } }
          const u = hits ? of(hits - 1) - 0.5 : 1, jolt = still ? 0 : Math.exp(-u * 14) * Math.sin(u * 60)
          s.root.updateWorldMatrix(true, false); s.root.worldToLocal(host.camera.getWorldPosition(eye)); s.root.worldToLocal(top.set(POST[0], TALL, POST[2] - 0.0375).applyMatrix4(frames.street.group.matrix))
          if (real && top.z < -0.02) top.lerp(eye, top.z / (top.z - eye.z)); else top.set(0, 0, 0)
          pole.position.copy(top); pole.position.y += 0.006 * jolt; pole.position.x += 0.003 * jolt; pole.visible = go < 0.9
          high.position.set(top.x, top.y - 0.12 - 0.55 * go + 0.008 * jolt, 0.008); low.position.set(top.x, top.y - 0.24 - 0.55 * go + 0.006 * jolt, 0.008)
        },
      }
    },
    draw_stool() {
      const there = group(), cloth = group(0, 0, 0, there), folded = s.goods(host.prop('towel'), cloth); folded.scale.set(0.92, 0.42, 0.92)
      const flat = group(0, 0, 0, there); s.hold('wipe', 1, () => [[0, 0, 9]], { ...grips.pinch, fingers: [-0.32, -0.1, -0.94], palm: [0, -1, 0.1], arm: [0.6, 0.12, 0.79], off: 0, open: [0.16, 0.24, 0.16], shut: [0.2, 0.3, 0.2], aim: [0.75, 0.62, 0.35], aimTo: [0.75, 0.62, 0.35], thumb: [0, 0.2, 0.2] }, flat)
      const edge = group(0, 0, 0, there); s.hold('stool edge', 1, () => Array.from({ length: 900 }, (_, i) => { const t = i * 2.39996; return [0.24 * (i / 899 - 0.5), Math.cos(t) * 0.02, Math.sin(t) * 0.02] as V3 }), { ...grips.wrap, fingers: [0, -0.35, -0.94], palm: [0, -0.94, 0.35], arm: [0.5, 0.2, 0.84] }, edge)
      const SEAT = 0.47
      return {
        long: [1.9, 1.9, 1.7, 1.7], tips: ['Wipe the seat', 'And back', 'Draw the stool out', 'A little further'],
        begin: (i) => host.sound(i < 2 ? 'cloth' : 'stool'), end: 0.8,
        draw(of) {
          keepThere(there); const go = out(), a0 = of(0), a1 = of(1), pull = ease(clamp((of(2) - 0.25) / 0.6)) * 0.5 + ease(clamp((of(3) - 0.15) / 0.65)) * 0.5
          if (real) stoolOut = pull
          const z = STOOL.z - STOOL.in * (1 - pull), over = ease(clamp(of(2) / 0.3)), w0 = ease(a0), w1 = ease(a1)
          // over the seat in a curve, and back along the near side
          const x = -0.085 + 0.17 * w0 - 0.17 * w1, bow = -0.05 * hump(w0) + 0.06 * hump(w1), lift = 0.25 * (over + go * (over ? 0 : 1))
          cloth.position.set(STOOL.x + x + 0.5 * over, SEAT + lift * 1.2, z + bow + 0.75 * over + 0.6 * go * (over ? 0 : 1)); cloth.rotation.y = 0.25 * Math.sin(x * 14); cloth.visible = over < 1
          flat.position.set(cloth.position.x + 0.02, cloth.position.y + 0.043, cloth.position.z + 0.035); flat.visible = over < 1
          edge.visible = over > 0; edge.position.set(STOOL.x + 0.03 + 0.35 * (1 - over), SEAT - 0.022 + 0.3 * (1 - over) + 0.35 * (over >= 1 ? go : 0), z + 0.158 + 0.4 * (1 - over) + 0.5 * (over >= 1 ? go : 0))
        },
      }
    },
  }
  if (real && a !== 'hold_post') busy = a
  const w = works[a](), n = w.long.length
  s.root.traverse((o) => (o.frustumCulled = false))
  /** Movements that have begun, and how long the last one has been going. */
  let count = 0, t = 0, asked = false, travel = 0, idle = 0, down = false, told = '', shown = false, over = false
  const working = () => count > 0 && t < w.long[count - 1]!
  const of = (i: number) => (i < count - 1 ? 1 : i === count - 1 ? clamp(t / w.long[i]!) : 0)
  const tip = (text: string) => { if (text !== told && !auto) { told = text; host.tip(text) } }
  function go() { if (ending >= 0) return; if (working()) { asked ||= t > w.long[count - 1]! * 0.4; return } if (count >= n) return; asked = false; travel = 0; idle = 0; t = 0; w.begin(count); count++ }
  function finish(cancel = false) { if (over) return; over = true; if (real) busy = null; melt = 0; w.undo?.(cancel); if (cancel) s.dispose(); else later.push({ left: 0, back: () => s.dispose() }) /* one picture later, when the shop has its own things back */; resolve(cancel ? null : { item: '', quality: 1 }) }
  return {
    finish, wheel() {},
    move(dx: number, dy: number) {
      if (ending >= 0) return
      pointer = [clamp(pointer[0] + dx * 0.004, 1, -1), clamp(pointer[1] - dy * 0.004, 1, -1)]
      if (!working() && !single && (travel += Math.hypot(dx, dy)) > 190) go()
    },
    press(p: boolean) { if (p === down) return; down = p; if (p) go() },
    update(dt: number) {
      if (dt && !shown) { shown = true; dt = 0 }
      dt = Math.min(dt, 0.1); age += dt
      if (count) t += dt
      if (ending >= 0) ending += dt
      else if (!working()) {
        idle += dt
        if (count >= n) { ending = 0; tip('') } else if (asked || w.self?.includes(count) || (single && count && idle > 0.3)) go()
      }
      away = out(); void away
      w.draw(of, count ? count - 1 + of(count - 1) : 0, dt)
      if (ending < 0) tip((single && !count ? 'Press to start · ' : '') + (w.tips[Math.min(n - 1, w.tips.length - 1, working() || !count ? Math.max(0, count - 1) : count)] ?? ''))
      if (ending > (w.end ?? 0.55)) finish()
    },
  }
}
