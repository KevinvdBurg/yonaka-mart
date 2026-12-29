// The lane between the sweet shop and the barber. Three metres in it ended in a wall; now it goes on, between two garden walls and up a second flight of steps, to a door with a lamp behind its paper.
// So there is something far away behind the near and the middle. In street coordinates. On night 9 the old wall stands there as it always did: what one sees through that window is locked.
import * as THREE from 'three/webgpu'
import { float, mix, mx_noise_float, positionLocal, smoothstep, uv, vec3, vertexColor } from 'three/tsl'
import { normalPlace, positionPlace } from '../../engine/frame'
import { morning, openings, power, snow } from '../places'
import { propTint } from '../props'
import { box, glow, join, lampLight, noise, turned, type Piece, type V3 } from './kit'

/** How high one stands in the lane at this z: pavement, the old steps, a level piece, the new steps. */
export const laneFloor = (z: number) => (z < 14.17 ? 0.08 : z < 16.69 ? 0.2 + 0.17 * Math.floor((z - 14.17) / 0.36) : z < TURN ? LOW : z < TOP ? LOW + RISE * (1 + Math.floor((z - TURN) / GO)) : HIGH)
const LOW = 1.22, TURN = 21, GO = 0.36, RISE = 0.17, STEPS = 8, TOP = TURN + GO * STEPS, HIGH = LOW + RISE * STEPS, DOOR = 25.6, L = 0.83, R = -0.6
/** Where the lane begins for whoever comes out of that door. */
export const LANE = { x: 0.12, end: DOOR - 0.35 }

export function lane(): Piece {
  const object = new THREE.Group(), solid: THREE.BufferGeometry[] = [], paper: THREE.BufferGeometry[] = []; object.name = 'lane beyond'
  const stone = ['#868b89', '#949590', '#788285', '#8d897f'], tone = (i: number) => stone[Math.floor(noise(i) * 4)]!, mid = (L + R) / 2, wide = L - R
  // the floor: flagstones, steps, and the landing before the door
  for (let z = 16.62, i = 0; z < TURN; i++) { const d = 0.42 + 0.2 * noise(i + 3), split = R + wide * (0.35 + 0.3 * noise(i + 8)), to = Math.min(TURN, z + d); solid.push(box(tone(i), [split - R - 0.015, 0.12, to - z - 0.02], [(R + split) / 2, LOW - 0.06 + 0.012 * noise(i + 20), (z + to) / 2]), box(tone(i + 40), [L - split - 0.015, 0.12, to - z - 0.02], [(L + split) / 2, LOW - 0.06 + 0.012 * noise(i + 30), (z + to) / 2])); z = to }
  for (let i = 0; i < STEPS; i++) solid.push(box(tone(i + 60), [wide, 0.24, GO + 0.05], [mid, LOW + RISE * (i + 1) - 0.12, TURN + GO * (i + 0.5)], [0, 0, 0.012 * (noise(i + 70) - 0.5)]))
  solid.push(box('#6f7170', [wide, 0.2, DOOR + 1 - TOP], [mid, HIGH - 0.1, (TOP + DOOR + 1) / 2]))
  // a garden wall on either side: boards below, plaster over them, a row of tiles. It goes up with the steps
  for (const [x, s] of [[L, 1], [R, -1]] as const) for (const [from, to, y] of [[17.55, 19.3, LOW], [19.3, TURN + 0.1, LOW], [TURN + 0.1, 22.5, LOW + 0.7], [22.5, TOP, HIGH], [TOP, DOOR + 0.3, HIGH]] as const) {
    const m = (from + to) / 2, d = to - from, X = x + s * 0.09
    solid.push(box('#5a4338', [0.16, 1.75, d], [X, y + 0.05, m]), box('#9a8b72', [0.13, 0.95, d - 0.02], [X, y + 1.38, m]), box('#46332d', [0.19, 0.09, d], [X, y + 0.94, m]), box('#46332d', [0.2, 2.75, 0.13], [X, y + 0.52, from + 0.07]))
    solid.push(box('#4b5f68', [0.42, 0.05, d + 0.04], [X - 0.13, y + 1.9, m], [0, 0, 0.36]), box('#4b5f68', [0.42, 0.05, d + 0.04], [X + 0.13, y + 1.9, m], [0, 0, -0.36]), box('#3f5059', [0.12, 0.09, d + 0.06], [X, y + 2.0, m]))
    for (let z = from + 0.12; z < to; z += 0.24) solid.push(box('#566b73', [0.43, 0.05, 0.05], [X - 0.13, y + 1.925, z], [0, 0, 0.36]), box('#566b73', [0.43, 0.05, 0.05], [X + 0.13, y + 1.925, z], [0, 0, -0.36]))
  }
  // the door at the end: posts, a small roof, paper panes with somebody's lamp behind them
  const wood = '#6a4634', y = HIGH
  for (const x of [R + 0.06, L - 0.06]) solid.push(box(wood, [0.13, 2.2, 0.16], [x, y + 1.1, DOOR]))
  solid.push(box(wood, [wide, 0.14, 0.18], [mid, y + 2.05, DOOR]), box('#54382d', [wide - 0.2, 0.5, 0.07], [mid, y + 0.27, DOOR + 0.03]), box('#7a7d78', [wide, 0.1, 0.4], [mid, y + 0.03, DOOR - 0.2]))
  for (let i = 0; i < 3; i++) solid.push(box('#4b5f68', [wide + 0.7, 0.05, 0.34], [mid, y + 2.24 + i * 0.13, DOOR - 0.36 + i * 0.27], [-0.44, 0, 0]))
  for (let i = 0; i < 9; i++) solid.push(box('#566b73', [0.055, 0.055, 0.92], [mid - (wide + 0.6) / 2 + (i * (wide + 0.6)) / 8, y + 2.4, DOOR - 0.1], [-0.44, 0, 0]))
  for (let i = 0; i <= 6; i++) solid.push(box('#4a3027', [i % 3 ? 0.022 : 0.05, 1.5, 0.05], [mid - 0.57 + i * 0.19, y + 1.25, DOOR - 0.02])); for (let i = 1; i < 5; i++) solid.push(box('#4a3027', [1.14, 0.022, 0.04], [mid, y + 0.52 + i * 0.3, DOOR - 0.02]))
  paper.push(box('#ffb861', [1.16, 1.5, 0.02], [mid, y + 1.26, DOOR + 0.02]))
  // a paper lantern on the wall half way, and a lower one by the last steps on the other side
  const lamps: V3[] = [[L - 0.2, LOW + 1.5, 19.1], [R + 0.2, HIGH + 1.2, TOP + 0.1]]
  lamps.forEach(([x, h, z], i) => {
    const s = i ? -1 : 1, k = i ? 0.85 : 1; paper.push(turned('#ffc878', [[0.05, -0.17], [0.1, -0.15], [0.135, -0.07], [0.14, 0], [0.135, 0.07], [0.1, 0.15], [0.05, 0.17]].map(([a, b]) => [a! * k, b! * k] as [number, number]), [x, h, z], undefined, 14))
    solid.push(turned('#33262a', [[0, -0.2 * k], [0.065, -0.2 * k], [0.065, -0.16 * k], [0, -0.16 * k]], [x, h, z], undefined, 10), turned('#33262a', [[0, 0.2 * k], [0.065, 0.2 * k], [0.065, 0.16 * k], [0, 0.16 * k]], [x, h, z], undefined, 10), box('#33262a', [0.3, 0.03, 0.03], [x + s * 0.1, h + 0.28 * k, z]), box('#33262a', [0.012, 0.1, 0.012], [x, h + 0.23 * k, z]))
  })
  // a pot with something green at the turn, where one just sees it
  solid.push(turned('#8a5a44', [[0, 0], [0.11, 0], [0.15, 0.2], [0.16, 0.22], [0.13, 0.22], [0, 0.18]], [R + 0.22, LOW, 20.6], undefined, 12)); for (let i = 0; i < 9; i++) solid.push(turned('#4d7462', [[0, -0.09], [0.06, -0.05], [0.08, 0.01], [0.04, 0.08], [0, 0.1]], [R + 0.22 + 0.13 * (noise(i) - 0.5) * 2, LOW + 0.32 + 0.4 * noise(i + 5), 20.6 + 0.13 * (noise(i + 9) - 0.5) * 2], [0, i, 0.4], 6))

  const on: any = power.mul(morning.mul(0.85).oneMinus()), at = (v: V3, dz = 0) => new THREE.Vector3(v[0], v[1], v[2] + dz)
  const light = lampLight([{ at: at(lamps[0]!), colour: [1.25, 0.58, 0.22], reach: 1.9, level: on }, { at: at(lamps[1]!), colour: [1.2, 0.56, 0.22], reach: 1.2, level: on }, { at: new THREE.Vector3(mid, y + 1.2, DOOR - 0.7), colour: [1.1, 0.55, 0.22], reach: 1.1, level: on }], (vec3(0.34, 0.46, 0.58) as any).mul(propTint))
  const p: any = positionPlace, boards: any = float(1).sub(smoothstep(0.42, 0.49, p.z.mul(5.5).fract().sub(0.5).abs()).mul(0.35).mul(smoothstep(0.7, 0.9, normalPlace.x.abs()))), grain: any = mx_noise_float(vec3(p.x.mul(9), p.y.mul(3.2), p.z.mul(13))).mul(0.22).add(1)
  const m = new THREE.MeshBasicNodeMaterial(), lit: any = (vertexColor().rgb as any).mul(light).mul(boards).mul(grain), white: any = vec3(0.42, 0.56, 0.72).mul(0.62).add((light as any).mul(0.16))
  m.colorNode = mix(lit, white, smoothstep(0.35, 0.75, normalPlace.y.add(mx_noise_float(p.mul(6)).mul(0.22))).mul(snow as any).mul(0.92))
  const lamp = new THREE.MeshBasicNodeMaterial(), glows: any = mx_noise_float((positionLocal as any).mul(vec3(3, 4, 3))).mul(0.16).add(1); lamp.colorNode = mix(vec3(0.2, 0.17, 0.15), vec3(1.2, 0.6, 0.2).mul(glows).mul((vertexColor().g as any).mul(0.9).add(0.45)), on)
  // their light in the damp air, and what lies under them on the stones
  const halo = (w: number, h: number, v: V3, flat = false) => { const g = new THREE.PlaneGeometry(w, h); return (flat ? g.rotateX(-Math.PI / 2) : g).translate(...v) }
  const air = new THREE.Mesh(join([halo(1.5, 1.5, [lamps[0]![0], lamps[0]![1], lamps[0]![2] - 0.2]), halo(1.3, 1.3, [lamps[1]![0], lamps[1]![1], lamps[1]![2] - 0.2]), halo(2.2, 2.4, [mid, y + 1.1, DOOR - 0.6]), halo(1.5, 2.6, [mid + 0.2, LOW + 0.03, 19], true), halo(1.4, 1.4, [mid, HIGH + 0.02, DOOR - 0.8], true)]), glow((vec3(1, 0.48, 0.15) as any).mul(smoothstep(0.5, 0.03, uv().sub(0.5).length()).pow(2)).mul(0.3).mul(on))); air.renderOrder = 2; (air.material as THREE.Material).forceSinglePass = true
  object.add(new THREE.Mesh(join(solid), m), new THREE.Mesh(join(paper), lamp), air)
  return { object, look: [mid, 2.6, 19], mode(_n, _instant, s) { const open = s.night !== 9; openings.lane.value = open ? 1 : 0; object.visible = open } }
}
