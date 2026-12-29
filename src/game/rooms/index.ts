// The rooms in the tower, as game.ts sees them: enter a place, hots to aim at, update every frame.
import { cardProp } from './post'
import * as THREE from 'three/webgpu'
import type { Place } from '../contracts'
import { presentationScale, prop } from '../props'
import { createPlay, type PlayHost } from './play'
import { plans, shopSpots, type Spot } from './spots'
import { faceCard, shadowCard, shadowThing } from './cards'
import { shape } from './shapes'
import { dye } from './weaving'
import { towerOf } from './state'
import type { Looks, RoomId, Thing } from './kit'

export { finished } from './spots'
type Hot = { id: string; at: THREE.Vector3; reach: number; wide?: number; label: () => string | null; act: () => void }
export type RoomsHost = Omit<PlayHost, 'guest' | 'every'> & {
  /** Somebody comes to stand here, in tower coordinates, looking that way; null sends them off. */ guest(who: string, at: { x: number; y: number; z: number; yaw: number; /** On a cushion on the floor. */ kneel?: boolean } | null): Promise<void>
}
const build = (l: Looks) => {
  if ('shape' in l) return shape(l.shape, l.tint)
  if ('shadow' in l) return shadowCard(l.shadow, l.high, l.cut)
  if ('face' in l) return faceCard(l.face)
  const g = prop(l.prop); g.scale.setScalar(presentationScale(l.prop)); return l.dark ? shadowThing(g) : g
}
export function createRooms(host: RoomsHost) {
  /** Hang these in the frames of the two places. */
  const loose = { tower: new THREE.Group(), shop: new THREE.Group() }; loose.tower.name = 'rooms tower'; loose.shop.name = 'rooms shop'
  const spot = (room: RoomId | 'shop', name: string): Spot => (room === 'shop' ? shopSpots : plans[room].spots)[name]!
  const play = createPlay({ ...host, guest: (who, room, name) => { const p = name ? spot(room, name) : null; return host.guest(who, p && { x: p[0], y: p[1], z: p[2], yaw: p[3] ?? 0, kneel: name!.startsWith('seat') }) } })
  type Shown = { key: string; room: RoomId | 'shop'; o: THREE.Group; inner: THREE.Object3D; hot: Hot; thing: Thing }
  const shown = new Map<string, Shown>(); let place: Place | 'tower' | null = null, hots: Hot[] = [], drawn: Thing[] | null = null, beyond: [RoomId, Thing[]][] | null = null, waiting = false
  const none: [RoomId, Thing[]][] = []
  const drop = (x: Shown) => { x.o.removeFromParent(); (x.inner.userData.free as (() => void) | undefined)?.() }
  function draw() {
    const here = play.where, list = here ? play.things() : [], rest = place ? play.around() : none; if (list === drawn && rest === beyond && !waiting) return
    drawn = list; beyond = rest; waiting = false; const now = new Set<string>(), t0 = performance.now(); hots = []
    for (const [room, of] of [...(here ? [[here, list] as const] : []), ...rest]) for (const t of of) {
      const id = room + ' ' + t.id, key = JSON.stringify(t.look), mine = room === here; now.add(id); let x = shown.get(id)
      if (x && x.key !== key) { drop(x); shown.delete(id); x = undefined }
      if (!x) {
        // the room you are in is made at once; the others a little each frame
        if (!mine && performance.now() - t0 > 4) { waiting = true; continue }
        const o = new THREE.Group(), inner = t.look ? build(t.look) : new THREE.Group(), base = inner.scale.x; o.name = id; inner.userData.base = base; o.rotation.order = 'YXZ'; o.add(inner); loose[room === 'shop' ? 'shop' : 'tower'].add(o)
        const hot: Hot = { id: 'room:' + t.id, at: new THREE.Vector3(), reach: 2.4, label: () => (play.busy ? null : shown.get(id)?.thing.label ?? null), act: () => { play.start(t.id); draw() } }
        shown.set(id, (x = { key, room, o, inner, hot, thing: t }))
      }
      x.thing = t; const p = spot(room, t.spot), off = t.off ?? [0, 0, 0], r = t.turn ?? [0, 0, 0]
      x.o.position.set(p[0] + off[0], p[1] + off[1], p[2] + off[2]); x.o.rotation.set(r[0], (p[3] ?? 0) + r[1], r[2]); x.inner.scale.setScalar((x.inner.userData.base as number) * (t.size ?? 1))
      x.hot.at.copy(x.o.position); if (t.look && !('shape' in t.look && /^(cord|loop|shuttle|bundle)/.test(t.look.shape))) x.hot.at.y += 0.07
      x.hot.reach = t.reach ?? 2.4; if (t.wide) x.hot.wide = t.wide
      if (mine && t.label && t.act) hots.push(x.hot)
    }
    for (const [id, x] of shown) if (!now.has(id)) { drop(x); shown.delete(id) }
  }
  return {
    loose,
    /** The player is in this place now, or the evening has moved on in it. */
    enter(to: Place | 'tower') { place = to; if (to === 'shop') play.go('shop'); else if (to !== 'tower') play.go(null); play.stale(); drawn = null; draw() },
    /** Another game, or the title. */
    reset() { play.reset(); place = null; drawn = null; draw() },
    hots: () => hots,
    /** `feet`: where the player stands, in the coordinates of the place they are in. */
    update(dt: number, t: number, feet: { x: number; y: number; z: number }) {
      if (place === 'tower') { const room = play.at(feet.x, feet.y, feet.z); if (room !== play.where && !play.busy) play.go(room) }
      play.update(dt); draw()
      const stir = play.acting && !host.settings().reducedMotion
      for (const x of shown.values()) if (x.thing.stir) { const on = stir && x.room === play.where; x.inner.rotation.z = on ? 0.035 * Math.sin(t * 2.6) : 0; x.inner.position.x = on ? 0.03 * Math.sin(t * 1.7) : 0 }
    },
    /** True while a room has the player's hands or attention: they stand still. */
    get busy() { return play.busy },
    /** True while something is being held. */ get holding() { return !!play.holding },
    /** What the player walks about with in the room: the card on its way to the slot, the thing somebody lost. */
    get carrying() { const t = towerOf(host.state()); if (play.where === 'lost' && t.lost.held) return t.lost.held /* also while it is held out */; return play.holding ? null : play.where === 'post' && t.post.card ? cardProp(t.post.card) : null },
    press: (down: boolean) => play.press(down), cancel: () => play.cancel(),
    /** The cloth from the loom, folded, to hold or to be held. */
    cloth: () => shape('folded', dye(towerOf(host.state()).weaving.cloths)),
    /** The one the crane wove. */
    white: () => shape('threaded', '#f6f1e6'),
    /** The same cloth round somebody's shoulders: a white towel, in its colour. */
    dyed<T extends THREE.Object3D>(o: T): T {
      const c = new THREE.Color(dye(towerOf(host.state()).weaving.cloths))
      o.traverse((m) => { const a = m instanceof THREE.Mesh && m.geometry.attributes.color; if (a) for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * c.r, a.getY(i) * c.g, a.getZ(i) * c.b) }); return o
    },
    open: play.open, word: play.word, gives: (who: string, item?: string) => play.gives(who, item), give: (who: string, item: string) => play.give(who, item),
  }
}
export type Rooms = ReturnType<typeof createRooms>
