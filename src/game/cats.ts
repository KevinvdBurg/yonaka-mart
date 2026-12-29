// The two cats of the street. Sumi, black, warms itself on the drinks machine by the bridge lane; Mochi, cream, sleeps on the
// persimmon wall at the other end. Stand still near one and it comes down to a crate, where it can be stroked.
// Everything here is in street coordinates; the game asks for hot points in the coordinates of the place the player is in.
import * as T from 'three/webgpu'
import { attribute, color, float, floor, mix, mx_noise_float, normalLocal, normalize, positionLocal, smoothstep, time, uniform, uv, vec2, vec3, vertexColor } from 'three/tsl'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { inkOutline } from '../engine/ink'
import { cameraPlace, frames, layout, normalPlace, originPlace, positionPlace } from '../engine/frame'
import { castLight } from './cast/shade'
import { pettingHand } from './hands/pet'
import type { Player } from './player'
import type { State } from './story/engine'
import type { Sfx } from './audio'
import { still } from './still'

type N = any
type V = [number, number, number]
export type CatsHost = {
  camera: T.PerspectiveCamera; player: Player; reduced(): boolean; state(): State | null; save(): void
  sound(name: Sfx, at: T.Vector3, gain?: number): void; say(text: string): void
}
const clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp, ease = (v: number) => T.MathUtils.smoothstep(v, 0, 1)
/** 0 before a, 1 between b and c, 0 after d. */
const span = (t: number, a: number, b: number, c: number, d: number) => T.MathUtils.smoothstep(t, a, b) * (1 - T.MathUtils.smoothstep(t, c, d))

// ---- smooth forms ------------------------------------------------------------------------------------------------
type Blob = { a: V; b?: V; r: V | number; k?: number }
/** Distance to ellipsoids and capsules melted into one another. */
function field(blobs: Blob[], floor: number | null) {
  return (x: number, y: number, z: number) => {
    let d = 1
    for (const { a, b, r, k = 0.025 } of blobs) {
      let e: number
      if (b) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); e = Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (r as number) }
      else { const rr = typeof r === 'number' ? [r, r, r] : r, px = (x - a[0]) / rr[0]!, py = (y - a[1]) / rr[1]!, pz = (z - a[2]) / rr[2]!, k0 = Math.hypot(px, py, pz), k1 = Math.hypot(px / rr[0]!, py / rr[1]!, pz / rr[2]!); e = k1 > 0 ? (k0 * (k0 - 1)) / k1 : -Math.min(...rr) }
      const h = clamp(0.5 + (0.5 * (e - d)) / k, 0, 1); d = lerp(e, d, h) - k * h * (1 - h)
    }
    return floor === null ? d : Math.max(d, floor - y)
  }
}
/** The skin of a field, one vertex in every cell it passes through (surface nets). */
function skin(sdf: (x: number, y: number, z: number) => number, lo: V, hi: V, cell: number, paint: (p: T.Vector3, n: T.Vector3) => T.Color) {
  const n = lo.map((v, i) => Math.ceil((hi[i]! - v) / cell) + 1) as V, at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k), val = new Float32Array(n[0] * n[1] * n[2])
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) val[at(i, j, k)] = sdf(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell)
  const index = new Int32Array(val.length).fill(-1), pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [], p = new T.Vector3(), g = new T.Vector3(), E = cell * 0.25
  const grad = () => g.set(sdf(p.x + E, p.y, p.z) - sdf(p.x - E, p.y, p.z), sdf(p.x, p.y + E, p.z) - sdf(p.x, p.y - E, p.z), sdf(p.x, p.y, p.z + E) - sdf(p.x, p.y, p.z - E)).normalize()
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let x = 0, y = 0, z = 0, m = 0
    for (let c = 0; c < 8; c++) for (const bit of [1, 2, 4]) {
      if (c & bit) continue
      const d = c | bit, a = val[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]!, b = val[at(i + (d & 1), j + ((d >> 1) & 1), k + (d >> 2))]!
      if (a < 0 === b < 0) continue
      const t = a / (a - b); x += (c & 1) + (bit === 1 ? t : 0); y += ((c >> 1) & 1) + (bit === 2 ? t : 0); z += (c >> 2) + (bit === 4 ? t : 0); m++
    }
    if (!m) continue
    p.set(lo[0] + (i + x / m) * cell, lo[1] + (j + y / m) * cell, lo[2] + (k + z / m) * cell)
    const d = sdf(p.x, p.y, p.z); p.addScaledVector(grad(), -d); grad()
    index[at(i, j, k)] = pos.length / 3; pos.push(p.x, p.y, p.z); nor.push(g.x, g.y, g.z); const c = paint(p, g); col.push(c.r, c.g, c.b)
  }
  const step: V[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) for (let axis = 0; axis < 3; axis++) {
    const e = step[axis]!, u = step[(axis + 1) % 3]!, w = step[(axis + 2) % 3]!, a = val[at(i, j, k)]!, b = val[at(i + e[0], j + e[1], k + e[2])]!
    if (a < 0 === b < 0 || i - u[0] - w[0] < 0 || j - u[1] - w[1] < 0 || k - u[2] - w[2] < 0) continue
    const q = [index[at(i, j, k)]!, index[at(i - u[0], j - u[1], k - u[2])]!, index[at(i - u[0] - w[0], j - u[1] - w[1], k - u[2] - w[2])]!, index[at(i - w[0], j - w[1], k - w[2])]!]
    if (q.some((v) => v < 0)) continue
    if (a >= 0) q.reverse()
    idx.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx)
  return geo
}

// ---- paint -------------------------------------------------------------------------------------------------------
type Light = ReturnType<typeof lightOf>
/** What falls on one cat, in street coordinates. */
function lightOf() {
  return { keyDir: uniform(new T.Vector3(1, 0, 0)), key: uniform(new T.Color()), fill: uniform(new T.Color()), rimDir: uniform(new T.Vector3(0, 1, 0)), rim: uniform(new T.Color()), snow: uniform(0) }
}
/** Gouache like the guests: a coloured shade, the paint itself, a warm light with a brushed border, and an edge that catches the lamp. */
function gouache(light: Light, base: N, stroke: V = [120, 120, 24], /** where on the thing: decides the brush strokes */ local: N = positionLocal): N {
  const n = normalize(normalPlace) as N, v = normalize(cameraPlace.sub(positionPlace)) as N
  const strokes = mx_noise_float(local.mul(vec3(...stroke))) as N, dab = mx_noise_float(local.mul(26)) as N, ragged = strokes.mul(0.22).add(dab.mul(0.16))
  const paint = base.mul(strokes.mul(0.24).add(dab.mul(0.12)).add(1))
  const d = n.dot(light.keyDir as N).add(ragged), up = n.y.mul(0.5).add(0.5)
  const shade = (light.fill as N).mul(mix(float(0.62), float(1.12), smoothstep(0.1, 0.9, up.add(ragged.mul(0.5)))))
  let c: N = paint.mul(shade.add((light.key as N).mul(smoothstep(-0.15, 0.2, d).mul(0.45).add(smoothstep(0.42, 0.7, d).mul(0.55)))))
  const edge = float(1).sub(n.dot(v).abs()), rim = smoothstep(0.45, 0.82, edge.add(ragged.mul(0.35))).mul(smoothstep(-0.1, 0.55, n.dot(light.rimDir as N)))
  c = c.add((light.rim as N).mul(rim).mul(base.mul(0.9).add(0.16)))
  // a few flakes caught in the fur of its back: small and far apart, or it looks like a cow
  const flake = smoothstep(0.52, 0.66, mx_noise_float(local.mul(120))).mul(smoothstep(0.55, 0.9, n.y)).mul(light.snow as N)
  return mix(c, vec3(0.82, 0.87, 0.95).mul((light.fill as N).add((light.key as N).mul(0.4))), flake.mul(0.85))
}
const painted = (light: Light, base: N, stroke?: V, local?: N) => { const m = new T.MeshBasicNodeMaterial(); m.colorNode = gouache(light, base, stroke, local); return m }
const rgb = (hex: string) => new T.Color(hex)
/** Parts merged into one mesh keep where each vertex was on its own part: that decides the brush strokes. */
const own = attribute('board', 'vec3') as N

// ---- one cat ------------------------------------------------------------------------------------------------------
type Coat = { fur: string; pale: string; dark: string; stripes: boolean; iris: string; iris2: string; collar: string; whisker: string; line: string; lid: string }
const COATS: Record<'sumi' | 'mochi', Coat> = {
  sumi: { fur: '#34283c', pale: '#e9ded0', dark: '#211a2b', stripes: false, iris: '#ffc52e', iris2: '#c9d44a', collar: '#c8432c', whisker: '#e8dccb', line: '#120d18', lid: '#8a7590' },
  mochi: { fur: '#eccb93', pale: '#fff3da', dark: '#c98a4e', stripes: true, iris: '#d98a2b', iris2: '#8fae52', collar: '#3d5f9e', whisker: '#fff6e4', line: '#5a3020', lid: '#6a3a26' },
}
const HEAD_BLOBS: Blob[] = [
  { a: [0, 0.004, -0.004], r: [0.103, 0.09, 0.092] },
  { a: [-0.05, -0.028, 0.022], r: [0.062, 0.043, 0.052], k: 0.03 }, { a: [0.05, -0.028, 0.022], r: [0.062, 0.043, 0.052], k: 0.03 },
  { a: [-0.02, -0.032, 0.078], r: [0.028, 0.022, 0.022], k: 0.012 }, { a: [0.02, -0.032, 0.078], r: [0.028, 0.022, 0.022], k: 0.012 },
  { a: [0, -0.052, 0.062], r: [0.028, 0.019, 0.022], k: 0.012 },
]
const BODY_BLOBS: Blob[] = [
  { a: [0, 0.115, -0.115], r: [0.14, 0.122, 0.14] }, { a: [0, 0.115, 0.005], r: [0.128, 0.112, 0.17], k: 0.05 },
  { a: [0, 0.13, 0.105], r: [0.108, 0.118, 0.098], k: 0.05 }, { a: [0, 0.18, 0.11], r: [0.074, 0.07, 0.068], k: 0.05 },
  { a: [-0.098, 0.068, -0.125], r: [0.064, 0.072, 0.108], k: 0.014 }, { a: [0.098, 0.068, -0.125], r: [0.064, 0.072, 0.108], k: 0.014 },
  { a: [-0.052, 0.026, 0.13], b: [-0.058, 0.025, 0.212], r: 0.031, k: 0.012 }, { a: [0.052, 0.026, 0.13], b: [0.058, 0.025, 0.212], r: 0.031, k: 0.012 },
]
/** How far from the middle of the head its skin is, going this way. */
const headSkin = field(HEAD_BLOBS, null)
function onHead(x: number, y: number, lift: number): T.Vector3 {
  let lo = 0, hi = 0.14
  for (let i = 0; i < 18; i++) { const z = (lo + hi) / 2; if (headSkin(x, y, z) < 0) lo = z; else hi = z }
  return new T.Vector3(x, y, lo + lift)
}
function eyeMaterial(light: Light, coat: Coat, at: N) {
  const side = float(at) as N, m = new T.MeshBasicNodeMaterial(), lid = uniform(0.12), wide = uniform(0.16), p = (uv() as N).mul(2).sub(1), x = p.x.mul(side), y = p.y
  // an almond, a little higher at the outer corner
  const yy = y.sub(x.mul(0.14)), almond = x.abs().pow(2.2).add(yy.div(0.86).abs().pow(2))
  m.maskNode = almond.lessThan(1)
  const iris = mix(color(coat.iris2), color(coat.iris), smoothstep(0.15, 0.75, vec2(x, y).length())).mul(mix(float(0.62), float(1.05), smoothstep(0.75, -0.5, y)))
  let c: N = mix(iris, color('#140d14'), smoothstep(0.03, -0.03, vec2(x.div(wide), y.div(0.78)).length().sub(1)))
  c = mix(c, color('#fff8ea'), smoothstep(0.17, 0.13, vec2(x.sub(side.mul(0.26)), y.sub(0.34)).length()))
  c = mix(c, color(coat.line), smoothstep(0.72, 0.98, almond))
  const glow = (light.fill as N).add((light.key as N).mul(0.5)).mul(0.45).add(0.5)
  // the lid comes down as fur; its edge is a brush line. Shut, the line curves like somebody content
  const fur = gouache(light, color(coat.fur)), edge = float(1).sub((lid as N).mul(1.62)).add(float(1).sub(x.mul(x)).mul(0.1).mul(float(1).sub(lid as N))), shut = smoothstep(0.82, 0.97, lid as N)
  const lash = smoothstep(0.17, 0.08, y.sub(edge).abs()).mul(float(1).sub(shut))
  const arc = smoothstep(0.17, 0.09, y.sub(x.mul(x).mul(0.5).sub(0.3)).abs()).mul(smoothstep(0.95, 0.8, x.abs())).mul(shut)
  c = mix(c.mul(glow), fur, y.sub(edge).step(0).max(shut))
  c = mix(c, mix(color(coat.line), color(coat.lid), shut.mul(coat.stripes ? 0 : 1)), lash.max(arc))
  m.colorNode = c
  return { material: m, lid, wide }
}

function eyeGeometry(side: number) {
  const cx = side * 0.043, cy = 0.008, w = 0.029, h = 0.023, N = 8, pos: number[] = [], uvs: number[] = [], idx: number[] = []
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / N, q = onHead(cx + (u - 0.5) * 2 * w, cy + (v - 0.5) * 2 * h, 0.0022); pos.push(q.x, q.y, q.z); uvs.push(u, v) }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g
}

/** A soft pointed ear, its inside facing +z. Origin at its root. */
function earGeometry(coat: Coat) {
  const R = 8, S = 14, pos: number[] = [], col: number[] = [], idx: number[] = [], fur = rgb(coat.fur), pink = rgb('#e58a83'), edge = rgb(coat.stripes ? coat.dark : coat.fur)
  for (let j = 0; j <= R; j++) {
    const t = j / R, w = 0.046 * (1 - t ** 1.9) + 0.0022, d = 0.027 * (1 - t) + 0.006
    for (let i = 0; i < S; i++) {
      const a = (i / S) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), front = s > 0
      pos.push(c * w, t * 0.082, s * d * (front ? 0.35 : 1) - t * t * 0.012)
      const inner = front && Math.abs(c) < 0.75 && t < 0.82
      const k = inner ? pink : t > 0.6 ? edge : fur; col.push(k.r, k.g, k.b)
    }
  }
  for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = j * S + i, b = j * S + ((i + 1) % S); idx.push(a, b + S, b, a, a + S, b + S) }
  const tip = pos.length / 3; pos.push(0, 0.085, -0.012); col.push(edge.r, edge.g, edge.b)
  for (let i = 0; i < S; i++) idx.push(R * S + i, tip, R * S + ((i + 1) % S))
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals()
  // the faces must look outwards
  const n = g.getAttribute('normal'); if (n.getZ(Math.floor(S / 4) * 1 + S * 2) < 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals() }
  return g
}

/** With the head turned to a side, or laid down asleep, cheek and eye went up to 6 cm into the shoulder. So the neck reaches: this far out, forward and half as far up. */
const reach = (yaw: number, laid: number) => Math.max(0, Math.abs(yaw) - 0.55) * 0.07 + laid * Math.abs(yaw) * 0.03
const RINGS = 22, SIDES = 10
type Path = V[]
const TAILS: Record<'loaf' | 'up' | 'out', Path> = {
  loaf: [[0, 0.06, -0.225], [0.12, 0.04, -0.235], [0.172, 0.034, -0.12], [0.17, 0.032, 0.03], [0.138, 0.032, 0.13], [0.085, 0.036, 0.19]],
  up: [[0, 0.13, -0.22], [0, 0.17, -0.3], [0, 0.25, -0.34], [0, 0.34, -0.33], [0.01, 0.41, -0.29], [0.02, 0.43, -0.24]],
  out: [[0, 0.07, -0.23], [0.02, 0.045, -0.31], [0.08, 0.035, -0.37], [0.15, 0.035, -0.38], [0.2, 0.04, -0.34], [0.22, 0.06, -0.3]],
}
function tailOf(coat: Coat, material: T.Material) {
  const g = new T.BufferGeometry(), pos = new Float32Array((RINGS + 1) * SIDES * 3 + 3), col = new Float32Array(pos.length), idx: number[] = []
  const fur = rgb(coat.fur), dark = rgb(coat.stripes ? coat.dark : coat.fur), tip = rgb(coat.stripes ? coat.pale : coat.fur), c = new T.Color()
  for (let j = 0; j <= RINGS; j++) for (let i = 0; i < SIDES; i++) { const t = j / RINGS; c.copy(t > 0.86 ? tip : coat.stripes && Math.sin(t * 34) > 0.35 ? dark : fur); c.toArray(col, (j * SIDES + i) * 3) }
  tip.toArray(col, col.length - 3)
  for (let j = 0; j < RINGS; j++) for (let i = 0; i < SIDES; i++) { const a = j * SIDES + i, b = j * SIDES + ((i + 1) % SIDES); idx.push(a, b, b + SIDES, a, b + SIDES, a + SIDES) }
  const end = (RINGS + 1) * SIDES; for (let i = 0; i < SIDES; i++) idx.push(RINGS * SIDES + i, RINGS * SIDES + ((i + 1) % SIDES), end)
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(idx)
  const mesh = new T.Mesh(g, material); mesh.frustumCulled = false
  const pts = TAILS.loaf.map((p) => new T.Vector3(...p)), curve = new T.CatmullRomCurve3(pts), p = new T.Vector3(), tan = new T.Vector3(), side = new T.Vector3(), up = new T.Vector3(), before = new T.Vector3()
  const nor = new Float32Array(pos.length); let was: Path | null = null, wasMix = 0, wasFlick = 0
  /** As computeVertexNormals does it, without a new vector for every corner. */
  const normals = () => {
    nor.fill(0)
    for (let n = 0; n < idx.length; n += 3) {
      const a = idx[n]! * 3, b = idx[n + 1]! * 3, c = idx[n + 2]! * 3, ux = pos[c]! - pos[b]!, uy = pos[c + 1]! - pos[b + 1]!, uz = pos[c + 2]! - pos[b + 2]!, vx = pos[a]! - pos[b]!, vy = pos[a + 1]! - pos[b + 1]!, vz = pos[a + 2]! - pos[b + 2]!
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
      nor[a]! += x; nor[a + 1]! += y; nor[a + 2]! += z; nor[b]! += x; nor[b + 1]! += y; nor[b + 2]! += z; nor[c]! += x; nor[c + 1]! += y; nor[c + 2]! += z
    }
    for (let n = 0; n < nor.length; n += 3) { const x = nor[n]!, y = nor[n + 1]!, z = nor[n + 2]!, l = Math.sqrt(x * x + y * y + z * z) || 1; nor[n] = x / l; nor[n + 1] = y / l; nor[n + 2] = z / l }
    g.getAttribute('normal').needsUpdate = true
  }
  g.setAttribute('normal', new T.BufferAttribute(nor, 3))
  return {
    mesh,
    /** Between lying round the paws and another way of holding it; `flick` moves the tip. */
    shape(other: Path, mix: number, flick: number) {
      if (mix === 0) other = TAILS.loaf
      if (other === was && mix === wasMix && flick === wasFlick) return
      was = other; wasMix = mix; wasFlick = flick
      pts.forEach((v, i) => { const a = TAILS.loaf[i]!, b = other[i]!; v.set(lerp(a[0], b[0], mix), lerp(a[1], b[1], mix), lerp(a[2], b[2], mix)) })
      const f = Math.max(0, flick); pts[5]!.y += f * 0.085; pts[4]!.y += f * 0.03; pts[5]!.x += flick * 0.02
      for (let j = 0; j <= RINGS; j++) {
        const t = j / RINGS; curve.getPoint(t, p)
        curve.getPoint(Math.max(0, t - 0.0001), before); curve.getPoint(Math.min(1, t + 0.0001), tan).sub(before).normalize()
        side.set(0, 1, 0).cross(tan); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); up.crossVectors(tan, side).normalize()
        const r = 0.036 * (1 - 0.3 * t * t) * (t > 0.93 ? Math.sqrt(Math.max(0.15, (1 - t) / 0.07)) : 1)
        for (let i = 0; i < SIDES; i++) { const a = (i / SIDES) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r, o = (j * SIDES + i) * 3; pos[o] = p.x + side.x * c + up.x * s; pos[o + 1] = p.y + side.y * c + up.y * s; pos[o + 2] = p.z + side.z * c + up.z * s }
      }
      curve.getPoint(1, p); p.toArray(pos, pos.length - 3)
      g.getAttribute('position').needsUpdate = true; normals()
    },
  }
}

function model(coat: Coat, light: Light) {
  const root = new T.Group(), trunk = new T.Group(), body = new T.Group(), head = new T.Group()
  const fur = painted(light, vertexColor().rgb), cFur = rgb(coat.fur), cPale = rgb(coat.pale), cDark = rgb(coat.dark), c = new T.Color()
  const outline = (m: T.Mesh) => { inkOutline(m, 0.0032); return m }
  const soft = (v: number) => clamp(v, 0, 1)
  const bodyPaint = (p: T.Vector3) => {
    c.copy(cFur)
    if (coat.stripes) { const band = Math.sin(p.z * 62 + Math.sin(p.x * 31) * 1.3 + p.y * 9); c.lerp(cDark, soft((band - 0.35) * 2.6) * soft((p.y - 0.1) * 18)) }
    // bib, belly and the toes
    const bib = soft((0.05 - Math.hypot(p.x * 0.9, (p.y - 0.11) * 0.75)) * 60) * soft((p.z - 0.15) * 40)
    const toes = soft((p.z - 0.182) * 90) * soft((0.075 - p.y) * 60)
    const belly = soft((0.055 - p.y) * 30) * soft((0.07 - Math.abs(p.x)) * 30)
    return c.lerp(cPale, Math.max(coat.stripes ? bib : bib * 0.92, toes, coat.stripes ? belly : belly * 0.5))
  }
  body.add(outline(new T.Mesh(skin(field(BODY_BLOBS, 0.003), [-0.19, -0.02, -0.29], [0.19, 0.29, 0.27], 0.0222, bodyPaint), fur)))
  body.position.y = -0.11; trunk.position.y = 0.11; trunk.add(body)
  // four short legs, out of sight until it jumps or rolls over
  const legGeo = skin(field([{ a: [0, 0, 0], b: [0, -0.11, 0.006], r: 0.029 }, { a: [0, -0.118, 0.016], r: [0.033, 0.026, 0.04], k: 0.02 }], null), [-0.05, -0.16, -0.05], [0.05, 0.045, 0.07], 0.021, (p) => c.copy(cFur).lerp(cPale, soft((-0.085 - p.y) * 70)))
  const legs = ([[-0.068, 0.11, 0.11], [0.068, 0.11, 0.11], [-0.09, 0.11, -0.13], [0.09, 0.11, -0.13]] as V[]).map((at) => { const g = new T.Group(); g.position.set(at[0], at[1] - 0.11, at[2]); g.add(outline(new T.Mesh(legGeo, fur))); g.visible = false; trunk.add(g); return g })

  const headPaint = (p: T.Vector3) => {
    c.copy(cFur)
    if (coat.stripes && p.y > 0.04 && p.z > 0) c.lerp(cDark, soft((Math.cos(p.x * 150) - 0.45) * 3) * soft((p.y - 0.045) * 60))
    const muzzle = Math.hypot(p.x / 0.052, (p.y + 0.043) / 0.031)
    return c.lerp(cPale, soft((1.12 - muzzle) * 3.2) * soft((p.z - 0.04) * 60) * (coat.stripes ? 1 : 0.72))
  }
  head.add(outline(new T.Mesh(skin(headSkin, [-0.13, -0.11, -0.12], [0.13, 0.11, 0.13], 0.0132, headPaint), fur)))
  const ears = [-1, 1].map((s) => {
    const g = new T.Group(); g.position.set(s * 0.062, 0.058, 0); g.rotation.set(-0.08, s * 0.2, -s * 0.42)
    const e = new T.Mesh(earGeometry(coat), painted(light, vertexColor().rgb)); g.add(outline(e)); head.add(g); return g
  })
  const eyes = [-1, 1].map((s) => { const e = eyeMaterial(light, coat, s); head.add(new T.Mesh(eyeGeometry(s), e.material)); return e })
  // nose, mouth, whiskers, and its collar with a small bell (somebody's cat once): one mesh, each part with its own colour
  const bits: T.BufferGeometry[] = []
  const bit = (g: T.BufferGeometry, hex: string, place?: T.Object3D) => {
    const n = g.getAttribute('position').count, tint = rgb(hex), all = new Float32Array(n * 3); for (let i = 0; i < n; i++) tint.toArray(all, i * 3)
    g.setAttribute('board', g.getAttribute('position').clone()); g.setAttribute('color', new T.BufferAttribute(all, 3)); g.deleteAttribute('uv')
    if (place) { place.updateMatrix(); g.applyMatrix4(place.matrix) }
    bits.push(g)
  }
  const pink = coat.stripes ? '#e8877c' : '#b9677a', hair = (points: T.Vector3[], r: number, sides: number) => new T.TubeGeometry(new T.CatmullRomCurve3(points), Math.max(4, points.length * 3), r, sides, false)
  const o = new T.Object3D(); o.scale.set(0.011, 0.0072, 0.007); o.position.copy(onHead(0, -0.022, 0.001)); bit(new T.SphereGeometry(1, 8, 6), pink, o)
  const mouth: [number, number][] = [[-0.022, -0.043], [-0.012, -0.05], [-0.002, -0.044], [0, -0.031], [0.002, -0.044], [0.012, -0.05], [0.022, -0.043]]
  bit(hair(mouth.map(([x, y]) => onHead(x, y, 0.0014)), 0.0017, 4), coat.stripes ? coat.line : pink)
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = onHead(s * 0.03, -0.031 - k * 0.008, 0.001); bit(hair([a, a.clone().add(new T.Vector3(s * 0.05, 0.008 - k * 0.008, 0.006)), a.clone().add(new T.Vector3(s * 0.105, -0.002 - k * 0.017, -0.012))], 0.00055, 3), coat.whisker) }
  o.scale.setScalar(1); o.rotation.set(Math.PI / 2 - 0.5, 0, 0); o.position.set(0, -0.062, -0.012); bit(new T.TorusGeometry(0.083, 0.0075, 5, 24), coat.collar, o)
  o.rotation.set(0, 0, 0); o.position.set(0, -0.1, 0.053); bit(new T.SphereGeometry(0.014, 8, 6), '#f2b632', o)
  head.add(new T.Mesh(mergeGeometries(bits)!, painted(light, vertexColor().rgb, undefined, own)))
  const tail = tailOf(coat, fur); inkOutline(tail.mesh, 0.0032).frustumCulled = false; body.add(tail.mesh); tail.shape(TAILS.loaf, 0, 0)
  trunk.add(head); root.add(trunk)
  return { root, trunk, body, head, ears, eyes, legs, tail }
}

// ---- the crate and its cushion -----------------------------------------------------------------------------------
/** inkOutline of engine/ink.ts for the merged boards: the line wavers by where one is on the board, not on the crate. */
function boardLine(width: number) {
  const m = new T.MeshBasicNodeMaterial({ side: T.BackSide })
  const beat = floor(time.mul(8)).mod(4).mul(3.7)
  const press = mx_noise_float(own.mul(13).add(beat.mul(0.13))).mul(0.75).add(mx_noise_float(own.mul(42).add(beat)).mul(0.35)).add(0.78).clamp(0.12, 1.7)
  m.positionNode = positionLocal.add(normalLocal.mul(press.mul(uniform(width))))
  m.colorNode = color('#1f1a2b')
  return m
}
function perch(light: Light, height: number, cloth: string) {
  const g = new T.Group(), wood = painted(light, mix(color('#8a4f2c'), color('#b9773f'), smoothstep(-0.4, 0.5, mx_noise_float(own.mul(vec3(3, 70, 3))))), [6, 90, 6], own)
  const boards: T.BufferGeometry[] = []
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => { const o = new T.BoxGeometry(w, h, d); o.setAttribute('board', o.getAttribute('position').clone()); boards.push(o.translate(x, y, z)) }
  const W = 0.4, D = 0.56, top = height - 0.035
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(0.045, top, 0.045, x * (W / 2 - 0.022), top / 2, z * (D / 2 - 0.022))
  for (const y of [0.07, top / 2, top - 0.075]) { for (const x of [-1, 1]) box(0.018, 0.09, D - 0.09, x * (W / 2 - 0.012), y, 0); for (const z of [-1, 1]) box(W - 0.09, 0.09, 0.018, 0, y, z * (D / 2 - 0.012)) }
  box(W + 0.01, 0.03, D + 0.01, 0, top - 0.015, 0)
  const all = mergeGeometries(boards)!
  g.add(new T.Mesh(all, wood), new T.Mesh(all, boardLine(0.003)))
  const dark = new T.Mesh(new T.BoxGeometry(W - 0.06, top - 0.04, D - 0.06), painted(light, color('#4a2a1c'))); dark.position.y = top / 2; g.add(dark)
  // a flat cushion somebody put there for it, with a cream stitch round
  const stitch = smoothstep(0.012, 0.006, (positionLocal as N).x.abs().sub(0.145).abs().min((positionLocal as N).z.abs().sub(0.225).abs()))
  const cushion = new T.Mesh(new RoundedBoxGeometry(0.358, 0.052, 0.518, 2, 0.025), painted(light, mix(color(cloth), color('#f0ddb4'), stitch.mul(0.85)), [220, 30, 220]))
  cushion.position.y = height - 0.012; inkOutline(cushion, 0.003); g.add(cushion)
  return g
}
/** The soft dark under it, so that it sits and does not float. */
function shadow() {
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, color: 0x170c16 })
  m.opacityNode = smoothstep(1, 0.25, (uv() as N).sub(0.5).mul(2).length()).mul(0.55)
  const mesh = new T.Mesh(new T.PlaneGeometry(0.42, 0.62).rotateX(-Math.PI / 2), m); mesh.position.y = 0.004; return mesh
}

// ---- who they are -------------------------------------------------------------------------------------------------
type Who = {
  id: 'sumi' | 'mochi'
  /** Where it likes to be: on top, and its body's turn there. */ home: V; homeYaw: number
  /** The crate it comes down to, the floor under it, and where one stands to stroke it. */ low: V; lowYaw: number; stand: [number, number]; cushion: string
  /** Seconds awake, then asleep, by itself. */ waking: number; sleeping: number
  lamps: { home: { key: V; keyColor: string; fill: string; rim: V; rimColor: string }; low: { key: V; keyColor: string; fill: string; rim: V; rimColor: string } }
  first: string; lines: string[]
}
const WHO: Who[] = [
  {
    id: 'sumi', home: [-15.1, 1.958, 8.2], homeYaw: Math.PI - 0.35, low: [-14.74, 0.5, 8.78], lowYaw: -0.15, stand: [-14.12, 8.72], cushion: '#a83a2c', waking: 50, sleeping: 16,
    // the drinks behind their glass light it from below; the moon draws its back
    lamps: { home: { key: [0.75, -0.3, 0.55], keyColor: '#d9c49a', fill: '#64709c', rim: [-0.3, 0.9, -0.3], rimColor: '#7fd0d8' }, low: { key: [-0.55, 0.45, 0.7], keyColor: '#ffd39a', fill: '#77749c', rim: [-0.8, 0.5, -0.4], rimColor: '#ffd9a0' } },
    first: 'Sumi, says the tag. Sumi pushes back.',
    lines: ['Sumi noses a bottle cap toward you. It is still warm.', 'Sumi looks past you, up the lane, for a long while. Then at you again.', 'Sumi leaves one black hair on your sleeve, on purpose.'],
  },
  {
    id: 'mochi', home: [13.15, 2.198, 8.75], homeYaw: 0.1, low: [11.95, 0.5, 9.76], lowYaw: -1.35, stand: [11.95, 9.1], cushion: '#35508a', waking: 18, sleeping: 48,
    lamps: { home: { key: [-0.8, -0.45, 0.2], keyColor: '#a8774e', fill: '#76749e', rim: [0.3, 0.9, -0.2], rimColor: '#9fc4ee' }, low: { key: [-0.6, 0.55, -0.55], keyColor: '#97704e', fill: '#67628a', rim: [0.6, 0.6, 0.4], rimColor: '#c08a5c' } },
    first: 'Mochi, says the tag. Mochi allows it.',
    lines: ['Mochi leaves you a persimmon leaf, and does not look at you.', 'Mochi mutters something about the washing and goes on purring.', 'Mochi puts one paw on your wrist: stay a moment.'],
  },
]

function makeCat(who: Who, group: T.Group, host: CatsHost) {
  const coat = COATS[who.id], light = lightOf(), m = model(coat, light), home = new T.Vector3(...who.home), low = new T.Vector3(...who.low)
  m.root.scale.setScalar(1.16); group.add(m.root)
  const lowLight = lightOf(), crate = perch(lowLight, who.low[1], who.cushion); crate.position.set(who.low[0], 0, who.low[2]); crate.rotation.y = who.lowYaw > -1 ? 0 : Math.PI / 2; group.add(crate)
  const under = shadow(); group.add(under)
  const s = {
    at: 'home' as 'home' | 'low', jump: -1, to: 'home' as 'home' | 'low', asleep: who.id === 'mochi', clock: who.id === 'mochi' ? 20 : 0, stretch: -1,
    head: 0, nod: 0, shut: who.id === 'mochi' ? 1 : 0.12, still: 0, away: 0, attend: 0, blink: 2, ear: 3, earK: 0, earSide: 0, tail: 5, tailK: 0,
    pet: -1, trick: 0, /** Asleep in the shop, so not out here. */ inside: false, purr: 0, yaw: who.homeYaw,
  }
  const q = new T.Vector3(), local = new T.Vector3()
  function lights() {
    const W = castLight.warm, C = castLight.cool, dawn = castLight.dawn, k = s.jump >= 0 ? ease(s.jump) : s.at === 'low' ? 1 : 0, down = s.jump >= 0 && s.to === 'home' ? 1 - k : k
    const set = (l: Light, a: Who['lamps']['home'], b: Who['lamps']['home'], u: number) => {
      const d = l.keyDir.value as T.Vector3; d.set(...a.key).normalize().lerp(q.set(...b.key).normalize(), u).normalize()
      l.key.value.set(a.keyColor).lerp(tmp.set(b.keyColor), u); l.fill.value.set(a.fill).lerp(tmp.set(b.fill), u); (l.rimDir.value as T.Vector3).set(...a.rim).lerp(q.set(...b.rim), u).normalize(); l.rim.value.set(a.rimColor).lerp(tmp.set(b.rimColor), u)
      l.key.value.r *= W[0]; l.key.value.g *= W[1]; l.key.value.b *= W[2]
      l.fill.value.r *= C[0] * (1 + dawn * 0.9); l.fill.value.g *= C[1] * (1 + dawn * 0.55); l.fill.value.b *= C[2] * (1 + dawn * 0.3)
      l.rim.value.multiplyScalar(0.7 + dawn * 0.2); l.snow.value = frames.street.snow
    }
    set(light, who.lamps.home, who.lamps.low, down); set(lowLight, who.lamps.low, who.lamps.low, 0)
  }
  const tmp = new T.Color()
  function leap(to: 'home' | 'low') {
    if (s.jump >= 0 || s.at === to) return
    s.to = to; s.jump = 0; s.asleep = false; s.stretch = -1
    if (host.reduced()) { s.jump = -1; s.at = to }
    else host.sound('mew' as Sfx, m.root.position, to === 'low' ? 0.8 : 0.4)
  }
  return {
    who, s, m, leap, crate,
    get spot() { return s.at === 'low' ? low : home },
    update(dt: number, t: number, me: T.Vector3, moved: boolean, playing: boolean) {
      const calm = host.reduced(), petting = s.pet >= 0
      // where the player is
      const d = Math.hypot(me.x - home.x, me.z - home.z), near = Math.hypot(me.x - low.x, me.z - low.z), onFoot = Math.abs(me.y) < 1
      s.still = moved ? 0 : s.still + dt
      s.away = Math.min(d, near) > 3.2 ? s.away + dt : 0
      if (playing && !petting) {
        if (s.at === 'home' && onFoot && d < 1.45 && s.still > 0.5) leap('low')
        if (s.at === 'low' && s.away > 2.5) leap('home')
        if (Math.min(d, near) > 14) { s.at = 'home'; s.jump = -1 }
      }
      // sleeping by itself
      s.clock += dt
      const busy = petting || s.jump >= 0 || s.at === 'low'
      if (busy) { s.asleep = false; s.clock = 0 }
      else if (!s.asleep && s.clock > who.waking) { s.asleep = true; s.clock = 0 }
      else if (s.asleep && s.clock > who.sleeping) { s.asleep = false; s.clock = 0; if (!calm) s.stretch = 0 }
      if (s.stretch >= 0 && (s.stretch += dt / 3.2) >= 1) s.stretch = -1
      const st = s.stretch >= 0 ? span(s.stretch, 0, 0.3, 0.65, 1) : 0

      // the leap
      let fly = 0, squash = 0
      if (s.jump >= 0) {
        s.jump += dt / 0.95
        const u = clamp((s.jump - 0.16) / 0.68, 0, 1), from = s.to === 'low' ? home : low, to = s.to === 'low' ? low : home
        m.root.position.lerpVectors(from, to, ease(u) * 0.6 + u * 0.4); m.root.position.y += Math.sin(u * Math.PI) * (s.to === 'low' ? 0.28 : 0.45) - (s.to === 'low' ? u * u - u : 0) * 0.3
        fly = span(s.jump, 0.08, 0.3, 0.72, 0.9); squash = span(s.jump, 0, 0.1, 0.1, 0.18) + span(s.jump, 0.82, 0.9, 0.9, 1)
        const way = Math.atan2(to.x - from.x, to.z - from.z), end = s.to === 'low' ? who.lowYaw : who.homeYaw, turnTo = u < 0.6 ? way : end
        s.yaw += Math.atan2(Math.sin(turnTo - s.yaw), Math.cos(turnTo - s.yaw)) * (1 - Math.exp(-dt * 14))
        if (s.jump >= 1) { s.jump = -1; s.at = s.to }
      } else {
        m.root.position.copy(s.at === 'low' ? low : home); const end = s.at === 'low' ? who.lowYaw : who.homeYaw
        s.yaw += Math.atan2(Math.sin(end - s.yaw), Math.cos(end - s.yaw)) * (calm ? 1 : 1 - Math.exp(-dt * 6))
      }
      // its own small thing while it is stroked
      const p = s.pet, happy = petting ? span(p, 0.5, 1.2, 4.6, 5.2) : 0, trick = petting ? span(p, 3.0, 3.7, 4.5, 5.1) : 0
      const butt = who.id === 'sumi' ? trick : 0, roll = who.id === 'mochi' && s.trick === 0 ? trick : 0, back = who.id === 'mochi' && s.trick === 1 ? (petting ? ease((p - 3.0) / 0.8) * (1 - ease((p - 5.0) / 0.5)) : 0) : 0

      m.root.rotation.y = s.yaw + back * 2.7
      under.position.set(m.root.position.x, (s.at === 'low' && s.jump < 0 ? low.y + 0.016 : home.y) + 0.004, m.root.position.z); under.rotation.y = m.root.rotation.y; under.visible = s.jump < 0 && !s.inside; m.root.visible = !s.inside

      // breathing, and the shape of the body
      const breath = Math.sin(t * (s.asleep ? 1.5 : 2.2) + (who.id === 'sumi' ? 0 : 2)), purr = happy * (calm ? 0 : 1) * Math.sin(t * 52) * 0.0035
      m.body.scale.set(1 + breath * 0.012 + purr - st * 0.08, 1 + breath * 0.028 - st * 0.13 - squash * 0.2 + fly * -0.1, 1 + st * 0.24 + fly * 0.14 - squash * 0.04)
      m.trunk.position.set(0, 0.11 + fly * 0.075 - squash * 0.022 + roll * 0.02, 0)
      m.trunk.rotation.set(fly * (s.jump < 0.5 ? -0.3 : 0.3) * (s.to === 'low' ? -1 : 1) + st * 0.09, 0, -roll * 2.35)
      const out = Math.max(fly, roll)
      m.legs.forEach((leg, i) => {
        const front = i < 2; leg.visible = out > 0.05 || (st > 0.3 && front)
        leg.scale.setScalar(Math.max(0.01, Math.max(out, front ? st : 0)))
        leg.rotation.set((front ? -0.75 : 0.65) * fly + (front ? -1.0 : 0) * st + roll * (front ? -0.55 + Math.sin(t * 5 + i) * 0.22 * (calm ? 0 : 1) : 0.45), 0, roll * (i % 2 ? 0.5 : -0.2))
        leg.position.z = (front ? 0.11 : -0.13) + st * 0.05; leg.position.y = st && front ? -0.035 * st : -0.03 * roll
      })

      // the head: toward whoever is near, then away again
      let yaw = 0, nod = s.asleep ? 0.34 : 0
      if (!s.asleep && !calm && Math.min(d, near) < 4.5 && playing) {
        s.attend += dt
        if (s.attend % 11 < 7 || petting) {
          local.copy(me).setY(me.y + (s.at === 'low' && petting ? 1.0 : 1.5)).sub(m.root.position).applyAxisAngle(T.Object3D.DEFAULT_UP, -m.root.rotation.y)
          yaw = clamp(Math.atan2(local.x, local.z), -1.35, 1.35); nod = -clamp(Math.atan2(local.y - 0.26, Math.hypot(local.x, local.z)), -0.3, 0.55)
        } else { yaw = who.id === 'sumi' ? -0.8 : 0.7; nod = 0.05 }
      } else { yaw = s.asleep ? -1.0 : -1.15; if (!s.asleep) nod = 0.1 } // asleep or awake, the face is to the lane
      if (s.at === 'low' && s.asleep) yaw = 0
      if (petting && p < 3) { yaw *= 0.55; nod = lerp(nod, -0.12, happy) }
      if (back) yaw *= 1 - back
      const k = calm ? 1 : 1 - Math.exp(-dt * (s.asleep ? 2.5 : 4.5))
      s.head += (yaw - s.head) * k; s.nod += (nod - s.nod) * k
      const rest = s.asleep ? 1 : 0
      s.purr += (rest - s.purr) * k
      m.head.position.set(rest * 0 + s.purr * 0.035, 0.138 - s.purr * 0.055 + butt * 0.055 - fly * 0.02 - roll * 0.05, 0.158 + s.purr * 0.018 + st * 0.09 + butt * 0.01 + fly * 0.06 - st * 0.02)
      m.head.position.y -= st * 0.045
      { const far = reach(s.head, s.purr) * (1 - out) * (1 - st); m.head.position.x += Math.sin(s.head) * far; m.head.position.y += far * 0.5; m.head.position.z += far }
      m.head.rotation.set(s.nod + st * -0.35 - butt * 0.42, s.head, s.purr * 0.22 + butt * Math.sin(t * 3.2) * 0.3 + roll * 0.7, 'YXZ')

      // eyes
      s.blink -= dt; if (s.blink < -0.5) s.blink = 2.5 + Math.random() * 4
      const blink = !calm && s.blink < 0 ? Math.sin(clamp(-s.blink / 0.5, 0, 1) * Math.PI) : 0
      const want = s.asleep ? 1 : petting ? lerp(0.15, 1, ease((p - 0.6) / 0.8)) * (p < 4.9 ? 1 : 0.4) : st > 0.3 ? 1 : 0.1
      s.shut += (want - s.shut) * (calm ? 1 : 1 - Math.exp(-dt * 6))
      for (const e of m.eyes) { e.lid.value = Math.max(s.shut, blink); e.wide.value += ((s.at === 'low' || s.jump >= 0 ? 0.3 : 0.17) - e.wide.value) * (1 - Math.exp(-dt * 3)) }

      // an ear turns to a step or a sound; the tip of the tail has its own mind
      s.ear -= dt; if (moved && d < 6 && s.ear > 0.6 && Math.random() < dt * 1.5) s.ear = 0.6
      if (s.ear < 0) { s.ear = 3 + Math.random() * 6; s.earSide = Math.random() < 0.5 ? 0 : 1; s.earK = 1 }
      s.earK = Math.max(0, s.earK - dt * 1.6)
      const twitch = calm ? 0 : Math.sin(s.earK * Math.PI * 3) * s.earK
      m.ears.forEach((e, i) => { const side = i ? 1 : -1; e.rotation.set(-0.08 - happy * 0.18 - fly * 0.4, side * 0.2 + (i === s.earSide ? twitch * 0.8 * side : 0), -side * (0.42 + happy * 0.14 + (i === s.earSide ? twitch * 0.15 : 0))) })
      s.tail -= dt; if (s.tail < 0) { s.tail = (s.asleep ? 7 : 2.5) + Math.random() * 4; s.tailK = 1 }
      s.tailK = Math.max(0, s.tailK - dt * 0.8)
      const flick = calm ? 0 : Math.sin(s.tailK * Math.PI * 3) * Math.min(1, s.tailK * 2) * (s.asleep ? 0.4 : 1) + (back ? Math.sin(t * 9) * back * 0.8 : 0) + butt * Math.sin(t * 4) * 0.5
      const lift = Math.max(fly, st * 0.9, butt)
      m.tail.shape(lift >= roll ? TAILS.up : TAILS.out, Math.max(lift, roll), flick)
      lights()
    },
  }
}
type Cat = ReturnType<typeof makeCat>

/** One of them as it lies about indoors: body and tail in one piece, head and ears in another, both eyes in a third. Six draws with its shadow, where the one in the street needs some twenty. */
function indoorCat(cat: Cat) {
  const coat = COATS[cat.who.id], light = lightOf(), m = cat.m, fur = painted(light, vertexColor().rgb), root = new T.Group(), head = new T.Group(), body = new T.Group()
  const plain = (mesh: T.Mesh, place?: T.Object3D) => { const g = mesh.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); if (place) { place.updateMatrix(); g.applyMatrix4(place.matrix) } return g }
  m.tail.shape(TAILS.loaf, 0, 0)
  const trunk = mergeGeometries([plain(m.body.children[0] as T.Mesh), plain(m.tail.mesh)])!, [face, earL, earR, , , bits] = m.head.children as T.Mesh[], ears = m.ears.map((e, i) => { const at = new T.Object3D(), s = i ? 1 : -1; at.position.copy(e.position); at.rotation.set(-0.08, s * 0.2, -s * 0.42); return plain((i ? earR : earL)!.children[0] as T.Mesh, at) })
  const skull = mergeGeometries([plain(face!), ...ears])!, whole = mergeGeometries([skull, plain(bits!)])!
  body.add(new T.Mesh(trunk, fur)); inkOutline(body.children[0] as T.Mesh, 0.0032); head.add(new T.Mesh(whole, fur))
  const line = inkOutline(new T.Mesh(skull, fur), 0.0032); head.add(line)
  const pair = mergeGeometries([-1, 1].map((s) => { const g = eyeGeometry(s); g.setAttribute('side', new T.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(s), 1)); return g }))!
  const eyes = eyeMaterial(light, coat, attribute('side', 'float')); head.add(new T.Mesh(pair, eyes.material))
  const under = shadow(); under.position.y = 0.012; under.scale.setScalar(1.16)
  root.name = 'indoor cat'; root.add(under, body, head); body.scale.setScalar(1.16); head.scale.setScalar(1.16); root.visible = false
  return {
    object: root, name: cat.who.id,
    /** out: how far the head is stretched forward; low: 0 up, 1 laid down beside the paws. shut: the eyelids. */
    pose(o: { yaw: number; nod: number; low: number; out: number; shut: number; breath: number; long: number }) {
      body.scale.set(1.16 * (1 + o.breath * 0.012), 1.16 * (1 + o.breath * 0.028 - o.long * 0.12), 1.16 * (1 + o.long * 0.13))
      head.position.set(o.low * 0.035, 0.248 - o.low * 0.055 - o.long * 0.03, 0.158 + o.low * 0.018 + o.out * 0.05); { const yaw = o.yaw * (1 - o.low) + o.low * 0.12, far = reach(yaw, o.low); head.position.x += Math.sin(yaw) * far; head.position.y += far * 0.5; head.position.z += far } head.position.multiplyScalar(1.16)
      head.rotation.set(o.nod - o.low * 0.34, o.yaw * (1 - o.low) + o.low * 0.12, o.low * 0.26, 'YXZ'); eyes.lid.value = o.shut; eyes.wide.value = 0.3
    },
    shine() {
      const W = castLight.warm, C = castLight.cool; (light.keyDir.value as T.Vector3).set(0.5, 0.75, 0.35).normalize(); (light.rimDir.value as T.Vector3).set(-0.5, 0.7, -0.4).normalize()
      light.key.value.set('#c79a70'); light.fill.value.set('#66596c'); light.rim.value.set('#ffd9a0')
      light.key.value.r *= W[0]; light.key.value.g *= W[1]; light.key.value.b *= W[2]; light.fill.value.r *= C[0]; light.fill.value.g *= C[1]; light.fill.value.b *= C[2]; light.rim.value.multiplyScalar(0.6)
    },
  }
}
export type IndoorCat = ReturnType<typeof indoorCat>

export function createCats(host: CatsHost) {
  const group = new T.Group(); group.name = 'cats'; frames.street.group.add(group)
  const cats = WHO.map((w) => makeCat(w, group, host)), hand = pettingHand(group)
  for (const c of cats) still(c.crate)
  const me = new T.Vector3(), was = new T.Vector3(), v = new T.Vector3(), head = new T.Vector3(), tail = new T.Vector3()
  let petting: Cat | null = null, purred = false
  const street = (p: T.Vector3, out: T.Vector3) => out.copy(p).applyMatrix4(frames[originPlace()].toStreet)
  const here = (p: T.Vector3) => p.clone().applyMatrix4(frames[originPlace()].fromStreet)

  function pet(cat: Cat) {
    const s = host.state(); if (!s || petting) return
    petting = cat; purred = false; cat.s.pet = 0
    cat.s.trick = Number(s.facts['cat_' + cat.who.id] ?? 0) % 2
    // down on one's heels beside it
    const at = here(v.set(cat.who.stand[0], 0, cat.who.stand[1]))
    host.player.seat = new T.Vector3(at.x, 1.24, at.z)
    look(cat)
  }
  function look(cat: Cat) { host.player.glance(here(v.copy(cat.spot).add(tail.set(0, 0.16, 0))), 0.4) }
  function done(cat: Cat) {
    const s = host.state(); hand.show(false); cat.s.pet = -1; petting = null; host.player.seat = null
    if (!s) return
    const key = 'cat_' + cat.who.id, n = Number(s.facts[key] ?? 0) + 1; s.facts[key] = n
    // once in a while, at night, it has something to say for itself
    if (s.phase !== 'dawn' && s.facts[key + '_said'] !== s.night && (n === 1 || n % 3 === 0 || s.night - Number(s.facts[key + '_said'] ?? s.night) >= 2)) {
      s.facts[key + '_said'] = s.night
      host.say(n === 1 ? cat.who.first : cat.who.lines[(s.night + n) % cat.who.lines.length]!)
    }
    host.save()
  }
  function stroke(cat: Cat, dt: number) {
    const p = (cat.s.pet += dt)
    if (!purred && p > 0.9) { purred = true; host.sound('purr' as Sfx, cat.m.root.position, 1) }
    const root = cat.m.root; root.updateMatrixWorld(true)
    // three strokes from between the ears down the back, the hand lifting on the way back
    const u = clamp((p - 0.7) / 0.75, 0, 2.999), f = u % 1, go = ease(f / 0.72), lifted = f > 0.72 ? Math.sin(((f - 0.72) / 0.28) * Math.PI) : 0
    const along = f > 0.72 ? 1 - ease((f - 0.72) / 0.28) : go
    head.set(0, 0.32, 0.075).applyMatrix4(root.matrix); tail.set(0, 0.25, -0.12).applyMatrix4(root.matrix)
    const o = hand.object; o.position.lerpVectors(head, tail, along); o.position.y += lifted * 0.05
    // the fingers sink into the fur, and the back comes up against them
    const press = lifted ? 0 : Math.sin(along * Math.PI) * span(p, 0.6, 0.9, 2.9, 3.1); o.position.y += 0.012 * press - 0.012 * Math.min(1, press * 2.5)
    cat.m.body.scale.y *= 1 + 0.05 * press
    const butt = span(p, 3.0, 3.6, 4.4, 4.9)
    if (butt > 0) { v.set(0, cat.who.id === 'sumi' ? 0.4 : 0.28, cat.who.id === 'sumi' ? 0.19 : -0.02).applyMatrix4(root.matrix); o.position.lerp(v, butt) }
    // it comes from low on the right and goes back there
    const yaw = host.player.yaw + (layout[originPlace()].quarter * Math.PI) / 2, out = 1 - span(p, 0.1, 0.7, 4.8, 5.4)
    o.position.x += (Math.cos(yaw) * 0.34 + Math.sin(yaw) * 0.14) * out; o.position.z += (-Math.sin(yaw) * 0.34 + Math.cos(yaw) * 0.14) * out; o.position.y -= out * 0.22
    o.rotation.set(0.06 * Math.sin(along * Math.PI), yaw, -out * 0.3)
    hand.show(p < 5.45)
    look(cat)
    if (p > 5.6) done(cat)
  }

  return {
    get busy() { return !!petting },
    /** For checks and pictures. */ cats, group,
    /** The same two, for under the kotatsu (scenes/kotatsu.ts). While one is in there it is not in the street. */
    indoor: () => cats.map(indoorCat), away(name: string | null) { for (const c of cats) c.s.inside = c.who.id === name },
    /** Hot points, in the coordinates of the place the player is in. */
    hots() {
      if (!host.state()) return []
      return cats.map((c) => ({
        id: 'cat:' + c.who.id, at: here(v.copy(c.m.root.position).add(tail.set(0, 0.17, 0))), reach: 1.9, wide: 1.6,
        label: () => (!petting && c.s.at === 'low' && c.s.jump < 0 && !c.s.inside ? 'Pet the cat' : null), act: () => pet(c),
      }))
    },
    update(dt: number, t: number, playing: boolean) {
      street(host.player.pos, me); me.y = host.player.level
      const moved = me.distanceTo(was) > 0.02 * dt * 10; was.copy(me)
      if (petting && !host.state()) { hand.show(false); petting.s.pet = -1; petting = null }
      street(host.camera.position, head)
      group.visible = cats.some((c) => Math.hypot(head.x - c.who.home[0], head.z - c.who.home[2]) < 34)
      if (!group.visible && !petting) return
      for (const c of cats) c.update(dt, t, me, moved, playing)
      if (petting) stroke(petting, dt)
      group.updateMatrixWorld(true)
    },
    /** The title or another night: everybody back where they like to be. */
    reset() { hand.show(false); if (petting) host.player.seat = null; petting = null; for (const c of cats) { c.s.at = 'home'; c.s.jump = -1; c.s.pet = -1 } },
  }
}
