// "Go to a day", tried with real clicks and keys in a headless, silent browser.
// node tools/play/days-check.mjs [--part 0|1|2|3|4]   0: the own save, the menus, the address. 1-4: every night and part. None: all.
import { createRequire } from 'node:module'; import { mkdirSync, readdirSync, readFileSync } from 'node:fs'; import { resolve, join } from 'node:path'; import { pathToFileURL } from 'node:url'
import { ROOT, quiet } from './lib.mjs'
const need = createRequire(ROOT + '/package.json'), from = (n) => import(pathToFileURL(need.resolve(n)).href)
const { createServer } = await import(pathToFileURL(resolve(ROOT, 'node_modules/vite/dist/node/index.js')).href), pw = await from('playwright'), chromium = pw.chromium ?? pw.default.chromium
const t0 = Date.now(), OUT = resolve(ROOT, 'captures/tmp/days'); process.chdir(ROOT); mkdirSync(OUT, { recursive: true })
const part = process.argv.includes('--part') ? Number(process.argv[process.argv.indexOf('--part') + 1]) : null
let failed = 0
const check = (ok, what, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail === '' ? '' : '  (' + detail + ')'}`) }

// ---- what the story itself says, without a screen
const { parseBook } = await import(pathToFileURL(ROOT + '/src/game/story/parse.ts').href), { Engine, fresh } = await import(pathToFileURL(ROOT + '/src/game/story/engine.ts').href), { skipDay } = await import(pathToFileURL(ROOT + '/src/game/story/skip.ts').href)
const dir = ROOT + '/src/game/story/', sources = Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.night')).map((f) => [f.slice(0, -6), readFileSync(dir + f, 'utf8')])), book = parseBook(sources)
const NIGHTS = Array.from({ length: 14 }, (_, i) => i + 1)
const partsOf = (n) => [...new Set([...sources['n' + String(n).padStart(2, '0')].matchAll(/^\s*phase (\w+)/gm)].map((m) => m[1]))].filter((p) => p !== 'dusk')
/** The rooms the nights before hand out. */
const roomsBefore = (n) => [...new Set(NIGHTS.filter((k) => k < n).flatMap((k) => [...sources['n' + String(k).padStart(2, '0')].matchAll(/^\s*unlock (\w+)/gm)].map((m) => m[1])))]
const day = (night, phase) => { const e = new Engine(book, { ...fresh(1), seed: 1 }); return { got: skipDay(e, night, phase), s: e.s } }
if (part === null || part === 0) {
  let worst = 0; const missed = []
  for (const n of NIGHTS) for (const ph of partsOf(n)) { const t = performance.now(), { got, s } = day(n, ph); worst = Math.max(worst, performance.now() - t); if (!got || s.night !== n || s.phase !== ph || roomsBefore(n).some((r) => !s.rooms.includes(r))) missed.push(`${n} ${ph}: at ${s.night} ${s.phase}, rooms ${s.rooms.join()}`) }
  check(!missed.length, 'the story alone gets to every part of every night, with the rooms', missed.slice(0, 4).join(' | '))
  check(worst < 2000, 'playing the nights before takes under 2 s', `longest ${Math.round(worst)} ms`)
  const a = day(14, 'dawn').s
  check(JSON.stringify(a) === JSON.stringify(day(14, 'dawn').s), 'the same day is the same twice', `¥${a.yen}, ${a.served} served, owns ${a.owned.length}, rooms ${a.rooms.join(' ')}`)
}

// ---- in the game
const srv = await createServer({ root: ROOT, server: { port: 0, watch: null, hmr: false }, logLevel: 'error' }); await srv.listen()
const base = `http://localhost:${srv.httpServer.address().port}/`, errors = []
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] })
async function open(query, { width = 960, height = 600, dpr = 1 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr }), p = await ctx.newPage()
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200))); p.on('pageerror', (e) => errors.push('CRASH ' + e.message))
  await p.goto(base + query)
  await p.waitForFunction('window.__game?.modal || window.__failed', null, { timeout: 90000 })
  return p
}
const btn = (p, name) => p.getByRole('button', { name, exact: true })
/** Everything the browser keeps of the game, as one string. */
const kept = (p) => p.evaluate(() => new Promise((done, fail) => {
  const open = indexedDB.open('yonaka', 1); open.onupgradeneeded = () => open.result.createObjectStore('book'); open.onerror = () => fail(open.error)
  open.onsuccess = () => { const db = open.result, tx = db.transaction('book'), s = tx.objectStore('book'), k = s.getAllKeys(), v = s.getAll(); tx.oncomplete = () => { db.close(); done(JSON.stringify(k.result.map((key, i) => [key, v.result[i]]))) } }
}))
const latest = (all) => JSON.parse(all).find(([k]) => k === 'latest')?.[1]
const state = (p) => p.evaluate(() => { const g = window.__game, s = g.state; return { night: s.night, phase: s.phase, rooms: [...s.rooms], place: g.place, playing: g.playing, modal: g.modal, busy: g.busy, wait: g.wait?.k, frames: JSON.stringify(s.frames), yen: s.yen, locked: !!document.pointerLockElement } })
const playing = (p) => p.waitForFunction('window.__game.playing && !window.__game.modal', null, { timeout: 60000 })
/** The night's card: read it and go in. */
async function card(p) { const go = p.locator('section.card').getByRole('button', { name: /^(Continue|Begin)$/ }); await go.waitFor({ timeout: 60000 }); const words = await p.locator('section.card').innerText(); await go.click(); await playing(p); return words }
async function pauseMenu(p) { await p.evaluate(() => document.exitPointerLock?.()); for (let i = 0; i < 20; i++) { if (await btn(p, 'Go on').isVisible()) return; await p.keyboard.press('Escape'); await p.waitForTimeout(400) } throw new Error('no pause menu') }
const PART = { evening: 'Evening', two: 'After two', break: 'The break', dawn: 'Dawn' }
const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen']
async function pick(p, night, phase) { await btn(p, 'Go to a day').click(); await btn(p, 'Night ' + night).click(); await p.locator('.ym.days .parts').getByRole('button', { name: PART[phase], exact: true }).click() }

if (part === null || (part >= 1 && part <= 4)) {
  const groups = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11], [12, 13, 14]]
  const nights = part === null ? NIGHTS : groups[part - 1]
  // an own game first, so there is something that could be harmed
  const p = await open('?nolock&dpr=1')
  await btn(p, 'New game').click(); await card(p); await quiet(p); await p.waitForTimeout(800)
  await pauseMenu(p); await pick(p, nights[0], 'evening'); await card(p)
  const before = await kept(p)
  check(latest(before)?.night === 1, 'there is an own game, on night 1', `${before.length} characters kept`)
  for (const n of nights) for (const ph of partsOf(n)) {
    const was = errors.length, t = Date.now()
    await pauseMenu(p); await pick(p, n, ph); const words = await card(p); await p.waitForTimeout(900)
    const s = await state(p), lack = roomsBefore(n).filter((r) => !s.rooms.includes(r))
    check(s.night === n && s.phase === ph && words.toLowerCase().includes('night ' + WORDS[n - 1]) && !lack.length && s.playing && errors.length === was,
      `night ${n}, ${PART[ph]}`, `is ${s.night} ${s.phase} in the ${s.place}, waits for ${s.wait}, rooms ${s.rooms.join(' ') || '-'}${lack.length ? ', LACKS ' + lack : ''}, ${((Date.now() - t) / 1000).toFixed(1)} s${errors.length > was ? ', ' + errors.slice(was).join(' | ') : ''}`)
    await p.screenshot({ path: join(OUT, `day-${n}-${ph}.jpg`), type: 'jpeg', quality: 60 })
  }
  check(await kept(p) === before, 'all that looking left the save byte for byte the same')
  await p.context().close()
}

if (part === null || part === 0) {
  // ---- an own game, then looking, then back
  const p = await open('?nolock&dpr=1&night=2')
  await btn(p, 'New game').click(); await card(p); await quiet(p)
  await p.waitForTimeout(800)
  await pauseMenu(p)
  const mine = await state(p)
  await btn(p, 'Go to a day').click()
  await p.locator('.ym.days').waitFor()
  check(await p.locator('.ym.days .grid button').count() === 14 && await p.locator('.ym.days .parts button').count() === partsOf(2).length, 'the sheet has 14 nights and the parts of the night')
  check(await btn(p, 'Night 2').getAttribute('aria-current') === 'true', 'it opens on the night you are in')
  await p.screenshot({ path: join(OUT, 'sheet-960x600.png') })
  await p.keyboard.press('Escape'); await p.locator('.ym.days').waitFor({ state: 'detached' })
  check(await btn(p, 'Go on').isVisible(), 'Escape closes the sheet and leaves the pause menu')
  await btn(p, 'Go to a day').click(); await p.locator('.ym.days').waitFor()
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Enter') // from night 2 to the row below, one back: night 8
  check(await btn(p, 'Night 8').getAttribute('aria-current') === 'true', 'arrows and Enter choose a night', await p.locator('.ym.days .name').innerText())
  await p.keyboard.press('ArrowDown'); for (let i = 0; i < 3; i++) await p.keyboard.press('Tab')
  const on = await p.evaluate(() => document.activeElement.textContent)
  await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Shift+Tab')
  const chosen = await p.evaluate(() => document.activeElement.textContent)
  await p.keyboard.press('Enter'); await card(p); await p.waitForTimeout(900)
  let s = await state(p)
  check(s.night === 8 && PART[s.phase] === chosen, 'and the keyboard opens a part', `went to ${on}, back to ${chosen}: night ${s.night} ${s.phase}`)
  const first = await kept(p)
  check(latest(first).night === mine.night && latest(first).phase === mine.phase && JSON.stringify(latest(first).frames) === mine.frames, 'the save is still the own game', `night ${latest(first).night} ${latest(first).phase}`)
  await quiet(p).catch(() => {}); await p.waitForTimeout(1500)
  await pauseMenu(p)
  check(await p.getByText('Day 8, just looking').isVisible() && await btn(p, 'Back to my own game').isVisible() && await btn(p, 'Go to title').isVisible() && !await btn(p, 'Save and stop for now').count(), 'the pause menu says the day, and offers the way back')
  await p.screenshot({ path: join(OUT, 'pause-looking-960x600.png') })

  // ---- reload while looking
  await p.reload(); await p.waitForFunction('window.__game?.modal', null, { timeout: 90000 })
  await p.getByRole('button', { name: `Continue · Night ${mine.night}` }).waitFor({ timeout: 30000 })
  check(await kept(p) === first, 'after a reload the save is byte for byte the same')
  await p.getByRole('button', { name: `Continue · Night ${mine.night}` }).click(); await card(p); s = await state(p)
  check(s.night === mine.night && s.phase === mine.phase, 'and Continue opens the own game', `night ${s.night} ${s.phase}`)

  // ---- back to my own game, from the middle of a talk and of a job
  await quiet(p); await pauseMenu(p); const own = await kept(p), here = await state(p)
  await pick(p, 4, 'two'); await card(p)
  await p.waitForFunction(() => ['say', 'ask', 'want', 'talk', 'go', 'use'].includes(window.__game.wait?.k), null, { timeout: 30000 })
  const looked = await kept(p)
  await p.evaluate(() => window.__game.go('shop')); await p.waitForTimeout(1500); await quiet(p).catch(() => {})
  await p.evaluate(() => { window.__job = 'going'; void window.__game.work('floor').then((r) => { window.__job = r ? 'done' : 'cancelled' }) }); await p.waitForTimeout(1200)
  check((await state(p)).busy, 'a hand job is going')
  await pauseMenu(p); await pick(p, 6, 'break'); await card(p); await p.waitForTimeout(1500)
  s = await state(p)
  check(s.night === 6 && s.phase === 'break' && !s.busy, 'from the middle of a job to another day, hands free', `night ${s.night} ${s.phase}, busy ${s.busy}`)
  await pauseMenu(p); await btn(p, 'Back to my own game').click(); await card(p); await p.waitForTimeout(900); s = await state(p)
  check(s.night === here.night && s.phase === here.phase && s.frames === here.frames && s.yen === here.yen, 'Back to my own game loads it as it was', `night ${s.night} ${s.phase} ¥${s.yen}`)
  check(JSON.stringify(latest(await kept(p))) === JSON.stringify(latest(own)) && latest(looked).night === here.night, 'and the save is the same')
  await pauseMenu(p)
  check(!await p.getByText('just looking').count(), 'the mark is gone')
  await btn(p, 'Go on').click(); await p.evaluate(() => { window.__game.state.yen += 7 })
  await pauseMenu(p); await btn(p, 'Save and stop for now').click()
  await p.getByRole('button', { name: /^Continue · Night/ }).waitFor({ timeout: 30000 })
  check(latest(await kept(p)).yen === here.yen + 7, 'the own game saves again', `¥${latest(await kept(p)).yen}`)

  // ---- from the title page, and leaving a day through the title
  const titled = await kept(p)
  await pick(p, 12, 'dawn'); await card(p); await p.waitForTimeout(900); s = await state(p)
  check(s.night === 12 && s.phase === 'dawn', 'the title page opens a day too', `night ${s.night} ${s.phase}`)
  check(await kept(p) === titled, 'the save is byte for byte the same')
  await pauseMenu(p); await btn(p, 'Go to title').click()
  await p.getByRole('button', { name: `Continue · Night ${here.night}` }).waitFor({ timeout: 30000 })
  check(await kept(p) === titled, 'Go to title from a day saves nothing and offers the own game')
  await p.context().close()

  // ---- with the mouse caught, his window
  const q = await open('?night=7&phase=break', { width: 987, height: 973, dpr: 2 })
  check(!new URL(q.url()).searchParams.has('phase'), 'the day leaves the address', q.url().replace(base, '/'))
  await card(q); await q.waitForTimeout(900); s = await state(q)
  check(s.night === 7 && s.phase === 'break', '?night=7&phase=break opens it', `night ${s.night} ${s.phase}`)
  await pauseMenu(q); await q.screenshot({ path: join(OUT, 'pause-looking-987x973.png') })
  await btn(q, 'Go to a day').click(); await q.screenshot({ path: join(OUT, 'sheet-987x973.png') })
  check(!(await state(q)).locked, 'a click in the menu does not catch the mouse')
  const outside = await q.locator('.ym.days section').evaluate((e) => [e, ...e.querySelectorAll('button')].filter((x) => { const r = x.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight }).length)
  check(!outside, 'the sheet fits the window')
  await q.context().close()
  const t = await open('?nolock&dpr=1')
  await btn(t, 'Go to a day').waitFor(); await t.screenshot({ path: join(OUT, 'title-960x600.png') })
  await t.context().close()
}
await browser.close(); await srv.close()
check(!errors.length, 'no errors on the pages', errors.slice(0, 5).join(' | '))
console.log(`${failed ? 'FAIL' : 'PASS'} | ${failed} missed | ${((Date.now() - t0) / 1000).toFixed(0)} s | pictures in ${OUT}`)
process.exit(failed ? 1 : 0)
