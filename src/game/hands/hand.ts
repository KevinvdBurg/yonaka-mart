// The clerk's hand: one continuous skin, made from a distance field, so a bent joint never pinches and no line runs through a finger.
// Coordinates of a hand, in metres: x to the thumb, y to the fingertips, z out of the palm. A left hand is the mirror image.
// Only numbers here, no three.js: a worker makes the hands ahead of time (see worker.ts).

import { round } from './round'

export type V3 = [number, number, number]
/** Joint angles in radians. A finger: three bends and a sideways lean. */
export type Pose = { fingers: [number, number, number, number][]; /** Where the ball of the thumb points, and which way the thumb bends. */ thumb: { aim: V3; bend: V3; turn: [number, number, number] }; /** Where the forearm goes. */ arm: V3 }

const FINGERS = [
  { root: [0.0275, 0.041, 0], len: [0.038, 0.025, 0.019], r: [0.0114, 0.0104, 0.0095, 0.008], lean: 0.05 },
  { root: [0.0092, 0.045, -0.001], len: [0.042, 0.028, 0.02], r: [0.0116, 0.0107, 0.0098, 0.0081], lean: 0.01 },
  { root: [-0.0092, 0.042, -0.001], len: [0.039, 0.026, 0.0195], r: [0.0112, 0.0102, 0.0093, 0.0078], lean: -0.03 },
  { root: [-0.0265, 0.034, 0.001], len: [0.031, 0.02, 0.0165], r: [0.0103, 0.0092, 0.0084, 0.007], lean: -0.09 },
]
/** Rounder: shorter, thicker, hardly thinner to the tip, and lying together. */
const BONES = FINGERS.map((f, i) => ({ root: [f.root[0]! * round(1, 0.96), f.root[1]! - round(0, 0.006), f.root[2]!], len: f.len.map((l) => l * round(1, 0.62)), r: f.r.map((r, k) => round(r, [0.0146, 0.0148, 0.0146, 0.0134][i]! - k * 0.0003)), lean: f.lean * round(1, 0.2) }))
const THUMB = { root: [0.02, -0.022, 0.006], len: [0.041, 0.032, 0.0235].map((l) => l * round(1, 0.76)), r: [0.0172, 0.0132, 0.0118, 0.0092].map((r, k) => round(r, 0.0186 - k * 0.0012)) }
export const WRIST: V3 = [0, round(-0.047, -0.041), -0.001]

export const add = (a: readonly number[], b: readonly number[], k = 1): V3 => [a[0]! + b[0]! * k, a[1]! + b[1]! * k, a[2]! + b[2]! * k]
const dot = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!
export const cross = (a: readonly number[], b: readonly number[]): V3 => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!]
export const unit = (a: readonly number[]): V3 => { const l = Math.hypot(a[0]!, a[1]!, a[2]!) || 1; return [a[0]! / l, a[1]! / l, a[2]! / l] }
const square = (a: readonly number[], to: readonly number[]): V3 => unit(add(a, to, -dot(a, to)))
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))

type Chain = { at: V3[]; way: V3[]; back: V3[]; r: readonly number[] }
function fingerChain(i: number, [a, b, c, lean]: readonly number[]): Chain {
  const f = BONES[i]!, l = f.lean + lean!, out: V3 = [Math.sin(l), Math.cos(l), 0], at: V3[] = [[...f.root] as V3], way: V3[] = [], back: V3[] = []
  let sum = 0
  for (const [k, turn] of [a!, b!, c!].entries()) { sum += turn; const s = Math.sin(sum), co = Math.cos(sum); way.push([out[0] * co, out[1] * co, s]); back.push([out[0] * s, out[1] * s, -co]); at.push(add(at[k]!, way[k]!, f.len[k]!)) }
  return { at, way, back, r: f.r }
}
function thumbChain({ aim, bend, turn }: Pose['thumb']): Chain {
  const m = unit(aim), u = square(bend, m), at: V3[] = [[...THUMB.root] as V3], way: V3[] = [], back: V3[] = []
  let sum = 0
  for (const [k, t] of turn.entries()) { sum += t; const s = Math.sin(sum), c = Math.cos(sum); way.push(add([m[0] * c, m[1] * c, m[2] * c], u, s)); back.push(add([m[0] * s, m[1] * s, m[2] * s], u, -c)); at.push(add(at[k]!, way[k]!, THUMB.len[k]!)) }
  return { at, way, back, r: THUMB.r }
}

/** a, b, radius at a, radius at b */
type Cone = readonly [V3, V3, number, number]
function palmCones(pose: Pose, thumb: Chain): Cone[] {
  const arm = unit(pose.arm), side = square([1, 0, 0], arm)
  const cones: Cone[] = BONES.map((f, i) => [[0.013 - i * 0.0088, -0.036, -0.002] as V3, [f.root[0], f.root[1] - 0.002, f.root[2] - 0.0015] as V3, round(0.0145, 0.0185), f.r[0]! + round(0.0012, 0.002)] as const)
  cones.push([[-0.019, -0.034, 0.003], [-0.026, 0.004, 0.0035], round(0.0148, 0.0185), round(0.0118, 0.0165)]) // the heel, on the little finger's side
  cones.push([thumb.at[0]!, thumb.at[1]!, THUMB.r[0]!, THUMB.r[1]!])
  cones.push([[0.017, -0.03, 0.002], add(BONES[0].root, [0.002, -0.016, 0.002]), 0.013, round(0.0105, 0.014)]) // web between thumb and first finger
  for (const s of [-1, 1]) cones.push([add(WRIST, [s * round(0.0085, 0.004), 0, 0]), add(add(WRIST, arm, 0.105), side, s * round(0.0095, 0.004)), round(0.0158, 0.0145), round(0.0185, 0.0155)])
  return cones
}
const cone = (c: Cone, x: number, y: number, z: number) => {
  const [a, b, ra, rb] = c, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)), dx = px - bx * t, dy = py - by * t, dz = pz - bz * t
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - ra - (rb - ra) * t
}
/** How much neighbouring fingers melt into one form. */
const GROUP = round(0.0004, 0.0075)
const soft = (a: number, b: number, k: number) => { const h = k - Math.abs(a - b); return (a < b ? a : b) - (h > 0 ? (h * h) / (4 * k) : 0) }

function field(pose: Pose) {
  const chains = [...pose.fingers.map((f, i) => fingerChain(i, f)), thumbChain(pose.thumb)], palm = palmCones(pose, chains[4]!)
  const links = chains.map((c) => [0, 1, 2].map((k): Cone => [c.at[k]!, c.at[k + 1]!, c.r[k]!, c.r[k + 1]!]))
  const all = [...palm, ...links.flat()], P = palm.length, q = new Float64Array(all.length * 9)
  all.forEach(([a, b, ra, rb], i) => { const d = add(b, a, -1); q.set([...a, ...d, ra, rb - ra, 1 / dot(d, d)], i * 9) })
  const one = (i: number, x: number, y: number, z: number) => {
    i *= 9; const px = x - q[i]!, py = y - q[i + 1]!, pz = z - q[i + 2]!, bx = q[i + 3]!, by = q[i + 4]!, bz = q[i + 5]!
    let t = (px * bx + py * by + pz * bz) * q[i + 8]!; t = t < 0 ? 0 : t > 1 ? 1 : t
    const dx = px - bx * t, dy = py - by * t, dz = pz - bz * t; return Math.sqrt(dx * dx + dy * dy + dz * dz) - q[i + 6]! - q[i + 7]! * t
  }
  /** Distance to the loose part of each finger, then to the palm; and to each whole finger. */
  const parts = new Float64Array(6), near = new Float64Array(5)
  function at(x: number, y: number, z: number) {
    let p = 1
    for (let i = 0; i < P; i++) p = soft(p, one(i, x, y, z), 0.011)
    parts[5] = p
    let far = 1, base = 1
    for (let i = 0; i < 5; i++) {
      const l = P + i * 3, tip = soft(one(l + 1, x, y, z), one(l + 2, x, y, z), 0.003); parts[i] = tip
      if (i === 4) { near[4] = tip; const d = soft(tip, p, round(0.004, 0.009)); if (d < far) far = d; continue }
      const a = one(l, x, y, z); near[i] = soft(a, tip, 0.003)
      base = soft(base, a, GROUP); far = soft(far, near[i]!, GROUP)
    }
    base = soft(base, p, round(0.008, 0.013)); if (base < far) far = base
    return far
  }
  return { at, chains, palm, links, parts, near }
}

// ---- skin ------------------------------------------------------------------------------------------------------
const STEP = 0.0041
/** Which way the wind of light goes does not matter here: the paint shader does the light. Vertex colour is skin tone and closeness (shade). */
export type Skin = { position: Float32Array; normal: Float32Array; color: Float32Array; marks: Float32Array; /** The same hand with its fingers eased open. */ open: Float32Array; index: Uint16Array }
/** The pose with every finger a little straighter, and the thumb away. */
const eased = (p: Pose): Pose => ({ ...p, fingers: p.fingers.map(([a, b, c, l], i) => [a - 0.2 - 0.03 * i, b - 0.24, c - 0.14, l]), thumb: { ...p.thumb, turn: [p.thumb.turn[0] - 0.16, p.thumb.turn[1] - 0.16, p.thumb.turn[2] - 0.12] } })
const smooth = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
/** Moves a point of the skin along with the bones from one chain to the other. */
function follow(p: V3, from: Chain, to: Chain, thumb: boolean): V3 {
  let out = p, before = 1
  const move = (k: number): V3 => { const d = add(p, from.at[k]!, -1), a = from.way[k]!, b = from.back[k]!, s = cross(a, b), A = to.way[k]!, B = to.back[k]!, S = cross(A, B), x = dot(d, a), y = dot(d, b), z = dot(d, s); return add(add(add(to.at[k]!, A, x), B, y), S, z) }
  for (let k = 0; k < 3; k++) { const l = Math.hypot(...add(from.at[k + 1]!, from.at[k]!, -1)), t = dot(add(p, from.at[k]!, -1), from.way[k]!) / l, w = Math.min(before, thumb && !k ? smooth(t, 0.05, 0.9) : smooth(t, -0.3, 0.35)); if (w <= 0) break; const q = move(k); out = [out[0] + (q[0] - out[0]) * w, out[1] + (q[1] - out[1]) * w, out[2] + (q[2] - out[2]) * w]; before = w }
  return out
}
export function skin(pose: Pose, touching: V3[] = []): Skin {
  const f = field(pose), lo: V3 = [1, 1, 1], hi: V3 = [-1, -1, -1]
  for (const [a, b, ra, rb] of [...f.palm, ...f.links.flat()]) for (const [p, r] of [[a, ra], [b, rb]] as const) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k]!, p[k]! - r - 0.013); hi[k] = Math.max(hi[k]!, p[k]! + r + 0.013) }
  const B = 5, n = [0, 1, 2].map((k) => Math.ceil((hi[k]! - lo[k]!) / STEP / B) * B + 1), [nx, ny, nz] = n as V3, grid = new Float32Array(nx * ny * nz).fill(NaN), sy = nx, sz = nx * ny
  // only the blocks the skin runs through
  for (let z = 0; z + B < nz; z += B) for (let y = 0; y + B < ny; y += B) for (let x = 0; x + B < nx; x += B) {
    const d = f.at(lo[0] + (x + B / 2) * STEP, lo[1] + (y + B / 2) * STEP, lo[2] + (z + B / 2) * STEP)
    if (Math.abs(d) > B * STEP * 0.9 + 0.014) continue // forms that melt together lie further out than this says
    for (let k = z; k <= z + B; k++) for (let j = y; j <= y + B; j++) for (let i = x; i <= x + B; i++) { const q = i + j * sy + k * sz; if (Number.isNaN(grid[q])) grid[q] = f.at(lo[0] + i * STEP, lo[1] + j * STEP, lo[2] + k * STEP) }
  }
  const ids = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], index: number[] = [], corner = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1]
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = i + j * sy + k * sz; let inside = 0, blank = false
    for (const c of corner) { const v = grid[q + c]!; if (v !== v) { blank = true; break } if (v < 0) inside++ }
    if (blank || !inside || inside === 8) continue
    let x = 0, y = 0, z = 0, m = 0
    for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) { const d = a ^ b; if (d !== 1 && d !== 2 && d !== 4) continue; const u = grid[q + corner[a]!]!, v = grid[q + corner[b]!]!; if (u < 0 === v < 0) continue; const t = u / (u - v); x += (a & 1) + (d === 1 ? t : 0); y += ((a >> 1) & 1) + (d === 2 ? t : 0); z += (a >> 2) + (d === 4 ? t : 0); m++ }
    ids[q] = pos.length / 3; pos.push(lo[0] + (i + x / m) * STEP, lo[1] + (j + y / m) * STEP, lo[2] + (k + z / m) * STEP)
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const q = i + j * sy + k * sz, v = grid[q]!; if (v !== v) continue
    for (const [d, a, b] of [[1, sy, sz], [sy, sz, 1], [sz, 1, sy]] as const) {
      const w = grid[q + d]!; if (w !== w || v < 0 === w < 0) continue
      const A = ids[q]!, C = ids[q - a - b]!, D = ids[q - b]!, E = ids[q - a]!; if (A < 0 || C < 0 || D < 0 || E < 0) continue
      if (v < 0) index.push(A, E, C, A, C, D); else index.push(A, C, E, A, D, C)
    }
  }
  const count = pos.length / 3, normal = new Float32Array(pos.length), colour = new Float32Array(pos.length), marks = new Float32Array(count * 4), e = 0.0009
  const near = touching.length > 260 ? touching.filter((_, i) => i % Math.ceil(touching.length / 260) === 0) : touching
  const loose = eased(pose), wide = [...loose.fingers.map((q, i) => fingerChain(i, q)), thumbChain(loose.thumb)], open = new Float32Array(pos.length)
  for (let i = 0; i < count; i++) {
    let x = pos[i * 3]!, y = pos[i * 3 + 1]!, z = pos[i * 3 + 2]!, N: V3 = [0, 0, 1]
    { const a = f.at(x + e, y - e, z - e), b = f.at(x - e, y - e, z + e), c = f.at(x - e, y + e, z - e), g = f.at(x + e, y + e, z + e); N = unit([a - b - c + g, -a - b + c + g, -a + b - c + g]); { const d = clamp(f.at(x, y, z), -0.001, 0.001); x -= N[0] * d; y -= N[1] * d; z -= N[2] * d } }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; normal.set(N, i * 3)
    const hollow = clamp(f.at(x + N[0] * 0.013, y + N[1] * 0.013, z + N[2] * 0.013) / 0.013)
    f.at(x, y, z)
    // where one finger lies against another, or folds onto the palm, there is a drawn line
    { let k = 0, best = 1; for (let i = 0; i < 5; i++) { const c = f.chains[i]!, d = i < 4 ? f.near[i]! : Math.min(f.near[4]!, cone([c.at[0]!, c.at[1]!, c.r[0]!, c.r[1]!], x, y, z)); if (d < best) { best = d; k = i } } open.set(best < 0.006 ? follow([x, y, z], f.chains[k]!, wide[k]!, k === 4) : [x, y, z], i * 3) }
    // Two painted lines part the fingers, and one goes round a thumb that lies on them. Each is kept with a sign, less on one side
    // and more on the other, so it stays one stroke however large the triangles are; `far` says where it may not be drawn.
    const behind = N[2] < 0.25, far = (d: number, e: number) => Math.max(0, Math.max(d, e) - (behind ? 0.011 : 0.004)), [d0, d1, d2, d3, d4] = f.near as unknown as [number, number, number, number, number]
    const outer = Math.abs(d0 - d1) + far(d0, d1) < Math.abs(d2 - d3) + far(d2, d3) ? 0 : 2, c = f.chains[outer]!, along = dot(add([x, y, z], c.at[0]!, -1), c.way[0]!) / BONES[outer]!.len[0]!
    const line = (outer ? d3 - d2 : d0 - d1) * 0.75, gone = far(f.near[outer]!, f.near[outer + 1]!) + (behind ? Math.max(0, BONES[outer]!.root[1]! + 0.004 - y) * 0.045 : Math.max(0, 0.3 - along) * 0.007)
    const least = Math.min(d0, d1, d2, d3), over = (d4 - least) * 0.75, away = far(d4, least)
    let nail = 3, rosy = 0
    for (let k = 0; k < 5; k++) {
      if (f.near[k]! > 0.02) continue
      const c = f.chains[k]!, p: V3 = [x, y, z], mine = f.parts[k]! < 0.002
      const tip = add(p, c.at[3]!, -1), up = dot(tip, c.back[2]!), broad = k < 4 ? 0.0066 : 0.0082, long = k < 4 ? 0.0072 : 0.0088
      if (mine && up > 0.001) nail = Math.min(nail, Math.hypot(dot(tip, cross(c.way[2]!, c.back[2]!)) / broad, (dot(tip, c.way[2]!) + 0.0015) / long) + clamp(0.4 - up / c.r[3]!) * 3)
      if (mine) rosy = Math.max(rosy, clamp(1.15 - Math.hypot(...tip) / 0.03))
    }
    // where the fingers begin, on the back of the hand
    if (N[2] < 0.2) rosy = Math.max(rosy, 0.62 * clamp(1.1 - Math.abs(y - 0.034 - x * 0.12) / 0.017) * clamp(0.3 - N[2]) * clamp(1.4 - Math.abs(z) / 0.03))
    // the cushion of the palm on the little finger's side, and the ball of the thumb
    rosy = Math.max(rosy, 0.75 * clamp(1 - Math.hypot(x + 0.03, y + 0.022, z - 0.008) / 0.03), 0.6 * clamp(1 - Math.hypot(x - 0.034, y + 0.012, z - 0.014) / 0.024))
    let touch = 1
    for (const p of near) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2; if (d < touch) touch = d }
    const shade = (0.5 + 0.5 * hollow) * (0.72 + 0.28 * clamp((Math.sqrt(touch) - 0.003) / 0.013))
    colour.set([clamp(rosy), shade, away], i * 3); marks.set([line, nail, over, gone], i * 4)
  }
  return { position: new Float32Array(pos), normal, color: colour, marks, open, index: new Uint16Array(index) }
}

// ---- holding ---------------------------------------------------------------------------------------------------
export type Grip = {
  /** Where the fingers point and where the palm looks, in the coordinates of the thing (x right, y up, z to the viewer). */ fingers: V3; palm: V3
  /** The point of the thing the middle of the palm goes to. */ at: V3
  /** The palm stays this far off, for things held by the fingers only. Without it the palm closes in until it touches. */ off?: number
  /** Bends at the start and at the end of closing, per finger or for all. */ open?: number[]; shut?: number[]; lean?: number[]; relax?: number[]
  /** The thumb: aim at the start and at the end, and the way it bends, in the coordinates of the hand. */ aim?: V3; aimTo?: V3; bend?: V3; thumb?: number[]
  arm: V3
}
const PALM: V3 = [0.002, 0.004, 0]

export type Held = { pose: Pose; frame: number[]; /** Millimetres: the deepest a point of the thing lies in the hand, and how far each finger's last two bones are from it. */ deep: number; gaps: number[]; points: V3[] }
/** Puts the palm against the thing and closes finger by finger until each one touches. */
export function close(points: V3[], g: Grip, blocked: V3[] = []): Held {
  const Z = unit(g.palm), Y = square(g.fingers, Z), X = cross(Y, Z)
  const local = (p: readonly number[]): V3 => [dot(p, X), dot(p, Y), dot(p, Z)]
  const armWorld = unit(g.arm); let arm = local(armWorld)
  { // a wrist bends about 65 degrees, no more
    const down: V3 = [0, -1, 0], c = dot(arm, down), most = Math.cos(1.15); if (c < most) { const s = square(arm, down); arm = add([0, -most, 0], s, Math.sin(1.15)) }
  }
  const aim0 = g.aim ?? [0.75, 0.55, 0.45], aim1 = g.aimTo ?? [0.45, 0.6, 0.8], bend = g.bend ?? [-0.8, 0.1, -0.1]
  const mix = (t: number): V3 => unit([0, 1, 2].map((k) => aim0[k]! + (aim1[k]! - aim0[k]!) * t))
  const rest: Pose = { fingers: [0, 1, 2, 3].map(() => [0, 0, 0, 0]), thumb: { aim: aim0, bend, turn: [0, 0.1, 0.1] }, arm }
  const flat = points.map(local), block = blocked.map(local)
  let c = local(g.at)
  const shifted = (q: V3[], back: number): V3[] => q.map((p) => [p[0] - c[0] + PALM[0], p[1] - c[1] + PALM[1], p[2] - c[2] + back])
  let back = g.off ?? 0.2
  if (g.off === undefined) { // slide in until the palm touches
    const cones = palmCones(rest, thumbChain({ aim: aim0, bend, turn: [0, 0, 0] })), all = [...flat, ...block]
    for (let i = 0; i < 14; i++) { let gap = 1; for (const p of shifted(all, back)) { let d = 1; for (const q of cones) d = soft(d, cone(q, p[0], p[1], p[2]), 0.011); if (d < gap) gap = d } if (gap > 0.9 || Math.abs(gap) < 0.0002) break; back -= gap }
  }
  const pts = shifted(flat, back), walls = [...pts, ...shifted(block, back)]
  const hits = (ch: Chain, from: number, k: number) => { const q: Cone = [ch.at[k]!, ch.at[k + 1]!, ch.r[k]!, ch.r[k + 1]!]; void from; for (const p of walls) if (cone(q, p[0], p[1], p[2]) < -0.0004) return true; return false }
  const pose = structuredClone(rest)
  const N = 48
  for (let i = 0; i < 4; i++) {
    const open = g.open ?? [0.05, 0.12, 0.08], shut = g.shut ?? [1.35, 1.6, 1.0], most = g.relax?.[i] ?? 1, lean = g.lean?.[i] ?? 0
    const a = [open[0]!, open[1]!, open[2]!, lean] as [number, number, number, number]; let free = 0
    // out of the thing first, when it starts inside
    for (let s = 0; s < 40 && [0, 1, 2].some((k) => hits(fingerChain(i, a), 0, k)); s++) { a[0] -= 0.03 }
    for (let s = 0; s < N * most && free < 3; s++) {
      const b = [...a] as typeof a; for (let k = free; k < 3; k++) b[k]! += (shut[k]! - open[k]!) / N
      const ch = fingerChain(i, b); let hit = -1; for (let k = free; k < 3; k++) if (hits(ch, free, k)) { hit = k; break }
      if (hit < 0) for (let k = 0; k < 3; k++) a[k] = b[k]!
      else free = hit === free ? free + 1 : hit + 1
    }
    pose.fingers[i] = a
  }
  // fingers of one soft group do not stray far from each other; opening a finger never pushes it into the thing
  for (let turn = 0; turn < 3; turn++) for (let i = 0; i < 4; i++) for (const j of [i - 1, i + 1]) { const q = pose.fingers[j]; if (q) for (let k = 0; k < 3; k++) pose.fingers[i]![k] = Math.min(pose.fingers[i]![k]!, q[k]! + round(9, 0.16) * (k + 1)) }
  { // the thumb: first the ball swings over, then the joints fold
    let t = 0; const thumb = (u: number, turn: number[]): Pose['thumb'] => ({ aim: mix(u), bend, turn: turn as [number, number, number] })
    const a = [0, 0.05, 0.05], end = g.thumb ?? [0, 0.7, 0.75]
    // it rests on the fingers, never in them
    const bones = pose.fingers.flatMap((q, i) => { const ch = fingerChain(i, q); return [0, 1, 2].map((k): Cone => [ch.at[k]!, ch.at[k + 1]!, ch.r[k]!, ch.r[k + 1]!]) })
    const lies = (ch: Chain, k: number) => k > 0 && [0.35, 0.7, 1].some((s) => { const p = add(ch.at[k]!, add(ch.at[k + 1]!, ch.at[k]!, -1), s), r = ch.r[k]! + (ch.r[k + 1]! - ch.r[k]!) * s; return bones.some((b) => cone(b, p[0], p[1], p[2]) < r - 0.001) })
    const hitAny = (u: number, x: number[]) => { const ch = thumbChain(thumb(u, x)); return [0, 1, 2].some((k) => hits(ch, 0, k) || lies(ch, k)) }
    while (t > -1.6 && hitAny(t, a)) t -= 0.06 // started inside the thing: further out first
    for (; t < 1; t += 0.04) if (hitAny(t + 0.04, a)) break
    let free = 1
    for (let s = 0; s < N && free < 3; s++) { const b = [...a]; for (let k = free; k < 3; k++) b[k]! += end[k]! / N; const ch = thumbChain(thumb(t, b)); let hit = -1; for (let k = 1; k < 3; k++) if (hits(ch, 0, k) || lies(ch, k)) { hit = k; break } if (hit < 0) for (let k = 1; k < 3; k++) a[k] = b[k]!; else free = Math.max(free + 1, hit + 1) }
    pose.thumb = thumb(Math.min(1, t), a)
  }
  const f = field(pose); let deep = 0
  for (const p of pts) deep = Math.max(deep, -f.at(p[0], p[1], p[2]))
  const gaps = f.links.map((l) => { let d = 1; for (const p of pts) d = Math.min(d, cone(l[1]!, p[0], p[1], p[2]), cone(l[2]!, p[0], p[1], p[2])); return Math.round(d * 10000) / 10 })
  const o: V3 = [c[0] - PALM[0], c[1] - PALM[1], c[2] - back], at = add(add([X[0] * o[0], X[1] * o[0], X[2] * o[0]], Y, o[1]), Z, o[2])
  const frame = [...X, 0, ...Y, 0, ...Z, 0, ...at, 1]
  return { pose, frame, deep: Math.round(deep * 10000) / 10, gaps, points: pts }
}

/** What a hand is made from, in the size and the mirror image the hand works in. */
export type Order = { name: string; points: V3[]; grip: Grip; blocked: V3[] }
export type Made = Held & { skin: Skin }
export function make(o: Order): Made { const held = close(o.points, o.grip, o.blocked); return { ...held, skin: skin(held.pose, held.points), points: [] } }
