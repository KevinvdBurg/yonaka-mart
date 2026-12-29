// Do labels lie clear of what they are stuck on? Reads the finished models. node tools/game/label-check.mjs [folder] [scene:mesh ...]
// A label is a small open sheet, or a card: a closed part of at most 60 triangles that is thinner than CARD. It fails when a surface facing the same way lies on it, or in front of it, closer than NEAR.
import { readFileSync } from 'node:fs'
import { MeshoptDecoder as D } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
await D.ready
const NEAR = 0.0003, FRONT = 0.004, BAR = 0.01, CARD = 0.005, MOST = 100 // cm2 in one mesh, so a big room cannot hide a few bad cards
const [dir = 'public/models', ...only] = process.argv.slice(2), want = only.length ? only : ['game_shop:shelves', 'game_shop:wares', 'game_shop:counter', 'game_shop:cold', 'game_room:room', 'game_tower_garden:garden']
function read(file, name) {
  const b = readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), bin = b.subarray(28 + n), p = j.meshes[j.nodes.find((x) => x.name === name).mesh].primitives[0]
  const get = (i) => { const a = j.accessors[i], e = j.bufferViews[a.bufferView].extensions.EXT_meshopt_compression, o = new Uint8Array(e.count * e.byteStride), at = e.byteOffset ?? 0; D.decodeGltfBuffer(o, e.count, e.byteStride, new Uint8Array(bin.subarray(at, at + e.byteLength)), e.mode, e.filter); return [a.componentType, o.buffer] }
  const [t, i] = get(p.indices); return { pos: new Float32Array(get(p.attributes.POSITION)[1]), idx: t === 5125 ? new Uint32Array(i) : new Uint16Array(i) }
}
export function check({ pos, idx }) {
  const n = idx.length / 3, ids = new Map(), weld = new Uint32Array(pos.length / 3)
  for (let i = 0; i < weld.length; i++) { const k = `${pos[i * 3]},${pos[i * 3 + 1]},${pos[i * 3 + 2]}`; if (!ids.has(k)) ids.set(k, ids.size); weld[i] = ids.get(k) }
  const up = Uint32Array.from({ length: ids.size }, (_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }, edges = new Map()
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const a = weld[idx[t * 3 + k]], b = weld[idx[t * 3 + (k + 1) % 3]]; up[root(a)] = root(b); const e = a < b ? a * 4294967 + b : b * 4294967 + a; edges.set(e, (edges.get(e) ?? 0) + 1) }
  const part = Uint32Array.from({ length: n }, (_, t) => root(weld[idx[t * 3]])), open = new Map(), size = new Map(), T = [], cells = new Map(), C = 0.03
  for (let t = 0; t < n; t++) { size.set(part[t], (size.get(part[t]) ?? 0) + 1); for (let k = 0; k < 3; k++) { const a = weld[idx[t * 3 + k]], b = weld[idx[t * 3 + (k + 1) % 3]]; if (edges.get(a < b ? a * 4294967 + b : b * 4294967 + a) === 1) open.set(part[t], (open.get(part[t]) ?? 0) + 1) } }
  for (let t = 0; t < n; t++) {
    const v = [0, 1, 2].map((k) => { const i = idx[t * 3 + k] * 3; return [pos[i], pos[i + 1], pos[i + 2]] }), u = v[1].map((x, q) => x - v[0][q]), w = v[2].map((x, q) => x - v[0][q]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...c)
    T.push({ v, u, w, n: c.map((x) => x / (l || 1)), area: l / 2 }); if (l < 1e-9) continue
    const lo = [0, 1, 2].map((q) => Math.floor(Math.min(v[0][q], v[1][q], v[2][q]) / C)), hi = [0, 1, 2].map((q) => Math.floor(Math.max(v[0][q], v[1][q], v[2][q]) / C))
    if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 20000) continue
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = x + ',' + y + ',' + z; (cells.get(k) ?? cells.set(k, []).get(k)).push(t) }
  }
  const box = new Map() // how thin a part is, along the direction its largest triangle faces
  for (let t = 0; t < n; t++) { const g = part[t]; if (size.get(g) > 60) continue; const b = box.get(g) ?? box.set(g, { area: 0, n: null, list: [] }).get(g); b.list.push(t); if (T[t].area > b.area) { b.area = T[t].area; b.n = T[t].n } }
  const flat = new Set(); for (const [g, b] of box) { if (!b.n) continue; let lo = Infinity, hi = -Infinity; for (const t of b.list) for (const v of T[t].v) { const d = v[0] * b.n[0] + v[1] * b.n[1] + v[2] * b.n[2]; if (d < lo) lo = d; if (d > hi) hi = d } if (hi - lo < CARD) flat.add(g) }
  const sheet = (g) => (open.get(g) ?? 0) >= size.get(g) * 0.6 && size.get(g) <= 400
  let all = 0, bad = 0; const where = []
  for (let t = 0; t < n; t++) {
    const a = T[t]; if (!(sheet(part[t]) || flat.has(part[t])) || a.area < 2e-6) continue
    all += a.area; const m = [0, 1, 2].map((q) => (a.v[0][q] + a.v[1][q] + a.v[2][q]) / 3); let hit = false
    for (const o of cells.get(m.map((x) => Math.floor(x / C)).join(',')) ?? []) {
      if (part[o] === part[t]) continue; const b = T[o], same = b.n[0] * a.n[0] + b.n[1] * a.n[1] + b.n[2] * a.n[2]; if (same < 0.9 || (open.get(part[o]) && size.get(part[o]) < 3)) continue
      const d = [0, 1, 2].map((q) => b.v[0][q] - m[q]), s = (d[0] * b.n[0] + d[1] * b.n[1] + d[2] * b.n[2]) / same // how far in front of the label the other surface is
      if (s < -NEAR || s > (open.get(part[o]) || flat.has(part[o]) ? NEAR : FRONT)) continue
      const p = [0, 1, 2].map((q) => m[q] + a.n[q] * s - b.v[0][q]), uu = b.u.reduce((x, y, q) => x + y * b.u[q], 0), ww = b.w.reduce((x, y, q) => x + y * b.w[q], 0), uw = b.u.reduce((x, y, q) => x + y * b.w[q], 0), pu = p.reduce((x, y, q) => x + y * b.u[q], 0), pw = p.reduce((x, y, q) => x + y * b.w[q], 0), D2 = uu * ww - uw * uw, r = (pu * ww - pw * uw) / D2, g = (pw * uu - pu * uw) / D2
      if (r >= 0 && g >= 0 && r + g <= 1) { hit = true; break }
    }
    if (hit) { bad += a.area; if (where.length < 4) where.push(m.map((x) => x.toFixed(2)).join(' ')) }
  }
  return { share: all ? bad / all : 0, area: all, where }
}
let failed = 0
for (const s of want) { const [scene, mesh] = s.split(':'), r = check(read(`${dir}/${scene}.glb`, mesh)), sunk = r.share * r.area * 1e4, ok = r.share <= BAR && sunk <= MOST; if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${s}: ${(r.share * 100).toFixed(1)}% of the label area lies on or behind something (bar ${BAR * 100}%), ${sunk.toFixed(0)} cm2 (bar ${MOST}) of ${(r.area * 1e4).toFixed(0)}${r.where.length ? ', e.g. ' + r.where.join(' | ') : ''}`) }
process.exit(failed ? 1 : 0)
