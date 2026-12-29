import * as THREE from 'three/webgpu'
import { mx_noise_float, smoothstep, uniform, uv, vec3 } from 'three/tsl'
import { frames, positionPlace } from '../../engine/frame'
import type { State } from '../story/engine'
import { propTint } from '../props'
import { box, drawn, glow, join, lampLight, lampMaterial, line, mesh, noise, paint, picture, round, turned, type Piece } from './kit'

/** Where things are at the halt on the mountain, in the coordinates of the hill. The line runs along x; the platform lies north of it. */
export const HALT = { train: [5.2, 0.56, 8.2] as const, top: 0.5, floor: [2.95, 5.9, 8.0, 6.98] as [number, number, number, number], step: [2.5, 6.05, 3.0, 6.9] as [number, number, number, number], off: [5.2, 6.62] as const }
/** 0 while the train stands there, 1 once it has gone and snow lies on the rails. */
export const buried = uniform(0)

/** Over the train's door: this one does not say where it goes. A plate on the board of the model, with a moon on it. In the train's own coordinates. */
function moonPlate(light: any) {
  const art = drawn(368, 96, (x) => {
    x.fillStyle = '#efe3c6'; x.fillRect(0, 0, 368, 96); for (let i = 0; i < 22; i++) { x.fillStyle = i % 2 ? '#b59a6c1c' : '#fff8e022'; x.beginPath(); x.ellipse(noise(i) * 368, noise(i + 30) * 96, 14 + 40 * noise(i + 3), 5 + 9 * noise(i + 6), 0, 0, 7); x.fill() }
    x.fillStyle = '#e0a03a'; x.strokeStyle = '#2c2a3a'; x.lineWidth = 3.5; x.lineJoin = 'round'; x.beginPath(); x.arc(180, 48, 34, -1.2, 2.05); x.bezierCurveTo(188, 74, 199, 42, 192.3, 16.3); x.closePath(); x.fill(); x.stroke()
    x.fillStyle = '#c8862c'; for (const [X, Y, r] of [[136, 34, 8], [112, 60, 5.5], [248, 62, 7], [272, 34, 5]] as const) { x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 - 1.571, k = i % 2 ? r * 0.36 : r; x.lineTo(X + Math.cos(a) * k, Y + Math.sin(a) * k) } x.fill() }
  })
  const o = new THREE.Mesh(new THREE.BoxGeometry(0.91, 0.24, 0.02), picture(art, light)); o.name = 'moon plate'; return o
}
const BOARD = [0, 1.905, -0.963] as const, MIDDLE = -2.2
export function trainBoard(): Piece {
  const object = new THREE.Group(), plate = moonPlate(propTint.mul(0.7)); plate.position.set(...BOARD)
  return { object, look: [0, 1.9, 0], mode() { if (plate.parent) return; frames.stop.group.traverse((o) => { if (!plate.parent && o.userData.bake === 'train') o.add(plate) }) } } // it comes and goes with the train
}
/** A halt nobody put on a map: planks, one lamp, a name board, and a bit of rail that ends in the snow. */
export function halt(/** Only as a place one can stand in: seen from the train, the train itself is not there. */ s?: State): Piece {
  const object = new THREE.Group(), g: THREE.BufferGeometry[] = [], white: THREE.BufferGeometry[] = [], iron: THREE.BufferGeometry[] = [], [x0, z0, x1, z1] = HALT.floor, top = HALT.top
  for (let i = 0; i < 22; i++) { const x = x0 + (i + 0.5) * ((x1 - x0) / 22), c = ['#7a5238', '#6b4631', '#85603f', '#5f4030'][Math.floor(noise(i) * 4)]!; g.push(box(c, [0.215, 0.06, z1 - z0 + 0.07 * noise(i + 5)], [x, top - 0.03 - 0.008 * noise(i + 9), (z0 + z1) / 2], [0, 0.012 * (noise(i + 3) - 0.5), 0])) }
  for (const z of [z0 + 0.1, z1 - 0.08]) g.push(box('#4a3228', [x1 - x0, 0.14, 0.09], [(x0 + x1) / 2, top - 0.13, z]))
  for (let i = 0; i < 6; i++) for (const z of [z0 + 0.1, z1 - 0.1]) g.push(box('#4a3228', [0.13, 0.62, 0.13], [x0 + 0.12 + i * 0.96, 0.16, z], [0, 0.1 * noise(i), 0]))
  g.push(box('#6b4631', [0.46, 0.09, 0.82], [2.74, 0.24, 6.46]), box('#4a3228', [0.4, 0.26, 0.7], [2.74, 0.08, 6.46]))
  // snow along the back of the planks and over the ends, trodden away where one walks
  const heap = (x: number, y: number, z: number, a: number, h: number, b: number) => { const s = new THREE.SphereGeometry(1, 14, 7, 0, 7, 0, Math.PI / 2), p = s.attributes.position!; for (let i = 0; i < p.count; i++) { const k = 1 + 0.16 * Math.sin(p.getX(i) * 5 + x * 9) + 0.12 * Math.sin(p.getZ(i) * 6 + z * 7); p.setXYZ(i, p.getX(i) * a * k, p.getY(i) * h, p.getZ(i) * b * k) } s.computeVertexNormals(); return paint(s.translate(x, y, z), '#dfe9f2', 0.02) }
  for (let i = 0; i < 9; i++) white.push(heap(x0 + 0.35 + i * 0.56, top - 0.01, z0 + 0.12 + 0.05 * noise(i), 0.42, 0.07 + 0.06 * noise(i + 2), 0.2))
  for (let i = 0; i < 12; i++) white.push(heap(x0 + 0.1 + i * 0.46, -0.03, z0 - 0.1, 0.4, 0.12 + 0.08 * noise(i + 7), 0.24))
  for (let i = 0; i < 9; i++) white.push(heap(1.35 + 0.18 * Math.sin(i * 2.4), -0.03, 7.35 + i * 0.22, 0.34, 0.2 + 0.12 * noise(i), 0.24)) // where the line stops
  // the rails, on sleepers that stick out of the snow; they run up into the bank to the east
  for (const z of [7.48, 8.92]) iron.push(line('#6f6470', [[1.5, 0.02, z], [5, 0.02, z], [8, 0.05, z], [10, 0.42, z], [12, 0.86, z]], 0.035, 40))
  for (let i = 0; i < 15; i++) g.push(box('#54392e', [0.2, 0.09, 1.95 + 0.12 * noise(i)], [1.75 + i * 0.52, -0.035 + 0.02 * noise(i + 1), 8.2], [0, 0.05 * (noise(i + 4) - 0.5), 0]))
  // the lamp on a crooked post, with a cap of snow
  const lx = 3.55, lz = 6.06; g.push(box('#5a3d2e', [0.12, 2.5, 0.12], [lx, 1.45, lz], [0, 0.1, 0.015]), box('#5a3d2e', [0.07, 0.07, 0.62], [lx, 2.58, lz + 0.22]), box('#4a3228', [0.05, 0.42, 0.05], [lx, 2.4, lz + 0.16], [0.7, 0, 0]))
  iron.push(turned('#356a62', [[0, 0.13], [0.05, 0.12], [0.24, 0], [0.22, -0.015], [0, 0.05]], [lx, 2.4, lz + 0.48])); white.push(heap(lx, 2.45, lz + 0.48, 0.17, 0.11, 0.17), heap(lx, 2.69, lz + 0.05, 0.1, 0.07, 0.12))
  // the name board, turned a little to whoever gets off
  const bx = 6.95, bz = 6.12; for (const s of [-1, 1]) g.push(box('#4a3228', [0.09, 1.6, 0.09], [bx + s * 0.66, 1.2, bz], [0, 0, s * 0.012])); g.push(box('#4a3228', [1.46, 0.07, 0.11], [bx, 1.93, bz]), box('#4a3228', [1.46, 0.06, 0.1], [bx, 1.22, bz]), box('#e8dcc0', [1.26, 0.66, 0.05], [bx, 1.575, bz])); for (let i = 0; i < 4; i++) white.push(heap(bx - 0.55 + i * 0.36, 1.955, bz, 0.28, 0.07 + 0.03 * noise(i), 0.1))
  const lamp = { at: new THREE.Vector3(lx, 2.3, lz + 0.5), colour: [2.1, 1.12, 0.46] as [number, number, number], reach: 1.5 }, light = lampLight([lamp], vec3(0.17, 0.225, 0.33)), p = positionPlace
  const grain = mx_noise_float(vec3(p.x.mul(16), p.y.mul(9), p.z.mul(3))).mul(0.16).add(1)
  object.add(mesh(join(g), lampMaterial(light.mul(grain)), 0.004), mesh(join(iron), lampMaterial(light), 0.003), mesh(join(white), lampMaterial(light)))
  const sign = drawn(504, 264, (x) => { x.fillStyle = '#efe3c6'; x.fillRect(0, 0, 504, 264); for (let i = 0; i < 26; i++) { x.fillStyle = i % 2 ? '#b59a6c1c' : '#fff8e022'; x.beginPath(); x.ellipse(noise(i) * 504, noise(i + 30) * 264, 14 + 50 * noise(i + 3), 8 + 16 * noise(i + 6), 0, 0, 7); x.fill() } x.textAlign = 'center'; x.fillStyle = '#2c2a3a'; x.font = '700 112px Maru'; x.fillText('山の上', 252, 128); x.font = '700 38px Maru'; x.fillText('Yamanoue', 252, 188); x.fillStyle = '#b0432e'; x.fillRect(18, 214, 468, 15) })
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.65), picture(sign, light)); face.position.set(bx, 1.575, bz + 0.027); const back = new THREE.Mesh(face.geometry, face.material); back.position.set(bx, 1.575, bz - 0.027); back.rotation.y = Math.PI; object.add(face, back)
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshBasicNodeMaterial({ color: '#ffe2a0' })); bulb.position.set(lx, 2.36, lz + 0.48); object.add(bulb)
  // its light on the snow and the planks, in two soft steps
  const q = uv().sub(0.5).length().add(mx_noise_float(vec3(uv().mul(9), 2)).mul(0.035)), pool = (w: number, y: number, x: number, z: number, k: number) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, w).rotateX(-Math.PI / 2), glow(vec3(1, 0.55, 0.2).mul(smoothstep(0.5, 0.36, q).mul(0.45).add(smoothstep(0.34, 0.1, q).mul(0.55))).mul(k))); o.position.set(x, y, z); o.renderOrder = 2; object.add(o) }
  pool(4.4, 0.03, lx - 0.4, lz - 0.3, 0.2); const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), glow(vec3(1, 0.6, 0.25).mul(round().pow(2)).mul(0.4))); halo.position.set(lx, 2.36, lz + 0.5); halo.renderOrder = 3; object.add(halo)
  // the snow that lies on the line when the train has gone
  const over: THREE.BufferGeometry[] = []; for (const z of [7.48, 8.92]) for (let i = 0; i < 22; i++) over.push(heap(1.7 + i * 0.36, -0.02, z + 0.03 * noise(i), 0.3, 0.085 + 0.03 * noise(i + z), 0.16)); for (let i = 0; i < 26; i++) over.push(heap(1.8 + noise(i) * 7.6, -0.05, 7.6 + noise(i + 50) * 1.2, 0.45, 0.09, 0.3))
  const blanket = mesh(join(over), lampMaterial(light)); object.add(blanket)
  const plate = s ? moonPlate(vec3(0.6, 0.54, 0.55)) : null; if (plate) { plate.position.set(HALT.train[0] - BOARD[0], HALT.train[1] + BOARD[1], HALT.train[2] - (BOARD[2] - MIDDLE)); plate.rotation.y = Math.PI; object.add(plate) }
  return { object, look: [lx, 2.2, lz + 0.4], update() { blanket.visible = buried.value > 0.5; if (plate) plate.visible = !blanket.visible } }
}
