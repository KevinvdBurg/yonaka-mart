// What a room is made of. Rooms say what stands where and what happens when it is touched; play.ts runs them and draw.ts shows them.
import type { Book } from '../story/parse.ts'
import type { State } from '../story/engine.ts'
import type { Sfx } from '../audio'
import type { Tower } from './state.ts'

export type RoomId = 'garden' | 'lost' | 'tea' | 'workshop' | 'weaving' | 'post' | 'lookout'
/** What something looks like: a model from game_props, a shape made in shapes.ts, or a painted card. */
export type Looks =
  | { prop: string; /** Only its shadow, on paper. */ dark?: boolean } | { shape: string; tint?: string }
  | { shadow: string; high: number; cut?: number } | { face: string }
export type Thing = {
  id: string; /** A name from spots.ts. */ spot: string; look: Looks | null
  /** From the spot, in metres, along the axes of the tower. */ off?: [number, number, number]; /** On top of the way the spot faces. */ turn?: [number, number, number]; size?: number
  /** What the prompt says. Without it, nothing can be done with it. */ label?: string | null
  /** Seconds of holding. Letting go early lets it slip back. */ hold?: number
  reach?: number; wide?: number
  /** Moves a little while something is being told. */ stir?: boolean
  start?: Sfx; done?: Sfx; act?: (c: Ctx) => void | Promise<void>
}
export type Ctx = {
  s: State; t: Tower; book: Book; /** The evening this visit is for. */ key: number
  /** No movement for its own sake. */ still: boolean
  /** How far a held thing has come, 0..1. */ held(id: string): number
  /** A line. In (brackets) it is seen, not spoken. */ say(who: string, text: string): Promise<void>
  wait(seconds: number): Promise<void>; sound(name: Sfx): void; save(): void
  gain(item: string): void; pay(yen: number): void
  /** Somebody stands at this spot, or no longer. */ guest(who: string, spot: string | null): Promise<void>
}
export type Room = {
  id: RoomId; things(c: Ctx): Thing[]
  /** The player walks in. */ enter?(c: Ctx): void | Promise<void>
  /** Told once by a guest, by the id it was promised under. */ words?: Record<string, { text: string; yen?: number }>
}
/** Let somebody mention it the next time you say good evening. */
export function promise(c: Ctx, who: string, id: string) {
  if (c.t.said.includes(id) || c.t.words.some((w) => w.id === id)) return
  c.t.words.push({ who, id, from: c.key })
}
/** The three around a thing, always in the same order for the same evening. */
export function turnBy<T>(list: T[], n: number): T[] { const k = list.length ? n % list.length : 0; return [...list.slice(k), ...list.slice(0, k)] }
