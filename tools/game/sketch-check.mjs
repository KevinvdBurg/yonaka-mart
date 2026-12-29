// The drawing on the note with an order that looks back: is it there, whole, off the guest's face, clear of the prompt? In the game itself, at 125% in a wide window
// and at 150% with pockets kept and plain headings in 1024 x 768. node tools/game/sketch-check.mjs [folder for pictures]     Two or three minutes.
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { game } from '../play/lib.mjs'
import { parseBook } from '../../src/game/story/parse.ts'
import { fresh } from '../../src/game/story/engine.ts'
const out = process.argv[2]; if (out) mkdirSync(out, { recursive: true })
const dir = 'src/game/story/', book = parseBook(Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.night')).sort().map((f) => [f.slice(0, -6), readFileSync(dir + f, 'utf8')])))
const called = (id) => { for (const [b, beats] of Object.entries(book.blocks)) { const i = beats.findIndex((x) => x.t === 'call' && x.name === id); if (i >= 0) return [b, i + 1] } }
const spots = new Map() // one place in the story for every drawing and guest
for (const [b, beats] of Object.entries(book.blocks)) beats.forEach((x, i) => { if (x.t === 'want' && x.sketch && !spots.has(x.sketch.name + x.who)) spots.set(x.sketch.name + x.who, { b, i, x }) })
const g = await game({ width: 1440, height: 900 }); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', t) }
const first = await g.page({ night: 1, talk: false }), url = first.url(), browser = first.context().browser(); await first.context().close()
const LOOKS = [['wide', 1440, 900, {}], ['large', 1024, 768, { textSize: 1.5, keepPockets: true, plainHeadings: true }]]
await Promise.all(LOOKS.map(run)) // a page for each window
async function run([name, width, height, settings]) {
  const ctx = await browser.newContext({ viewport: { width, height } }), p = await ctx.newPage(); await p.addInitScript((s) => localStorage.setItem('yonaka.settings', JSON.stringify(s)), { textSpeed: 'instant', ...settings })
  for (const { b, i, x } of spots.values()) {
    const from = b.startsWith('n') ? [] : [called(b.split('/')[0])], night = Number(/^n(\d+)/.exec(from[0]?.[0] ?? b)[1]), stool = x.who === 'forgotten'
    const s = { ...fresh(night), phase: 'evening', mood: 'evening', place: 'shop', bag: ['tea_cup', 'mikan'], frames: [...from.map(([b, i]) => ({ b, i })), { b, i }], people: [{ who: x.who, spot: stool ? 'stool' : 'counter', place: 'shop' }], greeted: x.who }
    s.notes.push({ id: 'forgotten', kind: 'saw', text: 'The stool slid back by itself.', night: Math.max(1, night - 1) })
    await p.goto(url.replace(/night=\d+.*/, '')); await p.waitForFunction('window.__game?.modal', null, { timeout: 60000 }); await p.evaluate(async (s) => { const { saves } = await import('/src/game/save.ts'); await saves.store(s) }, s)
    await p.reload(); await p.getByRole('button', { name: /^Continue/ }).click({ timeout: 60000 }); await p.waitForTimeout(1500)
    for (let k = 0; k < 60 && (await p.evaluate(() => !window.__game.playing || window.__game.modal)); k++) { await p.getByRole('button', { name: /^Continue/ }).click({ timeout: 1000 }).catch(() => {}); await p.waitForTimeout(300) } // the card of the night
    await p.waitForFunction('window.__game.playing && !window.__game.modal && !window.__game.busy', null, { timeout: 40000 }); await p.waitForTimeout(500)
    for (let k = 0; k < 12 && (await p.evaluate(() => !document.querySelector('.ym .speech').hidden)); k++) { await p.keyboard.press('KeyE'); await p.waitForTimeout(200) }
    await p.evaluate((who) => { const G = window.__game, a = G.actors().find((x) => x[0] === who); if (!a) return; const x = who === 'forgotten' ? a[1] : 0.3, z = who === 'forgotten' ? a[3] + 1.7 : -2.4; G.player.stand(x, z, Math.atan2(-(a[1] - x), -(a[3] - z)), -0.04) }, x.who); await p.waitForTimeout(900)
    const r = await p.evaluate((who) => {
      const G = window.__game, box = (q) => { const e = document.querySelector('.ym ' + q); if (!e || !e.textContent && e.tagName !== 'svg') return null; const r = e.getBoundingClientRect(); return r.height ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null }
      const a = G.actors().find((x) => x[0] === who), c = G.camera, at = c.position.clone().set(a[1], a[2] + 1.36, a[3]).project(c), k = innerHeight / (2 * Math.tan((c.fov * Math.PI) / 360)) / Math.hypot(a[1] - c.position.x, a[3] - c.position.z), X = ((at.x + 1) / 2) * innerWidth, Y = ((1 - at.y) / 2) * innerHeight
      return { note: box('.pinned'), svg: box('.pinned .moment'), prompt: box('.prompt'), bag: box('.bag'), faint: getComputedStyle(document.querySelector('.ym .pinned')).opacity, kept: getComputedStyle(document.querySelector('.ym .bag')).opacity, face: [X - 0.13 * k, Y - 0.15 * k, X + 0.13 * k, Y + 0.15 * k].map(Math.round), w: innerWidth, h: innerHeight }
    }, x.who)
    const over = (a, b) => !!a && !!b && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], t = `${name} ${x.sketch.name} (${x.who}, night ${night})`
    say(!!r.svg && r.svg[0] >= r.note[0] && r.svg[2] <= r.note[2] && r.svg[3] <= r.note[3] + 1 && r.note[3] < r.h, `${t}: drawn whole, ${r.svg ? r.svg[2] - r.svg[0] : 0} px`)
    say(!over(r.note, r.face), `${t}: off the face`); say(!over(r.note, r.prompt) && !over(r.prompt, settings.keepPockets && r.bag), `${t}: clear of the prompt`); if (settings.keepPockets) say(r.kept === '1', `${t}: the pockets stay`)
    if (out) await p.screenshot({ path: `${out}/${name}-${x.sketch.name}-${x.who}.jpg`, type: 'jpeg', quality: 85 })
  }
  await ctx.close()
}
say(!g.errors.length, 'errors: ' + (g.errors.slice(0, 2).join(' | ') || 'none')); await g.close(); console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0)
