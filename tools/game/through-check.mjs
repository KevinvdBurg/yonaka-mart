// Can the player walk through something? Every 10 cm of floor that can be reached outdoors and in, anything between knee and eye height.
// node tools/game/through-check.mjs [place ...] [--map]    fails when somewhere a thing stands where one can walk
import { game, go, floors } from '../play/lib.mjs'
const map = process.argv.includes('--map'), want = process.argv.slice(2).filter((a) => !a.startsWith('--')), places = want.length ? want : ['street', 'shop', 'room', 'bridge', 'stop', 'hill']
const g = await game({ width: 320, height: 200 }), p = await g.page({}); let bad = 0
for (const place of places) {
  await go(p, place); const spots = (await floors(p, 0.25)).filter((s) => !s.way)
  const hits = await p.evaluate(async (spots) => {
    const T = await import('/node_modules/three/build/three.core.js'), G = window.__game; let scene = G.world.stairs; while (scene.parent) scene = scene.parent
    const gr = G.world.built.get(G.place).ground, all = [gr, ...(gr.more ?? [])], R = 0.24, list = [], rains = new Set([...G.world.built.values()].flatMap((b) => b.rains)), people = new Set()
    ;(function w(o) { if (!o.visible || o === G.camera || rains.has(o)) return; const m = [o.material].flat()[0]; if (o.isMesh && !o.isSkinnedMesh && m?.visible !== false && !m.transparent) list.push(o); o.children.forEach(w) })(scene)
    const free = (x, z) => all.some((f) => f.bounds.some((b) => x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3])) && !all.some((f) => f.solid.some((b) => x > b[0] - R && x < b[2] + R && z > b[1] - R && z < b[3] + R))
    const seen = new Map(), key = (x, z) => Math.round(x * 10) + ',' + Math.round(z * 10), out = []
    const name = (o) => { for (; o; o = o.parent) if (o.name) return o.name; return 'mesh' }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9
    for (const s of spots) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const x = s.x + i * 0.1, z = s.z + j * 0.1, k = key(x, z); if (!free(x, z)) continue; const c = seen.get(k); if (c) { if (!c.ys.some((y) => Math.abs(y - s.y) < 0.3)) c.ys.push(s.y) } else seen.set(k, { x, z, ys: [s.y], got: new Set(), who: '' }); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y) }
    // every triangle near the floor is dotted at 4 cm; a dot between knee and eye height over a free spot counts
    const v = [0, 1, 2].map(() => new T.Vector3()), box = new T.Box3()
    for (const o of list) {
      const geo = o.geometry, pos = geo.attributes.position; o.updateWorldMatrix(true, false); if (o.isInstancedMesh) continue
      if (!geo.boundingBox) geo.computeBoundingBox(); box.copy(geo.boundingBox).applyMatrix4(o.matrixWorld); if (box.max.x < x0 || box.min.x > x1 || box.max.z < z0 || box.min.z > z1 || box.max.y < y0 || box.min.y > y1 + 1.6) continue
      const ix = geo.index, n = ix ? ix.count : pos.count, who = name(o)
      for (let t = 0; t < n; t += 3) {
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pos, ix ? ix.getX(t + k) : t + k).applyMatrix4(o.matrixWorld)
        const [a, b, c] = v; if (Math.max(a.x, b.x, c.x) < x0 || Math.min(a.x, b.x, c.x) > x1 || Math.max(a.z, b.z, c.z) < z0 || Math.min(a.z, b.z, c.z) > z1 || Math.max(a.y, b.y, c.y) < y0 + 0.6 || Math.min(a.y, b.y, c.y) > y1 + 1.6) continue
        const m = Math.min(400, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.04))
        for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m, w = j / m, q = 1 - u - w, x = a.x * q + b.x * u + c.x * w, z = a.z * q + b.z * u + c.z * w, s = seen.get(key(x, z)); if (!s) continue; const y = a.y * q + b.y * u + c.y * w; for (const f of s.ys) if (y > f + 0.6 && y < f + 1.6) { s.got.add(Math.floor((y - f - 0.6) * 3)); s.who = who } }
      }
    }
    for (const s of seen.values()) if (s.got.size) out.push([+s.x.toFixed(2), +s.z.toFixed(2), s.got.size, s.who])
    return { out, of: seen.size }
  }, spots)
  // a thing: spots next to each other
  const left = new Set(hits.out.map((_, i) => i)), things = []
  while (left.size) { const q = [left.values().next().value], t = []; left.delete(q[0]); while (q.length) { const a = hits.out[q.pop()]; t.push(a); for (const i of [...left]) { const b = hits.out[i]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.16) { left.delete(i); q.push(i) } } } things.push(t) }
  const deep = (t, k) => Math.max(...t.map((c) => c[k])) - Math.min(...t.map((c) => c[k])) > 0.05 // one row deep is touching it: a sign on a door, the rim of the counter
  const solid = things.filter((t) => deep(t, 0) && deep(t, 1) && (t.some((c) => c[2] > 1) || t.length > 3)); bad += solid.length
  console.log(`${solid.length ? 'FAIL' : 'ok  '} ${place}: ${solid.length} things to walk through, ${hits.of} spots of 10 cm`)
  for (const t of solid.sort((a, b) => b.length - a.length)) { const X = t.map((c) => c[0]), Z = t.map((c) => c[1]); console.log(`       ${t[0][3]} x ${Math.min(...X)}..${Math.max(...X)} z ${Math.min(...Z)}..${Math.max(...Z)} (${t.length} spots, up to ${Math.max(...t.map((c) => c[2]))} of 3 heights)`) }
  if (map && hits.out.length) { const X = hits.out.map((c) => c[0]), Z = hits.out.map((c) => c[1]), x0 = Math.min(...X), z0 = Math.min(...Z), m = new Map(hits.out.map((c) => [Math.round((c[0] - x0) * 10) + ',' + Math.round((c[1] - z0) * 10), c[2]])); for (let j = 0; j <= Math.round((Math.max(...Z) - z0) * 10); j++) console.log('       ' + Array.from({ length: Math.round((Math.max(...X) - x0) * 10) + 1 }, (_, i) => m.get(i + ',' + j) ?? '.').join('')) }
}
console.log(g.errors.length ? g.errors : '', bad ? 'FAIL' : 'PASS'); await g.close(); process.exit(bad || g.errors.length ? 1 : 0)
