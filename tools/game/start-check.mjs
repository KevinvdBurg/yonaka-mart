// Does the shop open, and can a new game begin, in a browser that refuses things? node tools/game/start-check.mjs
import { createServer } from 'vite'; import { chromium } from 'playwright'
const srv = await createServer({ server: { port: 0, watch: null }, logLevel: 'error' }); await srv.listen()
const url = `http://localhost:${srv.httpServer.address().port}/?nolock&dpr=1`
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] })
const cases = {
  'nothing wrong': null,
  'no IndexedDB': () => { IDBFactory.prototype.open = () => { throw new DOMException('denied', 'SecurityError') } },
  'no localStorage': () => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError') } }),
  'broken counts': () => { localStorage.setItem('yonaka-tries', '{oops'); localStorage.setItem('yonaka.settings', '[') },
  'counts of null': () => localStorage.setItem('yonaka-tries', 'null'),
  'no workers for pictures': () => { const W = Worker; window.Worker = function (u, o) { if (/pack/.test(u)) throw Error('denied'); return new W(u, o) } },
}
let failed = 0
const run = async ([name, wrong]) => {
  const c = await b.newContext({ viewport: { width: 960, height: 540 } }), p = await c.newPage(), crashes = []
  p.on('pageerror', (e) => crashes.push(e.message)); if (wrong) await p.addInitScript(wrong)
  await p.addInitScript(() => { window.bar = []; new MutationObserver(() => { const v = document.getElementById('bar')?.ariaValueNow; if (v && v !== bar.at(-1)) bar.push(v) }).observe(document, { subtree: true, attributes: true, childList: true }) })
  try {
    await p.goto(url); await p.waitForFunction('window.__game?.modal || window.__failed', null, { timeout: 60000 })
    await p.getByRole('button', { name: 'New game' }).click({ timeout: 10000 }); await p.getByRole('button', { name: 'Begin' }).click({ timeout: 20000 })
    await p.waitForFunction('window.__game.playing && window.__game.wait', null, { timeout: 20000 })
    const bar = (await p.evaluate('window.bar')).map(Number); if (bar.at(-1) !== 100 || bar.some((v, i) => v < bar[i - 1])) throw Error('loading bar: ' + bar)
    if (crashes.length) throw Error(crashes.join(' | ')); console.log('PASS', name)
  } catch (e) { failed++; console.log('FAIL', name, e.message.split('\n')[0], crashes, await p.evaluate(() => document.getElementById('msg')?.textContent).catch(() => '')) }
  await c.close()
}
const list = Object.entries(cases); await Promise.all([0, 1].map(async () => { for (let x; (x = list.shift()); ) await run(x) }))
await b.close(); await srv.close(); process.exit(failed ? 1 : 0)
