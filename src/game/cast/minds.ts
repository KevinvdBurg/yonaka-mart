// What somebody who waits is busy with, so that a still without words shows why they stand there: the steam of the pot, the cards on
// the shelf, the window, the one beside them they know. They are half turned to it; you have their face when you come near or when they speak (index.ts).
import * as T from 'three/webgpu'
import { THINGS } from './faces'

const at = (p: readonly number[]) => new T.Vector3(p[0], p[1], p[2])
const POT = at(THINGS.pot), STEAMER = at(THINGS.steamer), ON_THE_FLOOR = [at(THINGS.shelf), new T.Vector3(2.3, 1.1, 1.3), at(THINGS.window), new T.Vector3(-3, 1.5, 3.6)]
/** The regulars and whoever works here: they know each other. */
const KNOWN = new Set(['office', 'student', 'nurse', 'taxi', 'granny', 'baker', 'singer', 'crane', 'clerk'])
type Mind = { id: string; object: T.Object3D; height: number }
const all = new Set<Mind>()
export function minding(id: string, object: T.Object3D, height: number) {
  const me: Mind = { id, object, height }, friend = new T.Vector3(); all.add(me)
  return {
    /** Null: nothing in particular. `counter`: they stand at it. */
    now(counter: boolean): T.Vector3 | null {
      if (object.userData.night === 11) return null // the party is laid out as a picture of its own
      const p = object.position; let by: Mind | null = null, near = 1.5
      if (KNOWN.has(id)) for (const o of all) { if (o === me || !KNOWN.has(o.id) || o.object.parent !== object.parent || !o.object.visible) continue; const d = o.object.position.distanceTo(p); if (d < near) { near = d; by = o } }
      if (by) return friend.copy(by.object.position).setY(by.object.position.y + by.height)
      if (counter) return p.x < 0.1 ? POT : STEAMER
      return ON_THE_FLOOR.reduce((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a))
    },
    gone() { all.delete(me) },
  }
}
/** From here on they have you beside them, and look up. */
export const BESIDE = 2.5
