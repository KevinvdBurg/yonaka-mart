// The first evening on a computer asks once about text size and captions; whoever has settings already keeps them and is not asked. About 25 seconds.
// node tools/game/first-check.mjs [folder for pictures]
import { game } from '../play/lib.mjs'
const g = await game({ width: 960, height: 600 }), out = process.argv[2]; let bad = 0
const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', t) }
const base = await g.page({ talk: false }), url = base.url(), stored = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('yonaka.settings') ?? 'null'))
const s0 = await stored(base); say(s0?.textSize === 1.25 && s0.captions === false, `Begin at once keeps text ${s0?.textSize}, captions ${s0?.captions}`)
const browser = base.context().browser(), size = { width: 960, height: 600 }
const card = async (own, night = 1) => {
  const p = await (await browser.newContext({ viewport: size })).newPage(); if (own) await p.addInitScript((o) => localStorage.getItem('yonaka.settings') ?? localStorage.setItem('yonaka.settings', JSON.stringify(o)), own)
  await p.goto(url.replace(/night=\d+/, 'night=' + night)); await p.getByRole('button', { name: 'New game' }).click({ timeout: 60000 }); await p.getByRole('button', { name: 'Begin' }).waitFor({ timeout: 30000 }); await p.waitForTimeout(900); return p
}
const asks = (p) => p.locator('.ym .card button').count()
const [p, own, late] = await Promise.all([card(), card({ textSize: 1, captions: false }), card(null, 5)])
say(await asks(p) === 3, 'the first evening asks'); say(await p.evaluate(() => document.activeElement?.textContent) === 'Begin', 'Begin is chosen already')
if (out) await p.screenshot({ path: out + '/first-125.png' })
const text = p.locator('.ym .card button').nth(1), cap = p.locator('.ym .card button').nth(2), px = () => p.evaluate(() => getComputedStyle(document.querySelector('.ym')).fontSize), was = await px()
await text.click(); await p.waitForTimeout(100); say(await px() !== was, `the page itself grows: ${was} to ${await px()}`)
const fits = await p.evaluate(() => { const c = document.querySelector('.ym .card'), r = c.getBoundingClientRect(); return [...c.querySelectorAll('button')].every((b) => { const q = b.getBoundingClientRect(); return q.top >= r.top && q.bottom <= Math.min(r.bottom, innerHeight) - 8 && b.scrollWidth <= b.clientWidth + 1 && q.height < 70 }) }); say(fits, 'the page fits the window at 150%')
if (out) await p.screenshot({ path: out + '/first-150.png' })
await cap.click(); await p.getByRole('button', { name: 'Begin' }).click(); await p.waitForTimeout(600); const s = await stored(p); say(s?.textSize === 1.5 && s.captions === true, `chosen: text ${s?.textSize}, captions ${s?.captions}`)
await p.reload(); await p.getByRole('button', { name: 'New game' }).click({ timeout: 60000 }); if (await p.getByRole('button', { name: 'Begin again at night one?' }).count()) await p.getByRole('button', { name: 'Begin again at night one?' }).click()
await p.getByRole('button', { name: 'Begin' }).waitFor({ timeout: 30000 }); say(await asks(p) === 1, 'it does not ask again')
say(await asks(own) === 1, 'whoever has settings is not asked'); const o = await stored(own); say(o.textSize === 1 && o.captions === false, 'and keeps them'); say(await asks(late) === 1, 'night 5 does not ask')
say(!g.errors.length, 'errors: ' + (g.errors.slice(0, 2).join(' | ') || 'none')); await g.close(); console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0)
