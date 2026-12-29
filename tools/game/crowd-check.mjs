// Do the guests behave like bodies? node tools/game/crowd-check.mjs
// 1. Every beat of the story in which two or more walk (read off the .night files, named by night and line), walked with the waits and
//    the way points of game.ts (drop, bring). Nobody overlaps by more than 5 cm, nobody is held up longer than 1.5 s, and waiting costs
//    at most 1.5 s on top of the slowest of them walking it alone.
// 2. Whoever sits on the window seat rests on the cushion: the lowest paint over it lies within 4 cm of its top.
// 3. Whoever stands has the lowest paint within 2 cm of the ground one sees under them.
import { fileURLToPath } from 'node:url'
import { game, go } from '../play/lib.mjs'

// [night and line, who stays, who leaves, who comes in, who moves to another spot]
export const SCENES = [
  ['n01:80', [], ['tanuki counter'], ['child counter']], ['n02:53', [], [], ['granny counter'], ['student counter seat']],
  ['n02:92', [], ['kappa counter'], ['kitsune counter']], ['n03:51', [], ['lanternghost counter'], ['urashima counter']],
  ['n03:77', [], ['urashima counter'], ['kitsune counter']], ['n04:31', [], ['student counter'], ['granny counter']],
  ['n04:73', [], ['noppera counter'], ['hitotsume counter']], ['n04:84', [], ['hitotsume counter'], ['futakuchi counter']],
  ['n05:69', [], ['futakuchi counter2'], ['noppera counter2']], ['n05:82', ['inspector seat'], ['noppera counter2', 'tanuki counter'], []],
  ['n07:14', [], [], ['granny counter'], ['crane stand2 seat']], ['n07:84', [], ['kitsune stand2'], ['noppera stand2']],
  ['n07:90', [], ['noppera stand2'], ['yamabiko stand2']], ['n10:75', ['kasa stand', 'crane stand2'], ['urashima counter2'], ['clerk counter']],
  ['n11:71', [], ['crane party1', 'tanuki party3', 'kasa stand', 'futakuchi party2', 'kitsune party6', 'noppera party5'], []],
  ['n13:102', [], ['kitsune party4', 'tanuki party3', 'noppera far', 'futakuchi counter2', 'forgotten stool'], []],
  ['n13:154', [], ['clerk counter', 'forgotten far'], []], ['n14:38', ['clerk bench'], ['office counter'], ['inspector counter']],
  ['n14:101', [], ['child counter'], ['tanuki counter']],
  ['n14:250', [], ['tanuki far', 'kitsune stand', 'kasa counter2', 'clerk counter', 'inspector stand2'], []],
]

/** In the page: walk one beat. `only`: just that walker, for the time it takes with the shop to themselves. */
export const HARNESS = `window.__crowd = async ([stay, leave, enter, move = []], only, hold) => {
  const { loadActor } = await import('/src/game/cast/index.ts'), { frames } = await import('/src/engine/frame.ts'), { wayTo } = await import('/src/game/walk.ts'), { markFor, SEATED, USUAL } = await import('/src/game/cast/marks.ts')
  const T = await import('/node_modules/three/build/three.core.js'), G = window.__game, b = G.world.built.get('shop')
  const v = (p) => new T.Vector3(p[0], p[1], p[2]), all = [], waits = []; let clock = 0, leaving = 0
  const wait = (s) => new Promise((done) => waits.push({ at: clock + s, done }))
  const make = async (word) => {
    const [id, spot, to] = word.split(' '), a = await loadActor(id); a.object.userData.ground = () => 0; a.object.userData.seats = [b.stands.seat, b.stands.bench]; a.object.userData.solid = true
    const x = { id, spot, to, a, r: id === 'yamabiko' ? 0.45 : 0.24, walking: false, speed: 0, legs: 0, there: false, done: true, held: 0, last: null }; all.push(x); return x
  }
  const placeOf = (x, spot) => { // the mark, as placeOf in game.ts gives it
    const p = v(b.stands[spot] ?? b.stands.counter); if (x.a.height < 1.25 && /^counter/.test(spot)) p.z += 0.95
    const as = (o, q, at) => { const low = /^(seat|bench)$/.test(at) ? 0.3 : 0; return { who: o.id, x: q.x, z: q.z, y: 0, face: o.a.headHeight - low, top: o.a.height - low } }
    if (!/^(seat|bench|stockroom|workroom|stool)$/.test(spot)) { const [mx, mz] = markFor(as(x, p, spot), [p.x, p.z], all.filter((o) => o !== x && o.mark && !o.gone).map((o) => as(o, o.mark, o.spot)), all.some((o) => o.spot === 'party2') ? SEATED : USUAL); p.x = mx; p.z = mz }
    x.mark = p.clone(); return p
  }
  const goTo = async (x, legs) => {
    for (const [to, speed = 1.1] of legs) {
      const from = x.a.object.position, way = wayTo([from.x, from.z], [to.x, to.z], [])
      for (const [i, [px, pz]] of way.entries()) { x.walking = true; x.speed = speed; x.legs = clock; await x.a.goTo(i === way.length - 1 ? to : new T.Vector3(px, to.y, pz), speed) }
    }
    x.walking = false
  }
  const stands = async (x) => { frames.shop.group.add(x.a.object); x.a.object.position.copy(placeOf(x, x.spot)); x.a.appear(0); x.there = true }
  const drop = async (x) => {
    leaving++; x.gone = true; x.done = false; void x.a.act('leave'); await wait(1.1)
    const z = x.a.object.position.z
    await goTo(x, [...b.way].reverse().filter((p) => p[2] > z).map((p) => [v([p[0] + (p[2] < 4 ? 0.36 : 0), p[1], p[2]]), p[2] > 3 ? 1.7 : 1.1]))
    x.there = false; x.done = true; await x.a.vanish(0.4); x.a.object.removeFromParent(); leaving--
  }
  const bring = async (x, after) => {
    x.done = false; if (after) await wait(0.9)
    frames.shop.group.add(x.a.object); x.a.object.position.copy(v(b.way[0])).lerp(v(b.way[1]), 0.5); x.a.appear(0.4); x.there = true
    const keep = after ? -0.36 : 0, goal = placeOf(x, x.spot)
    await goTo(x, [...b.way.slice(1).filter((p) => goal.z < p[2]).map((p) => [v([p[0] + (p[2] < 4 ? keep : 0), p[1], p[2]]), p[2] > 2.5 ? 1.7 : 1.1]), [goal]])
    x.done = true
  }
  for (const w of stay) await stands(await make(w))
  const out = [], inn = [], mv = []
  for (const w of leave) out.push(await make(w)); for (const w of move) mv.push(await make(w)); for (const w of enter) inn.push(await make(w))
  for (const x of [...out, ...mv]) await stands(x)
  const dt = 1 / 30
  const step = async () => {
    clock += dt
    for (let i = waits.length - 1; i >= 0; i--) if (clock >= waits[i].at) waits.splice(i, 1)[0].done()
    for (const x of all) if (x.a.object.parent) x.a.update(dt, clock, G.camera.position)
    for (let i = 0; i < 30; i++) await null
  }
  for (let i = 0; i < 45; i++) await step() // everybody who was there has settled
  const walkers = [...out, ...mv, ...inn], take = (x) => only === undefined || walkers[only] === x
  if (only !== undefined) for (const x of walkers) if (walkers[only] !== x && x.there) { x.a.object.removeFromParent(); x.there = false }
  const start = clock, going = []
  for (const x of out) if (take(x)) going.push(drop(x))
  for (const x of mv) if (take(x)) { x.done = false; going.push(goTo(x, [[placeOf(x, x.to)]]).then(() => { x.done = true })) }
  for (const x of inn) if (take(x)) going.push(bring(x, leave.length > 0))
  let worst = 0, pair = '', longest = 0, held = '', took = 0, moments = []
  for (let i = 0; i < 30 * 45 && walkers.some((x) => !x.done); i++) {
    await step(); took = clock - start
    const here = all.filter((x) => x.there && x.a.object.parent)
    for (let m = 0; m < here.length; m++) for (let n = m + 1; n < here.length; n++) {
      const p = here[m], q = here[n]; if (!p.walking && !q.walking) continue
      const over = p.r + q.r - Math.hypot(p.a.object.position.x - q.a.object.position.x, p.a.object.position.z - q.a.object.position.z)
      if (over > worst) { worst = over; pair = p.id + '+' + q.id }
    }
    for (const x of here) {
      const at = x.a.object.position, gone = x.last ? Math.hypot(at.x - x.last[0], at.z - x.last[1]) : 1; x.last = [at.x, at.z]
      x.held = x.walking && clock - x.legs > 0.35 && gone < 0.2 * x.speed * dt ? x.held + dt : 0
      if (x.held > longest) { longest = x.held; held = x.id }
    }
    if (hold && hold.includes(Math.round(took * 30))) await window.__moment(Math.round(took * 30), all.filter((x) => x.a.object.parent).map((x) => x.a))
  }
  const stuck = walkers.filter((x) => !x.done && take(x)).map((x) => x.id)
  for (let i = 0; i < 20; i++) await step()
  for (const x of all) x.a.dispose()
  return { worst, pair, longest, held, took, stuck, walkers: walkers.length }
}
/** Painted points of an actor in the world: [x, y, z], sampled with the drawing's own alpha. */
window.__painted = async (a, id) => {
  const T = await import('/node_modules/three/build/three.core.js'), base = id === 'tanuki' ? '/art/' : '/art/cast/', data = await (await fetch(base + id + '.json')).json()
  const alpha = await Promise.all(data.atlases.map(async (q) => { const im = new Image(); im.src = base + q.file; await im.decode(); const c = new OffscreenCanvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0); return { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data } }))
  const o = a.object; o.updateMatrixWorld(true); const v = new T.Vector3(), out = [], seen = new Set()
  o.traverse((m) => {
    if (!m.isMesh || !m.visible || !data.layers[m.name] || !m.geometry.index || seen.has(m.name)) return; seen.add(m.name)
    const cell = data.layers[m.name][0], pos = m.geometry.attributes.position, uv = m.geometry.attributes.uv, ix = m.geometry.index, end = Math.min(ix.count, m.geometry.drawRange.count)
    for (let t = 0; t < end; t += 3) for (const [wa, wb] of [[1 / 3, 1 / 3], [0.8, 0.1], [0.1, 0.8], [0.1, 0.1], [0.5, 0.5], [0.5, 0], [0, 0.5], [1, 0], [0, 1], [0, 0]]) {
      const w = [wa, wb, 1 - wa - wb], n = [0, 1, 2].map((k) => ix.getX(t + k)); let U = 0, V = 0, x = 0, y = 0, z = 0
      n.forEach((i, k) => { U += uv.getX(i) * w[k]; V += uv.getY(i) * w[k]; x += pos.getX(i) * w[k]; y += pos.getY(i) * w[k]; z += pos.getZ(i) * w[k] })
      const s = alpha[cell.a], px = Math.min(s.w - 1, Math.max(0, Math.floor(U * s.w))), py = Math.min(s.h - 1, Math.max(0, Math.floor((1 - V) * s.h)))
      if (s.d[(py * s.w + px) * 4 + 3] < 128) continue
      v.set(x, y, z).applyMatrix4(m.matrixWorld); out.push([v.x, v.y, v.z, m.name])
    }
  })
  return out
}
/** One guest at a spot of the place one is in: the bench, or the ground. */
window.__still = async ([id, spot, sits]) => {
  const { loadActor } = await import('/src/game/cast/index.ts'), { frames } = await import('/src/engine/frame.ts'), T = await import('/node_modules/three/build/three.core.js')
  const G = window.__game, b = G.world.built.get(G.place), root = frames[b.id].group, a = await loadActor(id), o = a.object
  const s = b.stands[spot], ground = (x, z) => b.ground.height?.(x, z) ?? 0, y = s[1] + ground(s[0], s[2])
  o.userData.ground = ground; o.userData.seats = sits ? [s] : []; o.userData.solid = true; o.userData.reducedMotion = true
  root.add(o); o.position.set(s[0], y, s[2]); a.appear(0); for (let i = 0; i < 90; i++) a.update(1 / 30, 1 + i / 30, G.camera.position)
  const pts = await window.__painted(a, id); root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(); for (const p of pts) { const q = new T.Vector3(p[0], p[1], p[2]).applyMatrix4(inv); p[0] = q.x; p[1] = q.y; p[2] = q.z }
  o.removeFromParent()
  let out
  if (sits) { const over = pts.filter((p) => p[2] > 2.935 && p[2] < 3.2 && /^(leg|body|coat)/.test(p[3])); out = { low: Math.min(...over.map((p) => p[1])), n: over.length } }
  else {
    const low = pts.reduce((m, p) => (p[1] < m[1] ? p : m), [0, 1e9, 0]), meshes = []; root.traverseVisible((m) => { if (m.isMesh && !m.isSkinnedMesh && !m.material?.transparent && !b.rains.includes(m)) meshes.push(m) })
    const hit = new T.Raycaster(new T.Vector3(low[0], y + 0.6, low[2]) /* under the foot itself: a hill slopes */.applyMatrix4(root.matrixWorld), new T.Vector3(0, -1, 0), 0, 3).intersectObjects(meshes, false)[0]
    out = { gap: low[1] - (hit ? hit.point.applyMatrix4(inv).y : NaN) }
  }
  a.dispose(); return out
}`

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const g = await game({ width: 320, height: 200 }), p = await g.page({ night: 8 }); let bad = 0
  const fail = (ok) => { if (!ok) bad++; return ok ? 'ok  ' : 'FAIL' }
  await go(p, 'shop'); await p.evaluate(HARNESS); await p.evaluate(() => window.__game.hold(true))
  for (const [name, ...scene] of SCENES) {
    const r = await p.evaluate(([s]) => window.__crowd(s), [scene]); let alone = 0
    for (let i = 0; i < r.walkers; i++) alone = Math.max(alone, (await p.evaluate(([s, i]) => window.__crowd(s, i), [scene, i])).took)
    const extra = r.took - alone, ok = r.worst <= 0.05 && r.longest <= 1.5 && extra <= 1.5 && !r.stuck.length
    console.log(`${fail(ok)} ${name}: overlap ${(r.worst * 100).toFixed(1)} cm ${r.worst > 0.05 ? r.pair : ''}, held ${r.longest.toFixed(2)} s ${r.longest > 0.5 ? r.held : ''}, ${r.took.toFixed(1)} s (+${extra.toFixed(1)})${r.stuck.length ? ', never arrived: ' + r.stuck : ''}`)
  }
  for (const id of ['crane', 'student', 'inspector', 'clerk']) for (const spot of ['seat', 'bench']) {
    const r = await p.evaluate((a) => window.__still(a), [id, spot, true])
    console.log(`${fail(r.n > 0 && Math.abs(r.low - 0.515) <= 0.04)} sits ${id} on ${spot}: rests ${((r.low - 0.515) * 100).toFixed(1)} cm above the cushion`)
  }
  const floats = [] // the lantern ghost hovers on purpose
  const STAND = { shop: ['office', 'student', 'granny', 'child', 'kitsune', 'urashima', 'noppera', 'hitotsume', 'futakuchi', 'inspector', 'kasa', 'crane', 'yamabiko', 'zashiki', 'clerk', 'forgotten', 'tanuki', 'kappa'].map((id) => [id, 'counter']), hill: [['yamabiko', 'hut'], ['clerk', 'hut'], ['kasa', 'far'], ['forgotten', 'far']], street: [['yamabiko', 'far'], ['kasa', 'far']] }
  for (const [place, list] of Object.entries(STAND)) {
    await p.evaluate(() => window.__game.hold(false)); await go(p, place); await p.evaluate(HARNESS); await p.evaluate(() => window.__game.hold(true))
    for (const [id, spot] of list) { const r = await p.evaluate((a) => window.__still(a), [id, spot, false]); if (!(Math.abs(r.gap) <= 0.02)) floats.push(`${id} at ${place}.${spot} ${(r.gap * 100).toFixed(1)} cm`) }
  }
  console.log(`${fail(!floats.length)} standing: ${floats.length ? floats.join(', ') : 'everybody within 2 cm of the ground'}`)
  console.log(g.errors.length ? g.errors.slice(0, 4) : '', bad || g.errors.length ? `FAIL (${bad})` : 'PASS'); await g.close(); process.exit(bad || g.errors.length ? 1 : 0)
}
