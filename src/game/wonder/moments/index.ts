import * as THREE from 'three/webgpu'
import { worldToStreet } from '../../../engine/frame'
import type { MakePart } from '../types'
import { amount } from '../types'
import { twoFront, twoOrigin } from '../../look/two'
import { late, snowlight } from '../../look/late'
import { inkAndLeaf } from './leaf'
import { carp, type Swim } from './carp'
import { candle } from './candle'
import { growth } from './grow'
import { ride } from './ride'

const waters: Record<string, Swim[]> = {
  shop: [{ centre: [0, 2.42, 0.6], size: [3.1, 0.1, 1.9], pace: 0.34, start: 0.4, length: 0.72 }, { centre: [0.2, 2.36, 0.4], size: [2.4, 0.1, 1.5], pace: 0.29, start: 3.3, length: 0.6 }],
  street: [{ centre: [0.2, 7.6, 0.2], size: [6.2, 0.9, 3.6], pace: 1.15, start: 1.2, length: 2.6 }, { centre: [0.2, 6.2, 0.4], size: [5.2, 0.7, 4.2], pace: 1.0, start: 4.1, length: 2.1 }],
}
/** The story's own moments: two o'clock and the ink carp it leaves behind, the candle in the blackout, a room growing on the tower, and the train over the sea. */
export const makeMoments: MakePart = async ({ settings, camera, scene, layer }) => {
  const object = new THREE.Group(), leaf = inkAndLeaf(), light = candle(), grow = growth(), train = ride(layer('hill')); leaf.object.visible = false; layer('shop').add(leaf.object, light.object); object.add(grow.object, train.object)
  const glow = new THREE.Color(1, 1, 1), schools = Object.entries(waters).map(([place, list]) => ({ place, fish: list.map((w, i) => carp(w, i === 0)) })); for (const s of schools) for (const f of s.fish) layer(s.place as 'shop').add(f.object)
  let here = '', since = 99, painted = 0, away = 0, lit = false, warm: THREE.Color | undefined
  return {
    object,
    get alone() { return train.riding },
    add(b) { train.add(b) },
    enter(b, s, walked) { if (walked) { here = b.id; train.enter(b, s, true); return } here = b.id; warm = b.lights.warm.value; painted = s && (s.phase === 'two' || s.phase === 'break') && since > 6 ? 1 : 0; if (s?.fx === 'candle') lit = true; grow.stop(); train.enter(b, s) },
    event(name) {
      if (name === 'fx:two') { since = 0; painted = 0; if (here === 'shop') twoOrigin.value.set(0.35, 1.45, 2.4); else twoOrigin.value.copy(camera.position).applyMatrix4(worldToStreet) }
      if (name === 'fx:candle') lit = true
      if (name === 'fx:clear' || name === 'fx:blackout') lit = false
      if (name === 'fx:train') train.start()
      if (name.startsWith('room:')) { let room: THREE.Object3D | undefined; scene.traverse((o) => { if (o.name === 'room_' + name.slice(5)) room ??= o }); if (room) grow.start(room, camera) }
    },
    update(dt, t, cam, s) {
      { const on = s?.phase === 'break' && here === 'shop' && !s.fx && s.night !== 9 && s.night !== 13 ? 1 : 0 /* the window of night 9 and the stool of night 13 stay as they are */; late.value += (on - late.value) * (1 - Math.exp(-dt * (on ? 0.7 : 4))); if (!on && late.value < 0.004) late.value = 0
        snowlight.value = s?.night === 4 && s.weather === 'snow' && here === 'shop' && s.phase !== 'dusk' && s.phase !== 'dawn' ? 1 : 0 }
      since += dt; if (s?.phase === 'dusk' || s?.phase === 'dawn') lit = false; const still = settings.reducedMotion, strange = s?.phase === 'two' || s?.phase === 'break'
      leaf.object.visible = here === 'shop' && since < 8 && !still && twoFront.ink.value > -5; leaf.show.value = amount(settings)
      // The carp are painted in once the colour is back. They stay until the night thins out.
      const want = strange && since > 4.6 ? 1 : 0; painted += Math.sign(want - painted) * Math.min(Math.abs(want - painted), dt / 2.6)
      away = Math.max(0, Math.min(1, away + (here === 'tower' ? dt : -dt) / 0.7)) // their waters cross the stair of the tower: not while you are on it
      if (warm) glow.copy(warm); for (const c of schools) for (const f of c.fish) { f.lamp.value.copy(glow); f.update(dt, painted * (1 - away), still) }
      light.update(dt, t, lit, still, cam, (here === 'shop' || here === 'street') && (s?.fx === 'blackout' || s?.fx === 'candle'), here === 'shop'); grow.update(dt); train.update(dt, t, cam, still, amount(settings), s)
    },
  }
}
