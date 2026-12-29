// The slope between the shrine steps and the shore was bare: one smooth green face with a ragged dark seam where the ground of the lane
// begins. Shrubs stand along the seam now and grass over the rest. Both are copies of what
// grows beside it, in its own paint. Street coordinates.
import * as THREE from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { worldToStreet } from '../../engine/frame'
import { noise } from './kit'
import { cloth } from './mend'

type Cloth = ReturnType<typeof cloth>
/** Along the seam, from the steps down to the water, and a few by themselves: x, z, size. */
const SHRUBS: [number, number, number][] = [[-9.75, -5.95, 0.4], [-10.3, -5.8, 0.55], [-10.9, -5.75, 0.6], [-11.7, -6.0, 0.75], [-12.5, -5.8, 0.6], [-13.2, -6.05, 0.8], [-14.0, -5.85, 0.65], [-14.8, -6.05, 0.8], [-15.6, -5.85, 0.6], [-16.4, -6.05, 0.7], [-17.2, -5.9, 0.75],
  [-12.4, -8.7, 0.6], [-13.0, -9.1, 0.45], [-14.4, -7.6, 0.7], [-15.0, -7.95, 0.45], [-13.6, -10.4, 0.7], [-15.6, -9.4, 0.6], [-16.3, -8.2, 0.55], [-12.0, -10.9, 0.55]]
/** Where grass grows: x from, z from, x to, z to, and how many tufts. */
const GRASS: [number, number, number, number, number][] = [[-16.8, -11.2, -10.9, -5.9, 300], [-10.9, -10.2, -9.55, -6.0, 60]]

/** How high the ground lies: the highest face that looks up, among those that belong to nothing loose. */
function lie(meshes: { mesh: THREE.Mesh; c: Cloth }[], points: [number, number][]) {
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3(), out = points.map(() => -Infinity)
  for (const { mesh, c } of meshes) {
    const index = mesh.geometry.index!
    for (let i = 0; i < index.count; i += 3) {
      c.point(index.getX(i), A); c.point(index.getX(i + 1), B); c.point(index.getX(i + 2), C)
      if (Math.min(A.x, B.x, C.x) > -9.4 || Math.max(A.x, B.x, C.x) < -18 || Math.min(A.z, B.z, C.z) > -5.4 || Math.max(A.z, B.z, C.z) < -12) continue
      n.subVectors(B, A).cross(e.subVectors(C, A)); const area = n.length(); if (area < 0.03 || n.y < area * 0.5) continue // leaves and blades are small
      points.forEach(([x, z], k) => {
        const d = (B.z - C.z) * (A.x - C.x) + (C.x - B.x) * (A.z - C.z), u = ((B.z - C.z) * (x - C.x) + (C.x - B.x) * (z - C.z)) / d, v = ((C.z - A.z) * (x - C.x) + (A.x - C.x) * (z - C.z)) / d
        if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) return
        const y = u * A.y + v * B.y + (1 - u - v) * C.y; if (y < 5.2 && y > out[k]!) out[k] = y
      })
    }
  }
  return out
}

export function slopeScrub(steps: THREE.Mesh, lane: THREE.Mesh) {
  const g = new THREE.Group(); g.name = 'slope scrub'
  const s = cloth(steps, worldToStreet), l = cloth(lane, worldToStreet), up = new THREE.Vector3(0, 1, 0)
  const tufts = GRASS.flatMap(([x0, z0, x1, z1, many]) => Array.from({ length: many }, (_, i): [number, number] => [x0 + (x1 - x0) * noise(i * 3 + 1), z0 + (z1 - z0) * noise(i * 3 + 2)]))
  const high = lie([{ mesh: steps, c: s }, { mesh: lane, c: l }], [...SHRUBS.map(([x, z]): [number, number] => [x, z]), ...tufts])
  const put = (of: THREE.BufferGeometry, x: number, y: number, z: number, turn: number, k: number) => of.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, turn), new THREE.Vector3(k, k, k)))
  const leafy = l.lumps([-17.7, 2.3, -3.72], [-16.4, 3.9, -2.3]).filter((b) => b.tris > 4 && Math.hypot((b.lo[0] + b.hi[0]) / 2 + 17.05, (b.lo[2] + b.hi[2]) / 2 + 3) < 0.6) // no single leaves: they hung in the air
  const shrub = l.shape(leafy.flatMap((b) => b.list), (v) => { v.x += 17.05; v.y -= 2.5; v.z += 3 })
  if (shrub.attributes.position!.count) g.add(new THREE.Mesh(mergeGeometries(SHRUBS.flatMap(([x, z, k], i) => (high[i]! > -1 ? [put(shrub, x, high[i]! - 0.1 * k, z, noise(i + 40) * 6.3, k)] : [])))!, lane.material))
  // blades: whatever small and upright thing grows by the landing
  const blades = s.lumps([-12.2, 2.6, -9.6], [-9.8, 5.2, -6.6]).filter((b) => { const h = b.hi[1]! - b.lo[1]!; return b.tris <= 12 && h > 0.12 && h < 0.6 && Math.max(b.hi[0]! - b.lo[0]!, b.hi[2]! - b.lo[2]!) < 0.4 }).map((b) => s.lump(b, (v) => { v.x -= (b.lo[0]! + b.hi[0]!) / 2; v.y -= b.lo[1]!; v.z -= (b.lo[2]! + b.hi[2]!) / 2 }))
  if (blades.length) g.add(new THREE.Mesh(mergeGeometries(tufts.flatMap(([x, z], i) => { const y = high[SHRUBS.length + i]!; return y > 0.35 ? Array.from({ length: 4 }, (_, j) => put(blades[Math.floor(noise(i * 5 + j + 300) * blades.length)]!, x + (noise(i * 7 + j) - 0.5) * 0.24, y - 0.03, z + (noise(i * 9 + j + 50) - 0.5) * 0.24, noise(i + j * 13) * 6.3, 0.75 + noise(i * 2 + j) * 0.6)) : [] }))!, steps.material))
  if (g.children.length < 2) console.warn('slope scrub: nothing to copy', g.children.length, blades.length)
  return g
}
