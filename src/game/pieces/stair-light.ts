// The shop's light on the stairs. Only light on the boards: steam up here hung in the air as flat sheets (note of 29 December).
import * as THREE from 'three/webgpu'
import { uniform, vec3 } from 'three/tsl'
import { glow, mesh, round } from './kit'

export function stairLight() {
  const object = new THREE.Group(), level = uniform(0), lamp = vec3(0.42, 0.22, 0.07).mul(level) /* the light of the candle that stands here on other nights */; object.name = 'stair light'
  // the first evening, before the shop has been seen: a pool on the landing, where the stairs begin
  const pool = mesh(new THREE.PlaneGeometry(1.7, 1.7), glow(lamp.mul(round()).mul(1.3))); pool.rotation.x = -Math.PI / 2; pool.position.set(0.95, 3.215, -3.85)
  // every evening: the shop's light on the boards at the foot, through the parted cloth
  const warm = uniform(0), foot = mesh(new THREE.PlaneGeometry(1.25, 1.5), glow(vec3(0.4, 0.19, 0.055).mul(warm).mul(round()).mul(0.5))); foot.rotation.x = -Math.PI / 2; foot.position.set(4, 0.022, -3.85); foot.visible = false
  object.add(pool, foot)
  return { object, update(on: boolean, dt: number, _t: number, lit = false) {
    warm.value += ((lit ? 1 : 0) - warm.value) * (1 - Math.exp(-dt * 1.2)); foot.visible = warm.value > 0.01
    level.value += ((on ? 1 : 0) - level.value) * (1 - Math.exp(-dt * 1.2)); pool.visible = level.value > 0.01
  } }
}
