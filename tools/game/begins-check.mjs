// Leaving and coming back in the first minute of nights 6, 8 and 9: at every stop of a new save, and with a save of before that waited at the desk. About a minute.
// node tools/game/begins-check.mjs [--shots DIR]
import { game, shot } from '../play/lib.mjs'
const at = process.argv.indexOf('--shots'), dir = at < 0 ? '' : process.argv[at + 1], g = await game({ width: 640, height: 400 }), T = (p, n) => p.waitForTimeout(n); let bad = 0
/** Played by the rules alone to a stop: night, how many stops on, and what must be waited for after coming back. */
const NEW = [[6, 'use', 'light', 'room'], [8, 'use', 'desk', 'shop'], [9, 'use', 'clock', 'shop'], [9, 'use', 'desk', 'shop']]
/** Where the script of before waited: the same number in the list of the night. */
const OLD = [[6, 4, 'desk'], [8, 3, 'shop'], [9, 4, 'shop']]
const back = async (p, name) => {
  await p.reload(); await p.waitForFunction('window.__game?.modal || window.__failed', null, { timeout: 90000 }); await p.getByRole('button', { name: /^Continue/ }).first().click()
  const go = p.locator('section.card').getByRole('button'); await go.waitFor({ timeout: 40000 }); const word = await go.innerText(); await go.click()
  await p.waitForFunction('window.__game.playing && !window.__game.modal && !window.__game.busy', null, { timeout: 40000 }); await T(p, 1500); if (dir) await shot(p, `${dir}/${name}.png`)
  return p.evaluate((word) => { const g = window.__game, w = g.wait, id = w.k === 'use' ? 'spot:' + w.spot : w.k === 'go' ? 'exit:door' : ''; return { word, k: w.k, at: w.spot ?? w.place, place: g.place, there: !id || g.hots().some((h) => h[0] === id), people: g.state.people.map((x) => x.who).join(), lamp: g.state.facts.lamp_6 ?? null } }, word)
}
const row = (ok, what, r) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, JSON.stringify(r)) }
const put = (p, night, how) => p.evaluate(async ([night, how]) => {
  const [{ saves }, { Engine, fresh }, { book }] = await Promise.all(['/src/game/save.ts', '/src/game/story/engine.ts', '/src/game/story/book.ts'].map((f) => import(f)))
  const s = fresh(night); s.seed = 7; s.facts.coworker = true
  if (how.i !== undefined) { s.frames[0].i = how.i; s.weather = { 6: 'storm', 8: 'drizzle', 9: 'still' }[night]; s.notes = [{ id: { 6: 'footsteps', 8: 'delivery', 9: 'quiet' }[night], kind: 'clerk', night, text: 'The page of before.' }] }
  else { const e = new Engine(book, s); e.run(); for (let n = 0; n < 60; n++) { const w = e.wait; if (w.k === how.k && w.spot === how.spot) break; if (w.k === 'go') e.arrive(w.place); else if (w.k === 'use') e.use(w.spot); else if (w.k === 'talk') e.talk(w.who); else e.next() } }
  await saves.store(structuredClone(s))
}, [night, how])
await Promise.all([0, 1, 2].map(async (lane) => { const p = await g.page({ night: 1, talk: false, bare: false, atOnce: true })
  for (const [i, [night, k, spot, place]] of NEW.entries()) if (i % 3 === lane) { await put(p, night, { k, spot }); const r = await back(p, `new-${night}-${spot}`); row(r.k === k && r.at === spot && r.place === place && r.there && (night !== 8 || r.people.includes('crane')) && r.word === (place === 'room' ? 'Begin' : 'Continue'), `night ${night}, left at the ${spot}:`, r) }
  for (const [i, [night, n, spot]] of OLD.entries()) if (i % 3 === lane) { await put(p, night, { i: n }); const r = await back(p, `old-${night}`); row(r.at === spot && r.place === 'room' && r.there && r.lamp === null, `night ${night}, a save of before at the desk:`, r) }
  await p.context().close() }))
if (g.errors.length) { bad++; console.log(g.errors.slice(0, 4)) } console.log(bad ? 'FAIL' : 'PASS'); await g.close(); process.exit(bad ? 1 : 0)
