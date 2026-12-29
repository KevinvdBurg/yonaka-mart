// The night parade: is everybody whole, never a line, with both feet on the road, and cheap enough?
//   node tools/game/parade-check.mjs            the gate, both backends side by side (YONAKA_ROOT=/other/copy for another version)
//   node tools/game/parade-check.mjs ground     measures the ground under both roads, and the steps on the hill four times as fine along the way -> src/game/parade-ground.ts. Again after every change of the ground, the lanes or the paving
//   node tools/game/parade-check.mjs shots NAME pictures -> captures/tmp/pt2/<view>-NAME.png
// It makes a second parade from the same file inside the running game, so it can stop the time and walk round it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'
const HERE = process.cwd(), ROOT = resolve(process.env.YONAKA_ROOT ?? '.'); process.chdir(ROOT)
const [mode = 'gate', name = 'after'] = process.argv.slice(2), need = createRequire(ROOT + '/package.json')
const { createServer } = await import(pathToFileURL(resolve(ROOT, 'node_modules/vite/dist/node/index.js')).href), pw = await import(pathToFileURL(need.resolve('playwright')).href), chromium = pw.chromium ?? pw.default.chromium
const srv = await createServer({ root: ROOT, server: { port: 0, watch: null, hmr: false }, logLevel: 'error' }); await srv.listen()
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] })
let bad = 0; const say = (ok, text) => { if (!ok) bad++; console.log(ok ? 'ok   ' : 'FAIL ', text) }

async function open(backend, { width = 960, height = 600, query = '&night=1' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height } }), p = await ctx.newPage(), errors = []
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 240))); p.on('pageerror', (e) => errors.push('CRASH ' + e.message))
  await p.goto(`http://localhost:${srv.httpServer.address().port}/?nolock&dpr=1${query}${backend === 'webgl' ? '&backend=webgl' : ''}`)
  await p.waitForFunction('window.__game?.modal || window.__failed', null, { timeout: 90000 }); if (await p.evaluate('!!window.__failed')) throw new Error('the game did not start: ' + errors.join(' | '))
  await p.getByRole('button', { name: 'New game' }).click(); await p.getByRole('button', { name: 'Begin' }).click({ timeout: 15000 }).catch(() => {})
  await p.waitForFunction('window.__game.playing && !window.__game.modal', null, { timeout: 40000 })
  await p.addStyleTag({ content: 'body>*:not(canvas):not(:has(canvas)){opacity:0!important}' })
  // Tools for the page. T is the game's own copy of three.js, taken from what is already loaded.
  await p.evaluate(async () => {
    const url = (part) => performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(part)), T = await import(url('three_webgpu')), par = await import('/src/game/parade.ts'), fr = await import('/src/engine/frame.ts'), g = window.__game, scene = g.camera.parent
    const parade = await par.makeParade(), o = parade.object, wait = (n = 1) => new Promise((f) => { const go = () => (n-- > 0 ? requestAnimationFrame(go) : f()); go() })
    const only = () => { for (const c of scene.children) if (c !== o && c.userData.frame && c.type === 'Group' && !c.name.startsWith('place ')) c.visible = false } // the game's own parade steps aside
    const start = (where) => { parade.start(where, 1e6); o.matrixAutoUpdate = false; o.matrix = fr.frames[where].group.matrix; o.userData.frame = fr.frames[where]; o.matrixWorldNeedsUpdate = true; scene.add(o); g.world.moved(o); parade.update(0.5); parade.update(0.5); parade.update(0.5); parade.update(0.5) }
    // `run` seconds go by in small steps, with the eyes where they are now
    const run = (s) => { for (let t = 0; t < s - 1e-6; t += 0.05) parade.update(0.05) }
    window.__par = { T, parade, o, scene, frames: fr.frames, start, run, only, wait, mesh: (n) => o.getObjectByName(n) }
  })
  return { p, errors, ctx }
}

if (mode === 'ground') {
  // The triangles come out of the running game once, the measuring happens here: a foot is as wide as a hand, so a point is the middle height of 25 round it, and no blade of grass or joint between two stones is taken for the ground.
  const { p } = await open('webgpu', { width: 480, height: 300 }), out = {}, LAY = { hill: ['hill', 0.1, 0.1, 0.05], shop: ['shop', 0.15, 0.15, 0.05], steps: ['hill', 0.025, 0.1, 0.02, 8.4 /* the first metres of the path */] }, from = -1.65, wide = 3.4 /* as far out as the outer foot of the widest walker comes */
  for (const where of ['shop', 'hill']) {
    const { tris, path } = await p.evaluate(async (where) => {
      const { T, frames, scene, start, wait } = window.__par, g = window.__game, { curveOf } = await import('/src/game/parade.ts')
      g.hold(false); if (g.place !== where) await g.go(where); g.everything(true); await wait(4); start(where); await wait(3); g.hold(true); await wait(2); scene.updateMatrixWorld(true)
      const box = new T.Box3().setFromPoints(curveOf(where).getPoints(60)).expandByVector(new T.Vector3(3.4, 2, 3.4)), tris = [], V = [0, 1, 2].map(() => new T.Vector3()), t = new T.Box3()
      scene.traverse((m) => { for (let q = m; q; q = q.parent) if (q.userData.parked && !q.visible) return /* the night train that waits out of sight is no road */; if (!m.isMesh || m.isInstancedMesh || m.geometry.isInstancedBufferGeometry || m.material.transparent) return
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; if (!b.clone().applyMatrix4(m.matrixWorld).intersectsBox(box) || b.max.x - b.min.x >= 300) return
        const at = m.geometry.attributes.position, ix = m.geometry.index, dr = m.geometry.drawRange, n = Math.min(ix ? ix.count : at.count, dr.start + dr.count)
        for (let i = dr.start; i + 2 < n; i += 3) { V.forEach((v, k) => v.fromBufferAttribute(at, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld)); t.setFromPoints(V); if (t.intersectsBox(box)) for (const v of V) tris.push(+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)) } })
      const c = curveOf(where); c.arcLengthDivisions = 800; c.updateArcLengths(); const long = c.getLength(), path = {}, P = new T.Vector3(), d = new T.Vector3()
      for (const step of [0.025, 0.1, 0.15]) path[step] = Array.from({ length: Math.ceil(long / step) + 1 }, (_, i) => { const u = Math.min(1, (i * step) / long); c.getPointAt(u, P); c.getTangentAt(u, d); const l = Math.hypot(d.x, d.z); return [P.x, P.y, P.z, d.x / l, d.z / l] })
      g.hold(false); return { tris, path }
    }, where)
    const C = 0.25, cells = new Map(), key = (a, c) => a * 10000 + c
    for (let i = 0; i < tris.length; i += 9) { const X = [tris[i], tris[i + 3], tris[i + 6]], Z = [tris[i + 2], tris[i + 5], tris[i + 8]]; for (let a = Math.floor(Math.min(...X) / C); a <= Math.floor(Math.max(...X) / C); a++) for (let c = Math.floor(Math.min(...Z) / C); c <= Math.floor(Math.max(...Z) / C); c++) { const k = key(a, c); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i) } }
    /** The highest thing at x, z that is no more than half a metre above the path. */
    const top = (x, z, y0) => { let best = null; for (const i of cells.get(key(Math.floor(x / C), Math.floor(z / C))) ?? []) { const ax = tris[i], az = tris[i + 2], bx = tris[i + 3] - ax, bz = tris[i + 5] - az, cx = tris[i + 6] - ax, cz = tris[i + 8] - az, d = bx * cz - bz * cx; if (Math.abs(d) < 1e-12) continue; const u = ((x - ax) * cz - (z - az) * cx) / d, v = (bx * (z - az) - bz * (x - ax)) / d; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const y = tris[i + 1] * (1 - u - v) + tris[i + 4] * u + tris[i + 7] * v; if (y < y0 + 0.55 && y > y0 - 2.1 && (best === null || y > best)) best = y } return best }
    for (const [name, [road, step, gap, foot, end]] of Object.entries(LAY)) { if (road !== where) continue
      const across = Math.round(wide / gap) + 1, rows = path[step].slice(0, end ? Math.ceil(end / step) + 1 : undefined), mm = []; let none = 0
      for (const [x, y, z, tx, tz] of rows) for (let j = 0; j < across; j++) { const off = from + j * gap, h = []; for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, -0.5, 0, 0.5, 1]) { const q = top(x - tz * off + a * foot, z + tx * off + b * foot, y); if (q !== null) h.push(q) } h.sort((a, b) => a - b); if (!h.length) none++; mm.push(h.length ? Math.round((h[h.length >> 1] - y) * 1000) : null) }
      out[name] = { step, gap, from, along: rows.length, across, mm }; console.log(`${name}: ${rows.length} x ${across}, without ground: ${none}`) }
  }
  const fill = (g) => { // what has no ground, or stands on something, takes the height of its neighbour nearer the path
    const mid = Math.round(-g.from / g.gap), at = (i, j) => g.mm[i * g.across + j]
    for (let i = 0; i < g.along; i++) { if (at(i, mid) === null || Math.abs(at(i, mid)) > 450) g.mm[i * g.across + mid] = 0; for (const d of [-1, 1]) for (let j = mid + d; j >= 0 && j < g.across; j += d) if (at(i, j) === null || Math.abs(at(i, j) - at(i, j - d)) > 350) g.mm[i * g.across + j] = at(i, j - d) } return g }
  const text = (g) => `{ step: ${g.step}, gap: ${g.gap}, from: ${g.from}, along: ${g.along}, across: ${g.across}, mm: [\n${Array.from({ length: g.along }, (_, i) => '    ' + g.mm.slice(i * g.across, (i + 1) * g.across).join(', ') + ',').join('\n')}\n  ] }`
  writeFileSync(HERE + '/src/game/parade-ground.ts', `// Written by tools/game/parade-check.mjs ground. Do not edit by hand.
/** Height of the real ground above the path of the parade, in millimetres: \`along\` rows, \`step\` metres apart, of \`across\` points, \`gap\` metres apart, the first \`from\` metres to the right of the path. */
type Ground = { step: number; gap: number; from: number; along: number; across: number; mm: number[] }
export const grounds: Record<'hill' | 'shop', Ground> = {
  hill: ${text(fill(out.hill))},
  shop: ${text(fill(out.shop))},
}
/** The steps on the hill, from the start of the path: an edge lies between two rows of the other table. */
export const steps: Ground = ${text(fill(out.steps))}
`)
}

if (mode === 'shots') {
  const only = process.argv.slice(4), dir = HERE + '/captures/tmp/pt2/'; mkdirSync(dir, { recursive: true })
  // [picture, road, seconds after the start, place, x, z, yaw, pitch]
  const views = [
    ['10', 'shop', 14, 'shop', 2.6, 2.35, 180, -2], ['23', 'shop', 15, 'street', -0.6, 9.9, 80, -4], ['23b', 'shop', 12, 'street', -5.6, 8.9, -90, -3], ['side', 'shop', 14, 'street', 0.5, 5.6, 180, -4],
    ['stump', 'hill', 12, 'hill', -2.6, 3.6, -10, 0], ['near', 'hill', 13, 'hill', 1.2, 0.2, 20, -4], ['front', 'hill', 13, 'hill', 3.9, -1.9, 95, -2],
  ].filter((v) => !only.length || only.includes(v[0]))
  await Promise.all(['shop', 'hill'].map((road) => views.filter((v) => v[1] === road)).filter((l) => l.length).map(async (list) => { // street and hill side by side, each in its own page
  const { p, errors } = await open(process.env.BACKEND ?? 'webgpu', { query: '&night=1&skip=dawn' })
  for (const [id, road, secs, place, x, z, yaw, pitch] of list) for (const more of id === 'near' ? [0, 0.3, 0.6, 0.9] : [0]) {
    await p.evaluate(async ([road, secs, place, x, z, yaw, pitch, more]) => { const g = window.__game, q = window.__par; g.hold(false); if (g.place !== place) await g.go(place); if (g.look.fx && road === 'hill') g.look.fx('parade', true); q.start(road); q.only(); g.player.seat = null; g.player.stand(x, z, (yaw * Math.PI) / 180, (pitch * Math.PI) / 180); await q.wait(3); q.run(secs + more); await q.wait(4); q.run(0.8); q.only(); await q.wait(2) }, [road, secs, place, x, z, yaw, pitch, more])
    await p.screenshot({ path: `${dir}${id}${more ? '-' + more * 10 : ''}-${name}.png` })
  }
  say(errors.length === 0, `${list[0][1]}: ${errors.length} errors ${errors.slice(0, 3).join(' | ')}`)
  }))
}

if (mode === 'gate') await Promise.all((process.env.BACKEND ? [process.env.BACKEND] : ['webgpu', 'webgl']).map(async (backend) => {
  const { p, errors } = await open(backend, { width: 480, height: 300 }), tell = (ok, t) => say(ok, `${backend.padEnd(6)} ${t}`)
  try {
    const used = await p.evaluate(() => window.__game.info().backend); tell(used === (backend === 'webgl' ? 'webgl2' : 'webgpu'), `runs on ${used}`)
    if (backend === 'webgpu') {
      const cut = await p.evaluate(async () => {
        const m = await import('/src/game/parade-walkers.ts').catch(() => null); if (!m || !window.__par.mesh('parade walkers')) return null
        const im = new Image(); im.src = '/art/parade-walkers.webp'; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, a = (u, v) => d[(v * c.width + u) * 4 + 3], owner = new Uint8Array(c.width * c.height); let out = 0; const hurt = []
        m.walkers.forEach((w, i) => { const [X, Y] = w.at; let ring = 0, ink = 0; for (let v = Y - 6; v < Y + w.h + 6; v++) for (let u = X - 6; u < X + w.w + 6; u++) { const inside = u >= X && u < X + w.w && v >= Y && v < Y + w.h; owner[v * c.width + u] = 1; if (inside) ink += a(u, v) > 90; else ring = Math.max(ring, a(u, v)) } if (ring > 60 || ink < 400) hurt.push(`${i} ${w.name} (${ring})`) })
        for (let i = 0; i < owner.length; i++) if (!owner[i] && d[i * 4 + 3] > 60) out++
        return { n: m.walkers.length, hurt, out, size: im.width === m.sheet[0] && im.height === m.sheet[1] }
      })
      tell(cut && !cut.hurt.length && !cut.out && cut.size, cut ? `${cut.n} walkers, cut through ink: ${cut.hurt.length} ${cut.hurt.join(', ')}; ink outside every box: ${cut.out} pixels` : 'no separate walkers: the parade is one sheet')
    }
    for (const where of ['shop', 'hill']) {
      const r = await p.evaluate(async (where) => {
        const { T, parade, o, scene, start, run, wait, mesh } = window.__par, g = window.__game, R = g.renderer, { walkers } = await import('/src/game/parade-walkers.ts').catch(() => ({})), par = await import('/src/game/parade.ts')
        g.hold(false); if (g.place !== where) await g.go(where); g.everything(true); await wait(4); start(where); await wait(3); g.hold(true); await wait(2); run(12)
        const lab = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.05, 200), rt = new T.RenderTarget(256, 256), out = { cards: 0, thin: [], least: 9, cut: [], feet: 0, foot: '', drum: 0, drums: 0 }
        lab.background = null; lab.add(cam); lab.add(o); R.setRenderTarget(rt); const clear = R.getClearAlpha(); R.setClearAlpha(0)
        const shoot = async () => { cam.updateMatrixWorld(); R.render(lab, cam); const d = await R.readRenderTargetPixelsAsync(rt, 0, 0, 256, 256), line = d.length / 256; let x0 = 999, x1 = -1, y0 = 999, y1 = -1; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) if (d[y * line + x * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } return { w: x1 < 0 ? 0 : x1 - x0 + 1, h: y1 < 0 ? 0 : y1 - y0 + 1 } }
        try {
          // what it costs, in the picture itself
          cam.position.set(0, 3, 12); cam.lookAt(0, 0, 0); await shoot(); const before = [R.info.render.drawCalls, R.info.render.triangles]; await shoot(); out.draws = R.info.render.drawCalls - before[0]; out.tris = R.info.render.triangles - before[1]
          const people = mesh('parade walkers'), others = o.children.filter((m) => m !== people); for (const m of others) m.visible = false
          const curve = par.curveOf ? par.curveOf(where) : null, mid = curve ? curve.getPointAt(0.5) : new T.Vector3(where === 'shop' ? 0 : 1, where === 'shop' ? 0 : 0.8, where === 'shop' ? 9.2 : -2)
          if (!people) { // one sheet: how wide is it from its end, against its length
            for (const m of others) m.visible = m.renderOrder === Math.max(...others.map((q) => q.renderOrder)); const seen = []
            for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; cam.position.set(mid.x + Math.sin(a) * 60, mid.y + 1, mid.z + Math.cos(a) * 60); cam.lookAt(mid); seen.push((await shoot()).w) }
            out.cards = 1; out.least = Math.min(...seen) / Math.max(...seen); out.thin = [`the whole parade ${Math.round(out.least * 100)}%`]
          } else {
            const at = (n) => people.geometry.getAttribute(n), V = new T.Vector3()
            for (let k = 0; k < 12; k++) {
              const a = ((k + 0.02) * Math.PI) / 6, from = new T.Vector3(mid.x + Math.sin(a) * 9, mid.y + 1.4, mid.z + Math.cos(a) * 9); cam.position.copy(from); cam.lookAt(mid); cam.fov = 30; cam.updateProjectionMatrix(); await shoot(); run(1)
              // everybody alone in front of the same eyes, as large as fits
              const n = people.geometry.instanceCount, names = ['foot', 'way', 'box', 'cut', 'pace', 'lamp'], all = names.map((q) => at(q).array.slice(0, n * 4))
              for (let i = 0; i < n; i++) {
                const row = names.map((q, j) => all[j].slice(i * 4, i * 4 + 4)), [f, w, b] = row; if (w[3] < 0.97) continue; names.forEach((q, j) => { at(q).array.set(row[j], 0); at(q).needsUpdate = true }); people.geometry.instanceCount = 1
                V.set(f[0], f[1] + b[1] + b[3] / 2, f[2]); const far = V.distanceTo(from), need = 1.25 * Math.max(b[2] * 1.2, b[3]); cam.position.copy(from); cam.lookAt(V); cam.fov = (2 * Math.atan(need / 2 / far) * 180) / Math.PI; cam.updateProjectionMatrix(); const s = await shoot(), slant = Math.hypot(V.x - from.x, V.z - from.z) / far /* seen from above it is lower */, full = (b[2] / need) * 256, high = (b[3] / need) * 256 * slant, part = s.w / full, id = Math.round(row[5][3])
                out.cards++; if (part < out.least) { out.least = part; out.worst = walkers[id].name } if (part < 0.45) out.thin.push(`${walkers[id].name} ${Math.round(part * 100)}% from ${k * 30}`); if (s.h < high * 0.93) out.cut.push(`${walkers[id].name} ${Math.round((s.h / high) * 100)}%`)
              }
              names.forEach((q, j) => { at(q).array.set(all[j], 0); at(q).needsUpdate = true }); people.geometry.instanceCount = n
            }
            // feet, against the real ground
            const road = [], box = new T.Box3().setFromPoints(curve.getPoints(60)).expandByVector(new T.Vector3(3, 2, 3)), ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0); scene.traverse((m) => { for (let q = m; q; q = q.parent) if (q.userData.parked && !q.visible) return /* the night train that waits out of sight is no road */; if (!m.isMesh || m.isInstancedMesh || m.geometry.isInstancedBufferGeometry || m.material.transparent) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); if (m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld).intersectsBox(box) && m.geometry.boundingBox.max.x - m.geometry.boundingBox.min.x < 300) road.push(m) })
            const side = road.map((m) => m.material.side); for (const m of road) m.material.side = T.DoubleSide
            for (let k = 0; k < 6; k++) { run(1.7); const n = people.geometry.instanceCount; for (let i = 0; i < n; i++) { const [x, y, z] = at('foot').array.slice(i * 4), [rx, rz, mirror, fade] = at('way').array.slice(i * 4), [rock, , slope] = at('pace').array.slice(i * 4), id = Math.round(at('lamp').array[i * 4 + 3]), size = at('box').array[i * 4 + 2] / walkers[id].w; if (fade < 0.97) continue
              for (const [m] of walkers[id].feet) { const e = m * size * mirror, Y = y + e * (rock + slope) + Math.max(0, at('box').array[i * 4 + 1]); ray.set(V.set(x + rx * e, Y + 0.4, z + rz * e), down); ray.far = 1.5; const h = ray.intersectObjects(road, false)[0], off = h ? Y - h.point.y : 9; out.tested = (out.tested ?? 0) + 1; if (Math.abs(off) > 0.03) { out.over = (out.over ?? 0) + 1; ray.far = 3; const soil = ray.intersectObjects(road.filter((m) => !/trees|props/.test(m.name)), false)[0]; (out.list ??= []).push(`${walkers[id].name} ${x.toFixed(1)},${z.toFixed(1)} ${h?.object.name} ${(off * 100).toFixed(0)} soil ${soil ? ((Y - soil.point.y) * 100).toFixed(0) : '?'}`) } if (Math.abs(off) > Math.abs(out.feet)) { out.feet = off; out.foot = `${walkers[id].name} at ${x.toFixed(1)}, ${z.toFixed(1)} on ${h?.object.name}` } } } }
            road.forEach((m, i) => { m.material.side = side[i] })
            // the sound of the drum comes from the drum
            for (let k = 0; k < 40; k++) { run(0.9); const d = parade.drum(); if (!d) continue; const D = d.clone(), n = people.geometry.instanceCount; let near = 99; for (let i = 0; i < n; i++) if (walkers[Math.round(at('lamp').array[i * 4 + 3])].name === 'cart') { const f = at('foot').array; near = Math.min(near, Math.hypot(f[i * 4] - D.x, f[i * 4 + 2] - D.z)) } if (near < 99) { out.drums++; if (near < 9) out.drum = Math.max(out.drum, near); else out.away = (out.away ?? 0) + 1 } }
          }
        } finally { R.setRenderTarget(null); R.setClearAlpha(clear); for (const m of o.children) m.visible = true; scene.add(o); g.everything(false); g.hold(false) }
        return out
      }, where)
      tell(r.draws <= 4 && r.tris <= 6000 && r.draws > 0, `${where}: ${r.draws} draws, ${r.tris} triangles`)
      tell(!r.thin.length && r.cards > 1, `${where}: ${r.cards} looks from 12 directions, narrowest ${Math.round(r.least * 100)}% ${r.worst ?? ''}; under 45%: ${r.thin.length} ${r.thin.slice(0, 5).join(', ')}`)
      if (r.cards > 1) {
        tell(!r.cut.length, `${where}: drawn whole, too low: ${r.cut.length} ${r.cut.slice(0, 5).join(', ')}`)
        tell(Math.abs(r.feet) <= 0.03, `${where}: ${r.tested} feet, furthest from the road ${(r.feet * 100).toFixed(1)} cm (${r.foot}), over 3 cm: ${r.over ?? 0}${process.env.LIST ? '\n' + (r.list ?? []).join('\n') : ''}`)
        tell(r.drums > 0 && r.drum <= 0.5, `${where}: drum() at most ${r.drum.toFixed(2)} m from the drum in ${r.drums} looks${r.away ? `, ${r.away} times another drum was the only one` : ''}`)
      }
    }
  } catch (e) { tell(false, 'stopped: ' + String(e.message ?? e).slice(0, 500)) }
  tell(errors.length === 0, `${errors.length} errors ${errors.slice(0, 3).join(' | ')}`)
}))
await browser.close(); await srv.close()
if (mode === 'gate') console.log(bad ? `parade-check: ${bad} FAILED` : 'parade-check: PASS'); process.exit(bad ? 1 : 0)
