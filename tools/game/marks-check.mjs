// Can you see who speaks, and does nobody stand in anybody? node tools/game/marks-check.mjs [--night 11] [--shots dir] [--all]
// 1. Plays all nights many times without a screen and keeps every line said in the shop by somebody who stands there: night, part of the
//    night, who speaks, and who stands on which mark.
// 2. Puts each of those pictures up in the real shop (game.ts, stage) and looks at the speaker's face from the usual place behind the counter:
//    five points of it, against everything in the shop and everybody in it. And no two may stand closer than their two half widths.
// A face counts as covered when three of the five points are. Whoever sits by the window cannot step aside: those lines are listed, the player glides (game.ts, intoView).
import { readdirSync, readFileSync, mkdirSync } from 'node:fs'
import { parseBook } from '../../src/game/story/parse.ts'
import { Engine, fresh, test } from '../../src/game/story/engine.ts'
import { items } from '../../src/game/story/items.ts'
import { game, shot } from '../play/lib.mjs'
const arg = (k) => { const i = process.argv.indexOf('--' + k); return i < 0 ? null : process.argv[i + 1] }, only = Number(arg('night')) || 0, dir = arg('shots')
const from = 'src/game/story/', book = parseBook(Object.fromEntries(readdirSync(from).filter((f) => f.endsWith('.night')).map((f) => [f.slice(0, -6), readFileSync(from + f, 'utf8')])))
const scenes = new Map()
for (let r = 0; r < 160; r++) {
  let seed = r * 7919 + 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rnd() * a.length)]
  const e = new Engine(book, { ...fresh(), seed: r + 1 }); e.run()
  for (let n = 0; n < 9000 && e.wait.k !== 'over'; n++) {
    const w = e.wait, s = e.s, b = e.beat, here = s.people.filter((p) => !p.place || p.place === 'shop')
    if (s.place === 'shop' && (w.k === 'say' || w.k === 'ask' || w.k === 'want') && (w.who === '_' || w.who === 'me' ? here.length > 1 : here.some((p) => p.who === w.who))) {
      const people = here.map((p) => ({ who: p.who, spot: p.spot })), who = w.who === 'me' ? '_' : w.who, key = [s.night, s.phase, who, people.map((p) => p.who + ' ' + p.spot).join(', ')].join(' | ')
      if (!scenes.has(key)) scenes.set(key, { night: s.night, phase: s.phase, who, people, on: here.find((p) => p.who === who)?.spot, text: String(w.text ?? '').slice(0, 60), n: 0 }); scenes.get(key).n++
    }
    let ok = true
    if (w.k === 'talk') ok = e.talk(w.who); else if (['say', 'timer', 'fx'].includes(w.k)) ok = e.next()
    else if (w.k === 'ask') ok = e.choose(pick(w.opts).i); else if (w.k === 'go') ok = e.arrive(w.place); else if (w.k === 'use') ok = e.use(w.spot)
    else if (w.k === 'prep') ok = e.doPrep(['broth', 'windows', 'lanterns']); else if (w.k === 'end') ok = e.sleep()
    else if (w.k === 'statues') { for (let i = 0; i < 5; i++) e.cover(i, 'hat'); e.cover(5, 'scarf'); e.leaveStatues() }
    else if (w.k === 'want') {
      const all = b.takes.filter((t) => !t.stay && test(s, t.cond)).flatMap((t) => t.items), fits = Object.keys(items).filter((i) => all.some((x) => x === '*' || x === i || (x.endsWith('*') && i.startsWith(x.slice(0, -1)))) && (items[i].from || s.bag.includes(i)))
      const it = pick(fits); if (!it) break; if (!s.bag.includes(it)) e.gain(it); ok = e.offer(it, 0.8)
    } else break
    if (ok === false) break
  }
}
const list = [...scenes.values()].filter((s) => !only || s.night === only).sort((a, b) => a.night - b.night || (a.phase < b.phase ? -1 : 1))
console.log(`${list.length} pictures of somebody speaking in the shop, nights ${[...new Set(list.map((s) => s.night))].join(' ')}`)
let count = 0; const g = await game({ width: 960, height: 574 }), bad = [], sits = [], close = new Map(); if (dir) mkdirSync(dir, { recursive: true })
async function half(list) { // two pages side by side in the one browser
const p = await g.page({ night: 6, skip: 'evening', talk: false, atOnce: true })
await p.evaluate(async () => {
  const { sight } = await import('/src/game/ui/interaction.ts'), { bodyOf, hides, overlap, SEATED, USUAL } = await import('/src/game/cast/marks.ts'), T = await import('/node_modules/three/build/three.core.js'), G = window.__game
  const eye = new T.Vector3(), to = new T.Vector3(); let free = null, seen = null
  window.__marks = async (s) => {
    const people = await G.stage(s.night, s.phase, s.people)
    const from = s.night === 11 && s.phase === 'two' ? SEATED : USUAL; eye.set(from.x, from.y, from.z); G.player.seat = from === SEATED ? eye.clone() : null; G.player.stand(from.x, from.z, from === SEATED ? 0.95 : Math.PI, 0); for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r))
    if (!free || from !== seen) { seen = from; let top = people[0].object; while (top.parent) top = top.parent; const skip = new Set([...people.map((a) => a.object), G.camera, G.player.object]); const all = []; top.traverse((o) => { if (o.userData.hand) all.push(o) }); all.forEach((o) => skip.add(o)); free = await sight(top, (o) => skip.has(o), new T.Box3(new T.Vector3(-4.3, 0.2, -2.45), new T.Vector3(4.3, 2.2, 3.4))) }
    const sat = (p) => p.spot === 'seat' || p.spot === 'bench', stood = people.map((p) => { const q = p.object.position, low = sat(p) ? 0.3 : 0; return { who: p.id, x: q.x, z: q.z, y: q.y, face: p.headHeight - low, top: p.height - low } }), me = stood.find((p) => p.who === s.who); if (!me && s.who !== '_') return { gone: true }
    const near = []; for (const a of stood) for (const b of stood) if (a.who < b.who) { const d = overlap(a, b); if (d > 0.03) near.push([a.who, b.who, d.toFixed(2)]) }
    const at = stood.map((p) => `${p.who} ${p.x.toFixed(2)},${p.z.toFixed(2)}`); if (!me) return { by: [], near, at }
    const D = Math.hypot(me.x - eye.x, me.z - eye.z), px = (me.z - eye.z) / D, pz = -(me.x - eye.x) / D, r = bodyOf(me.who).head; let goods = 0
    for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 0.8], [0, -0.8]]) if (!free(eye, to.set(me.x + px * r * u, me.y + me.face + r * v, me.z + pz * r * u))) goods++
    const by = goods ? [['goods', goods]] : []; for (const o of stood) if (o !== me) { const n = Math.round(hides(o, me, from) * 5); if (n) by.push([o.who, n]) }
    return { by, near, seated: sat(people.find((p) => p.id === s.who)), at }
  }
})
for (let k = 0; k < 2 && list.length; k++) await p.evaluate((s) => window.__marks(s), list[0]) // the page has just begun: the first pictures do not count
for (const s of list) {
  const r = await p.evaluate((s) => window.__marks(s), s), name = `night ${s.night} ${s.phase}, ${s.who === '_' ? 'nobody speaks' : s.who + ' on ' + s.on}`, i = ++count
  if (r.gone) { bad.push(name + ': not there'); continue }
  const covered = r.by.some(([, n]) => n >= 3), line = `${name}: ${r.by.map((x) => x.join(' ')).join(', ')} of 5 | "${s.text}" | ${r.at.join('; ')}`
  if (covered) (r.seated && r.by.every(([w, n]) => w === 'goods' || n < 3) ? sits : bad).push(line)
  for (const [a, b, d] of r.near) { const k = `night ${s.night} ${s.phase}: ${a} and ${b}`; if (!close.has(k)) close.set(k, `${k} by ${d} m | ${r.at.join('; ')}`) }
  if (dir && (covered || r.near.length || process.argv.includes('--all'))) await shot(p, `${dir}/n${String(s.night).padStart(2, '0')}-${s.phase}-${s.who}-${i}.jpg`)
}
}
const cut = Math.ceil(list.length / 2); await Promise.all([half(list.slice(0, cut)), half(list.slice(cut))]); await g.close()
for (const x of bad) console.log('COVERED  ' + x); for (const x of close.values()) console.log('IN EACH OTHER  ' + x); for (const x of sits) console.log('seated, behind goods (the player glides)  ' + x)
const crash = g.errors.filter((e) => e.startsWith('CRASH')); for (const e of crash) console.log(e)
console.log(`${list.length} pictures, ${bad.length} faces covered, ${close.size} pairs in each other, ${sits.length} seated ones behind goods`)
const ok = !bad.length && !close.size && !crash.length; console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1)
