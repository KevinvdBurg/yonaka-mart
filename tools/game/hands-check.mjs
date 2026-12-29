import { mkdirSync as makeDir } from 'node:fs'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const dir = 'captures/tmp/hands' // pictures; the page itself is in tools/game/pages
makeDir(dir, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({
  channel: 'chromium',
  headless: true,
  args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'],
})
const actions = [
  'oden',
  'rice',
  'coffee',
  'tea',
  'micro',
  'paint',
  'broth',
  'windows',
  'lanterns',
  'floor',
  'kettle',
]
try {
  for (const backend of ['webgpu', 'webgl']) {
    const page = await browser.newPage({ viewport: { width: 800, height: 500 } })
    page.on('pageerror', console.error)
    page.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('Missing hand')) console.error(m.text().slice(0, 350))
    })
    await page.goto(server.resolvedUrls.local[0] + 'tools/game/pages/hands' + '/?backend=' + backend)
    await page.waitForFunction(() => window.demo)
    assert.equal(await page.evaluate(() => demo.gpu), backend === 'webgpu')
    const base = await page.evaluate(() => demo.counts())
    await page.evaluate(() => {
      demo.h.hold('umbrella_red')
      demo.advance(0.2)
      demo.draw()
    })
    await page.screenshot({ path: dir + '/' + backend + '-carry.jpg' })
    await page.evaluate(() => demo.h.hold(null))
    for (const mode of ['normal', 'short', 'single'])
      for (const [i, a] of actions.entries()) {
        for (let p = 0; p < 3; p++) {
          await page.evaluate((args) => demo.play(...args), [a, mode, p])
          await page.screenshot({ path: dir + '/' + [backend, mode, a, p].join('-') + '.jpg', quality: 86 })
        }
        const r = await page.evaluate((args) => demo.play(...args), [a, mode, 3])
        assert.ok(
          !r.busy && r.result?.quality >= 0.35 && r.result.quality <= 1 && r.sounds.length,
          JSON.stringify({ a, mode, r }),
        )
        assert.equal(
          r.result.item,
          ['oden_egg', 'onigiri_plain', 'coffee_cup', 'tea_cup', 'bento_hot'][i] ?? '',
        )
      }
    const counts = await page.evaluate(async (actions) => {
      const { h, draw, advance } = demo
      h.hold('umbrella_red')
      advance(0.1)
      draw()
      h.hold(null)
      for (let i = 0; i < 60; i++) {
        const p = h.start(actions[i % actions.length], { short: false })
        h.press(true)
        advance(0.12)
        draw()
        h.cancel()
        if ((await p) !== null || h.busy) throw Error('cancel')
      }
      return demo.counts()
    }, actions)
    console.log(backend, '33 completed, 60 cancelled', base, counts)
    assert.deepEqual(counts, base)
    // every thing that can be carried: the skin is closed, nothing sinks into the hand, and thumb or fingers touch it
    const grips = await page.evaluate(async () => {
      const { all, heldAs } = await import('/src/game/hands/store.ts'), { carried, holdOf, shapeOf } = await import('/src/game/hands/grips.ts'), bad = []
      for (const name of carried) {
        demo.h.hold(name)
        demo.advance(0.1)
        demo.draw()
        const hands = [heldAs(shapeOf(name)), holdOf(name).other && heldAs(shapeOf(name) + ' left')].filter(Boolean)
        for (const { deep, gaps } of hands) if (deep > 4 || Math.min(...gaps) > 3 && deep < 0.1) bad.push([name, deep, ...gaps].join(' '))
        if (!hands.length) bad.push(name + ' has no hand')
      }
      demo.h.hold(null)
      let most = 0, made = 0
      for (const [name, { shape }] of all()) {
        const ix = shape.index.array, edges = new Map()
        for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) { const a = ix[i + k], b = ix[i + ((k + 1) % 3)], q = Math.min(a, b) * 65536 + Math.max(a, b); edges.set(q, (edges.get(q) ?? 0) + (a < b ? 1 : -1)) }
        if ([...edges.values()].some(Boolean)) bad.push(name + ' has a hole')
        most = Math.max(most, ix.length / 3); made++
      }
      return { bad, most, made }
    })
    console.log(backend, grips.made, 'hands, at most', grips.most, 'triangles each')
    assert.deepEqual(grips.bad, [])
    assert.ok(grips.most < 16000, 'triangles of one hand: ' + grips.most)
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
