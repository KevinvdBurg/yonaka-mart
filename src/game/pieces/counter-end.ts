// Where the counter lets you out, and the candle that shows the stairs when the lights are out.
// The counter: the floor round both its ends is worn pale by everybody who went that way before.
import * as THREE from 'three/webgpu'
import { float, mix, mx_noise_float, smoothstep, uv, vec3 } from 'three/tsl'
import { positionPlace } from '../../engine/frame'
import { propTint, solid } from '../props'
import { glow, join, mesh, round, tube } from './kit'

/** The two ways round, in shop coordinates. */
const WAYS: [number, number][][] = [[[-1.2, -2.42], [-2.35, -2.42], [-2.95, -1.75], [-2.7, -0.98], [-1.5, -0.66]], [[2.2, -2.42], [3.25, -2.4], [3.72, -1.75], [3.55, -0.98], [2.5, -0.62]]]
function trail(points: [number, number][]) {
  const c = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0.006, z))), n = 40, at: number[] = [], to: number[] = [], index: number[] = []
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n), d = c.getTangentAt(i / n)
    for (const s of [-1, 1]) { at.push(p.x - d.z * s * 0.3, p.y, p.z + d.x * s * 0.3); to.push(i / n, (s + 1) / 2) }
    if (i < n) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(to, 2)); g.setIndex(index); return g
}
export function counterEnd() {
  const object = new THREE.Group(); object.name = 'counter end'
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  const p = positionPlace, blot = mx_noise_float(vec3(p.x.mul(3.1), p.z.mul(3.1), 4)).mul(0.5).add(mx_noise_float(vec3(p.x.mul(11), p.z.mul(11), 9)).mul(0.35)), edge = uv().y.sub(0.5).abs().mul(2)
  m.colorNode = mix(vec3(0.3, 0.17, 0.08), vec3(0.42, 0.25, 0.12), blot.add(0.5)).mul(propTint)
  m.opacityNode = smoothstep(1, 0.25, edge.add(blot.mul(0.55))).mul(smoothstep(0, 0.22, uv().x)).mul(smoothstep(1, 0.78, uv().x)).mul(float(0.42))
  for (const w of WAYS) { const o = new THREE.Mesh(trail(w), m); o.renderOrder = 1; object.add(o) }
  return object
}
/** A candle end halfway up the stairs, for the night without lights. */
export function stairCandle() {
  const object = new THREE.Group(), y = 1.28; object.position.set(2.53, y, -4.37); object.visible = false
  object.add(solid(join([tube('#8a5530', 0.05, 0.012, [0, 0.006, 0]), tube('#ffdf9e', 0.018, 0.07, [0, 0.047, 0])])))
  const flame = mesh(tube('#ffffff', 0.009, 0.05, [0, 0.108, 0], [0, 0, 0], 0.001), glow(vec3(1, 0.66, 0.26))); object.add(flame)
  const halo = mesh(new THREE.PlaneGeometry(0.9, 0.9), glow(vec3(0.42, 0.22, 0.07).mul(round().pow(1.6)))); halo.position.y = 0.11; object.add(halo)
  const pool = mesh(new THREE.PlaneGeometry(1.3, 0.8), glow(vec3(0.3, 0.15, 0.04).mul(round()))); pool.rotation.set(-Math.PI / 2, 0, 0); pool.position.set(0, 0.004, 0.25); object.add(pool)
  return { object, update(on: boolean, t: number, calm: boolean, eye: THREE.Vector3) { if (!(object.visible = on)) return; halo.rotation.y = Math.atan2(eye.x - object.position.x, eye.z - object.position.z); halo.scale.setScalar(calm ? 1 : 1 + 0.03 * Math.sin(t * 7) + 0.02 * Math.sin(t * 12.7)) } }
}
