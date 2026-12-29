// The thing under the dot is the thing you take. Every loose thing in the shop, aimed at its middle from three spots a person can stand at;
// and nothing that stands wholly behind a post, a wall or a counter is offered. Real game, no keys. node tools/game/aim-check.mjs [--shots dir]
import { floors, game, shot } from '../play/lib.mjs'
const at = process.argv.indexOf('--shots'), dir = at < 0 ? null : process.argv[at + 1]
const g = await game({ width: 960, height: 600 }), p = await g.page({ night: 4, bare: !dir }), t0 = Date.now()
await p.evaluate(async () => { const G = window.__game, s = G.state; await G.go('shop'); s.phase = 'evening'; s.bag.splice(0); s.bare = true }); await p.waitForTimeout(2500)
const spots = (await floors(p, 0.5)).filter((s) => !s.way)
const out = await p.evaluate(async (spots) => {
  const G = window.__game; G.everything(true) /* what is out of view is put out: here it all has to be hit */; await new Promise((f) => setTimeout(f, 100)); const THREE = await import('/node_modules/.vite/deps/three_webgpu.js').catch(() => import('/node_modules/three/build/three.webgpu.js'))
  let top = G.camera; while (top.parent) top = top.parent
  const things = G.things().filter((h) => h.id.startsWith('take:')), loose = things[0].thing.parent, shop = loose.parent, all = new Map(things.map((h) => [h.thing, h.id])), eye = new THREE.Vector3(), ray = new THREE.Raycaster(), v = new THREE.Vector3()
  const solid = [], own = (o) => { for (; o; o = o.parent) if (all.has(o)) return all.get(o); return null }
  shop.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.name === 'goods as one' || own(o)) return; for (let x = o; x; x = x.parent) if (!x.visible) return; const m = [o.material].flat()[0]; if (!m.transparent && m.depthWrite) solid.push(o) })
  /** What a line of sight meets first: a thing, something solid, or nothing before the spot itself. */
  const meets = (to, past = 0.02) => { ray.set(eye, v.copy(to).sub(eye).normalize()); ray.far = to.distanceTo(eye) + past
    const t = ray.intersectObjects(things.map((h) => h.thing), true)[0], w = ray.intersectObjects(solid, false)[0]
    return w && (!t || w.distance < t.distance - 0.004) && w.distance < to.distanceTo(eye) - 0.05 ? 'wall' : t ? own(t.object) : null }
  const frame = () => new Promise((f) => requestAnimationFrame(f))
  const look = async (s, to) => { G.player.stand(s.x, s.z, Math.atan2(-(to.x - s.x), -(to.z - s.z)), Math.atan2(to.y - G.camera.position.y, Math.hypot(to.x - s.x, to.z - s.z))); await frame(); await frame(); return G.focus }
  const r = { things: things.length, aims: 0, wrong: [], few: [], over: [], through: [], hidden: 0, behind: 0, ms: 0 }
  await look(spots[0], things[0].at); const high = G.camera.position.y
  for (const h of things) {
    const near = spots.map((s) => ({ s, d: Math.hypot(s.x - h.at.x, s.z - h.at.z, high - h.at.y) })).filter((x) => x.d < h.reach - 0.02 && x.d > 0.55), good = []
    for (const x of near) { eye.set(x.s.x, high, x.s.z); const m = meets(h.at, 0.2); if (m === h.id || m === null) good.push({ ...x, turn: Math.atan2(x.s.x - h.at.x, x.s.z - h.at.z) }); else if (m === 'wall') { const box = new THREE.Box3().setFromObject(h.thing), c = []; for (const X of [0.1, 0.5, 0.9]) for (const Y of [0.1, 0.5, 0.95]) c.push(new THREE.Vector3(box.min.x + (box.max.x - box.min.x) * X, box.min.y + (box.max.y - box.min.y) * Y, h.at.z)); if (c.every((q) => meets(q) === 'wall')) { r.hidden++; if (await look(x.s, h.at) === h.id) r.through.push([h.id, x.s.x, x.s.z]) } } }
    // three of them: the nearest, the farthest, and the one most from the side
    good.sort((a, b) => a.d - b.d); const mid = good[0] && [...good].sort((a, b) => Math.abs(b.turn - good[0].turn) - Math.abs(a.turn - good[0].turn))[0], pick = [...new Set([good[0], good.at(-1), mid, good[good.length >> 1]].filter(Boolean))].slice(0, 3)
    if (pick.length < 3) r.few.push([h.id, pick.length])
    for (const x of pick) { r.aims++; const f = await look(x.s, h.at); if (f === h.id) continue
      // over the edge of another thing by a hair: then the dot lies on that one, and that one it has to be
      eye.copy(G.camera.position); if (f && meets(h.at, 0.2) === f) r.over.push([h.id, 'behind', f]); else r.wrong.push([h.id, f, x.s.x, x.s.z, +x.d.toFixed(2)]) }
  }
  // more of the same stands behind what lies in the cold cases: the dot on one of those means that kind too, or whatever thing is before it
  for (const h of things) if (h.more) for (const side of [-0.09, 0.09]) {
    const to = h.at.clone().add(new THREE.Vector3(h.at.x > 0 ? 0.165 : -0.12, 0, side)), s = spots.filter((s) => Math.abs(s.z - h.at.z) < 0.5).sort((a, b) => Math.abs(Math.abs(a.x - h.at.x) - 1.5) - Math.abs(Math.abs(b.x - h.at.x) - 1.5))[0]
    eye.set(s.x, high, s.z); const m = meets(to), f = await look(s, to); r.behind++; if (f !== (m && m !== 'wall' ? m : h.id)) r.wrong.push(['behind', h.id, f, s.x, s.z])
  }
  await look(spots[0], things[0].at); const n = 4000
  for (const h of things.slice(0, 8)) { G.player.stand(h.at.x > 0 ? h.at.x - 1 : h.at.x + 1, h.at.z, h.at.x > 0 ? -Math.PI / 2 : Math.PI / 2, -0.3); await frame(); const t = performance.now(); for (let i = 0; i < n / 8; i++) G.aim(); r.ms += performance.now() - t }
  r.ms /= n; return r
}, spots)
// the bench by the window: every part of it, from close up and from a step away, to rest on and when the story asks for it
const bench = (page, id) => page.evaluate(async (id) => { const G = window.__game, wrong = [], frame = () => new Promise((f) => requestAnimationFrame(f)); let n = 0
  for (const [part, x, y, z] of [['left', 2.15, 0.5, 3.15], ['middle', 3, 0.5, 3.15], ['right', 3.9, 0.55, 3.15], ['front edge left', 2.3, 0.38, 2.92], ['front edge', 3, 0.38, 2.92], ['front edge right', 3.7, 0.38, 2.92], ['front', 3, 0.2, 2.94], ['pillow', 2.24, 0.68, 3.3]]) for (const [how, X, Z] of [['close', x, 2.5], ['a step away', x, 1.95], ['from the side', x > 3 ? x - 1.1 : x + 1.1, 2.3]]) {
    G.player.stand(X, Z, Math.atan2(-(x - X), -(z - Z)), Math.atan2(y - G.camera.position.y, Math.hypot(x - X, z - Z))); for (let i = 0; i < 3; i++) await frame(); n++; if (G.focus !== id) wrong.push([part, how, G.focus]) } return { n, wrong } }, id)
// what the story waits for is put by hand: the desk upstairs (one may rest), then the seat itself, as the coworker asks on night 9
const wants = async (spot, text) => { await p.evaluate(([spot, text]) => Object.assign(window.__game.wait, { k: 'use', spot, text }), [spot, text]); await p.waitForTimeout(300) }
await wants('desk', 'Read the scroll on the desk'); const rests = await bench(p, 'rest'); await wants('seat', 'Sit down'); const asked = await bench(p, 'spot:seat')
// night 2: which handle is his? The dot lies on one umbrella, and the question is about all of them
await p.evaluate(async () => { window.__game.state.shown.push('umbrellas'); await window.__game.go('shop') }); await p.waitForTimeout(1500)
const stand = await p.evaluate(async () => { const G = window.__game, w = G.wait; for (const k of Object.keys(w)) delete w[k]; Object.assign(w, { k: 'ask', who: 'kappa', text: 'With the hook towards you, it is worn on the left.', opts: [{ i: 0, text: 'Worn on the right' }, { i: 1, text: 'Worn on the left, with a bite mark' }, { i: 2, text: 'It looks back' }] }); const h = G.hots().find((h) => h[0] === 'handles'); if (!h) return ['not asked']; const wrong = []
  for (const [x, z] of [[0.6, 2], [1.25, 1.75], [0.2, 2.4], [1.6, 1.9]]) { G.player.stand(x, z, Math.atan2(-(h[1] - x), -(h[3] - z)), Math.atan2(h[2] - G.camera.position.y, Math.hypot(h[1] - x, h[3] - z))); for (let i = 0; i < 3; i++) await new Promise((f) => requestAnimationFrame(f)); if (G.focus !== 'handles') wrong.push([x, z, G.focus].join(' ')) } return wrong })
console.log(`the handles, 4 spots: ${stand.length ? 'WRONG ' + stand.join(', ') : 'all answer'}`)
for (const [name, b] of [['rest', rests], ['spot:seat', asked]]) { console.log(`the bench, ${name}: ${b.n - b.wrong.length} of ${b.n} answer`); for (const w of b.wrong) console.log('  WRONG', w.join(', ')) }
if (dir) { const see = async (name, x, z, to) => { await p.evaluate(([x, z, to]) => window.__game.player.stand(x, z, Math.atan2(-(to[0] - x), -(to[2] - z)), Math.atan2(to[1] - 1.55, Math.hypot(to[0] - x, to[2] - z))), [x, z, to]); await p.waitForTimeout(700); await shot(p, `${dir}/${name}.png`) }
  const hs = await p.evaluate(() => window.__game.things().map((h) => [h.id, h.at.toArray()])); for (const [id, x, z] of [['take:pudding', 2.6, 0.5], ['take:gloves', 2, 0.2], ['take:peach_drink', -2.9, 0.3], ['take:umbrella_red', 0.3, 2]]) await see(id.slice(5), x, z, hs.find((h) => h[0] === id)[1]) }
console.log(`${out.things} things, ${out.aims} aims and ${out.behind} at the ones behind, ${spots.length} spots: ${out.aims + out.behind - out.wrong.length} right (${((1 - out.wrong.length / (out.aims + out.behind)) * 100).toFixed(1)}%)`); for (const w of out.wrong) console.log('  WRONG', w.join(' '))
for (const o of out.over) console.log('  the dot lay on what stands before it:', o.join(' ')); for (const f of out.few) console.log('  only', f[1], 'free spots for', f[0]); console.log(`wholly hidden: ${out.hidden} views, offered all the same: ${out.through.length}`); for (const t of out.through) console.log('  THROUGH', t.join(' ')); console.log(`one aim ${out.ms.toFixed(4)} ms; ${((Date.now() - t0) / 1000).toFixed(0)} s`)
for (const e of g.errors) console.log(e); await g.close(); const ok = !out.wrong.length && out.over.length < 3 && !rests.wrong.length && !asked.wrong.length && !stand.length && !out.through.length && out.aims >= out.things * 2.5 && !g.errors.some((e) => e.startsWith('CRASH')); console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1)
