// Moving the mouse while the game walks you to a job must not leave the job facing the wrong way; afterwards the mouse turns the head again.
// usage: node tools/game/glide-check.mjs [--pictures DIR]
import { game, shot, sheet } from '../play/lib.mjs'
const g = await game(), dir = process.argv.includes('--pictures') ? process.argv[process.argv.indexOf('--pictures') + 1] : null; let bad = 0
const say = (ok, t) => { console.log(ok ? 'ok  ' : 'FAIL', t); if (!ok) bad++ }
try {
  const p = await g.page({ night: 3, bare: false }), pose = () => p.evaluate(() => window.__game.pose), off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
  await p.evaluate(async () => { if (window.__game.place !== 'shop') await window.__game.go('shop', [0.1, -2.45, Math.PI]) }); await p.waitForTimeout(800)
  // one press where nothing can be used, held to the end: a press on something usable would begin a job
  let clear = false; for (const spot of [[0, 1.2, 0, 0.9], [0, 1.2, Math.PI, 0.9], [0.1, -2.4, Math.PI, 0.9], [-1, 1.2, 0, -1.1]]) { await p.evaluate((a) => window.__game.player.stand(...a), spot); await p.waitForTimeout(500); if (await p.evaluate(() => !window.__game.focus && !window.__game.busy)) { clear = true; break } }
  say(clear, 'a spot with nothing to use'); await p.mouse.move(480, 300); await p.mouse.down()
  const shake = async (ms) => { const t = Date.now(); for (let i = 0; Date.now() - t < ms; i++) { await p.mouse.move(480 + 90 * Math.sin(i), 300 + 40 * Math.cos(i * 1.7)); await p.waitForTimeout(16) } }
  for (const [name, x, z, yaw, pitch] of [['windows', 2.6, 2.35, Math.PI, -0.02], ['kettle', 2.75, -2.35, 0, -0.52], ['lanterns', 1.5, 0.2, Math.PI, 0.42]]) {
    await p.evaluate((a) => window.__game.player.glide(...a), [x, z, yaw, pitch]); await shake(450); await p.waitForTimeout(700)
    const [px, pz, y, t] = await pose(); say(off(y, yaw) < 0.06 && Math.abs(t - pitch) < 0.06 && Math.hypot(px - x, pz - z) < 0.05, `${name}: ${Math.round(off(y, yaw) * 57.3)} degrees off sideways, ${Math.round(Math.abs(t - pitch) * 57.3)} up or down (bar 3)`)
  }
  await p.mouse.move(480, 300); await p.waitForTimeout(100); const [, , start] = await pose(); await p.mouse.move(600, 300, { steps: 6 }); await p.waitForTimeout(200); const [, , after] = await pose(); await p.mouse.up()
  say(off(start, after) > 0.1, `the mouse turns the head again: ${Math.round(off(start, after) * 57.3)} degrees`)
  if (dir) { const all = []; for (const job of ['windows', 'kettle', 'broth']) { await p.evaluate((j) => void window.__game.work(j), job); await p.waitForTimeout(2200); await shot(p, `${dir}/${job}.jpg`); all.push([job, `${dir}/${job}.jpg`]); await p.keyboard.press('Escape'); await p.waitForTimeout(900) }
    await p.evaluate(() => { window.__game.player.stand(-1.3, -2.5, Math.PI, -0.4); void window.__game.work('oden') }); await p.waitForTimeout(2200); await shot(p, `${dir}/oden.jpg`); all.push(['oden', `${dir}/oden.jpg`]); sheet(all, `${dir}/s.jpg`, { cols: 2, width: 800 }) }
  say(g.errors.length === 0, `${g.errors.length} errors ${g.errors.slice(0, 2)}`)
} finally { await g.close() }
console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0)
