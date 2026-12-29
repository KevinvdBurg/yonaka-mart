// What the tower remembers. One optional field in the save, `tower`; saves from before it have none.
import type { State } from '../story/engine.ts'

/** Something a guest will say when you next greet them. The words themselves live in the room files. */
export type Word = { who: string; id: string; from: number }
export type Tower = {
  v: 1
  garden: { key: number; cut: string[]; count: number; ready: { night: number; herbs: string[]; cups: number } | null }
  lost: { key: number; held: string; found: string[] }
  tea: { key: number; a: string; b: string; line: number; heard: string[]; count: number }
  workshop: { key: number; job: string; step: number; mended: string[] }
  weaving: { key: number; wool: string; rows: number; cloths: string[]; given: string[]; crane: number }
  post: { key: number; card: string; sent: { id: string; key: number }[]; read: string[] }
  lookout: { key: number; lit: number; count: number }
  words: Word[]; said: string[]
}
export const freshTower = (): Tower => ({
  v: 1,
  garden: { key: 0, cut: [], count: 0, ready: null },
  lost: { key: 0, held: '', found: [] },
  tea: { key: 0, a: '', b: '', line: -1, heard: [], count: 0 },
  workshop: { key: 0, job: '', step: 0, mended: [] },
  weaving: { key: 0, wool: '', rows: 0, cloths: [], given: [], crane: 0 },
  post: { key: 0, card: '', sent: [], read: [] },
  lookout: { key: 0, lit: 0, count: 0 },
  words: [], said: [],
})

type Bag = Record<string, unknown>
const bag = (x: unknown): Bag => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Bag) : {})
const num = (x: unknown, low = 0) => (Number.isSafeInteger(x) && Number(x) >= low ? Number(x) : low)
const text = (x: unknown) => (typeof x === 'string' ? x : '')
const texts = (x: unknown) => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : [])

/** Whatever a save holds, the rooms get a complete record. A damaged part starts again; the night is never lost over it. */
export function repairTower(x: unknown): Tower {
  const t = bag(x), g = bag(t.garden), l = bag(t.lost), e = bag(t.tea), w = bag(t.workshop), v = bag(t.weaving), p = bag(t.post), o = bag(t.lookout), r = bag(g.ready)
  return {
    v: 1,
    garden: { key: num(g.key), cut: texts(g.cut).slice(0, 2), count: num(g.count), ready: g.ready ? { night: num(r.night), herbs: texts(r.herbs), cups: num(r.cups) } : null },
    lost: { key: num(l.key), held: text(l.held), found: texts(l.found) },
    tea: { key: num(e.key), a: text(e.a), b: text(e.b), line: num(e.line, -1), heard: texts(e.heard), count: num(e.count) },
    workshop: { key: num(w.key), job: text(w.job), step: Math.min(3, num(w.step)), mended: texts(w.mended) },
    weaving: { key: num(v.key), wool: text(v.wool), rows: num(v.rows), cloths: texts(v.cloths), given: texts(v.given), crane: num(v.crane) },
    post: { key: num(p.key), card: text(p.card), sent: (Array.isArray(p.sent) ? p.sent : []).map(bag).filter((c) => text(c.id)).map((c) => ({ id: text(c.id), key: num(c.key) })), read: texts(p.read) },
    lookout: { key: num(o.key), lit: num(o.lit), count: num(o.count) },
    words: (Array.isArray(t.words) ? t.words : []).map(bag).filter((c) => text(c.who) && text(c.id)).map((c) => ({ who: text(c.who), id: text(c.id), from: num(c.from) })),
    said: texts(t.said),
  }
}
export const towerOf = (s: State): Tower => (s.tower ??= freshTower())

/** The evening a visit is for. Dawn and the dusk after it belong to the same one, so a room has one job between two evenings. */
export const evening = (s: State) => (s.phase === 'dusk' ? s.night : s.night + 1)
