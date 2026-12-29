// The hole in the passage wall is open only while the inside of the tower is drawn behind it, and then from every spot that can see it.
// Real game, model files of the tower arriving slowly. node tools/game/opening-check.mjs [--shots dir]     (about 40 seconds)
import { createServer } from 'vite'; import { chromium } from 'playwright'; import { mkdirSync } from 'node:fs'
const at = process.argv.indexOf('--shots'), dir = at < 0 ? null : process.argv[at + 1]; if (dir) mkdirSync(dir, { recursive: true })
const srv = await createServer({ server: { port: 0, watch: null }, logLevel: 'error' }); await srv.listen()
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] }), p = await b.newPage({ viewport: { width: 960, height: 600 } })
await p.addInitScript(() => performance.setResourceTimingBufferSize(4000)) // the browser stops listing files after 250
const crashes = [], problems = new Set(), ALL = ['garden', 'lost', 'tea', 'workshop', 'weaving', 'post', 'lookout'], rest = (ms) => p.waitForTimeout(ms); let files = 0, frames = 0
p.on('pageerror', (e) => crashes.push(e.message))
await p.route(/game_tower[a-z_]*\.glb/, async (r) => { await new Promise((ok) => setTimeout(ok, 1200)); await r.continue(); files++ })
try {
  await p.goto(`http://localhost:${srv.httpServer.address().port}/?nolock&dpr=1&night=2`); await p.waitForFunction('window.__game?.modal || window.__failed', null, { timeout: 60000 })
  // every single frame from here on: never open without the inside, never open with no room
  await p.evaluate(async () => {
    const { openings } = await import('/src/game/places.ts'), { frames } = await import('/src/engine/frame.ts'), g = window.__game, seen = (window.__seen = { n: 0, bad: {} }); let row = 0
    window.__now = () => { const t = g.world.built.get('tower'), entry = t?.root.getObjectByName('entry'); return { open: openings.tower.value > 0.5, drawn: !!t && frames.tower.group.visible && !!entry?.visible } }
    const look = () => { const s = window.__now(), now = g.world.built.get('tower')?.rooms?.open, none = !g.state?.rooms.length; seen.n++; row = s.open && none ? row + 1 : 0
      for (const [k, v] of Object.entries({ 'open with nothing behind it': s.open && !s.drawn, 'open although no room is there': s.open && !(now ?? g.state?.rooms ?? []).length, 'still open after the last room was taken away': row > 6 /* this check takes rooms away in the middle of a frame; the wall may follow a few frames later */ })) if (v) seen.bad[k] = (seen.bad[k] ?? 0) + 1; requestAnimationFrame(look) }; look()
  })
  await p.getByRole('button', { name: 'New game' }).click(); await p.getByRole('button', { name: 'Begin' }).click(); await p.waitForFunction('window.__game.playing', null, { timeout: 30000 })
  const before = files
  /** x, z, yaw. The first three on the landing and the stairs (shop coordinates), the last two in the bedroom, through its door. */
  const spots = { landing: [0.5, -2.6, 1.95], 'landing, far corner': [0.5, -3.7, 2.36], 'top of the stairs': [1.0, -4.08, 2.2], 'bedroom, at the door': [0.1, 1.2, 3.14, 1], bedroom: [-0.6, 0.6, 3.77, 1] }
  const stand = (rooms, [x, z, yaw, room], go) => p.evaluate(async ([rooms, x, z, yaw, room, go]) => {
    const g = window.__game, P = g.player; g.state.people = []; g.state.rooms = rooms; if (go || g.place !== (room ? 'room' : 'shop')) await g.go(room ? 'room' : 'shop', room ? [x, z, yaw] : [4, -2.6, 0])
    P.stand(x, z, yaw, 0); if (!room) P.level = P.y = 3.2
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))); const f = g.place === 'shop' && P.ground.more.some((m) => m.bounds.some((q) => -0.6 > q[0] && -0.6 < q[2] && -2.98 > q[1] && -2.98 < q[3]) && Math.abs((m.height?.(-0.6, -2.98) ?? 0) - 3.2) < 0.01)
    return { ...window.__now(), floor: g.place === 'shop' ? f : null }
  }, [rooms, x, z, yaw, room, go])
  const expect = (what, s, want) => { if (s.open !== want) problems.add(`${what}: the wall is ${s.open ? 'open' : 'closed'}`); if (want && !s.drawn) problems.add(`${what}: the inside is not drawn`); if (s.floor !== null && s.floor !== want) problems.add(`${what}: ${s.floor ? 'a floor' : 'no floor'} behind the wall`) }
  // while the files are still coming
  expect('still loading, no rooms', await stand([], spots.landing, true), false); for (let i = 0; i < 6; i++) { await rest(400); expect('still loading, no rooms', await stand([], spots.landing), false) }
  const during = files; expect('still loading, last room asked for', await stand(['lookout'], spots.landing, true), true) // it waits for that file, and is right when it is there
  await p.waitForFunction(() => performance.getEntriesByType('resource').filter((r) => /game_tower\w*\.glb/.test(r.name)).length >= 8, null, { timeout: 40000 }); await rest(2500)
  for (const [name, rooms] of [['none', []], ['one', ['garden']], ['all', ALL]]) { let first = true
    for (const [spot, v] of Object.entries(spots)) { const s = await stand(rooms, v, first); first = false; expect(`rooms ${name}, ${spot}`, s, rooms.length > 0); if (dir) { await rest(500); await p.screenshot({ path: `${dir}/opening-${name}-${spot.replace(/\W+/g, '-')}.png` }) } } }
  // asked twice at once: the last one counts, whichever is ready first
  for (const [a, z] of [[ALL, []], [[], ALL], [['garden'], []]]) { await stand(z, spots.landing); const s = await p.evaluate(async ([a, z]) => { const w = window.__game.world; await Promise.all([w.tower(a), w.tower(z)]); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))); return { ...window.__now(), floor: null } }, [a, z]); expect(`asked for ${a.length} and then ${z.length}`, s, z.length > 0) }
  const seen = await p.evaluate('window.__seen'); frames = seen.n; for (const [k, n] of Object.entries(seen.bad)) problems.add(`${n} of ${frames} frames: ${k}`)
  if (before >= 8 || during >= 8) problems.add('the tower was there too soon: slow loading was not tested')
  if (frames < 300) problems.add('too few frames looked at')
} catch (e) { problems.add('stopped: ' + e.message.split('\n')[0]) }
for (const c of crashes) problems.add('CRASH ' + c)
for (const x of problems) console.log('  ' + x)
await b.close(); await srv.close(); console.log(`${frames} frames, ${files} slow files, ${problems.size} problems`); console.log(problems.size ? 'FAIL' : 'PASS'); process.exit(problems.size ? 1 : 0)
