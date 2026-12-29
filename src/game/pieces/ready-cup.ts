// The big kettle was filled before opening: on some evenings a cup of tea stands ready for the first one who comes in, as a clerk puts one down. Nobody gives it and nobody
// speaks of what it is worth. Only for those who come for something else: beside somebody who asks for tea it would look like the answer (tools/game/after-jobs.mjs holds that against the script).
import * as THREE from 'three/webgpu'
import { prop, propTint } from '../props'
import { steam } from '../../fx/steam'
import type { State } from '../story/engine'
import { left } from './table'

/** Night 2: whoever has an exam gets it by the window, once they sit there. The others find it on the counter. Night 9 has nobody, 3, 12 and 13 begin with somebody who may ask for tea. */
export const READY: Record<number, string> = { 2: 'student', 4: 'student', 6: 'office', 8: 'office', 14: 'office' }
const SILL = new THREE.Vector3(3.36, 0.872, 3.37), COUNTER = new THREE.Vector3(0, 0.951, -1.34)

export function readyCup() {
  const object = new THREE.Group(), full = prop('tea_cup'), drunk = prop('tea_cup'), heat = steam({ width: 0.55, height: 0.75, density: 0.5, color: '#ffe0b8', light: propTint }) // the numbers of the pot, so no new program (cast/vapour.ts)
  object.name = 'ready cup'; object.visible = false; left(drunk, 0); drunk.visible = false; full.rotation.y = drunk.rotation.y = 0.7; heat.object.position.y = 0.075; object.add(full, drunk, heat.object)
  let known: State | null = null, warm = 1; const way = new THREE.Vector3()
  /** `side`: how far from the middle of the counter this guest stands. */
  return { object, update(dt: number, t: number, s: State | undefined, eye: THREE.Vector3, ahead: THREE.Vector3, side: (who: string) => number) {
    const who = s && s.prep.includes('kettle') ? READY[s.night] : undefined; if (!s || !who) { object.visible = false; known = null; return }
    const here = s.people.some((p) => p.who === who && (s.night !== 2 || p.spot === 'seat')), key = 'kettle_' + s.night, fresh = known !== s; known = s
    const wanted = s.night === 2 ? here || !!s.facts[key] : s.phase === 'evening'
    const at = s.night === 2 ? SILL : COUNTER, x = s.night === 2 ? SILL.x : object.visible ? object.position.x : beside(side(who)); way.set(x, at.y, at.z).sub(eye)
    // it is there or it is gone, but never before your eyes: behind your back, or while the shelves are between
    const unseen = fresh || way.angleTo(ahead) > 1.15 || (s.night === 2 && eye.z < -0.9)
    if (wanted !== object.visible && unseen) { object.visible = wanted; object.position.set(x, at.y, at.z); warm = 1 }
    if (!object.visible) return
    if (here) s.facts[key] ??= true
    const done = (!!s.facts[key] && !here) || (s.night === 2 && s.phase !== 'evening')
    if (done !== drunk.visible && (unseen || done)) { drunk.visible = done; full.visible = !done }
    if (full.visible === drunk.visible) full.visible = !drunk.visible
    warm = done ? (fresh ? 0 : Math.max(0, warm - dt / 1.6)) : 1; heat.object.visible = warm > 0.01; heat.object.scale.set(0.2, 0.3 * warm + 0.001, 0.2); if (heat.object.visible) heat.update(dt, t)
  } }
}
/** At their elbow, on the side of the pot, clear of the bell and the chopsticks. */
const beside = (x: number) => (x > 0 ? x - 0.44 : x - 0.28)
