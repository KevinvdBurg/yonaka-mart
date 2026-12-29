// The note key, tried with real keys in a headless, silent browser.
// node tools/play/note-check.mjs [--only webgpu|webgl]   (YONAKA_ROOT=/path tests another copy)
// Notes made here go to captures/tmp/play-like/notes, never to captures/notes.
import { createRequire } from 'node:module'; import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { resolve, join } from 'node:path'; import { pathToFileURL } from 'node:url'; import { request } from 'node:http'; import { execFileSync } from 'node:child_process'
import { ROOT, quiet } from './lib.mjs'
const need = createRequire(ROOT + '/package.json'), from = (n) => import(pathToFileURL(need.resolve(n)).href)
const { createServer } = await import(pathToFileURL(resolve(ROOT, 'node_modules/vite/dist/node/index.js')).href), pw = await from('playwright'), chromium = pw.chromium ?? pw.default.chromium
const t0 = Date.now(), OUT = resolve(ROOT, 'captures/tmp/play-like'), NOTES = join(OUT, 'notes')
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null
process.chdir(ROOT); rmSync(OUT, { recursive: true, force: true }); mkdirSync(NOTES, { recursive: true }); process.env.YONAKA_NOTES_DIR = NOTES

let failed = 0
const check = (ok, what, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${detail === '' ? '' : '  (' + detail + ')'}`) }
const folders = (d = NOTES) => existsSync(d) ? readdirSync(d).filter((f) => /^\d{4}-/.test(f)).sort() : []
const read = (id) => JSON.parse(readFileSync(join(NOTES, id, 'note.json'), 'utf8'))

// as `npm run dev`: the watcher on, so that a note that would restart the game does
const srv = await createServer({ root: ROOT, server: { port: 0 }, logLevel: 'error' }); await srv.listen()
const port = srv.httpServer.address().port, errors = []
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] })

async function open(backend = '', { width = 1280, height = 720, dpr = 1, lock = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr }), p = await ctx.newPage()
  p.on('console', (m) => m.type() === 'error' && !/status of 500/.test(m.text()) && errors.push(m.text().slice(0, 200))); p.on('pageerror', (e) => errors.push('CRASH ' + e.message))
  await p.goto(`http://localhost:${port}/?night=1${dpr === 1 ? '&dpr=1' : ''}${backend ? '&backend=' + backend : ''}${lock ? '' : '&nolock'}`)
  await p.waitForFunction('window.__game?.modal || window.__failed', null, { timeout: 90000 })
  await p.getByRole('button', { name: 'New game' }).click(); await p.getByRole('button', { name: 'Begin' }).click({ timeout: 15000 }).catch(() => {})
  await p.waitForFunction('window.__game.playing && !window.__game.modal', null, { timeout: 40000 })
  await p.evaluate(() => { window.__mark = 1 }) // gone if the page is loaded again
  return p
}
const g = (p) => p.evaluate(() => { const g = window.__game, s = g.state; return { pose: g.pose.map((v) => +v.toFixed(3)), place: g.place, busy: g.busy, hand: g.hand ?? null, held: s.held, bag: s.bag.join(), modal: g.modal, wait: g.wait?.k, who: g.wait?.who, text: g.wait?.text, eye: g.camera.position.y, locked: !!document.pointerLockElement, mark: window.__mark ?? 0 } })
const slip = (p) => p.locator('.ym.notes input')
const press = async (p, k, ms = 60) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k) }
/** P, and the longest the screen stood still on the way to the slip. */
async function takeNote(p) {
  await p.evaluate(() => { window.__gap = 0; let l = performance.now(); const f = () => { const n = performance.now(); window.__gap = Math.max(window.__gap, n - l); l = n; if (!window.__stop) requestAnimationFrame(f) }; window.__stop = false; requestAnimationFrame(f) })
  await p.keyboard.press('KeyP')
  await slip(p).waitFor({ timeout: 8000 }); await p.waitForTimeout(150)
  return p.evaluate(() => { window.__stop = true; return Math.round(window.__gap) })
}
async function draw(p, from, to) {
  const b = await p.locator('.ym.notes .pic canvas').boundingBox(), at = ([x, y]) => [b.x + x * b.width, b.y + y * b.height]
  await p.mouse.move(...at(from)); await p.mouse.down(); await p.mouse.move(...at(to), { steps: 12 }); await p.mouse.up()
}
/** Mean brightness 0..255 and size. */
const look = (p, url) => p.evaluate(async (url) => {
  const i = new Image(); i.src = url; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0)
  const d = x.getImageData(0, 0, c.width, c.height).data; let sum = 0
  for (let k = 0; k < d.length; k += 4) sum += (d[k] + d[k + 1] + d[k + 2]) / 3
  return { light: +(sum / (d.length / 4)).toFixed(1), w: c.width, h: c.height }
}, url)
/** What the line added: pixels that are strongly red with it and were not without, and the height of their middle. */
const added = (p, a, b) => p.evaluate(async (urls) => {
  const [a, b] = await Promise.all(urls.map(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height) }))
  const red = (d, k) => d[k] > 160 && d[k + 1] < 90 && d[k + 2] < 90; let n = 0, ry = 0
  for (let k = 0; k < a.data.length; k += 4) if (red(b.data, k) && !red(a.data, k) && Math.abs(b.data[k + 1] - a.data[k + 1]) + Math.abs(b.data[k] - a.data[k]) > 40) { n++; ry += Math.floor(k / 4 / a.width) }
  return { red: n, y: ry / n / a.height }
}, [a, b])
const url = (file) => 'data:image/jpeg;base64,' + readFileSync(file).toString('base64')
/** Mean difference per colour of two pictures, shrunk to 160 x 90. */
const differ = (p, a, b) => p.evaluate(async (urls) => {
  const [a, b] = await Promise.all(urls.map(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = 160; c.height = 90; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 160, 90); return x.getImageData(0, 0, 160, 90).data }))
  let s = 0; for (let i = 0; i < a.length; i++) if (i % 4 < 3) s += Math.abs(a[i] - b[i]); return +(s / (160 * 90 * 3)).toFixed(1)
}, [a, b])
async function kept(before) { for (let i = 0; i < 50 && folders().length <= before; i++) await new Promise((r) => setTimeout(r, 100)); return folders().filter((f) => existsSync(join(NOTES, f, 'note.json'))).at(-1) }
const gone = (p) => p.locator('.ym.notes').waitFor({ state: 'detached', timeout: 8000 })

/** A note while walking: the spot, the picture against the screen, the typed keys, the line, Keep. */
async function walking(p, name, gaps) {
  await quiet(p)
  await press(p, 'KeyW', 500); await press(p, 'KeyA', 250); await p.waitForTimeout(1200)
  const before = await g(p), n = folders().length
  const hide = await p.addStyleTag({ content: 'body>.ym:not(.notes){visibility:hidden!important}' })
  const screen = 'data:image/png;base64,' + (await p.screenshot()).toString('base64'); await hide.evaluate((e) => e.remove())
  gaps.push(await takeNote(p))
  await p.keyboard.type('p w e 1', { delay: 60 })
  for (const k of ['KeyW', 'KeyE', 'Tab']) await press(p, k, 250)
  await p.locator('.ym.notes input').focus(); await p.mouse.wheel(0, 200)
  const during = await g(p)
  check(!during.locked, `${name}: the mouse is free for the slip`)
  check(JSON.stringify(during.pose) === JSON.stringify(before.pose) && during.held === before.held && !during.modal && during.wait === before.wait, `${name}: keys in the line do not reach the game`, `pose ${during.pose}`)
  const typed = await slip(p).inputValue(); check(typed.startsWith('p w e 1'), `${name}: "p w e 1" is in the line`, JSON.stringify(typed))
  await slip(p).fill('p w e 1')
  await draw(p, [0.2, 0.25], [0.5, 0.25]); await draw(p, [0.2, 0.75], [0.5, 0.75]); await p.keyboard.press('Meta+z')
  await p.screenshot({ path: join(OUT, `slip-${name}.png`) })
  await p.keyboard.press('Enter'); await gone(p)
  const id = await kept(n), note = id && read(id)
  check(!!note && folders().length === n + 1, `${name}: Enter keeps one note`, id)
  if (!note) return
  check(note.text === 'p w e 1' && note.place === before.place && Math.abs(note.x - before.pose[0]) < 0.011 && Math.abs(note.z - before.pose[1]) < 0.011 && Math.abs(note.eye - before.eye) < 0.03, `${name}: note.json has the words and the spot`, `${note.place} ${note.x},${note.z} stood ${before.pose[0]},${before.pose[1]} eye ${note.eye}`)
  const lacking = 'time place x z eye yaw pitch night phase weather hand speaking request held screen backend quality commit'.split(' ').filter((k) => !(k in note))
  check(!lacking.length && note.commit, `${name}: note.json is complete`, lacking.join() || `commit ${note.commit}, ${note.backend}, ${note.quality}`)
  const pic = await look(p, url(join(NOTES, id, 'picture.jpg'))), diff = await differ(p, screen, url(join(NOTES, id, 'picture.jpg')))
  check(pic.light > 15, `${name}: the picture is not black`, `brightness ${pic.light} of 255, ${pic.w}x${pic.h}, ${Math.round(readFileSync(join(NOTES, id, 'picture.jpg')).length / 1024)} kB, read in ${note.grabMs} ms`)
  check(diff < 6, `${name}: the picture is what was on screen`, `mean difference ${diff} of 255`)
  check(note.grabMs <= 300 && gaps.at(-1) <= 300, `${name}: the game stands still at most 300 ms`, `longest frame ${gaps.at(-1)} ms`)
  const drawn = existsSync(join(NOTES, id, 'drawn.jpg')) && await added(p, url(join(NOTES, id, 'picture.jpg')), url(join(NOTES, id, 'drawn.jpg')))
  check(!!drawn && drawn.red > 300 && drawn.y > 0.2 && drawn.y < 0.3, `${name}: drawn.jpg has the first line, Cmd+Z took the second`, drawn ? `${drawn.red} new red pixels, middle at height ${drawn.y.toFixed(2)}` : 'no drawn.jpg')
  await p.waitForTimeout(1500)
  const after = await g(p)
  check(after.mark === 1, `${name}: the page was not loaded again after saving`)
  check(after.locked, `${name}: the mouse is caught again`)
  check(!after.modal, `${name}: no pause menu came up`)
  await press(p, 'KeyS', 500); const moved = await g(p)
  check(Math.hypot(moved.pose[0] - after.pose[0], moved.pose[1] - after.pose[1]) > 0.2, `${name}: the game goes on`)
}

const gaps = []
if (only !== 'webgl') {
  const p = await open()
  // ---- while somebody talks
  await p.waitForFunction(() => ['say', 'ask'].includes(window.__game.wait?.k) && document.querySelector('.speech:not([hidden])'), null, { timeout: 30000 })
  await p.waitForTimeout(600)
  const talk = await g(p); let n = folders().length
  check(talk.locked, 'talk: the mouse is caught before P')
  gaps.push(await takeNote(p))
  await p.keyboard.type('p w e 1'); await press(p, 'KeyE'); await p.keyboard.press('Space')
  check((await g(p)).text === talk.text, 'talk: typing does not move the talk on')
  await p.screenshot({ path: join(OUT, 'slip-talk.png') })
  await slip(p).focus(); await p.keyboard.press('Enter'); await gone(p)
  let id = await kept(n), note = id && read(id)
  check(note?.speaking === talk.who && note?.said === talk.text, 'talk: Keep keeps who was speaking and what', `${note?.speaking}: ${String(note?.said).slice(0, 40)}`)
  check(!!note && !existsSync(join(NOTES, id, 'drawn.jpg')), 'talk: no drawn.jpg without a line')
  await p.waitForTimeout(500)
  check((await g(p)).text === talk.text, 'talk: the Enter that kept did not move the talk on')

  await walking(p, 'walk-webgpu', gaps)

  // ---- throw away, empty line
  n = folders().length
  await takeNote(p); await p.keyboard.type('not this'); await p.keyboard.press('Escape'); await gone(p)
  await p.waitForTimeout(600)
  check(folders().length === n && !(await g(p)).modal, 'Escape throws away and opens no menu')
  await takeNote(p); await p.keyboard.press('Escape'); await gone(p)
  check(folders().length === n, 'Escape throws away an empty line')
  await takeNote(p); await p.getByRole('button', { name: /Throw away/ }).click(); await gone(p)
  await p.waitForTimeout(600)
  check(folders().length === n && !(await g(p)).modal, 'the button throws away')
  await takeNote(p); await p.keyboard.press('Enter'); await gone(p)
  id = await kept(n); check(!!id && read(id).text === '', 'Enter keeps an empty line')
  n = folders().length
  await takeNote(p); await p.getByRole('button', { name: /^Keep/ }).click(); await gone(p)
  await kept(n); check(folders().length === n + 1, 'the button keeps')

  // ---- saving fails
  n = folders().length
  await p.route('**/__note', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"disk full"}' }))
  await takeNote(p); await p.keyboard.type('keep these words'); await p.keyboard.press('Enter')
  await p.locator('.ym.notes .fail').waitFor({ timeout: 8000 })
  check(await slip(p).inputValue() === 'keep these words' && folders().length === n, 'a failed save says so and keeps the words', await p.locator('.ym.notes .fail').innerText())
  await p.unroute('**/__note'); await slip(p).focus(); await p.keyboard.press('Enter'); await gone(p)
  await kept(n); check(folders().length === n + 1, 'and Enter again saves it')

  // ---- in a hand job
  await p.evaluate(() => window.__game.go('shop')); await p.waitForTimeout(1500); await quiet(p).catch(() => {})
  await p.evaluate(() => { window.__job = 'going'; void window.__game.work('floor').then((r) => { window.__job = r ? 'done' : 'cancelled' }) }); await p.waitForTimeout(1500)
  n = folders().length; const job = await g(p)
  check(job.busy, 'hand job: it is going')
  gaps.push(await takeNote(p)); await p.keyboard.type('p w e 1'); await press(p, 'KeyE', 300)
  await draw(p, [0.55, 0.4], [0.75, 0.6]); await p.screenshot({ path: join(OUT, 'slip-job.png') })
  await slip(p).focus(); await p.keyboard.press('Enter'); await gone(p)
  id = await kept(n); note = id && read(id)
  check(note?.busy === true && note?.place === 'shop', 'hand job: Keep works', `${note?.place}, busy ${note?.busy}`)
  check(await p.evaluate(() => window.__job) === 'going', 'hand job: still going afterwards')
  await takeNote(p); await p.keyboard.press('Escape'); await gone(p); await p.waitForTimeout(500)
  check(await p.evaluate(() => window.__job) === 'going', 'hand job: Escape on the slip does not stop the job')
  await p.keyboard.press('Escape'); await p.waitForTimeout(500) // out of the job

  // ---- the list in the pause menu
  await quiet(p).catch(() => {})
  const count = folders().length
  await p.keyboard.press('Escape')
  const line = p.getByRole('button', { name: `Notes (${count})` })
  await line.waitFor({ timeout: 8000 }); check(true, `the pause menu says Notes (${count})`)
  await line.click(); await p.locator('.ym.notes li').first().waitFor()
  check(await p.locator('.ym.notes li').count() === count, 'the list has every note')
  await p.waitForTimeout(600); await p.screenshot({ path: join(OUT, 'list.png') })
  const first = folders().at(-1)
  await p.locator('.ym.notes li button').first().click()
  await p.getByRole('button', { name: `Notes (${count - 1})` }).waitFor({ timeout: 8000 })
  check(folders().length === count - 1 && existsSync(join(NOTES, 'removed', first, 'note.json')), 'the cross moves a note to removed/')
  await p.keyboard.press('Escape'); await gone(p)
  check((await g(p)).modal, 'Escape closes the list and leaves the pause menu')
  await p.getByRole('button', { name: 'Go on' }).click(); await p.waitForTimeout(500)
  check(!(await g(p)).modal && (await g(p)).mark === 1, 'back in the game, never loaded again')

  // ---- files under captures/ do not restart the game
  writeFileSync(join(OUT, 'probe.html'), '<p>probe</p>'); writeFileSync(join(NOTES, 'probe.html'), '<p>probe</p>'); await p.waitForTimeout(2500)
  check((await g(p)).mark === 1, 'a new page file in captures/ does not reload the game')
  await p.context().close()

  // ---- the looks: in the shop and outside, with a line
  const q = await open('', { width: 1440, height: 900, dpr: 2 })
  await quiet(q)
  for (const [place, name] of [['shop', 'shop'], ['street', 'outside']]) {
    await q.evaluate((pl) => window.__game.go(pl), place); await q.waitForTimeout(2500); await quiet(q).catch(() => {})
    if (place === 'shop') await q.evaluate(() => window.__game.player.stand(0.3, 1.6, 0.35, -0.1))
    await q.waitForTimeout(1200)
    const n = folders().length; gaps.push(await takeNote(q))
    await slip(q).fill(place === 'shop' ? 'this shelf floats' : 'the lamp looks flat'); await slip(q).focus()
    await draw(q, [0.35, 0.3], [0.62, 0.55]); await draw(q, [0.62, 0.3], [0.35, 0.55])
    await q.screenshot({ path: join(OUT, `look-${name}.png`) })
    await q.keyboard.press('Enter'); await gone(q)
    const id = await kept(n), note = id && read(id), pic = id && await look(q, url(join(NOTES, id, 'picture.jpg')))
    check(!!pic && pic.w === 1920 && pic.light > 15 && note.grabMs <= 300 && gaps.at(-1) <= 300, `big screen, ${name}: 1920 wide, not black, within 300 ms`, pic ? `${pic.w}x${pic.h}, brightness ${pic.light}, read in ${note.grabMs} ms, longest frame ${gaps.at(-1)} ms` : 'no note')
    if (id) execFileSync('cp', [join(NOTES, id, 'drawn.jpg'), join(OUT, `drawn-${name}.jpg`)])
  }
  await q.context().close()

  // ---- arrows: his window and a small one; two arrows and a line
  const reds = (file, at) => q2.evaluate(async ([u, at]) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return at.map(([px, py]) => { const d = x.getImageData(Math.round(px * i.width), Math.round(py * i.height), 1, 1).data; return d[0] > 170 && d[1] < 80 && d[2] < 80 }) }, [url(file), at])
  let q2
  for (const [width, height, dpr] of [[987, 973, 2], [960, 600, 1]]) {
    const size = `${width}x${height}`
    q2 = await open('', { width, height, dpr }); await quiet(q2)
    await q2.evaluate(() => window.__game.go('shop')); await q2.waitForTimeout(2500); await quiet(q2).catch(() => {})
    await q2.evaluate(() => window.__game.player.stand(0.3, 1.6, 0.35, -0.1)); await q2.waitForTimeout(1200)
    const n = folders().length; await takeNote(q2)
    const button = (name) => q2.getByRole('button', { name: new RegExp(name + '$') }), pressed = (name) => button(name).getAttribute('aria-pressed')
    const marks = () => q2.evaluate(() => { const c = document.querySelector('.ym.notes .pic canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 200) n++; return n })
    check(await pressed('Arrow') === 'true' && await pressed('Draw') === 'false' && await button('Undo').isDisabled(), `${size}: Arrow is chosen first, nothing to undo`)
    await draw(q2, [0.3, 0.3], [0.305, 0.302])
    check(await marks() === 0 && await button('Undo').isDisabled(), `${size}: a drag under 1% of the width is no arrow`)
    const b = await q2.locator('.ym.notes .pic canvas').boundingBox()
    await q2.mouse.move(b.x + 0.15 * b.width, b.y + 0.2 * b.height); await q2.mouse.down(); await q2.mouse.move(b.x + 0.35 * b.width, b.y + 0.4 * b.height, { steps: 6 })
    const live = await marks(); await q2.mouse.up()
    check(live > 200, `${size}: the arrow is there while dragging`, `${live} red points`)
    await draw(q2, [0.85, 0.3], [0.62, 0.55])
    await button('Draw').click(); await draw(q2, [0.15, 0.85], [0.45, 0.85])
    /** Is there red on the slip at these points of the picture? */
    const on = (...at) => q2.evaluate((at) => { const c = document.querySelector('.ym.notes .pic canvas'), x = c.getContext('2d'); return at.map(([px, py]) => x.getImageData(Math.round(px * c.width), Math.round(py * c.height), 1, 1).data[3] > 100).join() }, at)
    await draw(q2, [0.55, 0.85], [0.8, 0.85]); const two = await on([0.3, 0.85], [0.65, 0.85]); await q2.keyboard.press('Control+z')
    check(two === 'true,true' && await on([0.3, 0.85], [0.65, 0.85]) === 'true,false', `${size}: Ctrl+Z takes back the last mark, only that one`)
    await button('Arrow').click(); await draw(q2, [0.5, 0.1], [0.5, 0.3]); const there = await on([0.5, 0.2]); await button('Undo').click()
    check(there === 'true' && await on([0.5, 0.2], [0.3, 0.85]) === 'false,true', `${size}: Undo takes back the last mark, only that one`)
    await q2.keyboard.type('two arrows and a line')
    check(await slip(q2).inputValue() === 'two arrows and a line' && await slip(q2).evaluate((e) => document.activeElement === e), `${size}: the words field keeps the focus through the buttons`)
    check(!await q2.evaluate(() => !!document.pointerLockElement), `${size}: a click on a button does not catch the mouse`)
    const boxes = await q2.locator('.ym.notes section.paper').evaluate((e) => { const all = [e, ...e.querySelectorAll('button, input, .pic')].map((x) => x.getBoundingClientRect()); return { out: all.filter((r) => r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5).length, scroll: e.scrollHeight - e.clientHeight, pic: Math.round(e.querySelector('.pic').getBoundingClientRect().width) } })
    check(!boxes.out && boxes.scroll <= 1, `${size}: the slip fits the window`, `picture ${boxes.pic} wide, ${boxes.out} outside, ${boxes.scroll} to scroll`)
    await q2.screenshot({ path: join(OUT, `slip-arrows-${size}.png`) })
    await q2.keyboard.press('Enter'); await gone(q2)
    const id = await kept(n), note = id && read(id), m = note?.marks ?? []
    check(m.map((x) => x.kind).join() === 'arrow,arrow,line', `${size}: note.json has two arrows and a line`, m.map((x) => x.kind).join())
    const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01
    check(!!m[1] && near(m[0].from, [0.15, 0.2]) && near(m[0].to, [0.35, 0.4]) && near(m[1].to, [0.62, 0.55]), `${size}: from and to are where the mouse was`)
    check(!!m[1] && m.slice(0, 2).every((x) => x.at && x.at.place && x.at.name && Number.isFinite(x.at.y)), `${size}: each arrow has the thing it points at`, m.slice(0, 2).map((x) => JSON.stringify(x.at)).join(' '))
    const red = await reds(join(NOTES, id, 'drawn.jpg'), [[0.25, 0.3], [0.345, 0.395], [0.735, 0.425], [0.3, 0.85], [0.65, 0.85]])
    check(red.join() === 'true,true,true,true,false', `${size}: drawn.jpg has shaft, head and line, not what was undone`, red.join())
    execFileSync('cp', [join(NOTES, id, 'drawn.jpg'), join(OUT, `drawn-arrows-${size}.jpg`)])
    await q2.context().close()
  }
  // an old note, from before there were arrows, is still in the list
  const old = '2026-01-01_10-00-00', one = folders().at(-1)
  mkdirSync(join(NOTES, old)); writeFileSync(join(NOTES, old, 'note.json'), '{"text":"an old note","night":1}'); writeFileSync(join(NOTES, old, 'picture.jpg'), readFileSync(join(NOTES, one, 'picture.jpg')))
  const listed = await (await fetch(`http://localhost:${port}/__note`)).json()
  check(listed.some((x) => x.id === old && x.text === 'an old note' && !x.drawn), 'an old note without marks is still listed')
  rmSync(join(NOTES, old), { recursive: true })
}
if (only !== 'webgpu') {
  const p = await open('webgl')
  await walking(p, 'walk-webgl', gaps)
  check(await p.evaluate(() => window.__game.info().backend) === 'webgl2', 'that was on WebGL')
  await p.context().close()
}

// ---- only this computer, only our page, only small enough
const ask = (path, { method = 'POST', headers = {}, body = '{}' } = {}) => new Promise((done) => {
  const r = request({ host: 'localhost', port, path, method, headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), ...headers } }, (res) => { res.resume(); res.on('end', () => done(res.statusCode)) })
  r.on('error', (e) => done(e.message)); r.end(body)
})
const n = folders().length
check(await ask('/__note', { headers: { Host: 'somewhere.example' } }) === 403, 'another host name is refused')
check(await ask('/__note', { headers: { Origin: 'http://somewhere.example' } }) === 403, 'another site is refused')
check(await ask('/__note', { headers: { 'Content-Type': 'text/plain' } }) === 400, 'a form post is refused')
check(await ask('/__note', { body: JSON.stringify({ note: {}, picture: 'x'.repeat(13 * 1024 * 1024) }) }) === 413, 'more than 12 MB is refused')
check(await ask('/__note/remove', { body: '{"id":"../.."}' }) === 400, 'a made-up folder name is refused')
check(folders().length === n, 'none of those made a folder')
await browser.close(); await srv.close()

// ---- the test tools' servers stay without a watcher, and the built game knows nothing of notes
const quietSrv = await createServer({ root: ROOT, server: { port: 0, watch: null, hmr: false }, logLevel: 'error' })
check(quietSrv.config.server.watch === null, 'a server asked to watch nothing still watches nothing'); await quietSrv.close()
const dist = join(OUT, 'dist'), clean = { ...process.env }; delete clean.NODE_ENV // a build of its own, as npm run build does it: the server above has set "development"
execFileSync(process.execPath, [resolve(ROOT, 'node_modules/vite/bin/vite.js'), 'build', '--logLevel', 'error', '--outDir', dist, '--emptyOutDir'], { cwd: ROOT, env: clean })
const files = readdirSync(dist, { recursive: true }).filter((f) => /\.(js|css|html)$/.test(f))
const traces = files.filter((f) => /__note|ym:pause|startNotes|A few words, or nothing/.test(readFileSync(join(dist, f), 'utf8')))
check(files.length > 0 && !traces.length, 'nothing of it in the built game', `${files.length} files read${traces.length ? ', in ' + traces.join() : ''}`)
rmSync(dist, { recursive: true, force: true })

check(!errors.length, 'no errors in the console', errors.slice(0, 5).join(' | '))
const size = readdirSync(OUT, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()), bytes = size.reduce((s, f) => s + readFileSync(join(f.parentPath, f.name)).length, 0)
console.log(`${failed ? 'FAIL' : 'PASS'} | ${failed} missed | ${((Date.now() - t0) / 1000).toFixed(0)} s | ${size.filter((f) => /\.(png|jpg)$/.test(f.name)).length} pictures, ${(bytes / 1e6).toFixed(1)} MB in ${OUT} | longest frames at P, ms: ${gaps.join(' ')}`)
process.exit(failed ? 1 : 0)
