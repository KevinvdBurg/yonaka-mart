// How much water is in the air now, place by place. Everything that shows rain asks here: the streaks, the splashes, the rings on the road and in
// the river, the drops on the glass. When it stops raining they thin out one by one and are gone; nothing rains on after the weather has changed.
import type { InstancedMesh, Object3D } from 'three/webgpu'
import { rings } from '../fx/ripples'
import type { Place } from './contracts'

/** Seconds from the last cloud to the last drop, and from the first drop to a full shower. */
const DRY = 20, BEGIN = 2.5
const left: Partial<Record<Place, number>> = {}
/** 1 while it rains in this place, 0 when the last drop has fallen. */
export const wetness = (p: Place) => left[p] ?? 0
type Rained = { id: Place; rains: Object3D[] }
/** `falls`: does it rain there now. `dt` Infinity: at once, for somebody who was not there to see it stop. */
export function rainOn(places: Iterable<Rained>, falls: (p: Place) => boolean, dt: number) {
  for (const { id, rains } of places) {
    const was = left[id] ?? 0, now = (left[id] = falls(id) ? Math.min(1, was + dt / BEGIN) : Math.max(0, was - dt / DRY))
    if (id === 'street') rings.value = now
    for (const r of rains) { const m = r as InstancedMesh, all = (m.userData.all ??= m.count) as number; m.count = Math.max(1, Math.ceil(all * now)); m.visible = now > 0 }
  }
}
