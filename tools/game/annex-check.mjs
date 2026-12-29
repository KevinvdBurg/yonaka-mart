// Do the given rooms belong to the house? node tools/game/annex-check.mjs [--geometry | --light] [--old folder-with-old-game_rooms.glb] [--shots folder] [--rooms other-game_rooms.glb]
//  touch   every room meets the tower's roofs and walls in one line of at least 1.2 m without a gap over 2 cm
//  apart   no two rooms cross each other (checked in pairs, so it holds for every combination)
//  inside  nothing of a room in the bedroom, the shop or on the stairs
//  size    at most 9,000 triangles a room
//  light   the same paint on both sides of a seam is equally bright in the game, within 1.15 times (needs a browser turn)
import { readFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { execFileSync } from 'node:child_process'
import { MeshoptDecoder as D } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { Matrix4, Vector3, Quaternion } from 'three'
await D.ready
const has = (k) => process.argv.includes(k), arg = (k) => (has(k) ? process.argv[process.argv.indexOf(k) + 1] : null), OLD = arg('--old'), ROOMS = ['garden', 'lost', 'tea', 'workshop', 'weaving', 'post', 'lookout']
const LINE = 1.2, GAP = 0.02, MOST = 9000, EVEN = 1.15
/** The boxes of tools/blender/indoor_check.py: the bottom is the floor one stands on. */
const BOXES = { shop: [[-4.4, 0.17, -4.5], [5.1, 3.15, 2.6]], stairwell: [[-0.5, 0.17, -5.8], [5.1, 5.85, -4.5]], landing: [[0.15, 3.17, -4.5], [1.55, 5.85, -1.4]], bedroom: [[-1.47, 3.37, -1.52], [3.17, 6, 2.32]] }
let failed = 0; const say = (ok, name, text) => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(18)} ${text}`) }

/** Every mesh of a model file: { name: Float32Array of triangles, 9 numbers each }, in the coordinates of its scene. */
function read(file) {
  const b = readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), bin = b.subarray(28 + n), out = {}, size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }
  const get = (i) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], e = v.extensions?.EXT_meshopt_compression; let raw, step
    if (e) { raw = new Uint8Array(e.count * e.byteStride); const at = e.byteOffset ?? 0; D.decodeGltfBuffer(raw, e.count, e.byteStride, new Uint8Array(bin.subarray(at, at + e.byteLength)), e.mode, e.filter); step = e.byteStride } else { raw = new Uint8Array(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)); step = v.byteStride }
    const T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5122: Int16Array, 5121: Uint8Array }[a.componentType], k = size[a.type], w = T.BYTES_PER_ELEMENT * k, res = new T(a.count * k); step ??= w
    for (let q = 0; q < a.count; q++) res.set(new T(raw.slice((a.byteOffset ?? 0) + q * step, (a.byteOffset ?? 0) + q * step + w).buffer), q * k)
    if (a.normalized) { const m = { 5123: 65535, 5122: 32767, 5121: 255 }[a.componentType]; return Float32Array.from(res, (x) => x / m) } return res
  }
  for (const node of j.nodes) {
    if (node.mesh === undefined) continue; const m = new Matrix4().compose(new Vector3(...(node.translation ?? [0, 0, 0])), new Quaternion(...(node.rotation ?? [0, 0, 0, 1])), new Vector3(...(node.scale ?? [1, 1, 1]))), v = new Vector3(), list = []
    for (const p of j.meshes[node.mesh].primitives) { const pos = get(p.attributes.POSITION), idx = get(p.indices); for (const i of idx) { v.fromArray(pos, i * 3).applyMatrix4(m); list.push(v.x, v.y, v.z) } }
    out[node.name] = Float32Array.from(list)
  }
  return out
}
/** The rooms before 26 December: small models at fixed points, each on two beams. Kept so that this check can be seen to fail on them. */
function oldRooms(dir) {
  const nooks = { garden: [-1.6, 7.3, 0.55, -0.35, 0.85], lost: [3.2, 7.5, 0.45, 0.4, 0.85], tea: [-0.6, 9.1, -0.15, -0.45, 0.8], workshop: [4.35, 3.75, 0.75, 0.35, 0.85], weaving: [2.1, 9.3, -0.15, 0.4, 0.75], post: [-2.75, 4.0, 1.75, -0.35, 0.8], lookout: [-0.3, 10.8, -0.45, -0.3, 0.75] }, all = read(resolve(dir, 'game_rooms.glb')), v = new Vector3()
  return Object.fromEntries(ROOMS.map((r) => { const [x, y, z, a, k] = nooks[r], m = new Matrix4().makeRotationY(a).scale(new Vector3(k, k, k)).setPosition(x, y, z), t = all['room_' + r].slice(); for (let i = 0; i < t.length; i += 3) v.fromArray(t, i).applyMatrix4(m).toArray(t, i); return [r, t] }))
}
const rooms = OLD ? oldRooms(OLD) : Object.fromEntries(Object.entries(read(arg('--rooms') ?? 'public/models/game_rooms.glb')).map(([k, t]) => [k.replace('room_', ''), t])), house = read('public/models/exterior.glb'), tower = house.tower

// ---- triangles against triangles
const boxOf = (t, i) => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let k = 0; k < 9; k++) { const q = k % 3, v = t[i + k]; if (v < lo[q]) lo[q] = v; if (v > hi[q]) hi[q] = v } return [lo, hi] }
const whole = (t) => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < t.length; i++) { const q = i % 3; if (t[i] < lo[q]) lo[q] = t[i]; if (t[i] > hi[q]) hi[q] = t[i] } return [lo, hi] }
/** The parts a joined mesh was made of: part number and size in metres for each triangle. */
function parts(t) {
  const ids = new Map(), up = [], root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }, id = (i) => { const k = `${Math.round(t[i] * 5000)},${Math.round(t[i + 1] * 5000)},${Math.round(t[i + 2] * 5000)}`; let n = ids.get(k); if (n === undefined) { ids.set(k, (n = up.length)); up.push(n) } return n }
  const first = []; for (let i = 0; i < t.length; i += 9) { const a = id(i), b = id(i + 3), c = id(i + 6); first.push(a); up[root(a)] = root(b); up[root(b)] = root(c) }
  const box = new Map(); for (let i = 0; i < t.length; i += 9) { const g = root(first[i / 9]), [lo, hi] = boxOf(t, i), b = box.get(g); if (!b) box.set(g, [lo, hi]); else for (let q = 0; q < 3; q++) { b[0][q] = Math.min(b[0][q], lo[q]); b[1][q] = Math.max(b[1][q], hi[q]) } }
  return first.map((f) => { const [lo, hi] = box.get(root(f)); return Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) })
}
function pierce(t, i, a, b, out) { // where the line a-b goes through triangle i
  const x0 = t[i], y0 = t[i + 1], z0 = t[i + 2], ux = t[i + 3] - x0, uy = t[i + 4] - y0, uz = t[i + 5] - z0, wx = t[i + 6] - x0, wy = t[i + 7] - y0, wz = t[i + 8] - z0, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
  const px = dy * wz - dz * wy, py = dz * wx - dx * wz, pz = dx * wy - dy * wx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-12) return
  const sx = a[0] - x0, sy = a[1] - y0, sz = a[2] - z0, u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) return
  const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) return
  const k = (wx * qx + wy * qy + wz * qz) / det; if (k >= 0 && k <= 1) out.push([a[0] + dx * k, a[1] + dy * k, a[2] + dz * k])
}
/** All the lines in which two sets of triangles cut each other. `use` may leave out triangles of the second. */
function cuts(A, B, use = () => true) {
  const C = 0.2, cells = new Map(), [lo, hi] = whole(A), found = [], pt = (t, i) => [t[i], t[i + 1], t[i + 2]]
  const each = ([a, b], f) => { for (let x = Math.floor(a[0] / C); x <= Math.floor(b[0] / C); x++) for (let y = Math.floor(a[1] / C); y <= Math.floor(b[1] / C); y++) for (let z = Math.floor(a[2] / C); z <= Math.floor(b[2] / C); z++) f((x + 500) * 1e6 + (y + 500) * 1e3 + z + 500) }
  const clip = ([a, b]) => [a.map((v, q) => Math.max(v, lo[q] - C)), b.map((v, q) => Math.min(v, hi[q] + C))]
  for (let i = 0; i < B.length; i += 9) { const b = boxOf(B, i); if (b[0].some((v, q) => v > hi[q]) || b[1].some((v, q) => v < lo[q]) || !use(i / 9)) continue; each(clip(b), (k) => { const l = cells.get(k); if (l) l.push(i); else cells.set(k, [i]) }) }
  for (let i = 0; i < A.length; i += 9) {
    const a = boxOf(A, i), seen = new Set(); each(a, (k) => { for (const j of cells.get(k) ?? []) seen.add(j) })
    for (const j of seen) { const b = boxOf(B, j); if (a[0].some((v, q) => v > b[1][q]) || a[1].some((v, q) => v < b[0][q])) continue; const p = []; for (let k = 0; k < 3; k++) { pierce(B, j, pt(A, i + k * 3), pt(A, i + ((k + 1) % 3) * 3), p); pierce(A, i, pt(B, j + k * 3), pt(B, j + ((k + 1) % 3) * 3), p) } if (p.length > 1) found.push([p[0], p.at(-1)]) }
  }
  return found
}
/** The longest line: pieces that lie within GAP of each other are one. Its length is the distance between its two far ends. */
function longest(lines) {
  const pts = []; for (const [a, b] of lines) { const n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / (GAP / 2))); let was = -1; for (let i = 0; i <= n; i++) { pts.push({ p: a.map((v, q) => v + ((b[q] - v) * i) / n), up: pts.length, was }); was = pts.length - 1 } }
  const root = (i) => { while (pts[i].up !== i) i = pts[i].up = pts[pts[i].up].up; return i }, cells = new Map(), at = (p) => p.map((v) => Math.floor(v / GAP))
  pts.forEach((o, i) => { if (o.was >= 0) pts[root(i)].up = root(o.was); const [x, y, z] = at(o.p); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const j of cells.get(`${x + a},${y + b},${z + c}`) ?? []) if (Math.hypot(...pts[j].p.map((v, q) => v - o.p[q])) <= GAP) pts[root(i)].up = root(j); const k = `${x},${y},${z}`; (cells.get(k) ?? cells.set(k, []).get(k)).push(i) })
  const box = new Map(); pts.forEach((o, i) => { const g = root(i), b = box.get(g) ?? box.set(g, [[...o.p], [...o.p]]).get(g); o.p.forEach((v, q) => { b[0][q] = Math.min(b[0][q], v); b[1][q] = Math.max(b[1][q], v) }) })
  let best = 0; for (const [lo, hi] of box.values()) best = Math.max(best, Math.hypot(...lo.map((v, q) => hi[q] - v))); return best
}
function geometry() {
  const large = parts(tower)
  for (const r of ROOMS) { const mine = parts(rooms[r]), keep = []; for (let i = 0; i < mine.length; i++) if (mine[i] >= LINE) keep.push(...rooms[r].subarray(i * 9, i * 9 + 9)) // twigs and pots that touch something do not count, only walls, roofs and timbers
    const l = longest(cuts(Float32Array.from(keep), tower, (t) => large[t] >= LINE)); say(l >= LINE, 'touch ' + r, `${l.toFixed(2)} m without a gap (at least ${LINE})`) }
  for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) { const c = cuts(rooms[ROOMS[i]], rooms[ROOMS[j]]); if (c.length) { const [lo, hi] = whole(c.flat(2)); say(false, 'apart', `${ROOMS[i]} and ${ROOMS[j]} cross in ${c.length} places, x ${lo[0].toFixed(2)}..${hi[0].toFixed(2)} y ${lo[1].toFixed(2)}..${hi[1].toFixed(2)} z ${lo[2].toFixed(2)}..${hi[2].toFixed(2)}`) } else if (i === 0 && j === 6) say(true, 'apart', 'pairs looked at: 21') }
  // the box of the bedroom is higher than its sloping roof near the eaves: the foot of a wall that ends in the tiles, less than 12 cm under their top, is not in the room
  const up = tree(tower), tiled = (p) => { const h = up(p, [p[0], p[1] + 0.12, p[2]]); return h.which >= 0 && h.far <= 1 }
  for (const [name, [lo, hi]] of Object.entries(BOXES)) for (const r of ROOMS) {
    let bad = 0; const t = rooms[r]
    for (let i = 0; i < t.length; i += 9) { const [a, b] = boxOf(t, i); if (a.some((v, q) => v > hi[q] - 0.01) || b.some((v, q) => v < lo[q] + 0.01)) continue; let hit = false; for (let u = 0; u <= 12 && !hit; u++) for (let v = 0; u + v <= 12 && !hit; v++) { const p = [0, 1, 2].map((q) => t[i + q] + ((t[i + 3 + q] - t[i + q]) * u + (t[i + 6 + q] - t[i + q]) * v) / 12); hit = p.every((x, q) => x > lo[q] + 0.01 && x < hi[q] - 0.01) && !tiled(p) }; if (hit) bad++ }
    if (bad) say(false, 'inside ' + name, `${bad} triangles of ${r}`); else if (r === 'lookout') say(true, 'inside ' + name, 'nothing more')
  }
  for (const r of ROOMS) say(rooms[r].length / 9 <= MOST, 'size ' + r, `${rooms[r].length / 9} triangles (at most ${MOST})`)
}

// ---- light: the same paint on a room and on the box of the tower beside it, facing the same way and sheltered alike.
// A patch lies on one flat face: frame of its box in exterior.py or game_rooms.py [x, y, z, turn, lean] (Blender street coordinates), then x from..to, depth, z from..to in that frame.
const STREET = [0, 0, 0, 0, 0], CREAM = [0.4, 0.85, 6.65, -5, 1.8], RAIL = [3.3, 0.35, 6.5, 8, 3.5], TOP = [1.1, 0.75, 9.3, 6, -2.2], CROWN = [0.6, 0.75, 11.55, -7, 2.8], TEA = [-0.71, 0.55, 8.5, -3, -1], POST = [-2.43, -1.78, 0, 1.5, 0]
const PATCH = {
  garden: [['wall below the window', [STREET, -2.95, -1.1, -1.42, 6.42, 6.62], [CREAM, -1.3, 1.3, -1.15, 0.16, 0.36]], ['timber under the eave', [STREET, -3.0, -1.1, -1.505, 7.45, 7.55], [CREAM, -1.4, 1.4, -1.225, 1.83, 1.95]]],
  lost: [['timber under the gable', [RAIL, -0.75, 0.75, -0.745, 2.91, 3.01], [CREAM, -1.4, 1.4, -1.225, 1.83, 1.95]]],
  tea: [['timber under the gable', [TEA, -0.6, 0.6, -0.775, 1.45, 1.55], [CREAM, -1.4, 1.4, -1.225, 1.83, 1.95]]],
  workshop: [['corner posts', [STREET, 4.56, 4.68, -2.38, 4.3, 4.68], [STREET, 3.34, 3.44, -2.535, 4.3, 5.1]]],
  weaving: [['corner posts', [TOP, 1.15, 1.25, -0.69, 2.1, 2.5], [CROWN, 0.58, 0.7, -0.705, 0.2, 1.05]]],
  post: [['timber under the eave', [POST, -0.7, 0.7, -0.805, 4.9, 5.02], [STREET, -1.6, 3.2, -2.555, 5.28, 5.42]]],
  lookout: [['timber at the deck', [CROWN, -0.6, 0.6, -0.655, 1.94, 2.04], [CROWN, -0.65, 0.65, -0.725, 1.08, 1.2]]],
}
const placed = ([x, y, z, turn, lean], p) => { const r = Math.PI / 180, a = Math.cos(lean * r), b = Math.sin(lean * r), c = Math.cos(turn * r), d = Math.sin(turn * r), X = p[0] * a + p[2] * b, Z = -p[0] * b + p[2] * a; return [x + X * c - p[1] * d, z + Z, -(y + X * d + p[1] * c)] }
function tree(t) { // boxes in boxes over all triangles, to know what the camera sees first
  const n = t.length / 9, id = Uint32Array.from({ length: n }, (_, i) => i), mid = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) mid[i * 3 + q] = (t[i * 9 + q] + t[i * 9 + 3 + q] + t[i * 9 + 6 + q]) / 3
  const make = (a, b) => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let k = a; k < b; k++) { const [l, h] = boxOf(t, id[k] * 9); for (let q = 0; q < 3; q++) { if (l[q] < lo[q]) lo[q] = l[q]; if (h[q] > hi[q]) hi[q] = h[q] } } if (b - a <= 8) return { lo, hi, a, b }; const d = hi.map((v, q) => v - lo[q]), q = d.indexOf(Math.max(...d)); id.subarray(a, b).sort((x, y) => mid[x * 3 + q] - mid[y * 3 + q]); const m = (a + b) >> 1; return { lo, hi, l: make(a, m), r: make(m, b) } }
  const top = make(0, n)
  return (from, to) => { let best = 1.5, which = -1; const walk = (o) => { let t0 = 0, t1 = best; for (let q = 0; q < 3; q++) { const d = to[q] - from[q] || 1e-9; let x = (o.lo[q] - from[q]) / d, y = (o.hi[q] - from[q]) / d; if (x > y) [x, y] = [y, x]; t0 = Math.max(t0, x); t1 = Math.min(t1, y) } if (t0 > t1) return; if (o.l) { walk(o.l); walk(o.r); return } for (let k = o.a; k < o.b; k++) { const p = []; pierce(t, id[k] * 9, from, to.map((v, q) => from[q] + (v - from[q]) * best), p); if (p.length) { best *= Math.hypot(...p[0].map((v, q) => v - from[q])) / (Math.hypot(...to.map((v, q) => v - from[q])) * best); which = id[k] } } }; walk(top); return { far: which < 0 ? Infinity : best, which } }
}
async function light() {
  const L = await import('../play/lib.mjs'), dir = resolve(arg('--shots') ?? 'captures/tmp/annex-check'), g = await L.game({ width: 960, height: 755 }), names = Object.keys(house), all = [...names.map((k) => house[k]), ...ROOMS.map((r) => rooms[r])], ends = []; let n = 0; for (const t of all) ends.push((n += t.length / 9))
  const joined = new Float32Array(n * 9); { let i = 0; for (const t of all) { joined.set(t, i); i += t.length } } const cast = tree(joined), kind = (t) => { const i = ends.findIndex((e) => t < e); return i < names.length ? names[i] : 'room ' + ROOMS[i - names.length] }
  const views = { owner: [{ x: 0.1, z: 12 }, 0, 20], left: [{ x: -4.6, z: 10.4 }, -24, 28], right: [{ x: 5.4, z: 10.4 }, 24, 28], near: [{ x: 2.4, z: 8.4 }, -14, 32] }, HALO = { workshop: ['near'] }, lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) // from further off the halo of the shop's lantern lies over the workshop
  const look = async (p, mood, gate) => {
    const OWN = {}, sums = Object.fromEntries(ROOMS.map((r) => [r, {}]))
    for (const [v, [s, yaw, pitch]] of Object.entries(views)) {
      await L.stand(p, s, yaw, pitch); await p.waitForTimeout(400); await L.stand(p, s, yaw, pitch); const file = `${dir}/${mood}-${v}.png`; await L.shot(p, file)
      const cam = await p.evaluate(() => { const c = window.__game.camera; c.updateMatrixWorld(); return { view: [...c.matrixWorldInverse.elements], proj: [...c.projectionMatrix.elements], at: [c.matrixWorld.elements[12], c.matrixWorld.elements[13], c.matrixWorld.elements[14]] } }), m = new Matrix4().fromArray(cam.proj).multiply(new Matrix4().fromArray(cam.view)), px = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1e8 })
      const sample = ([f, x0, x1, depth, z0, z1], want) => {
        const out = []
        for (let i = 0; i <= 80; i++) for (let j = 0; j <= 8; j++) {
          const w = placed(f, [x0 + ((x1 - x0) * i) / 80, depth, z0 + ((z1 - z0) * j) / 8]), h = cast(cam.at, w); if (h.which < 0 || kind(h.which) !== want || Math.abs(h.far - 1) * Math.hypot(...w.map((q, k) => q - cam.at[k])) > 0.06) continue
          const q = new Vector3(...w).applyMatrix4(m), x = Math.round((q.x + 1) * 480), y = Math.round((1 - q.y) * 377.5); if (x < 0 || y < 0 || x > 959 || y > 754) continue
          const o = (y * 960 + x) * 3; out.push(0.3 * lin(px[o] / 255) + 0.55 * lin(px[o + 1] / 255) + 0.15 * lin(px[o + 2] / 255))
        }
        return out.sort((x, y) => x - y)
      }
      for (const [k, f] of Object.entries({ 'bedroom house': [STREET, -1.6, 3.2, -2.555, 5.28, 5.42], 'wide room': [CREAM, -1.4, 1.4, -1.225, 1.83, 1.95], 'balcony room': [RAIL, -0.8, 0.8, -0.925, 1.43, 1.55], 'upper room': [TOP, -1, 1, -0.975, 1.48, 1.6], 'top room': [CROWN, -0.65, 0.65, -0.725, 1.08, 1.2] })) { const a = sample(f, 'tower'); if (a.length >= 25) (OWN[k] ??= []).push(a[a.length >> 1]) }
      for (const r of ROOMS) if (!HALO[r] || HALO[r].includes(v)) for (const [paint, mine, near] of PATCH[r]) { const a = sample(mine, 'room ' + r), b = sample(near, 'tower'); (sums[r][paint] ??= []).push([a[a.length >> 1], b[b.length >> 1], v, a.length, b.length]) }
    }
    for (const r of ROOMS) for (const [paint, all] of Object.entries(sums[r])) {
      const s = all.filter((q) => q[3] >= 25 && q[4] >= 25); if (!s.length) { say(false, `${mood} ${r}`, `${paint}: not in view, nothing measured (${all.map((q) => q.slice(2).join(' ')).join(', ')})`); continue }
      const k = Math.exp(s.reduce((q, [a, b]) => q + Math.log(a / b), 0) / s.length), ok = Math.max(k, 1 / k) <= EVEN, text = `${paint}: room/tower ${k.toFixed(2)} (${s.map(([a, b, v, n, m]) => `${v} ${a.toFixed(4)}/${b.toFixed(4)} n ${n}/${m}`).join(', ')})`
      if (gate) say(ok, `${mood} ${r}`, text); else console.log(`${ok ? 'ok  ' : 'NOTE'}  ${(mood + ' ' + r).padEnd(18)} ${text}`)
    }
    const own = Object.entries(OWN).map(([k, l]) => `${k} ${(l.sort((a, b) => a - b)[l.length >> 1] ?? NaN).toFixed(4)}`); console.log(`      ${mood}: the tower against itself, timber under the eaves: ${own.join(', ')}`)
  }
  const dress = async (p, wait, change) => { await p.evaluate(async ([r, c]) => { const s = window.__game.state; s.rooms = r; Object.assign(s, c); if ('fx' in s && c && 'fx' in c) void window.__game.look.fx(c.fx || 'clear', true); await window.__game.go('street') }, [ROOMS, change ?? {}]); await p.waitForTimeout(wait) }
  try {
    const [p, q] = [await g.page({ night: 1, weather: 'clear' }), await g.page({ night: 1, skip: 'dawn' })]
    await dress(p, 1200); await look(p, 'dusk', true); await dress(q, 1200); await look(q, 'dawn', true); await dress(p, 2500, { fx: 'blackout' }); await look(p, 'dark', false); await dress(p, 4000, { fx: '', weather: 'snow' }); await look(p, 'snow', false)
    say(!g.errors.length, 'errors', g.errors.length ? g.errors.slice(0, 3).join(' | ') : 'none in the browser')
  } finally { await g.close() }
}
if (!has('--light')) geometry()
if (!has('--geometry') && !OLD) await light()
console.log(failed ? `annex-check: ${failed} FAILED` : 'annex-check: all PASS'); process.exit(failed ? 1 : 0)
