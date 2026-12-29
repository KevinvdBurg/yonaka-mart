// A key pressed the moment an evening begins must not leave the game waiting for ever. Six players read the scroll at once, or a little later. About 20 seconds.
// node tools/game/early-check.mjs
import { game } from '../play/lib.mjs'
const g = await game({ width: 960, height: 600 }), T = (p, n) => p.waitForTimeout(n), wait = (p) => p.evaluate(() => [window.__game.wait?.k, window.__game.wait?.place, window.__game.busy].join(' '))
const rows = await Promise.all([0, 100, 300, 500, 800, 1500].map(async (late) => {
  const p = await g.page({ night: 12, talk: false, bare: false, atOnce: true }), h = await p.evaluate(() => window.__game.hots().find((h) => h[0] === 'spot:desk'))
  await p.evaluate(([, x, y, z]) => window.__game.player.stand(x - 0.1, z + 0.9, 0, Math.atan2(y - 1.55, 0.9)), h); await T(p, late)
  for (let i = 0; i < 4 && !/^go/.test(await wait(p)); i++) { await p.keyboard.press('KeyE'); await T(p, 900); await p.locator('.ym section button').last().click({ timeout: 800 }).catch(() => {}); await T(p, 900) }
  const at = await wait(p), ok = at === 'go shop false'; console.log(ok ? 'ok  ' : 'FAIL', `E ${late} ms after the evening begins: the story waits for "${at}"`); await p.context().close(); return ok
}))
const ok = rows.every(Boolean) && !g.errors.length; console.log(ok ? 'PASS' : 'FAIL', g.errors.slice(0, 3).join(' | ')); await g.close(); process.exit(ok ? 0 : 1)
