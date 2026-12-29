// Can the game be played with a controller only? A made-up one stands in for navigator.getGamepads; no key, no mouse.
// node tools/game/pad-check.mjs [--shots dir] [--only night,jobs,pages,late]     (night 1 takes about 5 minutes, all the rest together 1.5)
import { mkdirSync } from 'node:fs'; import { createServer } from 'vite'; import { chromium } from 'playwright'
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] }, dir = arg('shots', 'captures/tmp/pad'), only = arg('only', 'night,jobs,jobs2,pages,late,bowl,drying,handles').split(','); mkdirSync(dir, { recursive: true })
const t0 = Date.now(), bad = [], say = (ok, t) => { if (!ok) bad.push(t); console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(3)}s ${ok ? 'ok  ' : 'FAIL'} ${t}`) }
const srv = await createServer({ server: { port: 0, watch: null, hmr: false }, logLevel: 'error' }); await srv.listen(); const base = `http://localhost:${srv.httpServer.address().port}/`
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] })

/** Lives in the page: the controller, and somebody holding it. */
function player() {
  let polls = 0
  const pad = { index: 0, id: 'made up', connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }
  let on = false; navigator.getGamepads = () => { polls++; return on ? [pad, null, null, null] : [null, null, null, null] }
  const N = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 }, frame = () => new Promise((r) => requestAnimationFrame(r)), frames = async (n) => { while (n--) await frame() }, rest = async (ms) => { const to = clock() + ms; while (clock() < to) await frame() }
  // the game's own time in ms: as in its main loop a frame counts for 0.1 s at most, so on a busy Mac nobody holding a controller is too quick for the game
  let ran = 0, last = performance.now(); const clock = () => ran, tick = () => { const t = performance.now(); ran += Math.min(100, t - last); last = t; requestAnimationFrame(tick) }; requestAnimationFrame(tick)
  const set = (k, v) => { pad.buttons[N[k]] = { pressed: v, touched: v, value: +v } }, left = (x, y) => { pad.axes[0] = x; pad.axes[1] = y }, right = (x, y) => { pad.axes[2] = x; pad.axes[3] = y }
  const tap = async (k) => { set(k, true); await frames(3); set(k, false); await frames(3) }, flick = async (x, y) => { left(x, y); await frames(4); left(0, 0); await frames(4) }
  const G = () => window.__game, text = (q) => document.querySelector(q)?.textContent ?? ''
  /** Turn with the right stick until it is in the middle. */
  async function face(x, y, z) {
    for (let i = 0; i < 260; i++) {
      const c = G().camera, dy0 = Math.atan2(-(x - c.position.x), -(z - c.position.z)) - c.rotation.y, dy = Math.atan2(Math.sin(dy0), Math.cos(dy0)), dp = Math.atan2(y - c.position.y, Math.hypot(x - c.position.x, z - c.position.z)) - c.rotation.x
      if (Math.abs(dy) < 0.03 && Math.abs(dp) < 0.04) break
      const f = (v) => (Math.abs(v) < 0.02 ? 0 : -Math.sign(v) * Math.min(1, 0.26 + Math.abs(v) * 1.1)); right(f(dy), f(dp)); await frame()
    }
    right(0, 0); await frame()
  }
  /** Walk with the left stick, the way play-game.mjs walks; the head goes along. */
  async function walk(x, z, near) {
    let lx = 99, lz = 99, stuck = 0, side = 1
    for (let i = 0; i < 1500; i++) {
      const [px, pz, yaw] = G().pose; if (Math.hypot(x - px, z - pz) < near || G().modal) break
      let tx = x, tz = z
      if (G().place === 'shop') { const back = pz < -1.9, want = z < -1.9; if (back !== want && !(Math.abs(z + 1.6) < 0.5)) { tx = -2.85; tz = Math.abs(px + 2.85) > 0.35 ? (back ? -2.45 : -0.6) : back ? -0.6 : -2.45 } else if (!back && pz < 0.6 && z > 1.8 && Math.abs(px) > 0.9) { tx = 0; tz = -0.1 } else if (!back && pz > 1.8 && z < 0.8 && Math.abs(px) > 0.9) { tx = 0; tz = 2.3 } else if (!back && pz > 0.5 && z < 0.8 && Math.abs(x) > 0.9 && Math.abs(px) <= 0.9) { tx = 0; tz = 0.1 } }
      if (i % 30 === 29) { if (Math.hypot(px - lx, pz - lz) < 0.08) { stuck++; side = -side } lx = px; lz = pz; if (stuck > 14) break }
      const wx = tx - px, wz = tz - pz, d = Math.hypot(wx, wz) || 1, way = Math.atan2(-wx, -wz) - yaw, turn = Math.atan2(Math.sin(way), Math.cos(way)), k = Math.min(1, 0.35 + d)
      const aside = stuck && i % 30 < 14 ? side : 0; left((-Math.sin(turn) + aside * Math.cos(turn)) * k, (-Math.cos(turn) - aside * Math.sin(turn)) * k); right(Math.abs(turn) > 0.1 ? -Math.sign(turn) * Math.min(1, 0.3 + Math.abs(turn) * 0.6) : 0, 0); await frame()
    }
    left(0, 0); right(0, 0); await frame()
  }
  async function use(id) {
    const h = G().hots().find((h) => h[0] === id); if (!h) return false
        await walk(h[1], h[3], id.startsWith('exit') ? 1.7 : 1.5); await face(h[1], h[2], h[3]); await frames(3)
    for (const s of [1, -1, -1]) { if (G().focus === id) break; left(s, 0); await rest(250); left(0, 0); await face(h[1], h[2], h[3]); await frames(3) }
    if (G().focus !== id) return false; await tap('A'); return true
  }
  /** Circles with the left stick, and A down and up, until the hands are done. */
  async function work(most = 25000) {
    const from = clock(); let held = 0
    while (document.querySelector('.tip.job') && clock() - from < most) { const t = (clock() - from) / 1000, r = 0.72 + 0.28 * Math.sin(t * 1.7); left(Math.cos(t * 9) * r, Math.sin(t * 9) * r); const down = t % 1.9 < 1.45; if (down !== !!held) { held = +down; set('A', down) } await frame() }
    left(0, 0); set('A', false); await frames(4); return !document.querySelector('.tip.job')
  }
  /** Until the hands are at it. */
  const ready = async () => { for (let i = 0; i < 40 && !text('.tip.job'); i++) await rest(100); await frames(4) }
  window.bot = { clock, ready, pad, set, left, right, tap, flick, frames, rest, face, walk, use, work, text, polls: () => polls, on() { on = true; dispatchEvent(new Event('gamepadconnected')) }, off() { on = false; dispatchEvent(new Event('gamepaddisconnected')) } }
}
const errors = []
const rest = (p, ms) => p.evaluate((ms) => bot.rest(ms), ms), clock = (p) => p.evaluate(() => bot.clock())
/** One page loads at a time; once open they run side by side. All at once they kept each other from starting. */
let line = Promise.resolve(); const open = (...a) => { const mine = line.then(() => load(...a)); line = mine.catch(() => {}); return mine }
async function load(query, settings = { textSpeed: 'instant' }, straight = false) {
  const p = await (await b.newContext({ viewport: { width: 960, height: 600 } })).newPage(); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/favicon|404/.test(m.text()) && errors.push(m.text().slice(0, 200)))
  await p.addInitScript(player); if (settings) await p.addInitScript((s) => localStorage.getItem('yonaka.settings') ?? localStorage.setItem('yonaka.settings', JSON.stringify(s)), settings)
  await p.goto(base + '?dpr=1&' + query); await p.waitForFunction(straight ? 'window.__game?.playing || window.__failed' : 'window.__game?.modal || window.__failed', null, { timeout: 180000 }); await rest(p, 700); return p
}
const tap = (p, k) => p.evaluate((k) => bot.tap(k), k), now = (p) => p.evaluate(() => document.activeElement?.textContent ?? ''), title = (p) => p.evaluate(() => [...document.querySelectorAll('.ym .shade > section')].filter((e) => !e.hidden).at(-1)?.getAttribute('aria-label') ?? ''), shot = (p, n) => p.screenshot({ path: `${dir}/${n}.png` })
/** From the title to the first free step. */
async function begin(p) {
  await p.evaluate(() => { bot.set('A', true); bot.on() }); await rest(p, 150); await p.evaluate(() => bot.set('A', false)); await rest(p, 100)
  for (let i = 0; i < 6 && !/^New game/.test(await now(p)); i++) await p.evaluate(() => bot.flick(0, 1))
  await tap(p, 'A'); await p.waitForFunction(() => /^Night/.test([...document.querySelectorAll('.ym .shade > section')].at(-1)?.getAttribute('aria-label') ?? ''), null, { timeout: 90000 }); await rest(p, 700); await tap(p, 'A')
  await p.waitForFunction('window.__game.playing && !window.__game.modal', null, { timeout: 120000 })
}
/** Through what is said, until nobody speaks. */
const hush = (p) => p.evaluate(async () => { for (let still = 0, i = 0; still < 4 && i < 200; i++) { const g = window.__game, k = g.busy ? 'busy' : g.wait?.k, on = ['say', 'busy', 'fx', 'timer'].includes(k); still = on ? 0 : still + 1; if (k === 'say') await bot.tap('A'); await bot.rest(150) } })
async function handwork(ids, more = async () => {}) {
  const p = await open('night=2'); await begin(p); await hush(p); await p.evaluate(() => window.__game.go('shop')); await rest(p, 900)
  for (const id of ids) {
    const r = await p.evaluate(async (id) => {
      const g = window.__game; let got, tip = ''; const over = g.work(id).then((r) => { got = r }); for (let i = 0; i < 30 && !bot.text('.tip.job'); i++) await bot.frames(2); tip = bot.text('.tip.job')
      if (id === 'oden' || id === 'rice') { await bot.frames(4); const a = bot.text('.tip').split(' ')[0]; await bot.flick(1, 0); let c = bot.text('.tip').split(' ')[0]; if (a === c) { await bot.flick(-1, 0); c = bot.text('.tip').split(' ')[0] } /* from behind the counter the first lies at the edge */ await bot.tap('RB'); const d = bot.text('.tip').split(' ')[0]; if (a === c || c === d) { await bot.tap('B'); await bot.rest(500); return { tip, got: null, why: `choosing does nothing: ${a} ${c} ${d}` } } }
      await bot.rest(200); await bot.work(); await Promise.race([over, bot.rest(4000)]); return { tip, got, why: '' }
    }, id); say(!!r.got, `${id}: ${r.got ? JSON.stringify(r.got) : 'not done ' + r.why}   "${r.tip}"`); say(!/mouse|click|wheel|Esc|\bE\b/i.test(r.tip), `${id}: no key and no mouse in the line`)
  }
  await more(p)
}
/** What the story waits for. */
const see = (p) => p.evaluate(() => { const g = window.__game, w = g.wait; return { w: w && { ...w }, modal: g.modal, playing: g.playing, busy: g.busy, night: g.state.night, place: g.place, job: !!document.querySelector('.tip.job'), page: [...document.querySelectorAll('.ym .shade > section')].filter((e) => !e.hidden).at(-1)?.getAttribute('aria-label'), bag: g.state.bag, accepts: g.accepts(), hots: g.hots().map((h) => h[0]) } })
/** The next thing a player would do, by controller. */
async function step(p, s) {
  if (s.modal) {
    if (s.page === 'Before opening') await p.evaluate(async () => { await bot.rest(700); const on = () => document.activeElement, picked = () => document.querySelectorAll('.ym [aria-pressed=true]').length; for (let i = 0; i < 20 && picked() < 3; i++) { if (on()?.getAttribute('aria-pressed') === 'false') await bot.tap('A'); else await bot.tap('DOWN') } for (let i = 0; i < 9 && !/^(Do these|Go and)/.test(on()?.textContent); i++) await bot.tap('DOWN'); await bot.tap('A') })
    else { await rest(p, 250); await tap(p, 'A') } return true
  }
  if (s.job) { if (!(await p.evaluate(() => bot.work()))) { say(false, 'a job never ends'); return false } return true }
  if (!s.playing || s.busy && s.w?.k !== 'say') { await rest(p, 200); return true }
  if (s.w.k === 'say' || s.w.k === 'ask') { if (s.w.k === 'ask') await rest(p, 600); await tap(p, 'A'); await rest(p, 60); return true }
  if (s.w.k === 'use') { await p.evaluate((id) => bot.use(id), 'spot:' + s.w.spot); await rest(p, 300); return true }
  if (s.w.k === 'prep') { await p.evaluate(() => bot.use('spot:slip')); await rest(p, 300); return true }
  if (s.w.k === 'end') { await shot(p, 'n1-bed'); if (await p.evaluate(() => bot.use('bed'))) { await rest(p, 900); await tap(p, 'A') /* asleep at once */ } await rest(p, 400); return true }
  if (s.w.k === 'go') { const e = s.hots.find((h) => h.startsWith('exit')); if (e) await p.evaluate((e) => bot.use(e), e); await rest(p, 400); return true }
  if (s.w.k === 'statues') { await p.evaluate(async () => { const g = window.__game, i = g.state.statues.findIndex((x) => !x); if (i < 0) return bot.rest(400); if (!g.state.bag.includes('hat_bundle')) for (let n = 0; n < 9 && g.hand !== 'scarf'; n++) await bot.tap('RB'); await bot.use('statue' + i) }); await rest(p, 200); return true }
  if (s.w.k === 'talk' || s.w.k === 'want') {
    const ok = await p.evaluate(async ({ who, k, accepts }) => {
      const g = window.__game, fits = (i) => accepts.some((o) => o === '*' || o === i || (o.endsWith('*') && i.startsWith(o.slice(0, -1))))
      if (k === 'want') {
        const from = { oden: /^oden_/, rice: /^onigiri_/, coffee: /^coffee_cup/, tea: /^tea_cup/, micro: /^bento_hot/ }, kinds = { oden: ['oden_daikon', 'oden_egg', 'oden_konnyaku', 'oden_chikuwa', 'oden_mochi', 'oden_kombu'], rice: ['onigiri_salmon', 'onigiri_plum', 'onigiri_plain'], coffee: ['coffee_cup'], tea: ['tea_cup'], micro: ['bento_hot'] }
        if (!g.state.bag.some(fits)) {
          const shelf = g.hots().find((h) => h[0].startsWith('take:') && fits(h[0].slice(5))); if (shelf) await bot.use(shelf[0])
          else for (const st in from) { const want = kinds[st].find(fits); if (!want) continue; if (st === 'micro' && !g.state.bag.includes('bento')) await bot.use('take:bento'); if (!(await bot.use(st))) break; await bot.rest(500); for (let i = 0; i < 8 && kinds[st].length > 1 && !bot.text('.tip').toLowerCase().includes(want.split('_')[1]); i++) await bot.tap('RB'); await bot.work(); break }
          await bot.rest(200)
        }
        for (let i = 0; i < 9 && !fits(g.hand ?? ''); i++) await bot.tap('RB'); if (!fits(g.hand ?? '')) return 'nothing to give'
      }
      const a = g.actors().find((a) => a[0] === who); if (!a) return 'not here yet'
      await bot.walk(a[1], a[3], 2.3); const c = g.actors().find((a) => a[0] === who) ?? a; await bot.face(c[1], c[2] + 0.8, c[3]); await bot.frames(3); if (bot.text('.prompt')) await bot.tap('A'); return ''
    }, { who: s.w.who, k: s.w.k, accepts: s.accepts }); if (ok) await rest(p, 250); return true
  }
  await rest(p, 250); return true
}
/** Straight to a part of a night, and on with A until `until` holds. */
async function part(query, until, most = 100000) {
  const p = await open(query, undefined, true); await p.evaluate(() => { bot.set('B', true); bot.on() }); await rest(p, 100); await p.evaluate(() => bot.set('B', false)); const from = await clock(p)
  while (await clock(p) - from < most) {
    const s = await p.evaluate(until); if (s === true) return p
    if (!(await step(p, await see(p)))) break
  }
  await shot(p, 'part-' + query.replace(/\W+/g, '-')); throw new Error('never got there: ' + query + ' ' + JSON.stringify(await p.evaluate(() => window.__game.wait)))
}
const parts = {
  async night() {
    const p = await open('night=1'); await begin(p); const from = await clock(p); let stuck = '', n = 0, done = false; const tips = []
    while (await clock(p) - from < 420000) {
      const s = await see(p)
      if (s.night > 1) { done = true; break }
      const sig = JSON.stringify([s.w, s.modal, s.page, s.bag, s.job, s.busy]); if (sig === stuck) { if (++n > 70) { await shot(p, 'stuck'); console.log('stuck at', sig.slice(0, 500), s.hots.join(' ')); break } } else { stuck = sig; n = 0 }
      if (s.job) tips.push(await p.evaluate(() => bot.text('.tip')))
      if (!(await step(p, s))) break
    }
    say(tips.some((t) => /B to have it done for you/.test(t)), 'the slip: B leaves an evening job to be done for you'); say(tips.every((t) => !/Esc|[Mm]ouse|click|Wheel/.test(t)), 'no key in any line of the night')
    say(done, `night 1 from the title to bed and into night 2 in ${((await clock(p) - from) / 1000).toFixed(0)} s`)
  },
  jobs: () => handwork(['oden', 'rice', 'coffee', 'tea', 'micro', 'paint', 'broth', 'windows'], async (p) => {
    const stop = await p.evaluate(async () => { let got; const over = window.__game.work('floor').then((r) => { got = r }); await bot.rest(500); await bot.tap('B'); await Promise.race([over, bot.rest(1500)]); return [got, window.__game.modal] }); say(stop[0] === null && !stop[1], 'B stops a job, and does not pause')
    const held = await p.evaluate(async () => { let got; void window.__game.work('coffee').then((r) => { got = r }); await bot.rest(500); bot.set('A', true); await bot.rest(7000); const over = !!got, busy = window.__game.busy; bot.set('A', false); await bot.frames(4); return [over, busy, !!document.querySelector('.tip.job')] }); say(held[0] && !held[1] && !held[2], 'A held over the end of the coffee begins nothing new')
    const page = await p.evaluate(async () => { let got; void window.__game.work('paint').then((r) => { got = r }); await bot.ready(); const t0 = bot.clock(); while (bot.text('.tip.job') && bot.clock() - t0 < 15000) { const t = (bot.clock() - t0) / 1000; bot.left(Math.cos(t * 9), Math.sin(t * 9) * (0.6 + 0.4 * Math.sin(t))); await bot.frames(1) } bot.left(0, 0); await bot.rest(1900); /* it listens 0.9 s after the last stroke has dried */ const looks = !got; await bot.tap('A'); await bot.rest(650); return [looks, !!got, Math.round(bot.clock() - t0)] }); say(page[0] && page[1], 'the finished painting stays to be looked at, and A ends that ' + JSON.stringify(page))
  }),
  jobs2: () => handwork(['lanterns', 'floor', 'kettle', 'sweep_snow', 'pour_flask', 'turn_packets', 'tap_dent', 'draw_stool']),
  async pages() {
    const p = await open('night=1', null); say((await p.evaluate(() => bot.polls())) === 0, 'nobody asks for controllers before there is one')
    await begin(p); say((await p.evaluate(() => window.__game.state.night)) === 1, 'New game and Begin, by A'); await rest(p, 300)
    // one press finishes a line or goes on, never both; held it does nothing more
    await p.waitForFunction(() => window.__game.wait?.k === 'say' && !window.__game.busy || !!document.querySelector('.ym > .speech:not([hidden])'), null, { timeout: 60000 }); const line = await p.evaluate(async () => { bot.set('A', true); await bot.rest(100); const a = bot.text('.speech'); await bot.rest(900); const c = bot.text('.speech'); bot.set('A', false); await bot.frames(3); return [a, c] }); say(line[0] === line[1], 'A held down turns no second line')
    await hush(p); await rest(p, 300); const lesson = await p.evaluate(() => bot.text('.tip')); say(/Left stick to walk/.test(lesson), `the lesson: "${lesson}"`)
    const near = await p.evaluate(async () => { const g = window.__game, h = g.hots().find((h) => !h[0].startsWith('exit')); await bot.walk(h[1], h[3], 1.4); await bot.face(h[1], h[2], h[3]); await bot.frames(4); return bot.text('.prompt') }); say(/^A /.test(near), `the prompt: "${near}"`); await shot(p, 'prompt-125')
    // standing still inside the dead zone; half a stick is a slower walk
    const drift = await p.evaluate(async () => { const g = window.__game; await bot.rest(500); const a = g.pose; bot.left(0.1, 0.1); bot.right(0.1, -0.1); await bot.rest(600); const c = g.pose; bot.left(0, 0); bot.right(0, 0); return Math.max(...a.map((v, i) => Math.abs(v - c[i]))) < 0.002 }); say(drift, 'a stick that rests a little beside the middle does nothing')
    const looks = await p.evaluate(async () => { const g = window.__game, y0 = g.pose[2]; bot.right(0.35, 0); await bot.rest(400); const y1 = g.pose[2]; bot.right(1, 0); await bot.rest(400); bot.right(0, 0); await bot.frames(2); return [y0 - y1, y1 - g.pose[2], !!document.pointerLockElement] }); say(looks[0] > 0.005 && looks[1] > looks[0] * 4 && !looks[2], `looking: ${looks[0].toFixed(3)} near the middle, ${looks[1].toFixed(2)} at the edge in 0.4 s, no pointer lock`)
    await tap(p, 'Y'); await rest(p, 300); say(await title(p) === 'The scroll', 'Y opens the scroll'); await shot(p, 'scroll'); await tap(p, 'B'); await rest(p, 200); say(await title(p) === '', 'B rolls it up'); await tap(p, 'Y'); await rest(p, 300); await tap(p, 'Y'); await rest(p, 200); say(await title(p) === '', 'and so does Y')
    await tap(p, 'B'); say(await title(p) === '', 'B with nothing to stop does nothing'); await tap(p, 'START'); await rest(p, 300); say(await title(p) === 'On a break', 'Start pauses')
    for (let i = 0; i < 6 && (await now(p)) !== 'Settings'; i++) await p.evaluate(() => bot.flick(0, 1)); await tap(p, 'A'); await rest(p, 150); for (let i = 0; i < 20 && !/^Text size/.test(await now(p)); i++) await tap(p, 'DOWN')
    const was = await now(p); await p.evaluate(() => bot.flick(1, 0)); const is = await now(p); say(/^Text size/.test(was) && was !== is, `settings: "${was}" to "${is}"`); for (let i = 0; i < 5; i++) await tap(p, 'RIGHT'); say(/200%/.test(await now(p)), 'up to 200%')
    const keys = await p.evaluate(() => [...document.querySelectorAll('.ym .controls button')].map((b) => b.textContent).join('|')); say(/Use   ·   E/.test(keys), 'the settings keep naming the keys')
    await tap(p, 'B'); await rest(p, 100); await tap(p, 'START'); await rest(p, 400); say(await title(p) === '', 'and back into the game'); await p.evaluate(() => { const g = window.__game, h = g.hots().find((h) => !h[0].startsWith('exit')); return bot.face(h[1], h[2], h[3]) }); await rest(p, 400); await shot(p, 'prompt-200')
    // what was touched last
    await p.keyboard.press('KeyQ'); await rest(p, 150); const byKey = await p.evaluate(() => bot.text('.prompt')); await tap(p, 'X'); await rest(p, 150); const byPad = await p.evaluate(() => bot.text('.prompt')); say(/^E /.test(byKey) && /^A /.test(byPad), `a key: "${byKey}", a button: "${byPad}"`)
    await p.mouse.move(300, 300); await p.mouse.move(420, 330); await rest(p, 150); say(/^E /.test(await p.evaluate(() => bot.text('.prompt'))), 'the mouse brings the keys back')
    const ms = await p.evaluate(async () => { bot.left(0.3, 0); bot.left(0, 0); const n = 4000, t = performance.now(); for (let i = 0; i < n; i++) window.__game.pad.read(0.008); const idle = (performance.now() - t) / n; bot.right(0.6, 0); const u = performance.now(); for (let i = 0; i < n; i++) window.__game.pad.read(0); const use = (performance.now() - u) / n; bot.right(0, 0); return [idle, use] }); say(Math.max(...ms) < 0.05, `a picture costs ${ms.map((x) => x.toFixed(4)).join(' and ')} ms (bar 0.05)`)
    await p.evaluate(() => { bot.left(0, -1) }); await rest(p, 200); await p.evaluate(() => bot.off()); await rest(p, 400); const a = await p.evaluate(() => window.__game.pose.join()); say(await title(p) === 'On a break', 'a controller that goes away pauses the game'); await rest(p, 300); say(a === await p.evaluate(() => window.__game.pose.join()), 'and nobody walks on')
  },
  async late() { // what the first cosy repairs brought
    const p = await open('night=3'); await begin(p); await hush(p); const free = await p.evaluate(async () => { const g = window.__game; await g.go('shop'); await bot.rest(900); g.state.bag.splice(0, 9, 'towel', 'tea_cup', 'candle'); g.state.held = 1; g.state.bare = false; return [g.wait?.k, g.wait?.spot, g.hots().map((h) => h[0]).filter((h) => h === 'rest')] }); console.log('     late:', JSON.stringify(free))
    const pockets = await p.evaluate(async () => { const g = window.__game, o = [g.hand]; for (const k of ['RB', 'RB', 'RB', 'LB', 'LB', 'LB']) { await bot.tap(k); o.push(g.hand ?? '-') } return o.join(' ') }); say(pockets === 'tea_cup candle - towel - candle tea_cup', 'shoulder buttons: ' + pockets)
    const seat = free[2][0]; if (seat) {
      const sat = await p.evaluate(async (id) => { const g = window.__game; await bot.use(id); await bot.rest(1500); const seat = !!g.player.seat, prompt = bot.text('.prompt'), cup = g.state.bag.includes('tea_cup'); await bot.tap('A'); for (let i = 0; i < 60 && g.state.bag.includes('tea_cup'); i++) await bot.rest(250); const drunk = cup && !g.state.bag.includes('tea_cup'); bot.left(0.4, 0); await bot.rest(300); const stays = !!g.player.seat; bot.left(0, 0); await bot.frames(3); bot.left(0, 1); await bot.rest(500); bot.left(0, 0); return { seat, prompt, drunk, stays, up: !g.player.seat } }, seat)
      say(sat.seat && sat.drunk, `the window seat, and the tea: ${JSON.stringify(sat)}`); say(sat.stays && sat.up, 'a thumb resting on the stick leaves you seated, a push gets you up')
    } else say(false, 'no seat to sit on in this part of the night')
  },
  async bowl() {
    const p = await part('night=11&phase=evening', () => /^A   Eat/.test(bot.text('.prompt'))); await shot(p, 'bowl')
    const ms = await p.evaluate(async () => { const t = bot.clock(); while (!window.__game.state.facts.dish_eaten && bot.clock() - t < 60000) { await bot.tap('A'); await bot.rest(250) } return [!!window.__game.state.facts.dish_eaten, Math.round((bot.clock() - t) / 100) / 10] }); say(ms[0], `night 11: the bowl is eaten with A, ${ms[1]} s`)
  },
  async drying() {
    const p = await part('night=11&phase=break', () => /^A   Dry/.test(bot.text('.prompt'))); await shot(p, 'drying')
    const ok = await p.evaluate(async () => { const t = bot.clock(); while (window.__game.busy && bot.clock() - t < 40000) { await bot.tap('A'); await bot.rest(250) } return !window.__game.busy }); say(ok, 'night 11: three cups dried with A')
  },
  async handles() {
    const p = await part('night=2&phase=two', () => { const g = window.__game; return g.playing && !g.busy && g.hots().some((h) => h[0] === 'handles') }); await p.evaluate(async () => { for (let i = 0; i < 4 && !bot.text('.tip.job'); i++) { await bot.rest(700); if (window.__game.wait.k === 'say') { await bot.tap('A'); continue } await bot.use('handles'); await bot.rest(1200) } })
    const r = await p.evaluate(async () => { const tip = bot.text('.tip'); await bot.flick(1, 0); await bot.rest(400); await bot.tap('RB'); await bot.rest(400); await bot.tap('B'); await bot.rest(500); const back = !window.__game.busy; return { tip, back } }); say(/Left stick to turn it/.test(r.tip) && /LB RB another/.test(r.tip) && r.back, 'night 2, the handles: ' + JSON.stringify(r))
    await p.evaluate(async () => { for (let i = 0; i < 4 && !bot.text('.tip.job'); i++) { await bot.rest(700); if (window.__game.wait.k === 'say') { await bot.tap('A'); continue } await bot.use('handles'); await bot.rest(1200) } }); await shot(p, 'handles'); await tap(p, 'A'); await rest(p, 900); say(await p.evaluate(() => !document.querySelector('.tip.job')), 'and A picks one')
  },
}
const play = (k) => parts[k]().catch((e) => say(false, `${k}: ${e.message.split('\n')[0]}`))
await Promise.all(only.filter((k) => k !== 'night').map(play)); if (only.includes('night')) await play('night') // by itself: with eight others beside it the pictures come too slowly
say(!errors.length, 'errors: ' + ([...new Set(errors)].slice(0, 4).join(' | ') || 'none')); await b.close(); await srv.close(); console.log(bad.length ? 'FAIL ' + bad.length : 'PASS'); process.exit(bad.length ? 1 : 0)
