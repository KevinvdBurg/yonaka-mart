// What a player earns, night by night, and whether it can all be spent. node tools/game/money-check.mjs [runs]
import { readdirSync, readFileSync } from 'node:fs'
import { parseBook } from '../../src/game/story/parse.ts'
import { Engine, fresh, test } from '../../src/game/story/engine.ts'
import { forStreet, items, STREET_FROM, wares } from '../../src/game/story/items.ts'
const dir = 'src/game/story/', book = parseBook(Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.night')).map((f) => [f.slice(0, -6), readFileSync(dir + f, 'utf8')])))
const runs = Number(process.argv[2] ?? 200), total = Object.values(wares).reduce((n, w) => n + w.price, 0), cheap = Object.entries(wares).filter(([id]) => !forStreet(id)).sort((a, b) => a[1].price - b[1].price).map(([id]) => id), gifts = Object.keys(wares).filter(forStreet).sort((a, b) => wares[a].price - wares[b].price)
const by = Array.from({ length: 15 }, () => []), all = [], last = [], left = [], teased = [], street = [], per = {}
for (let r = 0; r < runs; r++) {
  let seed = r * 7919 + 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rnd() * a.length)], good = [0.55, 0.7, 0.85][r % 3]
  const e = new Engine(book, { ...fresh(), seed: r + 1 }); e.run(); let tease = 0
  for (let i = 0; e.wait.k !== 'over' && i < 9000; i++) {
    const w = e.wait, s = e.s, b = e.beat
    if (/^t_/.test(s.frames.at(-1)?.b ?? '') && w.k === 'say' && w.who !== '_') tease++
    if (w.k === 'talk') e.talk(w.who); else if (['say', 'timer', 'fx'].includes(w.k)) e.next(); else if (w.k === 'ask') e.choose(pick(w.opts).i); else if (w.k === 'go') e.arrive(w.place); else if (w.k === 'use') e.use(w.spot)
    else if (w.k === 'prep') e.doPrep(['broth', 'windows', 'kettle']); else if (w.k === 'statues') { for (let k = 0; k < 5; k++) e.cover(k, 'hat'); e.leaveStatues() }
    else if (w.k === 'want') {
      const fits = Object.keys(items).filter((x) => (items[x].from || s.bag.includes(x)) && b.takes.some((t) => !t.stay && test(s, t.cond) && t.items.some((y) => y === '*' || y === x || (y.endsWith('*') && x.startsWith(y.slice(0, -1))))))
      const wrong = rnd() < 0.15 ? 'ice' : null, x = wrong ?? pick(fits); if (!s.bag.includes(x)) e.gain(x); e.offer(x, Math.min(1, good + rnd() * 0.2))
    } else if (w.k === 'end') { by[s.night].push(s.stats.earned ?? 0); for (const id of cheap) e.buy(id); if (s.night >= STREET_FROM && cheap.every((id) => s.owned.includes(id))) for (const id of gifts) e.buy(id); if (s.night === 13) { all.push(s.owned.filter((id) => !forStreet(id)).length); street.push(s.owned.filter(forStreet).length) } if (s.night === 14) left.push(s.yen); e.sleep() }
  }
  last.push(e.s.owned.length); teased.push(tease)
}
const q = (a, p) => a.toSorted((x, y) => x - y)[Math.floor((a.length - 1) * p)]
by.forEach((a, n) => a.length && console.log(`night ${n}: earned so far ¥${q(a, 0.05)} | ¥${q(a, 0.5)} | ¥${q(a, 0.95)}`))
const full = all.filter((n) => n === cheap.length).length / all.length
console.log(`everything costs ¥${total}. All ${cheap.length} owned at dawn of night 13: ${(full * 100).toFixed(0)}% of players; fewest ${q(all, 0)}. In the till after the last night: ¥${q(left, 0)} to ¥${q(left, 1)}. Teased ${q(teased, 0.5)} times (0.15 wrong).`)
console.log(`gifts for the street at dawn of night 13, after the shop's own: ${[0, 1, 2, 3, 4].map((n) => n + ': ' + ((street.filter((x) => x === n).length / street.length) * 100).toFixed(0) + '%').join(', ')}`)
const ok = full >= 0.95 && q(left, 1) === 0; console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1)
