// Night 5, the rice cracker in one piece (n05.night, n5_whole): seen from both sides, taken, put back, and not lost by a pause.
// node tools/game/cracker-check.mjs [dir]     keyboard, mouse, controller and calm motion side by side, under a minute
import { mkdirSync } from 'node:fs'; import { createServer } from 'vite'; import { chromium } from 'playwright'
const dir = process.argv[2] ?? 'captures/tmp/crackers'; mkdirSync(dir, { recursive: true })
const srv = await createServer({ server: { port: 0, watch: null, hmr: false }, logLevel: 'error' }); await srv.listen(); const base = `http://localhost:${srv.httpServer.address().port}/`
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] }), bad = [], say = (ok, t) => { if (!ok) bad.push(t); console.log(ok ? 'ok  ' : 'FAIL', t) }
const SAID = { halves: /assisted/, bitten: /inspected this one/, whole: /allowed an hour/, corner: /same corner/, none: /available on request/ }
async function open(settings = {}) {
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), rest = (ms) => p.waitForTimeout(ms); p.on('pageerror', (e) => say(false, 'CRASH ' + e.message))
  await p.addInitScript((s) => {
    localStorage.setItem('yonaka.settings', JSON.stringify({ textSpeed: 'instant', singlePress: true, ...s }))
    const pad = { index: 0, id: 'made up', connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }; window.PAD = pad; window.PADON = false; navigator.getGamepads = () => (window.PADON ? [pad, null, null, null] : [null, null, null, null])
  }, settings)
  await p.goto(`${base}?night=5&skip=evening&nolock`)
  const G = () => p.evaluate(() => { const g = window.__game; return g && { w: g.wait, playing: g.playing, modal: g.modal, busy: g.busy, tip: document.querySelector('.tip.job')?.textContent ?? '', frames: g.state?.frames, facts: g.state?.facts } })
  const until = async (f, s = 25) => { for (let i = 0; i < s * 10; i++) { const g = await G(); if (g && f(g)) return g; await rest(100) } await p.screenshot({ path: dir + '/stuck.png' }); throw Error(`waited for ${f}: ${JSON.stringify(await G())}`) }
  for (let i = 0; i < 100; i++) { const g = await G(); if (g?.playing && !g.modal && g.w.k === 'talk') break; if (g?.w?.k === 'say' && g.playing) await p.keyboard.press('e'); const c = p.getByRole('button', { name: /new game|begin/i }).first(); if (await c.count()) await c.click({ timeout: 800 }).catch(() => {}); await rest(250) }
  /** She stands at the counter and asks for it. */
  const ask = async () => {
    for (let i = 0; i < 60; i++) { const g = await G(); if (g.w.k !== 'say' && g.w.k !== 'ask' && !g.busy) break; if (!g.busy) await p.keyboard.press(g.w.k === 'ask' ? '1' : 'e'); await rest(200) }
    await p.evaluate(async () => { const g = window.__game, s = g.state, w = g.wait; s.people = [{ who: 'inspector', spot: 'counter', place: 'shop' }]; s.greeted = null; s.frames = [{ ...s.frames[0] }, { b: 'n5_whole', i: 0 }]; for (const k of Object.keys(w)) delete w[k]; Object.assign(w, { k: 'talk', who: 'inspector' }); await g.go('shop') })
    for (let i = 0; i < 150; i++) {
      const g = await G(); if (/turn it/.test(g.tip)) return g
      if (g.w.k === 'talk') await p.evaluate(() => { const g = window.__game, a = g.actors().find((x) => x[0] === 'inspector'); if (a) g.player.stand(0.1, -2.45, Math.atan2(0.1 - a[1], -2.45 - a[3]), 0) })
      await rest(80); if (['say', 'talk'].includes(g.w.k)) await p.keyboard.press('e'); await rest(80)
    } return until((g) => /turn it/.test(g.tip), 1)
  }
  /** What she says to it, and whether the night goes on. */
  const answer = async (kind, how) => { const g = await until((g) => !g.tip && g.w.k === 'say' && g.w.who === 'inspector' && !/enclosure/.test(g.w.text), 6).catch(() => null); say(!!g && SAID[kind].test(g.w.text), `${how}: ${kind}: ${g?.w.text ?? 'nothing'}`); await p.keyboard.press('e'); await rest(300); say(!(await G()).frames.some((f) => f.b.startsWith('n5_whole')), how + ': and the night goes on') }
  const shot = (n) => p.screenshot({ path: `${dir}/${n}.png` })
  return { p, rest, G, until, ask, answer, shot }
}
const rows = {
  async keys() {
    const { p, rest, G, ask, answer, shot } = await open(); const g = await ask(); console.log('     ' + g.tip); await rest(1200)
    for (const k of ['halves', 'bitten', 'whole', 'corner']) { await shot(k + '-front'); await p.keyboard.press('d'); await rest(120); if (k === 'halves') await shot('turning'); await rest(750); await shot(k + '-back'); await p.keyboard.press('ArrowRight'); await rest(800) }
    const ms = await p.evaluate(() => new Promise((r) => { const o = []; let l = performance.now(); const f = () => { const n = performance.now(); o.push(n - l); l = n; o.length < 90 ? requestAnimationFrame(f) : r(o.sort((a, b) => a - b)[45]) }; f() })); console.log('     frame ms, median', ms.toFixed(1))
    await p.keyboard.press('Tab'); await rest(500); await shot('scroll'); say((await G()).modal, 'keys: the scroll opens'); await p.keyboard.press('Escape'); await rest(500); say(/turn it/.test((await G()).tip), 'keys: and the tin is still there')
    await p.keyboard.press('e'); await answer('halves', 'keys')
    await ask(); await rest(500); for (let i = 0; i < 2; i++) { await p.keyboard.press('ArrowRight'); await rest(200) } await p.keyboard.press('e'); await answer('whole', 'keys')
  },
  async back() {
    const { p, rest, G, ask, answer } = await open(); await ask(); await rest(500); await p.keyboard.press('Escape'); await answer('none', 'Esc'); say(!(await G()).modal, 'Esc: no pause page')
  },
  async mouse() {
    const { p, rest, ask, answer } = await open(); await ask(); await rest(500); await p.mouse.wheel(0, 100); await rest(400); await p.mouse.move(700, 450); await p.mouse.down(); await answer('bitten', 'mouse')
  },
  async pad() {
    const { p, rest, G, ask, answer, shot } = await open(); await ask(); await rest(400)
    const tap = (n) => p.evaluate(async (n) => { const f = async (k) => { while (k--) await new Promise((r) => requestAnimationFrame(r)) }, set = (v) => { window.PAD.buttons[n] = { pressed: v, touched: v, value: +v } }; if (!window.PADON) { window.PADON = true; dispatchEvent(new Event('gamepadconnected')); await f(4); window.PAD.axes[2] = 0.3; await f(4); window.PAD.axes[2] = 0; await f(4) } set(true); await f(4); set(false); await f(4) }, n)
    await tap(4); await rest(500); const g = await G(); console.log('     ' + g.tip); say(/Left stick to turn it/.test(g.tip) && !/Esc|click/.test(g.tip), 'pad: no key in the line')
    await p.evaluate(async () => { window.PAD.axes[0] = 1; for (let i = 0; i < 5; i++) await new Promise((r) => requestAnimationFrame(r)); window.PAD.axes[0] = 0 }); await rest(900); await shot('pad-corner-back'); await tap(0); await answer('corner', 'pad')
    await ask(); await rest(500); await tap(1); await answer('none', 'pad B')
  },
}
rows.calm = async () => { const { p, rest, ask, answer, shot } = await open({ reducedMotion: true }); await ask(); await rest(600); await p.keyboard.press('ArrowLeft'); await rest(200); await p.keyboard.press('a'); await rest(300); await shot('calm-corner-back'); await p.keyboard.press('e'); await answer('corner', 'calm') }
await Promise.all(Object.entries(rows).map(([k, f]) => f().catch((e) => say(false, `${k}: ${e.message.slice(0, 500)}`))))
await b.close(); await srv.close(); console.log(bad.length ? 'FAIL ' + bad.length : 'PASS'); process.exit(bad.length ? 1 : 0)
