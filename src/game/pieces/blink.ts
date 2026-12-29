// Night 3 (n03.night, n3_bell): the lamp of the sign is flicked, and the fog in front of the window goes light and dark with it.
import * as THREE from 'three/webgpu'
import { uniform, vec3 } from 'three/tsl'
import { glow, round, type Piece } from './kit'

export function signBlink(): Piece {
  const object = new THREE.Group(), lit = uniform(0); object.position.set(3, 1.6, 3.68)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.2), glow(vec3(1, 0.72, 0.36).mul(round()).mul(lit))); m.renderOrder = 4; object.add(m)
  let t = 0
  return { object, look: [0, 0, 0], mode: () => { t = 0 }, update(dt) { t += dt; const goal = t < 2.6 && t % 1.3 > 0.45 ? 1.1 : 0; lit.value += (goal - lit.value) * (1 - Math.exp(-dt * 14)) } }
}
