import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const dir = 'captures/tmp/w1-rules'
const server = await createServer({
  cacheDir: dir + '/vite-ui',
  server: { host: '127.0.0.1', port: 47651, strictPort: true, watch: null, hmr: false },
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--mute-audio', '--disable-crashpad-for-testing'] })
  const p = await browser.newPage({ viewport: { width: 1024, height: 768 } })
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  const click = name => p.getByRole('button', { name, exact: true }).click({ timeout: 3500 })
  const esc = () => p.keyboard.press('Escape')
  const url = server.resolvedUrls.local[0] + 'tools/game/pages/ui/?1.5'
  await p.goto(url)
  await p.waitForFunction(() => window.ui)
  await p.evaluate(async () => {
    const { Engine } = await import('/src/game/story/engine.ts')
    const { book } = await import('/src/game/story/book.ts')
    const a = fresh(1)
    delete a.bare
    Object.assign(a, { bag: ['scarf', ...Array(6).fill('cucumber'), 'coin'], held: 5 })
    await saves.store(a)
    const s = await saves.load()
    if (s.bag.join() !== 'scarf,cucumber,coin' || s.held !== 1 || s.bare) throw Error('old pockets')
    s.frames[0].i = book.blocks.n1.findIndex(b => b.t === 'use' && b.spot === 'window')
    Object.assign(s, { place: 'shop', phase: 'dawn', exchange: [{ who: '_', text: 'Drums.' }] })
    const e = new Engine(book, s)
    e.run()
    ui.hud(s)
    window.answer = ui.guide(e)
  })
  assert.equal(await p.locator('.hints').innerText(), '')
  await click('Look in the margin')
  assert.equal(await p.locator('.hints').innerText(), 'Where are the drums coming from?')
  await esc()
  await p.evaluate(() => saves.load())
  await p.reload()
  await p.waitForFunction(() => window.ui)
  await p.evaluate(async () => {
    const { Engine } = await import('/src/game/story/engine.ts')
    const { book } = await import('/src/game/story/book.ts')
    window.e = new Engine(book, await saves.load())
    e.run()
    ui.hud(e.s)
    window.answer = ui.guide(e)
  })
  assert.match(await p.locator('.entries').innerText(), /Drums\./)
  assert.equal(await p.locator('.hints').innerText(), 'Where are the drums coming from?')
  await click('Read further down')
  assert.equal(await p.locator('.hints p').last().innerText(), 'The window seat is beside the front door.')
  await click('Show me where')
  assert.equal(await p.evaluate(() => window.answer), true)
  await p.evaluate(() => { window.answer = ui.guide(e, 'paint') })
  await click('Look in the margin')
  await esc()
  await p.evaluate(() => { window.answer = ui.guide(e, 'paint') })
  assert.match(await p.locator('.hints').innerText(), /paper/)
  await esc()
  console.log('PASS IndexedDB migration, reload, scroll and hand hints')
  await p.evaluate(async () => {
    const { Engine } = await import('/src/game/story/engine.ts')
    const { book } = await import('/src/game/story/book.ts')
    const s = fresh(14)
    s.frames[0].i = book.blocks.n14.findIndex(b => b.t === 'ask' && b.text === 'Who gets the shop?')
    const e = new Engine(book, s)
    e.run()
    const question = saves.store(s)
    e.choose(1)
    await Promise.all([question, saves.store(s)])
    if ((await saves.choice()).facts.ending || (await saves.load()).facts.ending !== 'pass') throw Error('choice overwritten')
    for (const ending of ['keep', 'pass', 'travel']) {
      const copy = await saves.choice()
      Object.assign(copy, { done: true, finalChoice: false, photoPending: true })
      copy.facts.ending = ending
      await saves.store(copy)
      if (!(await saves.load()).photoPending) throw Error('lost unfinished photo')
      const canvas = document.createElement('canvas')
      canvas.width = 16
      canvas.height = 9
      await saves.finish(copy, canvas.toDataURL('image/webp'))
    }
    const last = await saves.load()
    if (last.photoPending || !last.done) throw Error('unfinished')
    window.answer = ui.openBook(last)
  })
  await click('The last page')
  assert.deepEqual(await p.locator('.album button').allTextContents(), ['Until spring', 'The next clerk', 'The morning shift'])
  await click('The next clerk')
  assert.equal(await p.locator('.photo a').getAttribute('download'), 'yonaka-mart.webp')
  await esc()
  await click('New game')
  assert.equal(await p.locator('.warning').count(), 1)
  await click('Choose again · Night 14')
  assert.equal(await p.evaluate(async () => (await window.answer).finalChoice), true)
  await p.evaluate(async () => {
    await saves.clear()
    if (await saves.choice() || await saves.load() || (await saves.album()).length !== 3) throw Error('clear')
  })
  console.log('PASS finale checkpoint, all three archived photographs, replay, replacement warning and clear')
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server.close()
}
