// One world out of six places. Every place keeps its own coordinates; the one the player is in stands untransformed at the origin,
// and the others hang round it. When the player crosses over, `rebase` swaps which one that is. Nothing on screen may notice, so a
// pattern in a material never reads positionWorld: it reads `positionPlace`, which belongs to the place the thing stands in.
import * as THREE from 'three/webgpu'
import { cameraPosition, float, max, min, normalWorldGeometry, positionWorld, smoothstep, uniform, vec3, vec4 } from 'three/tsl'
import type { Place } from '../game/contracts'

export type V3 = [number, number, number]
/** Where each place stands in the street's coordinates: origin, and a turn about y in quarter circles */
export const layout: Record<Place, { at: V3; quarter: 0 | 1 | 2 | 3 }> = {
  street: { at: [0, 0, 0], quarter: 0 }, shop: { at: [0.35, 0.15, -1], quarter: 0 }, room: { at: [0.85, 3.35, 0.4], quarter: 2 },
  bridge: { at: [-29.8, 0, 12], quarter: 1 }, stop: { at: [27.4, 0, 10.4], quarter: 2 }, hill: { at: [-8, 9, -31], quarter: 0 },
  tower: { at: [-1.85, 3.35, -3], quarter: 0 },
}
export const PLACES = Object.keys(layout) as Place[]
export const indoors = (p: Place) => p === 'shop' || p === 'room' || p === 'tower'
export type Frame = {
  id: Place; /** Everything that stands in this place hangs here. */ group: THREE.Group
  toStreet: THREE.Matrix4; fromStreet: THREE.Matrix4; /** World to place. */ inv: THREE.Matrix4
  /** How far this place is turned from the one the player is in. */ turn: number
  /** What goods and other live props in this place are multiplied with. */ tint: THREE.Color; /** Snow lying here, 0..1. */ snow: number
}
const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1]
function make(id: Place): Frame {
  const { at, quarter } = layout[id], c = COS[quarter]!, s = SIN[quarter]!, group = new THREE.Group(); group.name = 'place ' + id; group.matrixAutoUpdate = false
  const f: Frame = { id, group, toStreet: new THREE.Matrix4().set(c, 0, s, at[0], 0, 1, 0, at[1], -s, 0, c, at[2], 0, 0, 0, 1), fromStreet: new THREE.Matrix4(), inv: new THREE.Matrix4(), turn: 0, tint: new THREE.Color(1, 1, 1), snow: 0 }
  // the inverse by hand, so a quarter turn stays exact
  f.fromStreet.set(c, 0, -s, -(c * at[0] - s * at[2]), 0, 1, 0, -at[1], s, 0, c, -(s * at[0] + c * at[2]), 0, 0, 0, 1)
  group.userData.frame = f; return f
}
export const frames = Object.fromEntries(PLACES.map((p) => [p, make(p)])) as Record<Place, Frame>
/** The place that stands at the origin. */
let origin: Place = 'street'
export const originPlace = () => origin
/** World (which is the coordinates of the place the player is in) to street coordinates. */
export const worldToStreet = new THREE.Matrix4()
export function rebase(to: Place) {
  origin = to; const here = frames[to]; worldToStreet.copy(here.toStreet)
  for (const f of Object.values(frames)) {
    f.group.matrix.multiplyMatrices(here.fromStreet, f.toStreet); f.inv.multiplyMatrices(f.fromStreet, here.toStreet)
    f.turn = turnBetween(to, f.id); f.group.matrixWorldNeedsUpdate = true; f.group.updateMatrixWorld(true)
  }
}
/** The yaw something in `of` has, seen from `from`, more than it has at home. */
export function turnBetween(from: Place, of: Place) { const q = (layout[of].quarter - layout[from].quarter + 4) % 4; return (q === 3 ? -1 : q) * (Math.PI / 2) }
/** The same point, in another place's coordinates. */
export function across(from: Place, to: Place, v: THREE.Vector3) { return v.applyMatrix4(frames[from].toStreet).applyMatrix4(frames[to].fromStreet) }
export function frameOf(o: THREE.Object3D | null | undefined): Frame | null { for (; o; o = o.parent) if (o.userData.frame) return o.userData.frame as Frame; return null }

// ---- for materials ---------------------------------------------------------------------------------------------
type N = any
type On = { object: THREE.Object3D; camera: THREE.Camera }
const eye = new THREE.Vector3()
/** World to the place an object stands in. What hangs on the camera has no place of its own and uses the street's. */
const invOf = (o: THREE.Object3D) => frameOf(o)?.inv ?? worldToStreet
const placeInverse = uniform(new THREE.Matrix4()).onObjectUpdate((({ object }: On, self: { value: THREE.Matrix4 }) => { self.value.copy(invOf(object)) }) as never) as N
const placeStreet = uniform(new THREE.Matrix4()).onObjectUpdate((({ object }: On, self: { value: THREE.Matrix4 }) => { self.value.copy((frameOf(object) ?? frames.street).toStreet) }) as never) as N
/** Use these instead of positionWorld, cameraPosition and normalWorldGeometry for anything drawn or lit. */
export const positionPlace: N = placeInverse.mul(vec4(positionWorld, 1)).xyz
export const cameraPlace: N = placeInverse.mul(vec4(cameraPosition, 1)).xyz
export const normalPlace: N = placeInverse.mul(vec4(normalWorldGeometry, 0)).xyz
/** A direction or point in the world, in the place's coordinates. */
export const intoPlace = (v: N, point = false): N => placeInverse.mul(vec4(v, point ? 1 : 0)).xyz
/** A point of the place, in street coordinates. */
export const placeToStreet = (v: N): N => placeStreet.mul(vec4(v, 1)).xyz
/** A number or colour that differs per place, for materials that are shared. */
export function perPlace<T>(node: T, value: (f: Frame | null) => unknown): T {
  (node as N).onObjectUpdate(({ object }: On, self: { value: N }) => { const v = value(frameOf(object)) as N; if (typeof v === 'number') self.value = v; else self.value.copy(v) }); return node
}
/** The camera's place-local position on the CPU. */
export const eyeIn = (place: Place, camera: THREE.Camera, out = eye) => out.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(frames[place].inv)

/** The rooms under the roof, in street coordinates: shop, stairwell, landing, bedroom. Weather stays out of these. */
export const dryBoxes: [V3, V3][] = [[[-4.4, -1, -4.5], [5.1, 3.15, 2.6]], [[-0.5, -1, -5.8], [5.1, 5.85, -4.5]], [[0.15, 3.15, -4.5], [1.55, 5.85, -1.4]], [[-1.47, 3.15, -1.52], [3.17, 6, 2.32]]]
/** The whole inside of the tower. It counts as dry only while the camera is in there, so the tower outside keeps its mist. */
export const towerBox: [V3, V3] = [[-4.7, 3.3, -4.47], [6.5, 14.2, 2.2]]
export const inTower = uniform(0)
/** 0 at a street point under the roof, 1 in the open. */
export function outdoorsAt(p: N): N {
  let dry: N = float(0)
  for (const [a, b] of [...dryBoxes, towerBox]) { const c = vec3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), h = vec3((b[0] - a[0]) / 2, (b[1] - a[1]) / 2, (b[2] - a[2]) / 2), d = p.sub(c).abs().sub(h); dry = max(dry, smoothstep(0.05, 0, max(d.x, max(d.y, d.z))).mul(a === towerBox[0] ? inTower : 1)) }
  return dry.oneMinus()
}
/** How much of the line between two street points runs through the open air, in metres. */
export function openAir(from: N, to: N): N {
  const d = to.sub(from), len = d.length(), safe = d.add(vec3(1e-5, 1.1e-5, 1.2e-5)); let inside: N = float(0)
  for (const [a, b] of [...dryBoxes, towerBox]) { const t0 = vec3(...a).sub(from).div(safe), t1 = vec3(...b).sub(from).div(safe), lo = min(t0, t1), hi = max(t0, t1); inside = inside.add(min(hi.x, min(hi.y, min(hi.z, 1))).sub(max(lo.x, max(lo.y, max(lo.z, 0)))).max(0).mul(a === towerBox[0] ? inTower : 1)) }
  return inside.min(1).oneMinus().mul(len)
}
rebase('street')
