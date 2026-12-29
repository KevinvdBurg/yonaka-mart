// What lies over the picture: the tag in your hand, the row, putting back, the order with its one size, waving, turning with keys.
// Real game, real keys. node tools/game/screen-check.mjs [folder for pictures]     (about a minute)
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { game } from '../play/lib.mjs'
import { parseBook } from '../../src/game/story/parse.ts'
import { fresh } from '../../src/game/story/engine.ts'
const out = process.argv[2]; if (out) mkdirSync(out, { recursive: true })
const dir = 'src/game/story/', book = parseBook(Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.night')).sort().map((f) => [f.slice(0, -6), readFileSync(dir + f, 'utf8')])))
const find = (who, text) => { for (const [b, beats] of Object.entries(book.blocks)) { const i = beats.findIndex((x) => x.t === 'want' && x.who === who && text.test(x.text)); if (i >= 0) return { b, i } } throw new Error('no such order: ' + text) }
/** The first order that has an answer to this. */
const names = (who, item) => { for (const [b, beats] of Object.entries(book.blocks)) { const i = beats.findIndex((x) => x.t === 'want' && x.who === who && x.takes.some((t) => t.items.includes(item))); if (i >= 0) return { b, i } } }
const g = await game({ width: 1440, height: 900 }); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', t) }
const first = await g.page({ night: 1, talk: false }), url = first.url().replace(/night=\d+.*/, ''), browser = first.context().browser(); await first.context().close()
const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); await p.addInitScript(() => localStorage.setItem('yonaka.settings', JSON.stringify({ textSpeed: 'instant' })))
const shot = (n) => out && p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 85 })
const PLENTY = ['seeds', 'leaf_umbrella', 'fax', 'photo', 'herb_tea', 'tea_cup', 'onigiri_salmon', 'pan_melon']
async function at(night, who, where, bag, greeted = who, spot = 'counter') {
  const s = { ...fresh(night), phase: 'evening', mood: 'evening', place: 'shop', bag, frames: [where], people: [{ who, spot, place: 'shop' }], greeted }
  await p.goto(url); await p.waitForFunction('window.__game?.modal', null, { timeout: 60000 }); await p.evaluate(async (s) => { const { saves } = await import('/src/game/save.ts'); await saves.store(s) }, s)
  await p.reload(); for (let k = 0; k < 200 && (await p.evaluate(() => !window.__game?.playing || window.__game.modal)); k++) { await p.getByRole('button', { name: /^Continue/ }).click({ timeout: 1000 }).catch(() => {}); await p.waitForTimeout(300) }
  await p.waitForFunction('window.__game.playing && !window.__game.modal && !window.__game.busy', null, { timeout: 40000 }); await p.waitForTimeout(700)
  for (let k = 0; k < 12 && (await p.evaluate(() => !document.querySelector('.ym .speech').hidden)); k++) { await p.keyboard.press('KeyE'); await p.waitForTimeout(200) }
}
const stand = async (...a) => { await p.evaluate((a) => window.__game.player.stand(...a), a); await p.waitForTimeout(700) }
const see = () => p.evaluate(() => { const on = (e) => e?.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }), t = (q) => { const e = document.querySelector('.ym ' + q); return on(e) ? e.textContent : '' }, n = document.querySelector('.ym .pinned'), r = n.getBoundingClientRect(), s = window.__game.state
  return { row: [...document.querySelectorAll('.ym .bag [data-item]')].filter(on).map((e) => e.dataset.item), tag: t('.bag .held'), back: t('.bag em'), alerts: t('.alerts'), prompt: t('.prompt'), beside: t('.beside'), bag: [...s.bag], hand: window.__game.hand ?? null, note: [Math.round(r.width), Math.round(r.height), on(n) ? getComputedStyle(n).opacity : 'gone', n.classList.contains('right') ? 'right' : 'left', n.textContent.length], yaw: window.__game.pose[2] } })
const wheel = async (d) => { await p.mouse.move(700, 400); await p.mouse.wheel(0, d); await p.waitForTimeout(250) }
try {
  await at(9, 'student', find('student', /something to write on/), PLENTY)
  await stand(0.3, -2.4, Math.PI, -0.1); let s = await see(); say(!s.row.length, 'empty hands: nothing at the foot of the picture ' + s.row); const size = String(s.note.slice(0, 2)); await shot('rest')
  await wheel(100); s = await see(); say(s.row.join() === 'tea_cup,onigiri_salmon,pan_melon', 'the wheel: the row without keepsakes: ' + s.row); await shot('row')
  await p.waitForTimeout(2600); s = await see(); say(s.row.join() === 'tea_cup' && /R {2}Put back/.test(s.back), `after two seconds only the tag: ${s.tag}`); await shot('tag')
  await p.keyboard.press('KeyR'); await p.waitForTimeout(300); s = await see(); say(!s.bag.includes('tea_cup') && !s.hand && /break/.test(s.alerts), 'R far from any shelf: something made is gone: ' + s.alerts); await shot('away')
  await p.keyboard.press('Digit2'); await p.waitForTimeout(200); s = await see(); say(s.hand === 'pan_melon', '2 is the second in the row: ' + s.hand); await p.keyboard.press('KeyR'); await p.waitForTimeout(250); s = await see(); say(!s.bag.includes('pan_melon'), 'stock goes back: ' + s.alerts)
  await p.evaluate(() => window.__game.gain('notebook')); await p.waitForTimeout(250); s = await see(); say(s.row.includes('notebook') && !s.back, 'what they wait for says no "Put back": ' + s.tag)
  await p.keyboard.press('KeyR'); await p.waitForTimeout(250); s = await see(); say(s.bag.includes('notebook') && /waiting/.test(s.alerts), 'and stays at the first press'); await p.keyboard.press('KeyR'); await p.waitForTimeout(250); s = await see(); say(!s.bag.includes('notebook'), 'and goes at the second')
  say(['seeds', 'leaf_umbrella', 'fax', 'photo', 'herb_tea'].every((x) => s.bag.includes(x)), 'no keepsake is ever put back')
  // the order, wherever one looks and works
  const looks = { guest: [0.3, -2.4, Math.PI, -0.04], near: [0.3, -2.45, Math.PI, 0.05], oden: [-1.3, -0.9, 0, -0.6], cold: [-3.6, -0.4, Math.PI / 2, -0.15], shelves: [2.2, 0.6, 0.8, -0.3], coffee: [0.65, -2.35, 0, -0.35] }, sizes = {}
  for (const [k, a] of Object.entries(looks)) { await stand(...a); s = await see(); sizes[k] = s.note; if (out) await shot('order-' + k) }
  for (const job of ['oden', 'coffee', 'rice']) { await p.evaluate((j) => void window.__game.work(j), job); await p.waitForTimeout(1600); s = await see(); sizes['hands ' + job] = s.note; await shot('hands-' + job); await p.keyboard.press('Escape'); await p.waitForTimeout(700) }
  say(Object.values(sizes).every((n) => String(n.slice(0, 2)) === size && n[2] === '1'), `the order keeps its size ${size} and never fades: ${Object.entries(sizes).map(([k, n]) => k + ' ' + n.slice(0, 4).join('/')).join(', ')}`)
  await p.evaluate(() => window.__game.gain('notebook')); await stand(0.3, -2.4, Math.PI, -0.04); await p.evaluate(() => { window.sums = []; new MutationObserver(() => { const e = document.querySelector('.alerts .yen'); if (e) window.sums.push(e.textContent) }).observe(document.querySelector('.alerts'), { childList: true }) })
  const before = await p.evaluate(() => window.__game.state.yen); await p.keyboard.press('KeyE'); await p.waitForTimeout(900); const paid = await p.evaluate(() => [window.__game.state.yen, window.sums]); say(paid[0] > before && !paid[1].length, `paid ¥${paid[0] - before}, and no sum in the air: ${paid[1]}`); await shot('paid')
  // a keepsake somebody could answer
  await at(4, 'granny', names('granny', 'seeds'), PLENTY.slice(0, 5)); await wheel(100); s = await see(); say(s.row.join() === 'seeds', 'granny gave the seeds and would say so: ' + s.row)
  await at(8, 'yamabiko', names('yamabiko', 'soup_flask'), ['seeds', 'fax', 'soup_flask', 'candle']); await wheel(100); s = await see(); say(s.row.join() === 'seeds,soup_flask,candle', 'what the echo could answer stands in the row by itself: ' + s.row)
  // waving
  const w = find('student', /something to write on/); await at(9, 'student', w, [], null, 'far'); const a = await p.evaluate(() => window.__game.actors()[0]); const away = [a[1] < 0 ? 3.2 : -3.2, -2.3]
  for (const [x, z] of [away, [0.2, -2.45], [-0.9, -2.45], [1.5, -2.45]]) { await stand(x, z, Math.atan2(-(a[1] - x), -(a[3] - z)), -0.05); s = await see(); if (/Wave/.test(s.prompt)) break }
  say(/Wave/.test(s.prompt), 'from afar one can wave: ' + s.prompt); await p.keyboard.press('KeyE'); await p.waitForTimeout(700); s = await see(); say(/waves back/.test(s.beside) && !/Wave/.test(s.prompt), `it is said that they wave, and the prompt goes: ${s.beside} [${s.prompt}]`); await shot('wave')
  await p.waitForTimeout(2600); s = await see(); say(!/Wave/.test(s.prompt), 'and it stays away: ' + s.prompt)
  // turning with a key
  const turn = async (ms) => { const y = (await see()).yaw; await p.evaluate(() => {}); await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(ms); await p.keyboard.up('ArrowLeft'); await p.waitForTimeout(400); return Math.abs((await see()).yaw - y) * 57.3 }
  const tap = await turn(100), long = await turn(1200); say(tap < 9 && long > 60, `a tap turns ${tap.toFixed(1)} degrees, 1.2 s ${long.toFixed(0)}`)
} catch (e) { say(false, e.message.slice(0, 300)); await shot('stuck') }
say(!g.errors.length, 'errors: ' + (g.errors.slice(0, 2).join(' | ') || 'none')); await g.close(); console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0)
