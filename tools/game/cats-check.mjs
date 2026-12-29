// The two cats: there on nights 1, 7 and 13, reached on foot, stroked, no prompt meanwhile, and the save is as it was but for s.facts.
// Also what they cost: triangles and milliseconds a frame. node tools/game/cats-check.mjs   (under a minute)
import { game, go, floors } from '../play/lib.mjs'
const g = await game({ width: 987, height: 973 }), fails = [], t0 = Date.now()
const ok = (v, text) => { if (!v) fails.push(text) }
/** Stand on a street spot and look at another, in whichever place one is in. */
async function at(p, x, z, look) {
  for (let i = 0; i < 2; i++) {
    await p.evaluate(([x, z, l]) => {
      const g = window.__game, pl = g.place, yaw = Math.atan2(-(l[0] - x), -(l[2] - z)), pitch = Math.atan2(l[1] - 1.55, Math.hypot(l[0] - x, l[2] - z))
      const [px, pz, turn] = pl === 'bridge' ? [12 - z, x + 29.8, Math.PI / 2] : pl === 'stop' ? [27.4 - x, 10.4 - z, Math.PI] : [x, z, 0]
      g.player.stand(px, pz, yaw - turn, pitch); g.player.level = g.player.y = 0
    }, [x, z, look])
    await p.waitForTimeout(150)
  }
}
const prompted = (p) => p.evaluate(() => [...document.querySelectorAll('body *')].some((e) => !e.children.length && e.textContent.includes('Pet the cat') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })))
const save = (p) => p.evaluate(() => { const { facts, ...rest } = window.__game.state; return JSON.stringify(rest) })
async function night(n) {
  const p = await g.page({ night: n, bare: false }), say = (t) => `night ${n}: ${t}`
  await go(p, 'street')
  const ground = await floors(p, 0.5)
  for (const [id, i] of [['sumi', 0], ['mochi', 1]]) {
    const who = await p.evaluate((i) => { const c = window.__game.cats(), k = c.cats[i]; return { n: c.cats.length, id: k.who.id, stand: k.who.stand, low: k.who.low } }, i)
    ok(who.n === 2 && who.id === id, say(id + ' is not there'))
    // lanes are in street coordinates while one stands in the street
    ok(ground.some((s) => Math.hypot(s.x - who.stand[0], s.z - who.stand[1]) < 0.7), say(id + ' cannot be reached on foot'))
    const look = [who.low[0], who.low[1] + 0.18, who.low[2]]
    await at(p, ...who.stand, look)
    await p.waitForFunction((i) => { const s = window.__game.cats().cats[i].s; return s.at === 'low' && s.jump < 0 }, i, { timeout: 8000 }).catch(() => {})
    await at(p, ...who.stand, look); await p.waitForTimeout(400)
    ok(await p.evaluate(() => window.__game.focus) === 'cat:' + id, say(id + ' cannot be aimed at'))
    ok(await prompted(p), say(id + ': no prompt'))
    const before = await save(p), count = await p.evaluate((id) => window.__game.state.facts['cat_' + id] ?? 0, id)
    await p.keyboard.press('KeyE'); await p.waitForTimeout(1500)
    ok(await p.evaluate(() => window.__game.cats().busy), say(id + ' is not being stroked'))
    ok(!(await prompted(p)) && !(await p.evaluate(() => window.__game.hots().some((h) => h[0].startsWith('cat')))), say(id + ': the prompt stays while stroking'))
    await p.waitForFunction(() => !window.__game.cats().busy, null, { timeout: 12000 }).catch(() => fails.push(say(id + ': the stroking never ends')))
    await p.waitForTimeout(300)
    ok(await p.evaluate((id) => window.__game.state.facts['cat_' + id], id) === count + 1, say(id + ': not noted in facts'))
    const after = await save(p), A = JSON.parse(before), B = JSON.parse(after)
    ok(after === before, say(id + ': the save changed outside facts: ' + Object.keys(B).filter((k) => JSON.stringify(A[k]) !== JSON.stringify(B[k])).map((k) => `${k} ${JSON.stringify(A[k])} -> ${JSON.stringify(B[k])}`).join(', ').slice(0, 300)))
  }
  return p
}
const [first] = await Promise.all([1, 7, 13].map(night))
// ---- cost: the worst view, one metre from a cat
await at(first, -14.12, 8.72, [-14.74, 0.68, 8.78]); await first.waitForTimeout(2500)
const cost = await first.evaluate(async () => {
  const g = window.__game, c = g.cats(), device = g.renderer.backend.device
  const tris = c.cats.reduce((n, k) => { k.m.root.traverse((o) => { if (o.isMesh) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 }); return n }, 0)
  const crates = c.cats.reduce((n, k) => { k.crate.traverse((o) => { if (o.isMesh) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 }); return n }, 0)
  let t = performance.now(); for (let i = 0; i < 600; i++) c.update(1 / 60, 100 + i / 60, true); const cpu = (performance.now() - t) / 600
  // as the game does it: never a picture in the middle of making a program ready, and always to the screen
  const ready = async () => { while (g.renderer._precompilationState) await new Promise((r) => setTimeout(r)) }
  g.hold(true)
  const show = (v) => { for (const k of c.cats) { k.m.root.visible = v; k.crate.visible = v } }
  const run = async (v) => { show(v); const t = performance.now(); for (let i = 0; i < 40; i++) { await ready(); g.renderer.setRenderTarget(null); g.frame(); await device?.queue.onSubmittedWorkDone() } return (performance.now() - t) / 40 }
  await run(true); const d = []; for (let i = 0; i < 9; i++) { const a = await run(true), b = await run(false); d.push(a - b) }
  show(true); g.hold(false); d.sort((a, b) => a - b)
  return { tris, crates, cpu, draw: d[4], spread: [d[2], d[6]] }
})
const ms = cost.cpu + Math.max(0, cost.draw)
console.log(`cats ${cost.tris} triangles, crates ${cost.crates}; update ${cost.cpu.toFixed(3)} ms, drawing ${cost.draw.toFixed(3)} ms (middle half ${cost.spread.map((v) => v.toFixed(2)).join(' to ')}), together ${ms.toFixed(3)} ms`)
ok(cost.tris + cost.crates <= 30000, `${cost.tris + cost.crates} triangles, at most 30000`)
ok(ms <= 0.3, `${ms.toFixed(3)} ms a frame, at most 0.3`)
ok(!g.errors.length, 'page errors: ' + g.errors.slice(0, 3).join(' | '))
for (const f of fails) console.log('  FAIL ' + f)
console.log(`cats-check: ${fails.length} faults, ${g.errors.length} page errors, ${((Date.now() - t0) / 1000).toFixed(0)} s`); await g.close(); process.exit(fails.length ? 1 : 0)
