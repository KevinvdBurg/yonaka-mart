import * as THREE from 'three/webgpu'
import { float, mix, mx_noise_float, normalWorld, smoothstep, uv, vec3, uniform, vertexColor } from 'three/tsl'
import { candleFlame } from '../../../fx/flame'
import { sheet } from '../../../fx/common'
import { livingClock } from '../../../fx/clock'
import { frames, placeToStreet, positionPlace, worldToStreet } from '../../../engine/frame'
import { prop } from '../../props'
import { candleLight } from '../../look/by-candle'

/** What the candle's light will do to this point of the picture (look/two.ts), so that the candle itself can be painted under it.
 *  Without this its wax, saucer and flame stand a hand from the light and are all burnt to one white. */
const unlit = (c: any, much = 1) => {
  const here: any = placeToStreet(positionPlace), v = here.sub(candleLight.at), boost = vec3(1, 0.62, 0.3).mul(candleLight.glow).mul(mx_noise_float(here.mul(5)).mul(0.16).add(1)).mul(4.6).div(v.dot(v).mul(1.15).add(0.42))
  return c.div(boost.mul(much).add(1))
}

/** The stub of a candle, on the customers' side of the counter. It lights the room through `candleLight`. */
export function candle() {
  const object = new THREE.Group(); object.position.set(0.56, 0.95, -1.44); object.visible = false
  const AXIS = -0.0115 // the model is centred on its box, and the handle of the saucer sticks out to one side
  const fire = candleFlame(0.096); fire.object.position.set(AXIS, 0.127, 0); fire.object.renderOrder = 6
  const m = sheet({ blending: THREE.AdditiveBlending }), r = uv().sub(0.5).length().mul(2), k = uniform(1); m.colorNode = vec3(1, 0.5, 0.16).mul(smoothstep(1, 0, r).pow(2.4)).mul(0.65).mul(k)
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), m); halo.position.set(AXIS, 0.165, 0); halo.renderOrder = 5; object.add(fire.object, halo)
  // wax and brass, painted: lit from above by their own flame, the wax glowing a little where it is thin at the top
  const paint = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), up: any = positionPlace.y.sub(0.95), n: any = normalWorld
  const tone: any = mix(float(0.36), float(0.8), smoothstep(-0.2, 0.9, n.y.add(n.z.mul(0.35)).add(n.x.mul(-0.25)))).add(smoothstep(0.045, 0.112, up).mul(0.42))
  paint.colorNode = unlit((vertexColor() as any).rgb.mul(tone).mul(mix(vec3(1.35, 0.82, 0.5), vec3(1.8, 1.02, 0.45), smoothstep(0.05, 0.11, up))).mul(mx_noise_float(positionPlace.mul(70)).mul(0.07).add(1)), 0.45)
  let level = 0, built = false; const turned = new THREE.Quaternion()
  return {
    object,
    /** `out`: the power is out where the player is, or in the shop before them. */
    update(dt: number, t: number, lit: boolean, still: boolean, camera: THREE.Camera, out = false, inside = false) {
      { const L = candleLight; L.dark.value += ((out ? 1 : 0) - L.dark.value) * (1 - Math.exp(-dt * (out ? 9 : 4))); if (!out && L.dark.value < 0.004) L.dark.value = 0; L.inside.value += ((inside ? 1 : 0) - L.inside.value) * (1 - Math.exp(-dt * 4)); if (L.dark.value) L.eye.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(worldToStreet) }
      // `dt` is 0 while the game is paused: this is the one place in reach that hears of it every frame
      if (!still) { livingClock.value += dt; fire.clock.value = t }
      if (lit && !built) { built = true; const body = prop('candle', true); (body.children[0] as THREE.Mesh).material = paint; body.traverse((o) => { const mesh = o as THREE.Mesh; if (mesh.isMesh) mesh.renderOrder = 3 }); object.add(body) }
      level += ((lit ? 1 : 0) - level) * (1 - Math.exp(-dt * (lit ? 2.2 : 6))); if (level < 0.004) { level = 0; object.visible = false; candleLight.glow.value = 0; return }
      object.visible = true; const f = still ? 1 : 1 + 0.05 * Math.sin(t * 2.3) * Math.sin(t * 0.9) + 0.035 * Math.sin(t * 4.1 + Math.sin(t * 1.3) * 2) /* slow and small: the whole shop moves with it */
      candleLight.glow.value = level * f; k.value = level * f; halo.quaternion.copy(camera.quaternion).premultiply(turned.setFromRotationMatrix(frames.shop.inv)); fire.object.scale.setScalar(0.35 + 0.65 * level)
      candleLight.at.value.set(object.position.x + (still ? 0 : Math.sin(t * 1.9) * 0.008), object.position.y + 0.2, object.position.z + (still ? 0 : Math.sin(t * 1.4) * 0.008)).applyMatrix4(frames.shop.toStreet)
    },
  }
}
