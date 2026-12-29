// What every living thing in the air shares: the player's eye and wake, the lamps, one instanced mesh per kind.
import * as THREE from 'three/webgpu'
import { attribute, cos, float, fract, sin, smoothstep, uniform, vec3 } from 'three/tsl'
import type { Node } from 'three/webgpu'
import { frames, perPlace, worldToStreet } from '../../../engine/frame'

/** What the frame wrote down, in world coordinates. Each thing reads it in the coordinates of the place it lives in. */
export const seen = { eye: new THREE.Vector3(), wake: new THREE.Vector3(), right: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0), lights: null as null | ((place: string) => { warm: THREE.Color; cool: THREE.Color }) }
const at = new THREE.Vector3(), white = new THREE.Color(1, 1, 1)
const point = (v: THREE.Vector3) => perPlace(uniform(new THREE.Vector3()), (f) => at.copy(v).applyMatrix4(f?.inv ?? worldToStreet)), way = (v: THREE.Vector3) => perPlace(uniform(new THREE.Vector3()), (f) => at.copy(v).transformDirection(f?.inv ?? worldToStreet))
const lamp = (k: 'warm' | 'cool') => perPlace(uniform(new THREE.Color(1, 1, 1)), (f) => seen.lights?.((f ?? frames.street).id)[k] ?? white)

export const u = {
  clock: uniform(0), // seconds; slows with reducedMotion, stops when paused
  eye: point(seen.eye), right: way(seen.right), up: way(seen.up),
  wake: point(seen.wake), // lags behind the eye
  stir: uniform(0), // 0..1, how fast the player has just been moving
  warm: lamp('warm'), cool: lamp('cool'),
}
/** Street height below which it does not snow. */
export const snowLine = uniform(-99)
/** Opacity of the set an object belongs to, so one set can leave while the next arrives. */
export const setFade = uniform(1).onObjectUpdate(({ object }) => (object?.userData.fade as number | undefined) ?? 1)

export const vec4a = (name: string) => attribute<'vec4'>(name, 'vec4')
/** A number in 0..TAU out of an instance's seed. */
export const phase = (seed: Node<'float'>, k: number) => fract(seed.mul(k)).mul(6.2832)

/** Things step aside for the player, then curl round in the wake and drift home. `by` is per instance. */
export function push(p: Node<'vec3'>, seed: Node<'float'>, by = 1) {
  const d = p.sub(u.eye), r = d.length().max(0.2)
  const aside = vec3(d.x, d.y.mul(0.3), d.z).div(r).mul(smoothstep(1.4, 0.35, r).mul(0.45))
  const w = p.sub(u.wake), k = smoothstep(1.6, 0.15, w.length()).mul(u.stir)
  const a = u.clock.mul(4.2).add(seed.mul(30))
  const swirl = vec3(w.z.negate(), 0, w.x).div(w.length().max(0.25)).mul(0.5).add(vec3(cos(a), sin(a).mul(0.6), sin(a)).mul(0.2)).mul(k)
  return p.add(aside.add(swirl).mul(float(by)))
}

export type Spec = Record<string, number[]> // attribute name -> four numbers
/** One draw call: `base`'s triangles, once per spec. Homes live in attributes, so nothing moves on the CPU. */
export function cloud(base: THREE.BufferGeometry, material: THREE.Material, specs: Spec[], order = 6) {
  const g = new THREE.InstancedBufferGeometry()
  g.setIndex(base.getIndex())
  for (const [name, a] of Object.entries(base.attributes)) g.setAttribute(name, a)
  for (const name of Object.keys(specs[0] ?? {})) {
    const data = new Float32Array(specs.length * 4)
    specs.forEach((s, i) => data.set(s[name]!, i * 4))
    g.setAttribute(name, new THREE.InstancedBufferAttribute(data, 4))
  }
  g.instanceCount = specs.length
  const mesh = new THREE.Mesh(g, material)
  mesh.frustumCulled = false
  mesh.renderOrder = order
  mesh.userData.full = specs.length
  return mesh
}

/** The same scatter every run, so pictures can be compared. */
export function dice(seed: number) {
  let s = (seed * 7919 + 1) >>> 0
  const next = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  return Object.assign(next, { in: (a: number, b: number) => a + next() * (b - a) })
}
export type Dice = ReturnType<typeof dice>
