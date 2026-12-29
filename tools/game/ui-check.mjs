import { mkdirSync as makeDir } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const dir = 'captures/tmp/ui' // pictures; the page itself is in tools/game/pages
makeDir(dir, { recursive: true })
const vite = await createServer({
  server: { host: '127.0.0.1', watch: null, hmr: false, port: 5189, open: false },
})
await vite.listen()
let browser
try {
  browser = await chromium.launch({
    channel: 'chromium',
    headless: true,
    args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'],
  })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const run = (fn) => page.evaluate(fn)
  const press = async (...keys) => {
    for (const key of keys) await page.keyboard.press(key)
  }
  const click = (text) => page.getByRole('button', { name: text }).first().click()
  const result = async (value) => assert.deepEqual(await run(() => window.result), value)
  for (const [width, height] of [
    [1280, 720],
    [1024, 768],
    [1920, 1080],
  ])
    for (const size of [1, 1.5]) {
      await page.setViewportSize({ width, height })
      await page.goto(vite.resolvedUrls.local[0] + 'tools/game/pages/ui' + '/?' + size)
      await page.waitForFunction(() => window.ui)
      async function shot(name) {
        await run(() => document.fonts.ready)
        const bad = await run(() =>
          [...document.querySelectorAll('.ym *:not(.wipe)')]
            .filter(
              (e) =>
                e.clientWidth &&
                (e.scrollWidth > e.clientWidth + 2 ||
                  e.getBoundingClientRect().right > innerWidth + 2 ||
                  e.getBoundingClientRect().left < -2) &&
                !e.closest('[hidden]'),
            )
            .map((e) => [e.className, e.textContent.slice(0, 30)]),
        )
        assert.deepEqual(bad, [], name + ' ' + JSON.stringify(bad))
        if ((width === 1280 && size === 1) || (width === 1024 && size === 1.5))
          await page.screenshot({ path: dir + '/' + name + '-' + width + '.png' })
      }
      await run(() => {
        window.result = ui.title({ canContinue: true, night: 3, done: false })
      })
      await shot('title')
      await press('Enter')
      await result('continue')
      if (width === 1280) await run(() => ui.wipe(true))
      await run(() => {
        window.result = ui.nightCard(3, 'Six Hats')
      })
      await shot('night')
      await press('Enter')
      await result(undefined)
      if (width === 1280) await run(() => ui.wipe(false))
      await run(() => {
        ui.hud(s)
        ui.visible(true)
        ui.want('office', 'One egg, please.')
        ui.tip('Hold to pour')
        ui.prompt('Pour tea')
        ui.toast('item', 'A small brass key')
        ui.caption('The kettle whistles')
      })
      await shot('hud')
      await run(() => {
        window.result = ui.say('office', 'Evening. You have the face of someone who is still reading the manual.')
      })
      await press('Space')
      await shot('say')
      await page.mouse.click(10, 10)
      await result(undefined)
      await run(() => {
        ui.say('_', 'Cancelled').then(() => (window.leaked = true))
        ui.clear()
        window.result = ui.ask('tanuki', 'Paid in full?', [
          { i: 2, text: 'Take the leaves.' },
          { i: 9, text: 'Ask for coins.' },
        ])
      })
      await page.mouse.wheel(0, 100)
      await page.waitForFunction(() => document.activeElement?.textContent?.startsWith('2.'))
      await press('ArrowUp', 'ArrowDown')
      await shot('ask')
      await page.waitForTimeout(550)
      await page.mouse.click(5, 5)
      await result(9)
      // a click meant for the line before picks nothing; half a second later it does
      await run(() => {
        ui.ask('_', 'Too soon?', [{ i: 1, text: 'Yes' }, { i: 2, text: 'No' }]).then((r) => (window.soon = r))
        window.dispatchEvent(new MouseEvent('mousedown', { button: 0 }))
      })
      await page.waitForTimeout(550)
      assert.equal(await run(() => window.soon ?? null), null)
      await page.mouse.click(5, 5)
      await page.waitForFunction(() => window.soon === 1)
      await run(() => {
        window.result = ui.ask('_', 'Pick one', [
          { i: 7, text: 'One' },
          { i: 4, text: 'Two' },
        ])
      })
      await press('Digit1')
      await result(7)
      await run(() => {
        const advance = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e' }))
        ui.say('_', 'A knock at the door.')
        advance()
        advance()
        window.result = ui.ask('_', 'Open it?', [{ i: 1, text: 'Yes' }, { i: 2, text: 'No' }])
        advance()
      })
      await press('Digit2')
      await result(2)
      assert.equal(await run(() => !!window.leaked), false)
      await run(() => {
        window.result = ui.prep()
      })
      await press('Enter', 'ArrowDown', 'Enter', 'ArrowDown', 'Enter')
      await shot('prep')
      await click('Do these three')
      await result(['broth', 'windows', 'lanterns'])
      await run(() => {
        window.result = ui.scroll(s, ['He said which one.', 'Try the oden pot.'], () => s.hintsUsed++)
      })
      assert.equal(await run(() => document.activeElement.textContent), 'Roll up')
      await click('Earlier')
      await click('Later')
      await click('Look in the margin')
      await shot('scroll')
      assert.equal(await run(() => s.hintsUsed), 1)
      await press('Escape')
      await result(undefined)
      await run(() => {
        window.result = ui.catalogue(s, (id) => {
          s.owned.push(id)
          s.yen -= 400
          return true
        })
      })
      await press('Enter')
      await shot('orders')
      await press('Escape')
      assert.equal(await run(() => s.yen), 300)
      await run(() => {
        s.served += 3
        s.stats.earned = 500
        window.result = ui.nightEnd(s, 'Six Hats')
      })
      await shot('nightEnd')
      assert.match(await run(() => document.querySelector('.shade').textContent), /The last clerk wrote “Yellow raincoat/)
      await press('Escape')
      for (const ending of ['travel', 'pass', 'keep']) {
        await page.evaluate((e) => {
          s.facts.ending = e
          window.result = ui.ending(s)
        }, ending)
        await shot(ending)
        await press('Enter')
        await result(undefined)
      }
      await run(() => {
        window.result = ui.ending(s, 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=')
      })
      await press('Tab')
      assert.equal(await run(() => document.activeElement.download), 'yonaka-mart.webp')
      await press('Tab', 'Enter')
      await result(undefined)
      await run(() => {
        window.result = ui.pause()
      })
      await shot('pause')
      await press('ArrowDown', 'Enter')
      await shot('settings')
      await click('forward')
      await press('KeyQ')
      assert.equal(await run(() => saves.loadSettings().keys.forward), 'KeyQ')
      await click('Reduced motion')
      await press('Escape', 'Escape')
      await result('resume')
      assert.equal(await run(() => ui.modal), false)
      if (width === 1280) {
        await run(() => ui.wipe(true))
        await run(() => ui.wipe(false))
        await run(() => ui.error('The shop could not open.'))
        await shot('error')
      }
      console.log(width, height, size, 'passed')
    }
  await run(async () => {
    await saves.clear()
    const a = fresh(),
      b = fresh(2)
    await saves.store(a)
    await saves.store(b)
    if ((await saves.load()).night !== 2 || (await saves.previous()).night !== 1) throw Error('round trip')
    const corrupt = (value) =>
      new Promise((resolve) => {
        const open = indexedDB.open('yonaka')
        open.onsuccess = () => {
          const tx = open.result.transaction('book', 'readwrite')
          tx.objectStore('book').put(value, 'latest')
          tx.oncomplete = () => {
            open.result.close()
            resolve()
          }
        }
      })
    for (const bad of [
      { ...b, notes: [null] },
      { ...b, place: 'missing' },
      { ...b, v: 99 },
    ]) {
      await corrupt(bad)
      if ((await saves.load()).night !== 1) throw Error('fallback')
      await saves.store(b)
      if ((await saves.previous()).night !== 1) throw Error('lost backup')
    }
    await Promise.all([saves.store(fresh(4)), saves.store(fresh(5))])
    if ((await saves.previous()).night !== 2 || (await saves.load()).night !== 5) throw Error('batch')
    await saves.clear()
    if (await saves.load()) throw Error('clear')
  })
  assert.deepEqual(errors, [])
  console.log('Saves passed')
  const files = (await import('node:fs'))
    .readdirSync(dir)
    .filter((x) => x.endsWith('.png') && !x.startsWith('proof'))
  await page.setViewportSize({ width: 1200, height: Math.ceil(files.length / 4) * 227 })
  await page.evaluate((files) => {
    document.body.innerHTML = ''
    document.head.innerHTML = ''
    document.body.style.margin = 0
    for (const f of files) {
      const i = new Image()
      i.width = 300
      i.style.verticalAlign = 'top'
      i.src = f
      document.body.append(i)
    }
  }, files.map((f) => '/' + dir + '/' + f))
  await run(() => Promise.all([...document.images].map((i) => i.decode())))
  await page.screenshot({ path: dir + '/proof.png' })
} finally {
  await browser?.close()
  await vite.close()
}
