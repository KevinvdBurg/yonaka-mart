// Every place is lit by itself, so where two sheets of ground meet, the light changes colour along a line. This measures the baked light on both
// sides of each join and writes how much either side has to give for them to meet in the middle: src/engine/ease.json, used by src/engine/ease.ts.
// node tools/pack/ease.mjs [--check]
import { glb, toStreet } from '../game/land-check.mjs'
import { execFileSync } from 'node:child_process'; import { readFileSync, writeFileSync } from 'node:fs'
const D = 'public/models', OUT = 'src/engine/ease.json', STEP = 0.25, WIDE = 0.45, DEEP = 0.5
const pic = (f) => { const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f]).toString().trim().split(',').map(Number); return { w, h, d: execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 28 }) } }
/** The sheets, seen from above, in a grid of 1 m so a point finds its triangles. */
function load(file, place, name) {
  const m = glb(`${D}/${file}.glb`).find((m) => m.name === name), grid = new Map(), { d, w, h } = pic(`${D}/${file}_${name}_cool.webp`), W = pic(`${D}/${file}_${name}_warm.webp`).d
  for (let t = 0; t < m.tri.length; t += 3) { const i = [0, 1, 2].map((k) => m.tri[t + k]), p = i.map((k) => toStreet(place, m.xyz[k * 3], m.xyz[k * 3 + 1], m.xyz[k * 3 + 2]))
    const e1 = p[1].map((v, k) => v - p[0][k]), e2 = p[2].map((v, k) => v - p[0][k]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]
    if (n[1] / Math.hypot(...n) < 0.6) continue // ground, not grass or walls
    const T = [p, i.map((k) => [m.uv[k * 2], m.uv[k * 2 + 1]])], X = p.map((q) => q[0]), Z = p.map((q) => q[2])
    for (let x = Math.floor(Math.min(...X)); x <= Math.max(...X); x++) for (let z = Math.floor(Math.min(...Z)); z <= Math.max(...Z); z++) { const k = x + ',' + z; let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(T) } }
  return (x, z, top = Infinity) => { let best = null; for (const [[a, q, c], uv] of grid.get(Math.floor(x) + ',' + Math.floor(z)) ?? []) { const bx = q[0] - a[0], bz = q[2] - a[2], cx = c[0] - a[0], cz = c[2] - a[2], det = bx * cz - cx * bz, u = ((x - a[0]) * cz - cx * (z - a[2])) / det, v = (bx * (z - a[2]) - (x - a[0]) * bz) / det; if (!(u >= 0 && v >= 0 && u + v <= 1)) continue
    const y = a[1] + u * (q[1] - a[1]) + v * (c[1] - a[1]); if (y > top || (best && best.y > y)) continue
    const U = uv[0][0] * (1 - u - v) + uv[1][0] * u + uv[2][0] * v, V = uv[0][1] * (1 - u - v) + uv[1][1] * u + uv[2][1] * v, o = (Math.min(h - 1, Math.floor(V * h)) * w + Math.min(w - 1, Math.floor(U * w))) * 3; best = { y, c: [0, 1, 2].map((k) => (d[o + k] / 255) ** 2 + (W[o + k] / 255) ** 2) } } return best }
}
const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
const lanes = { left: load('game_lanes', 'street', 'lane_bridge'), up: load('game_lanes', 'street', 'steps_hill') }
/** axis: along what the join runs. near = the lane's side (towards the street), far = the place's. */
const JOINS = { hill: { axis: 'x', from: -22, to: 6, look: [-16.5, -20.5], near: lanes.up, far: load('game_hill', 'hill', 'ground') }, bridge: { axis: 'z', from: 0, to: 22, look: [-16.5, -21], near: lanes.left, far: load('game_bridge', 'bridge', 'ground') } }
const out = {}, median = (l) => [...l].sort((a, b) => a - b)[l.length >> 1]
for (const [id, j] of Object.entries(JOINS)) {
  const at = (s, a, c) => (j.axis === 'x' ? s(a, c) : s(c, a)), n = Math.round((j.to - j.from) / STEP) + 1, edges = []
  // where the upper sheet changes from one to the other
  for (let i = 0; i < n; i++) { const a = j.from + i * STEP; for (let c = j.look[0]; c > j.look[1]; c -= 0.04) { const q = at(j.near, a, c), f = at(j.far, a, c); if (f && (!q || f.y > q.y)) { edges[i] = c; break } } }
  const known = edges.filter((e) => e !== undefined), line = median(known); console.log(id, 'line', line.toFixed(2), 'from', Math.min(...known).toFixed(2), 'to', Math.max(...known).toFixed(2), known.length, 'of', n)
  const level = Array.from({ length: n }, (_, i) => at(j.far, j.from + i * STEP, (edges[i] ?? line) - 0.15)?.y)
  // the lane's sheet goes on under the place's: where both lie at the same height, the two are measured on the very same points
  const pairs = Array.from({ length: n }, (_, i) => { const a = j.from + i * STEP, A_ = [0, 0, 0], B_ = [0, 0, 0]; let k = 0; for (let u = -0.125; u < 0.125; u += 0.05) for (let v = 0.04; v < 0.9; v += 0.05) { const c_ = (edges[i] ?? line) - v, q = at(j.near, a + u, c_), f = at(j.far, a + u, c_); if (q && f && Math.abs(q.y - f.y) < 0.12 && lum(q.c) > 0.004 && lum(f.c) > 0.004) { k++; for (let m = 0; m < 3; m++) { A_[m] += q.c[m]; B_[m] += f.c[m] } } } return k > 8 ? [A_.map((c) => c / k), B_.map((c) => c / k)] : [null, null] })
  const A = pairs.map((p) => p[0]), B = pairs.map((p) => p[1])
  const smooth = (L) => L.map((_, i) => { const s = [0, 0, 0]; let w = 0; L.forEach((c, k) => { if (!c || !A[k] || !B[k]) return; const g = Math.exp(-0.5 * (((k - i) * STEP) / WIDE) ** 2); w += g; c.forEach((v, m) => (s[m] += Math.log(v + 0.002) * g)) }); return s.map((v) => v / w) })
  const a = smooth(A), b = smooth(B), give = (x, y) => Math.exp(Math.max(-0.7, Math.min(0.7, (y - x) / 2)))
  const near = a.map((c, i) => c.map((v, m) => +give(v, b[i][m]).toFixed(3))), far = b.map((c, i) => c.map((v, m) => +give(v, a[i][m]).toFixed(3)))
  out[id] = { axis: j.axis, line: +line.toFixed(2), from: j.from, step: STEP, near, far }
  const worst = (fa, fb) => { let l = 0, h = 0, t = 0, k = 0; A.forEach((c, i) => { if (!c || !B[i]) return; const x = c.map((v, m) => v * fa[i][m]), y = B[i].map((v, m) => v * fb[i][m]), r = lum(x) / lum(y), q = (x[0] / x[2]) / (y[0] / y[2]); l += Math.abs(Math.log(r)); h += Math.abs(Math.log(q)); t = Math.max(t, Math.abs(Math.log(r))); k++ }); return `light x${Math.exp(l / k).toFixed(2)} (worst x${Math.exp(t).toFixed(2)}), red against blue x${Math.exp(h / k).toFixed(2)}` }
  const one = A.map(() => [1, 1, 1]); console.log('  apart before:', worst(one, one)); console.log('  apart after: ', worst(near, far))
}
const text = JSON.stringify(out)
if (process.argv.includes('--check')) { let was = ''; try { was = readFileSync(OUT, 'utf8') } catch {} ; console.log(was === text ? 'PASS joins of the ground' : 'FAIL ' + OUT + ' is older than the models: npm run pack'); process.exit(was === text ? 0 : 1) }
writeFileSync(OUT, text); console.log(OUT, text.length, 'bytes')
