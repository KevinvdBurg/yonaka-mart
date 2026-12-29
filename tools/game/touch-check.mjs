// What the hands do touches what they do it to. Oden from the nearest and the farthest spot that offer it, on both sides of the counter, with real keys:
// how far from the broth the ladle dips, how long the glide takes, and whether the food is ever in the air by itself.
// node tools/game/touch-check.mjs [--size 960x600] [--only far-guest,near-clerk] [--pictures DIR] [--measure]     --measure: only say, never fail
import { game, shot, sheet } from '../play/lib.mjs'
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1] }, [width, height] = arg('--size', '960x600').split('x').map(Number), dir = arg('--pictures', ''), only = arg('--only', ''), measure = process.argv.includes('--measure')
/** Where one stands (x, z), and how far beside the pot one looks (radians). The far ones lie at the end of what offers it (reach 2.4). */
const SPOTS = { 'near-guest': [-1.3, -1.0, 0], 'far-guest': [-0.35, 0.45, 0.12], 'side-guest': [-3.1, -0.9, -0.1], 'near-clerk': [-1.3, -2.2, 0], 'far-clerk': [0.85, -2.5, 0.1] }
const EXTRA = { 'taken-place': { at: [0.3, -0.75, -0.15], guest: [-0.9, -0.8] }, 'e-twice': { at: SPOTS['far-guest'], twice: true }, 'one-press': { at: SPOTS['far-clerk'], single: true }, esc: { at: SPOTS['far-guest'], esc: true } }
const runs = [...Object.entries(SPOTS).map(([n, at]) => [n, { at, pick: n === 'side-guest' }]), ...Object.entries(EXTRA)].filter(([n]) => !only || only.split(',').includes(n))
const g = await game({ width, height }); let bad = 0
const say = (ok, t) => { console.log(ok || measure ? 'ok  ' : 'FAIL', t); if (!ok && !measure) bad++ }
async function one(name, { at: [x, z, off], guest, twice, single, esc, pick }) {
  const p = await g.page({ night: 2, skip: 'two', bare: false, single }), rest = (ms) => p.waitForTimeout(ms), files = [], pic = async (n) => { if (dir) { const f = `${dir}/w/${name}-${n}.jpg`; await shot(p, f); files.push([String(n), f]) } }
  await p.evaluate(async () => { if (window.__game.place !== 'shop') await window.__game.go('shop', [0.1, -2.45, Math.PI]) }); await rest(900)
  const start = await p.evaluate(async ([x, z, off, guest]) => {
    const G = window.__game, V = G.player.pos.constructor, { frames } = await import('/src/engine/frame.ts')
    const next = () => new Promise((f) => requestAnimationFrame(f))
    G.player.stand(x, z, 0, 0); for (let i = 0; i < 3; i++) await next()
    const c = G.camera.position, yaw = Math.atan2(c.x + 1.3, c.z + 1.6) + off, pitch = Math.atan2(1.02 - c.y, Math.hypot(c.x + 1.3, c.z + 1.6)); G.player.stand(x, z, yaw, pitch); for (let i = 0; i < 6; i++) await next()
    const log = (window.LOG = []), shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true }, T0 = performance.now(); window.T0 = T0
    const eye = new V(), v = new V(), spot = (o) => o.getWorldPosition(new V()), tick = () => {
      const r = { t: (performance.now() - T0) / 1000, pose: G.pose, cam: G.camera.position.toArray(), busy: G.busy }, cup = G.camera.getObjectByName('job cup'), foods = []; let B
      G.camera.traverse((o) => { if (o.name === 'job food' && shown(o)) foods.push(o); if (o.name === 'job bowl') B = o }); G.camera.getWorldPosition(eye).applyMatrix4(frames.shop.inv)
      // the line from the eye through the bottom of the ladle: where it meets the broth, that is where one sees it
      if (cup) { const w = spot(cup); v.copy(w).applyMatrix4(frames.shop.inv).sub(eye); const k = (0.993 - eye.y) / v.y; r.dip = v.y < 0 ? [eye.x + v.x * k, eye.z + v.z * k] : [99, 99]
        // how high over the broth it is, told at the distance of the pot
        const pot = new V(-1.3, 0.993, -1.6).applyMatrix4(frames.shop.group.matrix), q = G.camera.getWorldPosition(new V()), d = G.camera.getWorldDirection(new V()), near = cup.userData.near ?? w.clone().sub(q).dot(d) / pot.clone().sub(q).dot(d); r.high = q.y + (w.y - q.y) / near - pot.y
        if (foods[0]) { const a = spot(foods[0]); r.food = [a.distanceTo(w), a.distanceTo(spot(B))] } }
      log.push(r); requestAnimationFrame(tick) }
    tick(); return { focus: G.focus, prompt: document.querySelector('.prompt')?.textContent, pose: G.pose, hots: G.hots().map((h) => h[0]).includes('oden') }
  }, [x, z, off, guest])
  if (guest) await p.evaluate(async ([gx, gz]) => { const { frames } = await import('/src/engine/frame.ts'), G = window.__game, id = G.actors()[0]?.[0]; window.GUEST = [gx, gz]
    // whoever is in the shop is put where you would stand, picture after picture
    const all = G.actors().map(([, x, , z]) => [x, z]), who = []; let s = G.camera; while (s.parent) s = s.parent; s.traverse((o) => { if (all.some(([x, z]) => Math.abs(o.position.x - x) < 1e-6 && Math.abs(o.position.z - z) < 1e-6) && o !== G.camera) who.push(o) })
    const keep = () => { who[0]?.position.set(gx, 0, gz); requestAnimationFrame(keep) }; keep(); void frames; return [id, who.length] }, guest)
  await pic(1); const key = async (ms) => { await p.keyboard.down('e'); await rest(ms); await p.keyboard.up('e') }, now = () => p.evaluate(() => (performance.now() - T0) / 1000)
  const t0 = await now(); await key(40); if (twice) { await rest(120); await key(60) }
  if (esc) { await rest(250); await p.keyboard.press('Escape'); await rest(900); const e = await p.evaluate(() => ({ busy: window.__game.busy, modal: window.__game.modal, bag: window.__game.state.bag.filter((b) => b.startsWith('oden')), pose: window.__game.pose })); say(!e.busy && !e.modal && !e.bag.length, `${name}: left in the glide, nothing stays behind ${JSON.stringify(e)}`); await p.context().close(); return }
  await rest(1000)
  if (pick) { await p.keyboard.press('ArrowLeft'); await rest(500) } // the last one: kombu
  await pic(2); await p.keyboard.down('e'); const down = await now(); await rest(1000); await pic(3); await rest(450); await p.keyboard.up('e'); await rest(330); await pic(4); await rest(900); await pic(5); await rest(1100); await pic(6)
  await p.waitForFunction(() => !window.__game.busy, null, { timeout: 9000 }).catch(() => {}); await rest(1100)
  const { log, bag, solid } = await p.evaluate(() => ({ log: window.LOG, bag: window.__game.state.bag.filter((b) => b.startsWith('oden')), solid: window.__game.player.ground.solid }))
  const work = log.filter((r) => r.t > t0 && r.busy), dip = work.filter((r) => r.dip && r.t > down && r.t < down + 1.45), last = work.at(-1)?.pose ?? [0, 0, 0, 0], end = work.at(-1)?.cam ?? [0, 0, 0], home = log.at(-1)
  const outside = ([dx, dz]) => Math.max(Math.abs(dx + 1.3) - 0.33, Math.abs(dz + 1.6) - 0.19, 0), miss = Math.min(...dip.map((r) => outside(r.dip))), sunk = Math.min(9, ...dip.map((r) => r.high)), deep = dip.length ? dip.reduce((a, b) => (outside(b.dip) <= outside(a.dip) ? b : a)) : null
  const still = work.findIndex((r) => Math.hypot(r.cam[0] - end[0], r.cam[2] - end[2]) < 0.015 && Math.abs(Math.sin((r.pose[2] - last[2]) / 2)) < 0.02 && Math.abs(r.pose[3] - last[3]) < 0.035), glide = still < 0 ? 9 : work[still].t - work[0].t
  const alone = Math.max(0, ...work.filter((r) => r.food).map((r) => Math.min(...r.food))), through = work.some((r) => solid.some((b) => r.pose[0] > b[0] && r.pose[0] < b[2] && r.pose[1] > b[1] && r.pose[1] < b[3])), low = Math.min(...work.map((r) => r.cam[1])), close = guest ? Math.min(...work.map((r) => Math.hypot(r.cam[0] - guest[0], r.cam[2] - guest[1]))) : 9, back = Math.hypot(home.cam[0] - log[0].cam[0], home.cam[2] - log[0].cam[2]) + Math.abs(Math.sin((home.pose[2] - log[0].pose[2]) / 2)) + Math.abs(home.pose[3] - log[0].pose[3])
  say(start.focus === 'oden', `${name}: offered (${start.focus} "${start.prompt}")`)
  say(miss <= 0.02, `${name}: the ladle dips ${miss === Infinity ? '?' : (miss * 100).toFixed(1)} cm outside the broth as drawn (bar 2); it lies at ${deep?.dip.map((n) => n.toFixed(2))} from ${last.map((n) => n.toFixed(2))}`)
  say(sunk < -0.01 && sunk > -0.12, `${name}: its bottom goes ${(-sunk * 100).toFixed(1)} cm under the surface`)
  say(glide <= 0.8, `${name}: there in ${glide.toFixed(2)} s (bar 0.80)`); say(!through && low > 1.3, `${name}: the feet stay out of the counter, the eyes over it (lowest ${low.toFixed(2)} m)`); say(back < 0.05, `${name}: afterwards you stand and look as before (off by ${back.toFixed(3)})`); if (guest) say(close > 0.4, `${name}: ${(close * 100).toFixed(0)} cm past the guest`)
  say(alone <= 0.09, `${name}: the food is at most ${(alone * 100).toFixed(1)} cm from ladle or bowl (bar 9)`); say(bag.length === 1, `${name}: one bowl, ${bag}`)
  if (dir) sheet(files, `${dir}/${name}-${width}.jpg`, { cols: 3, width: Math.min(640, width) }); await p.context().close()
}
try {
  const todo = [...runs]; await Promise.all([0, 1, 2].map(async () => { while (todo.length) { const [n, o] = todo.shift(); await one(n, o).catch((e) => { bad++; console.log('FAIL', n, e.message.split('\n')[0]) }) } }))
  say(!g.errors.length, `${g.errors.length} errors ${g.errors.slice(0, 2)}`)
} finally { await g.close() }
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0)
