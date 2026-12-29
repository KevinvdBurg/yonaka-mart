// Night 11: the tanuki half behind the shelf's edge can be greeted; one whose head is wholly behind it cannot. Real keys.
import { game, quiet, shot } from './lib.mjs'
const g = await game({ width: 1280, height: 720 }), p = await g.page({ night: 11, bare: false }), W = () => p.evaluate(() => window.__game.wait), rest = (n) => p.waitForTimeout(n)
const turn = async (x, z, at) => { await p.evaluate(([x, z, at]) => { const dx = at[0] - x, dz = at[2] - z; window.__game.player.stand(x, z, Math.atan2(-dx, -dz), Math.atan2(at[1] - 1.5, Math.hypot(dx, dz))) }, [x, z, at]); await rest(500) }
const t0 = Date.now(); while (Date.now() - t0 < 60000) { // to the evening, as one plays it
  const s = await p.evaluate(() => { const g = window.__game; return { w: g.wait, modal: !!g.modal, busy: g.busy, place: g.place, hots: g.hots() } })
  if (s.w.k === 'talk' && s.w.who === 'tanuki' && s.place === 'shop' && !s.busy) break
  if (s.modal) { await p.keyboard.press('Escape'); await rest(500); continue }
  if (s.w.k === 'say' || s.busy) { await p.keyboard.press('KeyE'); await rest(250); continue }
  const id = s.w.k === 'use' ? 'spot:' + s.w.spot : 'exit', h = s.hots.find((h) => h[0].startsWith(id)); if (h) { await p.evaluate((at) => { const c = window.__game.player.pos, d = Math.hypot(at[0] - c.x, at[2] - c.z) || 1, k = Math.min(1, 1.1 / d); const x = at[0] + (c.x - at[0]) * k, z = at[2] + (c.z - at[2]) * k; window.__game.player.stand(x, z, Math.atan2(-(at[0] - x), -(at[2] - z)), Math.atan2(at[1] - 1.5, 1.1)) }, h.slice(1, 4)); await rest(400); await p.keyboard.press('KeyE') } await rest(600)
}
await rest(3500); let bad = 0
const say = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++ }
const w0 = await W(); say(w0.k === 'talk' && w0.who === 'tanuki', 'the tanuki waits to be greeted: ' + JSON.stringify(w0))
const act = (await p.evaluate(() => window.__game.actors())).find((a) => a[0] === 'tanuki'); console.log(JSON.stringify(act)); const T = [-0.71, 0.7, 1.7]
for (const [x, z, where] of [[2.6, -2.5, 'at the far end of the counter'], [2.0, -2.4, 'beside the bun case'] /* from the stairs the case itself is under the dot */]) { // too far to talk: he waves back, and says nothing yet
  await turn(-2.6, -2.5, T) // they wave back once, until one has been somewhere else
  await turn(x, z, T); const word = await p.locator('body').innerText(); await shot(p, `captures/tmp/greet/far-${x}.png`); await p.keyboard.press('KeyE'); await rest(700); await shot(p, `captures/tmp/greet/far-${x}-after.png`)
  const w = await W(); say(/Wave/.test(word) && w.k === 'talk', `${where}: ${/Wave/.test(word) ? 'Wave' : /Good evening/.test(word) ? 'Good evening' : 'nothing'}, then ${w.k}`); if (w.k !== 'talk') break
  await rest(900)
}
await turn(-2.9, 0.3, T); await shot(p, 'captures/tmp/greet/hidden.png'); await p.keyboard.press('KeyE'); await rest(400); say((await W()).k === 'talk', 'whole head behind the shelf: E greets nobody')
await turn(-1.9636, -0.2081, T); await shot(p, 'captures/tmp/greet/half.png'); await p.keyboard.press('KeyE'); await rest(400); say((await W()).k !== 'talk', 'half a face past the shelf: E greets')
for (const e of g.errors) { console.log(e); if (e.startsWith('CRASH')) bad++ } await g.close(); console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0)
