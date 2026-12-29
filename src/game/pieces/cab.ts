// The taxi at the kerb on night 10 (memory.night, m_egg), with somebody asleep in it. Seen from the pavement and from the shop.
// The body is one skin drawn over cross-sections; seams, band and wear are painted on that skin, so they follow it.
import * as THREE from 'three/webgpu'
import { attribute, float, mix, mx_fractal_noise_float, mx_noise_float, normalLocal, positionLocal, smoothstep, texture, uniform, uv, vec2, vec3, vertexColor } from 'three/tsl'
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { cameraPlace, normalPlace, positionPlace } from '../../engine/frame'
import { steam } from '../../fx/steam'
import { box, drawn, glow, join, lampLight, lampMaterial, line, mesh, noise, paint, picture, round, tube, turned, type Piece, type V3 } from './kit'

/** Middle of the car in the street, its nose to the right; and what it takes up of the road. */
export const CAB: V3 = [4.45, 0, 5.75]
export const CAB_WALL: [number, number, number, number] = [CAB[0] - 2.2, CAB[2] - 0.84, CAB[0] + 2.2, CAB[2] + 0.84]
/** Where the sleeper sits: on the back seat, by the window to the pavement. The hips lie on the cushion, the legs are behind the door. */
export const SLEEPER: V3 = [CAB[0] - 0.74, -0.13, CAB[2] - 0.36]
/** A cab is lower than a shop: he sits deep in the seat, against its back, and his head leans to the glass. */
export function intoSeat(o: THREE.Object3D) { o.scale.setScalar(0.8); o.rotation.z = 0.12 }

const GREEN = '#3f7a62', CREAM = '#ead9a8', DARK = '#2b2530', CHROME = '#c9c2ae', SEAT = '#7c2f2c', PANEL = '#8f5140', LINING = '#d8c49a'
const SIDES = [-1, 1] as const, WHEELS = [-1.3, 1.3], AXLE = 0.31, ARCH = 0.372, NOSE = 2.09, COWL = 0.92, BACK = -1.35, SOFT = 0.13
const up = (x: number, a: number, b: number) => THREE.MathUtils.smoothstep(x, a, b)

// ---- the skin, as numbers: how wide and how high the car is at every place along it
const inset = (x: number) => { const e = NOSE - Math.abs(x); return e >= SOFT ? 0 : SOFT - Math.sqrt(Math.max(0, SOFT * SOFT - (SOFT - e) ** 2)) }
const belt = (x: number) => 0.888 - (x > COWL ? 0.07 * ((x - COWL) / 1.17) ** 1.5 : x < BACK ? 0.03 * ((BACK - x) / 0.74) ** 1.5 : 0) - inset(x) * 0.6
const sill = (x: number) => 0.245 + inset(x) * 0.5
/** Half the width at this height: tucked in below, full at the hip, in again to the windows, and out round the wheels. */
function hip(x: number, y: number) {
  const b = belt(x), h = (y - 0.245) / (b - 0.245), wide = 0.815 - 0.045 * up(Math.abs(x), 0.9, 2.1) - inset(x)
  const near = Math.min(...WHEELS.map((w) => Math.abs(Math.hypot(x - w, y - AXLE) - ARCH)))
  return wide - 0.07 * Math.max(0, 1 - h / 0.55) ** 2 - 0.06 * Math.max(0, (h - 0.6) / 0.4) ** 2 + 0.022 * Math.exp(-((near / 0.06) ** 2))
}
/** Side of the cabin: how far out the glass stands. It leans in to the roof. */
const lean = (y: number) => 0.722 - (y - 0.885) * 0.21
const front = (y: number) => 0.94 - (y - 0.86) * 0.87, rear = (y: number) => -1.37 + (y - 0.86) * 0.72

type Band = (x: number, y: number, z: number) => [number, number]
/** Painted, and told how far below the windows it is, and whether it is the side of the car. */
function skinned(g: THREE.BufferGeometry, colour: string, band: Band = () => [1, 0]) {
  const out = paint(g, colour, 0), p = out.attributes.position!, b = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) b.set(band(p.getX(i), p.getY(i), p.getZ(i)), i * 2)
  out.setAttribute('band', new THREE.BufferAttribute(b, 2)); return out
}
function body() {
  const xs = new Set<number>([COWL, BACK]); for (let i = 0; i <= 46; i++) xs.add(-NOSE + SOFT + (i / 46) * 2 * (NOSE - SOFT))
  for (let i = 0; i <= 6; i++) for (const s of SIDES) xs.add(s * (NOSE - SOFT + SOFT * Math.sin((i / 6) * Math.PI / 2)))
  for (const w of WHEELS) for (let i = 0; i <= 26; i++) xs.add(w + (ARCH + 0.0005) * Math.cos((i / 26) * Math.PI))
  const cols = [...xs].sort((a, b) => a - b).filter((x, i, all) => !i || x - all[i - 1]! > 0.0008), SIDE = 16, ARC = 5, TOP = 8, half = SIDE + ARC + TOP, R = 2 * half + 1, r = 0.045
  const pos: number[] = [], idx: number[] = [], keep: number[] = []
  for (const x of cols) {
    const wheel = WHEELS.find((w) => Math.abs(x - w) < ARCH), low = Math.max(sill(x), wheel === undefined ? 0 : AXLE + Math.sqrt(ARCH * ARCH - (x - wheel) ** 2)), b = belt(x), zs = hip(x, b - r), z1 = zs - r
    const at = (k: number): [number, number] => {
      if (k <= SIDE) { const mid = b - r - 0.1, y = k <= 10 ? low + (mid - low) * (k / 10) : mid + 0.1 * ((k - 10) / (SIDE - 10)); return [y, hip(x, y)] }
      if (k <= SIDE + ARC) { const a = ((k - SIDE) / ARC) * Math.PI / 2; return [b - r + r * Math.sin(a), z1 + r * Math.cos(a)] }
      const u = 1 - (k - SIDE - ARC) / TOP; return [b + 0.05 * (1 - u ** 2.4) - 0.012 * Math.exp(-(((u - 0.55) / 0.12) ** 2)), z1 * u]
    }
    for (let k = 0; k < R; k++) { const [y, z] = at(k <= half ? k : R - 1 - k); pos.push(x, y, k <= half ? z : -z) }
  }
  for (let i = 0; i + 1 < cols.length; i++) for (let k = 0; k + 1 < R; k++) {
    const a = i * R + k, t = [a, a + R, a + 1, a + R, a + R + 1, a + 1], open = cols[i]! >= BACK - 1e-4 && cols[i + 1]! <= COWL + 1e-4 && k >= SIDE + ARC && k < R - 1 - SIDE - ARC
    idx.push(...t); if (!open) keep.push(...t)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setIndex(keep)
  // the flat of the nose and of the tail
  const ends = [0, cols.length - 1].map((c) => {
    const ring = Array.from({ length: R }, (_, k) => pos.slice((c * R + k) * 3, (c * R + k) * 3 + 3)), mid = [ring[0]![0]!, 0.5, 0], tri: number[] = []
    for (let k = 0; k < R; k++) { const a = ring[k]!, b = ring[(k + 1) % R]!; tri.push(...mid, ...(c ? b : a), ...(c ? a : b)) }
    const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); e.computeVertexNormals(); return skinned(e, GREEN)
  })
  return [skinned(g, GREEN, (x, y, z) => [y - belt(x), Math.abs(z) > hip(x, belt(x) - r) - r * 0.6 ? 1 : 0]), ...ends]
}
type XY = [number, number]
/** An outline with its corners taken off. */
function soft<T extends THREE.Path>(path: T, points: XY[], r: number) {
  points.forEach((p, i) => {
    const a = points.at(i - 1)!, b = points[(i + 1) % points.length]!, to = (q: XY): XY => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r / l, 0.5); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k] }, s = to(a), e = to(b)
    if (i) path.lineTo(...s); else path.moveTo(...s); path.quadraticCurveTo(...p, ...e)
  }); path.closePath(); return path
}
/** A flat shape laid on the slope of a window: u along it, v the height, d how deep behind the skin. */
type Lay = (u: number, v: number, d: number) => V3
function laid(g: THREE.BufferGeometry, lay: Lay) {
  const p = g.attributes.position!; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...lay(p.getX(i), p.getY(i), p.getZ(i)))
  // laying it on may turn it inside out
  const o = lay(0, 1, 0), [a, b, c] = [lay(1, 1, 0), lay(0, 2, 0), lay(0, 1, 1)].map((q) => new THREE.Vector3(q[0] - o[0], q[1] - o[1], q[2] - o[2])) as [THREE.Vector3, THREE.Vector3, THREE.Vector3]
  let out = g.index ? g.toNonIndexed() : g; if (a.cross(b).dot(c) < 0) { const q = out.attributes.position!.array; for (let i = 0; i < q.length; i += 9) for (let k = 0; k < 3; k++) { const t = q[i + 3 + k]!; q[i + 3 + k] = q[i + 6 + k]!; q[i + 6 + k] = t } }
  out.deleteAttribute('uv'); out.deleteAttribute('normal'); out = mergeVertices(out, 1e-5); return toCreasedNormals(out, 0.7)
}
/** Soft as upholstery: a block whose sides swell. `e`: 0 is a box, 1 an egg. */
function pillow(colour: string, size: V3, at: V3, tilt = 0, e = 0.36) {
  const g = new THREE.SphereGeometry(1, 28, 18), p = g.attributes.position!; g.deleteAttribute('uv')
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...([p.getX(i), p.getY(i), p.getZ(i)].map((v, k) => Math.sign(v) * Math.abs(v) ** e * size[k]! / 2) as V3))
  const m = mergeVertices(g, 1e-5); m.computeVertexNormals(); return paint(m.rotateZ(tilt).translate(...at), colour, 0.05)
}
const loop = (colour: string, points: V3[], r: number) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), true, 'centripetal'), Math.max(140, points.length * 2), r, 6, true), colour, 0.05)

/** Chrome is painted: sky above, a dark line where the street begins, the road's warmth below. */
function chromed(g: THREE.BufferGeometry) {
  const c = g.attributes.color!, n = g.attributes.normal!, base = new THREE.Color(CHROME), tones = [[-1, '#6b5a58'], [-0.35, '#a08f80'], [-0.12, '#544f5c'], [0.1, '#6f7685'], [0.4, '#d9d3c2'], [1, '#f1e9d4']] as const, a = new THREE.Color(), b = new THREE.Color()
  for (let i = 0; i < c.count; i++) {
    const r = c.getX(i), k = r / base.r; if (Math.abs(c.getY(i) - base.g * k) > 0.004 || Math.abs(c.getZ(i) - base.b * k) > 0.004) continue
    const y = THREE.MathUtils.clamp(n.getY(i), -1, 1), j = Math.max(1, tones.findIndex((t) => t[0] >= y)), [lo, hi] = [tones[j - 1]!, tones[j]!]; a.set(lo[1]).lerp(b.set(hi[1]), (y - lo[0]) / (hi[0] - lo[0])).multiplyScalar(k); c.setXYZ(i, a.r, a.g, a.b)
  }
  return g
}

export function cab(): Piece {
  const object = new THREE.Group(); object.position.set(...CAB)
  const skin = body(), parts: THREE.BufferGeometry[] = [], panes: THREE.BufferGeometry[] = []
  // ---- the cabin: four frames with thickness, a chrome or rubber strip round every pane, a swollen roof
  const frame = (outline: XY[], holes: XY[][], strip: string, lay: Lay) => {
    const shape = soft(new THREE.Shape(), outline, 0.02); shape.holes = holes.map((h) => soft(new THREE.Path(), h, 0.05))
    skin.push(skinned(laid(new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelOffset: -0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 6 }), lay), GREEN))
    for (const h of holes) {
      const p = soft(new THREE.Shape(), h, 0.05), pts = p.getPoints(6), rim = pts.filter((q, i) => q.distanceTo(pts[(i + 1) % pts.length]!) > 1e-4)
      parts.push(loop(strip, rim.map((q) => lay(q.x, q.y, -0.01)), 0.0085)); panes.push(laid(new THREE.ShapeGeometry(p, 6), (u, v) => lay(u, v, 0.014)))
    }
  }
  for (const s of SIDES) frame([[-1.37, 0.86], [-0.988, 1.39], [0.479, 1.39], [0.94, 0.86]], [[[-1.16, 0.915], [-0.885, 1.34], [-0.24, 1.34], [-0.24, 0.915]], [[-0.145, 0.915], [-0.145, 1.34], [0.41, 1.34], [0.775, 0.915]]], CHROME, (u, v, d) => [u, v, s * (lean(v) - d)])
  const across = (inX: number, low: number, high: number): XY[] => [[-lean(low) + inX, low], [-lean(high) + inX, high], [lean(high) - inX, high], [lean(low) - inX, low]]
  frame(across(0, 0.86, 1.39), [across(0.06, 0.925, 1.345)], DARK, (u, v, d) => [front(v) - d, v, u])
  frame(across(0, 0.86, 1.39), [across(0.07, 0.94, 1.335)], DARK, (u, v, d) => [rear(v) + d, v, u])
  { const N = 26, M = 22, pos: number[] = [], idx: number[] = [], edge: V3[] = [], at = (a: number, b: number): V3 => [-0.255 + 0.775 * a * (1 - 0.05 * b ** 6), 1.388 + 0.088 * ((1 - Math.abs(a) ** 4) * (1 - Math.abs(b) ** 3.4)) ** 0.42, 0.632 * b * (1 - 0.05 * a ** 6)], q = (i: number, n: number) => Math.sin((i / n - 0.5) * Math.PI)
    for (let i = 0; i <= N; i++) for (let k = 0; k <= M; k++) { pos.push(...at(q(i, N), q(k, M))); if (i < N && k < M) { const a = i * (M + 1) + k; idx.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); skin.push(skinned(g, CREAM))
    for (let i = 0; i < 14; i++) edge.push(at(q(i, 14), -1)); for (let i = 0; i < 12; i++) edge.push(at(1, q(i, 12))); for (let i = 14; i > 0; i--) edge.push(at(q(i, 14), 1)); for (let i = 12; i > 0; i--) edge.push(at(-1, q(i, 12)))
    parts.push(loop(CHROME, edge, 0.011), box(LINING, [1.4, 0.012, 1.18], [-0.255, 1.378, 0])) }
  // ---- outside: strips, handles, lamps, bumpers, wheels
  for (const s of SIDES) {
    const on = (x: number, y: number, off = 0.004): V3 => [x, y, s * (hip(x, y) + off)]
    parts.push(line(CHROME, Array.from({ length: 41 }, (_, i) => { const x = -1.99 + i * 0.0995; return on(x, belt(x) - 0.19) }), 0.0075, 90))
    for (const w of WHEELS) parts.push(line(CHROME, Array.from({ length: 21 }, (_, i) => { const a = -0.12 + (i / 20) * (Math.PI + 0.24); return on(w + ARCH * Math.cos(a), AXLE + ARCH * Math.sin(a), 0) }), 0.0085, 50))
    for (const x of [-0.09, -0.97]) { const [, y, z] = on(x, 0.782, 0.02); parts.push(pillow(CHROME, [0.15, 0.026, 0.02], [x, y, z], 0, 0.6), ...[-0.055, 0.055].map((d) => tube(CHROME, 0.009, 0.03, [x + d, y, z - s * 0.012], [Math.PI / 2, 0, 0], 0.009, 8))) }
    // the mirrors stood far out on the wings then
    { const y = belt(1.36); parts.push(line(CHROME, [[1.36, y, s * 0.68], [1.33, y + 0.09, s * 0.7], [1.34, y + 0.17, s * 0.72]], 0.009, 10), pillow(CHROME, [0.075, 0.1, 0.15], [1.34, y + 0.2, s * 0.725], 0, 0.6), pillow('#7f93a0', [0.012, 0.08, 0.125], [1.303, y + 0.2, s * 0.725], 0, 0.6), tube(DARK, 0.022, 0.012, [1.36, y + 0.004, s * 0.68])) }
    parts.push(...WHEELS.flatMap((x) => {
      const spin: V3 = [s * Math.PI / 2, 0, 0], at: V3 = [x, AXLE, s * 0.68], well = new THREE.CylinderGeometry(ARCH + 0.012, ARCH + 0.012, 0.24, 24, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(x, AXLE, s * 0.65)
      return [paint(well, '#1b1720'), box('#1b1720', [0.76, 0.46, 0.02], [x, 0.49, s * 0.54]),
        turned('#2a262c', [[0.17, 0.05], [0.2, 0.078], [0.262, 0.085], [0.292, 0.068], [0.305, 0.03], [0.305, -0.05], [0.28, -0.08]], at, spin, 34), turned('#8d5b4a', [[0.176, 0.055], [0.172, 0.07], [0.15, 0.052], [0.1, 0.045]], at, spin, 28), turned(CHROME, [[0.128, 0.045], [0.122, 0.066], [0.09, 0.082], [0.04, 0.09], [0.034, 0.1], [0, 0.103]], at, spin, 26)]
    }))
    // round lamps in chrome in front, long red ones behind
    parts.push(turned(CHROME, [[0.102, 0], [0.105, 0.03], [0.094, 0.042], [0.084, 0.03]], [NOSE - 0.012, 0.605, s * 0.455], [0, 0, -Math.PI / 2], 28), turned('#f1dfb4', [[0.086, 0.026], [0.07, 0.04], [0.04, 0.05], [0, 0.054]], [NOSE - 0.012, 0.605, s * 0.455], [0, 0, -Math.PI / 2], 24), pillow('#d98a35', [0.03, 0.04, 0.13], [NOSE + 0.004, 0.465, s * 0.44]))
    parts.push(pillow(CHROME, [0.03, 0.15, 0.27], [-NOSE + 0.002, 0.6, s * 0.44], 0, 0.3), pillow('#a8322a', [0.05, 0.115, 0.155], [-NOSE - 0.008, 0.6, s * 0.483], 0, 0.4), pillow('#cf7c33', [0.05, 0.115, 0.065], [-NOSE - 0.008, 0.6, s * 0.365], 0, 0.4))
    parts.push(line(DARK, [[front(0.905) + 0.02, 0.905, s * 0.1 + 0.2], [front(1.02) + 0.014, 1.02, s * 0.1 - 0.02], [front(1.1) + 0.014, 1.1, s * 0.1 - 0.2]], 0.006, 8))
  }
  parts.push(box('#1f1a24', [0.02, 0.17, 0.66], [NOSE, 0.6, 0]), loop(CHROME, soft(new THREE.Shape(), [[-0.335, 0.51], [-0.335, 0.69], [0.335, 0.69], [0.335, 0.51]], 0.03).getPoints(3).slice(0, -1).map((q): V3 => [NOSE + 0.012, q.y, q.x]), 0.011)); for (let i = 0; i < 5; i++) parts.push(box(CHROME, [0.016, 0.009, 0.65], [NOSE + 0.014, 0.54 + i * 0.03, 0])); parts.push(pillow(CHROME, [0.03, 0.07, 0.07], [NOSE + 0.018, 0.6, 0], 0, 0.8))
  for (const d of [-1, 1]) {
    const bar = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(([[1.8, -0.8], [1.98, -0.8], [2.1, -0.71], [2.135, -0.45], [2.15, 0], [2.135, 0.45], [2.1, 0.71], [1.98, 0.8], [1.8, 0.8]] as const).map(([x, z]) => new THREE.Vector3(d * x, 0, z))), 60, 0.036, 10); bar.scale(1, 1.55, 1).translate(0, 0.385, 0); parts.push(paint(bar, CHROME, 0.05))
    for (const s of SIDES) parts.push(pillow(CHROME, [0.05, 0.112, 0.072], [d * 1.8, 0.385, s * 0.8], 0, 0.7), pillow(CHROME, [0.07, 0.17, 0.06], [d * 2.165, 0.39, s * 0.3], 0, 0.6))
  }
  parts.push(line(CHROME, [[0.86, 0.9, -0.69], [0.8, 1.2, -0.72], [0.74, 1.5, -0.74]], 0.0035, 8))
  // ---- inside: dark red seats, door panels, the dashboard and a meter that is off
  // dark below the floor as well: the sleeper's feet are down there
  parts.push(box('#0b0910', [1.74, 0.16, 1.16], [0, 0.2, 0]), box('#0b0910', [3.7, 0.12, 1.04], [0, 0.23, 0]), box(DARK, [3.5, 0.05, 1.3], [0, 0.29, 0]), box('#4a3a36', [2.2, 0.02, 1.3], [-0.2, 0.325, 0]), box(DARK, [0.03, 0.56, 1.42], [0.9, 0.6, 0]), box(DARK, [0.03, 0.54, 1.4], [-1.33, 0.59, 0]), box(LINING, [0.24, 0.02, 1.36], [-1.24, 0.862, 0]))
  for (const s of SIDES) {
    parts.push(box(PANEL, [2.24, 0.54, 0.03], [-0.21, 0.6, s * 0.69]), box(LINING, [2.24, 0.1, 0.034], [-0.21, 0.8, s * 0.688]), box(DARK, [2.22, 0.016, 0.06], [-0.215, 0.876, s * 0.695]), line('#17131a', [[-1.36, 0.886, s * 0.727], [-0.2, 0.887, s * 0.729], [0.925, 0.886, s * 0.727]], 0.007, 12))
    for (const x of [0.28, -0.62]) parts.push(pillow(SEAT, [0.36, 0.06, 0.07], [x, 0.7, s * 0.655]), tube(CHROME, 0.007, 0.09, [x + 0.24, 0.66, s * 0.655], [0, 0, 0.6]), tube(DARK, 0.014, 0.03, [x + 0.215, 0.695, s * 0.64], [Math.PI / 2, 0, 0]))
    parts.push(pillow(SEAT, [0.52, 0.2, 0.6], [0.2, 0.5, s * 0.335]), pillow(SEAT, [0.17, 0.62, 0.58], [-0.04, 0.72, s * 0.335], 0.14))
  }
  for (const s of SIDES) parts.push(pillow(SEAT, [0.36, 0.56, 0.2], [-1.05, 0.55, s * 0.6]))
  parts.push(pillow(SEAT, [0.54, 0.2, 1.3], [-0.78, 0.4, 0]), pillow(SEAT, [0.2, 0.62, 1.3], [-1.09, 0.7, 0], 0.14))
  parts.push(pillow('#59372d', [0.34, 0.2, 1.34], [0.78, 0.85, 0]), pillow(DARK, [0.12, 0.1, 0.42], [0.68, 0.945, 0.34]), pillow('#c9bb98', [0.1, 0.12, 0.17], [0.7, 0.99, -0.02], 0, 0.3), box('#17131a', [0.008, 0.05, 0.12], [0.647, 1.0, -0.02]), pillow('#a8322a', [0.02, 0.05, 0.05], [0.7, 1.07, -0.02], 0, 0.5))
  parts.push(paint(new THREE.TorusGeometry(0.165, 0.012, 8, 30).rotateY(Math.PI / 2).rotateZ(0.5).translate(0.5, 0.95, 0.34), DARK), box(DARK, [0.012, 0.022, 0.31], [0.5, 0.95, 0.34], [0, 0, 0.5]), line(DARK, [[0.5, 0.95, 0.34], [0.72, 0.84, 0.34]], 0.02, 4), pillow(DARK, [0.03, 0.06, 0.2], [0.46, 1.3, 0]), tube(CHROME, 0.085, 0.012, [-0.42, 1.37, 0], undefined, 0.085, 20), pillow('#c9d6c2', [0.12, 0.07, 0.22], [-1.24, 0.905, 0.3], 0, 0.25), pillow('#fbf5e4', [0.05, 0.07, 0.09], [-1.24, 0.955, 0.3], 0, 0.9))

  // ---- light. The lamp in the ceiling stays inside; the skin has the shop, the sky and a wet shine
  const p = positionLocal as any, shop = { at: new THREE.Vector3(3.1, 2.1, 2.7), colour: [1.35, 0.9, 0.52] as V3, reach: 2.7 }
  const within = smoothstep(0.75, 0.7, p.z.abs()).mul(smoothstep(-1.37, -1.33, p.x)).mul(smoothstep(0.95, 0.85, p.x)).mul(smoothstep(1.385, 1.375, p.y))
  const light = lampLight([{ at: new THREE.Vector3(CAB[0] - 0.42, 1.3, CAB[2]), colour: [1.55, 0.95, 0.45], reach: 0.8, level: within }, { ...shop, level: float(1).sub(within.mul(0.7)) }], vec3(0.34, 0.33, 0.44))
  const n = normalPlace.normalize() as any, v = cameraPlace.sub(positionPlace).normalize() as any, back = n.mul(n.dot(v).mul(2)).sub(v) as any
  const blot = mx_fractal_noise_float(p.mul(vec3(2.6, 6, 6)), 3) as any, brush = mx_noise_float(p.mul(vec3(9, 46, 46))) as any
  const shine = smoothstep(0.82, 0.97, back.dot(vec3(shop.at.x, shop.at.y, shop.at.z).sub(positionPlace).normalize()).add(brush.mul(0.03)))
  const words = drawn(512, 384, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 512, 384); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '400 112px Sign'; x.fillText('タクシー', 256, 66); x.fillText('夜', 256, 194); x.font = '400 78px Sign'; x.fillText('夜中タクシー', 256, 322, 490) }, true)
  const word = (row: number, u: any, w: any) => texture(words, vec2(u.clamp(0.01, 0.99), w.clamp(0.03, 0.97).add(2 - row).div(3))).r as any
  const paintwork = () => {
    const band = attribute<'vec2'>('band', 'vec2') as any, h = band.x.add(brush.mul(0.0015)), side = band.y, shut = (d: any, w: number) => smoothstep(w, w * 0.45, d.abs())
    const strip = side.mul(smoothstep(-0.186, -0.182, h)).mul(smoothstep(-0.052, -0.056, h)), chip = smoothstep(0.5, 0.62, mx_noise_float(p.mul(vec3(30, 52, 30))).mul(1.1).sub(0.3).add(smoothstep(0.016, 0, h.add(0.18).abs()).mul(0.3)))
    // doors: the back one is cut round the wheel
    const wheel = vec2(p.x.add(1.3), p.y.sub(AXLE)).length().sub(ARCH + 0.045), door = wheel.min(p.x.add(1.12)), under = p.y.sub(0.3), ahead = float(0.8).sub(p.x).add(smoothstep(0.8, 0.3, p.y).mul(0.05)), post = p.x.add(0.192)
    const leaf = door.min(ahead).min(under), cap = p.x.add(1.72).abs().sub(0.055).max(p.y.sub(0.735).abs().sub(0.05)), low = smoothstep(-0.02, -0.03, h)
    const seam = side.mul(low).mul(shut(leaf, 0.0065).max(shut(post, 0.0065).mul(smoothstep(-0.004, 0, under))).max(shut(cap, 0.005).mul(0.7))), edge = side.mul(low).mul(shut(leaf.sub(0.009), 0.006).max(shut(post.sub(0.009), 0.006)))
    const lid = float(1).sub(side).mul(smoothstep(0.86, 0.9, p.y.add(p.x.abs().mul(0.05)))).mul(shut(p.z.abs().sub(0.63), 0.007)).mul(smoothstep(0.1, 0, band.x)).mul(smoothstep(0.98, 1.0, p.x).max(smoothstep(-1.42, -1.44, p.x)))
    const hollow = side.mul(smoothstep(1, 0.5, vec2(p.x.add(0.53).abs().sub(0.44).div(0.1), p.y.sub(0.778).div(0.032)).length())), sign = n.z.sign(), name = side.mul(word(2, p.x.add(0.62).div(0.52).mul(sign).add(0.5), p.y.sub(0.55).div(0.13).add(0.5))).mul(smoothstep(0.27, 0.26, p.x.add(0.62).abs())).mul(smoothstep(0.068, 0.062, p.y.sub(0.55).abs()))
    let c: any = mix(vertexColor().rgb, vec3(...new THREE.Color(CREAM).toArray()), strip.mul(chip.mul(-0.75).add(1)))
    c = mix(c, vec3(0.78, 0.66, 0.4), name.mul(blot.mul(0.25).add(0.82)))
    // hand-mixed tones: cooler and darker below, long strokes, rain that ran down, mud on the sills
    c = c.mul(blot.mul(0.34).add(1)).mul(brush.mul(0.13).add(1)).mul(mix(vec3(0.5, 0.56, 0.74), vec3(1.06, 1.03, 0.96), smoothstep(0.24, 0.82, p.y)))
    c = c.mul(mix(vec3(0.86, 0.98, 1.12), vec3(1.16, 1.03, 0.84), smoothstep(-0.35, 0.35, mx_noise_float(p.mul(vec3(1.7, 3.2, 2.6)).add(5)))))
    const ran = smoothstep(0.28, 0.6, mx_noise_float(vec3(p.x.mul(30), p.y.mul(2.6), p.z.mul(30)))).mul(smoothstep(0.95, 0.6, n.y.abs()))
    c = c.mul(ran.mul(0.24).add(1)); c = mix(c, vec3(0.13, 0.095, 0.075), smoothstep(0.5, 0.26, p.y.add(blot.mul(0.14))).mul(0.6))
    c = c.mul(edge.mul(0.3).add(1)).mul(hollow.mul(-0.4).add(1)); return mix(c, vec3(0.022, 0.018, 0.03), seam.max(lid).max(smoothstep(0.275, 0.265, p.y)).mul(0.88))
  }
  const sky = smoothstep(0.2, 1, n.y).mul(vec3(0.2, 0.13, 0.17)), coat = new THREE.MeshBasicNodeMaterial(), outside = lampLight([shop], vec3(0.36, 0.36, 0.47))
  coat.colorNode = (paintwork() as any).mul(outside.add(sky)).add(vec3(0.42, 0.27, 0.14).mul(shine).mul(blot.mul(0.6).add(0.7)))
  object.add(mesh(join(skin), coat, 0.005))
  const rest = lampMaterial(light), all = chromed(join(parts)); rest.side = THREE.DoubleSide; object.add(mesh(all, rest, 0.0035))

  // ---- lace over the backs of the seats, as every taxi had
  const lace = drawn(1024, 256, (x) => {
    x.fillStyle = '#f3ead6'; x.fillRect(0, 26, 1024, 204); for (const y of [26, 230]) for (let i = 0; i < 24; i++) { x.beginPath(); x.arc(21.3 + i * 42.67, y, 23, 0, 7); x.fill() }
    x.globalCompositeOperation = 'destination-out'; for (const y of [22, 234]) for (let i = 0; i < 24; i++) { x.beginPath(); x.arc(21.3 + i * 42.67, y, 8, 0, 7); x.fill() }
    for (const y of [56, 200]) for (let i = 0; i < 24; i++) for (let k = 0; k < 5; k++) { const a = k * 1.257 + i; x.beginPath(); x.arc(21.3 + i * 42.67 + 9 * Math.cos(a), y + 9 * Math.sin(a), 4.2, 0, 7); x.fill() }
    x.globalCompositeOperation = 'source-over'; x.strokeStyle = '#cdbb9a'; x.lineWidth = 3; for (const y of [80, 176]) { x.beginPath(); for (let i = 0; i <= 96; i++) x.lineTo(i * 10.67, y + 4 * Math.sin(i * 1.3)); x.stroke() }
  })
  const cover = (x: number, z: number, top: number, thick: number, wide: number) => {
    const N = 20, M = 24, g = new THREE.PlaneGeometry(1, 1, M, N), q = g.attributes.position!, t = thick / 2 + 0.02, drop = 0.17, len = 2 * drop + Math.PI * t, c = Math.cos(0.14), s = Math.sin(0.14)
    for (let i = 0; i < q.count; i++) { const l = (q.getY(i) + 0.5) * len, w = q.getX(i) * 2, a = THREE.MathUtils.clamp((l - drop) / t, 0, Math.PI), end = 1 - 0.3 * Math.abs(w) ** 8, X = t * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5 * end, Y = (l < drop ? l - drop : l > len - drop ? len - drop - l : t * Math.sin(a) ** 0.5) - 0.02 * Math.abs(w) ** 8 - t; q.setXYZ(i, x + X * c - (top + Y) * s, 0.7 + X * s + (top + Y) * c, z + w * wide / 2) }
    const u = g.attributes.uv!; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * wide / 1.3); g.computeVertexNormals(); return g
  }
  const laceM = picture(lace, light); laceM.side = THREE.DoubleSide; laceM.transparent = false
  object.add(new THREE.Mesh(join([cover(-1.09, 0, 0.328, 0.2, 1.27), ...SIDES.map((s) => cover(-0.04, s * 0.335, 0.36, 0.17, 0.58))]), laceM))
  // ---- number plates, without a number
  const plate = drawn(512, 256, (x) => { x.fillStyle = '#efe6cc'; x.fillRect(0, 0, 512, 256); x.strokeStyle = '#2f6b50'; x.lineWidth = 9; x.strokeRect(12, 12, 488, 232); x.fillStyle = '#2f6b50'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '400 56px Sign'; x.fillText('夜 中', 256, 62); x.font = '400 124px Sign'; x.fillText('よなか', 256, 162, 440); for (let i = 0; i < 26; i++) { x.fillStyle = '#4a382a2a'; x.beginPath(); x.arc(noise(i) * 512, 256 - noise(i + 7) ** 2 * 160, 4 + 16 * noise(i + 3), 0, 7); x.fill() } })
  object.add(new THREE.Mesh(join(([[1, 2.202, 0.385], [-1, -2.108, 0.6]] as const).map(([d, x, y]) => new THREE.PlaneGeometry(0.29, 0.145).rotateY(d * Math.PI / 2).translate(x, y, 0))), picture(plate, light)))

  // ---- what gives light: the lamp on the roof with its word, and the small one in the ceiling
  const lit = new THREE.MeshBasicNodeMaterial(), o = normalLocal as any, ends = smoothstep(0.45, 0.55, o.x.abs()), y = p.y.sub(1.578).div(0.15).add(0.5), ink = mix(word(1, p.x.add(0.28).div(0.62).mul(o.z.sign()).add(0.5), y), word(0, p.z.div(-0.46).mul(o.x.sign()).add(0.5), y), ends).mul(smoothstep(0.075, 0.07, p.y.sub(1.578).abs()))
  lit.colorNode = mix(mix(vec3(0.95, 0.58, 0.22), vec3(1.25, 0.9, 0.46), smoothstep(1.5, 1.6, p.y)).mul(brush.mul(0.08).add(1)), vec3(0.22, 0.03, 0.03), ink.mul(smoothstep(1.51, 1.52, p.y)))
  object.add(mesh(join([pillow('#ffffff', [0.18, 0.165, 0.46], [-0.28, 1.575, 0], 0, 0.4), pillow('#ffffff', [0.12, 0.025, 0.12], [-0.42, 1.36, 0], 0, 0.7)]), lit, 0.004), mesh(chromed(pillow(CHROME, [0.2, 0.035, 0.5], [-0.28, 1.482, 0])), rest, 0.003))
  const halo = (w: number, h: number, at: V3, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow(vec3(1, 0.62, 0.26).mul(round()).mul(k))); m.position.set(...at); m.renderOrder = 4; object.add(m); return m }
  halo(1.9, 0.9, [-0.25, 1.12, 0.6], 0.16); halo(0.9, 0.5, [-0.28, 1.58, -0.1], 0.3)
  // its shadow on the road, and what the light does there on this side
  const shade = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), e = uv().sub(0.5).abs() as any; shade.colorNode = vec3(0.006, 0.005, 0.014); shade.opacityNode = smoothstep(0.5, 0.36, e.x).mul(smoothstep(0.5, 0.36, e.y)).mul(0.93)
  const under = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.94).rotateX(-Math.PI / 2).translate(0, 0.012, 0), shade); under.renderOrder = 1; object.add(under)
  const pool = halo(3.2, 1.3, [-0.2, 0.016, -1.25], 0.14); pool.rotation.x = -Math.PI / 2

  // ---- the glass: a little of the shop in it; and the egg on the dashboard, which whitens it from the front backwards
  const spread = uniform(0), cloud = mx_fractal_noise_float(p.mul(vec3(3.4, 5, 3.4)), 3) as any, slant = p.x.add(p.z.mul(0.8)).sub(p.y.mul(0.75)).add(blot.mul(0.03)), bar = (at: number, w: number) => smoothstep(w, w * 0.6, slant.sub(at).abs())
  const mirror = bar(-1.62, 0.05).add(bar(-1.5, 0.018)).add(bar(-0.62, 0.06)).add(bar(-0.49, 0.02)).add(bar(0.2, 0.06)).min(1).mul(smoothstep(0.92, 1.35, p.y)).mul(0.15), glance = float(1).sub(n.dot(v).abs()).pow(3).mul(0.4)
  const far = float(0.86).sub(p.x).add(p.y.sub(0.92).mul(0.8)), reach = spread.mul(3.3).sub(0.25).sub(far).add(cloud.mul(0.3)), fog = smoothstep(0, 0.32, reach), rim = smoothstep(0, 0.07, reach).mul(smoothstep(0.26, 0.1, reach))
  const thick = mix(float(0.8), float(0.2), smoothstep(0.94, 1.17, p.y.add(cloud.mul(0.1)))).add(smoothstep(-0.1, 0.7, p.x).mul(0.22)), ran = smoothstep(0.32, 0.5, mx_noise_float(vec3(p.x.mul(24), p.y.mul(1.6), p.z.mul(24)))).mul(smoothstep(1.2, 1.0, p.y)).mul(0.22)
  const white = fog.mul(thick).mul(float(1).sub(ran)).mul(cloud.mul(0.3).add(1)).add(rim.mul(0.16)).clamp(0, 0.9), clear = mirror.add(glance).add(0.035)
  const glass = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }); glass.colorNode = mix(mix(vec3(0.42, 0.5, 0.62), vec3(1.05, 0.76, 0.46), smoothstep(0.2, -0.6, p.z)), vec3(0.92, 0.8, 0.62).mul(cloud.mul(0.1).add(1)), white.div(white.add(clear))); glass.opacityNode = white.add(clear.mul(float(1).sub(white)))
  const pane = new THREE.Mesh(join(panes), glass); pane.renderOrder = 5; object.add(pane)
  const heat = steam({ width: 0.24, height: 0.34, density: 0.6, color: '#ffe2b0', light: float(0.75) }); heat.object.position.set(0.72, 0.95, -0.3); heat.object.visible = false; object.add(heat.object)
  let on = false, k = 0
  return { object, look: [-0.62, 1.1, -0.6], mode: (_n, instant, s) => { on = s.shown.includes('cab_steam'); if (instant) k = on ? 1 : 0; spread.value = k; heat.object.visible = on },
    update(dt, t) { if (on) heat.update(dt, t); if (k === (on ? 1 : 0)) return; k = on ? Math.min(1, k + dt / 2.4) : 0; spread.value = THREE.MathUtils.smoothstep(k, 0, 1) } }
}
