import type { Group, Object3D, PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu'
import type { Place, Settings } from '../contracts'
import type { Built } from '../places'
import type { State } from '../story/engine'

export type Ctx = {
  renderer: WebGPURenderer; scene: Scene; camera: PerspectiveCamera; settings: Settings
  /** A group of this part that stands in a place, in that place's own coordinates. */
  layer(place: Place): Group
}
/** One part of the wonder layer. `object` is added to the scene once and holds what belongs to no place; the rest goes in `ctx.layer(place)`. */
export type Part = {
  object: Object3D
  /** True while this part has taken over the whole view. The other parts are hidden until it is false again. */
  readonly alone?: boolean
  /** A place has been loaded. Runs once for each place, before the player can see it. */
  add?(place: Built, state?: State): void
  /** The player is in this place from now on: after a jump, or because they walked in. When `walked`, nothing on screen may change. */
  enter(place: Built, state?: State, walked?: boolean): void
  /** 'fx:two' | 'fx:fog' | 'fx:blackout' | 'fx:candle' | 'fx:showa' | 'fx:stool' | 'fx:train' | 'fx:paint' | 'fx:parade' | 'fx:clear' | 'room:<id>' | 'give' */
  event(name: string): void
  /** Every frame, just before drawing. dt is 0 while paused. */
  update(dt: number, t: number, camera: PerspectiveCamera, state?: State): void
}
export type MakePart = (ctx: Ctx) => Promise<Part>
/** 0.35, 0.7 or 1: multiply particle counts by this. Read it every frame, the player can change it. */
export const amount = (s: Settings) => ({ low: 0.35, medium: 0.7, high: 1 })[s.quality]
