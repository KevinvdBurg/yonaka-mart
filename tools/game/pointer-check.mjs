// Does the pause page come only when a person leaves? Plays with the mouse caught, as in a real browser: the painting of the night to the page after it, the slip,
// the work, the scroll. And letting go with Esc must still pause. node tools/game/pointer-check.mjs [folder for pictures] [--old: only the painting]     About a minute.
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { game, quiet } from '../play/lib.mjs'
import { parseBook } from '../../src/game/story/parse.ts'
import { Engine, fresh } from '../../src/game/story/engine.ts'
import { skipDay } from '../../src/game/story/skip.ts'
const out = process.argv[2]?.startsWith('--') ? '' : process.argv[2]; if (out) mkdirSync(out, { recursive: true })
const dir = 'src/game/story/', book = parseBook(Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.night')).sort().map((f) => [f.slice(0, -6), readFileSync(dir + f, 'utf8')])))
const painting = (night) => { const e = new Engine(book, fresh()); skipDay(e, night, 'dawn'); for (let n = 0; n < 200; n++) { const w = e.wait; if (w.k === 'use' && w.spot === 'desk' && /paint/i.test(w.text)) return e.s; if (w.k === 'talk') e.talk(w.who); else if (w.k === 'go') e.arrive(w.place); else if (w.k === 'use') e.use(w.spot); else if (w.k === 'ask') e.choose(w.opts[0].i); else e.next() } throw new Error('no painting on night ' + night) }
const g = await game({ width: 1280, height: 800 }); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', t) }
const p = await g.page({ night: 1, talk: false, bare: false }), url = p.url().replace(/\?.*/, '?dpr=1')
const heading = () => p.evaluate(() => [...document.querySelectorAll('.ym h1')].filter((h) => h.checkVisibility({ visibilityProperty: true })).map((h) => h.textContent).join(' + '))
const caught = () => p.evaluate('!!document.pointerLockElement')
/** Everything that was ever the heading of a page, from now on. */
const watch = () => p.evaluate(() => { window.__heads = []; clearInterval(window.__w); window.__w = setInterval(() => { for (const h of document.querySelectorAll('.ym h1')) if (h.checkVisibility({ visibilityProperty: true }) && window.__heads.at(-1) !== h.textContent) window.__heads.push(h.textContent) }, 15) })
const heads = () => p.evaluate('window.__heads')
const load = async (s) => {
  await p.goto(url); await p.waitForFunction('window.__game?.modal', null, { timeout: 60000 }); await p.evaluate(async (s) => { localStorage.setItem('yonaka.settings', JSON.stringify({ textSpeed: 'instant', singlePress: true })); const { saves } = await import('/src/game/save.ts'); await saves.store(s) }, s)
  await p.reload(); await p.getByRole('button', { name: /^Continue/ }).click({ timeout: 60000 }); await p.waitForTimeout(1500)
  for (let k = 0; k < 60 && (await p.evaluate(() => !window.__game.playing || window.__game.modal)); k++) { await p.getByRole('button', { name: /^(Continue|Begin|Wake up)/ }).first().click({ timeout: 1000 }).catch(() => {}); await p.waitForTimeout(300) }
  await p.waitForFunction('window.__game.playing && !window.__game.modal && !window.__game.busy', null, { timeout: 40000 })
  if (!(await caught())) { await p.mouse.click(640, 400); await p.waitForTimeout(400) } if (!(await caught())) throw new Error('this browser does not catch the mouse')
}
const stroke = async () => { for (let i = 0; i < 80 && (await p.evaluate('window.__game.busy && !window.__game.modal')); i++) { await p.mouse.move(640 + Math.cos(i * 0.7) * 220, 400 + Math.sin(i) * 160, { steps: 4 }); await p.mouse.down(); await p.waitForTimeout(120); await p.mouse.up() } }
for (const night of [2, 13]) {
  await load(painting(night)); await watch()
  await p.evaluate(() => { const G = window.__game, h = G.hots().find((x) => x[0] === 'spot:desk'); G.player.stand(-0.15, 0.4, 0, 0); G.aim?.call; const c = G.player, dx = h[1] - c.pos.x, dz = h[3] - c.pos.z; c.stand(c.pos.x, c.pos.z, Math.atan2(-dx, -dz), Math.atan2(h[2] - 1.55, Math.hypot(dx, dz))) }); await p.waitForTimeout(500)
  await p.keyboard.press('KeyE'); await p.waitForTimeout(600); say(await p.evaluate('window.__game.busy'), `night ${night}: the brush is in the hand`)
  await stroke(); await p.waitForFunction('window.__game.modal', null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500)
  if (out) await p.screenshot({ path: `${out}/after-painting-${night}.jpg`, type: 'jpeg', quality: 85 })
  const h = await heads(); say(h.length > 0 && !h.includes('On a break'), `night ${night}: from the painting to the page of the night: ${JSON.stringify(h)}`)
}
if (!process.argv.includes('--old')) {
  await load({ ...fresh(2) }); await quiet(p); await watch()
  await p.keyboard.press('Tab'); await p.waitForTimeout(600); const open = await heading(); await p.keyboard.press('Escape'); await p.waitForTimeout(700)
  say(/scroll/i.test(open) && !(await heads()).includes('On a break') && (await caught()), `the scroll opens and shuts: ${JSON.stringify(await heads())}, the mouse is caught again`)
  for (const id of ['oden', 'coffee', 'windows', 'lanterns', 'tap_dent']) { await p.evaluate(() => window.__game.go('shop')); await p.waitForTimeout(300); await p.evaluate((id) => void window.__game.work(id), id); await p.waitForTimeout(700); await stroke(); await p.waitForTimeout(500) }
  say(!(await heads()).includes('On a break') && !(await p.evaluate('window.__game.modal')), 'five jobs of the hands, and no pause page')
  if (!(await caught())) { await p.mouse.click(640, 400); await p.waitForTimeout(1500) }
  await p.evaluate(() => document.exitPointerLock()); await p.waitForTimeout(500); say(/break/.test(await heading()), 'whoever lets go of the mouse themselves (Esc in the browser) does get the pause page')
}
say(!g.errors.length, 'errors: ' + (g.errors.slice(0, 2).join(' | ') || 'none')); await g.close(); console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0)
