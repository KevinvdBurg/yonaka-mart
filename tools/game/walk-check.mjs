// Does anybody in the shop walk through the furniture? Every walk between two stands, and in from the door. node tools/game/walk-check.mjs [--straight]
// --straight checks the old way of walking, in one straight line. That must fail.
// Every walk again with each bought thing on its own and with all of them. Their size is read from the models here, not taken from walk.ts.
import { readFileSync } from 'node:fs'
import * as walking from '../../src/game/walk.ts'
import { MeshoptDecoder } from '../../node_modules/three/examples/jsm/libs/meshopt_decoder.module.js'
const { route, shopFloor, MARGIN } = walking
const straight = process.argv.includes('--straight'), { bounds, solid, low, stands } = shopFloor, all = [...solid, ...low], LEAST = 0.2
const spots = { ...Object.fromEntries(Object.entries(stands).map(([k, p]) => [k, [p[0], p[2]]])), 'doorstep': [0, 3.5], 'aisle, right': [0.36, 1.3], 'aisle, left': [-0.36, 1.3] }
const dist = (b, x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3])), gap = (x, z) => Math.min(...all.map((b) => dist(b, x, z)))
const walk = (a, b, owned = []) => (straight ? [b] : walking.wayTo(a, b, owned))

/** The outline on the floor of each bought thing that stands on it: every corner of its model, where places.ts puts it. */
async function measure() {
  await MeshoptDecoder.ready
  const file = readFileSync(new URL('../../public/models/game_props.glb', import.meta.url)), size = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + size).toString()), bin = file.subarray(28 + size)
  const places = readFileSync(new URL('../../src/game/places.ts', import.meta.url), 'utf8').split('wareSpots')[1].split('export function wareProp')[0], out = {}
  for (const [, id, px, py, pz, turn] of places.matchAll(/(\w+): \[\[([^,]+), ([^,]+), ([^\]]+)\], ([^\]]+)\]/g)) {
    if (+py > 0 || id === 'rug') continue // on the counter, a shelf or a wall; or flat
    const t = Function('return ' + turn)(), node = j.nodes.find((n) => n.name === 'buy_' + id), box = [Infinity, Infinity, -Infinity, -Infinity]
    for (const p of j.meshes[node.mesh].primitives) {
      const a = j.accessors[p.attributes.POSITION], x = j.bufferViews[a.bufferView].extensions.EXT_meshopt_compression, raw = new Uint8Array(x.count * x.byteStride)
      MeshoptDecoder.decodeGltfBuffer(raw, x.count, x.byteStride, bin.subarray(x.byteOffset, x.byteOffset + x.byteLength), x.mode, x.filter); const f = new Float32Array(raw.buffer)
      for (let i = 0; i < a.count; i++) { const o = ((a.byteOffset ?? 0) + i * x.byteStride) / 4, u = f[o], w = f[o + 2], X = +px + u * Math.cos(t) + w * Math.sin(t), Z = +pz - u * Math.sin(t) + w * Math.cos(t); box[0] = Math.min(box[0], X); box[1] = Math.min(box[1], Z); box[2] = Math.max(box[2], X); box[3] = Math.max(box[3], Z) }
    }
    out[id] = box
  }
  return out
}
const wares = await measure()
/** One sits on the bench by the window: only the stretches onto it and along it may lie in its box. Along it one passes close behind the kotatsu, but never through it. */
const BENCH = solid.at(-1), stretches = (name, set) => (!(name in SITS) ? 0 : name === 'seat' && set.includes('kotatsu') ? 2 : 1)
const SITS = { seat: 'kotatsu', bench: 'kotatsu' }
let bad = 0, n = 0, least = Infinity, longest = 0, detour = ''; const names = Object.keys(spots), seen = []
for (const p of names) for (const q of names) {
  if (p === q) continue; n++
  const a = spots[p], b = spots[q], way = [a, ...walk(a, b)], end = way.at(-1), len = way.slice(1).reduce((s, c, i) => s + Math.hypot(c[0] - way[i][0], c[1] - way[i][1]), 0)
  const problems = []; if (end[0] !== b[0] || end[1] !== b[1]) problems.push('ends somewhere else')
  // points every centimetre. Close to a thing is only allowed at an end that is itself close to it: from there until the margin is reached once
  const line = []; for (let i = 1; i < way.length; i++) { const u = way[i - 1], v = way[i], m = Math.max(1, Math.ceil(Math.hypot(v[0] - u[0], v[1] - u[1]) / 0.01)); for (let k = i > 1 ? 1 : 0; k <= m; k++) line.push([u[0] + ((v[0] - u[0]) * k) / m, u[1] + ((v[1] - u[1]) * k) / m, i]) }
  const sits = (k) => line[k][2] <= stretches(p, []) || line[k][2] > way.length - 1 - stretches(q, []), gapAt = (k) => (sits(k) ? Math.min(...all.filter((s) => s !== BENCH).map((s) => dist(s, line[k][0], line[k][1]))) : gap(line[k][0], line[k][1]))
  let i = 0, j = line.length - 1; if (gapAt(0) < LEAST) while (i < j && gapAt(i) < LEAST && i < 45) i++; if (gapAt(j) < LEAST) while (j > i && gapAt(j) < LEAST && line.length - j < 45) j--
  let worst = Infinity; for (let k = i; k <= j; k++) worst = Math.min(worst, gapAt(k)); if (worst < LEAST) problems.push(`${worst.toFixed(2)} m from a solid`); least = Math.min(least, worst)
  if (line.some(([x, z], k) => solid.some((s) => dist(s, x, z) === 0 && !(s === BENCH && sits(k))))) problems.push('through the furniture')
  if (line.some(([x, z]) => x < bounds[0] || x > bounds[2] || z < bounds[1] || z > bounds[3] + 0.1)) problems.push('outside the shop')
  const more = len / Math.hypot(a[0] - b[0], a[1] - b[1]); if (more > longest) { longest = more; detour = `${p} to ${q}` }
  if (problems.length) { bad++; if (p < q || !seen.includes(q + p)) { seen.push(p + q); console.log(`  ${p} to ${q}: ${problems.join(', ')}`) } }
}
let odd = 0
{ // corners touched exactly, and nowhere to go
  const box = [[0, 0, 1, 1]], room = [-3, -3, 4, 4]
  if (route([-MARGIN, -1], [-MARGIN, 2], box, room).length !== 1) { odd++; console.log('  a line that only touches the margin counts as blocked') }
  if (route([0.5, -1], [0.5, 2], box, room).length !== 3) { odd++; console.log('  not round one box in two corners') }
  const shut = [[-1, -1, 2, -0.5], [-1, 1.5, 2, 2], [-1, -1, -0.5, 2], [1.5, -1, 2, 2]], r = route([0.5, 0.5], [3, 3], shut, room); if (r.length !== 1 || r[0][0] !== 3) { odd++; console.log('  somebody shut in never arrives') }
}
const t = performance.now(); let k = 0; for (let r = 0; r < 20; r++) for (const p of names) for (const q of names) if (p !== q) { walking.wayTo(spots[p], spots[q], []); k++ } const ms = (performance.now() - t) / k
const first = performance.now(); route(spots.counter, spots.seat, all.slice(), bounds); const cold = performance.now() - first
let ware = 0, wn = 0, wleast = Infinity
const note = (text) => { ware++; if (ware <= 25) console.log('  ' + text) }
for (const [id, m] of Object.entries(wares)) {
  const b = walking.wareBoxes?.[id]; if (!b) { note(`${id}: walk.ts has no box for it`); continue }
  const inside = Math.max(b[0] - m[0], b[1] - m[1], m[2] - b[2], m[3] - b[3]), loose = Math.max(m[0] - b[0], m[1] - b[1], b[2] - m[2], b[3] - m[3])
  if (inside > 0.01 || loose > 0.03) note(`${id}: the box is ${b.join(', ')}, the model ${m.map((v) => v.toFixed(3)).join(', ')}`)
}
const sets = [...Object.keys(wares).map((id) => [id]), Object.keys(wares)]
for (const set of sets) {
  const label = set.length > 1 ? 'everything' : set[0], boxes = [...all, ...set.map((id) => wares[id])]
  for (const name of Object.keys(shopFloor.stands)) for (const id of set) if (SITS[name] !== id && dist(wares[id], ...spots[name]) < MARGIN - 0.005) note(`${label}: the stand ${name} is ${dist(wares[id], ...spots[name]).toFixed(2)} m from the ${id}`)
  for (const p of names) for (const q of names) {
    if (p === q) continue; wn++
    const a = spots[p], b = spots[q], way = [a, ...walk(a, b, set)], end = way.at(-1), problems = []
    if (end[0] !== b[0] || end[1] !== b[1]) problems.push('ends somewhere else')
    const line = []; for (let i = 1; i < way.length; i++) { const u = way[i - 1], v = way[i], m = Math.max(1, Math.ceil(Math.hypot(v[0] - u[0], v[1] - u[1]) / 0.01)); for (let k = i > 1 ? 1 : 0; k <= m; k++) line.push([u[0] + ((v[0] - u[0]) * k) / m, u[1] + ((v[1] - u[1]) * k) / m, i]) }
    let i = 0, j = line.length - 1
    const sits = (k) => line[k][2] <= stretches(p, set) || line[k][2] > way.length - 1 - stretches(q, set)
    const g = (k) => Math.min(...boxes.filter((s) => !sits(k) || (s !== BENCH && s !== wares.kotatsu)).map((s) => dist(s, line[k][0], line[k][1])))
    if (g(i) < LEAST) while (i < j && g(i) < LEAST && i < 45) i++; if (g(j) < LEAST) while (j > i && g(j) < LEAST && line.length - j < 45) j--
    let worst = Infinity; for (let k = i; k <= j; k++) worst = Math.min(worst, g(k)); if (worst < LEAST) problems.push(`${worst.toFixed(2)} m from a solid`); wleast = Math.min(wleast, worst)
    const hard = [...solid, ...set.map((id) => wares[id])]; if (line.some(([x, z], k) => hard.some((s) => !(s === BENCH && sits(k)) && dist(s, x, z) === 0))) problems.push('through the furniture')
    if (line.some(([x, z]) => x < bounds[0] || x > bounds[2] || z < bounds[1] || z > bounds[3] + 0.1)) problems.push('outside the shop')
    if (problems.length) note(`${label}: ${p} to ${q}: ${problems.join(', ')}`)
  }
}
// The player: stopped by each bought thing, never held by one that appears where they stand, and every stand still within reach on foot from behind the counter.
const R = 0.24, STEP = 0.05, held = (boxes, x, z) => boxes.some((s) => x > s[0] - R && x < s[2] + R && z > s[1] - R && z < s[3] + R)
const flood = (boxes) => {
  const seen = new Set(), todo = [[Math.round(0.1 / STEP), Math.round(-2.45 / STEP)]], out = []
  while (todo.length) { const [i, j] = todo.pop(), x = i * STEP, z = j * STEP, k = i + ',' + j; if (seen.has(k)) continue; seen.add(k); if (x < bounds[0] || x > bounds[2] || z < bounds[1] || z > bounds[3] || held(boxes, x, z)) continue; out.push([x, z]); todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]) }
  return out
}
const reach = (cells, p) => Math.min(...cells.map(([x, z]) => Math.hypot(x - p[0], z - p[1]))), bare = flood(solid); let preach = 0
for (const set of sets) {
  const label = set.length > 1 ? 'everything' : set[0], mine = [...solid]; walking.underfoot?.(mine, set, 0.1, -2.45)
  for (const id of set) if (!held(mine, (wares[id][0] + wares[id][2]) / 2, (wares[id][1] + wares[id][3]) / 2)) note(`${label}: the player walks through the ${id}`)
  for (const id of set) { const x = (wares[id][0] + wares[id][2]) / 2, z = (wares[id][1] + wares[id][3]) / 2, under = [...mine]; walking.underfoot?.(under, set, x, z); if (walking.wareBoxes && under.includes(walking.wareBoxes[id])) note(`${label}: whoever stands where the ${id} appears is stuck`) }
  const cells = flood(mine)
  for (const [name, p] of Object.entries(shopFloor.stands)) { if (SITS[name]) continue; const more = reach(cells, [p[0], p[2]]) - reach(bare, [p[0], p[2]]); preach = Math.max(preach, more); if (more > 0.3) note(`${label}: the player gets ${more.toFixed(2)} m less close to ${name}`) }
}
console.log(`with bought things (${Object.keys(wares).join(', ')}): ${wn} walks, ${ware} wrong, closest ${wleast.toFixed(3)} m, the player loses at most ${preach.toFixed(2)} m to a stand`)
const ok = !bad && !odd && !ware && ms < 1 && cold < 1; console.log(`${n} walks, ${bad} wrong, closest ${least.toFixed(3)} m, longest detour ${longest.toFixed(2)}x (${detour}), ${ms.toFixed(4)} ms a walk, ${cold.toFixed(2)} ms the first`); console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1)
