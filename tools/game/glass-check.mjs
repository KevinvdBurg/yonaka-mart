// Night 1, before opening: one job, somebody at the glass, a knock and a line, the sign, and the same person comes in. Timed for a player who does the job by hand.
// node tools/game/glass-check.mjs [--size 960x600] [--job Trim] [--shots folder] [--reload]      YONAKA_ROOT=<other copy> times an older game (three jobs, nobody outside)
import { game, shot } from '../play/lib.mjs'
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] }, [width, height] = arg('size', '960x600').split('x').map(Number), dir = arg('shots', ''), slow = process.argv.includes('--slow') /* reads the page and each tip first, and goes round once in about two seconds */, order = (arg('job', '') ? [arg('job')] : []).concat(['Skim', 'Wipe', 'Trim', 'Mop', 'Fill'])
const g = await game({ width, height }), p = await g.page({ talk: false, bare: false, atOnce: true }), rest = (n) => p.waitForTimeout(n), t0 = Date.now(), now = () => +((Date.now() - t0) / 1000).toFixed(1)
const old = !!process.env.YONAKA_ROOT; let bad = 0, n = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', t) }, pic = (name) => dir && shot(p, `${dir}/${String(n++).padStart(2, '0')}-${name}.jpg`)
const G = () => p.evaluate(() => { const g = window.__game; return { w: g.wait, busy: g.busy, modal: !!g.modal, place: g.place, phase: g.state.phase, prep: g.state.prep, people: g.state.people.length, actors: g.actors(), hots: g.hots(), job: !!document.querySelector('.ym .tip.job')?.textContent } })
const at = {}, mark = (k) => { at[k] ??= now() }; let twice = false, seen = null, outside = false, jobs = 0, reloaded = !process.argv.includes('--reload')
const look = async (x, z, tx, ty, tz) => { await p.evaluate((a) => { const [x, z, tx, ty, tz] = a; window.__game.player.stand(x, z, Math.atan2(-(tx - x), -(tz - z)), Math.atan2(ty - 1.55, Math.hypot(tx - x, tz - z))) }, [x, z, tx, ty, tz]); await rest(700) }
while (now() < (old ? 150 : 100)) {
  const s = await G(), him = s.actors.filter((a) => a[0] === 'office'); if (him.length > 1) twice = true
  if (s.phase === 'dusk' && him.length && s.people === 0) { outside = true; seen = him[0] }
  if (s.modal) {
    const prep = p.locator('.ym .prep .paper button, .ym .prep button'), start = p.locator('.ym .prep .foot button').first()
    if (await start.count()) { mark('page'); await rest(slow ? 5000 : 1500); await pic('page'); for (const j of order) { if (await start.isEnabled()) break; await p.locator('.ym .prep button', { hasText: j }).first().click(); jobs++; await rest(900) } await start.click(); mark('start'); await rest(300); continue }
    await rest(1500); await p.keyboard.press('Escape'); await rest(400); continue
  }
  if (s.w.k === 'prep' && s.job) { await pic('job'); const c = [width / 2, height / 2]; await p.mouse.move(c[0], c[1]); await p.mouse.down(); if (slow) await rest(2500); const turn = slow ? 0.25 : 0.7; for (let i = 0; i < 400 && (await G()).job; i++) { await p.mouse.move(c[0] + Math.cos(i * turn) * 170, c[1] + Math.sin(i * turn) * 110); if (i % 9 === 8) { await p.keyboard.down('KeyE'); await rest(90); await p.keyboard.up('KeyE') } await rest(60); if (i === 12) await pic('job-half') } await p.mouse.up(); continue }
  if (s.w.k === 'say' && !s.busy) { if (s.w.who === 'office') { await p.waitForFunction(() => document.querySelector('.ym .speech')?.textContent, null, { timeout: 5000 }).catch(() => {}); mark(s.phase === 'dusk' ? 'glass line' : 'inside'); if (s.phase === 'dusk') { await rest(900); await pic('line') } else { await rest(500); await pic('inside'); break } } await rest(1400); await p.keyboard.press('KeyE'); await rest(200); continue }
  if (s.w.k === 'talk') { if (!at['coming in']) { mark('coming in'); await pic('door'); for (const k of [1, 2, 3, 4]) { await rest(dir ? 600 : 250); await pic('walks' + k) } } await p.evaluate((a) => { const c = window.__game.player.pos, dx = a[1] - c.x, dz = a[3] - c.z; window.__game.player.stand(c.x, c.z, Math.atan2(-dx, -dz), 0) }, him[0] ?? ['', 0, 0, 0]); await rest(200); await p.keyboard.press('KeyE'); await rest(200); continue }
  if (s.busy || s.w.k === 'fx' || s.w.k === 'timer') { await rest(150); continue }
  if (s.w.k === 'use' && s.w.spot === 'sign') {
    mark('sign'); await rest(600); await pic('counter')
    if (dir) { const t = Date.now(); await look(0.3, 1.2, 0.2, 1.4, 3.6); await pic('aisle'); await look(0.15, 2.5, 0.25, 1.5, 4); await pic('at-door'); await look(2.9, 2.3, 0.6, 1.4, 4.1); await pic('from-window'); globalThis.spent = (globalThis.spent ?? 0) + (Date.now() - t) / 1000 }
    if (!reloaded) { reloaded = true; await p.reload(); await p.waitForFunction('window.__game?.modal', null, { timeout: 60000 }); await p.getByRole('button', { name: /continue/i }).first().click(); await p.getByRole('heading', { name: /^Night/ }).waitFor(); await p.getByRole('button', { name: 'Continue' }).last().click(); await p.waitForFunction('window.__game.playing && !window.__game.modal && !window.__game.busy'); await rest(1500); const a = (await G()).actors.filter((x) => x[0] === 'office'); say(a.length === 1, `after a reload at the sign: ${JSON.stringify(a)}`); await pic('reloaded') }
  }
  // walk there: about as long as the way takes at walking pace
  const id = s.w.k === 'use' ? 'spot:' + s.w.spot : s.w.k === 'prep' ? 'spot:slip' : 'exit:door', h = s.hots.find((h) => h[0] === id); if (!h) { await rest(200); continue }
  if (s.w.k === 'go') { await look(h[1], h[3] - 0.8, h[1], h[2], h[3]); await p.keyboard.press('KeyE'); await rest(700); continue }
  await rest(900); await look(h[1] - (s.place === 'room' ? 0.2 : 0), h[3] + (s.place === 'room' && s.w.spot === 'desk' ? 0.9 : -0.8), h[1], h[2], h[3]); await p.keyboard.press('KeyE'); if (s.w.spot === 'sign') { await rest(900); await pic('turning') } await rest(400)
}
console.log(JSON.stringify({ ...at, jobs, extraForPictures: globalThis.spent }))
if (!old) {
  const did = (await G()).prep; say(did.length === 1, `jobs done on night 1: ${did}`); say(outside && seen[3] > 3.6, `outside at the glass before the sign turns: ${JSON.stringify(seen)}`); say(!!at['glass line'], `the line at the glass after ${at['glass line']} s`); say(!twice, 'never two of them')
  const s = await G(); say(s.actors.filter((a) => a[0] === 'office').length === 1 && s.actors[0][3] < 3.4, `then inside: ${JSON.stringify(s.actors)}`)
} else console.log(`first words with a guest after ${at['glass line'] ?? at.inside} s`)
say(!!at.inside, `in the shop he speaks after ${at.inside} s`); say(!g.errors.length, 'errors: ' + (g.errors.slice(0, 3).join(' | ') || 'none'))
await g.close(); console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0)
