// Night 6: can one see where Betobeto-san is? Plays his talks and counts, in every one, how much of each sandal is in the picture
// above the text box and not hidden. node tools/game/beto-check.mjs [--pictures DIR]   (--backend webgl goes over WebGL 2)
import { game, shot, sheet } from '../play/lib.mjs'
const arg = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : null)
const DIR = arg('--pictures'), SIZES = { small: { width: 987, height: 973 }, wide: { width: 1440, height: 900 }, low: { width: 1280, height: 720 } }, PASS = 0.9
/** Where a talk starts from in the shop: x, z, yaw, pitch. Before the counter, by the window, at the left shelf. */
const SPOTS = [[0, 0.3, 0, -0.1], [2.4, 2.1, Math.PI, 0], [-3.1, -0.2, 1.57, -0.05]]
// One browser for each size: a window that is resized with glass on screen gives WebGPU errors of its own (beto2 report, FINDINGS)
const began = Date.now(); let g = null, errors = []; let bad = 0, talks = 0, worst = { in: 1, seen: 1, at: '' }, tris = 0, cost = 0
const say = (ok, t) => { console.log(ok ? 'ok  ' : 'FAIL', t); if (!ok) bad++ }
const pictures = []

const ev = (p, f, a) => p.evaluate(f, a)
const state = (p) => ev(p, () => window.__beto.state())
const line = (p) => ev(p, () => { const w = window.__game.wait; return window.__game.busy ? { k: 'busy' } : { k: w?.k, who: w?.who, text: w?.text, spot: w?.spot, place: w?.place } })
/** Press on until the story waits for something else than this. */
async function on(p, was) {
  for (let i = 0; i < 40; i++) { const w = await line(p); if (w.k !== 'busy' && (w.k !== was.k || w.text !== was.text || w.who !== was.who)) return w; if (w.k === 'say') await p.keyboard.press('Enter'); await p.waitForTimeout(150) }
  throw new Error('stuck on ' + JSON.stringify(was))
}
/** Wait until the story waits for this. Whatever else is said on the way is clicked away. */
async function until(p, want) {
  for (let i = 0; i < 200; i++) { const w = await line(p); if (w.k !== 'busy' && want(w)) return w; if (w.k === 'say') await p.keyboard.press('Enter'); await p.waitForTimeout(150) }
  throw new Error('never came: ' + want + ' now ' + JSON.stringify(await line(p)))
}
const settled = async (p) => { for (let i = 0; i < 40; i++) { if (!(await state(p)).walking) break; await p.waitForTimeout(150) } await p.waitForTimeout(900) }

/** One picture, counted: for each sandal how much of it is in the picture above the text box, and how much of that shows. */
async function measure(p, label, wait = true) {
  if (wait) await settled(p)
  const s = await state(p), size = p.viewportSize()
  if (!s.there) { say(false, `${label}: no sandals`); return }
  const box = await ev(p, () => { const e = document.querySelector('.speech'); return e && !e.hidden ? e.getBoundingClientRect().top : innerHeight })
  if (DIR) { const file = `${DIR}/${label.replace(/\W+/g, '-')}.jpg`; await shot(p, file); pictures.push([label, file]) }
  await ev(p, () => { const s = document.createElement('style'); s.id = 'bare'; s.textContent = 'body>*:not(canvas):not(:has(canvas)){opacity:0!important}'; document.head.append(s) })
  // both sandals: how much of each is in the picture above the box, and the rectangle round it
  const round = await ev(p, (box) => [0, 1].map((i) => {
    const cam = window.__game.camera, v = cam.position.clone(), all = window.__beto.corners(i); let inside = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
    for (const c of all) { v.set(...c).project(cam); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; if (v.z < 1 && x >= 0 && x <= innerWidth && y >= 0 && y <= box) inside++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }
    x0 = Math.max(0, Math.floor(x0) - 3); y0 = Math.max(0, Math.floor(y0) - 3)
    return { in: inside / all.length, x: x0, y: y0, w: Math.max(1, Math.min(innerWidth, Math.ceil(x1) + 3) - x0), h: Math.max(1, Math.min(Math.floor(box), Math.ceil(y1) + 3) - y0) }
  }), box)
  // only round the sandals is photographed, so that fireflies and steam elsewhere count for nothing
  const x = Math.min(round[0].x, round[1].x), y = Math.min(round[0].y, round[1].y), clip = { x, y, width: Math.max(1, Math.max(round[0].x + round[0].w, round[1].x + round[1].w) - x), height: Math.max(1, Math.max(round[0].y + round[0].h, round[1].y + round[1].h) - y) }
  const shots = []
  for (const how of [1, 2, 3]) { // where they show, where they would be, and without them
    await ev(p, async (how) => { for (const i of [0, 1]) window.__beto.mark(i, how); window.__beto.outlineOff(true); for (let k = 0; k < 3; k++) await new Promise((f) => requestAnimationFrame(f)) /* the game draws; he holds still while marked */ }, how)
    shots.push((await p.screenshot({ clip })).toString('base64'))
  }
  const result = await ev(p, async ([shots, round, x, y]) => {
    for (const i of [0, 1]) window.__beto.mark(i, 0); window.__beto.outlineOff(false)
    const imgs = []; for (const b of shots) imgs.push(await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()))
    return round.map((r) => {
      const read = (img) => { const c = new OffscreenCanvas(r.w, r.h), g = c.getContext('2d'); g.drawImage(img, x - r.x, y - r.y); return g.getImageData(0, 0, r.w, r.h).data }
      const [shown, would, gone] = imgs.map(read), differs = (a, k) => Math.abs(a[k] - gone[k]) + Math.abs(a[k + 1] - gone[k + 1]) + Math.abs(a[k + 2] - gone[k + 2]) > 90
      let a = 0, b = 0; for (let k = 0; k < gone.length; k += 4) if (differs(would, k)) { b++; if (differs(shown, k)) a++ }
      return { in: r.in, seen: b ? Math.min(1, a / b) : 0, px: b }
    })
  }, [shots, round, x, y])
  await ev(p, () => { document.getElementById('bare')?.remove() })
  const low = { in: Math.min(...result.map((r) => r.in)), seen: Math.min(...result.map((r) => r.seen)) }, px = Math.min(...result.map((r) => r.px))
  const far = await ev(p, () => { const c = window.__beto.state().centre; return { d: Math.hypot(c[0] - window.__game.camera.position.x, c[2] - window.__game.camera.position.z), near: Math.min(9, ...window.__game.actors().map(([, x, , z]) => Math.hypot(x - c[0], z - c[2]))) } })
  talks++; if (Math.min(low.in, low.seen) < Math.min(worst.in, worst.seen)) worst = { ...low, at: label }
  say(low.in >= PASS && low.seen >= PASS && px > 150 && far.near > 0.5, `${label} (${size.width}x${size.height}): in ${(low.in * 100) | 0}%, not hidden ${(low.seen * 100) | 0}%, ${px} px, ${far.d.toFixed(2)} m, nearest guest ${far.near.toFixed(1)} m, outline ${s.outline.toFixed(2)}`)
}

/** The shop from "Pata. Pata." to what he wants, from one spot and with one answer. */
async function meet(p, name, spot, answer) {
  await until(p, (w) => w.k === 'ask' && w.who === '_')
  await ev(p, (s) => window.__game.player.stand(...s), spot); await p.waitForTimeout(400)
  say(!(await state(p)).there, `${name}: nothing to see before the answer`)
  await p.locator('.speech button', { hasText: answer === 'turn' ? 'Turn round' : 'After you' }).click()
  let w = await until(p, (w) => w.who === 'beto' && (w.k === 'say' || w.k === 'ask'))
  await measure(p, `${name} thank you`)
  w = await until(p, (w) => w.who === 'beto' && (w.k === 'want' || /walk all night/.test(w.text ?? '')))
  await p.waitForTimeout(500); await measure(p, `${name} want`)
  return until(p, (w) => w.k === 'want' && w.who === 'beto')
}
const give = (p, item) => ev(p, (it) => { const s = window.__game.state; if (!s.bag.includes(it)) s.bag.push(it); s.held = s.bag.indexOf(it); s.bare = false }, item)
const SPECIFIC = { futakuchi: 'onigiri_plum', crane: 'blanket' }, ANY = { 'oden_*': 'oden_egg', 'onigiri_*': 'onigiri_plum', '*': 'towel' }
/** Serve whoever comes, as a player would, until the story waits for this. */
async function guests(p, done) {
  for (let i = 0; i < 160; i++) {
    const w = await line(p)
    if (w.k !== 'busy' && done(w)) return w
    if (w.k === 'say') await p.keyboard.press('Enter')
    else if (w.k === 'ask') await p.locator('.speech button').first().click({ timeout: 1500 }).catch(() => {})
    else if (w.k === 'talk' || w.k === 'want') {
      if (w.k === 'want') { const takes = await ev(p, () => window.__game.accepts()), it = SPECIFIC[w.who] ?? ANY[takes[0]] ?? takes[0]; if (it) await give(p, it) }
      await ev(p, (who) => { const g = window.__game, a = g.actors().find((a) => a[0] === who); if (a) g.player.glance(g.camera.position.clone().set(a[1], a[2] + 1.2, a[3]), 0.6) }, w.who)
      await p.waitForTimeout(600); await p.keyboard.press('KeyE')
    }
    await p.waitForTimeout(350)
  }
  throw new Error('guests: never there, now ' + JSON.stringify(await line(p)))
}
async function use(p, spot, stand) {
  await until(p, (w) => w.k === 'use' && w.spot === spot)
  for (let i = 0; i < 5; i++) {
    await ev(p, ([s, spot]) => { const g = window.__game; g.player.stand(...s); const h = g.hots().find((h) => h[0] === 'spot:' + spot); if (h) g.player.glance(g.camera.position.clone().set(h[1], h[2], h[3]), 1) }, [stand, spot])
    await p.waitForTimeout(1300); await p.keyboard.press('KeyE'); await p.waitForTimeout(600)
    const w = await line(p); if (w.k !== 'use' || w.spot !== spot) return
  }
  throw new Error('could not use ' + spot + ' ' + JSON.stringify(await ev(p, () => [window.__game.focus, window.__game.pose])))
}
/** After what he wants: the guests, the sign, and the walk. */
async function walk(p, name, where) {
  await give(p, 'towel'); const before = (await state(p)).prints
  await ev(p, () => { const g = window.__game, c = window.__beto.state().centre; g.player.glance(g.camera.position.clone().set(c[0], c[1] + 0.4, c[2]), 1) }); await p.waitForTimeout(900)
  const hint = await p.evaluate(() => document.body.innerText.match(/(Put down|Give) [^\n]*/)?.[0])
  say(!!hint, `${name}: aiming at the sandals offers "${hint}"`)
  await p.keyboard.press('KeyE'); await until(p, (w) => w.who === 'beto' && w.k === 'say')
  await p.waitForTimeout(900); say((await state(p)).onTowel, `${name}: they stand on the towel`); await measure(p, `${name} on the towel`, false)
  let w = await until(p, (w) => /walking anywhere/.test(w.text ?? '')); await measure(p, `${name} walking later`)
  for (let i = 0; i < 60; i++) { const t = await state(p); if (!t.onTowel && !t.walking) break; await p.waitForTimeout(200) }
  const after = await state(p); say(after.prints > before && after.strength.some((x) => x < 0.5), `${name}: ${after.prints - before} wet prints, paler after the towel`)
  await ev(p, () => window.__game.player.stand(0, 0.3, 0, -0.1))
  await guests(p, (w) => w.who === 'beto' && /thinking of a walk/.test(w.text ?? '')); await measure(p, `${name} a walk`)
  await use(p, 'backsoon', [0, 1.9, Math.PI, 0]); await until(p, (w) => w.k === 'ask' && w.who === 'beto'); await measure(p, `${name} you choose`)
  await p.locator('.speech button', { hasText: where === 'hill' ? 'The hill' : 'The bridge' }).click()
  await until(p, (w) => w.k === 'go' && w.place === where)
  await ev(p, async (where) => { const g = window.__game; await g.go(where); g.state.place = 'shop' }, where); await p.waitForTimeout(1200)
  w = await until(p, (w) => w.who === 'beto' && w.k === 'say'); await p.waitForTimeout(600); await measure(p, `${name} on the ${where}`)
  if (where === 'bridge') { await use(p, 'water', [0, 0.3, 0, -0.2]); await until(p, (w) => w.who === 'beto' && w.k === 'say'); await measure(p, `${name} by the rail`); await on(p, await line(p)) }
  await until(p, (w) => w.k === (where === 'hill' ? 'use' : 'go'))
  // out walking: he keeps 2 to 3 m behind, and stops when you turn round
  await ev(p, (where) => { const g = window.__game, s = g.world.built.get(where).ground.spawn; g.player.stand(s[0], s[1], s[2], -0.2) }, where); await p.waitForTimeout(500)
  await p.keyboard.down('KeyW'); await p.waitForTimeout(2600)
  const gaps = []
  for (let i = 0; i < 5; i++) { await p.waitForTimeout(200); gaps.push(await ev(p, () => { const c = window.__beto.state().centre, q = window.__game.player.pos; return Math.hypot(c[0] - q.x, c[2] - q.z) })) }
  const at = await ev(p, () => { const q = window.__game.player.pos, s = window.__beto.state(); return { q: [q.x, q.z], place: s.place, c: s.centre } })
  await p.keyboard.up('KeyW')
  const gap = gaps.reduce((a, b) => a + b) / gaps.length, went = at.q
  say(gap > 1.7 && gap < 3.3, `${name}: walking on the ${where} he is ${gap.toFixed(2)} m behind (${gaps.map((x) => x.toFixed(1))})`)
  await ev(p, () => { const g = window.__game, q = g.player.pos, c = window.__beto.state().centre; g.player.stand(q.x, q.z, Math.atan2(-(c[0] - q.x), -(c[2] - q.z)), -0.6) }); await p.waitForTimeout(400)
  const one = await state(p); await p.waitForTimeout(1200); const two = await state(p)
  const apart = Math.hypot(two.feet[0][0] - two.feet[1][0], two.feet[0][2] - two.feet[1][2])
  say(two.frozen && Math.hypot(two.centre[0] - one.centre[0], two.centre[2] - one.centre[2]) < 0.02 && apart < 0.24, `${name}: turned round, they stand still side by side (${apart.toFixed(2)} m apart)`)
  if (DIR) await shot(p, `${DIR}/${name}-turned-round.jpg`)
}

async function open(size, night = 6) {
  const p = await g.page({ night, skip: 'two', talk: false, bare: false })
  if (arg('--backend') === 'webgl') { // the same start again, over WebGL 2
    await p.goto(p.url() + '&backend=webgl'); await p.waitForFunction('window.__game?.modal', null, { timeout: 90000 }); await p.getByRole('button', { name: 'New game' }).click()
    for (let i = 0; i < 200 && !(await p.evaluate(() => window.__game.playing && !window.__game.modal && !window.__game.busy)); i++) { await p.getByRole('button', { name: /Begin again|Begin/ }).first().click({ timeout: 300 }).catch(() => {}); await p.waitForTimeout(300) }
    const how = await p.evaluate(() => window.__game.info().backend); if (how !== 'webgl2') throw new Error('not on WebGL 2 but ' + how)
  }
  return p
}
async function cheap(p) { const c = await ev(p, () => ({ t: window.__beto.triangles(), ms: window.__beto.cost() })); tris = Math.max(tris, c.t); cost = Math.max(cost, c.ms) }
const run = async (name, f) => { try { await f() } catch (e) { say(false, `${name}: ${e.message.split('\n')[0]}`) } }

/** A game saved in the middle of the night. */
async function reload(p, name) {
  await p.waitForTimeout(800); await p.reload(); await p.waitForFunction('window.__game?.modal', null, { timeout: 60000 }); await p.getByRole('button', { name: /Continue/ }).first().click()
  for (let i = 0; i < 100 && !(await p.evaluate(() => window.__game.playing && !window.__game.modal)); i++) { await p.getByRole('button', { name: /Begin|Continue|Open/ }).first().click({ timeout: 300 }).catch(() => {}); await p.waitForTimeout(300) }
  await p.waitForTimeout(1500); const s = await state(p); say(s.there, `a saved game shows the sandals again (${s.there})`); await until(p, (w) => w.k === 'want' && w.who === 'beto'); await p.waitForTimeout(600); await measure(p, `${name} loaded`)
}
/** Three starting spots and both answers, over two sizes, and one evening in a low window; one walk to the bridge, one to the hill. */
const PLAN = {
  small: [async () => { const p = await open('small'); await meet(p, 'A', SPOTS[0], 'after'); await walk(p, 'A', 'bridge'); await cheap(p) },
    async () => { for (const [name, spot, answer] of [['C', 2, 'turn'], ['E', 1, 'after']]) { const p = await open('small'); await meet(p, name, SPOTS[spot], answer); await cheap(p); await p.context().close() } },
    async () => { const p = await open('small', 5); let seen = 0; for (let i = 0; i < 12; i++) { const w = await line(p); if ((await state(p)).there) seen++; if (w.k === 'say') await p.keyboard.press('Enter'); if (w.k === 'ask') await p.locator('.speech button').first().click().catch(() => {}); await p.waitForTimeout(250) } say(seen === 0, `night 5: sandals seen ${seen} times`) }],
  wide: [async () => { const p = await open('wide'); await meet(p, 'B', SPOTS[1], 'turn'); await walk(p, 'B', 'hill'); await cheap(p) },
    async () => { const p = await open('wide'); await meet(p, 'D', SPOTS[2], 'after'); await cheap(p); await p.context().close(); const q = await open('wide'); await meet(q, 'F', SPOTS[0], 'turn'); await reload(q, 'F') }],
  low: [async () => { const p = await open('low'); await meet(p, 'G', SPOTS[0], 'after'); await walk(p, 'G', 'bridge'); await cheap(p) }],
}
for (const size of Object.keys(PLAN)) {
  g = await game(SIZES[size])
  try { await Promise.all(PLAN[size].map((f, i) => run(`${size} ${i + 1}`, f))) } finally { errors.push(...g.errors); await g.close() }
}
say(tris > 0 && tris <= 8000, `${tris} triangles (bar 8000)`)
say(cost < 0.2, `${cost.toFixed(3)} ms a frame on the processor (bar 0.2)`)
say(errors.length === 0, `${errors.length} page errors ${errors.slice(0, 3).join(' | ')}`)
console.log(`${talks} talks counted; the worst: in ${(worst.in * 100) | 0}%, not hidden ${(worst.seen * 100) | 0}% (${worst.at || 'all whole'}); ${((Date.now() - began) / 1000) | 0} s`)
if (DIR && pictures.length) sheet(pictures, `${DIR}/talks.jpg`, { cols: 4, width: 480 })
console.log(bad ? `FAIL (${bad})` : 'PASS'); process.exit(bad ? 1 : 0)
