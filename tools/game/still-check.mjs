// While the hands are at work nobody turns the player's head or pushes them aside; before and after the job both work. And what the hands held is back in the shop afterwards.
// usage: node tools/game/still-check.mjs [--pictures DIR]
import { game, shot, sheet } from '../play/lib.mjs'
const g = await game(), dir = process.argv.includes('--pictures') ? process.argv[process.argv.indexOf('--pictures') + 1] : null, all = []; let bad = 0
const say = (ok, t) => { console.log(ok ? 'ok  ' : 'FAIL', t); if (!ok) bad++ }
try {
  const p = await g.page({ night: 3 }); await p.evaluate(async () => { if (window.__game.place !== 'shop') await window.__game.go('shop', [0.1, -2.45, Math.PI]) }); await p.waitForTimeout(800)
  // somebody walks past close by, and somebody behind them starts to talk
  const nudge = () => p.evaluate(async () => { const G = window.__game, q = G.player, V = q.pos.constructor, a = [q.pos.x, q.pos.z, q.yaw, q.pitch], at = new V(q.pos.x - 0.3, q.level, q.pos.z + 0.1)
    q.glance(new V(0, 1.2, 0) /* the middle of the shop: a glance at something behind a wall is refused since note 23 */, 0.8); for (let i = 0; i < 50; i++) { q.makeWay(at, 0.02, 0, 1 / 60); await new Promise((f) => requestAnimationFrame(f)) }
    return { step: Math.hypot(q.pos.x - a[0], q.pos.z - a[1]), turn: Math.abs(q.yaw - a[2]) * 57.3 } })
  const things = () => p.evaluate(async () => { const { openings } = await import('/src/game/places.ts'); return { kettle: openings.kettle.value, pot: openings.pot.value } })
  for (const [job, spot] of [['kettle', [2.75, -2.35, 0, -0.52]], ['tea', [2.75, -2.35, 0, -0.52]], ['oden', [-1.3, -2.5, Math.PI, -0.4]]]) {
    const look = async (when) => { if (dir) { const f = `${dir}/${job}-${when}.jpg`; await shot(p, f); all.push([`${job} ${when}`, f]) } }
    await p.evaluate((a) => window.__game.player.stand(...a), spot); await p.waitForTimeout(400); await look('before')
    await p.evaluate((j) => { void window.__game.work(j); window.__game.player.stand(...window.__game.pose) }, job); await p.waitForTimeout(1500); const held = await things(), during = await nudge(); await look('during')
    say(during.step < 0.005 && during.turn < 0.5, `${job}, at work: pushed ${(during.step * 100).toFixed(1)} cm, turned ${during.turn.toFixed(1)} degrees`); say(held[job === 'oden' ? 'pot' : 'kettle'] === 1, `${job}: the one in the shop is away while it is in the hands`)
    await p.keyboard.press('Escape'); await p.waitForFunction('!window.__game.busy', null, { timeout: 8000 }); await p.waitForTimeout(500); const back = await things(); say(!back.kettle && !back.pot, `${job}: back in the shop afterwards`)
    await p.evaluate((a) => window.__game.player.stand(...a), spot); await p.waitForTimeout(400); await look('after'); const free = await nudge(); say(free.turn > 5, `${job}, afterwards: turns again (${free.turn.toFixed(0)} degrees), pushed ${(free.step * 100).toFixed(0)} cm`)
  }
  if (dir) sheet(all, `${dir}/s.jpg`, { cols: 3, width: 640 }); say(g.errors.length === 0, `${g.errors.length} errors ${g.errors.slice(0, 2)}`)
} finally { await g.close() }
console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0)
