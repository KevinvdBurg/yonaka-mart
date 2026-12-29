// Is anything on a page cut off? Every page at five text sizes in two windows, then the talk box and the pinned order.
// node tools/game/crop-check.mjs [folder for pictures]     About a minute. Every miss is printed; exit 1 when there is one.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { parseBook } from '../../src/game/story/parse.ts'

const WINDOWS = [[960, 600], [1585, 1023]], SIZES = [1, 1.25, 1.5, 1.75, 2]
const out = process.argv[2]
if (out) mkdirSync(out, { recursive: true })
const dir = 'src/game/story/', book = parseBook(Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.night')).map((f) => [f.slice(0, -6), readFileSync(dir + f, 'utf8')])))
const beats = Object.values(book.blocks).flat()
// every way a [cond?yes:no] line can read
const readings = (t) => { const m = t.match(/\[[^\]?]+\?([^\]:]*)(?::([^\]]*))?\]/); return m ? [m[1], m[2] ?? ''].flatMap((x) => readings(t.replace(m[0], x))) : [t] }
const wants = [...new Set(beats.filter((b) => b.t === 'want').flatMap((b) => readings(b.text).map((t) => b.who + '|' + t)))].map((x) => x.split('|'))
const asks = beats.filter((b) => b.t === 'ask').map((b) => [b.who, readings(b.text)[0], b.opts.map((o, i) => ({ i, text: readings(o.text)[0] }))])
const longest = [...asks.sort((a, b) => b[2].join?.length - a[2].join?.length || JSON.stringify(b).length - JSON.stringify(a).length).slice(0, 4),
  ...beats.filter((b) => b.t === 'say').sort((a, b) => b.text.length - a.text.length).slice(0, 3).map((b) => [b.who, readings(b.text)[0], []])]

const misses = [], miss = (what) => { misses.push(what); console.log('MISS ' + what) }
const vite = await createServer({ server: { host: '127.0.0.1', port: 0, watch: null, hmr: false, open: false }, logLevel: 'error' })
await vite.listen()
const url = vite.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chromium', args: ['--mute-audio', '--disable-crashpad-for-testing'] })
const errors = []

/** Page name, the button that must be in sight when it opens, and how to open it. */
const PAGES = [
  ['title', /^Continue/, () => { ui.title({ canContinue: true, night: 9, done: false, page: true }) }],
  ['card', /^Begin$/, () => { ui.nightCard(1, 'Six Hats') }],
  ['pause', /^Go on$/, () => { ui.pause() }],
  ['settings', /^Back$/, () => { ui.pause(); [...document.querySelectorAll('.ym section button')].find((b) => b.textContent === 'Settings').click() }],
  ['scroll', /^Roll up$/, () => { ui.want('office', 'Oden, please. The egg. This place has been dark since last winter.'); ui.scroll(s, ['Which corner of the pot has what they asked for?', 'It is soft and grey.'], () => {}) }],
  ['jobs', /^Choose|^Do these|^Go and/, () => { ui.prep() }],
  ['end', /^Turn the page$/, () => { ui.nightEnd(s, 'The Long Night of Six Hats', () => true) }],
  ['orders', /^Close$/, () => { ui.catalogue(s, () => true) }],
  ['days', /^Back$/, async () => { const { saves } = await import('/src/game/save.ts'); saves.storeSettings(settings); const { startDays } = await import('/src/game/days.ts'); startDays(() => {}); ui.title({ canContinue: true, night: 3, done: false }); [...document.querySelectorAll('.ym section button')].find((b) => b.textContent === 'Go to a day').click() }],
  ['last', /^Close the book$/, () => {
    s.facts.ending = 'keep'
    for (let n = 1; n <= 14; n++) s.notes.push({ night: n, id: 'n' + n, kind: 'saw', text: 'The wind took the hats off the old statues by the bridge, and nobody has said a word about it since.' })
    const c = document.createElement('canvas'); c.width = 160; c.height = 90; c.getContext('2d').fillRect(0, 0, 80, 90)
    ui.ending(s, c.toDataURL())
  }],
]

/** What is wrong with the page on top, as it stands. */
const look = (main) => {
  const sheet = [...document.querySelectorAll('.ym .shade > section')].filter((e) => e.checkVisibility()).at(-1)
  if (!sheet) return ['no page']
  const bad = new Set(), screen = { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
  const cut = (a, b) => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) })
  const clips = (el) => { const all = []; for (let p = el; p && p !== sheet.parentElement; p = p.parentElement) if (getComputedStyle(p).overflowY !== 'visible') all.push(p); return all }
  const soft = (e) => getComputedStyle(e).maskImage !== 'none'
  const walk = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT), texts = []
  for (let n; (n = walk.nextNode()); ) if (n.textContent.trim() && n.parentElement.checkVisibility({ visibilityProperty: true }) && !n.parentElement.closest('.unseen')) texts.push(n)
  const b = [...sheet.querySelectorAll('button, a')].find((x) => new RegExp(main).test(x.textContent))
  if (!b) bad.add('no main button')
  else {
    const r = b.getBoundingClientRect(), seen = clips(b.parentElement).reduce((a, p) => cut(a, p.getBoundingClientRect()), screen)
    if (r.top < seen.top - 2 || r.bottom > seen.bottom + 2) bad.add('main button not wholly in sight')
  }
  const box = sheet.getBoundingClientRect()
  if (box.left < -2 || box.right > innerWidth + 2) bad.add('sideways: the page is wider than the window')
  if (box.top < -2 || box.bottom > innerHeight + 2) bad.add('the page is taller than the window')
  for (const e of [sheet, ...sheet.querySelectorAll('*')]) if (e.clientWidth && !e.closest('.unseen') && e.scrollWidth > e.clientWidth + 2) bad.add('sideways: ' + e.textContent.slice(0, 30))
  for (const e of [sheet, ...sheet.querySelectorAll('*')]) {
    if (getComputedStyle(e).overflowY === 'visible' || e.scrollHeight - e.scrollTop - e.clientHeight <= 2) continue
    const mark = sheet.querySelector('.moreMark')
    if (!mark?.checkVisibility({ visibilityProperty: true })) bad.add('more below and nothing says so')
  }
  // as it stands: a line across an edge is soft there
  for (const n of texts) {
    const range = document.createRange(); range.selectNodeContents(n)
    for (const r of range.getClientRects()) {
      // from the inside out: what an inner edge has hidden altogether, an outer one cannot cut
      let top = r.top, bottom = r.bottom
      for (const p of clips(n.parentElement)) {
        const c = cut(p.getBoundingClientRect(), screen), h = r.height, was = bottom - top
        top = Math.max(top, c.top); bottom = Math.min(bottom, c.bottom)
        const part = bottom - top
        if (part <= h * 0.2) break
        if (part < h * 0.8 && part < was && !soft(p)) bad.add('line cut by an edge: ' + n.textContent.slice(0, 30))
      }
    }
  }
  // and every line can be brought wholly into sight
  const scrollers = [sheet, ...sheet.querySelectorAll('*')], was = scrollers.map((e) => e.scrollTop)
  for (const n of texts) {
    n.parentElement.scrollIntoView({ block: 'center' })
    const range = document.createRange(); range.selectNodeContents(n)
    const r = range.getClientRects()[0], c = clips(n.parentElement).reduce((a, p) => cut(a, p.getBoundingClientRect()), screen)
    if (r && (r.top + r.height * 0.2 < c.top - 2 || r.bottom - r.height * 0.2 > c.bottom + 2)) bad.add('out of reach: ' + n.textContent.slice(0, 30))
  }
  scrollers.forEach((e, i) => { e.scrollTop = was[i] })
  return [...bad]
}

const page = await browser.newPage()
page.on('pageerror', (e) => errors.push(e.message))
const open = async (size) => {
  await page.goto(url + 'tools/game/pages/ui/?' + size)
  await page.waitForFunction(() => window.ui)
  await page.evaluate(async () => {
    localStorage.clear()
    const { createUi } = await import('/src/game/ui/index.ts')
    document.querySelector('.ym').remove()
    window.ui = createUi({ settings, changed(v) { Object.assign(settings, v) }, sound() {}, first: () => true })
    const { wares } = await import('/src/game/story/items.ts')
    Object.assign(s, { night: 9, served: 6, owned: [Object.keys(wares)[0]], exchange: Array.from({ length: 4 }, (_, i) => ({ who: 'office', text: `Line ${i}. The last clerk always kept one by the till for me, on the left.` })) })
    for (const w of ['office', 'student', 'granny', 'taxi']) s.stats['met.9.' + w] = 1
    ui.hud(s)
    await document.fonts.ready
  })
}
const count = {}
for (const [width, height] of WINDOWS) {
  await page.setViewportSize({ width, height })
  for (const size of SIZES)
    for (const [name, main, fn] of PAGES) {
      await open(size)
      await page.evaluate(fn)
      await page.evaluate(() => new Promise((f) => setTimeout(f, 60)))
      for (const x of await page.evaluate(look, main.source)) { miss(`${width}x${height} ${size * 100}% ${name}: ${x}`); count[name] = (count[name] ?? 0) + 1 }
      if (out && (size === 1 || size === 2 || size === 1.25)) await page.screenshot({ path: `${out}/${name}-${width}-${size * 100}.png` })
    }

  // ---- the talk box: never more than 45% of the height, and all of it gets said ----
  for (const size of SIZES) {
    await open(size)
    for (const [who, text, opts] of longest) {
      const r = await page.evaluate(async ([who, text, opts]) => {
        settings.textSpeed = 'instant'
        let over = false
        void (opts.length ? ui.ask(who, text, opts) : ui.say(who, text)).then(() => (over = true))
        const box = document.querySelector('.ym .speech'), heard = [], wait = (t) => new Promise((f) => setTimeout(f, t))
        let tall = 0, hidden = 0
        for (let i = 0; i < 30 && !over; i++) {
          tall = Math.max(tall, box.offsetHeight / innerHeight)
          hidden = Math.max(hidden, box.scrollHeight - box.clientHeight)
          heard.push(box.querySelector('p')?.textContent ?? '')
          if (box.querySelector('button') && opts.length) break
          dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter' }))
          await wait(5)
        }
        const said = heard.join(' ').replace(/\s+/g, ''), all = !said || said.includes(text.replace(/\s+/g, '')) || [...new Set(heard)].join('').replace(/\s+/g, '') === text.replace(/\s+/g, '')
        ui.clear()
        return { tall, hidden, all, choices: opts.length }
      }, [who, text, opts])
      if (r.tall > 0.455 || r.hidden > 2 || !r.all) miss(`${width}x${height} ${size * 100}% talk box "${text.slice(0, 30)}": ${Math.round(r.tall * 100)}% high${r.hidden > 2 ? ', part hidden' : ''}${r.all ? '' : ', words lost'}`)
    }
  }

  // ---- the pinned order: at most three lines ----
  for (const size of SIZES) {
    await open(size)
    const bad = await page.evaluate((wants) => {
      ui.visible(true)
      return wants.flatMap(([who, text]) => {
        ui.want(who, text)
        const e = document.querySelector('.ym .pinned span'), range = document.createRange()
        range.selectNodeContents(e)
        const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size
        return lines > 3 ? [`${lines} lines: ${text.slice(0, 40)}`] : []
      })
    }, wants)
    if (bad.length) miss(`${width}x${height} ${size * 100}% pinned order: ${bad.length} of ${wants.length} over three lines (${bad[0]})`)
  }
}
if (errors.length) miss('errors: ' + [...new Set(errors)].slice(0, 3).join(' | '))
await browser.close()
await vite.close()
console.log('misses by page: ' + JSON.stringify(count))
console.log(misses.length ? `FAIL ${misses.length} misses` : 'PASS')
process.exit(misses.length ? 1 : 0)
