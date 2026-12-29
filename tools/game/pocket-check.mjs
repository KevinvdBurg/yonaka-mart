// Can you put away what you hold? Real game, real keys and wheel. node tools/game/pocket-check.mjs [--shots dir]     (about 20 seconds)
import { createServer } from 'vite'; import { chromium } from 'playwright'; import { mkdirSync } from 'node:fs'
const at = process.argv.indexOf('--shots'), dir = at < 0 ? null : process.argv[at + 1]; if (dir) mkdirSync(dir, { recursive: true })
const srv = await createServer({ server: { port: 0, watch: null }, logLevel: 'error' }); await srv.listen()
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] }), p = await b.newPage({ viewport: { width: 960, height: 600 } }), bad = [], crashes = []; p.on('pageerror', (e) => crashes.push(e.message))
try {
  await p.goto(`http://localhost:${srv.httpServer.address().port}/?nolock&dpr=1&night=2`); await p.waitForFunction('window.__game?.modal || window.__failed', null, { timeout: 60000 })
  await p.getByRole('button', { name: 'New game' }).click(); await p.getByRole('button', { name: 'Begin' }).click(); await p.waitForFunction('window.__game.playing && !window.__game.modal && !window.__game.busy', null, { timeout: 30000 })
  for (let quiet = 0, i = 0; quiet < 4; i++) { if (i > 80) throw new Error('the opening lines never end'); const talk = await p.evaluate(() => ['say', 'ask'].includes(window.__game.wait?.k) || !!window.__game.busy); quiet = talk ? 0 : quiet + 1; if (talk) await p.keyboard.press('Enter'); await p.waitForTimeout(250) } // keys rightly do nothing while someone is talking
  await p.evaluate(() => { const s = window.__game.state; s.bag.splice(0, s.bag.length, 'towel', 'candle', 'hat_knit'); s.held = 0; s.bare = true })
  const see = async (name, want) => { await p.waitForTimeout(350); const s = await p.evaluate(() => ({ hand: window.__game.hand ?? null, bag: window.__game.state.bag.length, lit: document.querySelectorAll('.held[data-item]').length })); const ok = s.hand === want && s.bag === 3 && s.lit === (want ? 1 : 0); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: holds ${s.hand ?? 'nothing'}, ${s.bag} things in the pockets`); if (!ok) bad.push(name) }
  const key = (k) => p.keyboard.press(k), wheel = async (d) => { await p.mouse.move(480, 300); await p.mouse.wheel(0, d) }
  await key('Digit1'); await see('1', 'towel'); if (dir) await p.screenshot({ path: dir + '/12-held.png' })
  await key('Digit1'); await see('1 again puts it away', null); if (dir) { await p.waitForTimeout(1500); await p.screenshot({ path: dir + '/12-away.png' }) }
  await key('Digit2'); await see('2', 'candle'); await key('Digit3'); await see('3 changes at once', 'hat_knit')
  await wheel(100); await see('wheel past the last', null); await wheel(100); await see('wheel on', 'towel'); await wheel(-100); await see('wheel back past the first', null); await wheel(-100); await see('wheel back again', 'hat_knit')
} catch (e) { bad.push(e.message) }
await b.close(); await srv.close(); for (const x of [...bad, ...crashes]) console.log('-', String(x).slice(0, 200)); console.log(bad.length + crashes.length ? 'FAIL' : 'PASS'); process.exit(bad.length + crashes.length ? 1 : 0)
