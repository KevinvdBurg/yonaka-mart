// Every hand that has been made, by name. A worker makes them ahead of time, so taking something up costs nothing.
import { BackSide, BufferAttribute, BufferGeometry, Matrix4, Mesh, Vector3, type Object3D } from 'three/webgpu'
import { add, cross, make, type Grip, type Held, type Made, type Order, type V3 } from './hand'
import { round } from './round'

/** A storybook hand is a little larger than a real one. */
export const HAND = round(1.18, 1.14)
export type Ready = Held & { shape: BufferGeometry }
const ready = new Map<string, Ready>()
export const heldAs = (name: string) => ready.get(name)
export const all = () => ready.entries()
/** How many hands had to be made while somebody waited. */
export const late: string[] = []

/** Evenly spread points on the visible surface of a thing, in the coordinates of `root`. */
export function surfacePoints(thing: Object3D, root: Object3D, many = 1500): V3[] {
  root.updateWorldMatrix(true, false); thing.updateWorldMatrix(true, true)
  const inv = new Matrix4().copy(root.matrixWorld).invert(), m = new Matrix4(), tris: { a: V3; b: V3; c: V3; s: number }[] = [], v = new Vector3()
  let total = 0
  thing.traverse((o) => {
    if (!(o instanceof Mesh) || (o.material as { side?: number }).side === BackSide || o.userData.sleeve) return
    const p = o.geometry.attributes.position!, ix = o.geometry.index; m.multiplyMatrices(inv, o.matrixWorld)
    const at = (i: number): V3 => { v.fromBufferAttribute(p, i).applyMatrix4(m); return [v.x, v.y, v.z] }
    for (let i = 0, n = ix ? ix.count : p.count; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => at(ix ? ix.getX(i + k) : i + k)) as [V3, V3, V3], s = Math.hypot(...cross(add(b, a, -1), add(c, a, -1))); if (s > 0) { tris.push({ a, b, c, s }); total += s } }
  })
  const out: V3[] = []; let owed = 0, seed = 7
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (const t of tris) for (owed += (t.s / total) * many; owed >= 1; owed--) { let u = chance(), w = chance(); if (u + w > 1) { u = 1 - u; w = 1 - w } out.push(add(add(t.a, add(t.b, t.a, -1), u), add(t.c, t.a, -1), w)) }
  return out
}


export function order(name: string, side: number, points: V3[], g: Grip, blocked: V3[] = []): Order {
  const fit = ([x, y, z]: V3): V3 => [(x * side) / HAND, y / HAND, z / HAND]
  return { name, points: points.map(fit), grip: { ...g, at: fit(g.at) }, blocked: blocked.map(fit) }
}
export function keep(name: string, { skin: s, ...held }: Made): Ready {
  const old = ready.get(name); if (old) return old
  const shape = new BufferGeometry()
  for (const k of ['position', 'normal', 'color', 'open'] as const) shape.setAttribute(k, new BufferAttribute(s[k], 3))
  shape.setAttribute('marks', new BufferAttribute(s.marks, 4)); shape.setIndex(new BufferAttribute(s.index, 1)); shape.computeBoundingSphere()
  const r = { ...held, shape }; ready.set(name, r); return r
}
/** The hand for this, at once: from the store, or made here if the worker has not come to it yet. */
export function handFor(name: string, side: number, points: () => V3[], g: Grip, blocked?: () => V3[]): Ready {
  const r = ready.get(name); if (r) return r
  late.push(name); return keep(name, make(order(name, side, points(), g, blocked?.())))
}

/** Makes hands in the background. `asks` each give the orders for one thing or one job; they are asked one at a time, while the worker has little to do. */
export function prepare(asks: (() => Order[])[]) {
  let worker: Worker; const asked = new Set<string>(); let busy = 0, i = 0
  try { worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }) } catch { return }
  worker.onerror = () => { i = Infinity; worker.terminate() } // then each hand is made when it is first needed
  worker.onmessage = ({ data }: MessageEvent<{ name: string; made: Made }>) => { busy--; keep(data.name, data.made) }
  const next = () => {
    if (i >= asks.length && !busy) return worker.terminate()
    if (busy < 2 && i < asks.length) for (const o of asks[i++]!()) if (!ready.has(o.name) && !asked.has(o.name)) { asked.add(o.name); busy++; worker.postMessage(o) }
    setTimeout(next, 30)
  }
  setTimeout(next, 30)
}
