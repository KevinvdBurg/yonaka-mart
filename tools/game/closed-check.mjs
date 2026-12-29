// Is the house shut? From every spot where one can walk in the stairwell behind the shop, on the passage over it and on the stairs of the tower, rays go out in
// every direction one can look, through what the game really draws from there (world.cull). A ray that meets no wood, plaster or furniture looks outdoors, and that is
// only right through a window or the shop front. Anything else is a slit. Front faces only, for that is what the game draws.
// node tools/game/closed-check.mjs [--list 12]      0 rays outside = PASS. Three cases: night 1 without rooms, the rooms opening one by one, and all rooms there.
import { game, go, quiet } from '../play/lib.mjs'
const i0 = process.argv.indexOf('--list'), LIST = i0 < 0 ? 8 : +process.argv[i0 + 1], t0 = Date.now(), g = await game({ width: 987, height: 973 })
// Windows of the tower, in tower coordinates: [1 = in a wall along x, 0 = along z, plane, from, to, low, high]
const OPEN = [
  ...[[1.85, 2.55], [4.55, 5.25], [6.95, 7.65], [9.3, 10]].map((y) => [0, -1.35, -0.28, 0.28, ...y]), ...[[3.95, 4.65], [6.35, 7.05], [8.75, 9.45]].map((y) => [1, -1.42, -0.3, 0.3, ...y]), // the winding stair
  [1, 4.52, -1.95, -0.75, 1.8, 2.7], [1, 5.1, -1.7, 1.2, 4.45, 5.25], [1, 5.1, -1.75, 1.25, 5.25, 5.6], [1, 4.22, -0.82, 0.42, 6.56, 7.8], // post, garden, tea
  [1, 4.5, -2.6, 0.2, 9.2, 10.35], [0, -2.7, 1.62, 4.4, 9.2, 10.35], [0, 0.3, 2.75, 4.4, 9.2, 10.35], [1, 1.52, -2.6, -1.5, 9.2, 10.35], [1, 3.3, 2.1, 3.5, 5.05, 5.95], [1, 3.3, 2.25, 4.05, 7.3, 8.7], [1, 4.52, 6.4, 7.9, 2.35, 3.15], [1, -1.42, 2.3, 2.9, 3.65, 4.25], // lookout, lost property, weaving, workshop, its gallery
]
const trace = async (p, only = 0) => p.evaluate(({ only, OPEN }) => {
  const { world, camera } = window.__game, V = camera.position.constructor, stairs = world.stairs, scene = stairs.parent, grown = () => world.built.get('tower')?.rooms?.open.length ?? 0
  const under = (o, test) => { for (; o; o = o.parent) if (test(o)) return true; return false }, indoors = (o) => under(o, (q) => q === stairs || /^place (shop|room|tower)$/.test(q.name))
  // ---- one soup of triangles, in shop coordinates (the shop stands at the origin)
  const meshes = [], pos = [], of = []; const v = new V()
  scene.updateMatrixWorld(true)
  scene.traverse((o) => { if (!o.isMesh || !indoors(o) || !o.geometry?.attributes.position || o.isInstancedMesh || o.userData.window) return; const m = [].concat(o.material)[0]; if (m.transparent || m.depthWrite === false) return
    const a = o.geometry.attributes.position, ix = o.geometry.index, id = meshes.length, l = o.geometry.userData.levels?.[0], from = l ? l.start : 0, n = l ? l.count : ix ? ix.count : a.count; meshes.push({ o, side: m.side, masked: under(o, (q) => q === stairs) && !!m.maskNode })
    for (let k = from; k < from + n; k++) { v.fromBufferAttribute(a, ix ? ix.getX(k) : k).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); if ((k - from) % 3 === 0) of.push(id) } })
  const T = Float32Array.from(pos), n = of.length, order = Int32Array.from({ length: n }, (_, i) => i), mid = new Float32Array(n * 3), box = new Float32Array(n * 6), link = new Int32Array(n * 3); let nn = 0
  for (let t = 0; t < n; t++) for (let a = 0; a < 3; a++) mid[t * 3 + a] = T[t * 9 + a] + T[t * 9 + a + 3] + T[t * 9 + a + 6]
  const tree = (a, b) => { const i = nn++, w = i * 6; for (let q = 0; q < 3; q++) { box[w + q] = 1e9; box[w + 3 + q] = -1e9 } for (let k = a; k < b; k++) { const o = order[k] * 9; for (let p = 0; p < 9; p++) { const x = T[o + p], q = p % 3; if (x < box[w + q]) box[w + q] = x; if (x > box[w + 3 + q]) box[w + 3 + q] = x } }
    if (b - a <= 6) { link[i * 3] = a; link[i * 3 + 1] = b; return i } let ax = 0; for (let q = 1; q < 3; q++) if (box[w + 3 + q] - box[w + q] > box[w + 3 + ax] - box[w + ax]) ax = q; let m = a; const half = (box[w + ax] + box[w + 3 + ax]) * 1.5; for (let k = a; k < b; k++) if (mid[order[k] * 3 + ax] < half) { const x = order[k]; order[k] = order[m]; order[m++] = x } if (m === a || m === b) m = (a + b) >> 1; tree(a, m); link[i * 3] = -1; link[i * 3 + 2] = tree(m, b); return i }
  tree(0, n)
  let seen = new Uint8Array(meshes.length), hole = false; const stack = new Int32Array(256)
  /** The mask of places.ts towerHole(): here the wall of the passage makes room for the way into the tower. */
  const gone = (x, y, z) => hole && ((x > -0.17 && x < 0.02 && y > 3.2 && y < 5.06 && z > -3.34 && z < -2.62) || (x > -0.17 && x < -0.105 && y > 5 && y < 5.55 && z > -3.45 && z < -2.5))
  const blocked = (p, d) => { const ix = 1 / (d[0] || 1e-9), iy = 1 / (d[1] || 1e-9), iz = 1 / (d[2] || 1e-9); let c = 1; stack[0] = 0
    while (c) { const i = stack[--c], w = i * 6; let a = (box[w] - p[0]) * ix, b = (box[w + 3] - p[0]) * ix, t0 = Math.max(0, Math.min(a, b)), t1 = Math.max(a, b); a = (box[w + 1] - p[1]) * iy; b = (box[w + 4] - p[1]) * iy; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); a = (box[w + 2] - p[2]) * iz; b = (box[w + 5] - p[2]) * iz; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); if (t0 > t1 + 1e-6) continue
      if (link[i * 3] < 0) { stack[c++] = link[i * 3 + 2]; stack[c++] = i + 1; continue }
      for (let k = link[i * 3]; k < link[i * 3 + 1]; k++) { const t = order[k], m = meshes[of[t]]; if (!seen[of[t]]) continue; const o = t * 9, ex = T[o + 3] - T[o], ey = T[o + 4] - T[o + 1], ez = T[o + 5] - T[o + 2], fx = T[o + 6] - T[o], fy = T[o + 7] - T[o + 1], fz = T[o + 8] - T[o + 2], hx = d[1] * fz - d[2] * fy, hy = d[2] * fx - d[0] * fz, hz = d[0] * fy - d[1] * fx, g = ex * hx + ey * hy + ez * hz
        if (m.side === 0 ? g < 1e-12 : m.side === 1 ? g > -1e-12 : Math.abs(g) < 1e-12) continue; const sx = p[0] - T[o], sy = p[1] - T[o + 1], sz = p[2] - T[o + 2], u = (sx * hx + sy * hy + sz * hz) / g; if (u < 0 || u > 1) continue; const wx = sy * ez - sz * ey, wy = sz * ex - sx * ez, wz = sx * ey - sy * ex, q = (d[0] * wx + d[1] * wy + d[2] * wz) / g; if (q < 0 || u + q > 1) continue
        const at = (fx * wx + fy * wy + fz * wz) / g; if (at > 1e-3 && !(m.masked && gone(p[0] + d[0] * at, p[1] + d[1] * at, p[2] + d[2] * at))) return true } }
    return false }
  // ---- where one may look out. [axis, plane, a0, a1, y0, y1]: shop front, bedroom window, round window over the stairs; the tower's in its own coordinates, moved by TW
  const TW = [-2.2, 3.2, -2], AX = [[0, 2, 1], [2, 0, 1], [1, 0, 2]], tw = (ax, c, ...l) => { const [n, a, b] = AX[ax]; return [ax, c + TW[n], l[0] + TW[a], l[1] + TW[a], l[2] + TW[b], l[3] + TW[b]] }
  const out = [[1, 3.6, -3.75, 4.1, -0.05, 2.55], [1, 3.32, -0.8, 0.8, 3.95, 4.9], [1, -4.75, -0.45, 0.45, 4.3, 5.2], ...OPEN.map((o) => tw(...o))]
  /** The garden's glass roof slopes: 5.85 high at z 3.5, down to 5.30 at z 5.1. */
  const glass = (p, d) => { const m = -0.55 / 1.6, k = (5.85 + TW[1] + m * (p[2] - TW[2] - 3.5) - p[1]) / (d[1] - m * d[2]), x = p[0] + d[0] * k - TW[0], z = p[2] + d[2] * k - TW[2]; return grown() > 0 && k > 0 && x > -1.79 && x < 1.29 && z > 3.46 && z < 5.14 }
  const may = (p, d) => glass(p, d) || out.some(([ax, c, a0, a1, b0, b1]) => { const [n, i, j] = AX[ax], k = (c - p[n]) / d[n], a = p[i] + d[i] * k, b = p[j] + d[j] * k; return k > 0 && a > a0 - 0.04 && a < a1 + 0.04 && b > b0 - 0.04 && b < b1 + 0.04 })
  // ---- the spots: the game's own floors in shop coordinates, a grid of 0.3 m, the eye 1.55 m up
  const gr = world.built.get('shop').ground, spots = []; for (const f of gr.more) for (const b of f.bounds) { const nx = Math.max(1, Math.round((b[2] - b[0]) / 0.3)), nz = Math.max(1, Math.round((b[3] - b[1]) / 0.3)); for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const x = b[0] + (b[2] - b[0]) * i / nx, z = b[1] + (b[3] - b[1]) * k / nz, y = f.height?.(x, z) ?? 0; if (f.solid.some((s) => x > s[0] && x < s[2] && z > s[1] && z < s[3])) continue
    const well = x > -0.6 && x < 4.5 && z > -4.6 && z < -2.9 && y > -0.1 && y < 3.3, pass = x > 0 && x < 1 && z > -3.6 && z < 0.2 && Math.abs(y - 3.2) < 0.1, tower = grown() && x > TW[0] - 1.2 && x < TW[0] + 2.8 && z > TW[2] - 1.25 && z < TW[2] + 1.25 && y > 3.1, gallery = grown() && !tower && x > TW[0] && x < TW[0] + 6.1 && z > TW[2] - 1.25 && z < TW[2] - 0.7 && y > 4.3; if ((well || pass || tower || gallery) && !spots.some((s) => Math.hypot(s[0] - x, s[1] - y, s[2] - z) < 0.15)) spots.push([x, y, z, well ? 'stairwell' : pass ? 'passage' : tower ? 'tower stairs' : 'gallery']) } }
  const was = [camera.position.clone(), camera.quaternion.clone()], bad = [], count = {}; let rays = 0; const wide = Math.tan(camera.fov * Math.PI / 360), M = 22, R = Math.PI / 180, dir = new V()
  for (const [x, y, z, where] of spots.filter((_, i) => !only || i % only === 0)) { count[where] = (count[where] ?? 0) + 1; const eye = [x, y + 1.55, z]
    for (const [pitch, turns] of [[-50, 4], [0, 6], [45, 4]]) for (let t = 0; t < turns; t++) { camera.position.set(...eye); camera.rotation.set(pitch * R, (t * 360 / turns + (x + z) * 60) * R, 0, 'YXZ'); camera.updateMatrixWorld(true); world.standing(false); world.cull(false)
      hole = grown() > 0 && scene.getObjectByName('place tower').visible; meshes.forEach((m, i) => { seen[i] = under(m.o, (q) => !q.visible) ? 0 : 1 })
      for (let i = 0; i < M; i++) for (let k = 0; k < M; k++) { const j = ((i * 7 + k * 13) % 5) / 5; dir.set(((i + j) / M * 2 - 1) * wide * camera.aspect, ((k + 1 - j) / M * 2 - 1) * wide, -1).transformDirection(camera.matrixWorld); const d = [dir.x, dir.y, dir.z]; rays++; if (blocked(eye, d) || may(eye, d)) continue; bad.push({ where, eye: eye.map((q) => +q.toFixed(2)), d: d.map((q) => +q.toFixed(3)), shop: seen.some((s, i) => s && under(meshes[i].o, (q) => q.name === 'place shop')) }) } } }
  camera.position.copy(was[0]); camera.quaternion.copy(was[1]); camera.updateMatrixWorld(true); world.cull(false)
  return { spots: spots.length, count, rays, bad, tris: n, grown: grown() }
}, { only, OPEN })
const cases = []
const hollow = [] // a case that looked at nothing is no pass
async function one(name, open) {
  const p = await g.page({ night: 1 })
  if (open) { // startGame() waits for every file, so in play no room is ever half loaded. What does happen: the rooms open one after another, and right after the order the old set still stands
    await go(p, 'shop'); const bad = [], stages = []; let rays = 0; const look = async () => { const r = await trace(p, 6); bad.push(...r.bad); rays += r.rays; stages.push(r.grown) }
    for (let n = 1; n < open.length; n++) { await p.evaluate((ids) => { const g = window.__game; g.state.rooms.splice(0, 9, ...ids); window.__set = g.world.tower(ids) }, open.slice(0, n)); if (n === 1) await look(); await p.evaluate(() => window.__set); await look() }
    await p.evaluate((ids) => { const g = window.__game; g.state.rooms.splice(0, 9, ...ids); return g.world.tower(ids) }, open)
    if (open.some((_, n) => n && !stages.includes(n))) hollow.push('a stage was not seen: ' + stages); cases.push({ name: `${name}, opened one by one (looks with ${stages.join(', ')} rooms, ${rays} rays)`, bad }); await go(p, 'street')
  }
  await go(p, 'shop'); const r = await trace(p, 1); if (!r.count.stairwell || !r.count.passage || (open && (!r.count['tower stairs'] || r.grown < open.length))) hollow.push(name + ': spots are missing ' + JSON.stringify(r.count)); cases.push({ name, ...r }); await p.context().close()
}
await Promise.all([one('night 1, no rooms', null), one('all rooms', ['post', 'garden', 'tea', 'lookout', 'lost', 'weaving', 'workshop'])])
let total = 0
for (const c of cases) { total += c.bad.length; console.log(`${c.name}: ${c.bad.length} rays outside${c.rays ? ` of ${c.rays}, from ${JSON.stringify(c.count)}, ${c.tris} triangles, ${c.grown} rooms` : ''}`)
  const at = new Map(); for (const b of c.bad) { const k = `${b.where} eye ${b.eye.map((q) => q.toFixed(1)).join(' ')}${b.shop ? '' : ' (shop not drawn)'}`; at.set(k, [...(at.get(k) ?? []), b.d]) } for (const [k, l] of [...at].sort((a, b) => b[1].length - a[1].length).slice(0, LIST)) console.log(`   ${String(l.length).padStart(5)}  ${k}   towards ${l[l.length >> 1].join(' ')}`) }
if (process.argv.includes('--json')) (await import('node:fs')).writeFileSync(process.argv[process.argv.indexOf('--json') + 1], JSON.stringify(cases))
console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s, page errors ${g.errors.length} ${g.errors.slice(0, 2).join(' | ')}\n${total || g.errors.length || hollow.length ? 'FAIL' : 'PASS'} ${total} rays outside ${hollow.join('; ')}`); await g.close(); process.exit(total || g.errors.length || hollow.length ? 1 : 0)
