// What is hot steams in their hands. One set of veils for the whole shop: there is one thing given at a time, and the newest has it.
import type * as T from 'three/webgpu'
import { steam } from '../../fx/steam'
import { propTint } from '../props'
import { kindOf } from './taste'

/** The same numbers as over the oden pot (places.ts), so it is a program the shop has made already; only smaller. */
const SIZE = 0.34
let veils: ReturnType<typeof steam> | null = null, owner: object | null = null
export function vapour(body: T.Group) {
  const me = {}; let mine: T.Object3D | null = null
  return { /** `o`: what they hold, or null. Its height is `tall`. */ on(o: T.Object3D | null, name: string, tall: number, dt: number, t: number) {
    const hot = o && /^(hot|bowl|warm)$/.test(kindOf(name))
    if (!hot) { mine = null; if (owner === me) { veils?.object.removeFromParent(); owner = null } return }
    if (owner !== me && owner && mine === o) return // somebody was given something after them: theirs steams
    mine = o; veils ??= steam({ width: 0.55, height: 0.75, density: 0.5, color: '#ffe0b8', light: propTint })
    if (owner !== me) { owner = me; body.parent!.add(veils.object); veils.object.scale.setScalar(SIZE); veils.object.renderOrder = 1 }
    veils.object.position.copy(o.position); veils.object.position.y += tall * 0.8; veils.update(dt, t)
  } }
}
