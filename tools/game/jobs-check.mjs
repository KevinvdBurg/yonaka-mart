// The five jobs that happen once (`do NAME` in the story), in the real game with real keys: node tools/game/jobs-check.mjs [job ...]
// And the three jobs before opening (`prep`): none is lost, the slip crosses them off.
// Each time the game is opened on a save made in the middle of the job. Pictures: captures/tmp/r2/<job>.jpg (start, middle, end, one second after).
import { createServer } from 'vite'; import { chromium } from 'playwright'; import { mkdirSync, readdirSync, readFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'
import { onceJobs, parseBook } from '../../src/game/story/parse.ts'; import { Engine, fresh } from '../../src/game/story/engine.ts'; import { skipDay } from '../../src/game/story/skip.ts'; import { pass, until as sees } from './clock.mjs'
const OUT = 'captures/tmp/r2', NIGHT = { sweep_snow: 4, pour_flask: 8, turn_packets: 9, tap_dent: 12, draw_stool: 13 }, asked = process.argv.slice(2), todo = asked.length ? asked.filter((x) => x !== 'prep') : onceJobs, beforeOpening = !asked.length || asked.includes('prep')
mkdirSync(OUT + '/w', { recursive: true }); let bad = 0
const say = (ok, t) => { console.log(ok ? 'ok  ' : 'FAIL', t); if (!ok) bad++ }
const dir = 'src/game/story/', book = parseBook(Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.night')).map((f) => [f.slice(0, -6), readFileSync(dir + f, 'utf8')])))

/** The state of the story at the moment the job begins. Nothing is on the screen yet. */
function until(job) {
  const e = new Engine(book, { ...fresh(1), seed: 1 }), next = e.next.bind(e); let found = null
  const block = Object.entries(book.blocks).find(([, b]) => b.some((x) => x.t === 'do' && x.job === job)), i = block[1].findIndex((x) => x.t === 'do' && x.job === job)
  if (job === 'tap_dent') { // a small customer: whether they come tonight is chance, so they are put at the counter
    skipDay(e, 12, 'evening'); const s = structuredClone(e.s); s.people = [{ who: 'teapot', spot: 'counter', place: 'shop' }]; s.greeted = 'teapot'; s.place = 'shop'; s.frames.push({ b: block[0], i }); return { s, block: block[0], i }
  }
  e.next = () => { if (e.wait.job === job) { found ??= structuredClone(e.s); return false } return next() }
  skipDay(e, NIGHT[job], 'dawn'); return { s: found, block: block[0], i }
}

/** The state of the story at the moment the page "Before opening" comes. */
function atPrep(night) {
  const e = new Engine(book, { ...fresh(1), seed: 1 }), doPrep = e.doPrep.bind(e); let found = null
  e.doPrep = (ids) => e.s.night === night ? (found ??= structuredClone(e.s), false) : doPrep(ids)
  skipDay(e, night, 'never'); return found
}

const server = await createServer({ server: { host: '127.0.0.1', port: 0, watch: null, hmr: false }, logLevel: 'error' }); await server.listen()
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] }), home = server.resolvedUrls.local[0]
try {
  // ---- on the bare stage: nothing stays behind, in both ways of playing
  { const p = await browser.newPage({ viewport: { width: 640, height: 400 } }), errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => (m.type() === 'error' || m.text().includes('Missing hand')) && errors.push(m.text().slice(0, 200)))
    await p.goto(home + 'tools/game/pages/hands/'); await p.waitForFunction(() => window.demo)
    const r = await p.evaluate(async (jobs) => {
      const { h, advance, counts, play } = window.demo, out = []; await play('oden', 'normal', 0); h.cancel(); for (const job of jobs) { h.start(job, { short: false }); for (let k = 0; k < 40 && h.busy; k++) { h.press(true); h.press(false); advance(0.25); counts() } } /* hands and the open flask are made once and kept, so one round first */; const base = counts()
      for (const job of jobs) for (const how of ['by hand', 'one press', 'broken off']) {
        play('oden', how === 'one press' ? 'single' : 'normal', 0); h.cancel(); let res, over = false; h.start(job, { short: false }).then((v) => { res = v; over = true })
        let s = 0; for (; s < 40 && h.busy; s += 0.25) { if (how === 'broken off' && s === 1.5) { h.cancel(); break } if (s === 0.5 || (how !== 'one press' && s % 1 === 0.5)) { h.press(true); h.press(false) } advance(0.25); if (s % 1 === 0) counts() }
        await Promise.resolve(); await Promise.resolve(); out.push({ job, how, s, ok: over && !h.busy && (how === 'broken off' ? res === null : res?.item === ''), count: counts() })
      }
      return { base, out }
    }, onceJobs)
    const wrong = r.out.filter((x) => !x.ok || String(x.count) !== String(r.base)); say(!wrong.length && !errors.length, `${r.out.length} times on the bare stage: ${r.base} shapes before and after; by one press ${r.out.filter((x) => x.how === 'one press').map((x) => x.s).join(', ')} s ${JSON.stringify(wrong)} ${errors.slice(0, 2)}`); await p.close() }

  // ---- in the game
  // two by two, each with a save of its own, so that it takes about a minute
  const errors = []
  const play = async (mine) => {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 600 } }), p = await ctx.newPage()
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200))); p.on('pageerror', (e) => errors.push('CRASH ' + e.message))
  await p.goto(home + 'tools/game/pages/hands/')
  const shop = () => p.evaluate(async () => { const { frames } = await import('/src/engine/frame.ts'); const g = frames.shop.group, snow = g.getObjectByName('snow on the step'); let stool = null; for (const o of g.children) if (o.name === 'loose shop') for (const q of o.children) if (q.name === 'stool') stool = +q.position.z.toFixed(3); return { snow: !!snow?.visible, turned: !!g.getObjectByName('goods_turned'), stool } })
  const wait = () => p.evaluate(() => { const g = window.__game; return { ...g.wait, busy: g.busy } }), press = async () => { await p.keyboard.down('e'); await p.keyboard.up('e') }, tip = () => p.evaluate(() => document.querySelector('.tip')?.textContent ?? '')
  for (const job of mine) {
    const { s, block, i } = until(job); if (!s) { say(false, job + ': the story never got there'); continue }
    await p.evaluate(async (s) => { const { saves } = await import('/src/game/save.ts'); await saves.store(s) }, s)
    await p.goto(home + '?nolock&dpr=1'); await p.waitForFunction('window.__game?.modal || window.__failed', null, { timeout: 180000 })
    await p.getByRole('button', { name: /continue/i }).first().click(); await p.getByRole('heading', { name: /^Night/ }).waitFor({ timeout: 60000 }); await p.getByRole('button', { name: 'Continue' }).last().click(); await p.waitForFunction('window.__game.playing && !window.__game.modal', null, { timeout: 60000 }).catch(async (e) => { await p.screenshot({ path: OUT + '/w/stuck.jpg', type: 'jpeg' }); throw e })
    const before = await shop(), files = [], pic = async (n) => { const f = `${OUT}/w/check-${job}-${n}.jpg`; await p.screenshot({ path: f, type: 'jpeg', quality: 85 }); files.push(f) }
    if (!(await sees(p, () => window.__game.wait?.job && /Esc to stop/.test(document.body.textContent), null, 15))) say(false, job + ': the hands never began')
    // the job is timed in the page, frame by frame, in the game's own time; the keys are real ones, one a second of that time, and no picture holds them up
    await p.evaluate((job) => { const c = window.__job = { took: 0, over: false }; let last = performance.now()
      const step = () => { const t = performance.now(); c.took += Math.min(0.1, (t - last) / 1000); last = t; if (window.__game.wait?.job !== job) { c.over = true; return } requestAnimationFrame(step) }
      requestAnimationFrame(step) }, job)
    const clock = () => p.evaluate(() => window.__job); let c, w, hits = 0
    const pictures = (async () => { for (const at of [0.5, 5, 6.5]) { await sees(p, (at) => window.__job.over || window.__job.took > at, at, 30); if ((await clock()).over) break; await pic(files.length) } })()
    while (!(c = await clock()).over && c.took < 30) { if (c.took >= 0.7 + hits) { await press(); hits++ } await pass(p, 0.05) }
    const { took } = c; await pictures; if (!files.length) await pic(0); if (files.length < 2) files.push(files[0])
    const last = files.filter((f) => f.endsWith('-2.jpg')).at(-1); w = await wait(); await pass(p, 1); await pic(3); const after = await shop()
    say(took >= 5 && took <= 25 && w.k === 'say' && w.who === '_', `${job}: ${took.toFixed(1)} s at one press a second, ${hits} presses; then "${w.text ?? w.k}"`)
    if (job === 'sweep_snow') say(before.snow && !after.snow, `snow on the step: ${before.snow}, afterwards ${after.snow}`)
    if (job === 'turn_packets') say(before.turned && !after.turned, `packets to the wall: ${before.turned}, afterwards ${after.turned}`)
    if (job === 'draw_stool') say(before.stool === -0.94 && after.stool === -0.8, `the stool stood at z ${before.stool}, afterwards at ${after.stool}: ${Math.round((after.stool - before.stool) * 100)} cm out`)
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...[files[0], files[1], last ?? files[1], files.at(-1)].flatMap((f) => ['-i', f]), '-filter_complex', '[0]scale=480:300[a];[1]scale=480:300[b];[2]scale=480:300[c];[3]scale=480:300[d];[a][b][c][d]xstack=inputs=4:layout=0_0|480_0|0_300|480_300', '-frames:v', '1', '-q:v', '3', `${OUT}/${job}.jpg`])
    // once more, and away from it half way
    await p.evaluate(([job, block, i]) => { const s = window.__game.state; s.frames = [...s.frames.filter((f) => f.b !== block), { b: block, i: i - 1 }]; delete s.facts['did_' + job] }, [job, block, i])
    for (let n = 0; n < 12 && !(await wait()).job; n++) { await p.keyboard.press('Enter'); await pass(p, 0.15) }
    await sees(p, () => /Esc to stop/.test(document.body.textContent), null, 8); await press(); await pass(p, 0.7); const there = (await wait()).job; await p.keyboard.press('Escape'); await pass(p, 0.5); w = await wait()
    say(there === job && !w.job && (w.k === 'say'), `${job}: left half way, and the story goes on (${w.k})`)
  }
  }
  // ---- the three jobs before opening, on night 9
  const THREE = ['windows', 'broth', 'lanterns'], NAMES = ['Wipe the windows', 'Skim the broth', 'Trim the lanterns']
  const opening = async () => {
    // the pointer is caught, as in a real browser: there Esc never reaches the page, the pointer comes free and the pause page opens
    const ctx = await browser.newContext({ viewport: { width: 960, height: 600 } }), p = await ctx.newPage()
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200))); p.on('pageerror', (e) => errors.push('CRASH ' + e.message))
    const enter = async () => { await p.getByRole('button', { name: /continue/i }).first().click(); await p.getByRole('heading', { name: /^Night/ }).waitFor({ timeout: 60000 }); await p.getByRole('button', { name: 'Continue' }).last().click() }
    const start = async (byHand, size = 1.25) => {
      await p.goto(home + 'tools/game/pages/hands/')
      await p.evaluate(async ([s, byHand, size]) => { const { saves } = await import('/src/game/save.ts'); const { local } = await import('/src/game/local.ts'); const { defaultSettings } = await import('/src/game/ui/defaults.ts'); local.set('yonaka-byhand', byHand); local.set('yonaka.settings', JSON.stringify({ ...defaultSettings, textSize: size })); await saves.store(s) }, [atPrep(9), byHand ? '1' : '0', size])
      await p.goto(home + '?dpr=1'); await p.waitForFunction('window.__game?.modal || window.__failed', null, { timeout: 180000 }); await enter()
    }
    // the slip lies on the counter: up to it, look at it, E
    const page = async () => {
      await p.waitForFunction(() => window.__game.wait?.k === 'prep' && window.__game.playing && !window.__game.modal && !window.__game.busy && window.__game.hots().some((h) => h[0] === 'spot:slip'), null, { timeout: 120000 })
      if (await p.evaluate(() => !!document.querySelector('.ym .prep'))) say(false, 'the page came by itself')
      await p.evaluate(() => { const g = window.__game, [, x, y, z] = g.hots().find((h) => h[0] === 'spot:slip'), X = x + 0.2, Z = z - 0.95; g.player.stand(X, Z, Math.atan2(X - x, Z - z), Math.atan2(y - 1.55, Math.hypot(x - X, z - Z))) })
      await p.waitForFunction(() => window.__game.focus === 'spot:slip', null, { timeout: 30000 }); await p.keyboard.press('e')
      await p.getByRole('heading', { name: 'Before opening' }).waitFor({ timeout: 30000 })
    }
    const choose = async (first, there) => { if (!there) await page(); if (first) await first(); await pass(p, 0.6); for (const name of NAMES) await p.locator('.ym .prep button', { hasText: name }).click(); await p.locator('.ym .prep .foot button', { hasText: 'Do these three' }).click() }
    const byHandButton = () => p.locator('.ym .prep .foot button').nth(1).locator('.on').textContent()
    const working = () => p.waitForFunction(() => /Esc to/.test(document.querySelector('.ym .tip.job')?.textContent ?? ''), null, { timeout: 60000 })
    const through = async () => { // by hand, with the mouse going round and a press now and then
      for (let n = 0; n < 200; n++) { if (await p.evaluate(() => window.__game.wait?.k !== 'prep' || document.querySelectorAll('.ym .slip .done').length === 3)) break; /* nothing more is pressed: that would send the slip away */ for (let i = 0; i < 12; i++) await p.mouse.move(480 + 200 * Math.cos(i / 2), 300 + 130 * Math.sin(i / 2)); if (await p.evaluate(() => document.querySelectorAll('.ym .slip .done').length < 3)) await p.keyboard.press('e'); await pass(p, 0.1) }
      await p.waitForFunction(() => window.__game.wait?.k !== 'prep', null, { timeout: 60000 }).catch(() => {})
      return p.evaluate(() => window.__game.state.prep)
    }
    const look = () => { const s = document.querySelector('.ym .slip'); if (!s) return null; const a = s.getBoundingClientRect()
      const over = ['.prompt', '.tip', '.yen', '.pinned', '.caption', '.speech'].filter((q) => { const e = document.querySelector('.ym ' + q); if (!e || !e.textContent || getComputedStyle(e).visibility === 'hidden') return false; const b = e.getBoundingClientRect(); return b.height && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top })
      return { rows: [...s.querySelectorAll('.job')].map((r) => [r.querySelector('span').textContent, r.classList.contains('done') ? 'done' : r.classList.contains('now') ? 'now' : '']), does: s.querySelector('small')?.textContent ?? '', over, inside: a.left >= 0 && a.top >= 0 && a.right <= innerWidth && a.bottom <= innerHeight, shown: getComputedStyle(s).visibility === 'visible' } }, slip = () => p.evaluate(look)
    /** The slip lies there for four seconds of the clock. Seen from in the page: as the last job is crossed off, 0.6 s after that, and 4.8 s after that. */
    const crossing = () => p.evaluate((look) => { const f = (0, eval)('(' + look + ')'); window.__slip = new Promise((done) => { const step = () => { if (document.querySelectorAll('.ym .slip .done').length < 3) { requestAnimationFrame(step); return } const c = f(); let d; setTimeout(() => { d = f() }, 600); setTimeout(() => done([c, d, f()]), 4800) }; step() }) }, String(look))
    const whole = (r) => String(r) === String(THREE)

    // by hand, Esc as it arrives where the pointer is not caught; then the slip and the scroll, at the largest letters
    await start(true, 2); await page(); const words = [await byHandButton()]; await p.locator('.ym .prep .foot button').nth(1).click(); words.push(await byHandButton()); await p.locator('.ym .prep .foot button').nth(1).click()
    say(/I’ll do it myself/.test(words[0]) && /Watch my hands do it/.test(words[1]), `the button says what will happen: "${words.join('" / "')}"`)
    await choose(undefined, true); await working(); const a = await slip(), tip = await p.evaluate(() => document.querySelector('.ym .tip.job').textContent)
    say(a?.rows.map((r) => r[0]).join() === NAMES.join() && a.rows[0][1] === 'now' && a.shown && a.inside && !a.over.length && /done for you/.test(tip), `slip while working at 200%: ${JSON.stringify(a)}; tip "${tip}"`)
    await p.keyboard.press('Escape'); await p.waitForFunction(() => document.querySelector('.ym .slip .job.done') || window.__game.wait?.k !== 'prep', null, { timeout: 60000 }).catch(() => {}); const b = await slip()
    say(b?.rows[0][1] === 'done' && /The road can see the lamp/.test(b.does), `Esc in the first: the slip says ${JSON.stringify(b?.rows)} "${b?.does}"`)
    await crossing(); let got = await through(); say(whole(got), `by hand with Esc in the first job, done: ${got.join(', ') || 'nothing'}`)
    const [c, d, gone] = await p.evaluate(() => Promise.race([window.__slip, new Promise((f) => setTimeout(() => f([null, null, null]), 30000))]))
    say(c?.rows.every((r) => r[1] === 'done') && !c.over.length && d && !d.over.length && !gone, `after the last: all crossed off, ${d ? 'still there after a moment' : 'gone at once'}, ${gone ? 'still there' : 'gone'} after 4 s ${JSON.stringify([c?.over, d?.over])}`)
    await p.waitForFunction(() => window.__game.wait?.k !== 'prep' && !window.__game.busy); for (let n = 0; n < 8 && await p.evaluate(() => ['say', 'ask'].includes(window.__game.wait?.k)); n++) { await p.keyboard.press('Enter'); await pass(p, 0.4) }
    await p.keyboard.press('Tab'); await pass(p, 0.5); const scroll = await p.evaluate(() => document.querySelector('.ym .scroll')?.textContent ?? '')
    say(scroll.includes('Done before opening' + NAMES.join(', ')), 'the scroll tells tonight\'s three jobs')

    // by hand, the pointer comes free: what Esc does in a real browser
    await start(true); await choose(); await working(); const locked = await p.evaluate(() => !!document.pointerLockElement); await p.evaluate(() => document.exitPointerLock())
    await p.getByRole('heading', { name: 'On a break' }).waitFor({ timeout: 30000 }); await pass(p, 2.5); const held = await p.evaluate(() => window.__game.wait?.k)
    await p.keyboard.press('Escape'); got = await through(); say(locked && held === 'prep' && whole(got), `by hand with the pointer lost in the first job (caught: ${locked}), done: ${got.join(', ') || 'nothing'}`)
    // the slip goes when one does something
    await p.waitForTimeout(900); const there = !!(await slip()); await p.keyboard.press('q'); await pass(p, 0.1); say(there && !(await slip()), 'the slip goes at the first press')

    // to the title half way: the choosing comes again
    await start(true); await choose(); await working(); await p.evaluate(() => document.exitPointerLock()); await p.getByRole('button', { name: /title|stop for now/i }).click()
    await p.getByRole('button', { name: /continue/i }).first().waitFor({ timeout: 90000 }); const left = !(await slip()); await enter(); await page()
    say(left && await p.evaluate(() => !window.__game.state.prep.length), 'left for the title half way: no slip there, and the choosing comes again')

    // "I'll do it myself", said on the page this evening: it counts at once, and nobody finishes it for you however long you wait
    await start(false); await choose(() => p.locator('.ym .prep .foot button').nth(1).click()); await working(); await pass(p, 6); const waited = await slip()
    say(waited?.rows[0][1] === 'now' && !waited.rows.some((r) => r[1] === 'done') && await p.evaluate(() => window.__game.busy && window.__game.wait?.k === 'prep'), `by hand, chosen the same evening, and six seconds of doing nothing: ${JSON.stringify(waited?.rows)}`)

    // watched: a press ends one job, Esc another, and both count
    await start(false); await choose(); const crossed = (n) => p.waitForFunction((n) => document.querySelectorAll('.ym .slip .done').length >= n || window.__game.wait?.k !== 'prep', n, { timeout: 60000, polling: 'raf' })
    const going = async () => { await p.waitForFunction(() => document.querySelector('.ym .slip .now') && window.__game.busy, null, { timeout: 60000, polling: 'raf' }); await pass(p, 0.85) }
    await going()
    await p.evaluate(() => addEventListener('keydown', () => { let last = performance.now(), ms = 0; const step = () => { const t = performance.now(); ms += Math.min(100, t - last); last = t; if (document.querySelectorAll('.ym .slip .done').length) window.__quick = Math.round(ms); else requestAnimationFrame(step) }; requestAnimationFrame(step) }, { capture: true, once: true })) // from the key to the line through it, in the game's own time
    await p.keyboard.press('e'); await crossed(1); await p.waitForFunction(() => window.__quick !== undefined, null, { timeout: 60000 }).catch(() => {}); const quick = await p.evaluate(() => window.__quick ?? Infinity)
    await p.waitForFunction(() => document.querySelectorAll('.ym .slip .now').length, null, { timeout: 30000, polling: 'raf' }).catch(() => {}); await pass(p, 0.85); await p.keyboard.press('Escape'); await p.waitForFunction(() => window.__game.wait?.k !== 'prep' || window.__game.modal, null, { timeout: 90000 }); got = await p.evaluate(() => window.__game.state.prep)
    say(quick < 300 && whole(got), `watched, E in the first (it ended ${quick} ms later) and Esc in the second, done: ${got.join(', ') || 'nothing'}`)
    await ctx.close()
  }
  if (beforeOpening) await opening().catch((e) => say(false, 'before opening: ' + e.message.split('\n')[0]))
  await Promise.all([play(todo.filter((_, i) => i % 2 === 0)), play(todo.filter((_, i) => i % 2))])
  say(!errors.length, `errors: ${errors.length ? [...new Set(errors)].slice(0, 3).join(' | ') : 'none'}`)
} finally { await browser.close(); await server.close() }
process.exitCode = bad ? 1 : 0
