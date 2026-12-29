// Shared by the tools that go over the game like a player.
// The game under test may be another copy: YONAKA_ROOT=/path/to/copy node tools/play/<tool>.mjs
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; import { dirname, resolve } from 'node:path'; import { pathToFileURL } from 'node:url'; import { execFileSync } from 'node:child_process'
export const ROOT = resolve(process.env.YONAKA_ROOT ?? '.')
const need = createRequire(ROOT + '/package.json')
const from = async (name) => import(pathToFileURL(need.resolve(name)).href)

/** Start the copy and a headless, silent browser. page() opens the game on a night; skip: 'two' (after two customers) or 'dawn'. */
export async function game({ width = 960, height = 600 } = {}) {
  process.chdir(ROOT)
  const vitePath = resolve(ROOT, 'node_modules/vite/dist/node/index.js'), { createServer } = await import(pathToFileURL(vitePath).href), pw = await from('playwright'), chromium = pw.chromium ?? pw.default.chromium
  const srv = await createServer({ root: ROOT, server: { port: 0, watch: null, hmr: false }, logLevel: 'error' }); await srv.listen()
  const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] }), errors = []
  const page = async ({ night = 1, skip = '', weather = '', talk = true, bare = true, single = false, atOnce = false } = {}) => {
    const ctx = await browser.newContext({ viewport: { width, height } }), p = await ctx.newPage()
    if (single) await p.addInitScript(() => localStorage.setItem('yonaka.settings', JSON.stringify({ textSpeed: 'instant', singlePress: true }))) // one press does a whole hand job
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200))); p.on('pageerror', (e) => errors.push('CRASH ' + e.message))
    await p.goto(`http://localhost:${srv.httpServer.address().port}/?nolock&dpr=1&night=${night}${skip ? '&skip=' + skip : ''}`)
    await p.waitForFunction('window.__game?.modal || window.__failed', null, { timeout: 90000 }); if (await p.evaluate('!!window.__failed')) throw new Error('the game did not start')
    await p.getByRole('button', { name: 'New game' }).click(); const begin = p.getByRole('button', { name: 'Begin' }); await begin.click({ timeout: 15000 }).catch(() => {})
    await p.waitForFunction(`window.__game.playing && !window.__game.modal && (${atOnce} || !window.__game.busy)`, null, { timeout: 40000 })
    if (talk) await quiet(p)
    if (weather) { await p.evaluate((w) => { window.__game.state.weather = w }, weather); await p.waitForTimeout(3000) }
    if (bare) await p.addStyleTag({ content: 'body>*:not(canvas):not(:has(canvas)){opacity:0!important}' }) // the picture without boxes and hints
    return p
  }
  return { page, errors, close: async () => { await browser.close(); await srv.close() } }
}
/** Click through what is being said, until nobody talks. The keys rightly do nothing before that. */
export async function quiet(p, most = 120) {
  for (let still = 0, i = 0; still < 3; i++) { if (i > most) throw new Error('the talking never ends'); const k = await p.evaluate(() => window.__game.busy ? 'busy' : window.__game.wait?.k); const on = ['say', 'busy', 'fx', 'timer'].includes(k); still = on ? 0 : still + 1; if (k === 'say') await p.keyboard.press('Enter'); await p.waitForTimeout(200) }
}
/** Time stands still (nothing moves, the last picture stays), or goes on. */
export const freeze = (p, on = true) => p.evaluate((v) => window.__game.hold(v), on)
/** Jump to a place. at = [x, z] in the coordinates of that place. */
export const go = async (p, place, at) => { await p.evaluate(async ([pl, a]) => { if (window.__game.place !== pl) await window.__game.go(pl, a ? [a[0], a[1], 0] : undefined) }, [place, at]); await p.waitForTimeout(900) }
/** Stand on a spot from floors() and look: yaw in degrees (0 = towards -z, 90 = towards -x), pitch in degrees (up is positive). Waits until it is drawn. */
export const stand = (p, s, yaw, pitch = 0) => p.evaluate(async ([s, yaw, pitch]) => {
  const g = window.__game, r = Math.PI / 180, wait = () => new Promise((f) => requestAnimationFrame(f)); g.player.stand(s.x, s.z, yaw * r, pitch * r)
  if (s.y !== undefined) { g.player.level = s.y; g.player.y = s.y } // floors lie over each other: say which one
  for (let i = 0; i < 4; i++) await wait()
}, [s, yaw, pitch])
/** What the player's eyes see now: place, spot, way, and what can be used. */
export const where = (p) => p.evaluate(() => { const g = window.__game, [x, z, yaw, pitch] = g.pose, d = 180 / Math.PI; return { place: g.place, x: +x.toFixed(2), z: +z.toFixed(2), eye: +g.camera.position.y.toFixed(2), yaw: Math.round(yaw * d), pitch: Math.round(pitch * d), night: g.state.night, phase: g.state.phase, weather: g.state.weather, hand: g.hand ?? null, focus: g.focus } })
/** Every spot of the place one is in, and of the ways out of it, that can be reached on foot: the game's own floors, boxes in the way and step height, filled from where one enters.
 *  Returns [{ x, z, y, edge, way }]; every = distance between the spots; edge = one more step this way is not possible. */
export const floors = (p, every = 2) => p.evaluate((every) => {
  const g = window.__game, gr = g.world.built.get(g.place).ground, R = 0.24, STEP = 0.62, d = 0.25, inside = (b, x, z, m = 0) => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m
  const all = [gr, ...(gr.more ?? [])], at = (x, z, level) => { let best = null, way = false; all.forEach((f, i) => { if (!f.bounds.some((b) => inside(b, x, z)) || f.solid.some((b) => inside(b, x, z, R))) return; const h = f.height?.(x, z) ?? 0; if (Math.abs(h - level) < STEP && (best === null || Math.abs(h - level) < Math.abs(best - level))) { best = h; way = i > 0 } }); return best === null ? null : { y: best, way } }
  const seen = new Map(), key = (i, j, y) => `${i},${j},${Math.round(y / 1.2)}`, [sx, sz] = gr.spawn, first = { i: 0, j: 0, y: gr.height?.(sx, sz) ?? 0, way: false }, todo = [first]; seen.set(key(0, 0, first.y), first)
  while (todo.length) { const a = todo.shift(); a.edge = []; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = a.i + di, j = a.j + dj, h = at(sx + i * d, sz + j * d, a.y); if (!h) { a.edge.push([di, dj]); continue } const k = key(i, j, h.y); if (!seen.has(k)) { const b = { i, j, ...h }; seen.set(k, b); todo.push(b) } } if (seen.size > 60000) break }
  const out = [], n = Math.round(every / d), spots = [...seen.values()].sort((a, b) => (a.edge.length ? 0 : 1) - (b.edge.length ? 0 : 1)) // edges first: from there one sees what is wrong
  for (const s of spots) { const x = sx + s.i * d, z = sz + s.j * d; if (out.every((o) => Math.hypot(o.x - x, o.z - z) >= every * 0.85 || Math.abs(o.y - s.y) > 1.2)) out.push({ x: +x.toFixed(2), z: +z.toFixed(2), y: +s.y.toFixed(2), edge: s.edge, way: s.way }) }
  return out
}, every)
export const shot = (p, file) => { mkdirSync(dirname(file), { recursive: true }); return p.screenshot({ path: file, ...(file.endsWith('.jpg') ? { type: 'jpeg', quality: 82 } : {}) }) }
/** One sheet of small pictures with their numbers. files: [[label, path], ...], at most cols x rows. */
export function sheet(files, out, { cols = 4, width = 480 } = {}) {
  mkdirSync(dirname(out), { recursive: true }); const n = files.length, h = Math.round(width * 0.625), rows = Math.ceil(n / cols), esc = (s) => String(s).replace(/[:'\\%,]/g, ' ')
  // the first number in the label, or the place on the sheet, stands in the corner: 3 x 5 blocks a digit, as not every ffmpeg can write
  const glyph = { 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717' }, u = Math.max(2, Math.round(width / 160))
  const mark = (l, i) => { const n = String(l).match(/\d+/)?.[0] ?? String(i + 1), out = [`drawbox=0:0:${(n.length * 4 + 1) * u}:${7 * u}:black@0.75:fill`]; [...n].forEach((c, k) => [...glyph[c]].forEach((row, y) => { for (let x = 0; x < 3; x++) if (+row & (4 >> x)) out.push(`drawbox=${(k * 4 + 1 + x) * u}:${(y + 1) * u}:${u}:${u}:white:fill`) })); return out.join(',') }
  const f = files.map(([l], i) => `[${i}]scale=${width}:${h}:force_original_aspect_ratio=decrease,pad=${width}:${h},${mark(l, i)}[v${i}]`).join(';') + ';' + files.map((_, i) => `[v${i}]`).join('') + (n > 1 ? `xstack=inputs=${n}:fill=black:layout=${files.map((_, i) => `${(i % cols) * width}_${Math.floor(i / cols) * h}`).join('|')}` : 'null') + '[o]'
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...files.flatMap(([, p]) => ['-i', p]), '-filter_complex', f, '-map', '[o]', '-frames:v', '1', '-q:v', '3', out]); return { rows, labels: files.map(([l]) => esc(l)) }
}
