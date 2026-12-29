// The bank beside the lane (note 9): its three little fields were held by round stones that lay loose in rows on a slope, with grass
// showing between them. Here dry walls of fitted blocks stand in their place, each stone on two others, and scrub covers the bare foot
// of the slope. The blocks and the scrub are copies out of the lane itself, so they have its paint. Street coordinates.
import * as THREE from 'three/webgpu'
import { vec3 } from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { worldToStreet } from '../../engine/frame'
import { noise, type V3 } from './kit'
import { cloth, joined } from './mend'

/** The foot of each wall, from the old tree to the lane, and how high it starts. */
const WALLS: { y: number; line: [number, number][] }[] = [
  { y: 0, line: [[11.16, 13.75], [11.3, 13.1], [11.37, 12.7], [11.44, 12.35], [11.57, 11.97], [11.8, 11.6], [12.08, 11.27], [12.28, 11.06], [12.5, 10.8], [12.78, 10.6]] },
  { y: 0.93, line: [[11.5, 13.8], [11.62, 13.25], [11.72, 12.8], [11.88, 12.38], [12.07, 12.02], [12.27, 11.74], [12.46, 11.4], [12.6, 11.08], [13.0, 10.64]] },
  { y: 1.86, line: [[11.86, 13.85], [11.98, 13.35], [12.08, 12.9], [12.25, 12.5], [12.4, 12.17], [12.53, 11.87], [12.62, 11.6], [12.7, 11.27], [12.88, 10.93], [13.2, 10.66]] },
]
const COURSES = [0.345, 0.325, 0.3], LOW = 0.07
/** The blocks that have light on the side towards the street (measured in the paint): where their lowest corner lies. The others lean
 * against the bank and are black there. The second list lies on top of the wall and is light above as well. */
const LIT: V3[] = [[10.4, -0.1, 10.08], [10.81, -0.1, 10.03], [10.41, 0.2, 10.03], [10.81, 0.21, 10.03], [11.74, 0.19, 10.07], [10.41, 0.48, 10.05], [10.82, 0.48, 10.04], [12.14, 0.49, 10.05]]
const LIT_TOPS: V3[] = [[10.4, 0.78, 10.07], [10.92, 0.77, 10.07], [11.4, 0.76, 10.02], [12, 0.77, 10.03]]
/** Scrub: x, z, how high its foot lies, size, turn. */
const SCRUB: [number, number, number, number, number][] = [[10.72, 14.5, 0, 0.8, 0.4], [10.55, 15.35, 0, 1.05, 2.1], [10.6, 16.2, 0, 0.85, 3.6], [10.55, 17.0, 0, 1.1, 5.2], [11.0, 15.1, 0.85, 0.85, 1.2], [10.92, 16.05, 1.0, 1.0, 4.4], [11.0, 16.95, 1.25, 0.8, 0.9], [11.28, 14.95, 1.85, 0.7, 3.1], [11.12, 16.35, 2.05, 0.75, 2.6], [11.2, 13.98, 0.4, 0.6, 2.8],
  // over the edge of the top wall, where the ground was dark under the old stones
  [12.08, 13.6, 2.72, 0.5, 1.9], [12.2, 13.1, 2.74, 0.42, 4.0], [12.34, 12.72, 2.74, 0.5, 0.3], [12.5, 12.28, 2.72, 0.44, 5.5], [12.66, 11.9, 2.74, 0.5, 2.4], [12.76, 11.5, 2.72, 0.42, 3.3], [12.9, 11.12, 2.74, 0.46, 1.1]]

export function terraces(lane: THREE.Mesh) {
  const g = new THREE.Group(); g.name = 'terraces'; const c = cloth(lane, worldToStreet)
  // the round stones go: all their points fall together, and what has no size is not drawn
  const p = lane.geometry.attributes.position as THREE.InterleavedBufferAttribute
  const near = (x: number, z: number) => Math.min(...WALLS.flatMap(({ line }) => line.map(([a, b]) => Math.hypot(a - x, b - z))))
  for (const l of c.lumps([11.1, -0.3, 10.45], [13.6, 3.2, 13.7])) {
    const mid = [0, 1, 2].map((k) => (l.lo[k]! + l.hi[k]!) / 2) as V3, wide = Math.max(...[0, 1, 2].map((k) => l.hi[k]! - l.lo[k]!))
    if (l.tris < 38 || l.tris > 70 || wide > 0.62 || near(mid[0], mid[2]) > 0.42) continue
    const [one] = l.ids, x = p.getX(one!), y = p.getY(one!), z = p.getZ(one!); for (const i of l.ids) p.setXYZ(i, x, y, z)
  }
  ;(p.data ?? p).needsUpdate = true
  // blocks out of the wall along the lane, each brought to one metre by one by one
  const wall = c.lumps([10.3, -0.35, 9.9], [13, 1.9, 10.75]), from = (list: V3[]) => list.flatMap((q) => wall.filter((l) => l.tris > 60 && l.lo.every((v, k) => Math.abs(v - q[k]!) < 0.03)).map((l) => c.lump(l, (v) => v.set(...([0, 1, 2].map((k) => { const t = (v.getComponent(k) - l.lo[k]!) / (l.hi[k]! - l.lo[k]!); return k === 1 ? t : 1 - t }) as V3)))))
  const blocks = from(LIT), tops = from(LIT_TOPS)
  if (!blocks.length || !tops.length) { console.warn('terraces: no blocks in the wall of the lane'); return g }
  const placed: THREE.BufferGeometry[] = [], m = new THREE.Matrix4(), dark: { at: V3[]; like: V3[] }[] = []; let n = 0
  for (const { y, line } of WALLS) {
    const long = [0]; line.forEach(([x, z], i) => { if (i) long.push(long[i - 1]! + Math.hypot(x - line[i - 1]![0], z - line[i - 1]![1])) }); const end = long.at(-1)!
    const at = (s: number): [number, number] => { let i = 1; while (i < line.length - 1 && long[i]! < s) i++; const t = (s - long[i - 1]!) / (long[i]! - long[i - 1]!), a = line[i - 1]!, b = line[i]!; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }
    let up = y - LOW
    COURSES.forEach((high, row) => {
      let s = -0.3 * ((row % 2) * 0.5 + noise(n + 7) * 0.4)
      while (s < end) {
        const w = 0.36 + 0.26 * noise(++n), a = Math.max(0, s), b = Math.min(end, s + w); s += w; if (b - a < 0.14) continue
        const [ax, az] = at(a), [bx, bz] = at(b), L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, lean = row * 0.035 + (noise(n + 90) - 0.5) * 0.045, d = 0.34, h = high * (row === 2 ? 0.92 + 0.2 * noise(n + 31) : 1.03)
        // along the wall, up, and into the bank
        m.set(tx * (L - 0.012), 0, -tz * d, ax - tz * (lean - 0.07), 0, h, 0, up, tz * (L - 0.012), 0, tx * d, az + tx * (lean - 0.07), 0, 0, 0, 1)
        const of = row === 2 ? tops : blocks; placed.push(of[Math.floor(noise(n + 11) * of.length)]!.clone().applyMatrix4(m))
      }
      up += high
    })
    // behind the joints it is dark, not green
    for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1]!, line[i]!], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L * 0.09, nz = (b[0] - a[0]) / L * 0.09; const q: V3[] = [[b[0] + nx, y - LOW, b[1] + nz], [a[0] + nx, y - LOW, a[1] + nz], [a[0] + nx, up - 0.05, a[1] + nz], [b[0] + nx, up - 0.05, b[1] + nz]]; dark.push({ at: q, like: [] }) }
  }
  const stones = mergeGeometries(placed)!; stones.computeVertexNormals(); g.add(new THREE.Mesh(stones, lane.material))
  { const pos = dark.flatMap(({ at }) => [0, 1, 2, 0, 2, 3].flatMap((k) => at[k]!)), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const black = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); black.colorNode = vec3(0.014, 0.016, 0.022); g.add(new THREE.Mesh(geo, black)) }
  const bush = c.things([14.6, 0.1, 7.02], [15.82, 1.3, 8.3], (v) => { v.x -= 15.3; v.z -= 7.6 }).geometry, all = SCRUB.map(([x, z, y, k, turn]) => bush.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.12 * k, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(k, k, k))))
  if (bush.attributes.position!.count) g.add(new THREE.Mesh(mergeGeometries(all)!, lane.material))
  // drawn before the bank, so what lies behind the walls is not painted first
  joined(g); for (const o of g.children) o.renderOrder = -1
  return g
}
