// What stands in the shop is what the hands take up: nothing changes into another thing, appears or vanishes when a job begins or ends.
// node tools/game/same-check.mjs
import { game } from '../play/lib.mjs'
const g = await game({ width: 640, height: 400 }), p = await g.page({ night: 2 }); let bad = 0
const say = (ok, t) => { console.log(ok ? 'ok  ' : 'FAIL', t); if (!ok) bad++ }
await p.evaluate(async () => {
  const G = window.__game; if (G.place !== 'shop') await G.go('shop', [0.1, -2.45, Math.PI])
  const { frames } = await import('/src/engine/frame.ts'), { openings } = await import('/src/game/places.ts'), V = G.player.pos.constructor
  let scene = G.camera; while (scene.parent) scene = scene.parent
  const shown = (o) => { for (let x = o; x; x = x.parent) if (!x.visible && x.name !== 'hands' /* put away while a mirror is drawn */) return false; return true }, next = () => new Promise((f) => requestAnimationFrame(f)), cm = (m) => Math.round(m * 1000) / 10
  const all = (test) => { const out = []; scene.traverse((o) => { if (test(o) && shown(o)) out.push(o) }); return out }, spot = (o) => { o.updateWorldMatrix(true, false); return new V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(frames.shop.inv) }
  /** The box of the points a thing draws with, in shop coordinates; `inside` keeps only some of them. */
  const box = (o, inside = () => true) => { o.updateWorldMatrix(true, false); const m = o.matrixWorld.clone().premultiply(frames.shop.inv), P = o.geometry.attributes.position, ix = o.geometry.index, v = new V(), b = [9, 9, 9, -9, -9, -9]; for (let i = 0; i < ix.count; i++) { v.fromBufferAttribute(P, ix.getX(i)).applyMatrix4(m); if (inside(v)) { b[0] = Math.min(b[0], v.x); b[1] = Math.min(b[1], v.y); b[2] = Math.min(b[2], v.z); b[3] = Math.max(b[3], v.x); b[4] = Math.max(b[4], v.y); b[5] = Math.max(b[5], v.z) } } return b }
  const apart = (a, b) => cm(Math.max(...a.map((v, i) => Math.abs(v - b[i]))))
  const wares = () => { let w; frames.shop.group.traverse((o) => { if (o.userData.bake === 'wares') w ??= o }); return w }
  const at = (x, z, dx, dz, low, high) => (v) => Math.abs(v.x - x) < dx && Math.abs(v.z - z) < dz && v.y > low && v.y < high
  const press = (on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: 'KeyE' })), stand = async (a) => { G.player.stand(...a); for (let i = 0; i < 4; i++) await next() }
  const work = (job, a) => { const done = G.work(job); G.player.stand(...a); return done }, wait = (s) => new Promise((f) => setTimeout(f, s * 1000))
  window.T = { G, V, frames, openings, scene, shown, next, cm, all, spot, box, apart, wares, at, press, stand, work, wait }
})
// ---- oden: the pieces in the pot, and the pot
const oden = await p.evaluate(async () => {
  const { G, all, spot, box, apart, wares, at, stand, work, next, wait, cm, press, openings } = T, S = [-1.3, -2.45, Math.PI, -0.5], inPot = at(-1.3, -1.6, 0.46, 0.27, 0.985, 1.045)
  const list = () => all((o) => o.isMesh && /^oden_(daikon|egg|konnyaku|chikuwa|mochi|kombu)$/.test(o.name)).map((o) => [o.name, spot(o)]).filter(([, v]) => Math.abs(v.x + 1.3) < 0.46 && Math.abs(v.z + 1.6) < 0.2 && v.y > 0.85 && v.y < 1) /* not the one in the ladle or the bowl */
  const off = (a, b) => (a.length !== b.length ? 999 : Math.max(...a.map(([n, v]) => cm(Math.min(9.99, ...b.filter((q) => q[0] === n).map((q) => q[1].distanceTo(v)))))))
  await stand(S); const before = list(), pot = box(wares(), inPot); const done = work('oden', S); await wait(0.4); const during = list(), mine = all((o) => o.name === 'job pot')[0]
  const seen = openings.pot.value ? (mine ? apart(pot, box(mine.children[0], inPot)) : 999) : 0
  press(true); await wait(1.5); press(false); let last = []; const end = done.then(() => { last = null }); while (last) { const now = list(); await next(); if (last) last = now; if (!G.busy) break; window.__last = now } await end; await wait(0.1); const after = list(); await wait(1); const later = list()
  return { n: before.length, during: off(before, during), pot: seen, end: off(before, window.__last), after: off(before, after), later: off(before, later) }
})
say(oden.n === 12 && oden.during <= 3 && oden.pot <= 3, `oden: ${oden.n} pieces; at work they lie ${oden.during} cm from where they lay, the pot ${oden.pot} cm (999: not the same things)`)
say(oden.end <= 3 && oden.after <= 3 && oden.later <= 3, `oden: in the last picture of the job ${oden.end} cm, after it ${oden.after} cm, a second later ${oden.later} cm`)
// ---- tea and the filling: the kettle leaves its place and comes back to it
for (const job of ['tea', 'kettle']) {
  const k = await p.evaluate(async (job) => {
    const { G, all, box, apart, wares, at, stand, work, next, press, wait } = T, S = [2.75, -2.35, 0, -0.45], here = at(2.72, -3.15, 0.27, 0.2, 0.966, 1.34), jump = []
    await stand(S); const rest = box(wares(), here), mine = () => all((o) => /^job kettle (whole|open)$/.test(o.name))[0], done = work(job, S); await next(); const first = mine() ? apart(rest, box(mine(), job === 'x' ? here : (v) => v.y > 0.966)) : 999
    let over = false; void done.then(() => { over = true }); await wait(0.6); press(true); const t = performance.now(); let last = 999, up = false, was = null
    while (!over) { if (!up && performance.now() - t > 3700) { press(false); up = true } const m = mine(); if (m) { const b = box(m, (v) => v.y > 0.966); last = apart(rest, b); if (was) jump.push(apart(was, b)); was = b } await next() }
    return { first, last, jump: Math.max(0, ...jump) }
  }, job)
  say(k.first <= 3 && k.last <= 3, `${job}: the kettle of the shop itself; in the first picture ${k.first} cm from its place, in the last ${k.last} cm; at most ${k.jump} cm between two pictures`)
}
// ---- the lanterns
const lamps = await p.evaluate(async () => {
  const { all, spot, stand, work, next, press, wait, cm } = T, S = [1.5, 0.2, Math.PI, 0.42], list = () => all((o) => o.name === 'job lantern').map(spot)
  await stand(S); const a = list(); if (!a.length) return { n: 0 }
  let over = false, was = a, fast = 0, low = 9, t = performance.now(), n = 0, count = [3, 3]; void work('lanterns', S).then(() => { over = performance.now() })
  while (!over || performance.now() - over < 1800) { await next(); const q = list(), now = performance.now(); count = [Math.min(count[0], q.length), Math.max(count[1], q.length)]; if (now - t < 60) fast = Math.max(fast, ...q.map((v, i) => v.distanceTo(was[i]) / Math.max(0.008, (now - t) / 1000))); low = Math.min(low, q[0].y); was = q; t = now; if (++n % 45 === 30) { press(true); press(false) } }
  return { n: a.length, count, fast: Math.round(fast * 10) / 10, low: Math.round(low * 100) / 100, back: cm(Math.max(...a.map((v, i) => v.distanceTo(was[i])))) }
})
say(lamps.n === 3 && lamps.count[0] === 3 && lamps.count[1] === 3 && lamps.fast < 3 && lamps.back <= 3, lamps.n ? `lanterns: always ${lamps.count.join(' to ')}; down to ${lamps.low} m at ${lamps.fast} m/s at most, and back to ${lamps.back} cm from where they hung` : 'lanterns: none hang there before the work')
// ---- the floor, four times: from the fourth time on the job goes faster
const floor = await p.evaluate(async () => {
  const { G, all, box, stand, work, next, cm, scene, shown } = T, S = [0, -0.2, Math.PI, -0.75], c = document.querySelector('canvas'), out = []
  const dirt = () => { let m = null; G.camera.traverse((o) => { if (o.isMesh && o.material.map?.isCanvasTexture && o.material.map.image.width === 800 && shown(o)) m = o.material }); return m ? m.opacity : 0 }
  const mop = () => { const m = []; for (const g of all((o) => o.name === 'job mop head' || o.name === 'mop')) g.traverse((o) => { if (o.isMesh && o.geometry.index && !m.length) m.push(o) }); return m[0] }
  for (let run = 0; run < 4; run++) {
    await stand(S); let over = false, peak = 0, high = 0, k = 0, from = 0, gone = 0, n = 0; const t0 = performance.now(); void work('floor', S).then(() => { over = true })
    await next(); c.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }))
    while (!over) {
      for (let i = 0; i < 2; i++, k++) window.dispatchEvent(new MouseEvent('mousemove', { movementX: 70 * Math.cos(k * 0.16), movementY: 16 * Math.sin(k * 0.05) }))
      await next(); const now = performance.now(), d = dirt(), m = mop()
      peak = Math.max(peak, d); if (now - t0 > 150 && d < peak - 0.004 && !from) from = now; if (from && d < 0.02 && !gone) gone = now; if (m && !from && !over && n++ % 2 === 0) high = Math.max(high, Math.abs(box(m)[1]))
    }
    window.dispatchEvent(new MouseEvent('mouseup')); out.push({ dry: from ? (gone || performance.now()) - from : 0, high: cm(high), n })
  }
  return out
})
say(floor.every((f) => f.dry >= 500), `floor: the last dirt takes ${floor.map((f) => Math.round(f.dry)).join(', ')} ms to go`)
say(floor.every((f) => f.n > 5 && f.high <= 2), `floor: the head of the mop is at most ${floor.map((f) => f.high).join(', ')} cm off the floor while it moves`)
say(!g.errors.length, `${g.errors.length} errors ${g.errors.slice(0, 2)}`)
await g.close(); console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0)
