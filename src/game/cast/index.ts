// The people of the shop: painted cut-outs that turn to you, with joints, weight and something to do.
// What an act looks like is in acts.ts, how each one moves in manners.ts, where they bend in rigs.ts.
import * as T from 'three/webgpu'
import { attribute, color, float, mix, mx_noise_float, positionGeometry, positionWorld, smoothstep, sRGBTransferEOTF, texture, uniform, uv, vec2, vec4 } from 'three/tsl'
import { decoded } from '../../engine/decode'
import type { Actor } from '../contracts'
import { acts, words, type Act } from './acts'
import { manners, plain } from './manners'
import { at, blank, ease, rise, type Body, type Hand, type Shown } from './pose'
import { frameOf } from '../../engine/frame'
import { asked, burden, fingers, hairBehind, hangs, joints, walksOpen, type Joints, type Limb, type Point } from './rigs'
import { createShade, createTouch } from './shade'
import { armOf, type Arm, type Drape } from './drape'
import { again, kindOf, taste } from './taste'
import { souls, steer, type Soul } from './crowd'
import { held as drawings, offered, type Down, type Held, type HeldHand } from './held'
import { vapour } from './vapour'
import { BESIDE, minding } from './minds'
import { FACE_NAMES, faceRigs, feeling, flat, heardLine, mix as faceMix, THINGS, topicOf, weights, type Face, type Feeling } from './faces'

export { cues } from './cues'
export { edible } from './taste'
/** Everything an Actor could do before, and acting. */
export type CastActor = Actor & {
  /** Plays a gesture by name (acts.ts). Resolves when it is over; one that stays (sit, read, turn, rice) resolves when it is reached and lasts until "rest". Unknown names do nothing. */
  act(name: string): Promise<void>
  /** The face and the glance that go with a line, for somebody it is about (faces.ts). One of the four by its name works too. */
  feel(text: string): void
  /** Something has happened: the drawing for it (held.ts), so many seconds from now, once a visit. */
  turn(how: string, after?: number): void
  /** Keep looking at a point in the same coordinates as `object.position`. null: at whoever matters. */
  lookAt(p: T.Vector3 | null): void
  /** Something is handed over: `g` moves from the player's hands into theirs and stays there. The old way (a child called "gift") does the same. */
  take(g: T.Object3D): void
}
type Cell = { a: number; x: number; y: number; w: number; h: number; ux: number; uy: number }
type Drawing = {
  unitsPerMetre: number
  texelsPerUnit: number
  rig: { neck: Point; shoulderL: Point; shoulderR: Point; tail?: Point; hand?: Point; scale?: number; walk: 'step' | 'hop' | 'glide' }
  order: string[]
  atlases: { file: string; form?: string; w: number; h: number }[]
  layers: Record<string, Cell[]>
  grip?: Point
  fan?: [string, number, number][]
  /** How far each layer stands out: 17 x 17 over its cell, in drawing units (tools/game/cast/kit/form.js). */
  relief?: Record<string, number[]>
}

async function read(id: string) {
  const dir = id === 'tanuki' ? '/art/' : '/art/cast/'
  const response = await fetch(dir + id + '.json')
  if (!response.ok) throw Error('Missing drawing ' + id)
  const data: Drawing = await response.json()
  if (id === 'tanuki') {
    data.rig = { neck: [0, 525], shoulderL: [-165, 480], shoulderR: [300, 385], tail: [-110, 205], walk: 'step' }
    data.order = 'tail coatBack legL legR body sash coatFront fanSleeve fan fanArm fanThumb armChest head hat earL earR eyesOpen eyesHalf eyesClosed pupils browL browR mouth mouthShut'.split(' ')
  }
  const sub = id.includes('/') ? id.slice(0, id.lastIndexOf('/') + 1) : ''
  const maps = await Promise.all(
    data.atlases.map(async (a) => {
      const map = await decoded(dir + sub + a.file, { premultiply: true })
      map.anisotropy = 4
      return map
    }),
  )
  // which way the paint faces, for the lamps (shade.ts)
  const forms = await Promise.all(data.atlases.map(async (a) => { if (!a.form) return null; const form = await decoded(dir + sub + a.form); form.generateMipmaps = false; form.minFilter = T.LinearFilter; return form }))
  return { data, maps, forms }
}

const cache = new Map<string, { refs: number; ready: ReturnType<typeof read> }>()
async function acquire(id: string) {
  const entry = cache.get(id) ?? { refs: 0, ready: read(id) }
  cache.set(id, entry)
  entry.refs++
  try {
    const { data, maps, forms } = await entry.ready
    return {
      data,
      maps,
      forms,
      release() {
        if (--entry.refs) return
        cache.delete(id)
        maps.forEach((m) => m.dispose()); forms.forEach((m) => m?.dispose())
      },
    }
  } catch (error) {
    if (cache.get(id) === entry) cache.delete(id)
    throw error
  }
}

/** Everybody who is about, so they can look at each other. */
const about = new Set<{ object: T.Object3D; talking: () => boolean; height: number; /** Somebody looks at them. */ met?: (by: { object: T.Object3D; height: number }) => void }>()
/** The edge of the counter on the guests' side: where a hand lies on it, and how much nearer they come for that. */
const DESK = { y: 1.02, z: 1.28, near: 0.24 }
/** The drinks fridge, where the marbles are. */
const FRIDGE = new T.Vector3(-4.24, 1.2, -0.36)
/** What there is to look at in the shop while one waits: the pot, the lid of the steamer, the rain at the windows, the shelves. */
const SIGHTS = [[-1.3, 1.05, -1.6], [1.6, 1.15, -1.6], [-1.3, 1.05, -1.6], [-3, 1.5, 3.6], [2.3, 1.1, 1.3], [3, 1.5, 3.6], [-2.3, 1.1, 1.3]].map(([x, y, z]) => new T.Vector3(x, y, z))
type Kind = 'legs' | 'arm' | 'hand' | 'head' | 'hair' | 'tail' | 'body' | 'tray' | 'floor'
type Rest = { p: Float32Array; uv: Float32Array; material: T.Material; /** Only an arm: where each point sits along it, and how far beside it. */ along?: Float32Array }
type Part = { name: string; kind: Kind; side: 0 | 1; mesh: T.Mesh; mass: T.Mesh | null; frames: Rest[]; shownFrame: number; /** Eyes and mouth: how each corner goes with the face. */ bend?: Float32Array; w: Float32Array; leg: Int8Array; /** Only an arm: how many corners of its net do not bridge from forearm to upper arm. */ whole?: number; /** Only an arm: how long the straight piece before the hand is drawn. */ end?: number }
type Solved = { ex: number; ey: number; ez: number; hx: number; hy: number; hz: number; ua: number; us: number; fa: number; fs: number; ha: number; /** 0 as drawn, 1 somewhere else */ moved: number }
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const settle = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)
const face = (name: string) => /^(head|hat|ear|eyes|pupils|brow|mouth|front|turned|whistle|back(Shut|Open))/.test(name)

/** An arm as one soft line: straight, round the elbow, straight. 25 points with the way it goes there: x, y, tx, ty. Whatever the elbow does, the arm keeps its width. */
const BENDS = 24
function spine(out: Float32Array, sx: number, sy: number, ex: number, ey: number, hx: number, hy: number, /** How far the elbow was bent a moment ago. */ was = 0) {
  const a = Math.hypot(ex - sx, ey - sy) || 1e-4, b = Math.hypot(hx - ex, hy - ey) || 1e-4, ux = (ex - sx) / a, uy = (ey - sy) / a, fx = (hx - ex) / b, fy = (hy - ey) / b, r = 0.42 * Math.min(a, b)
  const Ax = ex - ux * r, Ay = ey - uy * r, Bx = ex + fx * r, By = ey + fy * r, from = Math.atan2(uy, ux), raw = turn(Math.atan2(fy, fx) - from)
  // an arm drawn folded flat trembles about 180 degrees: a hair past it is still the same way round, or the whole sleeve swings about for one frame
  const by = Math.abs(raw - was) > Math.PI && Math.PI * 2 - Math.abs(raw) < 4 ? raw - Math.sign(raw) * Math.PI * 2 : raw
  for (let i = 0; i <= BENDS; i++) {
    let x: number, y: number, t = 0
    if (i <= 8) { x = sx + ((Ax - sx) * i) / 8; y = sy + ((Ay - sy) * i) / 8 } else if (i >= 16) { t = 1; x = Bx + ((hx - Bx) * (i - 16)) / 8; y = By + ((hy - By) * (i - 16)) / 8 } else { t = (i - 8) / 8; const p = (1 - t) ** 2, q = 2 * t * (1 - t), w = t * t; x = p * Ax + q * ex + w * Bx; y = p * Ay + q * ey + w * By }
    out[i * 4] = x; out[i * 4 + 1] = y; out[i * 4 + 2] = Math.cos(from + by * t); out[i * 4 + 3] = Math.sin(from + by * t)
  }
  bent = by; return out
}
let bent = 0

export async function loadActor(id: string): Promise<CastActor> {
  const object = new T.Group(), body = new T.Group()
  object.add(body)
  const art = id === 'beto' ? null : await acquire(id)
  const extra = art ? await acquire('extra/extra').catch(() => null) : null
  const data = art?.data, rig = data?.rig
  const unit = (rig?.scale ?? 1) / (data?.unitsPerMetre ?? 700)
  const J: Joints = joints[id] ?? { l: { s: rig?.shoulderL ?? [0, 0], e: [-120, 400], h: [-120, 300] }, r: { s: rig?.shoulderR ?? [0, 0], e: [120, 400], h: rig?.hand ?? [120, 300] }, hip: 200, free: 'lr' }
  const manner = manners[id] ?? plain, facial = faceRigs[id]
  object.userData.hand = [(rig?.hand?.[0] ?? 120) * unit, (rig?.hand?.[1] ?? 300) * unit]
  const plainLayers = data ? Object.entries(data.layers).filter(([n]) => n !== 'shadow').flatMap(([, c]) => c) : []
  const height = data ? Math.max(...plainLayers.map((c) => c.uy)) * unit : 1.65
  const eye = data?.layers.eyesOpen?.[0]
  const headHeight = eye && data && eye.w > 10 ? (eye.uy - eye.h / 2 / data.texelsPerUnit) * unit : height * 0.86
  const headCell = data?.layers.head?.[0] ?? data?.layers.body?.[0]
  const headHalf = headCell && data ? (headCell.w / data.texelsPerUnit / 2) * unit : 0.15
  const neck = rig ? rig.neck.map((v) => v * unit) as Point : [0, 1.3] as Point
  const hip = J.hip * unit, hem = (J.hem ?? J.hip) * unit, legless = J.cut === undefined
  const measures: Body = { id, k: clamp(headHeight / 1.5, 0.42, 1.25), wide: Math.max(0.09, ((J.r.s[0] - J.l.s[0]) / 2) * unit), hip: Math.max(hip, neck[1] * 0.45), neck: Math.max(neck[1], hip + 0.16), face: headHeight, top: height, main: J.free.includes('l') ? 'l' : 'r', free: { l: J.free.includes('l'), r: J.free.includes('r') }, head: headHalf }
  // whoever has no body to speak of keeps the hands near the shoulders
  if (id === 'kasa' || id === 'lanternghost' || id === 'teapot') { measures.hip = J.l.s[1] * unit - 0.2; measures.neck = J.l.s[1] * unit + 0.04 }
  
  // ---- paint
  const warm = uniform(new T.Color()), cool = uniform(new T.Color())
  const fade = uniform(1), base = uniform(0), glow = uniform(0),
    solid = uniform(0) // only the traveller: 0 a few lines on air, 1 a figure on paper, once somebody has painted them
  const y = positionWorld.y.sub(base).div(uniform(height)) // a uniform, so that everybody shares one program
  const grain = mx_noise_float(positionGeometry.mul(22)), shade = createShade(headHeight * 0.8, id === 'forgotten' ? 0.45 : id === 'lanternghost' ? 0.6 : 0, height, !!facial || id === 'you')
  const edge = fade.mul(1.5).sub(0.25).sub(y).add(grain.mul(0.16))
  const light = mix(cool, warm, smoothstep(0.04, 0.9, y)).mul(glow.mul(0.55).add(1))
  const paint = (map: T.Texture, form: T.Texture | null, plainly = false) => {
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, alphaTest: 0.004, side: T.DoubleSide })
    const s = texture(map, uv())
    const ink = sRGBTransferEOTF(s.rgb.div(s.a.max(0.0001))) as typeof s.rgb
    m.colorNode = shade.lit(ink, form, y, grain, attribute('paint', 'vec3')).mul(light).mul(mix(0.22, 1, smoothstep(0, 0.09, edge)))
    m.opacityNode = s.a.mul(smoothstep(-0.05, 0.03, edge))
    if (id === 'forgotten' && !plainly) {
      const line = smoothstep(0.22, 0.6, s.a)
      // the paper goes into the dusk of the floor, and the ink is laid on heavier there: a figure that stands in the room, not a cut-out held up in it
      const low = float(1).sub(smoothstep(0.02, 0.62, y.add(grain.mul(0.05)))), wash = mix(color('#ffffff'), color('#8f7a80'), low)
      const paper = mix(wash.mul(color('#e8d9b8')), mix(color('#4a4256'), color('#2b2433'), low), line).mul(light)
      m.colorNode = mix(m.colorNode as typeof ink, paper, solid)
      m.opacityNode = mix(s.a, smoothstep(0.015, 0.06, s.a).mul(0.97), solid).mul(smoothstep(-0.05, 0.03, edge))
    }
    return m
  }
  const materials = art?.maps.map((map, i) => paint(map, art.forms[i] ?? null)) ?? []
  // once a figure is painted it also counts as solid, or glass, steam and glints behind it would be drawn over it
  const solids = new Map(materials.map((m, i) => { const d = new T.MeshBasicNodeMaterial({ transparent: true, colorWrite: false, depthWrite: true, alphaTest: 0.5, side: T.DoubleSide }); const whole = texture(art!.maps[i]!, uv()).a; d.opacityNode = (id === 'forgotten' ? smoothstep(0.015, 0.06, whole) : whole).mul(smoothstep(-0.05, 0.03, edge)) /* the traveller's paper too, or the edges of what is behind are drawn across it */; return [m as T.Material, d] as const }))
  const shownFade = uniform(1), propMaterial = extra ? paint(extra.maps[0]!, extra.forms[0] ?? null, true) : null
  if (propMaterial) propMaterial.opacityNode = (propMaterial.opacityNode as ReturnType<typeof float>).mul(shownFade)

  // ---- the floor: one soft pool under the figure, one small dark one under each foot
  const spread = Math.max(0.2, ((data?.layers.body?.[0]?.w ?? 300) / (data?.texelsPerUnit ?? 1.3)) * unit * 0.5)
  const reach = spread * 2 + 1.1, footA = uniform(new T.Vector3(0, 0, 0)), footB = uniform(new T.Vector3(0, 0, 0)), footSize = uniform(new T.Vector2(0.1, 0.05)), pool = uniform(0.3), poolSize = uniform(spread), poolAt = uniform(new T.Vector2()), cast = uniform(new T.Vector2(0.001, 0)), castDark = uniform(0)
  const shadowMat = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), shadowInk = uniform(new T.Color(0x160f26)); shadowMat.colorNode = shadowInk
  const spotAt = uv().sub(0.5).mul(uniform(new T.Vector2(reach, -reach))) // metres from between the feet: right, and towards the viewer
  const under = (f: typeof footA) => float(1).sub(smoothstep(0.35, 1.25, spotAt.sub(f.xy).div(footSize).length())).mul(f.z)
  const onto = spotAt.sub(poolAt), along = onto.dot(cast).div(cast.dot(cast)).clamp(0, 1) // away from the lamp it is longer, softer and paler
  const thrown = float(1).sub(smoothstep(0.25, 1.15, onto.sub(cast.mul(along)).length().div(poolSize.mul(along.mul(0.5).add(0.72))))).mul(along.mul(0.75).oneMinus()).mul(castDark)
  shadowMat.opacityNode = under(footA).max(under(footB)).max(float(1).sub(smoothstep(0.1, 1.3, onto.div(vec2(poolSize, poolSize.mul(0.8))).length())).mul(pool)).max(thrown).mul(fade)
  const shadow = new T.Mesh(new T.PlaneGeometry(reach, reach), shadowMat)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.004
  if (art) object.add(shadow)
  const touch = createTouch(spread * 2.5, fade); if (art) object.add(touch.mesh)

  // ---- the parts, as small nets that can bend
  const parts: Part[] = []
  const legMid: Point[] = [[0, hip], [0, hip]], footAt: number[] = [-0.06, 0.06]
  const limbs: [Limb, Limb] = [J.l, J.r].map((q) => ({ s: q.s.map((v) => v * unit) as Point, e: q.e.map((v) => v * unit) as Point, h: q.h.map((v) => v * unit) as Point, ...(q.plumb ? { plumb: true } : {}) })) as [Limb, Limb]
  /** The hanging drawing of an arm that is drawn folded. */
  const openLimbs = [J.open?.l, J.open?.r].map((q) => q && { s: q.s.map((v) => v * unit) as Point, e: q.e.map((v) => v * unit) as Point, h: q.h.map((v) => v * unit) as Point })
  const relief = (name: string, kind: Kind, x: number, half: number) => {
    const dome = (d: number, w: number, c = 0) => d * Math.max(0, 1 - ((x - c) / w) ** 2)
    if (kind === 'head') return 0.02 + dome(headHalf * 0.4, headHalf * 1.15, neck[0]) + (name === 'front' ? 0.012 : name.startsWith('head') || name === 'turned' ? 0 : 0.006)
    if (kind === 'hair') return -headHalf * 0.35
    if (kind === 'tail') return -0.07
    if (kind === 'legs') return -0.012
    if (kind === 'body') return name === 'coatBack' ? -0.04 : dome(0.05 * measures.k, half)
    return 0.03
  }
  /** The same, from the drawing itself: round like what it shows, and curling back at the edge. */
  const G = 16, sample = (g: number[], fx: number, fy: number) => { const x = clamp(fx, 0, 1) * G, yy = clamp(fy, 0, 1) * G, i = Math.min(G - 1, Math.floor(x)), j = Math.min(G - 1, Math.floor(yy)), u = x - i, v = yy - j, a = j * (G + 1) + i; return (g[a]! * (1 - u) + g[a + 1]! * u) * (1 - v) + (g[a + G + 1]! * (1 - u) + g[a + G + 2]! * u) * v }
  const under3 = (name: string, ux: number, uy: number) => { const g = data?.relief?.[name], c = data?.layers[name]?.[0]; return g && c && data ? sample(g, ((ux - c.ux) * data.texelsPerUnit) / c.w, ((c.uy - uy) * data.texelsPerUnit) / c.h) * unit : 0 }
  const round = (g: number[], name: string, as: string, kind: Kind, fx: number, fy: number, ux: number, uy: number) => {
    const own = sample(g, fx, fy) * unit, thin = clamp(own, -0.01, 0.03), skullZ = () => under3(data?.layers.head ? 'head' : 'body', ux, uy)
    if (kind === 'head') return 0.02 + (name === 'head' || name === 'turned' || !data?.layers.head && name === 'body' ? own : name === 'front' || name === 'hat' ? Math.max(0, skullZ()) * 0.9 + (own > 0 ? 0.01 + own * 0.3 : own) : name.startsWith('ear') ? own * 0.7 : skullZ() + 0.006)
    if (kind === 'hair') return -headHalf * 0.35 - Math.max(0, own) * 0.6
    if (kind === 'tail') return -0.07 + own * 0.5
    if (kind === 'legs') return -0.012 + own * ease((0.93 - fy) / 0.2)
    if (kind === 'body') return name === 'coatBack' ? -0.04 : name === 'body' ? clamp(own, -0.02, 0.1 * measures.k) : clamp(under3('body', ux, uy), 0, 0.1 * measures.k) + 0.008
    return 0.03 + clamp(under3('body', ux, uy), 0, 0.05) * 0.6 + thin
  }
  function add(name: string, source: Drawing, cells: Cell[], mats: T.Material[], as = name, shift: Point = [0, 0], spin = 0) {
    const kind: Kind = /_(floor|stick)$/.test(as) ? 'floor' : /^leg/.test(as) ? 'legs' : /^arm/.test(as) ? 'arm' : /^(hand|prop)/.test(as) ? 'hand' : as === 'held' && id === 'hitotsume' ? 'tray' : as === 'held' ? 'body' : as === 'tail' ? 'tail' : as === 'back' && hairBehind.has(id) ? 'hair' : face(as) ? 'head' : 'body'
    const side: 0 | 1 = /^(arm|hand|prop)R/.test(as) ? 1 : 0
    const [nx, ny] = kind === 'arm' ? [12, 16] : kind === 'legs' ? [5, 12] : kind === 'body' || kind === 'hair' ? [10, 13] : kind === 'hand' ? [6, 8] : /^(head|front|turned|hat)/.test(name) ? [14, 12] : facial && /^eyes/.test(name) ? [20, 14] : facial && /^mouth/.test(name) ? [12, 6] : [6, 4]
    const cut = kind === 'legs' && J.cut !== undefined && !/^leg[LR]/.test(name) ? J.cut * unit : null, halves = cut === null ? 1 : 2
    const n = (nx + 1) * (ny + 1) * halves, index: number[] = [], leg = new Int8Array(n), w = new Float32Array(n * 2)
    for (let h = 0; h < halves; h++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = h * (nx + 1) * (ny + 1) + j * (nx + 1) + i, b = a + nx + 1; index.push(a, b, a + 1, b, b + 1, a + 1) }
    const c = Math.cos(spin), s = Math.sin(spin), bumps = source === data ? source.relief?.[name] : undefined
    const frames: Rest[] = cells.map((cell) => {
      const atlas = source.atlases[cell.a]!, p = new Float32Array(n * 3), q = new Float32Array(n * 2), W = cell.w / source.texelsPerUnit, H = cell.h / source.texelsPerUnit
      for (let h = 0, v = 0; h < halves; h++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, v++) {
        const k = cut === null ? 0 : clamp((cut / unit - cell.ux) / W, 0, 1), fx = cut === null ? i / nx : h ? k + (1 - k) * (i / nx) : k * (i / nx), fy = j / ny
        const ux = cell.ux + fx * W, uy = cell.uy - fy * H, X = (ux * c - uy * s + shift[0]) * unit, Y = (ux * s + uy * c + shift[1]) * unit
        p[v * 3] = X; p[v * 3 + 1] = Y; p[v * 3 + 2] = bumps ? round(bumps, name, as, kind, fx, fy, ux, uy) : relief(as, kind, X, (W / 2) * unit * 1.05)
        q[v * 2] = (cell.x + fx * cell.w) / atlas.w; q[v * 2 + 1] = 1 - (cell.y + fy * cell.h) / atlas.h
        leg[v] = halves === 2 ? h : /R$/.test(name) ? 1 : 0
      }
      return { p, uv: q, material: mats[cell.a]! }
    })
    const first = frames[0]!.p
    if (kind === 'arm' || kind === 'hand') {
      const { s: S, e: E, h: H, plumb } = limbs[side]
      const off = (x: number, yy: number, a: Point, b: Point) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (yy - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, yy - a[1] - dy * t) }
      for (let v = 0; v < n; v++) { const x = first[v * 3]!, yy = first[v * 3 + 1]!, d1 = off(x, yy, S, E) ** 3, d2 = off(x, yy, E, H) ** 3; w[v * 2] = kind === 'hand' ? 1 : d1 / (d1 + d2 || 1); w[v * 2 + 1] = plumb ? (id === 'forgotten' ? ease((Math.abs(yy - H[1]) - 0.05) / 0.08) * (x < H[0] + 0.06 ? 1 : 0) : ease((H[1] - 0.01 - yy) / 0.05)) : 0 }
    }
    if (kind === 'legs') for (const h of [0, 1]) { let x0 = 1e9, x1 = -1e9, any = false; for (let v = 0; v < n; v++) if (leg[v] === h) { any = true; x0 = Math.min(x0, first[v * 3]!); x1 = Math.max(x1, first[v * 3]!) } if (any) { legMid[h] = [(x0 + x1) / 2, hip]; footAt[h] = (x0 + x1) / 2 } }
    let whole: number | undefined, end = 0
    if (kind === 'arm') {
      const { s: S, e: E, h: H } = (as.endsWith('_open') && openLimbs[side]) || limbs[side], line = spine(new Float32Array((BENDS + 1) * 4), S[0], S[1], E[0], E[1], H[0], H[1])
      end = Math.hypot(line[96]! - line[64]!, line[97]! - line[65]!)
      for (const frame of frames) {
        const along = (frame.along = new Float32Array(n * 3))
        for (let v = 0; v < n; v++) {
          const x = frame.p[v * 3]!, yy = frame.p[v * 3 + 1]!; let best = 1e9
          for (let i = 0; i < BENDS; i++) {
            const o = i * 4, dx = line[o + 4]! - line[o]!, dy = line[o + 5]! - line[o + 1]!, t = clamp(((x - line[o]!) * dx + (yy - line[o + 1]!) * dy) / (dx * dx + dy * dy || 1), 0, 1), px = x - line[o]! - dx * t, py = yy - line[o + 1]! - dy * t, d = px * px + py * py
            if (d < best - 1e-12) { best = d; let tx = line[o + 2]! * (1 - t) + line[o + 6]! * t, ty = line[o + 3]! * (1 - t) + line[o + 7]! * t; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; along[v * 3] = i + t; along[v * 3 + 1] = px * tx + py * ty; along[v * 3 + 2] = -px * ty + py * tx }
          }
        }
      }
      // a folded arm is drawn with the forearm against the upper arm: the bits of net between them are left out as soon as it opens
      const at0 = frames[0]!.along!, good: number[] = [], web: number[] = []
      for (let q = 0; q < index.length; q += 3) { const f = [0, 1, 2].map((i) => at0[index[q + i]! * 3]!); (Math.max(...f) - Math.min(...f) > 9 ? web : good).push(index[q]!, index[q + 1]!, index[q + 2]!) }
      whole = good.length; index.splice(0, index.length, ...good, ...web)
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('paint', new T.BufferAttribute(first.slice(), 3)) // where it is on the drawing, whatever the body does: brush marks stay where they were put
    geometry.setAttribute('position', new T.BufferAttribute(first.slice(), 3).setUsage(T.DynamicDrawUsage)); geometry.setAttribute('uv', new T.BufferAttribute(frames[0]!.uv.slice(), 2)); geometry.setIndex(index)
    geometry.boundingSphere = new T.Sphere(new T.Vector3(0, height / 2, 0), height * 1.3)
    const mesh = new T.Mesh(geometry, frames[0]!.material); mesh.name = name; body.add(mesh)
    const firm = solids.get(frames[0]!.material), mass = firm ? new T.Mesh(geometry, firm) : null; if (mass) body.add(mass)
    const cell0 = cells[0]!, bend = facial && /^(eyes|mouth)/.test(name) ? weights(facial, name, (i) => [first[i * 3]! / unit, first[i * 3 + 1]! / unit], n, { x: cell0.ux + cell0.w / source.texelsPerUnit / 2, y: cell0.uy - cell0.h / source.texelsPerUnit / 2, half: cell0.w / source.texelsPerUnit / 2 }) : undefined
    parts.push({ name: as, kind, side, mesh, mass, frames, shownFrame: 0, w, leg, ...(bend ? { bend } : {}), ...(whole === undefined ? {} : { whole, end }) })
  }
  let legged = false
  if (data && rig) {
    const rename: Record<string, string> = id === 'tanuki' ? { fanSleeve: 'armR', fanArm: 'handR', fanThumb: 'handR', armChest: 'armL', mouth: 'mouthOpen', eyesHalf: 'eyesDown', sash: 'body', coatFront: 'body' } : {}
    for (const name of data.order) {
      if (name === 'fan') { for (const [leaf, degrees] of data.fan ?? []) add(leaf, data, data.layers[leaf]!, materials, 'propR', data.grip, (degrees * Math.PI) / 180) } else add(name, data, data.layers[name]!, materials, rename[name] ?? name)
      if (id === 'tanuki' && extra && propMaterial) { if (name === 'fanThumb') add('paw', extra.data, extra.data.layers.paw!, [propMaterial], 'handR_paw'); if (name === 'mouthShut') add('whistle', extra.data, extra.data.layers.whistle!, [propMaterial], 'whistle') }
    }
  }
  legged = parts.some((q) => q.kind === 'legs')
  const bodyAt = parts.findIndex((q) => q.name === 'body')
  // The fox lady's tail, only while the round mirror is painted: also when the game is paused in the next frame
  if (id === 'kitsune') object.userData.reveal = (on: boolean) => { for (const q of parts) if (q.kind === 'tail') { q.mesh.visible = on; if (q.mass) q.mass.visible = on && fade.value > 0.98 } }
  // things in the air or in the hands while acting, made when first needed
  const things = new Map<string, T.Mesh>()
  const thing = (name: string, i: number) => {
    const key = name + i; let m = things.get(key); if (m || !extra || !propMaterial) return m
    const cell = extra.data.layers[name]?.[0], atlas = extra.data.atlases[0]!; if (!cell) return
    const W = cell.w / 1.3 / 700, H = cell.h / 1.3 / 700, g = new T.PlaneGeometry(W, H).translate(cell.ux / 700 + W / 2, cell.uy / 700 - H / 2, 0), q = g.attributes.uv!
    g.setAttribute('paint', g.attributes.position!.clone())
    for (let v = 0; v < q.count; v++) q.setXY(v, (cell.x + q.getX(v) * cell.w) / atlas.w, 1 - (cell.y + (1 - q.getY(v)) * cell.h) / atlas.h)
    m = new T.Mesh(g, propMaterial); m.name = 'thing ' + name; body.add(m); things.set(key, m); return m
  }
  // a line drawn in the air
  const INK = 72; let ink: { mesh: T.Mesh; at: T.Vector3[]; age: number; alpha: { value: number } } | null = null
  function trace(p: T.Vector3 | null, dt: number) {
    if (p && (!ink || ink.age > 0.3)) {
      if (!ink) {
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(INK * 6), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('side', new T.BufferAttribute(new Float32Array(INK * 2).map((_, i) => i % 2), 1))
        const q: number[] = []; for (let i = 0; i < INK - 1; i++) q.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(q)
        const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide }), alpha = uniform(1), across = (attribute('side', 'float') as unknown as ReturnType<typeof float>).sub(0.5).abs().mul(2)
        m.colorNode = vec4(mix(color('#fff3cf'), color('#1b1420'), smoothstep(0.55, 0.72, across)), alpha.mul(smoothstep(1, 0.82, across)))
        const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; body.add(mesh); ink = { mesh, at: [], age: 0, alpha }
      }
      ink.at = []
    }
    if (!ink) return
    ink.age = p ? 0 : ink.age + dt; ink.alpha.value = 1 - ease((ink.age - 1.4) / 1.2); ink.mesh.visible = ink.alpha.value > 0.01 && ink.at.length > 1
    if (!p) return
    const last = ink.at[ink.at.length - 1]; if (last && last.distanceTo(p) < 0.006) return
    ink.at.push(p.clone()); if (ink.at.length > INK) ink.at.splice(1 + Math.floor(ink.at.length / 2), 1)
    drawInk()
  }
  function drawInk() {
    if (!ink || ink.at.length < 2) return
    const a = ink.mesh.geometry.attributes.position as T.BufferAttribute, n = ink.at.length, k = 0.02 * Math.max(0.7, measures.k)
    for (let i = 0; i < INK; i++) { const j = Math.min(i, n - 1), q = ink.at[j]!, u = ink.at[Math.max(0, j - 1)]!, v = ink.at[Math.min(n - 1, j + 1)]!; let dx = v.x - u.x, dy = v.y - u.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; const w = k * (0.75 + 0.35 * Math.sin(j * 0.7)); a.setXYZ(i * 2, q.x - dy * w, q.y + dx * w, q.z + 0.01); a.setXYZ(i * 2 + 1, q.x + dy * w, q.y - dx * w, q.z + 0.01) }
    a.needsUpdate = true
  }

  // ---- memory of the movement
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const world = new T.Vector3(), local = new T.Vector3(), heading = new T.Vector3(), tmp = new T.Vector3(), tmp2 = new T.Vector3(), M = new T.Matrix4()
  let seed = (object.id * 7919) % 2147483647 || 1
  const chance = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  let talking = false, mood: Parameters<Actor['mood']>[0] = 'idle', moodAge = 0, first = true, disposed = false, clock = 0
  let walk: { from: T.Vector3; target: T.Vector3; speed: number; done: () => void } | undefined
  let bleed: { to: number; speed: number; done: () => void } | undefined
  let pace = 0, phase = 0, gait = 0, walked = 0, still = 0, landed = 0, feetAt = 0, arriving = false
  let blinkAt = 1.5 + chance() * 3, idleAt = 3, idleNo = 0, talkAt = 0, glanceAt = 2 + chance() * 3, glance: { object: T.Object3D; height: number } | null = null, glanceEnd = 0
  /** Whoever waits looks about, and at you when you come near. `seen`: how far off you were, a little while ago. */
  let sight: T.Vector3 | null = null, sightNo = object.id % SIGHTS.length, sightEnd = 0, yours = 0, seen = 0
  /** What they are half turned to while they wait; `beside`: you are near; `loose`: the body has been away from you, and comes all the way back. */
  const mind = minding(id, object, headHeight); let toward: T.Vector3 | null = null, beside2 = false, loose = false
  let gazeAt: T.Vector3 | null = null, heard: object | null = null, met: { object: T.Object3D; height: number } | null = null
  /** The face: how much of each of the four there is now, what a line asked for and until when, and what stays of it when nobody speaks. */
  const shows: Record<Face, number> = { glad: 0, worn: 0, surprised: 0, soft: 0 }, looksLike = flat(); let felt: Feeling | null = null, feltAt = -9, feltEnd = 0, own = facial?.own
  /** What a line is about, and from when to when they look at it. */
  let topic: T.Vector3 | null = null, topicAt = 0
  const spot = Object.fromEntries(Object.entries(THINGS).map(([k, v]) => [k, new T.Vector3(...v)])) as Record<keyof typeof THINGS, T.Vector3>
  function feel(text: string, seconds = 0) {
    const f = (FACE_NAMES as string[]).includes(text) ? { face: text as Face, stays: false } : feeling(id, text), about = topicOf(text)
    if (facial) { felt = f; feltAt = clock; feltEnd = seconds ? clock + seconds : Infinity; if (f?.stays) own = f.face === 'glad' ? ['glad', 0.4] : f.face === 'surprised' ? own : [f.face, Math.max(0.4, own?.[1] ?? 0)] }
    if (about) { topic = spot[about]; topicAt = clock + 0.35 }
  }
  type Playing = { name: string; act: Act; t: number; auto: boolean; done: () => void }
  let playing: Playing | null = null
  /** Something has been given to them and they are about to say what they think of it. */
  let verdict: 'glad' | 'puzzled' | null = null
  const staying = new Map<string, { act: Act; t: number; out: number }>()
  const slot = (name: string) => (name === 'sit' ? 'seat' : name === 'turn' ? 'back' : name === 'peek' ? 'look' : /^(rice|cucumber|tea)$/.test(name) ? 'thing' : 'hands')
  let gift: { o: T.Object3D; age: number; from: T.Vector3 | null; wide: number; tall: number; hang: boolean; /** A festival mask: worn, not held. */ mask: boolean; keep: T.Euler; /** What it is. */ name: string; /** The wrong thing, on its way back to you: for how many seconds. */ back?: number } | null = null
  /** A scarf, blanket or towel round the shoulders, and where it lies when they stand straight. */
  let cloth: { o: T.Object3D; at: T.Vector3 } | null = null
  /** A blanket or a towel is one more painted layer: over the arms, under the head. */
  let shawl: Drape | null = null
  /** The thing they sit with, and how far it still is from where it belongs. */
  const handed: { g: object | null; two: boolean; at: T.Vector3; off: T.Vector3 } = { g: null, two: false, at: new T.Vector3(), off: new T.Vector3() }
  const reaches = [openLimbs[0] ?? limbs[0], openLimbs[1] ?? limbs[1]].map((l) => armOf(l)) as [number, number], underHead = parts.findIndex((p) => p.kind === 'head')
  function wrap(d: Drape) { shawl?.dispose(); shawl = d; d.dress((ink) => shade.lit(ink, null, y, grain).mul(light).mul(mix(0.22, 1, smoothstep(0, 0.09, edge))), smoothstep(-0.05, 0.03, edge)) }
  /** Springs: a value, its speed. */
  const names = ['yaw', 'nod', 'tilt', 'lean', 'bow', 'crouch', 'lift', 'spin', 'seat', 'tail', 'lx', 'ly', 'lz', 'lt', 'lw', 'rx', 'ry', 'rz', 'rt', 'rw', 'tip', 'gx', 'gy', 'gz', 'gt', 'gp', 'desk', 'near', 'slip', 'le', 're'] as const
  type Name = (typeof names)[number]
  const now = Object.fromEntries(names.map((n) => [n, 0])) as Record<Name, number>, vel = { ...now }
  const pull = (n: Name, to: number, stiff: number, damp: number, dt: number) => {
    if (dt > 0.12 || first) { now[n] = to; vel[n] = 0; return }
    for (let left = dt; left > 1e-6; left -= 1 / 120) { const h = Math.min(left, 1 / 120); vel[n] += ((to - now[n]) * stiff * stiff - vel[n] * 2 * damp * stiff) * h; now[n] += vel[n] * h }
  }

  function transition(to: number, seconds: number, done: () => void) {
    bleed?.done()
    bleed = undefined
    if (seconds <= 0 || disposed) {
      fade.value = to
      done()
    } else bleed = { to, speed: 1 / seconds, done }
  }
  function play(raw: string, auto = false): Promise<void> {
    const own = raw === 'leave' ? manner.leave : raw === 'arrive' ? manner.arrive[0] : raw === 'glad' ? manner.glad : undefined, name = own ?? words[raw] ?? raw
    if ((name === 'sip' || name === 'dream') && gift && !walk) { const g = gift; playing?.done(); return new Promise((done) => { playing = { name: 'taste', act: again(g.name, g, name === 'dream'), t: 0, auto: true, done } }) }
    if (name === 'rest') { for (const s of staying.values()) if (s.out < 0) s.out = 0; playing?.done(); playing = null; return Promise.resolve() }
    const act = acts[name]; if (!act || disposed || !data || (name === 'ball' && !data.layers.propL_ball)) return Promise.resolve()
    if (auto && (playing || staying.has('hands') || (set?.take || stance.sat !== null) && stance.is)) return Promise.resolve()
    if (act.stays) {
      const key = slot(name); if (staying.get(key)?.act !== act) staying.set(key, { act, t: 0, out: -1 })
      return new Promise((done) => { const until = clock + act.d; waits.push({ until, done }) })
    }
    if (name === 'square') staying.delete('thing') // puts it away first: the hand is needed
    playing?.done()
    return new Promise((done) => { playing = { name, act, t: 0, auto, done } })
  }
  const waits: { until: number; done: () => void }[] = []
  /** The old woman wears hers from the nose up, as she says herself; the others on the side of the head. */
  const overEyes = id === 'granny'
  function adopt(o: T.Object3D, eyeAt: T.Vector3 | null) {
    const box = new T.Box3().setFromObject(o), size = box.getSize(tmp), name = o.children[0]?.name ?? '', hang = /umbrella/.test(name)
    staying.delete('thing') // whatever they had themselves goes away for it
    if (/^mask/.test(name) && !allHead) o.scale.multiplyScalar(overEyes ? 2.3 : 1.3) // worn on the head it has to be a mask one can make out
    gift = { o, age: 0, from: eyeAt ? eyeAt.clone() : null, wide: Math.min(0.3, Math.max(0.05, Math.min(size.x, size.z || size.x))), tall: size.y, hang, mask: /^mask/.test(name) && !allHead, keep: o.rotation.clone(), name }
  }

  // ---- the drawing they hold (held.ts)
  const set = drawings[id], stance: { is: Held | null; was: Held | null; at: number; turned: Held | null; next: Held | null; due: number; /** Has had its turn this visit. */ spent: boolean; until: number; /** Which turn is to come. */ how: string; /** Since when they sit, if they do. */ sat: number | null } = { is: null, was: null, at: -9, turned: null, next: null, due: 0, spent: false, until: 0, how: '', sat: null }
  /** An arm behind the back is painted behind the body, for as long as it is there. */
  const hidden: [boolean, boolean] = [false, false], DOOR = new T.Vector3(-2, 1.4, 3.6); let doorSeen = false
  let emptyR = false, seenOffer = offered.n, offerFrom = 0, offerEnd = 0
  const elbows: [[number, number, number] | null, [number, number, number] | null] = [null, null]
  /** Sitting by the window (or on her stool) has a drawing of its own, but not on the nights on which it is to stay as it was. */
  const seatOf = () => (set?.seat && staying.has('seat') && !staying.has('back') && !walk && frameOf(object)?.id === 'shop' && fade.value >= 0.02 && !set.seat.not?.includes(object.userData.night as number) ? set.seat : null)
  /** What they carry goes down beside them: 1 still where they carried it, 0 on the floor. `downAt`: since when. */
  /** The right hand is at the thing that is put down or taken up. */
  let reaching = false
  let carried = 0, onShoulder = false, downAt = -9
  /** Sent on while something of theirs stands on the floor: a hand goes to it, it comes along, then they stand, then they go. */
  let parting: { go: () => void; done: () => void; at: number; /** How far up it already was. */ from: number; up: boolean } | null = null
  const REACH = 0.32, LIFT = 0.58, STAND = 0.34
  const downOf = (h: Held | null): Down | undefined => h?.sets ?? (set?.down && h?.layers?.includes(set.down.on) ? set.down : undefined)
  /** A point of what stands on the floor (or is on its way there), from where it is drawn. */
  function stood(v: T.Vector3, q: Down, c: number) {
    const leaning = Math.sin(now.lean), z = v.z, b = ease((c - 0.72) / 0.28) /* out past the edge first, then down */
    up3.set(v.x + q.from[0] * unit, v.y + q.from[1] * unit, z + 0.03); torso(up3)
    if (stance.sat !== null) { // beside the seat, against its board
      v.x += (q.by ?? 0) * (1 - c) + q.from[0] * unit * c; const up = v.y - v.x * leaning; if (!q.top) v.x += v.y * leaning * (1 - c); const out = 0.052 + (q.out ?? 0) + 0.07 * Math.min(1, c * 4) /* wide of the edge until it stands */ + (z - 0.03) * 0.08 + v.x * level, ct = Math.cos(now.tip), st = Math.sin(now.tip)
      const Y = up - body.position.y, Z = out - body.position.z // upright, whatever the figure does: it leans back from the edge, the bag does not
      v.y = up3.y * c + ((Y * ct - Z * st) / (1 + clamp(now.tip, 0, 1) * 0.12)) * (1 - c); v.z = (up3.z + ahead()) * b + (Z * ct + Y * st) * (1 - b)
    } else { // upright on the floor, however far the figure leans back from your eye
      const ct = Math.cos(now.tip), st = Math.sin(now.tip), Y = v.y - v.x * leaning - body.position.y, Z = z + wall, x = v.x + v.y * leaning, y = (Y * ct - Z * st) / (1 + clamp(now.tip, 0, 1) * 0.12), w = Z * ct + Y * st
      v.set(x + (up3.x - x) * c, y + (up3.y - y) * c, w + (up3.z - w) * c)
    }
    return v
  }
  /** Between the seat and their feet, what they carry goes round the edge of it and not through. */
  const ahead = () => (SEAT.back + 0.1) * bench
  /** On their feet: how far before them it goes to stand against the front of the counter. */
  let wall = 0
  const up3 = new T.Vector3(), grip3 = new T.Vector3()
  /** Which one it is now. Only in the shop, on their feet: everywhere else they are as they were. */
  function chooseStance(): Held | null {
    const S = seatOf(); if (!S) stance.sat = null
    else {
      if (stance.sat === null) { stance.sat = first ? -9 : clock; stance.turned = null; stance.next = stance.next && S.turns?.[stance.how] || null; stance.due = Math.max(stance.due, clock + 1.3) } // what was said on the way to the seat is meant for the seat
      if (stance.next && clock > stance.due) { stance.turned = stance.next; stance.until = stance.next.lasts ? clock + stance.next.lasts : Infinity; stance.next = null }
      if (stance.turned && clock > stance.until) stance.turned = null
      return stance.turned ?? S.wait
    }
    if (!set || staying.has('seat') || staying.has('back') || frameOf(object)?.id !== 'shop' || fade.value < 0.02 || away && !set.leaves) return null
    if (walk || parting?.up || still < 0.55) { if (set.take) { stance.turned = null; if (walk) stance.next = null } return set.come } // the turn belongs to where it was made
    if (gift && set.take && set.content && gift.o.name === 'gift') { stance.next = null; return gift.age < 1.7 ? set.take : set.content }
    if (stance.next && clock > stance.due && still > 1.1) { stance.turned = stance.next; stance.until = stance.next.lasts ? clock + stance.next.lasts : Infinity; stance.next = null }
    if (stance.turned && clock > stance.until) stance.turned = null
    return stance.turned ?? (set.pot && atDesk() && Math.abs(object.position.x - spot.pot.x) < 0.9 ? set.pot : set.stand && !toWood() ? set.stand : set.wait)
  }
  const atDesk = () => object.position.z < -0.3 && object.position.z > -0.8 && Math.abs(object.position.x) < 1.7
  /** With the counter before them. When you come out on to the floor they turn round to you, and there is no wood on that side to lean on. */
  let faces = false
  const toWood = () => (faces = atDesk() && Math.abs(turn(object.rotation.y - Math.PI)) < (faces ? 0.75 : 0.6))

  const hot = vapour(body)
  // ---- bones
  /** Two bones to a point. The elbow stays on the side it was drawn, unless the hand has gone somewhere that needs the other. */
  const bends = [0, 0].map((_, i) => { const { s, e, h } = limbs[i]!; return Math.sign((h[0] - s[0]) * (e[1] - s[1]) - (h[1] - s[1]) * (e[0] - s[0])) || 1 }), bend = bends.slice()
  function solve(i: 0 | 1, hx: number, hy: number, hz: number, twist: number, moved: number, dt: number): Solved {
    const { s, e, h } = limbs[i]!, a0 = Math.hypot(e[0] - s[0], e[1] - s[1]), b0 = Math.hypot(h[0] - e[0], h[1] - e[1])
    const free = openLimbs[i], a1 = free ? Math.hypot(free.e[0] - free.s[0], free.e[1] - free.s[1]) : a0, b1 = free ? Math.hypot(free.h[0] - free.e[0], free.h[1] - free.e[1]) : b0
    let b = b0 + (Math.max(b1, a1 * 0.92) - b0) * moved, a = a0 + (Math.max(a1, b1 * 0.92) - a0) * moved
    let dx = hx - s[0], dy = hy - s[1], d = Math.hypot(dx, dy) || 1e-4; const far = (a + b) * 1.22
    if (d > far) { dx *= far / d; dy *= far / d; d = far } if (d > (a + b) * 0.999) { const k = d / ((a + b) * 0.999); a *= k; b *= k }
    const along = clamp((a * a - b * b + d * d) / (2 * d), -a, a), up = Math.sqrt(Math.max(0, a * a - along * along)), ux = dx / d, uy = dy / d, out = i ? 1 : -1
    // of the two places an elbow can be, the lower and outer one is the comfortable one
    const score = (q: number) => -(uy * along + ux * up * q) + 0.9 * out * (ux * along - uy * up * q), want = moved < 0.25 ? bends[i]! : score(1) > score(-1) ? 1 : -1
    bend[i]! += (want - bend[i]!) * (dt > 0.12 ? 1 : settle(9, dt)); const q = bend[i]!
    let ex = s[0] + ux * along - uy * up * q, ey = s[1] + uy * along + ux * up * q
    // a hand close to its own shoulder is an arm folded towards you: then the upper arm simply hangs, a little out
    const hangs = moved * ease((0.92 - d / (a1 + b1)) / 0.3); ex += (s[0] + out * a1 * 0.5 - ex) * hangs; ey += (s[1] - a1 * 0.8 - ey) * hangs
    const tx = s[0] + dx, ty = s[1] + dy
    { const long = Math.hypot(tx - ex, ty - ey), most = b1 + (Math.max(b1, a1 * 0.92) * 1.08 - b1) * moved, k = long > most ? (1 - most / long) * moved : 0; ex += (tx - ex) * k; ey += (ty - ey) * k } // a forearm does not grow: the elbow comes up instead
    return { ex, ey, ez: hz * 0.42, hx: tx, hy: ty, hz, ua: Math.atan2(ey - s[1], ex - s[0]) - Math.atan2(e[1] - s[1], e[0] - s[0]), us: Math.hypot(ex - s[0], ey - s[1]) / a0, fa: Math.atan2(ty - ey, tx - ex) - Math.atan2(h[1] - e[1], h[0] - e[0]), fs: Math.hypot(tx - ex, ty - ey) / b0, ha: twist, moved }
  }
  /** Where a point fixed to a bone ends up. */
  const onBone = (x: number, yy: number, from: Point, to: Point, nx: number, ny: number, a: number, k: number, out: Point) => {
    const L = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1, ux = (to[0] - from[0]) / L, uy = (to[1] - from[1]) / L, dx = x - from[0], dy = yy - from[1]; let s = dx * ux + dy * uy; const o = -dx * uy + dy * ux
    s = s <= 0 ? s : s < L ? s * k : s + L * (k - 1); const px = s * ux - o * uy, py = s * uy + o * ux, c = Math.cos(a), n = Math.sin(a); out[0] = nx + px * c - py * n; out[1] = ny + px * n + py * c
  }
  const finger = fingers[id], drawnAt = new T.Vector3()
  const feet = [{ x: 0, y: 0, z: 0, lift: 0 }, { x: 0, y: 0, z: 0, lift: 0 }]
  let arms: [Solved, Solved] = [solve(0, limbs[0].h[0], limbs[0].h[1], 0.05, 0, 0, 1), solve(1, limbs[1].h[0], limbs[1].h[1], 0.05, 0, 0, 1)], sunk = 0, breath = 0, tuck = 0
  /**
   * The shop's window seat (tools/blender/scenes/game_shop.py, window_seat): a cushion 0.515 m high whose front is a hand's breadth before whoever
   * stops at it. Sitting there one goes right back onto it: the lap lies on the cushion from the hips to the knees, which stand just past its
   * front, and the shins hang before it. 0 to 1: how far down that is.
   */
  let setsNow: Down | undefined
  /** On their feet right at a seat: 1. There they stand clear of its edge and with their back to it, or it cuts through them. */
  let clear = 0, rising = false
  let level = 0 // the same for what stands on the floor far to the side: there every degree counts
  let bench = 0, askew = 0 // askew: how much further forward its own right side has to be, to lie level with the edge while it is turned a little
  // the knees stand past the lip of the bench (up to 15 cm before where they stopped); the hips go back by the rest of the thigh, never less than 9 cm
  const thigh = clamp(measures.hip * 0.55, 0.2, 0.34), back = Math.max(0.09, thigh - 0.15), SEAT = { top: 0.515, hips: 0.54, back, knee: thigh - back }
  // whoever is grown has feet that reach the floor: their shins are drawn out to it, shoes as they are. The small ones dangle
  const shin = measures.hip - thigh, reachDown = measures.hip >= 0.55 ? clamp((SEAT.hips - 0.012) / shin, 1, 1.7) * shin : shin, SHOE = 0.07
  /** A leg or a skirt, from its drawing: flat along the cushion as far as the knee, straight down from there. */
  function fold(v: T.Vector3, drop: number, relief: number) {
    const down = drop - thigh, long = down < shin - SHOE ? (down * (reachDown - SHOE)) / Math.max(0.05, shin - SHOE) : down + reachDown - shin
    const y = down > 0 ? Math.max(0.012, SEAT.hips - long) : SEAT.hips + relief, z = (down > 0 ? SEAT.knee + relief : drop - SEAT.back) + v.x * askew
    v.y += (y - body.position.y - v.y) * bench; v.z += (z - body.position.z - v.z) * bench
  }
  /** Everything else that would hang below the seat rests on it: a bag, a tail, the end of a sleeve, a stick. */
  function rest(v: T.Vector3) {
    const under = SEAT.top + 0.006 - v.y - body.position.y; if (under > 0 && v.z + body.position.z - v.x * askew < SEAT.knee + 0.03) v.y += under * bench
  }
  /** Where the edge of the counter is for a hand so far to the side: the figure turns, leans, bows and sinks, the wood does not. */
  function onWood(x: number) {
    const ry = object.rotation.y, z0 = (-DESK.z - 0.07 - object.position.z + (x + body.position.x) * Math.sin(ry)) / Math.min(-0.6, Math.cos(ry)) - body.position.z, y0 = DESK.y - object.position.y - body.position.y, c = Math.cos(now.tip), s = Math.sin(now.tip)
    const y1 = (y0 * c - z0 * s) / (1 + clamp(now.tip, 0, 1) * 0.12), z1 = z0 * c + y0 * s, y2 = y1 * Math.cos(now.lean) - x * Math.sin(now.lean) + sunk - breath - hip, b = -now.bow * stiff
    return { y: hip + y2 * Math.cos(b) - z1 * Math.sin(b), z: z1 * Math.cos(b) + y2 * Math.sin(b) }
  }
  /** Where a hand lies on the lap: so far to the side, so far along from the hip to the knee, so high over the cloth. */
  function onLap(x: number, along: number, high: number) {
    const u0 = SEAT.hips + high - body.position.y + sunk - breath - hip, z0 = thigh * along + 0.03, a = now.bow * stiff * ease(u0 / 0.16), c = Math.cos(a), n = Math.sin(a)
    return { y: hip + u0 * c + z0 * n, z: z0 * c - u0 * n }
  }
  /** The red folded cushions at the far end of the seat (tools/blender/scenes/game_shop.py, window_seat), in shop metres. A sleeve or a bag that comes so far lies over them, the cloth over the lap hangs just before them; nothing goes through them. */
  const FOLDED = { x0: 3.205, x1: 3.735, z0: 2.915, z1: 3.32, top: 0.628 }; let beside = false
  /** How the figure is turned and leant, worked out once for all its points. */
  const leant = { ct: 1, st: 0, c: 1, n: 0, sl: 0 }
  function over(v: T.Vector3, before = false) {
    const { ct, st } = leant, Y = v.y * ct + v.z * st + body.position.y; if (Y > FOLDED.top + (before ? 0.1 : 0) || Y < 0.4) return
    const { c, n, sl } = leant, X = v.x + body.position.x - v.y * sl, Z = v.z * ct - v.y * st + body.position.z, x = object.position.x + c * X + n * Z, z = object.position.z - n * X + c * Z
    if (before) { if (z > FOLDED.z0 - 0.02 && z < FOLDED.z1) v.z += (z - FOLDED.z0 + 0.02) * ease((x - FOLDED.x0 + 0.1) / 0.1) * ease((FOLDED.top + 0.1 - Y) / 0.1) * bench; return }
    const near = ease((x - FOLDED.x0 + 0.05) / 0.05) * ease((FOLDED.x1 + 0.05 - x) / 0.05) * ease((z - FOLDED.z0 + 0.05) / 0.05) * ease((FOLDED.z1 + 0.05 - z) / 0.05); v.y += (FOLDED.top - Y) * near * bench
  }
  /** The board of the seat (window_seat): between sitting and walking, whatever is lower than its cushion stays before it. `much`: 1 all of it, 0 as they sit. */
  function board(v: T.Vector3, much: number) {
    if (much < 0.004) return; const { ct, st } = leant, Y = v.y * ct + v.z * st + body.position.y; if (Y > 0.62 ) return
    const { c, n, sl } = leant, X = v.x + body.position.x - v.y * sl, Z = v.z * ct - v.y * st + body.position.z, x = object.position.x + c * X + n * Z, z = object.position.z - n * X + c * Z
    if (z > 2.88 && z < 3.6 && x > 1.9 && x < 4.1) v.z += ((z - 2.88) / Math.max(0.6, -c)) * ease((0.62 - Y) / 0.09) * much
  }
  const lows = new WeakMap<object, number>()
  /** How far down a part of the drawing reaches. */
  function lowest(p: ArrayLike<number> & object) { let y = lows.get(p); if (y === undefined) { y = Infinity; for (let i = 1; i < p.length; i += 3) y = Math.min(y, p[i]!); lows.set(p, y) } return y }
  const P: Point = [0, 0], Q: Point = [0, 0], out3 = new T.Vector3()
  /** The upper body: breath, bow, and the hip coming down when the knees give way. */
  const stiff = legless && measures.hip < 0.6 ? 0.8 : 1 // whoever is all head bows a little
  // the angle is nearly always that of the point before: a sine is asked for once, not at every point
  let bowA = 0, bowC = 1, bowS = 0, yawA = 0, yawC = 1, yawS = 0, nodA = 0, nodC = 1, nodS = 0, tiltA = 0, tiltC = 1, tiltS = 0
  function torso(v: T.Vector3) {
    if (v.y > hip) { const u = v.y - hip, w = ease(u / 0.16), a = now.bow * w * stiff; if (a !== bowA) { bowA = a; bowC = Math.cos(a); bowS = Math.sin(a) } const c = bowC, s = bowS; v.y = hip + u * c - v.z * s; v.z = v.z * c + u * s; v.y += breath * Math.min(1, u / 0.5) }
    v.y -= sunk; return v
  }
  function skull(v: T.Vector3, w: number) {
    const x = v.x - neck[0], yy = v.y - neck[1], a = now.yaw * w * (id === 'kasa' ? 0.3 : 1), n = (now.nod * 0.72 - now.bow * (stiff < 1 ? 0 : 0.4)) * w, r = now.tilt * w
    if (a !== yawA) { yawA = a; yawC = Math.cos(a); yawS = Math.sin(a) } if (n !== nodA) { nodA = n; nodC = Math.cos(n); nodS = Math.sin(n) } if (r !== tiltA) { tiltA = r; tiltC = Math.cos(r); tiltS = Math.sin(r) }
    const x1 = x * yawC + v.z * yawS, z1 = v.z * yawC - x * yawS, y2 = yy * nodC - z1 * nodS, z2 = z1 * nodC + yy * nodS
    v.set(neck[0] + x1 * tiltC - y2 * tiltS, neck[1] + x1 * tiltS + y2 * tiltC, z2); return v
  }
  const allHead = id === 'kasa' || id === 'lanternghost', rear = parts.some((p) => p.name === 'body_back'), hasBack = allHead || parts.some((p) => p.name === 'turned')
  /** Walking away from you: they show their back if one is painted, and otherwise go out sideways, always the same way round. */
  let away = false, sideways = 1
  /** A cut-out seen from the side is a sheet of paper: nobody who stands or sits lets you get further round than this. `turned`: they were within it a moment ago. */
  const ROUND = 0.85
  let turned = false, satAt: T.Vector3 | null = null
  // who is tall enough, and has a hand to spare that its sleeve lets go so far, lays it on the counter while they wait
  const leans = measures.free.l || measures.free.r ? !manner.glide && !allHead && id !== 'baker' && id !== 'noppera' && id !== 'you' && limbs[0].s[1] > 1.08 : false
  let bounce = 0 // how far the ball is on its way to the floor
  const ballCell = data?.layers.propL_ball?.[0], bottom = ballCell && data ? Math.max(0, ballCell.uy - (ballCell.w / data.texelsPerUnit)) * unit : 0
  const folds: [number, number] = [0, 0], lines = [new Float32Array((BENDS + 1) * 4), new Float32Array((BENDS + 1) * 4)] as const
  function deform(part: Part) {
    const { p, along } = part.frames[part.shownFrame]!, pos = part.mesh.geometry.attributes.position as T.BufferAttribute, to = pos.array as Float32Array, n = p.length / 3, v = out3, arm = arms[part.side], L = limbs[part.side], worn = object.userData.worn ? 0.25 : 1
    const tail = rig?.tail, swing = now.tail * 0.12, line = lines[part.side], leaning = Math.sin(now.lean)
    if (along) { spine(line, L.s[0], L.s[1], arm.ex, arm.ey, arm.hx, arm.hy, folds[part.side]); folds[part.side] = bent; part.mesh.geometry.setDrawRange(0, arm.moved > 0.12 ? part.whole! : Infinity) }
    const last = along ? Math.hypot(line[96]! - line[64]!, line[97]! - line[65]!) || 1e-4 : 1
    if (beside || clear > 0) { leant.ct = Math.cos(now.tip); leant.st = Math.sin(now.tip); leant.c = Math.cos(object.rotation.y); leant.n = Math.sin(object.rotation.y); leant.sl = Math.sin(now.lean) }
    const up0 = ease((1 - bench) * 3), lifted3 = Math.max(up0, ease(carried * 3), parting ? ease((clock - parting.at) / 0.2) : 0)
    for (let i = 0; i < n; i++) {
      v.set(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]! * (part.kind === 'body' ? worn : 1))
      if (part.bend) { const q = part.bend, o = i * 5, m = looksLike; if (part.name.startsWith('mouth')) { v.x += q[o]! * m.wide * unit; v.y += (q[o + 1]! * m.smile + q[o + 2]! * m.tall) * unit } else v.y += (q[o]! * m.brow + q[o + 1]! * m.tilt + q[o + 2]! * m.top + q[o + 3]! * m.low + q[o + 4]! * m.cup) * unit }
      if (part.kind === 'legs') {
        const f = feet[part.leg[i]!]!, w = ease(clamp((hem - v.y) / (hem * 0.82), 0, 1)), drop = clamp(v.y / hip, 0, 1.4)
        v.x += f.x * w; v.z += f.z * w + tuck * (1 - bench) * 0.2 * Math.sin(Math.min(1, drop) * Math.PI); v.y += (f.y + f.lift) * w - sunk * Math.min(1, drop) - (drop > 1 ? 0 : 0)
        if (set && (stance.is || !set.take)) v.y -= v.x * leaning * w // who leans on the counter keeps both feet on the floor
        if (bench > 0.001) { if (p[i * 3 + 1]! < measures.hip) fold(v, measures.hip - p[i * 3 + 1]!, p[i * 3 + 2]!); else rest(v) }
      } else if (part.kind === 'arm' || part.kind === 'hand') {
        const wf = part.w[i * 2]!, hang = part.w[i * 2 + 1]!
        if (along) {
          let f = along[i * 3]!; if (f > 16) { const k = (24 - f) / 8; f = 24 - (8 * (k * part.end! + (last - part.end!) * k * k * (3 - 2 * k))) / last } // the hand and its cuff keep their size, only the sleeve gives
          const j = Math.min(BENDS - 1, Math.floor(f)), t = f - j, o = j * 4, a = along[i * 3 + 1]!, b = along[i * 3 + 2]!; let tx = line[o + 2]! * (1 - t) + line[o + 6]! * t, ty = line[o + 3]! * (1 - t) + line[o + 7]! * t; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l
          Q[0] = line[o]! * (1 - t) + line[o + 4]! * t + tx * a - ty * b; Q[1] = line[o + 1]! * (1 - t) + line[o + 5]! * t + ty * a + tx * b
          if (arm.ha && f > 12) { const d = Math.max(0, 1 - Math.hypot(Q[0] - arm.hx, Q[1] - arm.hy) / 0.14) * arm.ha, c = Math.cos(d), s = Math.sin(d), dx = Q[0] - arm.hx, dy = Q[1] - arm.hy; Q[0] = arm.hx + dx * c - dy * s; Q[1] = arm.hy + dx * s + dy * c }
          if (hang) { Q[0] += (arm.hx + v.x - L.h[0] - Q[0]) * hang; Q[1] += (arm.hy + v.y - L.h[1] - Q[1]) * hang }
          v.set(Q[0], Q[1], p[i * 3 + 2]! * worn + (f < 12 ? (arm.ez * f) / 12 : arm.ez + ((arm.hz - arm.ez) * (f - 12)) / 12)); torso(v); if (bench > 0.001) { if (part.side && (reaching || rising)) { if (rising && !set!.down!.worn) v.z += (Math.max(0, ahead() + 0.05 - arm.hz) * f) / 24 } else rest(v); if (beside) over(v) } if (clear > 0) board(v, part.side && rising ? (setsNow ? Math.max(up0, ease(carried * 3)) : 1) : up0); to[i * 3] = v.x; to[i * 3 + 1] = v.y; to[i * 3 + 2] = v.z; continue
        }
        onBone(v.x, v.y, L.s, L.e, L.s[0], L.s[1], arm.ua, arm.us, P)
        { const a = arm.fa + arm.ha, c = Math.cos(a), s = Math.sin(a), dx = v.x - L.h[0], dy = v.y - L.h[1]; Q[0] = arm.hx + dx * c - dy * s; Q[1] = arm.hy + dx * s + dy * c }
        if (hang) { Q[0] += (arm.hx + v.x - L.h[0] - Q[0]) * hang; Q[1] += (arm.hy + v.y - L.h[1] - Q[1]) * hang }
        const reach = clamp(Math.hypot(Q[0] - arm.ex, Q[1] - arm.ey) / (Math.hypot(arm.hx - arm.ex, arm.hy - arm.ey) || 1), 0, 1), up = clamp(Math.hypot(P[0] - L.s[0], P[1] - L.s[1]) / (Math.hypot(arm.ex - L.s[0], arm.ey - L.s[1]) || 1), 0, 1)
        if (part.name === 'propL_ball') Q[1] -= bounce * bottom
        v.set(P[0] + (Q[0] - P[0]) * wf, P[1] + (Q[1] - P[1]) * wf, p[i * 3 + 2]! * worn + (arm.ez * up) * (1 - wf) + (arm.ez + (arm.hz - arm.ez) * reach) * wf); torso(v); if (bench > 0.001) rest(v)
      } else if (part.kind === 'floor' && setsNow) { stood(v, setsNow, carried)
      } else if (part.kind === 'floor') { v.y -= body.position.y + v.x * leaning } // it stands on the floor, whatever the body does
      else if (part.kind === 'tray') { v.x += (arms[0].hx - limbs[0].h[0] + arms[1].hx - limbs[1].h[0]) / 2; v.y += (arms[0].hy - limbs[0].h[1] + arms[1].hy - limbs[1].h[1]) / 2; v.z += 0.06 + (arms[0].hz + arms[1].hz) / 2; torso(v) }
      else {
        if (part.kind === 'head') skull(v, 1); else if (part.kind === 'hair') skull(v, ease((v.y - neck[1] + 0.1) / 0.16)); else if ((id === 'lanternghost') && part.kind === 'body') skull(v, 0.8)
        if (part.kind === 'tail' && tail) { const dx = v.x - tail[0] * unit, dy = v.y - tail[1] * unit, a = swing * Math.min(1, Math.hypot(dx, dy) / 0.3); v.x = tail[0] * unit + dx * Math.cos(a) - dy * Math.sin(a); v.y = tail[1] * unit + dx * Math.sin(a) + dy * Math.cos(a) }
        torso(v)
        // a skirt or a coat below the hip goes over the seat and down with the legs; what is on the back or behind rests on it
        // a short hem only bunches in the lap (laid along the thigh it stuck out like a plank)
        if (bench > 0.001) {
          const drop = measures.hip - p[i * 3 + 1]!, hangs = legged && part.kind === 'body' && drop > 0 && part.name !== 'back' && part.name !== 'coatBack'
          if (hangs && measures.hip - lowest(p) > thigh) fold(v, drop, Math.min(0.02, Math.max(0, p[i * 3 + 2]!) * 0.3) + 0.012)
          else { if (hangs) v.z += Math.min(0.06, drop * 0.35) * bench; if (part.name !== 'body_tote' || !rising && !reaching) rest(v); else v.z += ahead() * ease((neck[1] - 0.05 - p[i * 3 + 1]!) / 0.4) } // the strap stays where it lies on the shoulder
        }
      }
      if (beside && part.kind !== 'floor') over(v, part.kind === 'body' && part.name !== 'back' && part.name !== 'coatBack')
      if (clear > 0) board(v, part.name === 'body_tote' && (rising || reaching) ? 1 : part.kind === 'floor' ? lifted3 : up0)
      to[i * 3] = v.x; to[i * 3 + 1] = v.y; to[i * 3 + 2] = v.z
    }
    pos.needsUpdate = true
  }

  const floorAt = (x: number, z: number): number | null => { const f = object.userData.ground as ((x: number, z: number) => number) | undefined; return f ? f(x, z) : null }
  const self = { object, talking: () => talking, height: headHeight, met: (by: { object: T.Object3D; height: number }) => { met = by } }; if (art) about.add(self)
  // the body the others walk round; you, the one in the mirror, are not one of the guests
  const soul: Soul = { object, radius: id === 'yamabiko' ? 0.45 : 0.24, way: null, faded: () => fade.value < 0.35, held: 0, lost: 0, side: 0 }; if (art && id !== 'you') souls.add(soul)

  const actor: CastActor = {
    turn(how, after = 0) { const h = stance.sat === null ? set?.turns[how] : set?.seat?.turns?.[how]; stance.how = how; if (h && !stance.turned && !stance.next && !stance.spent) { stance.spent = true; stance.next = h; stance.due = clock + after } },
    id,
    object,
    height,
    headHeight,
    talk(on) {
      if (on && !talking && clock > talkAt && manner.talk.length) { talkAt = clock + 5 + chance() * 3; void play(manner.talk[Math.floor(chance() * manner.talk.length)]!, true) }
      if (on && !talking) feel(heardLine()); else if (!on && talking) feltEnd = clock + 0.8
      talking = on
    },
    feel: (text) => feel(text, 4),
    mood(m) {
      mood = m; moodAge = 0
      if (m === 'glad') staying.delete('look')
      if (m !== 'idle') verdict = m // what they do about it waits for the thing itself, which comes a moment later
    },
    act: (name) => play(name),
    lookAt(p) { gazeAt = p ? p.clone() : null },
    take(g) { object.getObjectByName('gift')?.removeFromParent(); g.name = 'gift'; object.add(g) },
    light(a, b, n) {
      warm.value.set(0xffffff).lerp(new T.Color(a), n)
      cool.value.set(0xffffff).lerp(new T.Color(b), n)
    },
    goTo(p, speed = 1.1) {
      walk?.done(); parting?.done(); const was = parting; parting = null
      return new Promise<void>((done) => {
        if (disposed || speed <= 0 || object.position.equals(p)) {
          walk = undefined
          object.position.copy(p)
          done()
        } else {
          const go = () => { for (const key of ['seat', 'back']) staying.delete(key); if (playing?.auto) { playing.done(); playing = null } walk = { from: object.position.clone(), target: p.clone(), speed, done } }
          if (was) parting = { ...was, go, done } // sent somewhere else with the hand already at it
          else if (setsNow && !walk && !first && fade.value > 0.02 && !(object.userData.reducedMotion ?? motion.matches)) { walk = undefined; parting = { go, done, at: carried > 0 ? clock - REACH : clock, from: carried, up: false } }
          else go()
        }
      })
    },
    appear(seconds = 0.7) {
      fade.value = 0
      transition(1, seconds, () => {})
    },
    vanish(seconds = 0.7) {
      return new Promise((done) => transition(0, seconds, done))
    },
    update(dt, t, eye) {
      clock += dt
      const reduced: boolean = object.userData.reducedMotion ?? motion.matches, k = measures.k
      if (bleed) {
        const diff = bleed.to - fade.value
        if (Math.abs(diff) <= dt * bleed.speed + 1e-6) {
          fade.value = bleed.to
          bleed.done()
          bleed = undefined
        } else fade.value += Math.sign(diff) * dt * bleed.speed
      }
      if (parting) {
        const q = parting, u = clock - q.at; if (!q.up && u >= REACH + LIFT) { q.up = true; if (!staying.has('seat')) q.at -= STAND; staying.delete('seat') }
        if (q.up && clock - q.at >= REACH + LIFT + STAND) { parting = null; q.go() }
      }
      // ---- the way: a start, a stride, a stop
      const hopping = !!manner.hop && !reduced
      if (walk) {
        const w = walk, p = object.position, left = Math.hypot(w.target.x - p.x, w.target.z - p.z)
        pace += ((soul.held ? 0 : 1) - pace) * (dt > 0.12 ? 1 : settle(7, dt)); still = 0; arriving = true
        const rate = (0.6 * w.speed) / (manner.step * 1); phase = (phase + rate * dt * pace * (hopping ? 1.15 : 1)) % 1
        // a hop travels in the air; short, careful walkers halt a little on every foot
        const push = reduced ? 1 : hopping ? (phase < 0.24 ? 0 : 1.316) : 1 + manner.halt * 0.8 * Math.sin(phase * Math.PI * 4)
        const bx = p.x, bz = p.z, next = dt > 0 ? steer(soul, w.target, w.from, Math.min(left, w.speed * dt * (soul.held ? 1 : pace) * push), dt) : p
        const go = Math.hypot(next.x - bx, next.z - bz), rest = Math.hypot(w.target.x - next.x, w.target.z - next.z)
        walked += go; if (go > 1e-4) heading.set(next.x - bx, 0, next.z - bz).normalize(); else heading.copy(w.target).sub(p).setY(0).normalize()
        soul.way = heading
        const length = Math.hypot(w.target.x - w.from.x, w.target.z - w.from.z), u = length ? clamp(1 - rest / length, 0, 1) : 1
        if (rest < 1e-4) p.copy(w.target); else p.set(next.x, w.from.y + (w.target.y - w.from.y) * u, next.z)
        const a = floorAt(w.from.x, w.from.z), b = floorAt(w.target.x, w.target.z), c = floorAt(object.position.x, object.position.z)
        if (a !== null && b !== null && c !== null) { const want = c + Math.max(0, w.from.y - a) * (1 - u) + Math.max(0, w.target.y - b) * u; feetAt += (want - feetAt) * (dt > 0.12 || Math.abs(want - feetAt) > 0.5 ? 1 : settle(14, dt)); object.position.y = feetAt } else feetAt = object.position.y
        if (rest < 1e-4) { walk = undefined; soul.way = null; soul.held = 0; w.done() }
      } else {
        still += dt; feetAt = object.position.y; soul.way = null; soul.held = 0; if (still > 0.5) soul.lost = 0
        // whoever comes to rest at a seat sits down on it
        if (still > 0.15 && !parting && !staying.has('seat') && (object.userData.seats as number[][] | undefined)?.some((s) => Math.hypot(s[0]! - object.position.x, s[2]! - object.position.z) < 0.12)) void play('sit')
        if (still > 0.08) { pace = 0; if (arriving && still > 0.3) { arriving = false; if (walked > 1.4 && manner.arrive.length && !talking) void play(manner.arrive[0]!, true); walked = 0 } }
      }
      // put down somewhere else while sitting (the washing-up of night 11): the seat stays behind, or they sit on air and look past you
      if (walk || !staying.has('seat')) satAt = null; else if (!satAt) satAt = object.position.clone()
      else if (Math.hypot(satAt.x - object.position.x, satAt.z - object.position.z) > 0.45) { satAt = null; staying.delete('seat'); now.seat = vel.seat = 0 }
      gait += (((walk && !soul.held) || still < 0.08 ? 1 : 0) - gait) * (dt > 0.12 ? 1 : settle(walk ? 9 : 11, dt))
      const whole = object.userData.solid ? 1 : 0
      solid.value += (whole - solid.value) * (first ? 1 : settle(1.6, dt))
      object.getWorldPosition(world)
      base.value = world.y

      // ---- which way it stands: towards you, a little towards where it is going
      const seated1 = staying.has('seat'), quietly = !playing?.act.near && !verdict && mood === 'idle' && !heard && still > 1
      const toEye = Math.atan2(eye.x - world.x, eye.z - world.z), way = Math.atan2(heading.x, heading.z), off = turn(way - toEye)
      if (walk) away = !talking && !allHead && id !== 'you' && Math.abs(off) > (away ? 1.7 : 2.1); else if (still > 0.9 || talking || seatOf()) away = false // while they fade at the door they do not look round again
      if (Math.abs(off) < 2.8 && walk) sideways = off < 0 ? -1 : 1
      const aside = away && rear ? clamp(turn(off - Math.PI) * 0.7, -0.6, 0.6) : away ? sideways * 0.72 : walk && !manner.glide ? clamp(off, -1, 1) * 0.4 : 0
      // it does not turn its whole body after every step you take: first the head, the rest from about twenty degrees on
      // on the window seat the knees point out into the shop: only a little of the way round to you
      // and whoever listens turns the shoulders a little to the one who speaks
      const near = Math.hypot(eye.x - world.x, eye.z - world.z); seen = first ? near : seen + (near - seen) * settle(0.7, dt)
      if (talking || walk || !quietly || (near < 3 && near < seen - 0.25)) { yours = clock + (talking || !quietly ? 3 : 2.2); sight = null } // spoken to, or you came a step nearer
      else if (clock > sightEnd) { if (sight) { sight = null; sightEnd = clock + 1.1 + chance() * 1.1 } else if (clock > yours) { sight = SIGHTS[++sightNo % SIGHTS.length]!; sightEnd = clock + 2.4 + chance() * 2.2 } }
      { const was = beside2; beside2 = near < BESIDE + (was ? 0.3 : 0); if (beside2 && !was && !first) { yours = Math.max(yours, clock + 4.5); sight = null } }
      toward = !walk && !talking && quietly && still > 1.2 && clock > yours && !reduced && !gazeAt && !seated1 && !staying.has('look') && !staying.has('back') && !allHead && id !== 'you' && !stance.turned && frameOf(object)?.id === 'shop' ? mind.now(atDesk()) : null; if (toward) loose = true
      if (stance.is?.door && !doorSeen && !reduced && !talking && clock - stance.at > stance.is.door) { doorSeen = true; sight = DOOR; sightEnd = clock + 2.2; yours = 0 } // the cab is out there
      if (topic && clock > topicAt + 1.7) topic = null
      const about2 = topic && clock > topicAt ? topic : playing?.act.sees && playing.auto ? spot[playing.act.sees] : null, minded = !reduced && !walk && !gazeAt && !seated1 && frameOf(object)?.id === 'shop' ? about2 : null
      if (toward && sight !== DOOR) sight = !beside2 || clock < sightEnd && sight ? toward : null // far off they have only that; with you beside them they look up from it now and then
      const looks = minded ?? (sight && !reduced && !gazeAt && !staying.has('seat') && !staying.has('look') && id !== 'you' && frameOf(object)?.id === 'shop' ? sight : null)
      const peeks = staying.has('look') && !walk && clock % 5.2 < 3.9, minds = peeks ? FRIDGE : looks ? looks : !walk && !reduced && heard && glance ? glance.object.position : null, to = minds ? turn(Math.atan2(minds.x - object.position.x, minds.z - object.position.z) - toEye) : 0
      const inShop = frameOf(object)?.id === 'shop', by = inShop && !set?.seat?.not?.includes(object.userData.night as number) ? (object.userData.seats as number[][] | undefined)?.reduce((d, q) => (q[2]! > 2.5 ? Math.min(d, Math.hypot(q[0]! - object.position.x, q[2]! - object.position.z)) : d), 9) ?? 9 : 9; clear = 1 - ease((by - 0.12) / 0.4)
      const aloof = staying.has('seat') ? 0.3 : 0.62 // the seat leaves them as they stood, up to that lag
      const seated0 = inShop && (staying.has('seat') || clear > 0.4), faced = seated0 ? Math.PI + clamp(clamp(turn(toEye + to - Math.PI), -aloof, aloof), turn(toEye - Math.PI) - ROUND, turn(toEye - Math.PI) + ROUND) : toward && !minded && looks !== DOOR ? toEye + clamp(turn(Math.atan2(toward.x - object.position.x, toward.z - object.position.z) - toEye), beside2 ? -0.44 : -0.64, beside2 ? 0.44 : 0.64) : toEye + aside + clamp(to, peeks ? -1.1 : looks === DOOR ? -0.8 : looks ? -0.5 : -0.75, peeks ? 1.1 : looks === DOOR ? 0.8 : looks ? 0.5 : 0.75)
      const all = turn(faced - object.rotation.y), lag = walk || first || !data?.relief ? 0 : toward ? 0.05 : loose ? 0.1 : 0.36, delta = Math.sign(all) * Math.max(0, Math.abs(all) - lag)
      object.rotation.y += delta * (first || reduced ? (dt === 0 && !first ? 0 : 1) : settle(gait > 0.2 ? 5.5 : toward ? 1.8 : loose ? 3.2 : 8, dt)); if (walk || loose && !toward && Math.abs(all) < 0.12) loose = false // unhurried, both ways
      // also when you go past close by, or sit down beside them
      { const past = turn(toEye - object.rotation.y), over = Math.abs(past) - ROUND, held = turned || first; if (over > 0 && !away && held) object.rotation.y += Math.sign(past) * over; turned = !away && (over <= 0 || held) }
      shade.update(object, dt); touch.update(object, bench, SEAT.top - object.position.y, SEAT.back)
      local.copy(eye).sub(world).applyAxisAngle(T.Object3D.DEFAULT_UP, -object.rotation.y)
      const flat = Math.hypot(local.x, local.z), time = reduced ? 0 : t + (object.id % 97) * 0.37

      // ---- what it is asked to do
      const pose = blank(), run = (a: Act, when: number) => { const { l, r } = pose; a.f(pose, reduced ? a.still?.(when) ?? a.key : when, measures); if (!a.holding) { if (!measures.free.l) pose.l = l; if (!measures.free.r) pose.r = r } }
      for (let i = waits.length - 1; i >= 0; i--) if (clock >= waits[i]!.until) waits.splice(i, 1)[0]!.done()
      for (const [key, s] of staying) { s.t += dt; if (s.out >= 0) { staying.delete(key); continue } run(s.act, s.act.d < s.t && key !== 'hands' ? s.act.d : s.t) }
      const now1 = chooseStance(); if (now1 !== stance.is) { const q = downOf(now1); if (q && !downOf(stance.is)) { downAt = first ? -9 : clock + (stance.sat !== null ? 0.26 : 0.14); onShoulder = !!stance.is?.layers?.some((l) => q.worn?.includes(l)) } stance.was = stance.is; stance.is = now1; stance.at = first ? -9 : clock }
      const S1 = stance.is, since = clock - stance.at, sets = setsNow = downOf(S1), lifts = parting && !parting.up ? clock - parting.at : -1
      carried = !sets || reduced ? 0 : lifts >= 0 ? Math.max(parting!.from, ease((lifts - REACH) / LIFT)) : 1 - ease((clock - downAt) / 0.62)
      reaching = !!sets && !reduced && (carried > 0 || lifts >= 0); rising = !!set?.down && (!!parting?.up || !!walk)
      if (sets && !reduced) { // down to it and up again; on the seat a little to that side
        const t = clock - downAt, dip = lifts >= 0 ? rise(lifts, -0.02, REACH, REACH + 0.06, REACH + LIFT) : rise(t, -0.05, 0.5, 0.6, 1.05), d = sets.dip
        if (dip > 0 && d) { pose.crouch += (d.crouch ?? 0) * dip; pose.lean += (d.lean ?? 0) * dip; pose.bow += (d.bow ?? 0) * dip; pose.nod += 0.16 * dip; pose.yaw += 0.2 * dip; if (dip > 0.3) pose.eyes = 'down' }
      }
      if (set) { toWood(); emptyR = S1?.arm === 'empty'; measures.free.r = id === 'office' ? emptyR || J.free.includes('r') : id === 'student' ? !(S1?.layers?.length) : set.take ? emptyR || J.free.includes('r') : false }
      if (S1) {
        const at1 = (k: 'yaw' | 'nod' | 'tilt' | 'lean' | 'bow' | 'crouch') => { const to = S1[k] ?? 0; return since < 0.1 && !reduced ? (stance.was?.[k] ?? 0) - (to - (stance.was?.[k] ?? 0)) * 0.4 : to } // a little the other way first
        const over = S1.busy !== undefined && since > S1.busy // then the eyes are free again, the rest stays
        pose.yaw += over ? 0 : at1('yaw'); pose.nod += over ? Math.min(0.08, S1.nod ?? 0) : at1('nod'); pose.tilt += at1('tilt') * (over ? 0.6 : 1); pose.lean += at1('lean'); pose.bow += at1('bow'); pose.crouch += at1('crouch')
        if (S1.eyes && !(over && S1.eyes !== 'open') && !(S1 === set?.wait && talking)) pose.eyes = S1.eyes; if (S1.mouth && !over) pose.mouth = S1.mouth
        if (S1.layers) pose.layers.push(...(sets?.worn && onShoulder && carried === 1 ? sets.worn : S1.layers)); if (S1.shown && since > 0.1 && !gift) pose.shown.push(...S1.shown)
      }
      { const to = sets?.wood && faces && stance.sat === null ? Math.max(0, (object.position.z + DESK.z - 0.06) / Math.max(0.6, -Math.cos(object.rotation.y)) - body.position.z) : 0; wall += (to - wall) * (dt > 0.12 || first || carried === 1 ? 1 : settle(8, dt)) }
      const quiet = !walk && !talking && !playing && !gift?.from && !staying.has('hands') && mood === 'idle' && still > 1.5
      if (quiet && !reduced && clock > idleAt && manner.idle.length && fade.value > 0.95) { idleAt = clock + 6 + chance() * 4; void play(manner.idle[idleNo++ % manner.idle.length]!, true) }
      if (!quiet) idleAt = Math.max(idleAt, clock + 1.5)

      // ---- eyes: at you, at whoever is talking, now and then at somebody else
      let gx = local.x, gy = local.y - headHeight, gz = local.z
      const aim = (p: T.Vector3, high: number) => { tmp.copy(p).sub(object.position).applyAxisAngle(T.Object3D.DEFAULT_UP, -object.rotation.y); gx = tmp.x; gy = tmp.y + high - headHeight; gz = tmp.z }
      if (gazeAt) aim(gazeAt, 0)
      else if (peeks) aim(FRIDGE, 0)
      else if (walk) { tmp.copy(heading).applyAxisAngle(T.Object3D.DEFAULT_UP, -object.rotation.y); gx = tmp.x * 3; gy = 0; gz = Math.abs(tmp.z) * 3 + 0.6 }
      else if (!reduced && object.parent) {
        if (glance && (clock > glanceEnd || glance.object.parent !== object.parent)) glance = null
        // somebody begins to speak: heads turn, not all at once
        let says: { object: T.Object3D; height: number } | null = null
        if (!talking) for (const o of about) if (o !== self && o.object.parent === object.parent && o.object.visible && o.talking() && o.object.position.distanceTo(object.position) < 7) { says = o; break }
        if (says !== heard) { heard = says; if (says) { if (glance?.object !== says.object) glance = null; glanceAt = clock + 0.2 + chance() * 0.7 } else glanceEnd = Math.min(glanceEnd, clock + 0.6) }
        if (met && !glance && !says && !talking && chance() < 0.6) { glance = met; glanceEnd = clock + 0.9 + chance() * 0.8; glanceAt = glanceEnd + 3 }
        met = null
        if (!glance && clock > glanceAt) {
          let best = says, near = 4.2
          if (!best) for (const o of about) { if (o === self || o.object.parent !== object.parent || !o.object.visible) continue; const d = o.object.position.distanceTo(object.position); if (d < 4.2 && d * (0.7 + chance() * 0.6) < near) { best = o; near = d; } }
          glanceAt = clock + (says ? 4.5 + chance() * 3 : 3.5 + chance() * 4.5); if (best && !talking) { glance = best; glanceEnd = clock + (says ? 3.4 + chance() * 2.4 : 0.9 + chance() * 0.9); if (!says) for (const o of about) if (o === best) o.met?.(self) }
        }
        // what you hold up is looked at first, by everybody who is near and not saying something
        if (offered.n !== seenOffer) { seenOffer = offered.n; offerFrom = clock + 0.12 + chance() * 0.3; offerEnd = offered.what && !first ? offerFrom + 1.7 + chance() * 0.6 : 0 }
        const hold = offered.what && clock > offerFrom && clock < offerEnd && !talking && Math.hypot(offered.x - object.position.x, offered.z - object.position.z) < 3.4
        if (hold) aim(tmp2.set(offered.x, offered.y, offered.z), 0)
        else if (minded) aim(minded, 0)
        else if (glance) aim(glance.object.position, glance.height)
        else if (looks) aim(looks, 0)
      }
      const most = walk ? 0.24 : looks === DOOR ? 0.65 : 0.42, gaze = clamp(Math.atan2(gx, Math.max(0.15, gz)), -most, most), dip = clamp(-Math.atan2(gy, Math.hypot(gx, gz)), -0.28, 0.24)

      // ---- something handed over
      const given = object.getObjectByName('gift') ?? object.getObjectByName('tried'), had = gift?.o ?? cloth?.o ?? shawl
      if (gift?.o.name === 'tried' && given !== gift.o) gift.o.removeFromParent()
      if (given?.name === 'gift') object.getObjectByName('tried')?.removeFromParent() // the hands are full: they only shake their head at it
      if (given && given !== gift?.o && given.parent !== body) { if (given.userData.drape) { gift = cloth = null; object.userData.worn = false; body.add(given); wrap(given.userData.drape as Drape) } else if (given.userData.worn) { gift = null; object.userData.worn = true; body.add(given); cloth = { o: given, at: given.position.clone().setZ(given.position.z + 0.03) } } else { adopt(given, given.userData.held || clock < 0.5 ? null : local); object.userData.worn = false } } else if (!given) { gift = cloth = null; shawl?.dispose(); shawl = null; if (object.userData.worn) object.userData.worn = false }
      if (verdict) {
        const good = verdict === 'glad', g = gift, fresh = (g?.o ?? cloth?.o ?? shawl) !== had
        if (g && g.o.name === 'tried' && good) { g.o.removeFromParent(); gift = null }
        if (!walk && !object.userData.eyesOpen && !staying.has('hands') && (!playing || playing.auto)) { playing?.done(); playing = { name: 'taste', act: taste(id, fresh ? gift?.name ?? 'scarf' : '', good, fresh && gift ? gift : null), t: 0, auto: true, done: () => {} } }
        verdict = null
      }
      if (gift?.o.name === 'tried' && (gift.back !== undefined || playing?.name !== 'taste' || playing.t > 2.75)) { gift.back = (gift.back ?? 0) + dt; if (gift.back > 0.6 || reduced) { gift.o.removeFromParent(); gift = null } }
      /** Which hands are round it. */
      const holds = { l: false, r: false }
      const mineL = S1?.l && (!S1.l.wood || faces) ? { ...S1.l } : null, mineR = S1?.r ? { ...S1.r } : null
      const hands: { l: HeldHand | null; r: HeldHand | null } = { l: pose.l ?? mineL ?? (J.calm ? at(measures, 'l', J.calm[0], J.calm[1], 0.09, { as: 'grip' }) : null), r: pose.r ?? mineR }
      let giftAt: T.Vector3 | null = null
      if (gift) {
        gift.age += dt; const g = gift, u = reduced || !g.from ? 1 : clamp(g.age / 0.95, 0, 1), out = g.from ? 1 - ease((g.age - 0.62) / 0.55) : 0, two = !reaching && measures.free.l && measures.free.r && !id.startsWith('crane') && !g.hang && g.wide > 0.045 && !(S1 && S1 === stance.turned && mineL && !mineL.wood)
        const up = measures.hip + (measures.neck - measures.hip) * (g.hang ? 0.5 : stance.sat !== null ? 0.3 : 0.42), s = measures.free.r && !reaching ? 'r' : 'l', o = s === 'l' ? -1 : 1, z = (0.15 + 0.2 * (reduced ? 0 : out)) * k + g.wide * 0.3
        if (g.mask && overEyes) giftAt = new T.Vector3(neck[0], measures.face - headHalf * 0.55, headHalf * 1.05)
        else if (g.mask) giftAt = new T.Vector3(neck[0] + headHalf * 0.92, headHeight + (height - headHeight) * 0.3, Math.max(0.09, headHalf * 0.55)) // on the side of the head, as people wear them at a festival
        else if (allHead) giftAt = new T.Vector3(J.r.h[0] * unit, J.r.h[1] * unit + 0.075, 0.09) // on the open hand beside them: in front of them would be in front of their eye
        else if (id === 'taxi' && kindOf(g.name) === 'paper') giftAt = new T.Vector3(measures.wide * 1.18, measures.hip + (measures.neck - measures.hip) * 0.46, 0.004) // folded under the arm that hangs
        else if (measures.free.l || measures.free.r) {
          const cx = two ? 0 : o * measures.wide * (stance.sat !== null ? 0.55 : 0.95), half = g.wide / 2 + 0.04 * k, front = Math.min(0.1, g.wide * 0.5) + 0.035
          const busy = playing && !playing.auto && (pose.l || pose.r), high = 0
          giftAt = new T.Vector3(cx + (two || g.hang ? 0 : -o * 0.02), up + Math.max(0, high) - Math.min(0.05, g.tall * 0.4) * (two ? 0 : 1), z + front)
          if (two && !busy) { hands.l = { x: -half, y: giftAt.y + Math.min(0.05, g.tall * 0.4), z, as: 'grip' }; hands.r = { x: half, y: hands.l.y, z, as: 'grip' }; holds.l = holds.r = true }
          else if (!hands[s] || !busy) hands[s] = { x: cx, y: up + (g.hang ? 0 : 0.012), z, as: 'grip' }, holds[s] = true
          if (g.hang) giftAt.y -= g.tall * 0.62
          if (id === 'yamabiko') giftAt.y -= g.tall * 0.42 // their face sits right above their hands
          if (busy && two) { const h = hands[measures.main === 'l' ? 'r' : 'l']; if (h && !pose[measures.main === 'l' ? 'r' : 'l']) giftAt.x = h.x; else { hands[measures.main === 'l' ? 'r' : 'l'] ??= { x: -o * -measures.wide * 0.7, y: up, z } ; giftAt.x = hands[measures.main === 'l' ? 'r' : 'l']!.x } }
        } else { const r = J.rest ?? J.l.h; giftAt = new T.Vector3(r[0] * unit, r[1] * unit, 0.14) }
        // sitting down with it: once the other hand is free as well the thing goes over to the middle, it does not jump there
        if (stance.sat !== null && giftAt) { if (handed.two !== two && handed.g === g && !first) { handed.off.copy(handed.at).sub(giftAt) } else handed.off.multiplyScalar(dt > 0.12 ? 0 : 1 - settle(9, dt)); handed.g = g; handed.two = two; giftAt.add(handed.off); for (const h of ['l', 'r'] as const) if (holds[h]) { hands[h]!.x += handed.off.x; hands[h]!.y += handed.off.y; hands[h]!.z += handed.off.z } handed.at.copy(giftAt) } else handed.g = null
        if (u < 1) pose.nod += 0.2 * ease(g.age / 0.3) * (1 - ease((g.age - 0.8) / 0.4))
      }

      // ---- everything that is always going on
      const beat = Math.sin(phase * Math.PI * 4), sway = Math.sin(phase * Math.PI * 2) * gait
      if (id === 'you') { // standing about as anybody does: the weight on one leg, and after a while on the other; the head a little to one side while you look at yourself
        const side = reduced || Math.sin(t * 0.42) + 0.35 * Math.sin(t * 0.97) > 0 ? 1 : -1, looks = (object.userData.looks as number | undefined) ?? 0
        pose.lean += 0.036 * side; pose.tilt += -0.05 * side + 0.11 * looks; pose.crouch += 0.012
        hands.l ??= at(measures, 'l', 0.8, 0.13 + (reduced ? 0 : 0.012 * Math.sin(t * 1.9)), 0.13) // one hand at the pocket of the apron
      }
      if (reduced) breath = id === 'you' ? 0.007 * Math.sin(t * 1.9) + 0.004 : 0
      else {
        breath = (id === 'yamabiko' ? 0.02 : id === 'you' ? 0.007 : 0.0055) * Math.sin(time * (id === 'yamabiko' ? 1.1 : 1.9)) + 0.004
        pose.lean += -sway * manner.sway; pose.bow += manner.ahead * gait * 1.6 * (now.spin > 0.5 ? -1 : 1); pose.nod += 0.02 * Math.sin(time * 1.1) - manner.ahead * gait; pose.tail += Math.sin(time * 1.7) * 0.35 + sway * 0.8
        if (!manner.glide && !hopping) pose.lift += (manner.bounce * (0.5 - 0.5 * Math.cos(phase * Math.PI * 4))) * gait
        if (manner.glide || legless && !manner.hop) pose.lift += (id === 'lanternghost' ? 0.032 : 0.004) * Math.sin(time * 1.6)
        if (hopping && gait > 0.05) { const a = phase < 0.24 ? 0 : Math.sin(((phase - 0.24) / 0.76) * Math.PI); pose.lift += manner.high * a * gait; pose.crouch += (phase < 0.24 ? 0.16 * Math.sin((phase / 0.24) * Math.PI) : -0.03 * a) * gait; pose.lean += manner.sway * Math.cos(phase * Math.PI * 2) * gait }
        if (id === 'kasa' && gait < 0.1) pose.lean += 0.014 * Math.sin(time * 1.3) + 0.006 * Math.sin(time * 3.1)
        if (talking && !S1) { pose.nod += 0.035 * Math.sin(time * 5.3) + 0.025 * Math.sin(time * 2.1); pose.tilt += 0.02 * Math.sin(time * 1.7) }
      }
      if (mood === 'puzzled') pose.tilt += 0.09 * Math.min(1, moodAge * 5)
      { const way = object.userData.dance as { lean: number; nod: number; tilt: number; lift: number; crouch: number } | undefined; if (way) { pose.lean += way.lean; pose.nod += way.nod; pose.tilt += way.tilt; pose.lift += way.lift; pose.crouch += way.crouch } } // along with the jukebox (scenes/index.ts), on top of all it does
      moodAge += dt
      if (playing?.name === 'taste') {
        const p = playing, both = holds.l && holds.r; p.t += dt; pose.l = pose.r = null; run(p.act, p.t)
        for (const s of ['l', 'r'] as const) if (pose[s] && !(gift && holds[s] && !both)) { hands[s] = pose[s]; holds[s] = false } // the only hand that holds it does not let go
        if (p.t >= p.act.d) { playing = null; p.done() }
      } else if (playing) { const p = playing; p.t += dt; const l = hands.l, r = hands.r; pose.l = pose.r = null; run(p.act, p.t); if (allHead && (gift || p.name === 'shiver')) pose.l = pose.r = null; const keeps = gift && !gift.mask && (measures.free.l && measures.free.r ? pose.l && pose.r : !!gift) && !/^(cup|drink|eat|read)$/.test(p.name); if (keeps) { pose.l = l; pose.r = r } hands.l = pose.l ?? l; hands.r = pose.r ?? r; if (keeps) { /* both hands are round it: only the rest of the body acts */ } else if (gift && !gift.mask && !p.auto && (pose.l || pose.r) && giftAt && !gift.hang) { const one = pose.l && !pose.r ? 'r' : pose.r && !pose.l ? 'l' : null; if (p.name === 'eat' && one) { const h = hands[one === 'l' ? 'r' : 'l']!; giftAt.set(h.x, h.y + 0.02, h.z + gift.wide * 0.5 + 0.03) } else if (one && hands[one] && hands[one]!.as === 'grip') giftAt.x = hands[one]!.x + (one === 'l' ? 1 : -1) * gift.wide * 0.25; else if (!one) { giftAt.y = Math.max(giftAt.y, (pose.l!.y + pose.r!.y) / 2 - 0.03); giftAt.z = Math.max(giftAt.z, (pose.l!.z + pose.r!.z) / 2 - 0.01) } } if (p.t >= p.act.d) { playing = null; p.done() } }
      // at the counter: a step nearer, and a hand on the wood
      const desk = leans && !S1 && !walk && still > 0.7 && !gift && frameOf(object)?.id === 'shop' && object.position.z < -0.3 && object.position.z > -0.8 && Math.abs(object.position.x) < 1.7 && now.tip < 0.45 && !staying.size && Math.abs(object.rotation.y - Math.PI + (object.rotation.y < 0 ? Math.PI * 2 : 0)) < 0.7
      if (dt > 0) pull('desk', desk ? 1 : 0, 6, 1, dt)
      // the figure leans back and bows; the wood does neither
      const rest = { y: 0, z: 0 }; if (desk) { const Y = (DESK.y - object.position.y) / (1 + clamp(now.tip, 0, 1) * 0.12), Z = DESK.z + object.position.z - DESK.near * now.desk, a = now.tip, b = -now.bow * stiff, y1 = Y * Math.cos(a) - Z * Math.sin(a) - hip, z1 = Z * Math.cos(a) + Y * Math.sin(a); rest.y = hip + y1 * Math.cos(b) - z1 * Math.sin(b); rest.z = z1 * Math.cos(b) + y1 * Math.sin(b) }
      if (desk && !playing) for (const s of ['l', 'r'] as const) if (measures.free[s] && !hands[s]) hands[s] = { x: (s === 'l' ? -1 : 1) * (measures.wide * 1.02 + 0.03), y: rest.y, z: rest.z, as: 'grip' }
      pose.bow += 0.07 * now.desk
      if (set) {
        const up = S1 && (walk ? Math.hypot(walk.target.x - object.position.x, walk.target.z - object.position.z) < 0.7 && walk.target.z < -0.3 : atDesk()) // already on the last steps, so no foot slides
        if (dt > 0) { pull('near', up ? (S1?.near ?? (S1 === set.come ? set.wait.near : 0) ?? 0) + (S1 !== set.come && (S1?.near ?? 0) > 0 ? clamp(object.position.z + 0.62, 0, 0.2) : 0) : 0, 5, 1, dt); pull('slip', S1?.slip ?? 0, 9, 0.6, dt) }
        if (sets && reaching) { // the hand is where one takes hold of it, all the way
          const v = stood(grip3.set((sets.grip[0] - sets.from[0]) * unit, (sets.grip[1] - sets.from[1]) * unit, 0.03), sets, carried), u = v.y + sunk - hip, a = now.bow * stiff * ease(u / 0.16), z = v.z + 0.02
          const to = { x: v.x, y: hip + u * Math.cos(a) + z * Math.sin(a), z: Math.max(0.1, z * Math.cos(a) - u * Math.sin(a)) }, own = S1?.r; if (sets.top && own) { const k = ease(carried / 0.5), y = own.y + (own.stands ? sunk - body.position.y : 0); to.x = own.x + (to.x - own.x) * k; to.y = y + (to.y - y) * k; to.z = own.z + (to.z - own.z) * k }
          hands.r = to
        }
        for (const [s, i] of [['l', 0], ['r', 1]] as const) {
          const h = hands[s], own = h && h === (i ? mineR : mineL) ? h : null; if (own?.wood) { const w = onWood(own.x); own.y = w.y + 0.02; own.z = w.z; if (own.e) { const q = onWood(own.e[0]); own.e = [own.e[0], q.y + 0.035, q.z] } }
          if (own?.lap !== undefined && stance.sat !== null) { const q = onLap(own.x, own.lap, own.y); own.y = q.y; own.z = q.z } else if (own?.stands) own.y += sunk - body.position.y
          if (own?.e) elbows[i] = own.e; if (dt > 0) pull(i ? 're' : 'le', own?.e ? 1 : 0, 12, 1, dt)
        }
      }
      // the thing goes where it is wanted, and the hands go with it: the same way to spring, so they keep together
      { const q = giftAt && (holds.l || holds.r) && !gift?.mask ? pose.thing : null, on = q?.on ?? 0, dx = q ? (q.x - giftAt!.x) * on : 0, dy = q ? (q.y - giftAt!.y) * on : 0, dz = q ? (q.z - giftAt!.z) * on : 0, off = q?.let ?? 0
        if (holds.l && holds.r && Math.abs(q?.x ?? 0) > headHalf * 0.5) holds[q!.x > 0 ? 'l' : 'r'] = false // off to one side the near hand has it alone, or the other arm lies across the face
        for (const s of ['l', 'r'] as const) { const h = hands[s]; if (h && holds[s]) { h.x += dx * (1 - off); h.y += dy * (1 - off); h.z += dz * (1 - off) } }
        if (dt > 0) { const round = q?.turn ?? 0; if (round - now.gt < -Math.PI) now.gt -= Math.PI * 2; pull('gx', dx, 12, 0.82, dt); pull('gy', dy, 12, 0.78, dt); pull('gz', dz, 12, 0.9, dt); pull('gt', round, 14, 0.9, dt); pull('gp', q?.tip ?? 0, 14, 0.8, dt) } }
      const free = playing || staying.has('hands') ? 0.35 : 1
      // nobody puts a hand over their own eyes or nose: in front of the face it stays below the mouth
      const chin = measures.neck + (measures.face - measures.neck) * 0.12
      if (!playing?.act.near) for (const s of ['l', 'r'] as const) { const h = hands[s]; if (h && h.z >= 0 && !(h as HeldHand).mouth && Math.abs(h.x) < headHalf + 0.05 * k && h.y > chin) { const side = s === 'l' ? -1 : 1; if (h.y > measures.face * 1.02 || Math.abs(h.x) > headHalf * 0.8) h.x = side * (headHalf + 0.05 * k); else h.y = chin } }

      // a pointing finger: its tip goes where the act says
      for (const s of ['l', 'r'] as const) { const h = hands[s]; if (h?.dir === undefined) continue; drawnAt.set(h.x, h.y, h.z); if (finger && s === 'l') { h.twist = turn(h.dir - finger.a); h.x -= Math.cos(h.dir) * finger.far * unit; h.y -= Math.sin(h.dir) * finger.far * unit } }

      bounce = pose.ball
      // ---- springs give it weight
      const pause = dt === 0
      if (!pause) {
        pull('yaw', clamp(pose.yaw + gaze * free, looks === DOOR ? -0.65 : -0.5, looks === DOOR ? 0.65 : 0.5), 11, 0.8, dt); pull('nod', pose.nod + dip * free, 13, 0.75, dt); pull('tilt', pose.tilt, 11, 0.7, dt); pull('lean', pose.lean, 16, 0.6, dt); pull('bow', pose.bow, 10, 0.85, dt)
        pull('crouch', pose.crouch, 26, 0.7, dt); pull('lift', pose.lift, 40, 0.9, dt); pull('spin', hasBack ? Math.max(pose.spin, away && rear ? 1 : 0) : 0, 16, 0.9, dt); pull('seat', pose.seat ? 1 : 0, 8, 0.85, dt); pull('tail', pose.tail, 9, 0.5, dt)
        // seen from above it leans back towards you, so nobody turns into a flat card on the floor
        pull('tip', clamp(Math.atan2(local.y - headHeight * 0.62, Math.max(0.25, flat)) * 0.62, -0.08, 0.62) * (now.seat > 0.5 ? 0.5 : 1), 8, 1, dt)
        for (const [s, i] of [['l', 0], ['r', 1]] as const) {
          const swing = (i ? -1 : 1) * Math.sin(phase * Math.PI * 2) * manner.swing * gait * (reduced ? 0 : 1), rest = limbs[i].h, on = now[`${s}w`], low = openLimbs[i]
          const h: Hand | null = hands[s] ?? (low && (hangs.has(id) || (walksOpen.has(id) && !i && gait > 0.3)) ? { x: low.s[0] + (low.h[0] - low.s[0]) * 1.12 + swing * 0.05 * k, y: low.s[1] + (low.h[1] - low.s[1]) * 1.12 + Math.abs(swing) * 0.02, z: 0.05 + swing * 0.2 * k } : null) // the hand at the head comes down for the walk
          const X = h?.x ?? rest[0] + swing * 0.05 * k, Y = h?.y ?? rest[1] + Math.abs(swing) * 0.02 + (reduced ? 0 : 0.004 * Math.sin(time * 1.9 + i)), Z = h ? h.z + ((h as HeldHand).swings ? swing * 0.2 * k : 0) : 0.05 + swing * 0.2 * k
          if (h && on < 0.02) { now[`${s}x`] = rest[0]; now[`${s}y`] = rest[1]; now[`${s}z`] = 0.05 }
          const quick = playing && !playing.auto || S1 && since < 0.7 ? 17 : 12
          pull(`${s}x`, X, quick, 0.82, dt); pull(`${s}y`, Y, quick, 0.78, dt); pull(`${s}z`, Z, quick, 0.9, dt); pull(`${s}t`, h?.twist ?? 0, 20, 0.8, dt); pull(`${s}w`, h ? 1 : 0, 10, 1, dt)
          if (i && reaching && h) { const k = ease((lifts >= 0 ? lifts - REACH + 0.2 : since) / 0.18); for (const [n, to] of [['rx', X], ['ry', Y], ['rz', Z]] as const) { now[n] += (to - now[n]) * k; vel[n] *= 1 - k } } // it has hold of it: no lagging behind
        }
      }
      first = false

      // ---- feet: planted while they carry, lifted when they pass
      tmp.copy(heading).applyAxisAngle(T.Object3D.DEFAULT_UP, -object.rotation.y); const mirror = rear && now.spin > 0.5 ? -1 : 1 /* from behind left is right */, dx = tmp.x * mirror, dz = tmp.z, seated = clamp(now.seat, 0, 1.1)
      for (const i of [0, 1] as const) {
        const f = feet[i], u = (phase + i * 0.5) % 1, st = u < 0.6 ? 0.5 - u / 0.6 : -0.5 + ease((u - 0.6) / 0.4), length = manner.step * gait * (manner.hop ? 0 : 1)
        f.x = st * length * dx; f.z = st * length * dz; f.lift = u < 0.6 ? 0 : manner.high * Math.sin(((u - 0.6) / 0.4) * Math.PI) * gait * (manner.hop ? 0 : 1)
        const lx = footAt[i]! + f.x, c = Math.cos(object.rotation.y), s = Math.sin(object.rotation.y), g0 = floorAt(object.position.x, object.position.z), g1 = g0 === null ? null : floorAt(object.position.x + lx * c + f.z * s, object.position.z - lx * s + f.z * c)
        f.y = g0 === null || g1 === null ? 0 : clamp(g1 - g0, -0.22, 0.22)
      }
      // a seat holds the hip up; long legs reach the floor, short ones dangle
      const onBench = frameOf(object)?.id === 'shop', high = onBench ? SEAT.hips + 0.02 : 0.45, sit = Math.min(1, seated), hipTo = high - 0.02; tuck = sit; bench = onBench ? Math.max(0, sit) : 0; beside = bench > 0.01 && Math.abs(object.position.x - 3) < 0.4 && object.position.z > 2.6 && !set?.seat?.not?.includes(object.userData.night as number)
      // without legs there is nothing to fold: it is simply set down on the cushion
      // (a gown to the floor starts its legs at the ankle: one sits at the hip the body is measured with)
      const sits = onBench ? measures.hip : hip, lifted = onBench && !legged ? sit * SEAT.top : sit * Math.max(0, hipTo - sits)
      // (the mountain's rim is painted a few centimetres above its toes: it settles down over them, or it hovers)
      { const far = back + (stance.sat !== null ? 0.015 : 0); SEAT.back += (far - SEAT.back) * (dt > 0.12 || reduced ? 1 : settle(8, dt)); SEAT.knee = thigh - SEAT.back } // whoever has a pose for it sits a little further back, with less of the shins under the kotatsu
      sunk = (id === 'yamabiko' ? 0.04 : 0) + (now.crouch * 0.9 * Math.max(0.12, hip)) + (onBench && !legged ? 0 : sit * Math.max(0, sits - hipTo)); if (sit > 0.01) for (const f of feet) { f.y = 0; f.z += 0.16 * sit * k; f.lift += 0.025 * sit * (reduced ? 0 : Math.max(0, Math.sin(time * 1.6))) * (lifted > 0.02 ? 1 : 0) }
      const deep = (object.userData.sink as number | undefined) ?? 0
      body.position.y = now.lift + lifted - deep; body.position.z = -SEAT.back * bench + 0.2 * clear * (1 - bench) + DESK.near * now.desk - now.near * Math.cos(object.rotation.y); body.position.x = now.near * Math.sin(object.rotation.y); if (set) shadow.position.set(body.position.x, 0.004, -now.near * Math.cos(object.rotation.y)); // up to the wood, whichever way they turn, and the shadow with them
      askew = bench ? Math.tan(clamp(turn(object.rotation.y - Math.PI), -0.6, 0.6)) : 0
      level = Math.tan(clamp(turn(object.rotation.y - Math.PI), -0.95, 0.95))
      body.rotation.set(-now.tip, 0, now.lean, 'XYZ')
      const facing = Math.cos(clamp(now.spin, 0, 1) * Math.PI), backwards = now.spin > 0.5
      body.scale.set((Math.abs(facing) < 0.06 ? 0.06 : Math.abs(facing)) * mirror * (1 + Math.max(0, now.crouch) * 0.22), 1 + clamp(now.tip, 0, 1) * 0.12, 1)
      glow.value += (pose.glow + (id === 'lanternghost' && !reduced ? 0.05 * Math.sin(time * 7) + 0.03 * Math.sin(time * 17.3) : 0) - glow.value) * (dt > 0.12 ? 1 : settle(9, dt))

      const place = (i: 0 | 1) => { const s = i ? 'r' : 'l', w = clamp(now[`${s}w`], 0, 1), a = solve(i, now[`${s}x`], now[`${s}y`], now[`${s}z`], now[`${s}t`], w * clamp(Math.hypot(now[`${s}x`] - limbs[i].h[0], now[`${s}y`] - limbs[i].h[1]) / 0.12, 0, 1), dt), e = elbows[i], we = clamp(now[i ? 're' : 'le'], 0, 1);
        if (e && we > 0.01) { const l = limbs[i]; a.ex += (e[0] - a.ex) * we; a.ey += (e[1] - a.ey) * we; a.ez += (e[2] - a.ez) * we; a.fa = Math.atan2(a.hy - a.ey, a.hx - a.ex) - Math.atan2(l.h[1] - l.e[1], l.h[0] - l.e[0]); a.moved = Math.max(a.moved, we) } // an arm that rests on something
        const dir = hands[s]?.dir
        if (dir !== undefined && finger && !i) { // pointing inwards: the forearm comes from outside, so the wrist hardly turns
          const { e, h } = limbs[0], long = Math.hypot(a.hx - a.ex, a.hy - a.ey), m = Math.cos(dir) > 0 ? 0.65 * a.moved : 0; a.ex += (a.hx - Math.cos(dir) * long - a.ex) * m; a.ey += (a.hy - Math.sin(dir) * long - a.ey) * m
          a.fa = Math.atan2(a.hy - a.ey, a.hx - a.ex) - Math.atan2(h[1] - e[1], h[0] - e[0]); a.ha = turn(a.ha - a.fa)
        }
        return a }
      arms = [place(0), place(1)]
      for (const i of [0, 1] as const) hidden[i] = arms[i].hz < -0.01 ? ((i ? S1?.r : S1?.l)?.z ?? 0) < 0 || hidden[i] : hidden[i] && since < 0.24 /* round the side, not through the waistcoat */

      // ---- face
      if (clock > blinkAt + 0.13) blinkAt = clock + (chance() < 0.18 ? 0.16 : 1.8 + chance() * 4.2)
      const watched = !!object.userData.eyesOpen
      const smiling = mood === 'glad' && moodAge > 0.12 && moodAge < 0.75 // a smile shuts them for a moment, not for the photograph
      const eyes = watched ? 'open' : facial?.merry && shows.glad > 0.5 || felt?.face === 'surprised' && !playing?.act.stays && pose.eyes ? 'open' : pose.eyes ?? (smiling || (!reduced && clock > blinkAt) ? 'closed' : 'open'), hasDown = parts.some((p) => p.name === 'eyesDown')
      if (facial) {
        if (felt && clock > feltEnd) felt = null
        const want: Partial<Record<Face, number>> = {}
        if (felt) { want[felt.face] = 1; if (felt.eyes) want[felt.eyes] = 0.55 }
        if (stance.turned && S1 === stance.turned && S1.eyes === 'open') want.surprised = 1 // wide awake for as long as the arms are up
        if (felt) {} else if (mood !== 'idle' || playing?.name === 'taste' && !walk) want[mood === 'puzzled' ? 'worn' : mood === 'glad' || pose.eyes === 'closed' ? 'glad' : 'soft'] = mood === 'puzzled' ? 0.6 : 0.8
        else if (!watched) { if (own) want[own[0]] = own[1]; if ((looks || peeks) && !playing) want.surprised = 0.28 } // something catches the eye
        const ease3 = first || dt > 0.3 ? 1 : settle(12, dt); for (const f of FACE_NAMES) shows[f] += ((want[f] ?? 0) - shows[f]) * ease3
        faceMix(facial, shows, looksLike)
      }
      const gasp = felt?.face === 'surprised' && !talking && clock - feltAt < 1.6
      const open = pose.mouth ? pose.mouth === 'open' : gasp || talking && (reduced || Math.sin(time * 17) + 0.45 * Math.sin(time * 9) > -0.15), backOpen = pose.back ?? false
      const wanted = (s: 'l' | 'r', side: 'L' | 'R') => { const as = hands[s]?.as, name = `hand${side}_${as}`; return as && now[`${s}w`] > 0.25 && parts.some((p) => p.name === name) ? name : `hand${side}` }
      const showL = wanted('l', 'L'), showR = wanted('r', 'R')

      // Sort whole figures before foreground rain, keeping the paint order stable within each.
      const order = -100 - Math.round(eye.distanceTo(world) * 1000) * 1e9 + (object.id % 1000000) * 100 - 1e8
      shadow.renderOrder = order; touch.mesh.renderOrder = order
      parts.forEach((part, i) => {
        const { mesh, name, frames, kind } = part
        // a raised hand comes in front of the face
        const held = kind === 'arm' || kind === 'hand' || kind === 'tray', behindIt = backwards && rear
        mesh.renderOrder = kind === 'floor' && carried > 0 ? order + bodyAt + 1.5 : (kind === 'arm' || kind === 'hand') && hidden[part.side] ? order + bodyAt + 0.5 + i * 0.01 : behindIt && held && ((id === 'baker' && part.side) /* his loaves */ || (arms[part.side].hz > 0.1 * k && now[part.side ? 'rw' : 'lw'] > 0.3)) ? order + i * 0.01 + 0.1 : order + i + 1 + (behindIt && name === 'back' ? 46 : 0) + ((kind === 'arm' || kind === 'hand') && arms[part.side].hz > 0.12 * k && now[part.side ? 'rw' : 'lw'] > 0.3 && arms[part.side].hy > measures.neck - (id === 'yamabiko' ? 0.3 : 0.03) /* its mane hangs that far */ && Math.abs(arms[part.side].hx) < headHalf * 1.5 ? 45 : 0)
        mesh.visible =
          behindIt && (name === 'body' || name === 'body_back') ? name === 'body_back'
          : backwards && (kind === 'head') ? name === 'turned' || (name === 'head' && !parts.some((p) => p.name === 'turned')) || name === 'hat'
          : name === 'turned' ? false
          : name === 'eyesClosed' ? eyes === 'closed'
          : name === 'eyesDown' ? eyes === 'down'
          : name === 'eyesOpen' || name === 'pupils' ? eyes === 'open' || (eyes === 'down' && !hasDown)
          : name === 'mouthOpen' ? open && !pose.layers.includes('whistle')
          : name === 'mouthShut' ? !open && !pose.layers.includes('whistle')
          : name === 'backOpen' ? backOpen
          : name === 'backShut' ? !backOpen
          : /^handL/.test(name) ? name === showL
          : /^(hand|prop)R/.test(name) && J.open?.hand && arms[1].moved > 0.12 ? false
          : /^handR/.test(name) ? name === showR
          : name === 'propR' && id === 'tanuki' ? showR === 'handR'
          : name === 'tail' && id === 'kitsune' ? false // the round mirror shows it (reveal)
          : name === 'propL_ball' ? true
          : kind === 'arm' && name.endsWith('_big_open') ? !!S1?.flat && !holds[part.side ? 'r' : 'l'] && arms[part.side].moved > 0.12
          : kind === 'arm' && openLimbs[part.side] ? !(S1?.flat && !holds[part.side ? 'r' : 'l']) && (set && part.side && !hangs.has(id) ? emptyR : arms[part.side].moved > 0.12) === name.endsWith('_open')
          : name === 'whistle' || name.includes('_') || asked.has(name) ? pose.layers.includes(name)
          : true
        if (part.mass) { part.mass.visible = mesh.visible && fade.value > 0.98 && (id !== 'forgotten' || solid.value > 0.9); part.mass.renderOrder = order + 97 }
        if (name === 'back' && burden[id]) { mesh.position.x = behindIt ? burden[id]! * unit : 0; if (part.mass) part.mass.position.x = mesh.position.x }
        if (name === 'back' && set && !behindIt) { const q = now.slip; for (const o of part.mass ? [mesh, part.mass] : [mesh]) { o.rotation.z = -0.15 * q; o.position.y = -0.05 * q } }
        if (!mesh.visible && !(name === 'tail' && id === 'kitsune')) return // her tail keeps moving, for the mirror
        const f = Math.floor(time * 5 + i * 0.4) % frames.length, frame = frames[f]!
        if (f !== part.shownFrame) { part.shownFrame = f; mesh.material = frame.material; if (part.mass) part.mass.material = solids.get(frame.material) ?? part.mass.material; const q = mesh.geometry.attributes.uv as T.BufferAttribute; (q.array as Float32Array).set(frame.uv); q.needsUpdate = true }
        deform(part)
      })

      // ---- what they wear goes along when they bow, sit or breathe
      if (cloth) { const a = now.bow * stiff, u = cloth.at.y - hip; cloth.o.rotation.x = a; cloth.o.position.set(cloth.at.x, hip + u * Math.cos(a) - cloth.at.z * Math.sin(a) + breath - sunk, cloth.at.z * Math.cos(a) + u * Math.sin(a)) }
      if (shawl) {
        const arm = (i: 0 | 1): Arm => ({ s: limbs[i].s, e: [arms[i].ex, arms[i].ey], reach: reaches[i] })
        shawl.fit(neck, [arm(0), arm(1)], k, torso); shawl.mesh.renderOrder = order + (underHead < 0 ? parts.length : underHead) + 0.5; shawl.mass.renderOrder = order + 97; shawl.mass.visible = fade.value > 0.98
      }
      // ---- what they hold
      for (const m of things.values()) m.visible = false
      body.updateMatrix(); M.copy(body.matrix)
      const tipOf = (i: 0 | 1, more = 0) => { const a = arms[i], L = Math.hypot(a.hx - a.ex, a.hy - a.ey) || 1; return torso(new T.Vector3(a.hx + ((a.hx - a.ex) / L) * more, a.hy + ((a.hy - a.ey) / L) * more, a.hz + 0.03)) }
      pose.shown.forEach((s: Shown, i) => {
        const m = thing(s.name, i); if (!m) return
        const p = s.at === 'both' ? tipOf(0).add(tipOf(1)).multiplyScalar(0.5) : s.at === 'mouth' ? skull(new T.Vector3(neck[0], (neck[1] + headHeight) / 2, headHalf * 0.6), 1) : tipOf(s.at === 'l' ? 0 : 1)
        m.visible = true; m.position.set(p.x + (s.x ?? 0) * k, p.y + (s.y ?? 0) * k, p.z + 0.015); m.rotation.z = s.turn ?? 0; m.scale.setScalar((s.size ?? 1) * clamp(k, 0.75, 1.1)); m.renderOrder = order + 90 + i; shownFade.value = s.fade ?? 1
      })
      if (reduced && playing && !ink && acts[playing.name] && (playing.name === 'square' || playing.name === 'circle')) { const side = measures.main, a = blank(); for (let q = 0; q <= 60; q++) { a.trace = null; acts[playing.name]!.f(a, 0.5 + (q / 60) * 2, measures); const h = a[side]; if (h && a.trace) trace(torso(new T.Vector3(h.x, h.y, h.z)), 0) } }
      else { if (finger && pose.trace === 'l') { const q = now.lt + finger.a; drawnAt.set(arms[0].hx + Math.cos(q) * finger.far * unit, arms[0].hy + Math.sin(q) * finger.far * unit, arms[0].hz) } trace(pose.trace && !reduced ? torso(drawnAt.clone()) : null, dt) }
      if (ink) ink.mesh.renderOrder = order + 95
      if (gift && giftAt) {
        const g = gift; if (id === 'yamabiko' && arms[0] && arms[1]) giftAt.y = Math.min(giftAt.y, (arms[0].hy + arms[1].hy) / 2 - g.tall * 0.42) // whatever the hands do, it stays between them
        if (!g.mask) {
          giftAt.x += now.gx; giftAt.y += now.gy; giftAt.z += now.gz
          // an arm is only so long: where the hand has to stop, the thing stops too
          if (holds.l !== holds.r && !pose.thing?.let) { const i = holds.l ? 0 : 1; giftAt.x += arms[i].hx - now[i ? 'rx' : 'lx']; giftAt.y += arms[i].hy - now[i ? 'ry' : 'ly'] } else if (holds.l && !pose.thing?.let) giftAt.y += Math.min(arms[0].hy - now.ly, arms[1].hy - now.ry)
        }
        if (backwards && rear && !g.mask) giftAt.z = -0.1 - g.wide * 0.5 // before them, so from behind it is hidden by them
        const home = (g.mask ? skull(giftAt.clone(), 1) : giftAt.clone()); torso(home).applyMatrix4(M)
        if (g.from && !reduced) { // out of your hands, along a low arc, into theirs
          const u = ease(g.age / 0.62), start = tmp.copy(g.from); const d = Math.hypot(start.x, start.z) || 1; start.x -= (start.x / d) * 0.42; start.z -= (start.z / d) * 0.42; start.y -= 0.42
          home.lerp(start, 1 - u); home.y += 0.06 * Math.sin(u * Math.PI); if (g.age > 1.3 && g.back === undefined) g.from = null
        }
        if (g.back !== undefined) { const u = ease(g.back / 0.6), d = Math.hypot(local.x, local.z) || 1; tmp.set(local.x - (local.x / d) * 0.42, local.y - 0.42, local.z - (local.z / d) * 0.42); home.lerp(tmp, u) } // and into your hands again
        g.o.position.copy(home); if (g.mask && overEyes) g.o.visible = !(backwards && rear) /* it is before the face, so from behind there is none */; if (g.mask) g.o.rotation.set(0, (overEyes ? 0 : 0.45) + now.yaw, now.lean - (overEyes ? 0 : 0.28) + now.tilt); else if (id === 'taxi' && kindOf(g.name) === 'paper') g.o.rotation.set(1.42, 0, now.lean + 1.2) // on its edge, against his side
        else g.o.rotation.set((g.hang ? 0.05 : 0.08) + now.gp, -0.3 + now.gt, now.lean)
        hot.on(g.o.name === 'gift' && !backwards && !reduced && fade.value > 0.9 ? g.o : null, g.name, g.tall, dt, t); landed = 0
      }

      else hot.on(null, '', 0, dt, t)

      // ---- the shadow lies on the ground, also on a slope, and pales when somebody hops
      const air = clamp((now.lift - 0.03) / 0.14, 0, 1), dark = 1 - air * 0.75, gx0 = floorAt(object.position.x, object.position.z)
      const ground = frameOf(object)?.id, indoors = ground === 'shop' || ground === 'room' || ground === 'tower'; shadowInk.value.set(indoors ? 0x1c0b08 : 0x160f26)
      shadow.position.y = (ground === 'bridge' || ground === 'hill' ? 0.045 : 0.02) /* over the edges of the tiles and the slabs */ - (deep ? deep * 0.2 : 0); shadow.rotation.set(-Math.PI / 2, 0, 0)
      if (gx0 !== null) { const c = Math.cos(object.rotation.y), s = Math.sin(object.rotation.y), e = 0.16, side = clamp(((floorAt(object.position.x + c * e, object.position.z - s * e) ?? gx0) - (floorAt(object.position.x - c * e, object.position.z + s * e) ?? gx0)) / (2 * e), -0.8, 0.8), fore = clamp(((floorAt(object.position.x + s * e, object.position.z + c * e) ?? gx0) - (floorAt(object.position.x - s * e, object.position.z - c * e) ?? gx0)) / (2 * e), -0.8, 0.8); shadow.rotation.set(-Math.PI / 2 - Math.atan(fore), Math.atan(side) * -1, 0) }
      const floats = id === 'lanternghost', single = legless
      footA.value.set(single ? 0 : (footAt[0]! + feet[0].x) * mirror, feet[0].z - 0.012, floats ? 0 : (0.92 - clamp(feet[0].lift * 7, 0, 0.75)) * dark * (1 - sit)); footB.value.set(single ? 0 : (footAt[1]! + feet[1].x) * mirror, feet[1].z - 0.012, floats || single ? 0 : (0.92 - clamp(feet[1].lift * 7, 0, 0.75)) * dark * (1 - sit))
      footSize.value.set((single ? 0.15 : clamp(Math.abs(footAt[1]! - footAt[0]!) * 0.52, 0.055, 0.12)) * (1 + air * 0.3), Math.max(0.07, 0.13 * k)); pool.value = (floats ? 0.4 : 0.92) * dark; poolSize.value = spread * (floats ? 0.9 : 1.35) * (1 + air * 0.25)
      // the mountain sits on its whole base: toes two hands wide are not what meets the ground, so the dark lies right along its rim
      if (id === 'yamabiko') { footA.value.set(0, 0.06, 0.95); footB.value.z = 0; footSize.value.set(spread * 0.78, 0.2) }
      // the light has a side, so the shadow has one too. On the window seat it lies before the bench, under the feet, and the cushion has its own (touch)
      const low = onBench && legged ? bench : 0; poolAt.value.set(0, 0.015 * k + low * (SEAT.knee + 0.06)); cast.value.copy(shade.falls).multiplyScalar(0.55 * k); if (cast.value.lengthSq() < 1e-6) cast.value.set(0.001, 0); castDark.value = (floats ? 0.3 : 0.7) * dark * (1 - bench)
      if (low > 0) { const down = measures.hip >= 0.55 ? 0.9 : 0.25; footA.value.z = Math.max(footA.value.z, down * low); footB.value.z = Math.max(footB.value.z, down * low); footA.value.y += low * SEAT.knee; footB.value.y += low * SEAT.knee; pool.value *= 1 - 0.45 * low }
      void beat; void landed
    },
    dispose() {
      if (disposed) return
      disposed = true
      about.delete(self); souls.delete(soul); mind.gone(); walk?.done(); parting?.done(); bleed?.done(); playing?.done(); waits.forEach((w) => w.done())
      object.removeFromParent()
      parts.forEach((p) => p.mesh.geometry.dispose()); things.forEach((m) => m.geometry.dispose())
      if (ink) { ink.mesh.geometry.dispose(); (ink.mesh.material as T.Material).dispose() }
      materials.forEach((m) => m.dispose()); solids.forEach((m) => m.dispose()); propMaterial?.dispose()
      shawl?.dispose(); hot.on(null, '', 0, 0, 0)
      shadow.geometry.dispose()
      shadowMat.dispose(); touch.dispose()
      art?.release(); extra?.release()
    },
  }
  actor.update(0, 0, new T.Vector3(0, 0, 1))
  first = true
  return actor
}
