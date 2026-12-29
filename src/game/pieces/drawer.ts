// The drawer of the till. The till itself is baked with the shop and always shut; this one stands in front of its front and slides.
import * as THREE from 'three/webgpu'
import { prop, solid } from '../props'
import { box, join, turned } from './kit'

const OUT = 0.17
export function tillDrawer() {
  const object = new THREE.Group(), slide = new THREE.Group(); object.position.set(1, 0.95, -1.66); object.add(slide); object.visible = false
  object.add(solid(box('#1c1519', [0.374, 0.07, 0.026], [0, 0.055, -0.212]), 0)) // the hole it comes out of
  const T = '#1f4a41', W = '#8a5530', w = '#a06a3c', long = 0.19, mid = -0.222 + long / 2
  slide.add(solid(join([
    box(T, [0.374, 0.068, 0.014], [0, 0.055, -0.227]), box('#3f7a66', [0.15, 0.011, 0.016], [0, 0.073, -0.24]), box('#c9a24a', [0.022, 0.022, 0.006], [-0.147, 0.053, -0.236]),
    box(W, [0.36, 0.005, long], [0, 0.027, mid]), box(w, [0.008, 0.036, long], [-0.176, 0.045, mid]), box(w, [0.008, 0.036, long], [0.176, 0.045, mid]),
    box(w, [0.006, 0.03, long], [-0.03, 0.043, mid]), box(w, [0.006, 0.03, long], [0.078, 0.043, mid]),
  ])))
  const money = new THREE.Group(), coins = prop('till_coins'); coins.scale.setScalar(0.78); coins.position.set(-0.102, 0.03, -0.145); coins.rotation.y = 0.2; money.add(coins)
  money.add(solid(join([box('#c9b98d', [0.074, 0.008, 0.13], [0.024, 0.034, -0.15], [0, 0.05, 0]), box('#b7c2a0', [0.074, 0.004, 0.13], [0.026, 0.041, -0.146], [0, -0.06, 0]), box('#cfae92', [0.068, 0.006, 0.13], [0.127, 0.033, -0.15], [0, -0.04, 0])]), 0.0018)); slide.add(money)
  // what was in it after the party: three acorns, a button and one real coin
  const nut = (x: number, z: number, r: number) => [turned('#9a6231', [[0, 0], [0.008, 0.004], [0.0095, 0.012], [0.006, 0.02], [0, 0.023]], [x, 0.031, z], [1.35, r, 0]), turned('#5f4229', [[0.0105, 0], [0.011, 0.004], [0.006, 0.009], [0, 0.01]], [x, 0.031, z], [-1.6, 0, r])]
  const party = solid(join([...nut(-0.13, -0.17, 0.3), ...nut(-0.1, -0.14, 2), ...nut(-0.085, -0.18, 4), turned('#c8372f', [[0, 0], [0.013, 0], [0.013, 0.004], [0, 0.005]], [0.024, 0.03, -0.17]), turned('#d8b04c', [[0, 0], [0.015, 0], [0.015, 0.003], [0, 0.004]], [0.127, 0.03, -0.16]), box('#f3ead2', [0.07, 0.002, 0.05], [0.026, 0.031, -0.12], [0, 0.2, 0])]), 0.0018); slide.add(party)
  let out = 0
  for (const c of slide.children) c.position.z -= 0.013
  return {
    object,
    /** `open`: it slides out, or shut. */
    update(dt: number, open: boolean, night: number) {
      if (!open && out < 0.002) { object.visible = false; out = 0; return }
      if (open && out === 0) { money.visible = night !== 9 && night !== 11; party.visible = night === 11 }
      out += ((open ? 1 : 0) - out) * (1 - Math.exp(-dt * (open ? 7 : 11))); object.visible = true; slide.position.z = -OUT * out
    },
  }
}
