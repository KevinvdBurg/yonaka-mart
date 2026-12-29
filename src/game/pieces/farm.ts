// The land beyond the platform (note 11) was a bare green floor with five trees. Now a path runs from the platform to a farm with one
// window lit, past a kitchen garden in rows, a paddy in winter stubble and a fence. Everything is a copy of something that already
// stands on the slope behind the town or at the station, so it has that paint and its light. Street coordinates.
import * as THREE from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { frames } from '../../engine/frame'
import { noise, type V3 } from './kit'
import { cloth } from './mend'
import { FIELDS } from './paddies'

const LAND = -0.7
/** The field on the slope that is copied: middle, half its width and depth, turn; ten rows, every other one bare earth. */
const FROM = { x: -15, z: 46, w: 11, d: 8, turn: (5 * Math.PI) / 180, rows: 10 }
const inRow = (x: number, z: number) => { const c = Math.cos(FROM.turn), s = Math.sin(FROM.turn), a = x - FROM.x, b = z - FROM.z; return [a * c + b * s, -a * s + b * c] as const }
const PATH = new THREE.CatmullRomCurve3([[33.9, 7.4], [35.2, 5.6], [37.1, 3.3], [38.1, 0.4], [38.3, -3.4], [39.0, -7], [41.4, -9.2], [43.3, -10]].map(([x, z]) => new THREE.Vector3(x, 0, z)))
type Plot = { x: number; z: number; w: number; d: number; turn: number }
const PADDY: Plot = { x: 42.9, z: 5.3, w: 7.2, d: 4.5, turn: -0.12 }, GARDEN: Plot = { x: 44.6, z: -4.4, w: 8.6, d: 6, turn: 0.09 }
const inPlot = (p: Plot, u: number, v: number) => { const c = Math.cos(p.turn), s = Math.sin(p.turn); return [p.x + u * c - v * s, p.z + u * s + v * c] as const }

/** Path, garden, bare paddy and house, out of the mesh `far` of the street. For its root, before that is hung up. */
export function farm(far: THREE.Mesh) {
  const g = new THREE.Group(), c = cloth(far, new THREE.Matrix4()), all: THREE.BufferGeometry[] = [], q = new THREE.Vector3(); g.name = 'farm'
  const field = c.lumps([-21.5, 0, 41], [-8.5, 12, 51])[0], deep = FROM.d / FROM.rows
  if (!field) { console.warn('farm: no field on the slope'); return g }
  /** One bare row, laid out anew: `lay` gets how far along it (0 to 1) and how far across (0 to 1). Its ends and its edges are dark, for there it goes into the ground: the ends stay out, the edges get their paint from nearer the middle. */
  const strip = (row: number, lay: (t: number, s: number) => V3) => {
    const half = FROM.w * 0.375, across = (p: THREE.Vector3) => (inRow(p.x, p.z)[1] + FROM.d / 2) / deep - row, mid: boolean[] = []
    const list = field.list.filter((t) => t.every((j) => { c.point(j, q); const s = across(q); return s > -0.03 && s < 1.03 && Math.abs(inRow(q.x, q.z)[0]) < half + 0.05 }))
    const part = c.shape(list, (p) => { const s = THREE.MathUtils.clamp(across(p), 0, 1), t = THREE.MathUtils.clamp(inRow(p.x, p.z)[0] / half / 2 + 0.5, 0, 1); mid.push(Math.abs(s - 0.5) < 0.2); p.set(...lay(t, s)) }), u = part.attributes.uv!
    for (let i = 0; i < mid.length; i += 3) { const m = [0, 1, 2].find((k) => mid[i + k]); if (m !== undefined) for (let k = 0; k < 3; k++) if (!mid[i + k]) u.setXY(i + k, u.getX(i + m) + (u.getX(i + k) - u.getX(i + m)) * 0.3, u.getY(i + m) + (u.getY(i + k) - u.getY(i + m)) * 0.3) }
    all.push(part)
  }
  // the path, in three lengths
  const on = new THREE.Vector3(), way = new THREE.Vector3()
  for (let k = 0; k < 3; k++) strip(3 + k * 2 - (k === 2 ? 2 : 0), (t, s) => { const a = (k + t) / 3; PATH.getPointAt(a, on); PATH.getTangentAt(a, way); const wide = (0.95 + 0.25 * noise(Math.round(a * 24) + (s > 0.5 ? 40 : 0))) * (s - 0.5); return [on.x - way.z * wide, LAND + (Math.abs(s - 0.5) > 0.4 ? 0.02 : 0.065), on.z + way.x * wide] })
  // two plots of bare earth with a low bank round each
  for (const at of [PADDY, GARDEN]) {
    const rows = Math.round(at.d / 0.75)
    for (let k = 0; k < rows; k++) strip(1 + (k % 4) * 2, (t, s) => { const [x, z] = inPlot(at, (t - 0.5) * at.w, ((k + s) / rows - 0.5) * at.d); return [x, LAND + 0.05, z] })
    const W = at.w / 2 + 0.12, D = at.d / 2 + 0.12, ring = [inPlot(at, -W, D), inPlot(at, W, D), inPlot(at, W, -D), inPlot(at, -W, -D)]
    ring.forEach((a, i) => { const b = ring[(i + 1) % 4]!, L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; strip(i * 2 + 1, (t, s) => { const e = (t - 0.5) * (L + 0.3) + L / 2, o = (s - 0.5) * 0.5; return [a[0] + dx * e - dz * o, LAND + (Math.abs(s - 0.5) < 0.2 ? 0.17 : -0.04), a[1] + dz * e + dx * o] }) })
  }
  // the house
  all.push(c.things([13.1, 0.5, 34.7], [20.9, 5.6, 41.4], (p) => p.set(p.x - 17 + 43.9, p.y - 0.95 + LAND, p.z - 38 - 12.3)).geometry)
  g.add(new THREE.Mesh(mergeGeometries(all)!, far.material)); return g
}

/** Stubble in the paddy and a fence along the path, out of the grass and the trees of the station. For the root of the station, before that is hung up. */
export function stubble(ground: THREE.Mesh) {
  const g = new THREE.Group(), c = cloth(ground, frames.stop.toStreet), all: THREE.BufferGeometry[] = [], m = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); g.name = 'stubble'
  const blades = (from: V3[]) => from.flatMap((s) => c.lumps(s.map((v) => v - 0.04) as V3, [s[0] + 0.35, s[1] + 0.7, s[2] + 0.35]).filter((l) => l.tris === 3 && l.lo.every((v, k) => Math.abs(v - s[k]!) < 0.02)).map((l) => c.lump(l, (p) => p.set(p.x - (l.lo[0]! + l.hi[0]!) / 2, (p.y - l.lo[1]!) / (l.hi[1]! - l.lo[1]!), p.z - (l.lo[2]! + l.hi[2]!) / 2))))
  /** Tufts in rows. */
  const sow = (at: Plot, of: THREE.BufferGeometry[], rows: number, along: number, many: number, wide: number, high: number, low = LAND + 0.03) => {
    if (of.length) for (let row = 0; row < rows; row++) for (let i = 0; i < along; i++) {
      const n = row * along + i; if (noise(n + 3) < 0.12) continue
      const [x, z] = inPlot(at, ((i + 0.5) / along - 0.5) * at.w * 0.96 + (noise(n + 50) - 0.5) * 0.08, ((row + 0.5) / rows - 0.5) * at.d * 0.94 + (noise(n + 90) - 0.5) * 0.06)
      for (let k = 0; k < many; k++) all.push(of[Math.floor(noise(n + k * 7) * of.length)]!.clone().applyMatrix4(m.compose(new THREE.Vector3(x + (k % 2) * 0.03, low, z), turn.setFromEuler(new THREE.Euler(many > 2 ? 0.5 : 0, noise(n + k) * 6.3, 0, 'YXZ')), new THREE.Vector3(wide, high * (0.75 + 0.5 * noise(n + 21)), wide))))
    }
  }
  sow(PADDY, blades(STRAW), 9, 24, 2, 1.1, 0.17); sow(GARDEN, blades(GREEN), 7, 17, 5, 2.4, 0.4)
  // and the rice fields across the line
  for (const [i, [x, z, X, Z]] of FIELDS.entries()) { const [cx, , cz] = new THREE.Vector3((x + X) / 2, 0, (z + Z) / 2).applyMatrix4(frames.stop.toStreet).toArray(), w = X - x - 0.7, d = Z - z - 0.7; sow({ x: cx!, z: cz!, w, d, turn: 0 }, blades(STRAW), Math.round(d / (i < 2 ? 0.4 : 0.6)), Math.round(w / (i < 2 ? 0.34 : 0.5)), 2, 1.3, 0.2, -0.51) }
  const trunk = c.lumps([36.1, -1.2, 0], [36.8, 3.2, 0.8]).find((l) => l.tris > 25)
  if (trunk) {
    const wood = c.lump(trunk, (p) => p.set(...([0, 1, 2].map((k) => (p.getComponent(k) - trunk.lo[k]!) / (trunk.hi[k]! - trunk.lo[k]!) - (k === 1 ? 0 : 0.5)) as V3))), on = new THREE.Vector3(), way = new THREE.Vector3(), posts: THREE.Vector3[] = []
    for (let i = 0; i < 8; i++) { const a = 0.2 + i * 0.078; PATH.getPointAt(a, on); PATH.getTangentAt(a, way); posts.push(new THREE.Vector3(on.x - way.z * 0.95, LAND - 0.1, on.z + way.x * 0.95)) }
    posts.forEach((p, i) => {
      all.push(wood.clone().applyMatrix4(m.compose(p, turn.setFromEuler(new THREE.Euler((noise(i + 5) - 0.5) * 0.12, i, (noise(i + 9) - 0.5) * 0.12)), new THREE.Vector3(0.13, 0.98 + 0.1 * noise(i), 0.13))))
      const next = posts[i + 1]; if (next) for (const y of [0.45, 0.8]) { const a = p.clone().setY(LAND + y + (noise(i + y * 10) - 0.5) * 0.05), d = next.clone().setY(LAND + y).sub(a), L = d.length(); all.push(wood.clone().applyMatrix4(m.compose(a.addScaledVector(d, -0.05), turn.setFromUnitVectors(up, d.normalize()), new THREE.Vector3(0.075, L * 1.1, 0.075)))) }
    })
  }
  if (all.length) g.add(new THREE.Mesh(mergeGeometries(all)!.applyMatrix4(frames.stop.fromStreet), ground.material))
  return g
}
/** Blades of grass at the station, straw-coloured and green: their lowest corners. */
const STRAW: V3[] = [[35, -0.77, 6.84], [39.85, -0.73, 8.12], [35.58, -0.77, 6.83]], GREEN: V3[] = [[35.56, -0.77, 6.69], [36.04, -0.77, 7.03]]
