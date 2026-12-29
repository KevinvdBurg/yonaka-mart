// Is the game smooth for somebody who PLAYS it? node tools/game/lag-check.mjs [--night 1] [--part story,walk,jobs] [--dpr 2] [--size 987x973] [--early] [--uncapped] [--backend webgl] [--out FILE.json]
// A large window at a high pixel density. Walks, turns, enters every place for the first time, meets customers, does hand jobs.
// Per frame: time since the last one, time spent in the game's own frame, programs made, bytes of pictures sent, draws, what was going on.
// --early: begins the moment the title allows it, while the rest is still being made ready. Without it: waits for that first.
// --uncapped: no 60 Hz limit, so the time of a frame is what the picture really costs. A 120 Hz screen leaves 8.3 ms.
// Times mean something only on a QUIET computer (it prints the load). Programs, bytes and draws count the same on a busy one.
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url'; import { loadavg } from 'node:os'
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] }, has = (k) => process.argv.includes('--' + k)
const ROOT = resolve(process.env.YONAKA_ROOT ?? '.'); process.chdir(ROOT)
const need = createRequire(ROOT + '/package.json'), load = (n) => import(pathToFileURL(need.resolve(n)).href), rest = (ms) => new Promise((r) => setTimeout(r, ms))
const { createServer } = await import(pathToFileURL(resolve(ROOT, 'node_modules/vite/dist/node/index.js')).href), pw = await load('playwright'), chromium = pw.chromium ?? pw.default.chromium
const NIGHT = arg('night', '1'), DPR = Number(arg('dpr', 2)), [W, H] = arg('size', '987x973').split('x').map(Number), PARTS = arg('part', 'story,walk,jobs').split(',')
const srv = await createServer({ root: ROOT, server: { port: 0, watch: null, hmr: false }, logLevel: 'error' }); await srv.listen()
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing', '--enable-precise-memory-info', ...(has('uncapped') ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [])] }), errors = []
const quit = async (c) => { await browser.close(); await srv.close(); process.exit(c) }
const load0 = loadavg()[0]
try {
  const p = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR })).newPage()
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/404|favicon/.test(m.text()) && errors.push(m.text().slice(0, 200)))
  await p.addInitScript(() => {
    const L = window.__lag = { made: 0, names: [], sent: 0, own: 0, tag: 'title', log: [], on: false }
    const D = window.GPUDevice?.prototype, Q = window.GPUQueue?.prototype
    if (D) for (const k of ['createRenderPipeline', 'createRenderPipelineAsync', 'createComputePipeline']) { const f = D[k]; D[k] = function (d) { if (!k.endsWith('Async')) { L.made++; L.names.push(d.label || '?') } return f.call(this, d) } }
    if (Q) { const a = Q.writeTexture; Q.writeTexture = function (t, d, ...r) { L.sent += d.byteLength ?? 0; return a.call(this, t, d, ...r) }; const b = Q.copyExternalImageToTexture; Q.copyExternalImageToTexture = function (s, t, z) { L.sent += (z.width ?? z[0]) * (z.height ?? z[1]) * 4; return b.call(this, s, t, z) } }
    let last = 0, made = 0, sent = 0, mem = 0
    const raf = window.requestAnimationFrame.bind(window) // time spent in every callback of this frame
    window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); try { f(t) } finally { L.own += performance.now() - a } })
    const tick = (t) => { const m = performance.memory?.usedJSHeapSize ?? 0; if (L.on && last) { const g = window.__game, i = g?.renderer?.info?.memory; L.log.push({ t: Math.round(t), d: +(t - last).toFixed(1), own: +L.own.toFixed(1), made: L.made - made, sent: L.sent - sent, freed: Math.max(0, mem - m), names: L.names.splice(0).slice(0, 6), tag: L.tag, place: g?.place, wait: g?.wait?.k }) } last = t; made = L.made; sent = L.sent; mem = m; L.own = 0; raf(tick) }
    raf(tick)
  })
  await p.goto(`http://localhost:${srv.httpServer.address().port}/?nolock&night=${NIGHT}${arg('backend') ? '&backend=' + arg('backend') : ''}`)
  await p.waitForFunction('window.__game?.modal || window.__failed', null, { timeout: 90000 }); if (await p.evaluate('!!window.__failed')) throw new Error('the game did not start')
  const tag = (t) => p.evaluate((t) => { window.__lag.tag = t }, t)
  if (!has('early')) { let a = -1, same = 0; while (same < 6) { await rest(500); const b = await p.evaluate('__lag.made+__lag.sent'); same = a === b ? same + 1 : 0; a = b } }
  await p.evaluate('__lag.on=true'); await tag('begin')
  await p.getByRole('button', { name: 'New game' }).click(); await p.getByRole('button', { name: 'Begin' }).click({ timeout: 15000 }).catch(() => {})
  await p.waitForFunction('window.__game.playing && !window.__game.modal', null, { timeout: 60000 })
  const talk = async (ms) => { const end = Date.now() + ms; while (Date.now() < end) { const k = await p.evaluate(() => window.__game.modal ? 'modal' : window.__game.wait?.k); if (k === 'say') await p.keyboard.press('Enter'); else if (k === 'ask') await p.keyboard.press('Digit1'); else if (k === 'modal') await p.keyboard.press('Escape'); await rest(120) } }
  // turning with the mouse and walking with the keys, as a person does
  const stroll = async (ms) => { const keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD'], end = Date.now() + ms; for (let n = 0; Date.now() < end; n++) { const k = keys[n % 4]; await p.keyboard.down(k); for (let i = 0; i < 24; i++) { await p.evaluate((s) => { const g = window.__game; if (g.wait?.k !== 'ask' && !g.modal) { const [x, z, yaw, pitch] = g.pose; g.player.yaw = yaw + s; g.player.pitch = pitch } }, 0.07).catch(() => {}); await rest(16) } await p.keyboard.up(k) } }
  if (PARTS.includes('story')) { await tag('story'); await talk(9000); await p.evaluate('__game.go("shop")'); await tag('customers'); await talk(12000) }
  if (PARTS.includes('walk')) { await talk(2500); for (const place of ['street', 'stop', 'bridge', 'hill', 'shop', 'room']) { await tag('enter ' + place); await p.evaluate((q) => __game.go(q), place).catch((e) => errors.push(place + ' ' + e.message)); await rest(700); await tag('walk ' + place); await stroll(2600) } }
  if (PARTS.includes('jobs')) { await talk(2500); for (const job of ['oden', 'coffee', 'tea', 'rice', 'micro', 'paint', 'windows', 'floor']) { await tag('job ' + job); await p.evaluate((j) => { void __game.go('shop').then(() => __game.work(j)) }, job); await rest(1700); await p.keyboard.press('Escape'); await rest(250) } }
  const log = await p.evaluate('__lag.log'), info = await p.evaluate(() => { const g = window.__game; return { canvas: [g.renderer.domElement.width, g.renderer.domElement.height], gpu: !!g.renderer.backend.isWebGPUBackend } })
  const tags = [...new Set(log.map((f) => f.tag))], row = (n, a) => { const d = a.map((f) => f.d).sort((x, y) => x - y), own = a.map((f) => f.own).sort((x, y) => x - y), at = (v, q) => v[Math.min(v.length - 1, Math.floor(v.length * q))] ?? 0; return `${n.padEnd(14)} ${String(a.length).padStart(5)} frames  fps ${(1000 / (d.reduce((s, x) => s + x, 0) / d.length)).toFixed(0).padStart(3)}  worst ${at(d, 1).toFixed(0).padStart(4)} ms  p50 ${at(d, .5).toFixed(1)} p95 ${at(d, .95).toFixed(1)}  over 8.3 ms ${String(d.filter((x) => x > 8.4).length).padStart(4)}  over 25 ms ${String(d.filter((x) => x > 25).length).padStart(3)}  over 50 ms ${String(d.filter((x) => x > 50).length).padStart(3)}  own work p50 ${at(own, .5).toFixed(1)} p95 ${at(own, .95).toFixed(1)} max ${at(own, 1).toFixed(0)}  programs ${a.reduce((s, f) => s + f.made, 0)}  sent ${(a.reduce((s, f) => s + f.sent, 0) / 1e6).toFixed(1)} MB` }
  console.log(`canvas ${info.canvas.join('x')} ${info.gpu ? 'WebGPU' : 'WebGL'}  computer load ${load0.toFixed(1)} -> ${loadavg()[0].toFixed(1)}`); for (const t of tags) console.log(row(t, log.filter((f) => f.tag === t))); console.log(row('ALL', log))
  console.log('worst frames:'); for (const f of [...log].sort((a, b) => b.d - a.d).slice(0, 14)) console.log(`  ${String(f.d).padStart(6)} ms  own ${String(f.own).padStart(6)}  programs ${f.made} ${[...new Set(f.names)].join('|').slice(0, 90)}  sent ${(f.sent / 1e6).toFixed(1)} MB  freed ${(f.freed / 1e6).toFixed(0)} MB  ${f.tag} (${f.place}, ${f.wait})`)
  if (arg('out')) writeFileSync(arg('out'), JSON.stringify(log))
  console.log('page errors ' + errors.length + ' ' + errors.slice(0, 3).join(' | ')); await quit(0)
} catch (e) { console.error(e); await quit(1) }
