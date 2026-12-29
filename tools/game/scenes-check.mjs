// The scenes of the jukebox, the big aquarium and the kotatsu (src/game/scenes). Each starts from a real key press, ends by itself and leaves
// the picture as it was; walking out half way leaves nothing behind. Every row has its own page, all side by side, so it takes about a minute.
// node tools/game/scenes-check.mjs [webgpu|webgl]   (without a word: both, one after the other)
import { execFileSync } from 'node:child_process'; import { mkdirSync, unlinkSync } from 'node:fs'
import { game, quiet, stand, ROOT } from '../play/lib.mjs'; import { pass } from './clock.mjs'
const DIR = ROOT + '/captures/tmp/scenes-check'; mkdirSync(DIR, { recursive: true })
const kinds = process.argv[2] ? [process.argv[2]] : ['webgpu', 'webgl'], rows = []; const row = (ok, text) => { rows.push(ok); console.log(ok ? 'ok  ' : 'FAIL', text) }
const SPOT = { jukebox: [-2.45, -2.2, 90, -22], aquarium: [2.6, -2.2, -97, -26], kotatsu: [1.7, 2.35, -90, -40] }
const LINE = { jukebox: 'Nobody chose that song. Everybody knew it.', aquarium: 'For a while the shop is under water. Nobody minds.', kotatsu: 'You only meant to sit for a minute.' }
const gray = (file) => execFileSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 26 })
const differ = (a, b) => { const p = gray(a), q = gray(b); let n = 0, most = 0; for (let i = 0; i < p.length; i++) { const d = Math.abs(p[i] - q[i]); n += d; if (d > most) most = d } return { mean: n / p.length, most } }
for (const kind of kinds) {
  const g = await game({ width: 640, height: 400 })
  /** The page of lib.mjs, on the other renderer if asked: its address gets one word more. */
  const load = async (calm = false) => { const p = await g.page({ night: 3 }); if (kind === 'webgpu' && !calm) return p; if (calm) await p.emulateMedia({ reducedMotion: 'reduce' }); await p.goto(p.url() + (kind === 'webgl' ? '&backend=webgl' : '')); await p.waitForFunction('window.__game?.modal', null, { timeout: 180000 }); await p.getByRole('button', { name: 'New game' }).click(); for (let i = 0; i < 120 && !(await p.evaluate(() => window.__game.playing && !window.__game.modal && !window.__game.busy)); i++) { await p.getByRole('button', { name: /Begin again|Begin/ }).first().click({ timeout: 300 }).catch(() => {}); await p.waitForTimeout(250) } await quiet(p); await p.addStyleTag({ content: 'body>*:not(canvas):not(:has(canvas)){opacity:0!important}' }); return p }
  /** One page loads at a time; once open they run side by side. All at once they kept each other from starting. */
  let line = Promise.resolve(); const inTurn = (f) => { const mine = line.then(f); line = mine.catch(() => {}); return mine }, open = (calm) => inTurn(() => load(calm))
  /** From here on every frame is looked at: when the scene ran, by the clock and in the game's own time, and the most that was drawn meanwhile. */
  const watch = (p, id) => p.evaluate((id) => {
    const w = window.__watch = { began: null, over: null, own: 0, calls: 0 }; let last = performance.now(), s = 0
    const step = () => { const G = window.__game, t = performance.now(), on = G.scenes.running[id]; s += Math.min(0.1, (t - last) / 1000); last = t; w.now = s
      if (on) { w.began ??= [t / 1000, s]; let n = 0; G.scenes.object.traverseVisible((x) => { if (x.isMesh) n++ }); w.own = Math.max(w.own, n); w.calls = Math.max(w.calls, G.info().calls) } else if (w.began) { w.over = [t / 1000, s]; return }
      requestAnimationFrame(step) }
    requestAnimationFrame(step)
  }, id)
  const watched = (p) => p.evaluate(() => window.__watch)
  const enter = async (p, guests) => {
    await p.evaluate(async (guests) => { const G = window.__game, s = G.state; for (const w of ['jukebox', 'aquarium', 'kotatsu']) if (!s.owned.includes(w)) s.owned.push(w); s.people.splice(0, 99, ...guests.map(([who, spot]) => ({ who, spot }))); await G.go('shop') }, guests); await pass(p, 1.5)
  }
  const place = async (p, id) => { const [x, z, yaw, pitch] = SPOT[id]; await stand(p, { x, z }, yaw, pitch); await pass(p, 0.3) }
  const running = (p) => p.evaluate(() => window.__game.scenes.running)
  /** A frozen picture. The player breathes, 4 mm up and down, which moves every edge in it: for this one moment the eyes are held at 1.55 m. */
  const still = async (p, id, file) => {
    await place(p, id); const [x, z, yaw, pitch] = SPOT[id], r = Math.PI / 180
    await p.evaluate(async (a) => { const G = window.__game; G.player.update = () => { G.camera.position.set(a[0], 1.55, a[1]); G.camera.rotation.set(a[3], a[2], 0, 'YXZ') }; for (let i = 0; i < 6; i++) await new Promise((f) => requestAnimationFrame(f)); G.hold(true) }, [x, z, yaw * r, pitch * r]); await pass(p, 0.15)
    await p.screenshot({ path: file }); await p.evaluate(() => { delete window.__game.player.update; window.__game.hold(false) })
  }
  const count = (p) => p.evaluate(() => { let o = window.__game.camera; while (o.parent) o = o.parent; let all = 0, seen = 0, dances = 0; const shop = o.children.find((c) => c.children.some((k) => k.name === 'scenes')); shop.traverse((x) => { if (x.name !== '' || x.isMesh) all++; if (x.userData.dance) dances++ }); shop.traverseVisible((x) => { if (x.isMesh) seen++ }); return { all, seen, dances } })
  const jobs = Object.keys(SPOT).map((id) => async () => {
    const p = await open(); await enter(p, []); await pass(p, 4.5) /* the light of the evening settles */; const back = await p.evaluate(() => window.__game.info().backend)
    const calm = `${DIR}/${kind}-${id}-calm.png`, before = `${DIR}/${kind}-${id}-before.png`, after = `${DIR}/${kind}-${id}-after.png`
    await still(p, id, calm); await pass(p, 1); await still(p, id, before); const calls = await p.evaluate(() => window.__game.info().calls)
    const focus = await p.evaluate(() => window.__game.focus); await watch(p, id); await p.keyboard.press('e'); await pass(p, 0.4); const on = await running(p); row(focus === 'scene:' + id && on[id], `${back} ${id}: the key starts it (${focus})`)
    const wait = await p.evaluate(() => window.__game.wait?.k), from = await p.evaluate(() => window.__game.pose); let shone = 0, line = false; await pass(p, 0.5)
    for (let w; !(w = await watched(p)).over && w.now < 32;) { if (id !== 'kotatsu' && !shone++) { await p.keyboard.down('d'); await pass(p, 0.35); await p.keyboard.up('d') } await pass(p, 0.25) }
    const { began, over, own: own2, calls: most } = await watched(p)
    if (id !== 'kotatsu') { const to = await p.evaluate(() => window.__game.pose); row(Math.hypot(to[0] - from[0], to[1] - from[1]) > 0.02 && wait === (await p.evaluate(() => window.__game.wait?.k)), `${back} ${id}: one walks meanwhile, and the story waits as before (${wait})`) }
    row(own2 <= 6, `${back} ${id}: ${own2} draws of its own`)
    /* the song goes by the sound, which keeps to the clock; the other two go by the game's own time */ const by = id === 'jukebox' ? 0 : 1, took = began && over ? over[by] - began[by] : Infinity; row(took >= 8 && took <= 25.5 && !(await running(p))[id], `${back} ${id}: over by itself after ${took.toFixed(1)} s, ${calls} draws before, at most ${most}`)
    line = await p.evaluate((t) => document.body.textContent.includes(t), LINE[id]); row(line && (await p.evaluate((i) => window.__game.state.facts['scene_' + i] === true, id)), `${back} ${id}: the line, once`)
    if (id === 'kotatsu') { row((await running(p)).cat !== null, `${back} kotatsu: the cat stays`); await p.keyboard.down('w'); await pass(p, 0.25); await p.keyboard.up('w'); row(await p.evaluate(() => !window.__game.player.seat), `${back} kotatsu: a step and one stands`); await p.evaluate(() => { window.__game.scenes.reset() }) }
    await pass(p, 1); await still(p, id, after); const own = differ(calm, before), d = differ(before, after)
    row(d.mean < 1, `${back} ${id}: the picture is as it was: ${d.mean.toFixed(3)} grey levels on average (by itself, without a scene, ${own.mean.toFixed(3)})`)
    // once more: it can be asked for again, and the line stays away
    await place(p, id); await p.keyboard.press('e'); await pass(p, 0.7); row((await running(p))[id], `${back} ${id}: it can be asked for again`)
    if (d.mean < 1) for (const f of [calm, before, after]) unlinkSync(f); else console.log('     pictures kept:', before, after); await p.context().close()
  })
  jobs.push(async () => { // out in the middle and back in, twice, with guests who dance
    const p = await open(); await enter(p, [['student', 'counter'], ['singer', 'stand2'], ['kappa', 'far']]); await pass(p, 1.5); const first = await count(p)
    for (let i = 0; i < 2; i++) {
      for (const id of Object.keys(SPOT)) { await place(p, id); await p.keyboard.press('e'); await pass(p, 0.5) }
      const on = await running(p); if (i === 0) row(on.jukebox && on.aquarium && on.kotatsu && on.dancing === 3, `${kind}: all three at once, ${on.dancing} dance`)
      await pass(p, 5.2); await p.evaluate(() => window.__game.go('street')); await pass(p, 1.8); const out = await running(p); if (i === 0) row(!out.jukebox && !out.aquarium && !out.kotatsu && !out.cat && !out.dancing, `${kind}: outside, all of it is over`)
      await enter(p, [['student', 'counter'], ['singer', 'stand2'], ['kappa', 'far']]); await pass(p, 1.5)
    }
    const last = await count(p); row(first.all === last.all && last.dances === 0 && last.seen === first.seen, `${kind}: back inside nothing is left or doubled: ${first.all} > ${last.all} things, ${first.seen} > ${last.seen} drawn, ${last.dances} still dancing`)
    await p.context().close()
  })
  if (kind === 'webgpu') jobs.push(async () => { // in the hour after two, with a real guest who waits: they dance, one can talk to them, and two o'clock itself ends a song
    const p = await inTurn(() => g.page({ night: 2, skip: 'two', talk: false })); await p.evaluate(() => window.__game.state.owned.push('jukebox')); for (let i = 0, k; i < 160 && k !== 'talk'; i++) { k = await p.evaluate(() => (window.__game.busy ? 'busy' : window.__game.wait?.k)); if (k === 'say') await p.keyboard.press('Enter'); await pass(p, 0.2) }
    await p.evaluate(() => { window.__game.state.fx = ''; window.__game.scenes.reset() }); await place(p, 'jukebox');
    await place(p, 'jukebox'); await p.keyboard.press('e'); await pass(p, 1.5); const again = (await running(p)).jukebox; await p.evaluate(() => { window.__game.state.fx = 'two' }); await pass(p, 1.7); row(again && !(await running(p)).jukebox, `${kind}: two o'clock ends a song`)
    await p.evaluate(() => window.__game.scenes.reset());
    await place(p, 'jukebox'); await p.keyboard.press('e'); await pass(p, 6); const on = await running(p); await p.evaluate(() => { // in front of whoever waits, wherever the story has them tonight: at the counter or on the bench
      const G = window.__game, a = G.actors().find((x) => x[0] === G.wait.who), x = a[1], z = a[3], d = Math.hypot(x, z) || 1, px = x - x / d * 1.2, pz = z - z / d * 1.2; G.player.stand(px, pz, Math.atan2(px - x, pz - z), -0.2) }); await pass(p, 0.4); await p.keyboard.press('e'); await pass(p, 0.4)
    row(on.jukebox && on.dancing >= 1 && (await p.evaluate(() => window.__game.wait?.k)) === 'say', `${kind} after two: ${on.dancing} dance, and the one who waits talks`)
    await p.context().close()
  })
  if (kind === 'webgpu') jobs.push(async () => { // reduced motion: the light only comes and goes, guests nod at most
    const p = await open(true); await enter(p, [['student', 'counter'], ['child', 'party1']]); for (const id of ['jukebox', 'aquarium']) { await place(p, id); await p.keyboard.press('e'); await pass(p, 0.3) }
    const seen = []; for (let i = 0; i < 16; i++) { await pass(p, 0.37); seen.push(await p.evaluate(() => { let o = window.__game.camera; while (o.parent) o = o.parent; const d = []; o.traverse((x) => { if (x.userData.dance) d.push({ ...x.userData.dance }) }); return { ...window.__game.scenes.running, d } })) }
    const late = seen.slice(3), all = late.flatMap((s) => s.d); row(late.every((s) => s.fish === 0 && s.clock === late[0].clock && s.aquarium) && all.length > 0 && all.every((d) => !d.lean && !d.lift && !d.tilt && !d.crouch) && all.some((d) => d.nod > 0.01), `${kind} reduced motion: no fish, the light stands still, ${all.length} times nothing but a nod`)
    await p.context().close()
  })
  const done = await Promise.allSettled(jobs.map((f) => f())); for (const r of done) if (r.reason) row(false, `${kind}: ${String(r.reason).slice(0, 200)}`)
  const errors = [...new Set(g.errors)]; row(!errors.length, `${kind}: no errors ${errors.slice(0, 3).join(' | ')}`); await g.close()
}
console.log(rows.every(Boolean) ? 'PASS' : 'FAIL ' + rows.filter((x) => !x).length, `(${rows.length} rows)`); process.exit(rows.every(Boolean) ? 0 : 1)
