// The nights are written in a small indented script (story/*.night). This file turns the text into beats.
// See story/README.md for the language. No three.js here, and no browser.
import { items } from './items.ts'

const shopGoods = Object.keys(items).filter((id) => items[id]!.from)

/** Work for the hands that happens once, on one night (hands/once.ts). `do NAME` starts it. */
export const onceJobs = ['sweep_snow', 'pour_flask', 'turn_packets', 'tap_dent', 'draw_stool'] as const
export type OnceJob = (typeof onceJobs)[number]

/** Small things on the counter that can be put down next to what a guest has (pieces/beside.ts). */
export const besides = ['mustard', 'chopsticks', 'bag'] as const
export type Beside = (typeof besides)[number]

/** The evenings a guest can be thinking of, drawn on the note with their order (ui/moments.ts). `sketch NAME` under a `want`. */
export const moments = ['exam', 'ward', 'fog', 'feet', 'river', 'glass', 'singer', 'laugh', 'mirror', 'form', 'stool'] as const
export type Moment = (typeof moments)[number]

export type Opt = { text: string; cond?: string; body: string }
export type Take = { items: string[]; shopOnly?: true; cond?: string; stay: boolean; /** Shown, not handed over: it stays in your pocket. */ show?: true; body: string }
export type Beat =
  | { t: 'say'; who: string; text: string }
  | { t: 'ask'; who: string; text: string; opts: Opt[] }
  | { t: 'want'; who: string; text: string; takes: Take[]; hints: string[]; beside?: { thing: Beside; n: number; cond?: string; body: string }; sketch?: { name: Moment; cond?: string }; /** The wish as the scroll and the order card have it, when what was said needs the line before it. */ alone?: string }
  | { t: 'enter'; who: string; spot?: string; quiet: boolean }
  | { t: 'leave'; who: string; how?: string }
  | { t: 'set'; edits: string[] }
  | { t: 'give' | 'take'; item: string }
  | { t: 'yen'; n: number | 'all' | 'back' }
  | { t: 'if'; cond: string; yes: string; no?: string }
  | { t: 'go'; place: string; text: string }
  | { t: 'use'; spot: string; text: string; goal: string; hints: string[] }
  | { t: 'fx' | 'mood' | 'sfx' | 'phase' | 'unlock' | 'call' | 'weather' | 'show' | 'hide' | 'look'; name: string }
  | { t: 'do'; job: OnceJob }
  | { t: 'lay'; thing: Beside }
  | { t: 'note'; id: string; kind: 'saw' | 'clerk'; text: string }
  | { t: 'goal'; text: string }
  | { t: 'wait'; s: number }
  | { t: 'orders'; n: number }
  | { t: 'statues' | 'prep' | 'end' }
export type Book = { blocks: Record<string, Beat[]>; sections: Record<string, { cond?: string; night: string }>; titles: Record<string, string> }

type Line = { ind: number; s: string; n: number }
const splitCond = (s: string): [string, string | undefined] => { const m = s.match(/^(.*?)\s*\{([^}]*)\}\s*$/); return m ? [m[1]!, m[2]!] : [s, undefined] }

export function parseBook(files: Record<string, string>): Book {
  const book: Book = { blocks: {}, sections: {}, titles: {} }
  for (const [file, src] of Object.entries(files)) {
    const lines: Line[] = src.split('\n').map((raw, i) => ({ ind: raw.length - raw.trimStart().length, s: raw.trim(), n: i + 1 })).filter((l) => l.s && !l.s.startsWith('#'))
    let i = 0, uid = 0
    const fail = (l: Line, why: string): never => { throw new Error(`${file}.night line ${l.n}: ${why}\n  ${l.s}`) }
    const block = (ind: number, id: string): string => {
      const out: Beat[] = []; book.blocks[id] = out
      const sub = (parent: Line) => { const next = lines[i]; const sid = `${id}/${uid++}`; if (next && next.ind > parent.ind && !next.s.startsWith('==')) return block(next.ind, sid); book.blocks[sid] = []; return sid }
      while (i < lines.length) {
        const l = lines[i]!
        if (l.ind < ind || l.s.startsWith('==')) break
        if (l.ind > ind) fail(l, 'unexpected indent')
        i++
        const [w, ...restA] = l.s.split(' '), rest = restA.join(' ').trim()
        const hintsBelow = () => { const h: string[] = []; while (lines[i] && lines[i]!.ind > l.ind && lines[i]!.s.startsWith('hint ')) h.push(lines[i++]!.s.slice(5).trim()); return h }
        if (w === '>' || w === '>>') { const [who, spot] = rest.split(' '); out.push({ t: 'enter', who: who!, ...(spot ? { spot } : {}), quiet: w === '>>' }) }
        else if (w === '<') { const [who, how] = rest.split(' '); out.push({ t: 'leave', who: who!, ...(how ? { how } : {}) }) }
        else if (w === 'set') out.push({ t: 'set', edits: rest.split(',').map((x) => x.trim()) })
        else if (w === 'give' || w === 'take') out.push({ t: w, item: rest })
        else if (w === 'yen') out.push({ t: 'yen', n: rest === 'all' || rest === 'back' ? rest : Number(rest) })
        else if (w === 'fx' || w === 'mood' || w === 'sfx' || w === 'phase' || w === 'unlock' || w === 'call' || w === 'weather' || w === 'show' || w === 'hide' || w === 'look') out.push({ t: w, name: rest })
        else if (w === 'do') { if (!(onceJobs as readonly string[]).includes(rest)) fail(l, 'no such job for the hands'); out.push({ t: 'do', job: rest as OnceJob }) }
        else if (w === 'lay') { if (!(besides as readonly string[]).includes(rest)) fail(l, 'no such thing on the counter'); out.push({ t: 'lay', thing: rest as Beside }) }
        else if (w === 'goal') out.push({ t: 'goal', text: rest })
        else if (w === 'wait') out.push({ t: 'wait', s: Number(rest) })
        else if (w === 'orders') out.push({ t: 'orders', n: Number(rest) })
        else if (l.s === 'statues' || l.s === 'prep' || l.s === 'end') out.push({ t: l.s })
        else if (w === 'saw' || w === 'clerk' && /^clerk [a-z0-9_]+: /.test(l.s)) { const m = rest.match(/^([a-z0-9_]+): (.+)$/) ?? fail(l, 'note needs "id: text"'); out.push({ t: 'note', id: m[1]!, kind: w, text: m[2]! }) }
        else if (w === 'go') { const m = rest.match(/^([a-z]+): (.+)$/) ?? fail(l, 'go needs "place: goal"'); out.push({ t: 'go', place: m[1]!, text: m[2]! }) }
        else if (w === 'use') { const m = rest.match(/^([a-z0-9_]+): ([^|]+)(?:\|(.+))?$/) ?? fail(l, 'use needs "spot: prompt | goal"'); out.push({ t: 'use', spot: m[1]!, text: m[2]!.trim(), goal: (m[3] ?? m[2]!).trim(), hints: hintsBelow() }) }
        else if (w === 'if') { const yes = sub(l); let no: string | undefined; if (lines[i]?.s === 'else' && lines[i]!.ind === ind) { const e = lines[i++]!; no = sub(e) } out.push({ t: 'if', cond: rest, yes, ...(no ? { no } : {}) }) }
        else if (w === 'ask') {
          const m = rest.match(/^([a-z]+|_): ?(.*)$/) ?? fail(l, 'ask needs "who: text"'); const opts: Opt[] = []
          while (lines[i] && lines[i]!.ind > l.ind && lines[i]!.s.startsWith('- ')) { const o = lines[i++]!, [text, cond] = splitCond(o.s.slice(2)); opts.push({ text, ...(cond ? { cond } : {}), body: sub(o) }) }
          if (!opts.length) fail(l, 'ask without choices'); out.push({ t: 'ask', who: m[1]!, text: m[2]!, opts })
        } else if (w === 'want') {
          const m = rest.match(/^([a-z]+): (.+)$/) ?? fail(l, 'want needs "who: what they show or say"'); const takes: Take[] = []; let sketch: { name: Moment; cond?: string } | undefined
          if (lines[i] && lines[i]!.ind > l.ind && lines[i]!.s.startsWith('sketch ')) { const o = lines[i++]!, [name, cond] = splitCond(o.s.slice(7)); if (!(moments as readonly string[]).includes(name)) fail(o, 'no such drawing'); sketch = { name: name as Moment, ...(cond ? { cond } : {}) } }
          let alone: string | undefined; if (lines[i] && lines[i]!.ind > l.ind && lines[i]!.s.startsWith('scroll ')) alone = lines[i++]!.s.slice(7)
          const hints = hintsBelow(); let beside: (Beat & { t: 'want' })['beside']
          if (lines[i] && lines[i]!.ind > l.ind && lines[i]!.s.startsWith('beside ')) {
            const o = lines[i++]!, [text, cond] = splitCond(o.s.slice(7)), [thing, n] = text.split(' '), bid = `${id}/b${out.length}`
            if (!(besides as readonly string[]).includes(thing!)) fail(o, 'no such thing on the counter')
            const next = lines[i]; if (next && next.ind > o.ind) block(next.ind, bid); else fail(o, 'nothing below it')
            beside = { thing: thing as Beside, n: Number(n ?? 1), ...(cond ? { cond } : {}), body: bid }
          }
          while (lines[i] && lines[i]!.ind > l.ind && /^[+~=] /.test(lines[i]!.s)) {
            const o = lines[i++]!, [text, cond] = splitCond(o.s.slice(2)), stay = o.s[0] === '~'
            const target = text === '*' && !stay ? { items: shopGoods, shopOnly: true as const } : { items: text.split(/\s+/) }
            takes.push({ ...target, ...(cond ? { cond } : {}), stay, ...(o.s[0] === '=' ? { show: true as const } : {}), body: sub(o) })
          }
          if (!takes.some((x) => !x.stay)) fail(l, 'want that nothing satisfies'); out.push({ t: 'want', who: m[1]!, text: m[2]!, takes, hints, ...(beside ? { beside } : {}), ...(sketch ? { sketch } : {}), ...(alone ? { alone } : {}) })
        } else { const m = l.s.match(/^([a-z]+|_): (.+)$/); if (!m) fail(l, 'not understood'); out.push({ t: 'say', who: m![1]!, text: m![2]! }) }
      }
      return id
    }
    while (i < lines.length) {
      const l = lines[i]!
      if (!l.s.startsWith('==')) fail(l, 'expected a section "== name"')
      i++
      const [head, cond] = splitCond(l.s.replace(/^==\s*/, '')), [name, ...title] = head.split(' ')
      if (book.blocks[name!]) fail(l, `section ${name} exists twice`)
      book.sections[name!] = { night: file, ...(cond ? { cond } : {}) }; if (title.length) book.titles[name!] = title.join(' ')
      block(lines[i]?.ind ?? 0, name!)
    }
  }
  return book
}
