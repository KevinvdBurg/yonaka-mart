// Things out in the street that are built here and not in Blender: the plum tree in its tub, the red bench with the parasol, the hands of the
// station clock and the branches the last persimmons hang from.
import * as THREE from 'three/webgpu'
import { solid } from '../props'
import { join, noise, paint, turned, type Piece, type V3 } from './kit'
import { HOURS } from './shop'

const V = (...p: V3) => new THREE.Vector3(...p), mixed = new THREE.Color(), other = new THREE.Color()
const blend = (a: string, b: string, k: number) => mixed.set(a).lerp(other.set(b), Math.min(1, Math.max(0, k)))
/** A limb along these points, thick where it begins and thin where it ends. */
function limb(points: THREE.Vector3[], r0: number, r1: number, colour: (x: number, y: number, z: number, i: number) => THREE.Color, sides = 6) {
  const rings = Math.max(3, points.length * 3), curve = new THREE.CatmullRomCurve3(points), g = new THREE.TubeGeometry(curve, rings, 1, sides), p = g.attributes.position!, on = new THREE.Vector3(), q = new THREE.Vector3()
  for (let i = 0; i <= rings; i++) { curve.getPointAt(i / rings, on); const r = (r0 + (r1 - r0) * (i / rings)) * (1 + 0.12 * Math.sin(i * 2.3)); for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; q.fromBufferAttribute(p, k).sub(on).multiplyScalar(r).add(on); p.setXYZ(k, q.x, q.y, q.z) } }
  g.computeVertexNormals(); return paint(g, colour)
}
/** A sheet from u, v in 0..1. */
function cloth(nu: number, nv: number, at: (u: number, v: number) => V3, colour: (u: number, v: number) => THREE.Color, back = false) {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position!, uv = g.attributes.uv!, us: number[] = []
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(uv.getX(i), uv.getY(i)))
  if (back) { const x = g.index!; for (let i = 0; i < x.count; i += 3) { const a = x.getX(i); x.setX(i, x.getX(i + 1)); x.setX(i + 1, a) } }
  g.computeVertexNormals(); for (let i = 0; i < g.index!.count; i++) { const k = g.index!.getX(i); us.push(uv.getX(k), uv.getY(k)) }
  return paint(g, (_x, _y, _z, i) => colour(us[i * 2]!, us[i * 2 + 1]!))
}

/** An old plum in a tub: it forks and forks again, and flowers in loose groups on the thin wood only. */
export function plumTree(): THREE.Object3D {
  const g: THREE.BufferGeometry[] = []; let seed = 7; const R = (a: number, b: number) => a + (b - a) * noise(seed++)
  const wood = (x: number, y: number, z: number) => blend('#5d4038', '#8b685a', 0.5 + 0.35 * Math.sin(y * 41 + x * 30) + 0.2 * Math.sin(z * 70))
  const stave = (x: number, y: number, z: number) => blend('#7a4c2d', '#b07a46', 0.5 + 0.45 * Math.sin(Math.atan2(z, x) * 17) + 0.1 * Math.sin(y * 60))
  g.push(paint(new THREE.LatheGeometry([[0.0001, 0], [0.2, 0], [0.215, 0.012], [0.25, 0.3], [0.247, 0.312], [0.226, 0.312], [0.222, 0.25]].map(([x, y]) => new THREE.Vector2(x, y)), 34), stave))
  for (const y of [0.06, 0.225]) { const r = 0.206 + y * 0.125; g.push(turned('#b8904a', [[r, y], [r + 0.011, y + 0.004], [r + 0.011, y + 0.024], [r, y + 0.028]], [0, 0, 0], undefined, 34)) }
  // earth under moss: a low uneven hump, higher at the foot of the tree, with two stones
  g.push(paint(((): THREE.BufferGeometry => { const m = new THREE.CircleGeometry(0.226, 30).rotateX(-Math.PI / 2), fine = new THREE.RingGeometry(0.0001, 0.226, 30, 7).rotateX(-Math.PI / 2), p = fine.attributes.position!; m.dispose(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / 0.226; p.setY(i, 0.272 + 0.05 * (1 - r * r) + (r < 0.97 ? 0.012 * Math.sin(x * 46 + 1) * Math.sin(z * 39 + 2) : 0)) } fine.computeVertexNormals(); return fine })(), (x, y, z) => blend('#34502a', '#67803f', 0.5 + 0.5 * Math.sin(x * 55 + 2) * Math.sin(z * 48) + (y - 0.3) * 6)))
  for (const [x, z, r] of [[0.12, 0.07, 0.034], [0.085, 0.115, 0.022], [-0.13, 0.05, 0.026]] as const) g.push(paint(new THREE.IcosahedronGeometry(r, 1).scale(1.2, 0.7, 1).translate(x, 0.3, z), (_x, y) => blend('#3f474f', '#6d7678', (y - 0.28) * 18)))
  const petal = (at: THREE.Vector3, out: THREE.Vector3, r: number, open: number) => {
    const s = new THREE.Vector3().crossVectors(out, Math.abs(out.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), t = new THREE.Vector3().crossVectors(s, out), m = new THREE.Matrix4(), pale = R(0, 1), turn = R(0, 6)
    for (let k = 0; k < 5; k++) { const a = turn + (k * Math.PI * 2) / 5, d = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(t, Math.sin(a)), face = out.clone().addScaledVector(d, -0.55 * open).normalize(), w = new THREE.Vector3().crossVectors(face, d).normalize(), l = new THREE.Vector3().crossVectors(w, face)
      const c = at.clone().addScaledVector(d, r * 0.62).addScaledVector(out, r * 0.2 * open); m.makeBasis(w.multiplyScalar(-r * 0.5), l.multiplyScalar(r * 0.56), face.multiplyScalar(r * 0.12)).setPosition(c)
      g.push(paint(new THREE.SphereGeometry(1, 6, 4).applyMatrix4(m), (x, y, z) => blend('#e2869d', '#fbdde2', V(x, y, z).distanceTo(at) / r * 0.7 + pale * 0.3))) }
    g.push(paint(new THREE.IcosahedronGeometry(r * 0.24, 0).translate(...at.clone().addScaledVector(out, r * 0.2).toArray()), '#e8bf4e'))
  }
  const bud = (at: THREE.Vector3, out: THREE.Vector3) => { g.push(paint(new THREE.SphereGeometry(0.0095, 6, 5).scale(1, 1.25, 1).translate(...at.clone().addScaledVector(out, 0.01).toArray()), '#b83a58')) }
  const around = (dir: THREE.Vector3) => { const o = V(R(-1, 1), R(-0.3, 1), R(-1, 1)); return o.addScaledVector(dir, -o.dot(dir) * 0.8).normalize() }
  function grow(from: THREE.Vector3, dir: THREE.Vector3, long: number, r: number, depth: number) {
    const pts = [from.clone()], d = dir.clone(); for (let i = 0; i < 3; i++) { d.add(V(R(-0.45, 0.45), depth ? R(0, 0.3) : R(-0.05, 0.25), R(-0.45, 0.45))).normalize(); pts.push(pts[pts.length - 1]!.clone().addScaledVector(d, long / 3)) }
    const last = depth === 3; g.push(limb(pts, r, last ? 0.0035 : r * 0.62, wood, depth < 2 ? 9 : 5))
    if (depth >= 2) for (let c = 0; c < (last ? 2 : 1); c++) { // two or three together, then bare wood again
      const i = 1 + Math.floor(R(0, 2)), mid = pts[i]!.clone().lerp(pts[i + 1] ?? pts[i]!, R(0.1, 0.9)), n = 1 + Math.floor(R(0.4, 2.9))
      for (let k = 0; k < n; k++) { const o = around(d), at = mid.clone().addScaledVector(d, (k - 1) * 0.022).addScaledVector(o, 0.012); if (R(0, 1) < 0.24) bud(at, o); else petal(at, o, R(0.021, 0.029), R(0.4, 1)) } }
    if (last) { bud(pts[3]!, d); return }
    const end = pts[3]!, a0 = R(0, 6.28), forks = depth === 0 ? 3 : 2
    for (let k = 0; k < forks; k++) { const a = a0 + (k * Math.PI * 2) / forks + R(-0.4, 0.4), wide = depth === 0 ? 0.95 : 0.75, n = d.clone().add(V(Math.cos(a) * wide, 0.1, Math.sin(a) * wide)).normalize(); grow(end, n, long * R(0.66, 0.86), r * 0.6, depth + 1) }
    if (depth) { const a = R(0, 6.28); grow(pts[1]!, d.clone().multiplyScalar(0.4).add(V(Math.cos(a), 0.35, Math.sin(a))).normalize(), long * 0.5, r * 0.4, 3) }
  }
  grow(V(0.02, 0.27, 0), V(0.2, 1, 0.06).normalize(), 0.56, 0.05, 0)
  return solid(join(g), 0.0022)
}

/** The tea house way: red felt with folds over the old bench, and a paper parasol that stands on the pavement in front of it, clear of the shutter. Origin on the ground, in the middle of the bench; the street lies towards -z. */
export function benchAndParasol(): THREE.Object3D {
  const g: THREE.BufferGeometry[] = [], X = 0.8, Z = 0.33, top = 0.562, soft = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k) }
  const felt = (u: number, v: number) => blend('#a82a22', '#cc4638', 0.5 + 0.4 * Math.sin(u * 61) * Math.sin(v * 23 + u * 9))
  g.push(cloth(26, 12, (u, v) => { const x = (u - 0.5) * 2 * X, z = (0.5 - v) * 2 * Z, e = Math.min(X - Math.abs(x), Z - Math.abs(z)); return [x, top - 0.012 * (1 - soft(0, 0.05, e)) + 0.004 * Math.sin(x * 9 + z * 14) * soft(0, 0.12, e), z] }, felt))
  // what hangs down: gathered at the corners, in long folds that open towards the hem
  const round = 0.05, sides: [V3, V3][] = [[[-X, 0, -Z], [X, 0, -Z]], [[X, 0, -Z], [X, 0, Z]], [[X, 0, Z], [-X, 0, Z]], [[-X, 0, Z], [-X, 0, -Z]]], all = 4 * (X + Z); let run = 0
  for (const [a, b] of sides) { const long = Math.hypot(b[0] - a[0], b[2] - a[2]), tx = (b[0] - a[0]) / long, tz = (b[2] - a[2]) / long, start = run, back = tz === 0 && a[2] > 0; run += long
    const hang = (u: number, v: number): V3 => { const s = ((start + u * long) / all) * Math.PI * 2, d = 1 - v, fold = 0.5 + 0.5 * Math.sin(s * 19 + 1.4 * Math.sin(s * 3)), corner = Math.min(u, 1 - u) * long, o = d * (back ? 0.004 : 0.05 * fold + 0.006) + 0.012 * d * (1 - soft(0, round * 2, corner)); const e = o * (soft(0.94, 1, u) - soft(0.06, 0, u)), h = 0.25 + 0.022 * Math.sin(s * 5) - 0.02 * fold; return [a[0] + tx * (u * long + e) + tz * o, top - 0.012 - d * h, a[2] + tz * (u * long + e) - tx * o] /* the corners close */ }
    const hue = (u: number, v: number) => { const s = ((start + u * long) / all) * Math.PI * 2, fold = 0.5 + 0.5 * Math.sin(s * 19 + 1.4 * Math.sin(s * 3)); return v < 0.13 ? blend('#d8c08e', '#f3e6c4', fold) : blend('#5c1418', '#d2503e', 1 - Math.min(1, (1 - v) * 1.6) * (1 - fold) * 0.95) }
    g.push(cloth(Math.round(long * 60), 8, hang, hue, true), cloth(Math.round(long * 60), 8, hang, () => blend('#5a1618', '#5a1618', 0))) }
  // two cups on a tray
  g.push(turned('#2a2226', [[0, 0], [0.13, 0], [0.142, 0.014], [0.133, 0.02], [0.128, 0.008], [0, 0.008]], [0.3, top + 0.001, 0.02], undefined, 28))
  for (const [x, c] of [[0.255, '#f0dfbe'], [0.35, '#8ab0a8']] as const) g.push(turned(c, [[0, 0], [0.022, 0], [0.033, 0.02], [0.036, 0.06], [0.031, 0.06], [0.027, 0.025], [0, 0.025]], [x, top + 0.009, 0.02], undefined, 18))
  // the parasol
  const px = -1.02, pz = -0.62, H = 2.24, R = 0.86, lean = new THREE.Matrix4().makeTranslation(px, 0, pz).multiply(new THREE.Matrix4().makeRotationX(-0.05)), p: THREE.BufferGeometry[] = []
  p.push(turned('#4a4448', [[0, 0], [0.17, 0], [0.18, 0.02], [0.165, 0.07], [0.055, 0.095], [0.045, 0.19], [0, 0.19]], [0, 0, 0], undefined, 26), paint(new THREE.CylinderGeometry(0.018, 0.022, H - 0.1, 10, 8).translate(0, H / 2, 0), (_x, y) => blend('#8a5a34', '#c09058', 0.5 + 0.5 * Math.sin(y * 21))))
  for (const y of [0.62, 1.05, 1.5]) p.push(turned('#6e452a', [[0.021, 0], [0.026, 0.006], [0.021, 0.012]], [0, y, 0], undefined, 10))
  const dome = (u: number, v: number, under = 0): V3 => { const a = u * Math.PI * 2, r = 0.02 + v * R, rib = Math.abs(Math.sin(a * 12)); return [Math.cos(a) * r, H - 0.35 * v ** 1.3 - 0.016 * v * rib - under, Math.sin(a) * r] }
  const paper = (u: number, v: number) => (v > 0.6 && v < 0.76 ? blend('#e4cfa4', '#f7ead0', noise(Math.floor(u * 24))) : v > 0.965 ? blend('#3a2226', '#3a2226', 0) : blend('#a82620', '#cb3f30', 0.35 + 0.4 * noise(Math.floor(u * 24) + 5) + 0.25 * Math.sin(v * 30)))
  p.push(cloth(96, 14, (u, v) => dome(u, v), paper, true), cloth(96, 14, (u, v) => dome(u, v, 0.006), (u, v) => paper(u, v).multiplyScalar(0.8)))
  const wood = () => blend('#b98a50', '#b98a50', 0)
  for (let k = 0; k < 24; k++) { const u = k / 24; p.push(limb([V(...dome(u, 0.04, 0.012)), V(...dome(u, 0.5, 0.014)), V(...dome(u, 0.985, 0.012))], 0.0055, 0.0045, wood, 4)); const a = u * Math.PI * 2; p.push(limb([V(Math.cos(a) * 0.03, H - 0.42, Math.sin(a) * 0.03), V(...dome(u, 0.27, 0.13)), V(...dome(u, 0.5, 0.016))], 0.004, 0.004, wood, 4)) }
  p.push(turned('#3a2c30', [[0.022, 0], [0.036, 0.004], [0.036, 0.05], [0.022, 0.055]], [0, H - 0.45, 0], undefined, 14), turned('#2a2024', [[0, 0], [0.05, 0], [0.055, 0.03], [0.03, 0.07], [0, 0.075]], [0, H - 0.015, 0], undefined, 18))
  for (const part of p) part.applyMatrix4(lean); g.push(...p)
  return solid(join(g), 0.0022)
}

/** The hands of the clock at the stop, on both its faces, at the hour of the scene. */
export function stationHands(): Piece {
  const object = new THREE.Group(), long: THREE.Object3D[] = [], short: THREE.Object3D[] = []; object.position.set(1.05, 1.98, 1.02); object.rotation.y = (-48 * Math.PI) / 180
  const hand = (l: number, w: number, z: number) => { const s = new THREE.Shape([new THREE.Vector2(-w, -l * 0.2), new THREE.Vector2(w, -l * 0.2), new THREE.Vector2(w * 0.55, l), new THREE.Vector2(-w * 0.55, l)]); return solid(paint(new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: false }).translate(0, 0, z), '#1d1a26', 0), 0) }
  for (const side of [0, Math.PI]) { const face = new THREE.Group(), h = hand(0.115, 0.0125, 0.071), m = hand(0.175, 0.0085, 0.076); face.rotation.y = side; face.add(h, m, solid(turned('#c79a45', [[0, 0], [0.018, 0], [0.012, 0.008], [0, 0.009]], [0, 0, 0.079], [Math.PI / 2, 0, 0], 12), 0)); object.add(face); short.push(h); long.push(m) }
  let now = 18, goal = 18
  return { object, look: [1.05, 1.98, 1.02], mode(_n, instant, s) { goal = HOURS[s.phase] ?? 21; if (goal < now || instant) now = goal }, update(dt) { now += (goal - now) * (1 - Math.exp(-dt * 0.6)); for (const h of short) h.rotation.z = -(now / 12) * Math.PI * 2; for (const m of long) m.rotation.z = -now * Math.PI * 2 } }
}

/** Where the persimmons of game_lanes hang (tools/blender/scenes/game_lanes.py, "fr"), measured in the model. Street coordinates. */
const FRUIT: V3[] = [[14.99, 3.2, 9.44], [15, 2.89, 7.45], [15.5, 2.92, 8.2], [13.77, 2.99, 9.08], [14.39, 2.81, 9.09], [14.47, 2.65, 7.91], [15.09, 3.01, 8.7], [14.62, 3.03, 8.93], [15.45, 3.06, 7.86], [14.07, 2.9, 9.31], [13.93, 2.81, 8.7], [13.55, 3.11, 9.17], [15.08, 2.9, 9.19], [15.09, 3.26, 8.18], [13.99, 2.72, 7.92], [14.02, 2.55, 8.71], [13.4, 2.56, 8.15], [13.91, 2.54, 8.22], [14.84, 3.16, 9.11], [15.8, 2.53, 8.22], [13.05, 2.51, 8.58], [14.45, 2.74, 7.27], [15.93, 2.97, 8.54], [14.09, 3.27, 7.28], [13.26, 2.65, 7.78], [13.53, 3.08, 8.47]]
/** They hung in the air above the wall. Now every one of them has its twig, and the twigs grow out of the tree. */
export function persimmonBranches(): Piece {
  const foot = V(14.55, 2.45, 8.38), g: THREE.BufferGeometry[] = [], tree: { at: THREE.Vector3; r: number }[] = [{ at: foot, r: 0.034 }], far = (p: THREE.Vector3) => Math.hypot(p.x - foot.x, p.z - foot.z)
  const bark = (x: number, y: number, z: number) => blend('#3d2f30', '#6f5648', 0.5 + 0.5 * Math.sin(x * 40 + y * 60 + z * 30))
  const tips = FRUIT.map(([x, y, z]) => V(x, y + 0.115, z)).sort((a, b) => far(a) - far(b))
  for (const [i, tip] of tips.entries()) {
    let best = tree[0]!, d = Infinity; for (const n of tree) { const k = n.at.distanceTo(tip) + (far(n.at) > far(tip) ? 1 : 0) + (n.r < 0.007 ? 0.25 : 0); if (k < d) { d = k; best = n } }
    const a = best.at, l = a.distanceTo(tip), up = V(0, 0.16 * l, 0), side = V(noise(i) - 0.5, 0, noise(i + 40) - 0.5).multiplyScalar(0.28 * l), p1 = a.clone().lerp(tip, 0.35).add(side).add(up), p2 = a.clone().lerp(tip, 0.72).addScaledVector(side, 0.5).add(up), r0 = Math.max(0.0075, Math.min(best.r * 0.8, 0.012 + l * 0.02))
    g.push(limb([a, p1, p2, tip], r0, 0.005, bark, 5)); tree.push({ at: p1, r: r0 * 0.8 }, { at: p2, r: r0 * 0.6 })
  }
  return { object: solid(join(g), 0.002), look: [...foot.toArray()] as V3 }
}
