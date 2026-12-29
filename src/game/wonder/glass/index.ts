import * as THREE from 'three/webgpu'
import type { Built } from '../../places'
import type { MakePart } from '../types'
import { eyeIn, frames, perPlace } from '../../../engine/frame'
import { indoor } from '../../world'
import { hutLit, weatherAt } from '../../places'
import { wetness } from '../../wet'
import { doorLeaf, hutFront, hutLeft, roomWindow, sheetGeometry, shopFront, trainSide, type Sheet } from './panes'
import { glassMaterial, glassState, type Lamp } from './shader'

// Figures sort themselves with orders down to about -1e14 and write no depth, so the glass must be drawn before them. What is on
// the far side of a shop or bedroom window has to be there before the glass can bend it: world.ts sorts by that, and knows these by userData.window.
const GLASS = -1e16
const shopLamps: Lamp[] = [[-2.3, 2.31, 1.05, 0.2, 0.23, 0], [0, 2.42, 2.2, 0.19, 0.2, 1], [2.3, 2.31, 1.05, 0.2, 0.23, 0], [-3.2, 2.37, -0.55, 0.15, 0.17, 1], [3.2, 2.37, -0.55, 0.15, 0.17, 1]]
type Pane = { mesh: THREE.Mesh; copy: boolean; follow?: THREE.Object3D }

export const makeGlass: MakePart = async ({ settings, layer, camera }) => {
  const object = new THREE.Group(), s = glassState(), places = new Map<string, { group: THREE.Group; panes: Pane[] }>()
  object.name = 'glass'
  const made = new Map<string, THREE.Material>()
  // the shop's and the bedroom's glass is looked at from both sides; the hut's and the train's only from the cold one
  perPlace(s.outside, (f) => (f && (f.id === 'shop' || f.id === 'room') ? 1 - indoor.value : 1)); perPlace(s.mirror, (f) => (f?.id === 'shop' ? indoor.value * (eyeIn('shop', camera).z < 3.6 ? 1 : 0) : 0))
  perPlace(s.lamp, (f) => (f?.id === 'hill' ? hutLit.value : 1))
  const material = (copy: boolean, lamps: boolean) => { const k = `${copy}${lamps}`; let m = made.get(k); if (!m) made.set(k, (m = glassMaterial(s, lamps ? shopLamps : [], copy))); return m }
  let any: Built | undefined, here: Built['id'] = 'street', low = false, back = -1, first = true

  const build = (place: Built) => {
    const group = new THREE.Group(), panes: Pane[] = []; let seed = 3
    const add = (sheet: Sheet, copy: boolean, follow?: THREE.Object3D) => {
      const mesh = new THREE.Mesh(sheetGeometry(sheet.lights, seed)); seed += sheet.lights.length + 5
      mesh.position.set(...sheet.at); mesh.rotation.y = sheet.turn; mesh.renderOrder = GLASS; mesh.userData.window = place.id === 'shop' || place.id === 'room'; group.add(mesh); panes.push({ mesh, copy, follow }); return mesh
    }
    if (place.id === 'shop') { add(shopFront, true); for (const n of ['doorL', 'doorR']) if (place.live[n]) add(doorLeaf, true, place.live[n]) }
    if (place.id === 'room') add(roomWindow, true)
    if (place.id === 'stop' && place.train) add(trainSide, true, place.train).userData.off = [0, 0, -1.142]
    if (place.id === 'hill') {
      const hut = new THREE.Group(); hut.position.set(5.1, 0.454, -0.1); hut.rotation.y = (-24 * Math.PI) / 180; group.add(hut)
      const f = add(hutFront, true), l = add(hutLeft, true); hut.add(f, l); f.position.set(-0.55, 1.27, 0.735); l.position.set(-1.055, 1.29, 0); l.rotation.y = -Math.PI / 2
    }
    layer(place.id).add(group); return { group, panes }
  }
  const dress = () => { low = settings.quality === 'low'; for (const [id, p] of places) for (const { mesh, copy } of p.panes) mesh.material = material(copy && !low, id === 'shop') }

  return {
    object,
    add(place) { any ??= place; if (!places.has(place.id)) { places.set(place.id, build(place)); dress() } },
    enter(place, _s, walked) { here = place.id; if (!walked) first = true },
    event(name) { if (name === 'fx:two') back = 0 },
    update(dt, _t, _camera, state) {
      if (!any) return
      if (low !== (settings.quality === 'low')) dress()
      const w = state ? weatherAt(here, state) : 'rain', dawn = state?.phase === 'dawn', drops = state ? wetness(here === 'shop' || here === 'room' || here === 'tower' ? 'street' : here) : 1, rain = drops > 0.5, snow = w === 'snow'
      const k = first ? 1 : 1 - Math.exp(-dt * 0.55), to = (u: { value: number }, v: number) => { u.value += (v - u.value) * k }; first = false
      to(s.runners, drops * ({ storm: 1, drizzle: 0.45 }[w] ?? 0.78)); to(s.beads, drops * 0.72) // no rain, no drops: they dry up as the last of it falls
      to(s.mist, rain ? 0.85 : snow ? 0.9 : dawn ? 0.12 : w === 'fog' ? 1.2 : 1); to(s.frost, snow ? 1 : 0); to(s.gold, dawn ? 1 : 0)
      s.warm.value.copy(any.lights.warm.value); s.cool.value.copy(any.lights.cool.value)
      // two o'clock: the water stops, thinks, climbs a little, and falls again
      let rate = settings.reducedMotion ? 0.3 : 1
      if (back >= 0) {
        back += dt; const ease = (a: number, b: number) => { const u = Math.min(1, Math.max(0, (back - a) / (b - a))); return u * u * (3 - 2 * u) }
        rate *= 1 - ease(0, 0.5) + ease(3.9, 5.2); if (!settings.reducedMotion) rate -= 5 * ease(1.5, 2.1) * (1 - ease(2.7, 3.4)); if (back > 5.2) back = -1
      }
      s.clock.value += dt * rate; s.slow.value += dt * (settings.reducedMotion ? 0.3 : 1)
      for (const [id, p] of places) for (const { mesh, follow } of p.panes) {
        if (!follow) continue
        const o = mesh.userData.off as [number, number, number] | undefined
        follow.getWorldPosition(mesh.position).applyMatrix4(frames[id as keyof typeof frames].inv); if (o) mesh.position.add({ x: o[0], y: o[1], z: o[2] } as THREE.Vector3)
        mesh.visible = follow.visible
      }
    },
  }
}
