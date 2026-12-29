// Who the player has served, and who is coming. Both are read from the save and the night script; there is no second list to keep up.
import type { Beat, Book } from '../story/parse.ts'
import { test, type State } from '../story/engine.ts'

/** They live in the house, so they are not guests. */
const live = (s: State) => new Set(['me', '_', 'kasa', 'zashiki', ...(s.facts.coworker ? ['crane'] : [])])

/** Everybody who has taken something from the player's hands. Older saves did not count that, so there it is read from the nights behind them: who came, and wanted something. */
export function served(s: State, book: Book): string[] {
  const out = new Set(Object.keys(s.stats).filter((k) => /^served\.\D/.test(k) /* served.7 is how the book counts a night */).map((k) => k.slice(7)))
  for (const k of Object.keys(s.stats)) {
    const m = /^came\.(\d+)\.(\w+)$/.exec(k)
    if (!m || Number(m[1]) >= s.night || out.has(m[2]!)) continue
    if (wants(book, 'n' + m[1]).has(m[2]!) || (!cast(book, 'n' + m[1]).has(m[2]!) && s.used.some((id) => wants(book, id).has(m[2]!)))) out.add(m[2]!)
  }
  return [...out].sort()
}
const within = (book: Book, id: string) => Object.entries(book.blocks).filter(([b]) => b === id || b.startsWith(id + '/')).flatMap(([, beats]) => beats)
const wants = (book: Book, id: string) => new Set(within(book, id).flatMap((b) => (b.t === 'want' ? [b.who] : [])))
const cast = (book: Book, id: string) => new Set(within(book, id).flatMap((b) => (b.t === 'enter' ? [b.who] : [])))

export type Coming = { /** In the order they come in. */ sure: string[]; /** Only if the evening goes that way. */ maybe: string[]; /** Small customers without a scene of their own. */ passers: number }

/** Read an evening's script ahead: which guests come, as far as the player's choices so far decide it. */
export function coming(book: Book, now: State, night: number): Coming {
  const s: State = { ...structuredClone(now), night, prep: [], phase: 'dusk' }, home = live(now)
  const unknown = new Set<string>(), sure = new Set<string>(), maybe = new Set<string>()
  let open = false, passers = 0
  const atom = (c: string): boolean | null => {
    const key = c.replace(/^!/, '').match(/^[\w:]+/)?.[0] ?? '', ns = key.split(':')[0]!
    return unknown.has(key) || ['has', 'prep', 'own', 'covered', 'yen', 'served', 'owned'].includes(ns) ? null : test(s, c)
  }
  const truth = (cond: string): boolean | null => {
    const alts = cond.split('|').map((alt) => { const all = alt.split('&').map((c) => atom(c.trim())); return all.includes(false) ? false : all.includes(null) ? null : true })
    return alts.includes(true) ? true : alts.includes(null) ? null : false
  }
  const inside = new Set<string>()
  /** Goes through one block. `certain` says whether the player is bound to pass here. */
  const read = (id: string, certain: boolean, found: Set<string>) => {
    const see = (who: string) => { if (!open || home.has(who)) return; if (certain) { sure.add(who); found.add(who) } else { maybe.add(who); found.add(who) } }
    const branch = (ids: string[], all: boolean) => {
      const each = ids.map((x) => { const f = new Set<string>(); read(x, false, f); return f })
      if (all && each.length) for (const who of each[0]!) if (each.every((f) => f.has(who))) see(who)
    }
    if (inside.has(id)) return // a block that calls itself ("look again") brings nobody new
    inside.add(id)
    for (const b of book.blocks[id] ?? []) step(b, certain, see, branch, found)
    inside.delete(id)
  }
  const step = (b: Beat, certain: boolean, see: (who: string) => void, branch: (ids: string[], all: boolean) => void, found: Set<string>) => {
    switch (b.t) {
      case 'phase': if (certain) open = b.name === 'evening' || b.name === 'two'; break
      case 'enter': case 'want': see(b.who); if (b.t === 'want') branch(b.takes.filter((t) => !t.stay).map((t) => t.body), true); break
      case 'orders': if (open && certain) passers += b.n + (s.rooms.includes('lookout') && !late ? 1 : 0); break
      case 'note': unknown.add(b.id); break
      case 'set': for (const e of b.edits) {
        const m = e.match(/^!?(\w+)\s*(?:([+-]?=)\s*(\S+))?$/), k = m?.[1]; if (!k) continue
        if (!certain || (m[2] && m[2] !== '=')) { unknown.add(k); continue }
        unknown.delete(k); if (e.startsWith('!')) delete s.facts[k]; else s.facts[k] = m[3] ?? true
      } break
      case 'ask': { const may = b.opts.filter((o) => !o.cond || truth(o.cond) !== false); branch(may.map((o) => o.body), may.every((o) => !o.cond || truth(o.cond))); break }
      case 'if': { const v = truth(b.cond); if (v === null) branch([b.yes, ...(b.no ? [b.no] : [])], !!b.no); else { const id = v ? b.yes : b.no; if (id) read(id, certain, found) } break }
      case 'call': read(b.name, certain, found)
    }
    if (b.t === 'phase' && certain) late = b.name === 'two'
  }
  let late = false
  read('n' + night, true, new Set())
  return { sure: [...sure], maybe: [...maybe].filter((x) => !sure.has(x)), passers }
}

/** Of these people, first the one who comes soonest. */
export function soonest(book: Book, s: State, from: number, who: string[]): string | undefined {
  const asked = JSON.stringify([s.seed, from, s.facts, s.rooms, who]); if (asked === last.asked) return last.said
  return (last = { asked, said: search(book, s, from, who) }).said
}
let last: { asked: string; said: string | undefined } = { asked: '', said: undefined }
function search(book: Book, s: State, from: number, who: string[]) {
  for (let n = from; n <= 14; n++) { const c = coming(book, s, n), hit = [...c.sure, ...c.maybe].find((x) => who.includes(x)); if (hit) return hit }
  return who[0]
}
