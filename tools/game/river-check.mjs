// The stream under the moss bridge, checked in the game on both backends: no errors, it moves inside the water and not beside it,
// the pattern travels downstream (+x), at least three depths show from bank to middle, one draw, and the backends look alike.
//   node tools/game/river-check.mjs
// The browser is headless and silent. Speed is not measured here.
import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url'

const ROOT = resolve('.'), need = createRequire(ROOT + '/package.json'), from = (name) => import(pathToFileURL(need.resolve(name)).href)
const { createServer } = await import(pathToFileURL(resolve(ROOT, 'node_modules/vite/dist/node/index.js')).href)
const pw = await from('playwright'), chromium = pw.chromium ?? pw.default.chromium
const OUT = 'captures/tmp/river/check'; mkdirSync(OUT, { recursive: true })
const srv = await createServer({ root: ROOT, server: { port: 0, watch: null, hmr: false }, logLevel: 'error' }); await srv.listen()
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] })
const fails = [], check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); if (!ok) fails.push(what) }

// Looking down and across the stream from its near side: downstream is to the right of the picture.
const ACROSS = { x: 6.8, z: 2.3, yaw: 0, pitch: -46 }
const view = (p, v) => p.evaluate((v) => { const g = window.__game, r = Math.PI / 180; g.player.stand(v.x, v.z, v.yaw * r, v.pitch * r) }, v)
/** The canvas as RGB bytes, read in the page. */
const pixels = async (p) => {
  const png = (await p.screenshot()).toString('base64')
  const d = await p.evaluate(async (png) => { const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode(); const c = new OffscreenCanvas(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, img.width, img.height).data, out = []; let s = ''; for (let i = 0; i < d.length; i += 4) out.push(d[i], d[i + 1], d[i + 2]); for (let i = 0; i < out.length; i += 30000) s += String.fromCharCode(...out.slice(i, i + 30000)); return { w: img.width, h: img.height, b: btoa(s) } }, png)
  return { w: d.w, h: d.h, d: Buffer.from(d.b, 'base64') }
}
const lum = (q, i) => 0.3 * q.d[i * 3] + 0.55 * q.d[i * 3 + 1] + 0.15 * q.d[i * 3 + 2]

const bright = {}, OLD_DRAWS = 1 // the old flat sheet was one draw (brief)
try {
  for (const backend of ['webgpu', 'webgl2']) {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 600 } }), p = await ctx.newPage(), errors = []
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200))); p.on('pageerror', (e) => errors.push('CRASH ' + e.message))
    await p.goto(`http://localhost:${srv.httpServer.address().port}/?nolock&dpr=1&night=1${backend === 'webgl2' ? '&backend=webgl' : ''}`)
    await p.waitForFunction('window.__game?.modal || window.__failed', null, { timeout: 90000 })
    await p.getByRole('button', { name: 'New game' }).click(); await p.getByRole('button', { name: 'Begin' }).click({ timeout: 15000 }).catch(() => {})
    await p.waitForFunction('window.__game.playing && !window.__game.modal && !window.__game.busy', null, { timeout: 40000 })
    for (let still = 0, i = 0; still < 3 && i < 120; i++) { const k = await p.evaluate(() => window.__game.busy ? 'busy' : window.__game.wait?.k); const on = ['say', 'busy', 'fx', 'timer'].includes(k); still = on ? 0 : still + 1; if (k === 'say') await p.keyboard.press('Enter'); await p.waitForTimeout(200) }
    await p.addStyleTag({ content: 'body>*:not(canvas):not(:has(canvas)){opacity:0!important}' })
    await p.evaluate(async () => { window.__game.state.weather = 'clear'; await window.__game.go('bridge') }); await p.waitForTimeout(3000)
    const got = await p.evaluate(() => window.__game.info().backend); check(got === backend, `${backend}: runs on ${got}`)

    await view(p, ACROSS); await p.waitForTimeout(1500)
    // the water's own pixels: what differs between painting it black and painting it white
    const paint = async (hex) => { await p.evaluate((hex) => { const w = window.__game.world.built.get('bridge').live.water; window.__river ??= w.material; const m = window.__river.clone(); m.colorNode = null; m.color.set(hex); w.material = m }, hex); await p.waitForTimeout(700); return pixels(p) }
    const black = await paint('#000000'), flat = await paint('#ffffff')
    await p.evaluate(() => { window.__game.world.built.get('bridge').live.water.material = window.__river }); await p.waitForTimeout(600)
    const n = flat.w * flat.h, inside = new Uint8Array(n)
    let area = 0
    for (let i = 0; i < n; i++) if (lum(flat, i) - lum(black, i) > 60) { inside[i] = 1; area++ }
    check(area > n * 0.1, `${backend}: the water fills ${((area / n) * 100).toFixed(1)}% of the view`)
    // pixels well inside and well outside, so the moving shore does not count for either
    const grow = (mask, value, r) => { const out = new Uint8Array(n); for (let y = r; y < flat.h - r; y++) for (let x = r; x < flat.w - r; x++) { let all = 1; for (let dy = -r; dy <= r && all; dy += r) for (let dx = -r; dx <= r; dx += r) if (mask[(y + dy) * flat.w + x + dx] !== value) { all = 0; break } out[y * flat.w + x] = all } return out }
    const wet = grow(inside, 1, 6), dry = grow(inside, 0, 14)

    const shots = [], times = []
    for (let i = 0; i < 12; i++) { const t0 = Date.now(); times.push(t0); shots.push(await pixels(p)); await p.waitForTimeout(Math.max(0, 250 - (Date.now() - t0))) }
    let pair = null
    for (let i = 0; i < 12 && !pair; i++) for (let j = i + 1; j < 12; j++) if (Math.abs(times[j] - times[i] - 500) < 90) { pair = [i, j]; break }
    pair ??= [0, 1]
    const gap = (times[pair[1]] - times[pair[0]]) / 1000, a = shots[pair[0]], b = shots[pair[1]]
    const moved = (mask) => { let k = 0, all = 0; for (let i = 0; i < n; i++) if (mask[i]) { all++; if (Math.abs(lum(a, i) - lum(b, i)) > 10) k++ } return (k / Math.max(1, all)) * 100 }
    const min = moved(wet), mout = moved(dry)
    check(min > 3 && mout < min / 5, `${backend}: in ${gap.toFixed(2)} s ${min.toFixed(1)}% of the water changes, ${mout.toFixed(2)}% beside it`)

    // the difference between two pictures holds only what changed; a pattern that travels shows the next difference again, further on
    const shift = []
    for (let k = 0; k + 2 < shots.length; k++) {
      const dt = (times[k + 2] - times[k]) / 2000
      if (dt < 0.2 || dt > 0.32) continue
      const one = new Float32Array(n), two = new Float32Array(n)
      for (let i = 0; i < n; i++) if (wet[i]) { one[i] = lum(shots[k + 1], i) - lum(shots[k], i); two[i] = lum(shots[k + 2], i) - lum(shots[k + 1], i) }
      let best = -2, at = 0
      for (let s = -90; s <= 90; s += 3) {
        let ab = 0, aa = 0, bb = 0
        for (let y = 0; y < flat.h; y += 2) for (let x = 0; x < flat.w; x += 2) { const i = y * flat.w + x, j = i + s; if (x + s < 0 || x + s >= flat.w || !wet[i] || !wet[j]) continue; const u = one[i], v = two[j]; ab += u * v; aa += u * u; bb += v * v }
        const r = ab / Math.sqrt(aa * bb + 1e-6)
        if (r > best) { best = r; at = s }
      }
      shift.push({ px: at / dt, r: best })
    }
    shift.sort((x, y) => x.px - y.px); const mid = shift[shift.length >> 1]
    check(mid && mid.px > 10, `${backend}: the pattern travels ${mid ? mid.px.toFixed(0) : '?'} pixels a second downstream (${shift.length} triples, median; match ${mid ? mid.r.toFixed(2) : '?'}; all ${shift.map((q) => q.px.toFixed(0)).join(' ')})`)

    // depth: the middle value along the stream for each row across it, then how many clearly different colours there are
    const rows = []
    for (let y = 0; y < flat.h; y += 6) {
      const c = [[], [], []]
      for (let x = 0; x < flat.w; x++) { const i = y * flat.w + x; if (!wet[i]) continue; for (let k = 0; k < 3; k++) c[k].push(a.d[i * 3 + k]) }
      if (c[0].length > 150) rows.push(c.map((v) => v.sort((p, q) => p - q)[v.length >> 1]))
    }
    const kinds = []
    for (let i = 1; i < rows.length - 1; i++) { const r = rows[i]; if (Math.hypot(...r.map((v, k) => v - rows[i - 1][k])) < 9 && !kinds.some((q) => Math.hypot(...r.map((v, k) => v - q[k])) < 16)) kinds.push(r) }
    check(kinds.length >= 3, `${backend}: ${kinds.length} depths of colour (${kinds.map((k) => k.join('/')).join('  ')})`)

    let sum = 0, k = 0; for (let i = 0; i < n; i++) if (wet[i]) { sum += lum(a, i); k++ } bright[backend] = sum / k
    await p.screenshot({ path: `${OUT}/${backend}.png` })

    const calls = async (on) => { await p.evaluate((on) => { window.__game.world.built.get('bridge').live.water.layers[on ? 'enableAll' : 'disableAll']() }, on /* by layer: the game's culling sets .visible itself */); await p.waitForTimeout(600); return p.evaluate(() => window.__game.info().calls) }
    const without = await calls(false), withIt = await calls(true)
    check(withIt - without >= 1 && withIt - without <= OLD_DRAWS + 1, `${backend}: the stream is ${withIt - without} draws of ${withIt} (the old flat sheet: ${OLD_DRAWS}; at most 1 more)`)
    check(errors.length === 0, `${backend}: ${errors.length} errors ${errors.slice(0, 3).join(' | ')}`)
    await ctx.close()
  }
  const [u, l] = [bright.webgpu, bright.webgl2], off = (Math.abs(u - l) / Math.max(u, l)) * 100
  check(off <= 10, `brightness of the water: WebGPU ${u.toFixed(1)}, WebGL ${l.toFixed(1)}, ${off.toFixed(1)}% apart`)
} finally { await browser.close(); await srv.close() }
console.log(fails.length ? `\n${fails.length} FAIL` : '\nall PASS (speed: not measured, not alone)')
process.exit(fails.length ? 1 : 0)
