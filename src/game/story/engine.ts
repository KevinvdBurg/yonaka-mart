// The rules of the game. Runs without a screen, so a script can play all fourteen nights in seconds.
import type { Beat, Beside, Book, Moment, OnceJob } from './parse.ts'
import { items, prepJobs, shelfItem, spoken, wares } from './items.ts'
import { repairTower, type Tower } from '../rooms/state.ts'

export type Note = { id: string; night: number; kind: 'saw' | 'clerk'; text: string }
export type Wait =
  | { k: 'talk'; who: string }
  | { k: 'say'; who: string; text: string }
  | { k: 'ask'; who: string; text: string; opts: { i: number; text: string }[] }
  | { k: 'want'; who: string; text: string; hints: string[]; sketch?: Moment; /** As the scroll has it. */ alone?: string }
  | { k: 'go'; place: string; text: string; hints: string[] }
  | { k: 'use'; spot: string; text: string; goal: string; hints: string[] }
  | { k: 'timer'; s: number }
  | { k: 'fx'; name: string; /** Not something to see but something to do: the hands go to work, and then the story goes on. */ job?: OnceJob }
  | { k: 'prep' } | { k: 'statues' } | { k: 'end' } | { k: 'over' }
export type State = {
  v: 1; night: number; phase: string; weather: string; mood: string; place: string
  frames: { b: string; i: number }[]; facts: Record<string, number | string | boolean>
  bare?: boolean; portions?: Record<string, number[]>; reminded?: string[]
  exchange?: { who: string; text: string }[]
  help?: { step: string; clues: number; shown: boolean; exits: string[]; failures: number; jobs?: Record<string, number> }
  finalChoice?: boolean; photoPending?: boolean
  /** The rooms in the tower. Saves from before them have none. */ tower?: Tower
  bag: string[]; held: number; yen: number; owned: string[]; rooms: string[]; prep: string[]
  notes: Note[]; people: { who: string; spot: string; place?: string; gift?: string }[]; fx?: string; greeted: string | null; shown: string[]
  /** The last wrong thing each guest was offered, until they have teased you with it. */ missed?: Record<string, { item: string; night: number }>
  /** What has been put down next to what a guest has. `body` is the beat that is open for it, `thing` the one they are used to. */ beside?: { who: string; down: Beside[]; body?: string; thing?: Beside; n?: number }
  statues: (string | null)[]; goal: string; used: string[]; served: number; hintsUsed: number; stats: Record<string, number>; seed: number; done: boolean
}
export type Ev =
  | { e: 'enter' | 'leave'; who: string; how?: string; spot?: string; quiet?: boolean }
  | { e: 'move'; who: string; spot: string }
  | { e: 'react'; who: string; good: boolean }
  | { e: 'lay'; thing: Beside; who: string; /** They took it themselves. */ own: boolean }
  | { e: 'item'; item: string; gained: boolean } | { e: 'yen'; n: number } | { e: 'note'; note: Note } | { e: 'unlock'; room: string }
  | { e: 'fx' | 'mood' | 'sfx' | 'phase' | 'weather' | 'look'; name: string } | { e: 'show'; name: string; on: boolean } | { e: 'night'; n: number } | { e: 'save' }

export const LAST = 14
/** How many jobs there are before opening: one on the first evening, three after that. */
export const jobsBefore = (night: number) => (night === 1 ? 1 : 3)
export const POCKETS = 8
export const pocketStart = (held: number) => Math.floor(Math.max(0, held) / POCKETS) * POCKETS
export const countInBag = (s: State, id: string) => id === 'hat_bundle'
  ? 5 - s.statues.filter(x => x === 'hat').length : s.portions?.[id]?.length ?? 1

/** Old pockets could have six copies of a shelf item. Keep the selection by name. */
export function restorePockets(s: State) {
  if (s.tower !== undefined) s.tower = repairTower(s.tower)
  const selected = s.bag[s.held]
  s.bare ??= !selected
  for (const id of new Set(s.bag)) {
    const n = s.bag.filter(x => x === id).length
    if (n > 1 && !shelfItem(id) && id !== 'hat_bundle') (s.portions ??= {})[id] = Array(n).fill(0.7)
  }
  s.bag = [...new Set(s.bag)].filter(id => s.phase !== 'dawn' || items[id]?.keep)
  s.held = selected ? Math.max(0, s.bag.indexOf(selected)) : 0
  if (!selected || !s.bag.includes(selected)) s.bare = true
  for (const id of Object.keys(s.portions ?? {})) if (!s.bag.includes(id)) delete s.portions![id]
  return s
}

export function fresh(night = 1): State {
  return { v: 1, night, phase: 'dusk', weather: 'rain', mood: 'dusk', place: 'room', frames: [{ b: `n${night}`, i: 0 }], facts: {}, bag: [], held: 0, bare: true, yen: 200, owned: [], rooms: [], prep: [],
    notes: [], people: [], greeted: null, shown: [], statues: [null, null, null, null, null, null], goal: '', used: [], served: 0, hintsUsed: 0, stats: {}, seed: 1 + Math.floor(Math.random() * 1e6), done: false }
}

export function test(s: State, cond?: string): boolean {
  if (!cond) return true
  return cond.split('|').some((alt) => alt.split('&').every((raw) => {
    let c = raw.trim(), not = false
    if (c.startsWith('!')) { not = true; c = c.slice(1).trim() }
    const m = c.match(/^([\w:]+)\s*(>=|<=|=|<|>)\s*(\S+)$/)
    const get = (k: string): number | string | boolean => {
      const [ns, id] = k.includes(':') ? k.split(':') as [string, string] : ['', k]
      if (ns === 'has') return s.bag.includes(id); if (ns === 'own') return s.owned.includes(id); if (ns === 'room') return s.rooms.includes(id); if (ns === 'prep') return s.prep.includes(id)
      if (ns === 'beside') return !!s.beside?.body && s.beside.thing === id && s.beside.down.filter((x) => x === id).length < (s.beside.n ?? 1) // it could have been, and it was not
      if (ns === 'covered') return s.statues[Number(id)] ?? false
      if (id === 'night') return s.night; if (id === 'yen') return s.yen; if (id === 'rooms') return s.rooms.length; if (id === 'covered') return s.statues.filter(Boolean).length; if (id === 'owned') return s.owned.length; if (id === 'served') return s.served
      return s.facts[id] ?? s.notes.some((n) => n.id === id)
    }
    let r: boolean
    if (m) { const a = get(m[1]!), b = m[3]!; r = m[2] === '=' ? String(a) === b : m[2] === '>=' ? Number(a) >= Number(b) : m[2] === '<=' ? Number(a) <= Number(b) : m[2] === '<' ? Number(a) < Number(b) : Number(a) > Number(b) }
    else r = !!get(c)
    return not ? !r : r
  }))
}

export class Engine {
  wait: Wait = { k: 'over' }
  book: Book; s: State; private emit: (e: Ev) => void
  constructor(book: Book, s: State, emit: (e: Ev) => void = () => {}) { this.book = book; this.s = s; this.emit = emit }

  private remember(who: string, text: string) {
    const lines = this.s.exchange ??= []
    if (lines.at(-1)?.who === who && lines.at(-1)?.text === text) return
    lines.push({ who, text })
    if (lines.length > 5) lines.shift()
  }

  private stop(w: Wait) {
    const s = this.s
    this.wait = w
    if (w.k === 'want' || w.k === 'talk' || w.k === 'use' || w.k === 'go' || w.k === 'statues' || w.k === 'prep') {
      const step = [s.night, ...s.frames.map(f => f.b + ':' + f.i), w.k, w.k === 'statues' ? s.statues.filter(Boolean).length : ''].join('/')
      if (s.help?.step !== step) s.help = { step, clues: 0, shown: false, exits: [], failures: 0 }
    }
    const b = this.beat
    s.finalChoice = s.night === LAST && w.k === 'ask' && b?.t === 'ask' && b.opts.some(o =>
      this.book.blocks[o.body]?.some(x => x.t === 'set' && x.edits.some(edit => edit.startsWith('ending='))))
    // Only checkpoint after all immediate effects of an answer have run.
    this.emit({ e: 'save' })
    return w
  }

  private rnd() { this.s.seed = (this.s.seed * 1103515245 + 12345) & 0x7fffffff; return this.s.seed / 0x7fffffff }
  private push(b: string) { if (this.book.blocks[b]?.length) this.s.frames.push({ b, i: 0 }) }
  get beat(): Beat | undefined { const f = this.s.frames[this.s.frames.length - 1]; return f && this.book.blocks[f.b]?.[f.i] }
  private step() { const f = this.s.frames[this.s.frames.length - 1]; if (f) f.i++ }

  /** Run until the player has something to do. Call once after loading. */
  run(): Wait {
    if (this.s.done) return this.wait = { k: 'over' }
    for (let guard = 0; guard < 5000; guard++) {
      const s = this.s, f = s.frames[s.frames.length - 1]
      if (!f) return (this.wait = { k: 'over' })
      const b = this.book.blocks[f.b]?.[f.i]
      if (!b) { s.frames.pop(); continue }
      const stop = this.exec(b)
      if (stop) return this.stop(stop)
    }
    throw new Error('story ran in circles at ' + JSON.stringify(this.s.frames))
  }

  private near(who: string): Wait | null {
    const s = this.s
    if (who === '_' || who === 'me' || s.greeted || s.facts.stirs === who /* whoever wakes up speaks first */ || // once you are talking, the others may join in
       !s.people.some((p) => p.who === who && (!p.place || p.place === s.place))) return null
    return { k: 'talk', who }
  }

  /** Somebody who was handed the wrong thing on an earlier night brings it up, once, when they next drop in. It costs nothing. */
  private tease(who: string) {
    const s = this.s, m = s.missed?.[who], block = s.frames.at(-1)!.b
    if (!m || m.night >= s.night || !/^[hym]_\w+$/.test(block)) return
    const name = ['t_' + who, 't_' + who + '2'].find((x) => this.book.blocks[x] && !s.facts[x]); if (!name) return
    delete s.missed![who]; s.facts.wrong = m.item; s.facts[name] = true; this.push(name)
  }
  /** Two people never stand on the same spot. */
  private spotFor(who: string, want: string) {
    const s = this.s, taken = (x: string) => s.people.some((p) => p.who !== who && p.spot === x && (p.place ?? s.place) === s.place)
    return [want, ...(want === 'counter' || want === 'counter2' ? ['counter', 'counter2', 'stand2'] : ['seat', 'bench', 'stand', 'far', 'stand2', 'counter2'])].find((x) => !taken(x)) ?? 'far'
  }
  private exec(b: Beat): Wait | null {
    const s = this.s
    switch (b.t) {
      case 'say': return this.near(b.who) ?? { k: 'say', who: b.who, text: this.fill(b.text) }
      case 'ask': return this.near(b.who) ?? { k: 'ask', who: b.who, text: this.fill(b.text), opts: b.opts.map((o, i) => ({ i, text: this.fill(o.text), ok: test(s, o.cond) })).filter((o) => o.ok).map(({ i, text }) => ({ i, text })) }
      case 'want': { // a save from before the script changed can have walked past the place where a story thing was handed over
        const right = b.takes.filter((t) => !t.stay && test(s, t.cond)), kept = right.flatMap((t) => t.items)
        if (kept.length && !right.some((t) => t.shopOnly) && kept.every((i) => items[i]?.keep) && !kept.some((i) => s.bag.includes(i))) for (const i of kept) this.gain(i)
        const x = b.beside; if (x && s.beside?.body !== x.body && test(s, x.cond)) s.beside = { who: b.who, down: [], body: x.body, thing: x.thing, n: x.n }
      } return this.near(b.who) ?? { k: 'want', who: b.who, text: this.fill(b.text), hints: b.hints.map((h) => this.fill(h)), ...(b.sketch && test(s, b.sketch.cond) ? { sketch: b.sketch.name } : {}), ...(b.alone ? { alone: this.fill(b.alone) } : {}) }
      case 'go': if (s.place === b.place) { this.step(); return null } return { k: 'go', place: b.place, text: b.text, hints: [b.text] }
      case 'use': return { k: 'use', spot: b.spot, text: b.text, goal: b.goal, hints: [...b.hints, ...(b.goal === b.text ? [] : [b.goal])] }
      case 'wait': return { k: 'timer', s: b.s }
      case 'fx': if (b.name === 'clear') s.fx = ''; else if (b.name !== 'two' || !['blackout', 'candle', 'showa'].includes(s.fx ?? '')) s.fx = b.name; // two o'clock passes; candlelight stays
        return { k: 'fx', name: b.name }
      case 'do': return { k: 'fx', name: b.job, job: b.job }
      case 'prep': if (s.prep.length) { this.step(); return null } return { k: 'prep' } // done already, in a save from when the guest spoke after the work
      case 'statues': return { k: 'statues' }
      case 'end': return { k: 'end' }
    }
    this.step()
    switch (b.t) {
      case 'lay': { const who = s.greeted ?? s.people.at(-1)?.who ?? ''; if (s.beside?.who !== who) s.beside = { who, down: [] }; s.beside!.down.push(b.thing); this.emit({ e: 'lay', thing: b.thing, who, own: true }); break }
      case 'enter': { this.tease(b.who); const spot = this.spotFor(b.who, b.spot ?? 'counter'); s.people = s.people.filter((p) => p.who !== b.who); s.people.push({ who: b.who, spot, place: spot === 'cab' ? 'street' : s.place }); s.stats[`came.${s.night}.${b.who}`] = 1; if (!b.quiet) s.greeted = null; this.emit({ e: 'enter', who: b.who, spot, ...(b.quiet ? { quiet: true } : {}) }); break }
      case 'leave': if (b.how === 'seat') { const free = this.spotFor(b.who, 'seat'), p = s.people.find((x) => x.who === b.who); if (p) { p.spot = free; if (s.greeted === b.who) s.greeted = null; this.emit({ e: 'move', who: b.who, spot: free }) } break }
        if (s.beside && (b.who === 'all' || s.beside.who === b.who)) delete s.beside
        s.people = b.who === 'all' ? [] : s.people.filter((p) => p.who !== b.who); if (s.greeted === b.who || b.who === 'all') s.greeted = null; this.emit({ e: 'leave', who: b.who, ...(b.how ? { how: b.how } : {}) }); break
      case 'set': for (const e of b.edits) this.edit(e); break
      case 'give': this.gain(b.item); break
      case 'take': this.lose(b.item); break
      case 'yen': if (b.n === 'all') { const n = s.yen; s.yen = 0; this.emit({ e: 'yen', n: -n }) } else this.pay(b.n === 'back' ? -(items[String(s.facts.gave)]?.price ?? 0) : b.n) /* it was paid for: the price of what you just gave */; break
      case 'if': { const y = test(s, b.cond) ? b.yes : b.no; if (y) this.push(y); break }
      case 'call': if (!this.book.blocks[b.name]) throw new Error('no section ' + b.name); this.push(b.name); break
      case 'note': if (!s.notes.some((n) => n.id === b.id)) { const note = { id: b.id, kind: b.kind, text: this.fill(b.text), night: s.night }; s.notes.push(note); this.emit({ e: 'note', note }) } break
      case 'unlock': if (!s.rooms.includes(b.name)) { s.rooms.push(b.name); s.stats['room.' + b.name] = s.night; this.emit({ e: 'unlock', room: b.name }) } break
      case 'goal': s.goal = b.text; break
      case 'phase': s.phase = b.name; s.goal = ''; if (b.name === 'dawn' || b.name === 'dusk') s.fx = ''; this.tidy(); this.emit({ e: 'phase', name: b.name }); break
      case 'mood': s.mood = b.name; this.emit({ e: 'mood', name: b.name }); break
      case 'weather': s.weather = b.name; this.emit({ e: 'weather', name: b.name }); break
      case 'sfx': this.emit({ e: 'sfx', name: b.name }); break
      case 'look': this.emit({ e: 'look', name: b.name }); break
      case 'show': if (!s.shown.includes(b.name)) s.shown.push(b.name); this.emit({ e: 'show', name: b.name, on: true }); break
      case 'hide': s.shown = s.shown.filter((x) => x !== b.name); this.emit({ e: 'show', name: b.name, on: false }); break
      case 'orders': this.orders(b.n); break
    }
    return null
  }

  private orders(n: number) {
    const s = this.s, two = s.phase === 'two'
    if (!two && s.prep.includes('windows')) n++
    if (!two && s.rooms.includes('lookout') && !s.prep.includes('windows')) n++
    // nobody comes twice in one evening, and nobody who has a scene of their own tonight drops in as a small customer first
    const busy = this.cast(s.night), free = (id: string) => { const who = this.guest(id); return !busy.has(who) && !s.stats[`came.${s.night}.${who}`] && s.facts['away_' + who] !== s.night }
    const all = Object.entries(this.book.sections).filter(([id, x]) => x.night === 'orders' && id.startsWith(two ? 'y_' : 'h_') && test(s, x.cond) && free(id)).map(([id]) => id)
    const pool = all.filter((id) => !s.used.includes(id)), pick: string[] = [], here = new Set<string>()
    // someone who noticed something you did or bought comes first
    const noticed = (id: string) => /\b(own|prep|room):/.test(this.book.sections[id]!.cond ?? '')
    // before them, whoever has something to tell you about the tower
    const owed = (id: string) => !!s.tower?.words.some((w) => w.from <= s.night && w.who === this.guest(id))
    while (pick.length < n) {
      const left = pool.filter((id) => !here.has(this.guest(id))), told = pick.length ? [] : left.filter(owed), first = pick.length ? [] : told.length ? told : left.filter(noticed), from = first.length ? first : left
      // everybody has had their turn: whoever was here longest ago comes back, so the shop never stands empty
      const id = from.length ? from[Math.floor(this.rnd() * from.length)]! : [...s.used].find((x) => all.includes(x) && !pick.includes(x) && !here.has(this.guest(x)))
      if (!id) break
      pick.push(id); here.add(this.guest(id))
    }
    for (const id of pick.reverse()) { s.used = s.used.filter((x) => x !== id); s.used.push(id); this.push(id) }
  }
  /** Who a small customer's section is about. */
  private guest(id: string) { const b = this.book.blocks[id]?.find((x) => x.t === 'enter'); return b?.t === 'enter' ? b.who : id }
  /** Everybody who enters somewhere in a night's own script. */
  cast(night: number) {
    const out = new Set<string>()
    for (const [id, beats] of Object.entries(this.book.blocks)) if (id === 'n' + night || id.startsWith(`n${night}/`)) for (const b of beats) if (b.t === 'enter' || b.t === 'want') out.add(b.who) // Betobeto-san is there without ever coming in
    return out
  }

  private edit(e: string) {
    const f = this.s.facts, m = e.match(/^(\w+)\s*([+-]?=)\s*(\S+)$/)
    if (e.startsWith('!')) delete f[e.slice(1)]
    else if (!m) f[e] = true
    else if (m[2] === '=') f[m[1]!] = /^-?\d+$/.test(m[3]!) ? Number(m[3]) : m[3]!
    else f[m[1]!] = Number(f[m[1]!] ?? 0) + (m[2] === '+=' ? 1 : -1) * Number(m[3])
  }
  /** Lines may contain [cond?yes:no]. */
  private fill(t: string) { return t.replaceAll('{yen}', '¥' + this.s.yen.toLocaleString('en-US')).replaceAll('{wrong}', spoken(String(this.s.facts.wrong ?? 'towel'))).replace(/\[([^\]?]+)\?([^\]:]*)(?::([^\]]*))?\]/g, (_, c: string, y: string, n?: string) => (test(this.s, c) ? y : n ?? '')).replace(/ {2,}/g, ' ').trim() }

  select(index: number) {
    if (!this.s.bag[index]) return false
    this.s.held = index
    this.s.bare = false
    this.emit({ e: 'save' })
    return true
  }
  /** Back into the pocket: nothing in your hands, nothing lost. */
  stow() {
    if (this.s.bare || !this.s.bag.length) return false
    this.s.bare = true
    this.emit({ e: 'save' })
    return true
  }
  /** Closed at dawn, unless somebody is standing there asking. */
  get selling() { return (this.s.phase !== 'dawn' || this.wait.k === 'want') && !this.s.done }
  /** A stall also sells a few prepared dishes straight off its table. */
  pickup(item: string) {
    if (!this.selling || !items[item]?.from) return
    const s = this.s, index = s.bag.indexOf(item)
    if (index < 0) { this.gain(item); this.emit({ e: 'save' }); return }
    const notices = s.reminded ??= [], first = !notices.includes(item)
    if (first) notices.push(item)
    this.select(index)
    if (!first) return
    const name = items[item]!.name.toLowerCase()
    const article = /^(gloves|matches|batteries|ice|dango|soap|sticky tape|cold barley tea|ramune|peach water|yesterday)/.test(name) ? '' : /^[aeiou]/.test(name) ? 'an ' : 'a '
    return 'Already carrying ' + article + name
  }
  putBack(item: string, source: string) {
    if (!this.selling || !source || items[item]?.from !== source) return false
    if (!shelfItem(item) && !(this.s.place === 'street' && this.s.shown.includes('stall'))) return false
    if (!this.lose(item)) return false
    this.emit({ e: 'save' })
    return true
  }
  /** Stock or something made in the shop, in your hand, where it can be put away. Never a keepsake. */
  get returnable() {
    const s = this.s, item = s.bare ? undefined : s.bag[s.held]
    return this.selling && item && items[item]?.from && !items[item]!.keep && (s.place === 'shop' || (s.place === 'street' && s.shown.includes('stall'))) ? item : null
  }
  /** Out of your hand from wherever you stand. */
  putAway() {
    const item = this.returnable
    if (!item || !this.lose(item)) return null
    this.emit({ e: 'save' })
    return item
  }
  cook(item: string, quality: number, ingredient?: string) {
    if (!this.selling || !items[item]?.from || shelfItem(item) || !Number.isFinite(quality) || quality < 0 || quality > 1) return false
    if (item === 'bento_hot' ? ingredient !== 'bento' || !this.lose(ingredient) : !!ingredient) return false
    this.gain(item, quality)
    this.emit({ e: 'save' })
    return true
  }
  gain(item: string, quality = 0.7) {
    const s = this.s, it = items[item]
    if (!it) throw new Error('no item ' + item)
    if (it.from && !this.selling) return
    const index = s.bag.indexOf(item)
    if (index >= 0 && (shelfItem(item) || item === 'hat_bundle')) { this.select(index); return }
    if (index >= 0 || quality !== 0.7) {
      const portions = s.portions ??= {}
      ;(portions[item] ??= index < 0 ? [] : [0.7]).push(quality)
    }
    s.held = index >= 0 ? index : s.bag.push(item) - 1
    s.bare = !!it.keep && !['hat_bundle', 'soup_flask'].includes(item)
    this.emit({ e: 'item', item, gained: true })
  }
  lose(item: string) {
    const s = this.s, k = s.bag.indexOf(item)
    if (k < 0) return false
    const portions = s.portions?.[item]
    portions?.shift()
    if (!portions?.length) {
      if (s.portions) delete s.portions[item]
      s.reminded = s.reminded?.filter(id => id !== item)
      s.bag.splice(k, 1)
      if (s.held === k) s.bare = true
      if (s.held > k || s.held >= s.bag.length) s.held = Math.max(0, s.held - 1)
    }
    this.emit({ e: 'item', item, gained: false })
    return true
  }
  pay(n: number) { this.s.yen += n; this.s.stats.earned = (this.s.stats.earned ?? 0) + Math.max(0, n); this.emit({ e: 'yen', n }) }
  /** Shop goods go back on the shelf between phases; story things stay. */
  private tidy() {
    const s = this.s
    delete s.beside
    for (const p of s.people) if (p.gift && !['scarf', 'blanket', 'towel'].includes(p.gift)) delete p.gift
    s.bag = s.bag.filter(i => items[i]!.keep)
    s.held = 0
    s.bare = true
    s.reminded = []
    for (const id of Object.keys(s.portions ?? {})) if (!items[id]?.keep) delete s.portions![id]
  }

  // ---- what the player can do. Each returns true when it was accepted.
  talk(who: string) { if (this.wait.k !== 'talk' || this.wait.who !== who) return false; this.s.greeted = who; this.run(); return true }
  next() { if (this.wait.k !== 'say' && this.wait.k !== 'timer' && this.wait.k !== 'fx') return false; if (this.wait.k === 'say') this.remember(this.wait.who, this.wait.text); if (this.wait.k === 'fx' && this.wait.job) this.s.facts['did_' + this.wait.job] = this.s.night; this.step(); this.run(); return true }
  choose(i: number) { const b = this.beat; if (this.wait.k !== 'ask' || b?.t !== 'ask' || !this.wait.opts.some((o) => o.i === i)) return false; this.remember(this.wait.who, this.wait.text); { const said = this.fill(b.opts[i]!.text); if (/^["“]/.test(said)) this.remember('me', said); else this.remember('_', `(${said})`) /* something done, not said */ } this.step(); this.push(b.opts[i]!.body); this.run(); return true }
  arrive(place: string) { this.s.place = place; if (this.s.fx === 'train') this.s.fx = ''; if (this.wait.k === 'go' && this.wait.place === place) { this.step(); this.run() } this.emit({ e: 'save' }) }
  use(spot: string) { if (this.wait.k !== 'use' || this.wait.spot !== spot) return false; this.step(); this.run(); return true }
  /** Garden tea is tea, and a cloth from the loom does what a towel or a blanket does. */
  private like(item: string, x: string) { return x === item || (x.endsWith('*') && x !== '*' && item.startsWith(x.slice(0, -1))) || (item === 'herb_tea' && x === 'tea_cup') || (item === 'cloth_woven' && (x === 'towel' || x === 'blanket')) }
  /** Is this what they asked for? */
  asks(item: string) { const b = this.beat; return this.wait.k === 'want' && b?.t === 'want' && b.takes.some((t) => !t.stay && !t.shopOnly && t.items.some((x) => this.like(item, x)) && test(this.s, t.cond)) }
  /** Does whoever is waiting have an answer to this in particular, also when they do not take it? */
  answers(item: string) { const b = this.beat; return this.wait.k === 'want' && b?.t === 'want' && b.takes.some((t) => !t.shopOnly && t.items.some((x) => x !== '*' && this.like(item, x)) && test(this.s, t.cond)) }
  /** What can be picked from the pockets now, as places in the bag. A keepsake only when it could mean something to somebody; until then it is in the scroll. */
  row(present: (item: string) => boolean = () => false) {
    const s = this.s, w = this.wait
    return s.bag.flatMap((id, i) => !items[id]?.keep || (i === s.held && !s.bare) || (w.k === 'statues' && ['scarf', 'hat_bundle'].includes(id)) || this.answers(id) || present(id) ? [i] : [])
  }
  /** Are they asking to see something, not to have it? */
  get showing() { const b = this.beat; return this.wait.k === 'want' && b?.t === 'want' && b.takes.some((t) => t.show && test(this.s, t.cond)) }
  /** Can this be put down next to what the guest has? Only while they wait, and the thing they are used to is not the only one that goes. */
  canLay(thing: Beside) {
    const s = this.s, x = s.beside, on = x?.down.filter((d) => d === thing).length ?? 0
    return this.wait.k === 'want' && this.wait.who === x?.who && !!x.body && on < (thing === x.thing ? x.n ?? 1 : 1)
  }
  /** Put it down, unasked. The story does not move: they may say something, and still want what they came for. */
  lay(thing: Beside) {
    if (!this.canLay(thing)) return false
    const x = this.s.beside!; x.down.push(thing); this.emit({ e: 'lay', thing, who: x.who, own: false })
    if (thing === x.thing && x.down.filter((d) => d === thing).length === (x.n ?? 1)) this.push(x.body!)
    this.run(); return true
  }
  /** A present, for nothing. They still want what they came for. */
  present(who: string, item: string) { if (!this.lose(item)) return false; const p = this.s.people.find((x) => x.who === who); if (p) p.gift = item; if (this.s.facts.asleep === who) this.s.facts[who + '_blanket'] = true; this.emit({ e: 'save' }); return true }
  /** Whoever sits or stands about in the shop has a few lines of their own (chat.night). `say` takes the next one; without it one only looks whether there is one. */
  chat(who: string, say = false) {
    const s = this.s, id = `c_${who}_${s.night}`, b = this.book.blocks[id]?.[Number(s.stats[id] ?? 0)]
    if (b?.t !== 'say' || !s.people.some((p) => p.who === who && (p.place ?? s.place) === s.place)) return null
    if (say) { s.stats[id] = Number(s.stats[id] ?? 0) + 1; this.emit({ e: 'save' }) }
    return this.fill(b.text)
  }
  /** Offer something to the person at the counter. quality is 0..1, from how the food was made. */
  offer(item: string, quality = this.s.portions?.[item]?.[0] ?? 0.7) {
    const b = this.beat, s = this.s
    if (this.wait.k !== 'want' || b?.t !== 'want' || !s.bag.includes(item)) return false
    const fit = (x: string) => x === '*' || this.like(item, x)
    const take = b.takes.find((t) => (t.shopOnly ? items[item]!.from : t.items.some((x) => x !== '*' && fit(x))) && test(s, t.cond)) ?? b.takes.find((t) => t.items.includes('*') && test(s, t.cond))
    this.remember(b.who, this.wait.text)
    // a keepsake they take beside what they asked for is no mistake
    const right = !!take && (!take.stay || !!this.book.blocks[take.body]?.some((x) => x.t === 'take' && x.item === item))
    if (!right && s.help) s.help.failures++
    if (!right && items[item]!.from) (s.missed ??= {})[b.who] = { item, night: s.night }
    this.emit({ e: 'react', who: b.who, good: right })
    if (!take) { this.emit({ e: 'save' }); return false }
    if (take.show) { s.facts.quality = quality > 0.75 ? 2 : quality > 0.4 ? 1 : 0; this.step() }
    else if (!take.stay) {
      const person = s.people.find(p => p.who === b.who)
      if (person) person.gift = item
      this.lose(item); if (s.phase === 'dawn') restorePockets(s) /* what was fetched for nothing goes back */; this.step(); s.served++; s.stats['served.' + b.who] = 1; s.facts.quality = quality > 0.75 ? 2 : quality > 0.4 ? 1 : 0; s.facts.gave = item
      const f = items[item]!.from
      if (f && !['kasa', 'beto', 'forgotten', 'child', 'yamabiko', 'clerk'].includes(b.who)) this.pay((items[item]!.price ?? 200) + (f === 'oden' && s.prep.includes('broth') ? 40 : 0) + (f === 'coffee' && s.prep.includes('kettle') ? 40 : 0) + (quality > 0.75 ? 30 : 0) + this.perk(item))
    } else s.facts.tried = item
    this.push(take.body); this.run(); return true
  }
  /** Rooms that grew on the tower make the shop better at something. */
  private perk(item: string) {
    const r = this.s.rooms, f = items[item]!.from
    return (r.includes('tea') && item === 'tea_cup' ? 80 : 0) + (r.includes('weaving') && f === 'goodsB' ? 80 : 0) + (r.includes('post') && f === 'rack' ? 80 : 0) + (r.includes('lost') && f === 'stand' ? 80 : 0) + (r.includes('workshop') && f === 'goodsA' ? 80 : 0)
  }
  doPrep(ids: string[]) { if (this.wait.k !== 'prep') return false; this.s.prep = ids.filter((x) => prepJobs[x]).slice(0, jobsBefore(this.s.night)); this.step(); this.run(); return true }
  buy(id: string) { const w = wares[id], s = this.s; if (!w || s.owned.includes(id) || s.yen < w.price) return false; s.yen -= w.price; s.owned.push(id); this.emit({ e: 'yen', n: -w.price }); this.emit({ e: 'save' }); return true }
  /** Night 1: hats and scarf on the six statues. Things can be moved again. */
  cover(k: number, what: 'hat' | 'scarf') {
    const s = this.s; if (this.wait.k !== 'statues' || s.statues[k] !== null) return false
    if (what === 'scarf') { if (!this.lose('scarf')) return false; s.facts.scarf_given = true }
    else { if (s.statues.filter((x) => x === 'hat').length >= 5 || !s.bag.includes('hat_bundle')) return false }
    s.statues[k] = what; if (s.statues.filter((x) => x === 'hat').length === 5) this.lose('hat_bundle')
    this.stop(this.wait); return true
  }
  uncover(k: number) {
    const s = this.s, had = s.statues[k]; if (this.wait.k !== 'statues' || !had) return false
    s.statues[k] = null; if (had === 'scarf') { delete s.facts.scarf_given; this.gain('scarf') } else if (!s.bag.includes('hat_bundle')) this.gain('hat_bundle')
    this.stop(this.wait); return true
  }
  leaveStatues() { if (this.wait.k !== 'statues') return false; if (this.s.statues.every(Boolean)) this.s.facts.six = true; this.step(); this.run(); return true }
  /** Close the night. Opens the next one, or the ending. */
  sleep() {
    const s = this.s; if (this.wait.k !== 'end') return false
    if (s.night >= LAST) { s.done = true; s.photoPending = true; this.wait = { k: 'over' }; this.emit({ e: 'save' }); return true }
    s.night++; s.exchange = []; Object.assign(s, { frames: [{ b: `n${s.night}`, i: 0 }], people: [], greeted: null, prep: [], shown: [], goal: '', place: 'room', phase: 'dusk', mood: 'dusk' }); this.tidy()
    this.emit({ e: 'night', n: s.night }); this.run(); return true
  }
}
