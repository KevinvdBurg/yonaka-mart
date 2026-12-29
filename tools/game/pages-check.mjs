// Do the pages fit, and can a night be played with only a keyboard? node tools/game/pages-check.mjs
// Every miss is printed; exit 1 when there is one. About a minute.
import { createServer } from 'vite'
import { chromium } from 'playwright'

const SIZES = [[960, 600], [987, 973], [1280, 720], [1920, 1080]]
const misses = [], miss = (what) => { misses.push(what); console.log('MISS ' + what) }
const is = (ok, what) => { if (!ok) miss(what) }
const vite = await createServer({ server: { host: '127.0.0.1', port: 0, watch: null, hmr: false, open: false }, logLevel: 'error' })
await vite.listen()
const url = vite.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] })

/** What is wrong with the page on top: text or buttons under the bar, or outside the page. */
const layout = () => {
  const sheet = [...document.querySelectorAll('.ym .shade > section')].filter((e) => !e.hidden).at(-1)
  if (!sheet) return ['no page']
  const bar = sheet.querySelector(':scope > .foot') ?? (sheet.matches('.scroll') ? sheet.querySelector(':scope > button:last-child') : null)
  const cut = (a, b) => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) })
  const room = (el) => { let r = { left: 0, top: 0, right: innerWidth, bottom: innerHeight }; for (let p = el; p && p !== sheet.parentElement; p = p.parentElement) if (getComputedStyle(p).overflowY !== 'visible') r = cut(r, p.getBoundingClientRect()); return r }
  const inside = (r, box) => r.left >= box.left - 2 && r.top >= box.top - 2 && r.right <= box.right + 2 && r.bottom <= box.bottom + 2
  const over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3
  const texts = []
  const walk = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT)
  for (let n; (n = walk.nextNode()); ) if (n.textContent.trim() && n.parentElement.checkVisibility()) { const range = document.createRange(); range.selectNodeContents(n); texts.push({ n, range, el: n.parentElement }) }
  const scrollers = [sheet, ...sheet.querySelectorAll('*')], rest = () => scrollers.forEach((e) => { e.scrollTop = 0 })
  const bad = new Set()
  if (bar) {
    const b = bar.getBoundingClientRect()
    if (!inside(b, cut(sheet.getBoundingClientRect(), { left: 0, top: 0, right: innerWidth, bottom: innerHeight }))) bad.add('bar outside the page')
    for (const t of texts) if (!bar.contains(t.el)) for (const r of t.range.getClientRects()) { const seen = cut(r, room(t.el)); if (seen.bottom > seen.top && over(seen, b)) bad.add('under the bar: ' + t.n.textContent.slice(0, 30)) }
  }
  for (const t of texts) {
    t.el.scrollIntoView({ block: 'nearest' })
    for (const r of t.range.getClientRects()) {
      // the line box of a brush face is taller than its ink
      const ink = { left: r.left, right: r.right, top: r.top + r.height * 0.15, bottom: r.bottom - r.height * 0.15 }
      const hit = document.elementFromPoint((ink.left + ink.right) / 2, (ink.top + ink.bottom) / 2)
      if (!inside(ink, room(t.el))) bad.add('outside the page: ' + t.n.textContent.slice(0, 30))
      else if (!hit || !(t.el.contains(hit) || hit.contains(t.el))) bad.add('covered: ' + t.n.textContent.slice(0, 30))
    }
    rest()
  }
  return [...bad]
}
/** Is the button that has the focus wholly in sight? */
const focused = () => {
  const el = document.activeElement, sheet = el?.closest('.ym section')
  if (!sheet) return 'nothing focused'
  const r = el.getBoundingClientRect()
  for (const y of [r.top + 4, (r.top + r.bottom) / 2, r.bottom - 4]) {
    const hit = document.elementFromPoint((r.left + r.right) / 2, y)
    if (!hit || !el.contains(hit)) return 'focused button hidden: ' + el.textContent.slice(0, 30)
  }
  return null
}

const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const run = (fn, arg) => page.evaluate(fn, arg)
const press = async (...keys) => { for (const k of keys) await page.keyboard.press(k) }
const top = () => run(() => [...document.querySelectorAll('.ym .shade:not([hidden]) > section h1')].filter((h) => h.checkVisibility()).at(-1)?.textContent ?? null)
const active = () => run(() => document.activeElement?.textContent ?? '')
const walkTo = async (re) => { for (let i = 0; i < 50; i++) { if (re.test(await active())) return true; await press('ArrowDown') } return false }
const open = async (size) => {
  await page.goto(url + 'tools/game/pages/ui/?' + size)
  await page.waitForFunction(() => window.ui)
  await run(() => {
    localStorage.clear()
    s.yen = 700
    s.exchange = Array.from({ length: 4 }, (_, i) => ({ who: 'office', text: `Line ${i}. The last clerk always kept one by the till for me, on the left.` }))
    s.stats['met.3.office'] = s.stats['met.3.student'] = 1
    ui.hud(s) // so the pages know which night it is
    window.pages = {
      scroll: () => { ui.want('office', 'Something warm that wobbles and tastes of nothing at all, if you still have it tonight.'); return ui.scroll(s, ['Which corner of the pot has what they asked for?', 'It is soft and grey, and it wobbles when you lift it.', 'Konnyaku, from the oden pot.'], () => {}) },
      prep: () => ui.prep(),
      end: () => ui.nightEnd(s, 'Six Hats', () => true),
      painted: () => { // the page of a full night, with the picture in the shape it is printed in
        s.night = 3; s.notes = ['The gentleman with no face isn’t being rude. He can’t ask, so he waves. Look where he’s waving.', 'I gave him my scarf too.'].map((text, i) => ({ night: 3, id: 'c' + i, kind: 'clerk', text }))
        for (const [i, text] of ['A young fisherman wants an old kind of Peach Water. He only went out for lunch.', 'The fisherman remembers a clerk with a beard. The fox lady remembers a tall woman.', 'A moss garden grew on the roof before breakfast. The packet of seeds by the till says "thank you".'].entries()) s.notes.push({ night: 3, id: 'n' + i, kind: 'saw', text })
        s.notes.push({ night: 3, id: 'mine_3', kind: 'saw', text: 'The fisherman looks at the bottom of the bottle first.' })
        for (const who of ['office', 'granny', 'baker', 'child', 'tanuki']) s.stats['met.3.' + who] = 1
        const c = document.createElement('canvas'); c.width = 1600; c.height = 960; return ui.nightEnd(s, 'Six Hats', () => true, c)
      },
      orders: () => ui.catalogue(s, () => true),
      pause: () => ui.pause(),
      settings: () => ui.pause(),
    }
  })
  await run(() => document.fonts.ready)
}

for (const [width, height] of SIZES)
  for (const size of [1, 1.5]) {
    await page.setViewportSize({ width, height })
    for (const name of ['scroll', 'prep', 'end', 'painted', 'orders', 'pause', 'settings']) {
      await open(size)
      const at = `${width}x${height} ${size * 100}% ${name}`, bad = new Set()
      await run((n) => { window.result = pages[n]() }, name)
      if (name === 'settings') { if (await walkTo(/^Settings$/)) await press('Enter'); else miss(at + ': no way to Settings') }
      const look = async () => { for (const x of await run(layout)) bad.add(x) }
      const look1 = async () => { const x = await run(focused); if (x) bad.add(x) }
      await look()
      if (name === 'scroll' && (await walkTo(/^(Look in the margin|Read further down)$/))) for (let i = 0; i < 3; i++) { await press('Enter'); await look1() }
      await look()
      const n = await run(() => document.querySelectorAll('.ym section button:enabled').length)
      for (let i = 0; i <= n; i++) { await press('ArrowDown'); await look1() }
      for (const x of bad) miss(at + ': ' + x)
    }
  }

// the page of the night lies there whole, without scrolling, up to 125% text
for (const [width, height] of SIZES) for (const size of [1, 1.25]) {
  await page.setViewportSize({ width, height }); await open(size); await run(() => { void pages.painted() })
  const over = await run(() => { const b = document.querySelector('.ym .nightPage > .body'), c = b.querySelector('canvas').getBoundingClientRect(); return [b.scrollHeight - b.clientHeight, c.width / c.height] })
  is(over[0] <= 1 && Math.abs(over[1] - 5 / 3) < 0.03, `${width}x${height} ${size * 100}% the page of the night: ${over[0]} px too long, picture ${over[1].toFixed(2)} : 1`)
}

// ---- only a keyboard ----
await page.setViewportSize({ width: 960, height: 600 })
await open(1)
await run(() => { window.result = 'open'; pages.scroll().then(() => (window.result = 'closed')) })
await press('Shift+Tab')
is((await run(() => window.result)) === 'open', 'Shift+Tab closed the scroll')
await press('Tab')
is((await run(() => window.result)) === 'closed', 'Tab does not close the scroll')

await open(1)
await run(() => { window.result = null; ui.prep().then((r) => (window.result = r)) })
await press('Enter', 'ArrowDown', 'Enter', 'Escape')
is((await top()) === 'On a break', 'Escape on "Before opening" does not open the pause page')
if ((await top()) === 'On a break') await press('Escape')
is((await top()) === 'Before opening', 'the pause page does not come back to "Before opening"')
is((await run(() => document.querySelectorAll('[aria-pressed="true"]').length)) === 2, 'the ticks are not kept')

await open(1)
await run(() => { window.paused = null; ui.pause().then((r) => (window.paused = r)); void ui.prep() })
is((await top()) === 'On a break', 'a page opened over the pause page')
await press('Enter')
is((await run(() => window.paused)) === 'resume' && (await top()) === 'Before opening', 'the page that waited did not open after the pause page')

await open(1)
await run(async () => {
  document.querySelector('.ym').remove()
  const { createUi, defaultSettings } = await import('/src/game/ui/index.ts')
  window.ui = createUi({ settings: defaultSettings, changed() {}, sound() {}, settle: 250 })
  window.result = 'open'
  ui.nightCard(3, 'Six Hats').then(() => (window.result = 'closed'))
})
await press('Enter')
is((await run(() => window.result)) === 'open', 'a key pressed at once lands on a page that opened by itself')
await page.waitForTimeout(350)
await press('Enter')
is((await run(() => window.result)) === 'closed', 'the page does not listen after 250 ms')

// ---- the pockets, the prompt, the hint, the pinned order ----
for (const [width, height] of SIZES)
  for (const size of [1, 1.5]) {
    await page.setViewportSize({ width, height })
    await open(size)
    const hit = await run(async () => {
      s.bag = ['dango', 'candle', 'gloves', 'matches', 'soap', 'scarf', 'coin', 'key']
      ui.hud(s); ui.visible(true); ui.tip('Mouse wheel to change what you hold, or put it away   ·   1 does too')
      await new Promise((f) => setTimeout(f, 200))
      const a = document.querySelector('.ym .tip').getBoundingClientRect()
      return [...document.querySelectorAll('.ym .bag > *')].filter((e) => { const b = e.getBoundingClientRect(); return b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top }).length
    })
    is(!hit, `${width}x${height} ${size * 100}%: the key lesson lies over ${hit} pockets`)
  }
await page.setViewportSize({ width: 960, height: 600 })
await open(1)
await run(() => { ui.hud(s); ui.visible(true); ui.prompt('The dango is in your hand   ·   R  Put back') })
is((await run(() => document.querySelector('.ym .prompt').textContent)).startsWith('The dango'), 'a key is shown before "is in your hand"')
await run(() => { ui.scroll(s, ['A hint.'], () => {}) })
is(await run(() => { const b = [...document.querySelectorAll('.ym button')].find((b) => b.textContent === 'Look in the margin'); let e = b.previousElementSibling; while (e && !e.matches('h2')) e = e.previousElementSibling; return !!e }), 'the Hint button has no heading')
await open(1)
await run(() => { ui.hud(s); ui.visible(true); ui.want('office', 'One egg, please.'); window.walked = 0; addEventListener('keydown', (e) => { if (e.code === 'KeyW') window.walked++ }); window.result = 'open'; ui.say('office', 'One egg, please.').then(() => (window.result = 'closed')) })
await press('Space', 'KeyW')
is(await run(() => window.result === 'closed' && window.walked === 1), 'walking off does not put the order away and take the step')
is(await run(() => document.querySelector('.ym .pinned')?.checkVisibility() && /egg/.test(document.querySelector('.ym .pinned').textContent)), 'no note of the open order')

// ---- settings ----
await open(1)
await run(() => { window.result = ui.pause() })
await walkTo(/^Settings$/)
await press('Enter')
const first = await active()
await press('ArrowLeft')
const lower = await active()
await press('ArrowRight')
is(/70%/.test(lower) && (await active()) === first && /80%/.test(first), `left and right do not lower and raise: ${first} / ${lower} / ${await active()}`)
await press('ArrowDown')
is((await active()).startsWith('Music'), 'down does not move to the next row')
await press('ArrowUp')
is((await active()) === first, 'up does not move back')
for (const row of ['Look up', 'Look down', 'Turn left', 'Turn right', 'Put back', 'Back to default keys', 'Dot', 'Brightness', 'Field of view', 'Full screen'])
  is(await run((r) => [...document.querySelectorAll('.ym section button')].some((b) => b.textContent.startsWith(r)), row), 'no row "' + row + '" in the settings')
if (await walkTo(/^Put back/)) {
  await press('Enter', 'KeyW')
  is(await run(() => saves.loadSettings().keys.putBack === 'KeyW' && saves.loadSettings().keys.forward === 'KeyR'), 'a key given twice does not swap')
  if (await walkTo(/^Back to default keys/)) await press('Enter')
  is(await run(() => saves.loadSettings().keys.putBack === 'KeyR' && saves.loadSettings().keys.forward === 'KeyW'), '"Back to default keys" does not')
}

// ---- rules ----
for (const x of await run(async () => {
  const out = []
  const { stockLabel } = await import('/src/game/ui/interaction.ts')
  const { items } = await import('/src/game/story/items.ts')
  const { defaultSettings } = await import('/src/game/ui/index.ts')
  const plural = ['gloves', 'matches', 'batteries']
  for (const [id, it] of Object.entries(items)) {
    if (!it.from) continue
    const label = stockLabel({ selling: true, s: { bag: [id], held: 0 } }, id, 'the ' + it.name.toLowerCase(), defaultSettings.keys)
    if (!label.includes(plural.includes(id) ? ' are in your hand' : ' is in your hand')) out.push('verb: ' + label)
  }
  // old players: the new keys fill in, and never onto a key that is taken
  localStorage.setItem('yonaka.settings', JSON.stringify({ keys: { forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', use: 'KeyI', scroll: 'KeyR' } }))
  const k = saves.loadSettings().keys, all = Object.values(k)
  if (all.length !== 11 || new Set(all).size !== 11 || k.use !== 'KeyI' || k.scroll !== 'KeyR') out.push('old settings: ' + JSON.stringify(k))
  localStorage.clear()
  const THREE = await import('/node_modules/.vite/deps/three_webgpu.js').catch(() => import('/node_modules/three/build/three.webgpu.js'))
  const { chooseFocus } = await import('/src/game/ui/guidance.ts')
  const at = (id, angle, size) => ({ id, angle, size, distance: 1.5, reach: 3, wide: 1 })
  // the dot on a big pot, a small candle a little nearer the middle of the dot
  if (chooseFocus([at('pot', 0.12, 0.2), at('candle', 0.08, 0.03)]).id !== 'pot') out.push('a small neighbour wins over the thing under the dot')
  if (chooseFocus([at('pot', 0.12, 0.2), at('candle', 0.01, 0.03)]).id !== 'candle') out.push('a small thing under the dot is not offered')
  const { screened, CASE_ENDS, SHELVES, aimAt, STALL_POT } = await import('/src/game/ui/interaction.ts')
  const v = (x, y, z) => new THREE.Vector3(x, y, z)
  if (!screened(v(4, 1.55, 2.6), v(4.24, 1.24, 0.71), CASE_ENDS) || screened(v(3.4, 1.55, 0.7), v(4.24, 1.24, 0.71), CASE_ENDS)) out.push('the end of the chilled case does not hide the dango')
  if (!screened(v(2.3, 1.55, -0.5), v(2.3, 0.9, 2.4), SHELVES) || screened(v(0, 1.55, -2.45), v(0, 1.5, -0.6), SHELVES)) out.push('a head behind a shelf is not hidden')
  const cam = new THREE.PerspectiveCamera(); cam.position.set(-0.59, 1.55, 6.2); cam.lookAt(STALL_POT[0].at)
  const candle = { id: 'take:candle', at: v(-0.7, 0.95, 4.7), reach: 2.6, wide: 0.8, label: () => 'Take the candle' }
  if (aimAt([candle], cam, cam.getWorldDirection(v(0, 0, 0)), undefined, STALL_POT)) out.push('the candle is offered with the dot on the stall pot')
  const { Player } = await import('/src/game/player.ts')
  const p = new Player(new THREE.PerspectiveCamera())
  for (let i = 0; i < 30; i++) p.update(1 / 60, i / 60, { x: 0, z: 0, turn: 1, look: 1 }, defaultSettings)
  if (!(p.yaw > 0.4 && p.pitch > 0.2)) out.push(`turn and look keys do not move the head: ${p.yaw.toFixed(2)} ${p.pitch.toFixed(2)}`)
  const { closedExit, reminder } = await import('/src/game/ui/guidance.ts')
  const why = closedExit({ place: 'room', phase: 'evening', help: { exits: [], failures: 0 } }, { k: 'use', spot: 'hook', text: 'Take your scarf' }, 'x')
  if (!/scarf/.test(why)) out.push('"not finished" does not say what is left: ' + why)
  const remind = reminder(), e = { wait: { k: 'use', spot: 'sign' }, s: { night: 1, help: { shown: false, clues: 0, failures: 0 } } }
  let said = []
  for (let t = 0; t < 20; t++) { const x = remind(e, 1, false, 'Tab'); if (x) said.push([t, x]) }
  if (said.length !== 1 || !/door/.test(said[0][1]) || said[0][0] < 11) out.push('the sign that still says CLOSED: ' + JSON.stringify(said))
  return out
}).catch((e) => ['rules threw: ' + e.message.slice(0, 200)])) miss(x)

// ---- the game itself ----
const game = await browser.newPage({ viewport: { width: 960, height: 600 } })
game.on('pageerror', (e) => errors.push(e.message))
await game.goto(url + '?nolock&dpr=1')
await game.waitForFunction('window.__game?.modal', null, { timeout: 90000 })
await game.keyboard.press('Tab') // nothing is lost by it on the title page
const walkGame = async (re) => { for (let i = 0; i < 20; i++) { if (re.test(await game.evaluate(() => document.activeElement?.textContent ?? ''))) return game.keyboard.press('Enter'); await game.keyboard.press('ArrowDown') } miss('keyboard: no button ' + re) }
await walkGame(/New game/)
await game.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'Begin'), null, { timeout: 30000 })
await game.waitForTimeout(400)
await game.keyboard.press('Enter')
for (let i = 0; i < 120 && !(await game.evaluate(() => window.__game.playing && !window.__game.modal && !window.__game.busy && window.__game.wait?.k === 'use')); i++) {
  if (await game.evaluate(() => window.__game.wait?.k === 'say')) await game.keyboard.press('Enter')
  await game.waitForTimeout(250)
}
const hold = async (key) => { const a = await game.evaluate(() => window.__game.pose); await game.keyboard.down(key); await game.waitForTimeout(350); await game.keyboard.up(key); await game.waitForTimeout(400); const b = await game.evaluate(() => window.__game.pose); return b.map((v, i) => v - a[i]) }
for (const [key, at, sign, name] of [['ArrowLeft', 2, 1, 'turn left'], ['ArrowRight', 2, -1, 'turn right'], ['KeyI', 3, 1, 'look up'], ['KeyK', 3, -1, 'look down']]) {
  const d = await hold(key)
  is(d[at] * sign > 0.15 && Math.hypot(d[0], d[1]) < 0.05, `${name} (${key}) in the game: moved ${d.map((v) => v.toFixed(2))}`)
}

is(!errors.length, 'errors: ' + errors.slice(0, 3).join(' | '))
await browser.close()
await vite.close()
console.log(misses.length ? `FAIL ${misses.length} misses` : 'PASS')
process.exit(misses.length ? 1 : 0)
