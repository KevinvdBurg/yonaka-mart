// Plays the whole story many times without a screen. node tools/game/play-story.mjs [runs]
import { readdirSync, readFileSync } from 'node:fs'
import { parseBook } from '../../src/game/story/parse.ts'
import { Engine, fresh, test } from '../../src/game/story/engine.ts'
import { items, wares, roomNames, prepJobs } from '../../src/game/story/items.ts'
const dir = 'src/game/story/', book = parseBook(Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.night')).map((f) => [f.slice(0, -6), readFileSync(dir + f, 'utf8')])))
const SPOTS = 'hook mirror desk bed window door sign backsoon till fax photos seat stockroom stairs broth shelf stool ivy water locker board train shrine stump postbox lamps post bicycle light clock'.split(' ')
const PLACES = ['shop', 'room', 'street', 'bridge', 'hill', 'stop'], problems = new Set(), sets = new Map(), reads = new Map()
const read = (c, at) => { for (const x of (c ?? '').split(/[|&]/)) { const m = x.trim().replace(/^!/, '').match(/^[\w:]+/); if (m) { const k = m[0]; if (k.startsWith('own:') && !wares[k.slice(4)] || k.startsWith('room:') && !roomNames[k.slice(5)] || k.startsWith('prep:') && !prepJobs[k.slice(5)] || k.startsWith('has:') && !items[k.slice(4)]) problems.add(`${at}: unknown ${k}`); reads.set(k, at) } } }
const inline = (t, at) => { for (const m of (t ?? '').matchAll(/\[([^\]?]+)\?/g)) read(m[1], at); if (/[\[\]]/.test((t ?? '').replace(/\[([^\]?]+)\?([^\]:]*)(?::([^\]]*))?\]/g, ''))) problems.add(`${at}: broken [..] in "${t}"`) }
const notes = new Set(), who = new Set(), hidden = new Set(), fx = new Set(), shows = new Set()
for (const [id, beats] of Object.entries(book.blocks)) for (const b of beats) {
  inline(b.text, id)
  if (b.t === 'say' || b.t === 'enter' || b.t === 'ask' || b.t === 'want') who.add(b.who)
  if (b.t === 'fx') fx.add(b.name); if (b.t === 'show') shows.add(b.name)
  if (b.t === 'set') for (const e of b.edits) sets.set(e.match(/\w+/)[0], id)
  if (b.t === 'note') notes.add(b.id)
  if (b.t === 'if') read(b.cond, id)
  if (b.t === 'ask') b.opts.forEach((o) => { read(o.cond, id); inline(o.text, id) })
  if (b.t === 'want') { read(b.beside?.cond, id); b.hints.forEach((h) => inline(h, id)); if (!b.hints.length) hidden.add(id); for (const t of b.takes) { read(t.cond, id); for (const i of t.items) if (i !== '*' && !Object.keys(items).some((k) => i.endsWith('*') ? k.startsWith(i.slice(0, -1)) : k === i)) problems.add(`${id}: unknown item ${i}`) } }
  if ((b.t === 'give' || b.t === 'take') && !items[b.item]) problems.add(`${id}: unknown item ${b.item}`)
  if (b.t === 'use' && !SPOTS.includes(b.spot)) problems.add(`${id}: unknown spot ${b.spot}`)
  if (b.t === 'go' && !PLACES.includes(b.place)) problems.add(`${id}: unknown place ${b.place}`)
  if (b.t === 'unlock' && !roomNames[b.name]) problems.add(`${id}: unknown room ${b.name}`)
}
Object.values(book.sections).forEach((s) => read(s.cond, 'section'))
const engineSets = ['quality', 'gave', 'tried', 'six', 'scarf_given', 'nurse_blanket', 'night', 'yen', 'rooms', 'covered', 'owned', 'served']
for (const [k, at] of reads) if (!k.includes(':') && !sets.has(k) && !notes.has(k) && !engineSets.includes(k)) problems.add(`${at}: reads "${k}" but nothing sets it`)
const unread = [...sets].filter(([k]) => !reads.has(k)).map(([k]) => k)

const runs = Number(process.argv[2] ?? 300), ends = {}, laid = {}, seen = new Set(); let lines = 0, words = 0, choices = 0
const modes = ['kind', 'wild', 'lazy']
for (let r = 0; r < runs; r++) {
  let seed = r * 7919 + 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rnd() * a.length)], mode = modes[r % 3]
  let e = new Engine(book, { ...fresh(), seed: r + 1 }), steps = 0; e.run()
  try {
    while (e.wait.k !== 'over') {
      if (++steps > 9000) throw new Error('never ends, stuck on ' + JSON.stringify(e.wait))
      if (rnd() < 0.05) { const was = JSON.stringify(e.wait); e = new Engine(book, JSON.parse(JSON.stringify(e.s))); e.run(); if (JSON.stringify(e.wait) !== was) throw new Error(`reload changed ${was} to ${JSON.stringify(e.wait)}`) } // save and load anywhere
      const w = e.wait, s = e.s, b = e.beat; let ok = true
      for (const f of s.frames) seen.add(f.b)
      if (w.k === 'talk') ok = e.talk(w.who)
      else if (w.k === 'say') { if (r === 0) { lines++; words += w.text.split(' ').length } ok = e.next() }
      else if (w.k === 'timer' || w.k === 'fx') ok = e.next()
      else if (w.k === 'ask') { if (!w.opts.length) throw new Error('no choice at ' + w.text); if (r === 0) choices++; ok = e.choose(pick(w.opts).i) }
      else if (w.k === 'go') e.arrive(w.place)
      else if (w.k === 'use') ok = e.use(w.spot)
      else if (w.k === 'prep') ok = e.doPrep(mode === 'lazy' ? [] : Object.keys(prepJobs).sort(() => rnd() - .5).slice(0, 3))
      else if (w.k === 'want' && rnd() < .4 && ['mustard', 'chopsticks', 'bag'].some((x) => e.canLay(x))) { const open = JSON.stringify(s.frames), can = ['mustard', 'chopsticks', 'bag'].filter((x) => e.canLay(x)), x = pick(can); laid[x] = (laid[x] ?? 0) + 1; ok = e.lay(x); let k = 0; while (ok && e.wait.k === 'say' && k++ < 9) e.next(); if (JSON.stringify(e.s.frames) !== open) throw new Error('putting something down moved the story') }
      else if (w.k === 'want') {
        const all = Object.keys(items).filter((i) => items[i].from || s.bag.includes(i)), fits = (t) => all.filter((i) => t.items.some((x) => x === '*' || x === i || (x.endsWith('*') && i.startsWith(x.slice(0, -1)))))
        if (mode === 'wild' && rnd() < .5) { const i = pick(all); if (!s.bag.includes(i)) e.gain(i); const was = s.bag.length; e.offer(i, rnd()); }
        else { const good = b.takes.filter((t) => !t.stay && test(s, t.cond) && fits(t).length); if (!good.length) throw new Error('cannot be solved: ' + w.text + ' bag ' + s.bag); const i = pick(fits(pick(good))); if (!s.bag.includes(i)) e.gain(i); ok = e.offer(i, rnd()) }
      } else if (w.k === 'statues') { const n = mode === 'lazy' ? 3 : 5; for (let k = 0; k < n; k++) e.cover(k, 'hat'); if (mode !== 'lazy' && rnd() < .8) { if (rnd() < .3) { e.uncover(2); e.cover(5, 'hat'); e.cover(2, 'scarf') } else e.cover(5, 'scarf') } e.leaveStatues() }
      else if (w.k === 'end') { if (s.phase !== 'dawn') throw new Error('ends outside dawn'); if (mode !== 'lazy') for (const id of Object.keys(wares)) if (rnd() < .5) e.buy(id); ok = e.sleep() }
      if (!ok) throw new Error('refused ' + JSON.stringify(w))
    }
    const k = e.s.facts.ending; ends[k] = (ends[k] ?? 0) + 1
    if (r < 3) console.log(`run ${r} ${mode}: night ${e.s.night}, ${steps} steps, ${e.s.served} served, ¥${e.s.yen}, earned ¥${e.s.stats.earned}, rooms ${e.s.rooms.join(' ')}, owns ${e.s.owned.length}, pages ${e.s.notes.length}`)
  } catch (err) { problems.add(`run ${r} ${mode} night ${e.s.night}: ${err.message}`) ; if (problems.size > 12) break }
}
const never = Object.keys(book.blocks).filter((b) => !seen.has(b) && book.blocks[b].length)
console.log('people', [...who].join(' ')); console.log('fx', [...fx].join(' '), '| show', [...shows].join(' '))
console.log(`endings ${JSON.stringify(ends)} | one run: ${lines} lines, ${words} words, ${choices} choices | blocks never reached: ${never.length} ${never.slice(0, 6)}`)
console.log('facts set but never read:', unread.join(' ') || 'none'); console.log('wants without hints:', [...hidden].join(' ') || 'none')
console.log('put down beside what they had', JSON.stringify(laid))
console.log(problems.size ? 'FAIL\n' + [...problems].join('\n') : 'PASS'); process.exit(problems.size ? 1 : 0)
