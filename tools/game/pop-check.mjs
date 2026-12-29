// Does anything appear or go in one step? node tools/game/pop-check.mjs [--night 14] [--phase dawn] [--step 0.12] [--pics DIR]
// Walks the lanes and the street both ways. Wherever the list of what is drawn changes, the picture from that spot is made twice: with the new
// list and with the list of one step before. What differs came or went in one frame. Limit: 0.3% of the picture.
import { mkdirSync, writeFileSync } from 'node:fs'
import { game } from '../play/lib.mjs'
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] }, t0 = Date.now(), PICS = arg('pics', ''), STEP = Number(arg('step', 0.12)), LIMIT = 0.3
const g = await game({ width: 960, height: 576 })
// street coordinates, along the path of the bridge, the lane, the street, the lane of the stop; the last: up the steps to the hill
const WAYS = { east: [[-24.5, 12.5], [-22.8, 14.5], [-20.4, 12.2], [-16.5, 9.4], [-12, 8.6], [-6, 8.4], [6, 8.2], [12, 8.6], [16.5, 8.9], [24, 9.2]], pavement: [[-9, 8.8], [-5, 4.2], [5.5, 4], [9, 7.5]], hill: [[-5.6, 5], [-5.8, 1.5], [-5.8, -3], [-5.4, -8], [-3, -14], [0, -19]] }
WAYS.west = [...WAYS.east].reverse(); WAYS.down = [...WAYS.hill].reverse()
const jobs = (arg('ways', 'east,west,pavement,hill,down')).split(',')
async function walk(name) {
  const p = await g.page({ night: 13 }); await p.evaluate(async ([n, ph]) => { const g = window.__game, s = g.state; s.night = n; s.phase = ph; s.weather = ph === 'dawn' ? 'clear' : s.weather; for (const q of ['street', 'hill', 'bridge', 'stop']) await g.world.load(q); await g.go('street') }, [Number(arg('night', 14)), arg('phase', 'dawn')])
  await p.waitForTimeout(3500); await p.evaluate(async () => { let a = -1, same = 0; const g = window.__game; while (same < 8) { await new Promise((r) => setTimeout(r, 250)); const n = g.renderer.info.memory.geometries + g.renderer.info.memory.textures; same = n === a && !g.renderer._precompilationState ? same + 1 : 0; a = n } })
  const out = await p.evaluate(async ({ way, STEP, pics }) => {
    const g = window.__game, W = 320, H = 192, cv = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }), el = g.renderer.domElement, raf = () => new Promise((r) => requestAnimationFrame(r))
    const { frames } = await import('/src/engine/frame.ts'), cam = g.camera, T = await import('/node_modules/.vite/deps/three_webgpu.js').catch(() => null); void T
    g.hold(true); await raf(); await raf()
    const scene = frames.street.group.parent, objects = []; scene.traverse((o) => { if (['parade', 'hands'].includes(o.name)) return; let q = o; while (q && !/^(place |lane_|steps_|stairs|shop light)/.test(q.name)) q = q.parent; if (q && (o.name || o.children.length)) objects.push(o) })
    const flags = () => objects.map((o) => o.visible), set = (v) => objects.forEach((o, i) => { o.visible = v[i] })
    const ready = async () => { await raf(); while (g.renderer._precompilationState) await raf(); g.hold(true); g.renderer.setRenderTarget(null) }
    const draw = async (list) => { await ready(); if (list) { const now = flags(); set(list); g.look.render(); cv.drawImage(el, 0, 0, W, H); set(now) } else { g.frame(); cv.drawImage(el, 0, 0, W, H) } return cv.getImageData(0, 0, W, H).data.slice() }
    const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 20) n++; return (n * 100) / (W * H) }
    const spots = []; for (let k = 0; k + 1 < way.length; k++) { const [a, b] = [way[k], way[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / STEP); for (let i = 0; i < n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; spots.push([x, z, Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]))]) } }
    { const raw = spots.map((q) => q[2]); spots.forEach((q, i) => { let sx = 0, sy = 0; for (let j = Math.max(0, i - 9); j <= Math.min(raw.length - 1, i + 9); j++) { sx += Math.cos(raw[j]); sy += Math.sin(raw[j]) } q[2] = Math.atan2(sy, sx) }) } // round the corners as a person does
    // in the street's own coordinates the whole way: cull() looks at the spot, not at the place one is in
    const level = (z, x) => { const q = g.camera.position.clone().set(x, 0, z).applyMatrix4(frames[g.place].fromStreet), up = frames.street.at?.[1] ?? 0; void up; return heightAt(q.x, q.z) }, heightAt = (x, z) => { const gr = g.world.built.get(g.place).ground, all = [gr, ...(gr.more ?? [])]; let best = null; for (const f of all) if (f.bounds.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3])) { const h = f.height?.(x, z) ?? 0; if (best === null || Math.abs(h - lvl) < Math.abs(best - lvl)) best = h } return best ?? lvl }
    let lvl = 0, last = null, was = null, tris = 0, most = 0, frames_ = 0; const pops = []
    for (const [x, z, yaw] of spots) {
      lvl = level(z, x); const here = frames[g.place], v = g.camera.position.clone().set(x, lvl, z).applyMatrix4(here.fromStreet) // the game goes over the thresholds by itself: tell it the spot in the place it is in
      g.player.stand(v.x, v.z, yaw - here.turn, -0.03); g.player.level = g.player.y = v.y
      await ready(); const id = g.place; g.frame(); if (g.place !== id) { was = last = null; continue } // over a threshold: once more from the next spot
      const now = flags(), n = g.stats?.[1] ?? 0; tris += n; most = Math.max(most, n); frames_++
      if (was && frames_ > 3 && last && now.some((v, i) => v !== was[i])) { // what only comes in at the edge because you turn is no fault: the list of one step before is taken with the head turned as now
        const spot = [g.player.pos.x, g.player.pos.z], lv = g.player.level, turned = yaw - here.turn, b4 = last.clone().applyMatrix4(here.fromStreet)
        g.player.stand(b4.x, b4.z, turned, -0.03); g.player.level = g.player.y = b4.y; await ready(); g.frame(); was = flags()
        g.player.stand(spot[0], spot[1], turned, -0.03); g.player.level = g.player.y = lv; await ready(); g.frame() }
      last = v.clone().applyMatrix4(here.toStreet)
      if (was && frames_ > 3) { const changed = objects.filter((o, i) => now[i] !== was[i]); if (changed.length) {
        const a = await draw(), keep = pics ? await el.convertToBlob?.() : null, b = await draw(was), c = await draw(); void keep
        const d = diff(a, b), noise = diff(a, c), names = {}; for (const o of changed) { let q = o; while (q && !q.name) q = q.parent; const k = (o.visible ? '+' : '-') + (q?.name ?? '?'); names[k] = (names[k] ?? 0) + 1 }
        pops.push({ x: +x.toFixed(2), z: +z.toFixed(2), d: +Math.max(0, d - noise).toFixed(2), noise: +noise.toFixed(2), names })
      } }
      was = now
    }
    return { pops, steps: spots.length }
  }, { way: WAYS[name], STEP, pics: !!PICS })
  return { name, ...out }
}
const all = await Promise.all(jobs.map(walk)); let bad = 0
for (const { name, pops, steps } of all) {
  const big = pops.filter((q) => q.d > LIMIT); bad += big.length
  console.log(`${name}: ${steps} steps, ${pops.length} changes, ${big.length} over ${LIMIT}%, largest ${Math.max(0, ...pops.map((q) => q.d))}%`)
  if (process.argv.includes('--all')) for (const q of pops.filter((q) => q.d > 0.04)) console.log(`   . ${q.d}% at ${q.x}, ${q.z}  ${Object.keys(q.names).join(' ').slice(0, 150)}`)
  for (const q of [...big].sort((a, b) => b.d - a.d).slice(0, 9)) console.log(`   ${q.d}% at ${q.x}, ${q.z} (noise ${q.noise})  ${Object.entries(q.names).map(([k, n]) => k + (n > 1 ? 'x' + n : '')).join(' ').slice(0, 230)}`)
}
if (PICS) { mkdirSync(PICS, { recursive: true }); writeFileSync(PICS + '/pops.json', JSON.stringify(all)) }
const seen = [...new Set(g.errors)]; console.log(`pop-check: ${bad ? 'MISS' : 'PASS'}, ${bad} faults, ${g.errors.length} page errors ${seen.slice(0, 2).join(' | ').slice(0, 300)}, ${((Date.now() - t0) / 1000).toFixed(0)} s`); await g.close(); process.exit(bad || g.errors.length ? 1 : 0)
