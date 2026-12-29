// Three players who choose differently: what does each hear back? node tools/story/paths.mjs [--all] [--night N]
// Prints, for nights 4, 7, 10, 11, 13 and 14, every line that not all three hear. Fails when no two of them differ in eight.
import { readdirSync, readFileSync } from 'node:fs'
import { parseBook } from '../../src/game/story/parse.ts'
import { Engine, fresh, test } from '../../src/game/story/engine.ts'
import { items } from '../../src/game/story/items.ts'
const dir = 'src/game/story/', book = parseBook(Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.night')).map((f) => [f.slice(0, -6), readFileSync(dir + f, 'utf8')])))
const only = process.argv.includes('--night') ? Number(process.argv.at(-1)) : 0, NIGHTS = only ? [only] : [4, 7, 10, 11, 13, 14]
/** Player k takes answer k, thing k; pays for others (0), asks a clerk's questions (1), does neither (2). How well they pour differs, too. */
function play(k) {
  const e = new Engine(book, { ...fresh(), seed: 7 }), heard = {}; e.run()
  for (let n = 0; n < 9000 && e.wait.k !== 'over'; n++) {
    const w = e.wait, s = e.s, note = (t) => (heard[s.night] ??= []).push(t)
    if (w.k === 'talk') e.talk(w.who); else if (w.k === 'say') { note(`${w.who}: ${w.text}`); e.next() } else if (w.k === 'timer' || w.k === 'fx') e.next()
    else if (w.k === 'ask') { const pay = w.opts.find((o) => /paid for/.test(o.text)), ask = w.opts.find((o) => /^"(Do you need|One |Mustard|On the side)/.test(o.text)), o = (k === 0 && pay) || (k === 1 && ask) || w.opts[k % w.opts.length]; if (only) note(`   ? ${w.who}: ${w.text} | ${w.opts.map((x) => (x === o ? '*' : '') + x.text).join(' | ')}`); e.choose(o.i) }
    else if (w.k === 'go') e.arrive(w.place); else if (w.k === 'use') e.use(w.spot); else if (w.k === 'prep') e.doPrep(['broth', 'floor', 'kettle'])
    else if (w.k === 'statues') { for (let i = 0; i < 5; i++) e.cover(i, 'hat'); e.cover(5, 'scarf'); e.leaveStatues() }
    else if (w.k === 'want') {
      if (only) note(`   > ${w.who}: ${w.text}`)
      const seeds = { 0: ['granny', 7], 1: ['yamabiko', 8] }[k]; if (seeds && s.bag.includes('seeds') && w.who === seeds[0] && s.night === seeds[1]) { e.offer('seeds'); continue }
      const all = Object.keys(items).filter((i) => items[i].from || s.bag.includes(i)), can = e.beat.takes.filter((t) => !t.stay && test(s, t.cond)).flatMap((t) => all.filter((i) => t.items.some((x) => x === '*' || x === i || (x.endsWith('*') && i.startsWith(x.slice(0, -1))))))
      const i = can[k % can.length]; if (!s.bag.includes(i)) e.gain(i); if (only) note(`   < ${i}`); e.offer(i, [0.9, 0.6, 0.2][k])
    } else if (w.k === 'end') { if (only) s.notes.filter((x) => x.night === s.night).forEach((x) => note('   = ' + x.text)); e.sleep() }
  }
  return heard
}
const who = [0, 1, 2].map(play), differ = (a, b) => NIGHTS.reduce((n, x) => n + a[x].filter((t) => !b[x].includes(t)).length, 0)
if (only && process.argv.includes('--all')) { console.log(who[0][only].join('\n')); process.exit(0) }
for (const n of NIGHTS) { console.log(`\n### Night ${n}\n| Player 1 | Player 2 | Player 3 |\n|---|---|---|`); const own = who.map((h) => h[n].filter((t) => !who.every((g) => g[n].includes(t)))); for (let i = 0; i < Math.max(...own.map((o) => o.length)); i++) console.log('| ' + own.map((o) => (o[i] ?? '').replaceAll('|', '/')).join(' | ') + ' |') }
const d = [differ(who[0], who[1]), differ(who[0], who[2]), differ(who[1], who[2])]; console.log(`\nlines the first hears and the other does not: 1 and 2 ${d[0]}, 1 and 3 ${d[1]}, 2 and 3 ${d[2]}`)
const ok = only || Math.max(...d) >= 8; console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1)
