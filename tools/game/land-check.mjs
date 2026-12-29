// Is the land outside whole? Reads the finished model files, puts every place where src/engine/frame.ts puts it, and lists
//   FLOATING   a tree, rock, lamp, post or shrine that neither touches the ground nor anything that does (more than 5 cm of air),
//              and every trunk or post whose own foot hangs more than 5 cm above what is under it
//   NO TRUNK   a crown of leaves that no stem carries
//   OPEN EDGE  a border of a ground sheet that shows: seen from where a player can stand, and no other sheet within 5 cm of its height
// node tools/game/land-check.mjs [--models dir] [--all] [--json file]     --models: other files first (the rest from public/models)
// Fails (exit 1) for the stop, the bridge, the hill and the lanes to them; the other places are listed. Coordinates are those of the street.
import fs from 'node:fs'; import path from 'node:path'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1] }, dir = arg('--models'), ALL = process.argv.includes('--all')
const MINE = ['stop', 'lane_stop', 'lane_bridge', 'bridge', 'steps_hill', 'hill'], AIR = 0.05
await MeshoptDecoder.ready
// ---- where things stand: read from the game itself, so the two can never differ
const src = fs.readFileSync('src/engine/frame.ts', 'utf8'), layout = {}
for (const m of src.matchAll(/(\w+): \{ at: \[([^\]]+)\], quarter: (\d) \}/g)) layout[m[1]] = { at: m[2].split(',').map(Number), q: +m[3] }
if (Object.keys(layout).length < 7) throw new Error('layout not found in src/engine/frame.ts')
const toStreet = (p, x, y, z) => { const { at, q } = layout[p], c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q]; return [c * x + s * z + at[0], y + at[1], -s * x + c * z + at[2]] }
// ---- a .glb, down to points and triangles
const KIND = { 5120: [Int8Array, 127], 5121: [Uint8Array, 255], 5122: [Int16Array, 32767], 5123: [Uint16Array, 65535], 5125: [Uint32Array, 1], 5126: [Float32Array, 1] }, PARTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }
function glb(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), views = new Map()
  const view = (i) => { if (views.has(i)) return views.get(i); const v = j.bufferViews[i], x = v.extensions?.EXT_meshopt_compression ?? v.extensions?.KHR_meshopt_compression; let out
    if (x) { out = new Uint8Array(x.count * x.byteStride); MeshoptDecoder.decodeGltfBuffer(out, x.count, x.byteStride, new Uint8Array(bin.subarray(x.byteOffset ?? 0, (x.byteOffset ?? 0) + x.byteLength)), x.mode, x.filter) } else out = new Uint8Array(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength))
    const r = { data: out, stride: x?.byteStride ?? v.byteStride }; views.set(i, r); return r }
  const read = (i) => { const a = j.accessors[i], [T, max] = KIND[a.componentType], w = PARTS[a.type], v = view(a.bufferView), step = v.stride ?? w * T.BYTES_PER_ELEMENT, d = new DataView(v.data.buffer, v.data.byteOffset), out = new Float64Array(a.count * w), get = { Int8Array: 'getInt8', Uint8Array: 'getUint8', Int16Array: 'getInt16', Uint16Array: 'getUint16', Uint32Array: 'getUint32', Float32Array: 'getFloat32' }[T.name]
    for (let k = 0; k < a.count; k++) for (let c = 0; c < w; c++) out[k * w + c] = d[get]((a.byteOffset ?? 0) + k * step + c * T.BYTES_PER_ELEMENT, true) / (a.normalized ? max : 1); return out }
  const out = [], walk = (i, up) => { const o = j.nodes[i], t = o.translation ?? [0, 0, 0], s = o.scale ?? [1, 1, 1], q = o.rotation ?? [0, 0, 0, 1]
    const own = (p) => { const [x, y, z] = [p[0] * s[0], p[1] * s[1], p[2] * s[2]], [a, b, c, w] = q, ix = w * x + b * z - c * y, iy = w * y + c * x - a * z, iz = w * z + a * y - b * x, iw = -a * x - b * y - c * z; return up([ix * w - iw * a - iy * c + iz * b + t[0], iy * w - iw * b - iz * a + ix * c + t[1], iz * w - iw * c - ix * b + iy * a + t[2]]) }
    if (o.mesh !== undefined) for (const p of j.meshes[o.mesh].primitives) { const pos = read(p.attributes.POSITION), xyz = new Float64Array(pos.length); for (let k = 0; k < pos.length; k += 3) xyz.set(own([pos[k], pos[k + 1], pos[k + 2]]), k); out.push({ name: o.extras?.bake ?? o.name, live: !o.extras?.bake, xyz, uv: p.attributes.TEXCOORD_0 === undefined ? null : read(p.attributes.TEXCOORD_0), tri: Uint32Array.from(read(p.indices)) }) }
    for (const c of o.children ?? []) walk(c, own) }
  for (const i of j.scenes[j.scene ?? 0].nodes) walk(i, (p) => p); return out
}
export { glb, toStreet, layout }
if (process.argv[1]?.endsWith('land-check.mjs')) check()

function check() {
  const t0 = Date.now(), FILES = { game_stop: 'stop', game_lanes: 'street', game_bridge: 'bridge', game_hill: 'hill', exterior: 'street' }
  // moving things, and the shop front with what hangs on it: they hold other things up and stand in the way of the eye, but are not judged here
  const SKIP = /^(train|tower|front|lanterns|laundry|bedpane|water|shelter|statues)$/
  // ---- one soup of triangles in street coordinates
  const parts = []; for (const [f, place] of Object.entries(FILES)) { const file = [dir, 'public/models'].filter(Boolean).map((d) => path.join(d, f + '.glb')).find(fs.existsSync); for (const m of glb(file)) { if (m.name === 'bedpane') continue; for (let i = 0; i < m.xyz.length; i += 3) m.xyz.set(toStreet(place, m.xyz[i], m.xyz[i + 1], m.xyz[i + 2]), i); parts.push({ ...m, file, where: f === 'game_lanes' ? m.name : f === 'exterior' ? 'street:' + m.name : place }) } }
  for (const f of new Set(parts.map((p) => p.file))) console.log('read', f, fs.statSync(f).mtime.toISOString())
  const nt = parts.reduce((a, p) => a + p.tri.length / 3, 0), T = new Float64Array(nt * 9), comp = new Int32Array(nt), C = []; let at = 0
  for (const m of parts) { // points at the same spot are one point (the export splits them along the cuts of the picture); triangles that share points are one thing
    const n = m.xyz.length / 3, size = 1 << Math.ceil(Math.log2(n * 2)), table = new Int32Array(size).fill(-1), same = new Int32Array(n), q = (i) => Math.round(m.xyz[i] * 4000)
    for (let i = 0; i < n; i++) { const a = q(i * 3), b = q(i * 3 + 1), c = q(i * 3 + 2); let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) >>> 0 & (size - 1); for (;;) { const o = table[h]; if (o < 0) { table[h] = i; same[i] = i; break } if (q(o * 3) === a && q(o * 3 + 1) === b && q(o * 3 + 2) === c) { same[i] = o; break } h = (h + 1) & (size - 1) } }
    const up = Int32Array.from({ length: n }, (_, i) => i), root = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a }
    for (let t = 0; t < m.tri.length; t += 3) { const a = root(same[m.tri[t]]); up[root(same[m.tri[t + 1]])] = a; up[root(same[m.tri[t + 2]])] = root(a) }
    const own = new Map()
    for (let t = 0; t < m.tri.length; t += 3) { const r = root(same[m.tri[t]]); let id = own.get(r); if (id === undefined) { own.set(r, (id = C.length)); C.push({ id, m, tris: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], up: 0, area: 0 }) }
      const c = C[id]; c.tris.push(at); comp[at] = id; for (let k = 0; k < 3; k++) { const v = same[m.tri[t + k]]; for (let a = 0; a < 3; a++) { const x = m.xyz[v * 3 + a]; T[at * 9 + k * 3 + a] = x; if (x < c.lo[a]) c.lo[a] = x; if (x > c.hi[a]) c.hi[a] = x } }
      const o = at * 9, ux = T[o + 3] - T[o], uz = T[o + 5] - T[o + 2], vx = T[o + 6] - T[o], vz = T[o + 8] - T[o + 2]; c.up += (uz * vx - ux * vz) / 2; const uy = T[o + 4] - T[o + 1], vy = T[o + 7] - T[o + 1]; c.area += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; at++ } }
  // ---- ground: a wide sheet that looks up. The dark floor at y -1.8 only hides holes, so it is no ground, and neither is the sea or a distant ridge
  for (const c of C) { const w = c.hi[0] - c.lo[0], d = c.hi[2] - c.lo[2]; c.ground = Math.min(w, d) > 1.2 && w * d > 12 && c.up > c.area * 0.4 && !SKIP.test(c.m.name) && !(c.hi[1] < -1.5) && !(c.m.name === 'far' && c.m.where === 'hill') && c.m.name !== 'houses' && c.m.name !== 'props' }
  const G = 0.5, cells = new Map(), cell = (x, z) => Math.floor(x / G) * 100003 + Math.floor(z / G)
  for (const c of C) if (c.ground) for (const t of c.tris) { const o = t * 9; if ((T[o + 5] - T[o + 2]) * (T[o + 6] - T[o]) - (T[o + 3] - T[o]) * (T[o + 8] - T[o + 2]) <= 0) continue
    const x0 = Math.min(T[o], T[o + 3], T[o + 6]), x1 = Math.max(T[o], T[o + 3], T[o + 6]), z0 = Math.min(T[o + 2], T[o + 5], T[o + 8]), z1 = Math.max(T[o + 2], T[o + 5], T[o + 8])
    for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let k = Math.floor(z0 / G); k <= Math.floor(z1 / G); k++) { const key = i * 100003 + k; let l = cells.get(key); if (!l) cells.set(key, (l = [])); l.push(t) } }
  /** Heights of every ground sheet at this spot, leaving one out. */
  const heights = (x, z, not = -1) => { const out = []; for (const t of cells.get(cell(x, z)) ?? []) { if (comp[t] === not) continue; const o = t * 9, ax = T[o], az = T[o + 2], bx = T[o + 3] - ax, bz = T[o + 5] - az, cx = T[o + 6] - ax, cz = T[o + 8] - az, d = bx * cz - cx * bz, u = ((x - ax) * cz - cx * (z - az)) / d, v = (bx * (z - az) - (x - ax) * bz) / d; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) out.push(T[o + 1] + u * (T[o + 4] - T[o + 1]) + v * (T[o + 7] - T[o + 1])) } return out }
  const top = (x, z) => { const h = heights(x, z); return h.length ? Math.max(...h) : -Infinity }
  // ---- what stands in the way of the eye
  const order = Int32Array.from({ length: nt }, (_, i) => i), M3 = new Float64Array(nt * 3), box = new Float64Array(nt * 6), link = new Int32Array(nt * 3); let nn = 0
  for (let t = 0; t < nt; t++) for (let a = 0; a < 3; a++) M3[t * 3 + a] = T[t * 9 + a] + T[t * 9 + a + 3] + T[t * 9 + a + 6]
  const tree = (a, b) => { const i = nn++, w = i * 6; for (let q = 0; q < 3; q++) { box[w + q] = 1e9; box[w + 3 + q] = -1e9 } for (let k = a; k < b; k++) { const o = order[k] * 9; for (let p = 0; p < 9; p++) { const v = T[o + p], q = p % 3; if (v < box[w + q]) box[w + q] = v; if (v > box[w + 3 + q]) box[w + 3 + q] = v } }
    if (b - a <= 8) { link[i * 3] = a; link[i * 3 + 1] = b; return i } let ax = 0; for (let q = 1; q < 3; q++) if (box[w + 3 + q] - box[w + q] > box[w + 3 + ax] - box[w + ax]) ax = q; let m = a; const half = (box[w + ax] + box[w + 3 + ax]) * 1.5; for (let k = a; k < b; k++) if (M3[order[k] * 3 + ax] < half) { const x = order[k]; order[k] = order[m]; order[m++] = x } if (m === a || m === b) m = (a + b) >> 1; tree(a, m); link[i * 3] = -1; link[i * 3 + 2] = tree(m, b); return i }
  tree(0, nt); const stack = new Int32Array(256), last = [0]
  /** Does a front face (what the game draws) stand between p and q, before the part `end` of the way? */
  const blocked = (p, q, end) => { const px = p[0], py = p[1], pz = p[2], dx = q[0] - px, dy = q[1] - py, dz = q[2] - pz, ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12)
    const face = (tri) => { const o = tri * 9, ex = T[o + 3] - T[o], ey = T[o + 4] - T[o + 1], ez = T[o + 5] - T[o + 2], fx = T[o + 6] - T[o], fy = T[o + 7] - T[o + 1], fz = T[o + 8] - T[o + 2], hx = dy * fz - dz * fy, hy = dz * fx - dx * fz, hz = dx * fy - dy * fx, g = ex * hx + ey * hy + ez * hz; if (g < 1e-12) return false
      const sx = px - T[o], sy = py - T[o + 1], sz = pz - T[o + 2], u = sx * hx + sy * hy + sz * hz; if (u < 0 || u > g) return false; const wx = sy * ez - sz * ey, wy = sz * ex - sx * ez, wz = sx * ey - sy * ex, v = dx * wx + dy * wy + dz * wz; if (v < 0 || u + v > g) return false; const t = (fx * wx + fy * wy + fz * wz) / g; return t > 1e-5 && t < end }
    if (face(last[0])) return true; let n = 1; stack[0] = 0
    while (n) { const i = stack[--n], w = i * 6; let t0 = 0, t1 = end, u = (box[w] - px) * ix, v = (box[w + 3] - px) * ix; if (u > v) { const x = u; u = v; v = x } if (u > t0) t0 = u; if (v < t1) t1 = v; u = (box[w + 1] - py) * iy; v = (box[w + 4] - py) * iy; if (u > v) { const x = u; u = v; v = x } if (u > t0) t0 = u; if (v < t1) t1 = v; u = (box[w + 2] - pz) * iz; v = (box[w + 5] - pz) * iz; if (u > v) { const x = u; u = v; v = x } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1 + 1e-9) continue
      if (link[i * 3] < 0) { stack[n++] = link[i * 3 + 2]; stack[n++] = i + 1; continue }
      for (let k = link[i * 3]; k < link[i * 3 + 1]; k++) if (face(order[k])) { last[0] = order[k]; return true } }
    return false }
  // ---- eyes: everywhere the game lets one walk, 1.55 m up; the floors are read from the game
  const eyes = [], fields = (x0, z0, x1, z1, step, f) => { const n = Math.max(1, Math.round((x1 - x0) / step)), k = Math.max(1, Math.round((z1 - z0) / step)); for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) eyes.push(f(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * j / k)) }, boxes = (s) => JSON.parse(s.replace(/\/\*.*?\*\//g, ''))
  const places = fs.readFileSync('src/game/places.ts', 'utf8'), world = fs.readFileSync('src/game/world.ts', 'utf8'), EYE = 1.55
  for (const p of ['bridge', 'hill', 'stop']) { const m = places.slice(places.indexOf(`async ${p}()`)).match(/bounds: (\[\[.*?\]\])/); for (const b of boxes(m[1])) fields(...b, 2, (x, z) => toStreet(p, x, EYE + (p === 'hill' ? Math.max(0, (4 - z) * 0.13) : p === 'bridge' && Math.abs(z) < 3 ? 0.5 * Math.cos(Math.PI * z / 6) : 0), z)) }
  const ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)))
  for (const id of ['left', 'right', 'up']) { const m = world.slice(world.indexOf(`id: '${id}', a: 'street'`)).match(/bounds: (\[\[.*?\]\])/); for (const b of boxes(m[1])) fields(...b, 1.6, (x, z) => [x, EYE + (id !== 'up' ? 0 : z > -9.9 && x > -6.9 ? 4.5 * ramp(z, 1, -8) : 4.5 + 4.5 * ramp(z, -10, -21)), z]) }
  fields(-6, 5, 6, 10, 2.5, (x, z) => [x, EYE, z]); eyes.push([0.35, 4.9, -6.0]) // the street, and the round window over the stairs
  /** Who can see this spot, or null. */
  const seen = (p, slack = 0.03) => { const l = eyes.map((e) => [e, Math.hypot(e[0] - p[0], e[1] - p[1], e[2] - p[2])]).filter((e) => e[1] < 75).sort((a, b) => a[1] - b[1]); for (const [e, d] of l) if (!blocked(e, p, 1 - slack / d)) return { from: e, at: d }; return null }
  const clock = (what) => process.env.TIMES && console.log('  ', what, ((Date.now() - t0) / 1000).toFixed(1)); clock('ready, eyes ' + eyes.length)
  // ---- things that touch are one thing. A point of the one within 5 cm of a triangle of the other, or an edge through it
  const near = (p, t) => { // squared distance from a point to a triangle
    const o = t * 9, a = [T[o], T[o + 1], T[o + 2]], b = [T[o + 3], T[o + 4], T[o + 5]], c = [T[o + 6], T[o + 7], T[o + 8]], sub = (x, y) => [x[0] - y[0], x[1] - y[1], x[2] - y[2]], dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap), to = (q) => { const e = sub(p, q); return dot(e, e) }, on = (q, d, k) => [q[0] + d[0] * k, q[1] + d[1] * k, q[2] + d[2] * k]
    if (d1 <= 0 && d2 <= 0) return to(a); const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return to(b); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return to(on(a, ab, d1 / (d1 - d3))); const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return to(c); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return to(on(a, ac, d2 / (d2 - d6))); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return to(on(b, sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6))); const q = 1 / (va + vb + vc); return to([a[0] + ab[0] * vb * q + ac[0] * vc * q, a[1] + ab[1] * vb * q + ac[1] * vc * q, a[2] + ab[2] * vb * q + ac[2] * vc * q]) }
  const gapBox = (a, b) => a.lo[0] - AIR > b.hi[0] || b.lo[0] - AIR > a.hi[0] || a.lo[1] - AIR > b.hi[1] || b.lo[1] - AIR > a.hi[1] || a.lo[2] - AIR > b.hi[2] || b.lo[2] - AIR > a.hi[2]
  const TB = new Float32Array(nt * 6); for (let t = 0; t < nt; t++) for (let a = 0; a < 3; a++) { const u = T[t * 9 + a], v = T[t * 9 + a + 3], w = T[t * 9 + a + 6]; TB[t * 6 + a] = Math.min(u, v, w) - AIR; TB[t * 6 + a + 3] = Math.max(u, v, w) + 1e-4 }
  const inBox = (t, b) => { t *= 6; return TB[t] <= b.hi[0] && TB[t + 3] >= b.lo[0] - AIR && TB[t + 1] <= b.hi[1] && TB[t + 4] >= b.lo[1] - AIR && TB[t + 2] <= b.hi[2] && TB[t + 5] >= b.lo[2] - AIR }
  const apart = (s, t) => { s *= 6; t *= 6; return TB[s] > TB[t + 3] || TB[t] > TB[s + 3] || TB[s + 1] > TB[t + 4] || TB[t + 1] > TB[s + 4] || TB[s + 2] > TB[t + 5] || TB[t + 2] > TB[s + 5] }
  const poke = (s, t) => { for (let k = 0; k < 3; k++) { const p = s * 9 + k * 3, q = s * 9 + ((k + 1) % 3) * 3, P = [T[p], T[p + 1], T[p + 2]], d = [T[q] - P[0], T[q + 1] - P[1], T[q + 2] - P[2]], o = t * 9, e = [T[o + 3] - T[o], T[o + 4] - T[o + 1], T[o + 5] - T[o + 2]], f = [T[o + 6] - T[o], T[o + 7] - T[o + 1], T[o + 8] - T[o + 2]], h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], g = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (Math.abs(g) < 1e-14) continue; const c = [P[0] - T[o], P[1] - T[o + 1], P[2] - T[o + 2]], u = (c[0] * h[0] + c[1] * h[1] + c[2] * h[2]) / g; if (u < 0 || u > 1) continue; const w = [c[1] * e[2] - c[2] * e[1], c[2] * e[0] - c[0] * e[2], c[0] * e[1] - c[1] * e[0]], v = (d[0] * w[0] + d[1] * w[1] + d[2] * w[2]) / g, r = (f[0] * w[0] + f[1] * w[1] + f[2] * w[2]) / g; if (v >= 0 && u + v <= 1 && r >= 0 && r <= 1) return true } return false }
  const touch = (a, b) => { const A = a.tris.filter((t) => inBox(t, b)), B = b.tris.filter((t) => inBox(t, a)), m = AIR * AIR; for (const s of A) for (const t of B) { if (apart(s, t)) continue; for (let k = 0; k < 3; k++) { if (near([T[s * 9 + k * 3], T[s * 9 + k * 3 + 1], T[s * 9 + k * 3 + 2]], t) < m || near([T[t * 9 + k * 3], T[t * 9 + k * 3 + 1], T[t * 9 + k * 3 + 2]], s) < m) return true } if (poke(s, t) || poke(t, s)) return true } return false }
  const points = (c) => c.tris.flatMap((t) => [0, 3, 6].map((k) => [T[t * 9 + k], T[t * 9 + k + 1], T[t * 9 + k + 2]]))
  const base = (c) => { let best = Infinity; for (const [x, y, z] of points(c)) { const h = top(x, z); if (y - h < best) best = y - h } return best }
  const things = C.filter((c) => !c.ground), upto = Int32Array.from(C, (_, i) => i), root = (a) => { while (upto[a] !== a) a = upto[a] = upto[upto[a]]; return a }, EARTH = C.find((c) => c.ground).id
  for (const c of C) if (c.ground) upto[root(c.id)] = root(EARTH)
  for (const c of things) { c.air = c.lo[1] > 13 && c.hi[1] > 20 ? 99 : base(c); if (c.air <= AIR) upto[root(c.id)] = root(EARTH) }
  const S = 1, hash = new Map(), pairs = (c, f) => { for (let x = Math.floor((c.lo[0] - AIR) / S); x <= Math.floor((c.hi[0] + AIR) / S); x++) for (let y = Math.floor((c.lo[1] - AIR) / S); y <= Math.floor((c.hi[1] + AIR) / S); y++) for (let z = Math.floor((c.lo[2] - AIR) / S); z <= Math.floor((c.hi[2] + AIR) / S); z++) f((x + 500) * 4000000 + (y + 100) * 2000 + z + 1000) }
  const wide = (c) => Math.max(c.hi[0] - c.lo[0], c.hi[2] - c.lo[2]) > 40
  for (const c of things) if (!wide(c)) pairs(c, (k) => { let l = hash.get(k); if (!l) hash.set(k, (l = [])); l.push(c) })
  clock('feet, ' + things.length + ' things, ' + things.filter((c) => c.air > AIR).length + ' off the ground')
  const mark = new Int32Array(C.length).fill(-1); let tries = 0
  for (const c of things.filter((c) => c.air > AIR && !wide(c)).sort((a, b) => b.area - a.area)) pairs(c, (k) => { for (const o of hash.get(k)) { if (mark[o.id] === c.id) continue; mark[o.id] = c.id; if (o !== c && root(o.id) !== root(c.id) && !gapBox(o, c) && ++tries && touch(c, o)) upto[root(o.id)] = root(c.id) } })
  clock(tries + ' pairs')
  clock('touching')
  const out = [], say = (kind, c, p, size, more) => { const v = seen(p, 0.3); out.push({ kind, where: c.m.where, at: p.map((q) => +q.toFixed(2)), size: size.map((q) => +q.toFixed(2)), ...more, seen: v ? `from ${v.from.map((q) => q.toFixed(1)).join(' ')}, ${v.at.toFixed(0)} m` : null }) }
  const groups = new Map(); for (const c of things) if (!SKIP.test(c.m.name) && !wide(c) && root(c.id) !== root(EARTH)) { const r = root(c.id); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(c) }
  const bounds = (l) => [0, 1, 2].map((a) => [Math.min(...l.map((c) => c.lo[a])), Math.max(...l.map((c) => c.hi[a]))])
  // hearts of crowns: the lumps of 12 points and 20 faces under the leaves (green.py)
  const isHeart = (c) => c.tris.length === 20 && c.hi[0] - c.lo[0] > 0.4, stems = things.filter((c) => c.hi[1] - c.lo[1] > 0.7 && c.hi[1] - c.lo[1] > 1.2 * Math.max(c.hi[0] - c.lo[0], c.hi[2] - c.lo[2]) && !isHeart(c) && !SKIP.test(c.m.name) && c.tris.length >= 12), crown = things.filter((c) => isHeart(c) && !SKIP.test(c.m.name))
  // ---- floating
  const leafy = (l) => l.some(isHeart) || l.every((c) => c.tris.length <= 12)
  let hidden = 0
  for (const l of groups.values()) { const [x, y, z] = bounds(l), size = [x[1] - x[0], y[1] - y[0], z[1] - z[0]]; if (Math.max(...size) < 0.3 || leafy(l) || y[0] > 13) continue; const low = l.reduce((a, c) => (c.air < a.air ? c : a)); if (low.air === 99) continue
    if (Math.max(...size) < 0.75 && crown.some((h) => [x, y, z].every((q, k) => (q[0] + q[1]) / 2 > h.lo[k] - 0.5 && (q[0] + q[1]) / 2 < h.hi[k] + 0.5))) { hidden++; continue } // a twig or a fruit among the leaves
    say('FLOATING', l[0], [(x[0] + x[1]) / 2, y[0], (z[0] + z[1]) / 2], size, { air: low.air === Infinity ? 'no ground' : +low.air.toFixed(2), of: l.length }) }
  for (const c of stems) { // its own foot, whatever its top is hung in
    const h = c.hi[1] - c.lo[1]; if (h < 1.2 || c.lo[1] > 12) continue; const foot = points(c).filter((p) => p[1] < c.lo[1] + h * 0.04), gap = Math.max(...foot.map((p) => p[1] - top(p[0], p[2]))); if (gap <= AIR || (root(c.id) !== root(EARTH) && groups.has(root(c.id)) && !leafy(groups.get(root(c.id))))) continue
    const mx = foot.reduce((a, p) => a + p[0], 0) / foot.length, mz = foot.reduce((a, p) => a + p[2], 0) / foot.length, small = { ...c, tris: c.tris, lo: [c.lo[0], c.lo[1], c.lo[2]], hi: [c.hi[0], c.lo[1] + h * 0.1, c.hi[2]] }
    let held = false; pairs(small, (k) => { if (!held) for (const o of hash.get(k) ?? []) if (o !== c && !isHeart(o) && o.tris.length >= 12 && !gapBox(o, small) && touch(small, o)) { held = true; break } }); if (held) continue
    say('FLOATING', c, [mx, c.lo[1], mz], [c.hi[0] - c.lo[0], h, c.hi[2] - c.lo[2]], { air: gap === Infinity ? 'no ground' : +gap.toFixed(2), stem: true }) }
  for (const c of things) { // a flat stone that lies on nothing: its edge may touch a step, under its middle there is air
    const w = c.hi[0] - c.lo[0], h = c.hi[1] - c.lo[1], d = c.hi[2] - c.lo[2]; if (SKIP.test(c.m.name) || c.tris.length < 40 || Math.min(w, d) < 0.28 || Math.max(w, d) > 2 || h > 0.35 * Math.min(w, d) || root(c.id) !== root(EARTH) || c.lo[1] > 12) continue
    const mx = (c.lo[0] + c.hi[0]) / 2, mz = (c.lo[2] + c.hi[2]) / 2, air = c.lo[1] - top(mx, mz); if (!(air > (MINE.includes(c.m.where) ? AIR : 0.11) && air < 0.4)) continue
    if ([[0, 0], [w * 0.25, 0], [-w * 0.25, 0], [0, d * 0.25], [0, -d * 0.25]].filter(([x, z]) => blocked([mx + x, c.lo[1] + h / 2, mz + z], [mx + x, c.lo[1] - AIR, mz + z], 1)).length > 1) continue
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, z]) => seen([mx + x * w * 0.4, c.lo[1] - 0.025, mz + z * d * 0.4]))) continue // paving on its bed: nobody can look under it
    say('FLOATING', c, [mx, c.lo[1], mz], [w, h, d], { air: +air.toFixed(2), flat: true }) }
  clock('floating')
  // ---- crowns without a trunk: no stem comes near the middle of any of its lumps
  const left = crown.filter((c) => { const m = [0, 1, 2].map((a) => (c.lo[a] + c.hi[a]) / 2), r = (c.hi[0] - c.lo[0]) / 2; return m[1] - r - top(m[0], m[2]) > 0.6 && !stems.some((s) => { const dx = Math.max(s.lo[0] - m[0], m[0] - s.hi[0], 0), dz = Math.max(s.lo[2] - m[2], m[2] - s.hi[2], 0); return Math.hypot(dx, dz) < r * 1.6 + 0.5 && s.lo[1] < m[1] && s.hi[1] > m[1] - r * 3.2 - 0.6 }) }), done = new Set()
  for (const c of left) { if (done.has(c)) continue; const l = [c]; done.add(c); for (const a of l) for (const b of left) if (!done.has(b) && [0, 1, 2].every((k) => a.lo[k] < b.hi[k] + 0.3 && b.lo[k] < a.hi[k] + 0.3)) { done.add(b); l.push(b) }
    const [x, y, z] = bounds(l), mx = (x[0] + x[1]) / 2, mz = (z[0] + z[1]) / 2, g = top(mx, mz)
    if (Math.max(x[1] - x[0], y[1] - y[0], z[1] - z[0]) < 1.2 && crown.some((h) => !left.includes(h) && [x, y, z].every((q, k) => q[0] - 0.9 < h.hi[k] && h.lo[k] < q[1] + 0.9))) { hidden++; continue } // a loose lump of a tree that has its trunk
    say('NO TRUNK', c, [mx, y[0] - 0.25, mz], [x[1] - x[0], y[1] - y[0], z[1] - z[0]], { air: g === -Infinity ? 'no ground' : +(y[0] - g).toFixed(2), of: l.length }) }
  clock('crowns')
  // ---- open edges of the ground
  const runs = []
  for (const c of C) if (c.ground) { const ends = new Map(), k3 = (o) => `${Math.round(T[o] * 4000)},${Math.round(T[o + 1] * 4000)},${Math.round(T[o + 2] * 4000)}`
    for (const t of c.tris) for (let k = 0; k < 3; k++) { const a = t * 9 + k * 3, b = t * 9 + ((k + 1) % 3) * 3, ka = k3(a), kb = k3(b), key = ka < kb ? ka + '|' + kb : kb + '|' + ka; if (ends.has(key)) ends.set(key, null); else ends.set(key, [a, b]) }
    for (const e of ends.values()) if (e) { const [a, b] = e, l = Math.hypot(T[b] - T[a], T[b + 2] - T[a + 2]); if (l < 1e-6) continue; const ox = -(T[b + 2] - T[a + 2]) / l, oz = (T[b] - T[a]) / l, n = Math.max(1, Math.ceil(l / 0.5))
      for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, p = [T[a] + (T[b] - T[a]) * f, T[a + 1] + (T[b + 1] - T[a + 1]) * f, T[a + 2] + (T[b + 2] - T[a + 2]) * f]
        if (heights(p[0], p[2], c.id).some((h) => h > p[1] - AIR) || heights(p[0] + ox * 0.04, p[2] + oz * 0.04, c.id).some((h) => Math.abs(h - p[1]) <= AIR)) continue
        const wall = (y) => blocked([p[0] - ox * 0.02, p[1] + y, p[2] - oz * 0.02], [p[0] + ox * 0.12, p[1] + y, p[2] + oz * 0.12], 1); if (wall(0.02) && wall(-0.02)) continue // it runs against a wall or a stone
        const v = seen([p[0] + ox * 0.004, p[1] + 0.004, p[2] + oz * 0.004]); if (v) { const hs = heights(p[0] + ox * 0.04, p[2] + oz * 0.04, c.id); runs.push({ c, p, l: l / n, v, drop: hs.length ? p[1] - Math.max(...hs) : Infinity }) } } } }
  const used = new Set(); for (const r of runs) { if (used.has(r)) continue; const l = [r]; used.add(r); for (const a of l) for (const b of runs) if (!used.has(b) && b.c === r.c && Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) < Math.max(0.8, (a.l + b.l) * 0.8)) { used.add(b); l.push(b) }
    const lo = [0, 1, 2].map((k) => Math.min(...l.map((q) => q.p[k]))), hi = [0, 1, 2].map((k) => Math.max(...l.map((q) => q.p[k]))), v = l.reduce((a, b) => (a.v.at < b.v.at ? a : b)), len = l.reduce((a, q) => a + q.l, 0), drop = Math.max(...l.map((q) => q.drop)); if (len < 0.25) continue
    out.push({ kind: 'OPEN EDGE', where: r.c.m.where, at: v.p.map((q) => +q.toFixed(2)), size: hi.map((q, k) => +(q - lo[k]).toFixed(2)), length: +len.toFixed(1), drop: drop === Infinity ? 'nothing below' : +drop.toFixed(2), seen: `from ${v.v.from.map((q) => q.toFixed(1)).join(' ')}, ${v.v.at.toFixed(0)} m` }) }
  clock('edges')
  // ---- the list
  const mine = (o) => MINE.includes(o.where), KINDS = ['FLOATING', 'NO TRUNK', 'OPEN EDGE']; out.sort((a, b) => mine(b) - mine(a) || a.where.localeCompare(b.where) || KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind))
  for (const o of out) if (ALL || mine(o) || o.seen) console.log(`${mine(o) ? '!' : ' '} ${o.kind.padEnd(9)} ${o.where.padEnd(13)} at ${o.at.join(' ').padEnd(22)} size ${o.size.join(' x ').padEnd(20)} ${o.air !== undefined ? 'air ' + o.air : 'drop ' + o.drop + ', ' + o.length + ' m long'}${o.stem ? ' (foot of a stem)' : o.flat ? ' (flat stone)' : ''}  ${o.seen ? 'seen ' + o.seen : 'not seen from the walks'}`)
  const count = (f) => KINDS.map((k) => `${out.filter((o) => o.kind === k && f(o)).length} ${k.toLowerCase()}`).join(', '), bad = out.filter(mine).length
  console.log(`\n${MINE.join(', ')}: ${count(mine)}\nother places: ${count((o) => !mine(o))}, of these seen from the walks: ${count((o) => !mine(o) && o.seen)}`)
  console.log(`${hidden} twigs, fruits and loose lumps of leaves inside whole crowns left out`)
  console.log(`${nt} triangles, ${C.length} separate pieces, ${C.filter((c) => c.ground).length} ground sheets, ${eyes.length} places to look from, ${((Date.now() - t0) / 1000).toFixed(0)} s`)
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(out, null, 1)); console.log(bad ? `FAIL ${bad} in the strict places` : 'PASS'); process.exitCode = bad ? 1 : 0
}
