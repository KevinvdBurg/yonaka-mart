// Can you see who speaks to you, from wherever you may well be standing? node tools/game/seen-check.mjs [--night 6] [--all] [--shots dir]
// 1. Plays all nights many times without a screen and keeps who begins to speak in the shop, on which mark, beside whom, and who has to be greeted first.
// 2. Puts each of those up in the real shop (game.ts, stage) and stands on the places below. Where the talk can begin from there, lines go from the
//    eye to the face and the breast, past the shop with what lies on top of the shelves, and past the other guests.
// 3. Whoever is hidden gets the step the game gives them (src/game/seen.ts); after it most of the nine points of the face are free (marks-check fails at three of
//    five). From three hidden points of face and breast together on they take that step.
// The table: . no talk from here; o seen at once; > takes a step first; < you glide a little to the side; ~ sits, you see a part of the face; # hidden (a miss)
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { parseBook } from '../../src/game/story/parse.ts'
import { Engine, fresh, test } from '../../src/game/story/engine.ts'
import { items } from '../../src/game/story/items.ts'
import { game, shot } from '../play/lib.mjs'
const arg = (k) => { const i = process.argv.indexOf('--' + k); return i < 0 ? null : process.argv[i + 1] }, only = Number(arg('night')) || 0, dir = arg('shots'), t0 = Date.now()
/** Where a player stands when somebody begins, x and z in the shop. */
export const PLACES = [['behind counter', 0.1, -2.45], ['behind, by the pot', -1.4, -2.45], ['behind, by the buns', 2.3, -2.45], ['foot of stairs', 3.95, -2.7], ['before counter', 0.9, 0.3], ['left shelf, front', -2.3, 0.45], ['left shelf, back', -2.3, 2.15], ['cards, front', 2.3, 0.45], ['cards, back', 1.6, 2.15], ['behind the hat', 1.91, 2.2], ['drinks', 3.5, 0.3], ['magazines', -3.0, 2.6], ['door', 0, 2.95]]
const from = 'src/game/story/', book = parseBook(Object.fromEntries(readdirSync(from).filter((f) => f.endsWith('.night')).map((f) => [f.slice(0, -6), readFileSync(from + f, 'utf8')])))
const scenes = new Map()
for (let r = 0; r < 160; r++) {
  let seed = r * 7919 + 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rnd() * a.length)]
  const e = new Engine(book, { ...fresh(), seed: r + 1 }); e.run()
  for (let n = 0; n < 9000 && e.wait.k !== 'over'; n++) {
    const w = e.wait, s = e.s, b = e.beat, here = s.people.filter((p) => !p.place || p.place === 'shop')
    if (s.place === 'shop' && (w.k === 'say' || w.k === 'ask' || w.k === 'want') && here.some((p) => p.who === w.who)) {
      const people = here.map((p) => ({ who: p.who, spot: p.who === s.facts.stirs && p.spot === 'seat' ? 'far' /* they say it standing, and sit down after (game.ts, comeIn) */ : p.spot })), key = [s.night === 11 && s.phase !== 'evening', s.night === 12 && s.phase === 'two', w.who, ...people.map((p) => p.who + ' ' + p.spot).sort()].join('|')
      if (!scenes.has(key)) scenes.set(key, { night: s.night, phase: s.phase, who: w.who, people, first: s.greeted ?? (s.facts.stirs === w.who ? null : w.who), text: String(w.text ?? '').slice(0, 60) })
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
// at two on night 11 you sit at the window as the customer: marks-check looks from there
const list = [...scenes.values()].filter((s) => (!only || s.night === only) && !(s.night === 11 && s.phase !== 'evening')).sort((a, b) => a.night - b.night)
const g = await game({ width: 960, height: 574 }), rows = [], bad = [], raw = [], sits = []; if (dir) mkdirSync(dir, { recursive: true })
async function some(list) {
  const p = await g.page({ night: 6, skip: 'evening', talk: false, atOnce: true })
  await p.evaluate(async () => {
    const { sight } = await import('/src/game/ui/interaction.ts'), { bodyOf } = await import('/src/game/cast/marks.ts'), S = await import('/src/game/seen.ts'), { wayTo } = await import('/src/game/walk.ts'), T = await import('/node_modules/three/build/three.core.js'), G = window.__game; void bodyOf
    let free = null
    window.__seen = async (s, places) => {
      G.hold(true) /* nothing has to be drawn */; G.player.seat = null; G.player.stand(0.1, -2.45, Math.PI, 0); let people = []
      for (let i = 0; i < 40 && people.length < s.people.length; i++) { people = await G.stage(s.night, s.phase, s.people); if (people.length < s.people.length) await new Promise((r) => setTimeout(r, 250)) } // the page may still be beginning
      if (!free) { let top = people[0].object; while (top.parent) top = top.parent; const skip = new Set([...people.map((a) => a.object), G.camera, G.player.object]); top.traverse((o) => { if (o.userData.hand) skip.add(o) }); free = await sight(top, (o) => skip.has(o), new T.Box3(new T.Vector3(-4.4, 0.2, -3.2), new T.Vector3(4.4, 2.2, 3.4))) }
      const low = (p) => (p.spot === 'seat' || p.spot === 'bench' ? 0.3 : 0), stood = people.map((p) => { const q = p.object.position; return { who: p.id, x: q.x, z: q.z, y: q.y, face: p.headHeight - low(p), top: p.height - low(p) } }), me = stood.find((o) => o.who === s.who); if (!me) return null
      const others = stood.filter((o) => o !== me), spot = people.find((p) => p.id === s.who).spot, sits = ['seat', 'bench', 'stockroom', 'stool', 'workroom'].includes(spot) || (s.night === 12 && s.phase === 'two' && s.who === 'kitsune') /* on her high stool */, was = G.camera.position.clone(), out = []
      for (const [name, x, z] of places) {
        const eye = { x, y: 1.55, z }; G.camera.position.set(x, 1.55, z)
        const near = stood.some((o) => Math.hypot(o.x - x, o.z - z) < 0.55), begins = !near && G.player.fits(x, z) && (s.first === null || (stood.some((o) => o.who === s.first) ? G.greets(s.first) : true)); if (!begins) { out.push({ name, m: '.' }); continue }
        const h = S.hidden(eye, me, others, free, true); let m = S.clearly(h) ? 'o' : '', to = null
        if (!m && !sits) { to = S.intoOpen({ eye, me, home: [me.x, me.z], others, free, shop: true, fits: (a, b) => G.player.fits(a, b), ground: () => me.y, way: (a, b) => { let d = 0, q = [me.x, me.z]; for (const v of wayTo(q, [a, b], [])) { d += Math.hypot(v[0] - q[0], v[1] - q[1]); q = v } return d } }); if (to) m = S.hidden(eye, { ...me, x: to[0], z: to[1] }, others, free, true).face < 5 ? '>' : '#' }
        const line = (a, b) => [0.34, 0.67, 1].every((u) => G.player.fits(x + (a - x) * u, z + (b - z) * u))
        if (!m && S.lookRound({ eye, me, others, free, shop: true, open: line })) m = '<'
        if (!m) m = h.face >= 3 ? (sits ? '~' : h.face >= 5 ? '#' : 'o') : 'o'
        out.push({ name, m, h, to, d: Math.hypot(me.x - x, me.z - z) })
      }
      G.camera.position.copy(was); return { out, at: stood.map((o) => `${o.who} ${o.x.toFixed(2)},${o.z.toFixed(2)}`).join('; ') }
    }
  })
  for (const s of list) {
    const r = await p.evaluate(([s, places]) => window.__seen(s, places), [s, PLACES]); if (!r) { bad.push(`night ${s.night} ${s.who}: not there`); continue }
    const name = `n${s.night} ${s.phase} ${s.who} ${s.people.find((q) => q.who === s.who).spot}${s.people.length > 1 ? ' +' + s.people.filter((q) => q.who !== s.who).map((q) => q.who).join('+') : ''}`
    rows.push([s.night, name, r.out.map((o) => o.m).join('  ')])
    for (const o of r.out) { const line = `${name}, from ${o.name}: face ${o.h?.face}/9 breast ${o.h?.breast}/3 behind ${o.h?.by.join(' ')}${o.to ? ` -> ${o.to.map((v) => v.toFixed(2))}` : ''} | ${r.at} | ${s.text}`; if (o.m === '#') bad.push(line); if (o.m === '>') raw.push(line); if (o.m === '~') sits.push(line) }
  }
}
const t1 = Date.now(); const four = [0, 1, 2].map((k) => list.filter((_, i) => i % 3 === k)); await Promise.all(four.map(some)); console.log(`looked at in ${((Date.now() - t1) / 1000).toFixed(0)} s, ${((t1 - t0) / 1000).toFixed(0)} s before that`); await g.close()
console.log(PLACES.map(([n], i) => `${i + 1} ${n}`).join(' | ')); console.log(' '.repeat(52) + PLACES.map((_, i) => String(i + 1).padEnd(3)).join('')); for (const [, n, r] of rows.sort((a, b) => a[0] - b[0])) console.log(n.slice(0, 50).padEnd(52) + r)
if (process.argv.includes('--all')) for (const x of raw) console.log('STEP    ' + x); for (const x of sits) console.log('SITS    ' + x); for (const x of bad) console.log('HIDDEN  ' + x)
const crash = g.errors.filter((e) => e.startsWith('CRASH')); for (const e of crash) console.log(e)
const begins = rows.reduce((n, r) => n + r[2].replace(/[.\s]/g, '').length, 0)
console.log(`${rows.length} talks from ${PLACES.length} places: ${begins} can begin; ${raw.length} need a step first, ${sits.length} seated and half seen, ${bad.length} hidden; ${((Date.now() - t0) / 1000).toFixed(0)} s`)
const ok = !bad.length && !crash.length; console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1)
