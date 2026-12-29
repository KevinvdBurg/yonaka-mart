import { mkdirSync as makeDir } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { readdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = 'captures/tmp/castlook' // pictures; the page itself is in tools/game/pages
makeDir(dir, { recursive: true })
const ids = readdirSync('public/art/cast')
  .filter((f) => f.endsWith('.json'))
  .map((f) => f.slice(0, -5))
  .concat('tanuki', 'beto')
const server = await createServer({ server: { host: '127.0.0.1', port: 5189, watch: null, hmr: false } })
await server.listen()
let browser
try {
  browser = await chromium.launch({
    channel: 'chromium',
    headless: true,
    args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'],
  })
  for (const backend of ['webgpu', 'webgl']) {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message.slice(0, 400))
    })
    page.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.error(m.text().slice(0, 400))
      }
    })
    await page.goto(server.resolvedUrls.local[0] + 'tools/game/pages/castlook' + '/?backend=' + backend)
    await page.waitForFunction(() => window.backend)
    assert.equal(await page.evaluate(() => window.backend), backend)
    async function snap(name, args) {
      const url = await page.evaluate((a) => window.draw(a), args)
      writeFileSync(dir + '/' + backend + '-' + name + '.png', Buffer.from(url.split(',')[1], 'base64'))
      assert.equal(errors.length, 0)
      return url
    }
    for (let i = 0; i < ids.length; i += 4) {
      await snap('front' + i, { ids: ids.slice(i, i + 4).concat(ids.length - i === 1 ? ['child'] : []), dt: 1 })
      const side = await snap('angle' + i, { angle: Math.PI / 3, dt: 1 })
      const talking = await snap('talk' + i, { walk: true, dt: 0.24 })
      assert.ok(side !== talking, backend + ' stale frame ' + i)
    }
    console.log(backend, ids.length, 'actors')
    await snap('group', { ids: ['tanuki', 'child', 'kitsune'], dt: 1 })
    await snap('mirror', { reveal: true })
    await snap('vanish', { bleed: 'out', dt: 0.5 })
    await snap('appear', { bleed: 'in', dt: 0.65 })
    await snap('rest', { dt: 1 })
    for (const place of ['shop', 'room', 'street', 'bridge', 'hill', 'stop', 'title'])
      for (const phase of ['dusk', 'evening', 'two', 'break', 'dawn']) await snap(place + '-' + phase, { phase, place })
    for (const [fx, d] of Object.entries({
      two: 5.6,
      fog: 2,
      blackout: 3,
      candle: 1.4,
      showa: 1.6,
      stool: 1,
      train: 3.6,
      paint: 1.5,
      parade: 2,
      clear: 1,
    })) {
      await snap(fx + 0, { fx, phase: 'evening', place: 'shop' })
      await snap(fx + 1, { dt: d / 2 })
      await snap(fx + 2, { dt: d / 2 })
    }
    await snap('still', { fx: 'two', still: true, dt: 2.8 })
    const [before, after] = await page.evaluate(async () => {
      await draw({ ids: [] })
      const start = memory()
      for (let i = 0; i < 20; i++) {
        await draw({ ids: ['child', 'child'], dt: 0.2 })
        await draw({ ids: [] })
      }
      return [start, memory()]
    })
    console.log(backend, 'textures/geometries', before, after)
    assert.deepEqual(before, after)
    assert.equal(errors.length, 0)
    await page.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
