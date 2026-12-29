// Runs the rooms, without a screen. index.ts gives it a picture, tools/game/rooms.mjs a player.
import type { Book } from '../story/parse.ts'
import type { State } from '../story/engine.ts'
import type { Sfx } from '../audio'
import { evening, towerOf } from './state.ts'
import { finished, plans } from './spots.ts'
import type { Ctx, Room, RoomId, Thing } from './kit.ts'
import { garden, herbsByKettle } from './garden.ts'
import { lost } from './lost.ts'
import { tea } from './tea.ts'
import { workshop } from './workshop.ts'
import { weaving, thanks } from './weaving.ts'
import { post } from './post.ts'
import { lookout } from './lookout.ts'

export const rooms: Record<RoomId, Room> = { garden, lost, tea, workshop, weaving, post, lookout }
const words = Object.assign({}, ...Object.values(rooms).map((r) => r.words ?? {})) as Record<string, { text: string; yen?: number }>

export type PlayHost = {
  state(): State; book: Book; settings(): { singlePress: boolean; reducedMotion: boolean }
  say(who: string, text: string): Promise<void>; wait(seconds: number): Promise<void>
  sound(name: Sfx): void; save(): void; gain(item: string): void; pay(yen: number): void
  guest(who: string, room: RoomId, spot: string | null): Promise<void>
  /** For the check: all rooms, finished or not. */ every?: boolean
}
export function createPlay(host: PlayHost) {
  let seen: Thing[] | null = null // what stands in the room, until something changes
  let others: [RoomId, Thing[]][] | null = null // and in every other room of the tower: it is seen through the doorway
  const stale = () => { seen = null; others = null }
  let hold: { id: string; u: number; down: boolean; thing: Thing } | null = null, acting = false, turn = 0, where: RoomId | 'shop' | null = null
  /** The world of one visit. After leaving or a new game, what was still going on simply never goes further. */
  function ctx(): Ctx {
    const s = host.state(), now = turn, room = where
    const live = <T>(p: Promise<T>) => new Promise<T>((done, fail) => p.then((v) => { if (now === turn) done(v) }, (e) => { if (now === turn) fail(e) }))
    return {
      s, t: towerOf(s), book: host.book, key: evening(s), still: host.settings().reducedMotion, held: (id) => (hold?.id === id ? hold.u : 0),
      say: (who, text) => live(host.say(who, text)), wait: (n) => live(host.wait(n)), sound: (n) => host.sound(n), save: () => { stale(); host.save() }, gain: (i) => host.gain(i), pay: (n) => host.pay(n),
      guest: (who, spot) => live(room && room !== 'shop' ? host.guest(who, room, spot) : Promise.resolve()),
    }
  }
  const open = (id: RoomId) => host.state().rooms.includes(id) && (host.every || finished.includes(id))
  const list = (at: typeof where): Thing[] => (at === 'shop' ? (open('garden') ? herbsByKettle(ctx()) : []) : at && open(at) ? rooms[at].things(ctx()) : [])
  const things = () => (where === 'shop' ? list(where) : (seen ??= list(where)))
  async function run(what: () => void | Promise<void>) {
    const now = ++turn; acting = true; stale()
    try { await what() } catch (e) { console.error('room', where, e) }
    if (now === turn) { acting = false; stale(); host.save() }
  }
  function finish(t: Thing) { hold = null; stale(); if (t.done) host.sound(t.done); if (t.act) void run(() => t.act!(ctx())) }
  return {
    get busy() { return acting || !!hold }, get acting() { return acting }, get where() { return where }, get holding() { return hold && { id: hold.id, u: hold.u } },
    open, things, stale,
    /** What stands in the rooms of the tower the player is not in, the same as when they are. */
    around: (): [RoomId, Thing[]][] => (others ??= (Object.keys(rooms) as RoomId[]).filter((id) => id !== where && open(id)).map((id) => [id, rooms[id].things({ ...ctx(), held: () => 0 })])),
    /** Which room a point of the tower is in. */
    at(x: number, y: number, z: number): RoomId | null { for (const [id, p] of Object.entries(plans) as [RoomId, (typeof plans)[RoomId]][]) { const b = p.box; if (open(id) && x > b[0] && z > b[1] && x < b[2] && z < b[3] && y > p.y - 0.3 && y < p.y + 2.2) return id } return null },
    /** The player is somewhere else now. */
    go(to: RoomId | 'shop' | null) {
      if (to === where && !(to === null && acting)) return
      turn++; hold = null; acting = false; where = to; stale()
      if (to && to !== 'shop' && open(to) && rooms[to].enter) void run(() => rooms[to].enter!(ctx()))
    },
    /** Forget what was going on: another game, or the title. */
    reset() { turn++; hold = null; acting = false; where = null; stale() },
    start(id: string) {
      if (hold || acting) return false
      const t = things().find((x) => x.id === id && x.label && x.act); if (!t) return false
      if (t.start) host.sound(t.start)
      if (t.hold) hold = { id, u: 0, down: true, thing: t }; else finish(t)
      return true
    },
    press(down: boolean) { if (hold) hold.down = down },
    cancel() { hold = null; seen = null },
    update(dt: number) {
      const h = hold; if (!h) return; seen = null
      if (h.down || host.settings().singlePress) h.u += dt / h.thing.hold!; else h.u -= dt * 2.5
      if (h.u <= 0) hold = null; else if (h.u >= 1) finish(h.thing)
    },
    /** Something this guest has been meaning to tell you. Once. */
    word(who: string): string | null {
      const s = host.state(); if (!s.tower) return null
      const t = towerOf(s), i = t.words.findIndex((w) => w.who === who && w.from <= s.night && words[w.id]); if (i < 0) return null
      const w = t.words.splice(i, 1)[0]!, k = words[w.id]!; t.said.push(w.id); if (k.yen) host.pay(k.yen); host.save(); return k.text
    },
    /** A cloth is a present, for whoever it is held out to. Everything else is the shop's business. */
    give(who: string, item: string): string | null {
      if (!this.gives(who, item)) return null
      towerOf(host.state()).weaving.given.push(who); return thanks[who]!
    },
    gives(who: string, item: string | undefined) { return item === 'cloth_woven' && !!thanks[who] && !host.state().tower?.weaving.given.includes(who)
    },
  }
}
export type Play = ReturnType<typeof createPlay>
