// For testing only: plays the story without a screen until a phase begins. ?night=3&skip=two
import { test, type Engine } from './engine.ts'
import { items } from './items.ts'
export function skipTo(e: Engine, phase: string) {
  for (let n = 0; n < 4000 && e.s.phase !== phase && e.wait.k !== 'over' && e.wait.k !== 'end'; n++) {
    const w = e.wait
    if (w.k === 'talk') e.talk(w.who)
    else if (w.k === 'say' || w.k === 'timer' || w.k === 'fx') e.next()
    else if (w.k === 'ask') e.choose(w.opts[n % w.opts.length]!.i)
    else if (w.k === 'go') e.arrive(w.place)
    else if (w.k === 'use') e.use(w.spot)
    else if (w.k === 'prep') e.doPrep(['broth', 'windows', 'lanterns'])
    else if (w.k === 'statues') { for (let i = 0; i < 5; i++) e.cover(i, 'hat'); e.cover(5, 'scarf'); e.leaveStatues() }
    else if (w.k === 'want') {
      const b = e.beat, all = b?.t === 'want' ? b.takes.filter((t) => !t.stay && test(e.s, t.cond)).flatMap((t) => t.items) : [], fit = (i: string) => all.some((x) => x === '*' || x === i || (x.endsWith('*') && i.startsWith(x.slice(0, -1))))
      const it = Object.keys(items).find((i) => fit(i) && (items[i]!.from || e.s.bag.includes(i))); if (!it) return
      if (!e.s.bag.includes(it)) e.gain(it); if (!e.offer(it, 0.8)) return
    }
  }
}
/** For "Go to a day" (days.ts): plays every night before as a usual player would, then on to the part asked for.
 *  Serves what is asked, buys nothing, hats and rooms as the story gives them. False when the story never got there. */
export function skipDay(e: Engine, night: number, phase: string) {
  const asked = new Map<string, number>(), met = (who: string) => { if (who !== '_' && who !== 'me') e.s.stats[`met.${e.s.night}.${who}`] = 1 }
  e.run()
  for (let n = 0; n < 40000; n++) {
    const s = e.s, w = e.wait
    // what the screen writes down on the way: what the last page compares with, and since when a room is there
    s.stats[`served.${s.night}`] ??= s.night === 1 ? 0 : s.served; s.stats[`earned.${s.night}`] ??= s.night === 1 ? 0 : (s.stats.earned ?? 0)
    for (const r of s.rooms) s.stats['room.' + r] ??= s.night
    if (s.night === night && s.phase === phase) return true
    let ok = true
    if (w.k === 'talk') ok = e.talk(w.who)
    else if (w.k === 'say') { met(w.who); ok = e.next() }
    else if (w.k === 'timer' || w.k === 'fx') ok = e.next()
    else if (w.k === 'ask') { // the first answer, and the next one when the same question comes back
      met(w.who); const key = s.night + JSON.stringify(s.frames), times = asked.get(key) ?? 0; asked.set(key, times + 1); ok = e.choose(w.opts[times % w.opts.length]!.i)
    } else if (w.k === 'go') e.arrive(w.place)
    else if (w.k === 'use') ok = e.use(w.spot)
    else if (w.k === 'prep') ok = e.doPrep(['broth', 'windows', 'lanterns'])
    else if (w.k === 'statues') { for (let i = 0; i < 5; i++) e.cover(i, 'hat'); e.cover(5, 'scarf'); ok = e.leaveStatues() }
    else if (w.k === 'want') {
      met(w.who)
      const b = e.beat; if (b?.t !== 'want') return false
      const takes = b.takes.filter((t) => !t.stay && test(s, t.cond)), can = Object.keys(items).filter((i) => items[i]!.from || s.bag.includes(i))
      const fits = (i: string, x: string) => x !== '*' && (x === i || (x.endsWith('*') && i.startsWith(x.slice(0, -1))))
      const it = takes.flatMap((t) => can.filter((i) => t.items.some((x) => fits(i, x))))[0] ?? (takes.length ? can[0] : undefined)
      if (!it) return false
      if (!s.bag.includes(it)) e.gain(it)
      ok = e.offer(it, 0.8)
    } else if (w.k === 'end') { if (s.night >= night) return false; ok = e.sleep() }
    else return false
    if (!ok) return false
  }
  return false
}
