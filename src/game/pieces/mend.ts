// Closes what a painted model left open, in the paint of the model itself: a new face borrows the baked picture of a spot near by,
// so plaster stays plaster under the same lamps. Nothing here has a texture of its own.
import * as THREE from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { mix, mx_noise_float, smoothstep, vec3 } from 'three/tsl'
import { positionPlace, worldToStreet } from '../../engine/frame'
import type { LightMix } from '../../engine/painted'
import type { V3 } from './kit'

/** What has the same paint becomes one draw. */
export function joined(g: THREE.Group) {
  const by = new Map<THREE.Material, THREE.Mesh[]>(); for (const o of g.children as THREE.Mesh[]) by.set(o.material as THREE.Material, [...(by.get(o.material as THREE.Material) ?? []), o])
  for (const [m, list] of by) { if (list.length < 2) continue; const all = mergeGeometries(list.map((o) => { o.updateMatrix(); const k = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), out = new THREE.BufferGeometry(); for (const a of ['position', 'uv', 'normal']) out.setAttribute(a, k.attributes[a]!); return out.applyMatrix4(o.matrix) })); if (!all) continue; g.remove(...list); g.add(new THREE.Mesh(all, m)) }
  return g
}

type Baked = { mesh: THREE.Mesh } | undefined
/** Corners of a new face, seen from its front against the clock, and the spot in the model each corner is painted like. */
export type Face = { at: V3[]; like: V3[] }

/** One painted mesh with its points told in the coordinates of a place. */
export function cloth(mesh: THREE.Mesh, to: THREE.Matrix4) {
  const g = mesh.geometry, p = g.attributes.position!, u = g.attributes.uv!, index = g.index!, m = new THREE.Matrix4().multiplyMatrices(to, mesh.matrixWorld), v = new THREE.Vector3(), at = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(at, i * 3)
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3(), w = new THREE.Vector3()
  /** Where these spots lie in the picture. */
  function find(spots: V3[]) {
    const best = spots.map(() => ({ d: 0.09, u: 0, v: 0, found: false }))
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2)
      for (let k = 0; k < spots.length; k++) {
        const s = spots[k]!; let near = true
        for (let j = 0; j < 3 && near; j++) { const x = at[a * 3 + j]!, y = at[b * 3 + j]!, z = at[c * 3 + j]!; near = s[j]! > Math.min(x, y, z) - 0.09 && s[j]! < Math.max(x, y, z) + 0.09 }
        if (!near) continue
        A.fromArray(at, a * 3); B.fromArray(at, b * 3); C.fromArray(at, c * 3); q.set(...s); n.subVectors(B, A).cross(w.subVectors(C, A)).normalize()
        const d = Math.abs(w.subVectors(q, A).dot(n)); if (d >= best[k]!.d || !THREE.Triangle.getBarycoord(q, A, B, C, w) || Math.min(w.x, w.y, w.z) < -0.01) continue
        best[k] = { d, found: true, u: u.getX(a) * w.x + u.getX(b) * w.y + u.getX(c) * w.z, v: u.getY(a) * w.x + u.getY(b) * w.y + u.getY(c) * w.z }
      }
    }
    best.forEach((b, k) => { if (!b.found) console.warn('mend: nothing painted at', spots[k]!.join(', ')) })
    return best
  }
  /** New faces, as one mesh with the paint of this one. */
  function faces(list: Face[]) {
    const uvs = find(list.flatMap((f) => f.like)), pos: number[] = [], uv: number[] = []; let k = 0
    for (const f of list) { for (let i = 1; i + 1 < f.at.length; i++) for (const j of [0, i, i + 1]) { pos.push(...f.at[j]!); uv.push(uvs[k + j]!.u, uvs[k + j]!.v) } k += f.like.length }
    return made(pos, uv)
  }
  /** A copy of the part of this mesh for which `keep` says so (asked for the three corners), moved by `move`. `flip`: it is mirrored. */
  function copy(keep: (x: number, y: number, z: number) => boolean, move: (p: THREE.Vector3) => void, flip = false) {
    const pos: number[] = [], uv: number[] = []
    for (let i = 0; i < index.count; i += 3) {
      const t = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]; if (!t.every((j) => keep(at[j * 3]!, at[j * 3 + 1]!, at[j * 3 + 2]!))) continue
      for (const j of flip ? t.reverse() : t) { move(q.fromArray(at, j * 3)); pos.push(q.x, q.y, q.z); uv.push(u.getX(j), u.getY(j)) }
    }
    return made(pos, uv)
  }
  /** The whole things out of this mesh that lie wholly in the box: which points and which triangles. */
  function lumps(lo: V3, hi: V3) {
    const inside = (i: number, m = 0) => [0, 1, 2].every((k) => at[i * 3 + k]! > lo[k]! - m && at[i * 3 + k]! < hi[k]! + m), root = new Map<string, string>(), key = (i: number) => [0, 1, 2].map((k) => Math.round(at[i * 3 + k]! * 1500)).join()
    const top = (k: string): string => { let r = k; while (root.get(r) !== r) r = root.get(r)!; root.set(k, r); return r }, tris: number[][] = [], out = new Set<string>()
    for (let i = 0; i < index.count; i += 3) { const t = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]; if (!t.some((j) => inside(j, 0.02))) continue; tris.push(t); const ks = t.map(key); for (const k of ks) if (!root.has(k)) root.set(k, k); root.set(top(ks[1]!), top(ks[0]!)); root.set(top(ks[2]!), top(ks[0]!)) }
    for (const t of tris) if (!t.every((j) => inside(j))) out.add(top(key(t[0]!)))
    const all = new Map<string, { ids: Set<number>; lo: V3; hi: V3; tris: number; list: number[][] }>()
    for (const t of tris) { const r = top(key(t[0]!)); if (out.has(r)) continue; let l = all.get(r); if (!l) all.set(r, (l = { ids: new Set(), lo: [9e9, 9e9, 9e9], hi: [-9e9, -9e9, -9e9], tris: 0, list: [] })); l.tris++; l.list.push(t); for (const j of t) { l.ids.add(j); for (let k = 0; k < 3; k++) { l.lo[k] = Math.min(l.lo[k]!, at[j * 3 + k]!); l.hi[k] = Math.max(l.hi[k]!, at[j * 3 + k]!) } } }
    return [...all.values()]
  }
  type Lump = ReturnType<typeof lumps>[number]
  /** Copies of them. */
  function things(lo: V3, hi: V3, move: (p: THREE.Vector3) => void) { return new THREE.Mesh(shape(lumps(lo, hi).flatMap((l) => l.list), move), mesh.material) }
  const lump = (l: Lump, move: (p: THREE.Vector3) => void) => shape(l.list, move)
  function shape(list: number[][], move: (p: THREE.Vector3) => void) {
    const pos: number[] = [], uv: number[] = []
    for (const t of list) for (const j of t) { move(q.fromArray(at, j * 3)); pos.push(q.x, q.y, q.z); uv.push(u.getX(j), u.getY(j)) }
    return made(pos, uv).geometry
  }
  function made(pos: number[], uv: number[]) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals()
    return new THREE.Mesh(g, mesh.material)
  }
  const point = (i: number, v: THREE.Vector3) => v.fromArray(at, i * 3)
  return { faces, copy, things, lumps, lump, shape, point }
}
/** The six sides of a beam from `lo` to `hi`, all painted like one strip of the model: four corners, the first two along the length. */
export function beam(lo: V3, hi: V3, like: [V3, V3, V3, V3]): Face[] {
  const size = [0, 1, 2].map((k) => hi[k]! - lo[k]!), long = size.indexOf(Math.max(...size)), out: Face[] = []
  for (let k = 0; k < 3; k++) for (const side of [0, 1]) {
    const [a, b] = [(k + 1) % 3, (k + 2) % 3] as [number, number], c = (s: number, t: number) => { const p: V3 = [0, 0, 0]; p[k] = side ? hi[k]! : lo[k]!; p[a] = s ? hi[a]! : lo[a]!; p[b] = t ? hi[b]! : lo[b]!; return p }
    const at = [c(0, 0), c(1, 0), c(1, 1), c(0, 1)]; if (!side) at.reverse()
    out.push({ at, like: at.map((p) => { const l = k === long ? 0 : p[long] === hi[long] ? 1 : 0, w = p[long === a ? b : a] === hi[long === a ? b : a] ? 1 : 0; return like[w ? 3 - l : l]! }) })
  }
  return out
}

/** The leaning house from behind, as one sees it from the shrine steps (notes 33, 34 and 40). Street coordinates. */
export function houseBack(tower: Baked, lights: LightMix, power: unknown) {
  const g = new THREE.Group(); g.name = 'house back'; if (!tower) return g
  const t = cloth(tower.mesh, new THREE.Matrix4())
  // the roof over the stairwell had one slope and stood open behind its ridge, over torn tiles: it gets its other slope, down to the roof of the bedroom
  const RIDGE = -4.42, down = 0.62
  g.add(t.copy((x, y, z) => x > -1.15 && x < 3.98 && z < RIDGE + 0.03 && z > -6.5 && Math.abs(y - (6.88 + 0.44 * (z - RIDGE))) < 0.19, (p) => { const s = Math.max(0, RIDGE - p.z); p.z = RIDGE + s * down; p.y += s * 0.44 - s * down * 0.62 }, true))
  const plaster = (p: V3): V3 => [-1.72, 4.3 + (p[1] - 5.4) * 0.66, p[2] + 2.05], gable: V3[] = [[0, 5.4, RIDGE], [0, 5.9, -3.12], [0, 6.1, -3.12], [0, 6.84, RIDGE], [0, 6.09, -6.08], [0, 5.93, -6.08], [0, 5.93, RIDGE]]
  const west = gable.map(([, y, z]): V3 => [-0.755, y, z]), east = gable.slice(0, 4).map(([, y, z]): V3 => [3.9, y, z])
  const sides = [west.slice(0, 4), [west[6]!, west[3]!, west[4]!, west[5]!], [...east].reverse()]
  g.add(t.faces(sides.map((at) => ({ at, like: at.map(plaster) }))))
  // between the top of the shop's back wall and its roof one looked down into the rooms: a board lies over it
  const wood: [V3, V3, V3, V3] = [[-4.3, 3.09, -4.73], [-1.9, 3.09, -4.73], [-1.9, 3.15, -4.73], [-4.3, 3.15, -4.73]]
  g.add(t.faces(beam([-4.66, 3.24, -4.67], [-1.66, 3.32, -4.4], wood)))
  // and the round window over the stairs gets its glass, with the lamp of the stairs behind it. Its back is not drawn: from the stairs the view stays free
  const m = new THREE.MeshBasicNodeMaterial(), p = positionPlace, blot = mx_noise_float(p.mul(vec3(4, 4, 1))).add(mx_noise_float(p.mul(11)).mul(0.4)), low = smoothstep(4.4, 5.3, p.y)
  m.colorNode = mix(vec3(0.42, 0.14, 0.03), vec3(1.25, 0.62, 0.17), smoothstep(-0.55, 0.5, blot.add(low.mul(0.5)).sub(0.15))).mul(lights.warm).mul((power as typeof low).mul(0.9).add(0.1))
  const pane = new THREE.Mesh(new THREE.CircleGeometry(0.43, 28), m); pane.rotation.y = Math.PI; pane.position.set(0.35, 4.9, -5.93); g.add(pane)
  const bars: Face[] = [], strip = (x0: number, y0: number, x1: number, y1: number) => bars.push({ at: [[x1, y0, -5.955], [x0, y0, -5.955], [x0, y1, -5.955], [x1, y1, -5.955]], like: x1 - x0 > y1 - y0 ? [wood[1], wood[0], wood[3], wood[2]] : [wood[0], wood[3], wood[2], wood[1]] })
  for (const x of [0.21, 0.49]) strip(x - 0.014, 4.9 - 0.4, x + 0.014, 4.9 + 0.4); strip(-0.07, 4.886, 0.77, 4.914); g.add(t.faces(bars))
  return joined(g)
}

const boxed = (p: any, lo: V3, hi: V3) => p.x.greaterThan(lo[0]).and(p.x.lessThan(hi[0])).and(p.y.greaterThan(lo[1])).and(p.y.lessThan(hi[1])).and(p.z.greaterThan(lo[2])).and(p.z.lessThan(hi[2]))
/** Where the asphalt breaks off before the persimmon wall it did not reach the path, and one saw under the ground (note 13): two rows of paving lie across it. Street coordinates. */
export function laneEdge(props: Baked) {
  const g = new THREE.Group(); g.name = 'lane edge'; if (!props) return g
  const t = cloth(props.mesh, new THREE.Matrix4())
  // the same stones as in front of the houses opposite, turned a quarter
  g.add(t.things([-6.1, -0.2, 12.3], [-1.9, 0.12, 13.36], (p) => p.set(10.42 + (p.z - 12.35) * 0.86, p.y * 0.9 - 0.045, 6.55 - (p.x + 1.95) * 0.9)))
  return joined(g)
}
/** The fox on the shop side stood with half its foot on the steps and its back in the drainpipe (note 39): it moves onto a flat stone of its own beside them. */
export function foxAside(steps: THREE.Mesh) {
  const g = new THREE.Group(); g.name = 'fox aside'; const lo: V3 = [-5.02, -0.4, 1.02], hi: V3 = [-4.42, 1.5, 1.74], t = cloth(steps, worldToStreet), dx = foxBox[0] + 0.22 + 4.72, dz = foxBox[1] + 0.22 - 1.38
  g.add(t.things(lo, hi, (p) => { p.x += dx; p.z += dz; p.y += 0.06 }))
  const m = steps.material as THREE.MeshBasicNodeMaterial, stays = boxed(positionPlace, [lo[0], 0.0, lo[2]], hi).not(); m.maskNode = m.maskNode ? (m.maskNode as any).and(stays) : stays
  return g
}
/** What the fox and its stone cover. */
export const foxBox: [number, number, number, number] = [-5.17, 1.5, -4.73, 1.94]

/** Two rooms of the tower that show from where one can stand. In tower coordinates. */
export function roomMend(id: string, mesh: THREE.Mesh | undefined) {
  const g = new THREE.Group(); g.name = 'mend ' + id; if (!mesh || (id !== 'weaving' && id !== 'workshop')) return g
  mesh.updateWorldMatrix(true, false); const t = cloth(mesh, new THREE.Matrix4())
  if (id === 'workshop') { // the ceiling boards of the gallery end a finger before the wall, and the sky stood in the crack (note 15)
    g.add(t.faces(beam([5.36, 3.7, -1.43], [6.29, 3.84, -1.35], [[5.6, 3.81, -0.24], [6.2, 3.81, -0.24], [6.2, 3.81, -0.17], [5.6, 3.81, -0.17]]))); return g
  }
  // the loom room had walls for whoever stands in it and none for whoever looks down on it from the star room (note 14): the same walls from outside, in the shade of their own eaves
  const X = 1.4, Z = 3.4, L = 1.4, R = 4.5, B = 6.62, T = 8.98, plaster = ([x, y]: V3): V3 => [1.45, 6.95 + (y - B) * 0.51, 2.25 + (x - L) * 0.28] // the bare wall beside the door has the paint for it
  const wall = (...at: V3[]): Face => ({ at, like: at.map(plaster) }), south = (x0: number, y0: number, x1: number, y1: number) => wall([x0, y0, Z], [x1, y0, Z], [x1, y1, Z], [x0, y1, Z])
  const walls: Face[] = [south(L, B, 2.2, T), south(4.1, B, R, T), south(2.2, B, 4.1, 7.26), south(2.2, 8.74, 4.1, T), wall([L, T, Z], [R, T, Z], [2.95, 9.98, Z]),
    { at: [[X, B, 1.43], [X, B, Z], [X, T, Z], [X, T, 1.43]], like: [[1.45, 6.95, 2.25], [1.45, 6.95, 3.1], [1.45, 8.65, 3.1], [1.45, 8.65, 2.25]] }]
  const wood: [V3, V3, V3, V3] = [[1.45, 7.9, 1.75], [1.45, 6.95, 1.75], [1.45, 6.95, 1.88], [1.45, 7.9, 1.88]]
  for (const [lo, hi] of [[[1.35, 6.5, 3.34], [1.5, 9.0, 3.47]], [[4.4, 6.5, 3.34], [4.55, 9.0, 3.47]], [[1.35, 8.84, 3.36], [4.55, 8.96, 3.46]], [[1.35, 6.5, 3.36], [4.55, 6.64, 3.46]], [[1.34, 8.76, 1.43], [1.44, 8.88, 3.4]]] as [V3, V3][]) walls.push(...beam(lo, hi, wood))
  const out = t.faces(walls), m = new THREE.MeshBasicNodeMaterial(); m.colorNode = ((mesh.material as THREE.MeshBasicNodeMaterial).colorNode as any).mul(vec3(0.5, 0.52, 0.56)); out.material = m; g.add(out)
  return joined(g)
}
