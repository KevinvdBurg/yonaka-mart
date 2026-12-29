// Three.js builds every matrix anew in every frame, moved or not, and hands "anew" down to all that hangs below. Under a thing
// given to still() a matrix is only built when something has really changed: position, turn, size, parent. Nothing has to say so.
import type * as THREE from 'three/webgpu'

const done = new WeakSet<THREE.Object3D>()

function quiet(o: THREE.Object3D, top: boolean) {
  if (done.has(o) || (o as THREE.Camera).isCamera || !o.matrixAutoUpdate) return
  done.add(o)
  const was = new Float64Array(10).fill(NaN), over = new Float64Array(16).fill(NaN), world = o.updateMatrixWorld, one = o.updateWorldMatrix
  let parent: THREE.Object3D | null = null, changed = false
  const compose = o.updateMatrix
  o.updateMatrix = () => {
    const p = o.position, q = o.quaternion, s = o.scale
    if (o.parent === parent && p.x === was[0] && p.y === was[1] && p.z === was[2] && q.x === was[3] && q.y === was[4] && q.z === was[5] && q.w === was[6] && s.x === was[7] && s.y === was[8] && s.z === was[9]) return
    parent = o.parent; was[0] = p.x; was[1] = p.y; was[2] = p.z; was[3] = q.x; was[4] = q.y; was[5] = q.z; was[6] = q.w; was[7] = s.x; was[8] = s.y; was[9] = s.z
    changed = true; compose.call(o)
  }
  // asked for one matrix by itself, three.js may take the note "moved" away before those below have heard of it: kept here for them
  o.updateWorldMatrix = (up, down) => one.call(o, up, down, true)
  o.updateMatrixWorld = (force) => {
    if (o.matrixAutoUpdate) o.updateMatrix()
    // the one at the top also holds back "all anew" from above, unless what it stands on has moved
    if (top) { const e = o.parent?.matrixWorld.elements; let moved = false; if (e) for (let i = 0; i < 16; i++) if (e[i] !== over[i]) { over[i] = e[i]!; moved = true } force = moved }
    if (changed) { changed = false; o.matrixWorldNeedsUpdate = true }
    world.call(o, force)
  }
}
/** For things that mostly stand: this one and everything below it now. What is hung there later is built in every frame, as before. */
export function still(root: THREE.Object3D) { quiet(root, true); root.traverse((o) => quiet(o, false)) }
