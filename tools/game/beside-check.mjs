// The mustard, the chopsticks and the paper bags: looked at from behind the counter, put down with one press, and the story stays where it was.
// Real game, real keys; the bag with the A of a made-up controller. node tools/game/beside-check.mjs [--shots dir] [--only 8]
import { game, shot, stand as standAt } from '../play/lib.mjs'
const arg = (k) => { const i = process.argv.indexOf('--' + k); return i < 0 ? null : process.argv[i + 1] }, dir = arg('shots'), only = Number(arg('only'))
const stand = (p, s, yaw, pitch) => standAt(p, s, (yaw * 180) / Math.PI, (pitch * 180) / Math.PI)
const g = await game({ width: 1440, height: 900 }), bad = [], t0 = Date.now()
/** A controller that presses A once. */
const padA = (p) => p.evaluate(async () => { const b = Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), pad = { index: 0, id: 'made up', connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: b }, frames = async (n) => { while (n--) await new Promise((r) => requestAnimationFrame(r)) }
  navigator.getGamepads = () => [pad, null, null, null]; dispatchEvent(new Event('gamepadconnected')); await frames(6); b[0] = { pressed: true, touched: true, value: 1 }; await frames(3); b[0] = { pressed: false, touched: false, value: 0 } })
const TURNS = [[8, 'evening', 'office', 'mustard', 1], [10, 'two', 'futakuchi', 'chopsticks', 2], [13, 'evening', 'student', 'bag', 1]].filter((x) => !only || x[0] === only)
await Promise.all(TURNS.map(async ([night, phase, who, thing, n]) => { // three nights side by side
  const p = await g.page({ night, skip: phase, bare: false, talk: false }), G = (f, a) => p.evaluate(f, a), id = 'beside:' + thing
  await G(() => { Object.assign(window.__game.state.facts, { student_bag: true, futa_sticks: true, mustard: true }) })
  let there = false
  for (let i = 0; i < 160 && !there; i++) { // read on until they have said what they want
    const s = await G((id) => ({ w: window.__game.wait, there: window.__game.hots().some((h) => h[0] === id), busy: window.__game.busy, at: window.__game.actors() }), id); there = s.there && s.w.k === 'want' && s.w.who === who && !s.busy; if (there) break
    if (s.w.k === 'talk') { const a = s.at.find((x) => x[0] === s.w.who); if (a) await stand(p, { x: 0, z: -2.3 }, Math.atan2(-a[1], -(a[3] + 2.3)), 0) }
    await p.keyboard.press('KeyE'); await p.waitForTimeout(220)
  }
  if (!there) { bad.push(`night ${night}: ${id} never offered, ${JSON.stringify(await G(() => window.__game.wait))}`); await p.close(); return }
  await p.waitForTimeout(1500); const seen = [], before = await G(() => JSON.stringify(window.__game.state.frames)), yen = await G(() => window.__game.state.yen)
  const lookAt = async (x) => { const e = await G(() => window.__game.camera.position.toArray()); await stand(p, { x: x[0], z: -2.35 }, Math.atan2(-(x[1] - x[0]), -(x[3] + 2.35)), Math.atan2(x[2] - e[1], Math.hypot(x[1] - x[0], x[3] + 2.35))); await p.waitForTimeout(250) }
  for (const x of [-0.7, -0.2, 0.3]) for (const t of ['mustard', 'chopsticks', 'bag']) { const h = await G((t) => window.__game.hots().find((h) => h[0] === 'beside:' + t), t); await lookAt([x, h[1], h[2], h[3]]); let f; for (let i = 0; i < 8 && (f = await G(() => window.__game.focus)) !== 'beside:' + t; i++) await p.waitForTimeout(120); seen.push(f === 'beside:' + t); if (f !== 'beside:' + t) bad.push(`night ${night}: looked at ${t} from x ${x}, the dot says ${f}`) }
  for (let k = 0; k < n; k++) {
    const h = await G((id) => window.__game.hots().find((h) => h[0] === id), id); if (!h) { bad.push(`night ${night}: no ${id} for press ${k + 1}`); break }
    await lookAt([-0.2, h[1], h[2], h[3]]); if (dir && !k) await shot(p, `${dir}/n${night}-look.jpg`); await (night === 13 ? padA(p) : p.keyboard.press('KeyE')); await p.waitForTimeout(150); if (dir && !k) await shot(p, `${dir}/n${night}-hand.jpg`); await p.waitForTimeout(900)
  }
  const down = await G(() => window.__game.state.beside?.down ?? []); if (down.filter((d) => d === thing).length !== n) bad.push(`night ${night}: down is ${down}`)
  const said = await G(() => window.__game.wait); if (said.k !== 'say') bad.push(`night ${night}: nothing was said, ${said.k}`)
  await stand(p, { x: 0, z: -2.3 }, Math.PI, -0.32); await p.waitForTimeout(500); if (dir) await shot(p, `${dir}/n${night}-down.jpg`)
  for (let i = 0; i < 12 && (await G(() => window.__game.wait.k)) === 'say'; i++) { await p.keyboard.press('KeyE'); await p.waitForTimeout(350) }
  const after = await G(() => ({ f: JSON.stringify(window.__game.state.frames), y: window.__game.state.yen, k: window.__game.wait.k })); if (after.f !== before || after.k !== 'want' || after.y !== yen) bad.push(`night ${night}: the story moved ${before} ${JSON.stringify(after)}`)
  await p.waitForTimeout(400); if (dir) await shot(p, `${dir}/n${night}-after.jpg`)
  console.log(`night ${night}: ${thing} x${n} before the ${who}, ${seen.filter(Boolean).length}/${seen.length} aims, "${said.text ?? ''}"`); await p.close()
}))
await g.close(); console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`); console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS'); process.exit(bad.length ? 1 : 0)
