import * as THREE from 'three/webgpu'
import { frames, PLACES } from '../../engine/frame'
import type { Place } from '../contracts'
import type { Built } from '../places'
import type { State } from '../story/engine'
import type { Ctx, MakePart, Part } from './types'
import { makeLight } from './light'
import { makeGlass } from './glass'
import { makeLife } from './life'
import { makeMoments } from './moments'

export type Wonder = {
  add(place: Built, state?: State): void
  enter(place: Built, state?: State, walked?: boolean): void
  /** One part has taken over the whole view. */ readonly alone: boolean
  event(name: string): void
  /** What waits out of sight for its moment. */ waiting(): THREE.Object3D[]
  update(dt: number, t: number, camera: THREE.PerspectiveCamera, state?: State): void
}
const makers: [string, MakePart][] = [['light', makeLight], ['glass', makeGlass], ['life', makeLife], ['moments', makeMoments]]

/** Everything that exists only to be gasped at. A part that breaks is dropped, and the game goes on without it. ?wonder=0 turns it all off, ?wonder=glass,life picks parts. */
export async function createWonder(given: Omit<Ctx, 'layer'>): Promise<Wonder> {
  const pick = new URLSearchParams(location.search).get('wonder'), parts = new Map<string, Part>(), layers = new Map<string, Map<Place, THREE.Group>>()
  const safe = (name: string, f: () => void) => { try { f() } catch (e) { console.error('wonder part dropped:', name, e); const p = parts.get(name); if (p) given.scene.remove(p.object); for (const g of layers.get(name)?.values() ?? []) g.removeFromParent(); parts.delete(name) } }
  await Promise.all(makers.map(async ([name, make]) => {
    if (pick !== null && !pick.split(',').includes(name)) return
    const own = new Map(PLACES.map((p) => { const g = new THREE.Group(); g.name = `${name} ${p}`; frames[p].group.add(g); return [p, g] as const })); layers.set(name, own)
    try { const p = await make({ ...given, layer: (p) => own.get(p)! }); given.scene.add(p.object); parts.set(name, p) } catch (e) { console.error('wonder part dropped:', name, e) }
  }))
  const each = (f: (p: Part) => void) => { for (const [name, p] of [...parts]) safe(name, () => f(p)) }
  const alone = () => [...parts].find(([, p]) => p.alone)?.[0]
  return { add: (b, s) => each((p) => p.add?.(b, s)), enter: (b, s, w) => each((p) => p.enter(b, s, w)), get alone() { return !!alone() }, event: (n) => each((p) => p.event(n)), waiting: () => { const p = parts.get('moments'); return p ? [p.object, ...layers.get('moments')!.values()] : [] }, update: (dt, t, c, s) => { each((p) => p.update(dt, t, c, s)); const solo = alone(); for (const [name, p] of parts) { p.object.visible = !solo || name === solo; for (const g of layers.get(name)!.values()) g.visible = p.object.visible } } }
}
