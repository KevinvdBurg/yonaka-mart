// Does one ever stand with the nose against something, or get stuck on a corner? About a minute.
// node tools/game/nose-check.mjs [--list 10] [--before]      --before only measures, it does not fail
// 1. From every 25 cm of floor in the shop, the bedroom and on the stairs, in 16 directions and two tilts, rays go out through the picture. Counted: more than 60 % of them
//    meet one surface (the same way it faces) nearer than 0.45 m. The same is looked at where each walk of 2 ends, against whatever stopped it. BEFORE: what version 88eecee gave with this tool; the bar is a quarter of it. 2. From the same spots forward is held for 1.5 s at steps of 30 degrees; with free floor within 60 degrees of the way one goes, one must still be moving.
import { game, go, floors } from '../play/lib.mjs'
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : +process.argv[i + 1] }, LIST = arg('list', 8), BEFORE = { shop: [0.56, 11.65] } /* stairs 6.25 47.6, room 2.75 59.14: looked at, no bar */,  STUCK = 2, only = process.argv.includes('--before')
const t0 = Date.now(), g = await game({ width: 960, height: 600 }), p = await g.page({ night: 2 })
const look = (spots) => p.evaluate(async (spots) => {
  const G = window.__game, { camera, player, world } = G, V = camera.position.constructor, scene = world.stairs.parent, v = new V(), pos = []
  G.hold(true); scene.updateMatrixWorld(true)
  const under = (o) => { for (; o; o = o.parent) if (o === world.stairs || /^place (shop|room)$/.test(o.name)) return true; return false }
  scene.traverse((o) => { if (!o.isMesh || !under(o) || !o.geometry?.attributes.position || o.isInstancedMesh || o.isSkinnedMesh) return; const m = [].concat(o.material)[0]; if (m.transparent || m.depthWrite === false) return
    const a = o.geometry.attributes.position, ix = o.geometry.index, l = o.geometry.userData.levels?.[0], from = l ? l.start : 0, n = l ? l.count : ix ? ix.count : a.count
    for (let k = from; k < from + n; k++) { v.fromBufferAttribute(a, ix ? ix.getX(k) : k).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z) } })
  // triangles by cell of 25 cm; a ray only has to look 1 m far
  const C = 0.25, cells = new Map(), key = (i, j, k) => i * 1e6 + j * 1e3 + k, T = Float32Array.from(pos)
  for (let t = 0; t < T.length; t += 9) { const lo = [0, 1, 2].map((q) => Math.floor(Math.min(T[t + q], T[t + 3 + q], T[t + 6 + q]) / C)), hi = [0, 1, 2].map((q) => Math.floor(Math.max(T[t + q], T[t + 3 + q], T[t + 6 + q]) / C)); if ((hi[0] - lo[0]) * (hi[1] - lo[1]) * (hi[2] - lo[2]) > 4000) continue
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const c = key(i, j, k), l = cells.get(c); if (l) l.push(t); else cells.set(c, [t]) } }
  const meet = (o, d, far) => { let best = far, face = -1; const tried = new Set()
    for (let s = 0; s <= far + 0.12; s += 0.12) { const l = cells.get(key(Math.floor((o[0] + d[0] * s) / C), Math.floor((o[1] + d[1] * s) / C), Math.floor((o[2] + d[2] * s) / C))); if (!l) continue
      for (const t of l) { if (tried.has(t)) continue; tried.add(t); const e = [T[t + 3] - T[t], T[t + 4] - T[t + 1], T[t + 5] - T[t + 2]], f = [T[t + 6] - T[t], T[t + 7] - T[t + 1], T[t + 8] - T[t + 2]], h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], q = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (Math.abs(q) < 1e-12) continue
        const w = [o[0] - T[t], o[1] - T[t + 1], o[2] - T[t + 2]], u = (w[0] * h[0] + w[1] * h[1] + w[2] * h[2]) / q; if (u < 0 || u > 1) continue; const c = [w[1] * e[2] - w[2] * e[1], w[2] * e[0] - w[0] * e[2], w[0] * e[1] - w[1] * e[0]], r = (d[0] * c[0] + d[1] * c[1] + d[2] * c[2]) / q; if (r < 0 || u + r > 1) continue
        const at = (f[0] * c[0] + f[1] * c[1] + f[2] * c[2]) / q; if (at > 0.03 && at < best) { best = at; const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], a = n.map(Math.abs), m = Math.max(...a); face = a.indexOf(m) } } }
    return face < 0 ? null : { at: best, face } }
  const set = { reducedMotion: false, sensitivity: 1, invertY: false }, none = { x: 0, z: 0 }, step = player.onStep; player.onStep = () => {}
  const settle = (s, yaw, pitch) => { player.stand(s.x, s.z, yaw, pitch); player.level = s.y; player.y = s.y; for (let i = 0; i < 12; i++) player.update(0.1, 0, none, set); camera.updateMatrixWorld(true) }
  const W = 10, H = 7, dir = new V(), wide = Math.tan((camera.fov * Math.PI) / 360), noses = [], pressed = []; let views = 0
  /** How much of the picture one near surface fills. */
  const filled = () => { const e = camera.position.toArray(), fwd = new V(0, 0, -1).transformDirection(camera.matrixWorld), by = [0, 0, 0]
    for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) { dir.set((((i + 0.5) / W) * 2 - 1) * wide * camera.aspect, (((j + 0.5) / H) * 2 - 1) * wide, -1).transformDirection(camera.matrixWorld); const h = meet(e, dir.toArray(), 1.1); if (h && h.at * dir.dot(fwd) < 0.45) by[h.face]++ } return Math.max(...by) / (W * H) }
  for (const s of spots) for (let a = 0; a < 16; a++) for (const pitch of [0, -0.35]) { settle(s, (a * Math.PI) / 8, pitch); views++; const share = filled(); if (share > 0.6) noses.push([s.x, s.z, s.y, a * 22.5, pitch, +share.toFixed(2)]) }
  // ---- held forward
  const stuck = []; let walks = 0; const free = (x, z) => player.floor(x, z) !== null
  for (const s of spots) for (let a = 0; a < 12; a++) { const yaw = (a * Math.PI) / 6; player.stand(s.x, s.z, yaw, 0); player.level = s.y; player.y = s.y; let bx = s.x, bz = s.z
    for (let i = 0; i < 90; i++) { if (i === 70) { bx = player.pos.x; bz = player.pos.z } player.update(1 / 60, 0, { x: 0, z: -1 }, set) }
    camera.updateMatrixWorld(true); if (filled() > 0.6) pressed.push([player.pos.x, player.pos.z, player.level, a * 30])
    if (Math.hypot(player.pos.x - bx, player.pos.z - bz) > 0.06) { walks++; continue }
    // is there free floor within 60 degrees: a clear way of 0.35 m
    let open = false; for (let d = -60; d <= 60 && !open; d += 10) { const w = yaw + (d * Math.PI) / 180; open = [0.03, 0.12, 0.24, 0.35].every((r) => free(player.pos.x - Math.sin(w) * r, player.pos.z - Math.cos(w) * r)) }
    if (open) { walks++; stuck.push([+player.pos.x.toFixed(2), +player.pos.z.toFixed(2), +player.level.toFixed(1), a * 30]) } }
  player.onStep = step; G.hold(false); return { views, noses, walks, stuck, pressed, ends: spots.length * 12 }
}, spots)
let bad = 0; const pc = (a, b) => (100 * a) / b; const all = { walks: 0, stuck: 0 }
for (const place of ['shop', 'room']) {
  await go(p, place); await p.evaluate(() => { window.__game.player.gates = [] }); const spots = (await floors(p, 0.25)).filter((s) => (place === 'shop' ? !s.way || (s.y > -0.1 && s.y < 3.4 && s.z < -2.9 && s.x > -0.6) : !s.way))
  for (const [name, part] of place === 'shop' ? [['shop', spots.filter((s) => !s.way)], ['stairs', spots.filter((s) => s.way)]] : [['room', spots]]) {
    const r = await look(part), share = (100 * r.noses.length) / r.views; all.walks += r.walks; all.stuck += r.stuck.length
    console.log(`${name}: ${part.length} spots; nose against one surface in ${r.noses.length} of ${r.views} views, ${share.toFixed(2)} %; at the end of a walk in ${r.pressed.length} of ${r.ends}, ${pc(r.pressed.length, r.ends).toFixed(2)} %; stuck in ${r.stuck.length} of ${r.walks} walks`)
    const was = BEFORE[name]; if (was && (share > was[0] / 4 || pc(r.pressed.length, r.ends) > was[1] / 4)) { bad++; console.log(`   FAIL: before ${was[0]} % and ${was[1]} %, the bar is a quarter`) }
    const near = (list, of) => { const m = new Map(); for (const l of list) { const k = of(l); m.set(k, (m.get(k) ?? 0) + 1) } return [...m].sort((a, b) => b[1] - a[1]).slice(0, LIST) }
    for (const [k, n] of near(r.noses, (l) => `nose at x ${l[0].toFixed(1)} z ${l[1].toFixed(1)} height ${l[2].toFixed(1)}`)) console.log(`   ${n}  ${k}`)
    for (const [k, n] of near(r.pressed, (l) => `pressed at x ${l[0].toFixed(1)} z ${l[1].toFixed(1)} height ${l[2].toFixed(1)}, towards ${l[3]}`)) console.log(`   ${n}  ${k}`)
    for (const [k, n] of near(r.stuck, (l) => `stuck at x ${l[0].toFixed(1)} z ${l[1].toFixed(1)} height ${l[2]}, towards ${l[3]}`)) console.log(`   ${n}  ${k}`)
  }
}
const share = (100 * all.stuck) / all.walks; if (share >= STUCK) bad++
console.log(`stuck ${share.toFixed(2)} % (bar ${STUCK}); ${((Date.now() - t0) / 1000).toFixed(0)} s, errors ${g.errors.length} ${g.errors.slice(0, 2).join(' | ')}`)
await g.close(); const ok = only || (!bad && !g.errors.length); console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1)
