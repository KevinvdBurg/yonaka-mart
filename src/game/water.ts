// The stream under the moss bridge, painted: flat bands with brushed borders, few colours, about eight drawings a second.
//
// Place coordinates of the bridge. From tools/blender/scenes/game_bridge.py: the stream runs along x and downstream is +x (it
// "runs into the sea beyond x = 18"), its middle is z = -bend(x), the mesh `water` is 3.2 m wide and lies at y = -.35,
// dropping .05 per metre past x = 15. Where the banks and the stones are is not copied from there: it is measured from the
// ground meshes when the place is built (bedOf), so a new bake of the banks moves the shallows, the foam and the wakes with it.
import * as THREE from 'three/webgpu'
import { atan, color, float, hash, max, min, mix, mx_noise_float, positionGeometry, positionLocal, smoothstep, step, texture, time, uniform, vec2, vec3 } from 'three/tsl'
import { cameraPlace, perPlace, placeToStreet, positionPlace } from '../engine/frame'
import type { LightMix } from '../engine/painted'
import { propTint } from './props'
import { morning as dawn } from './places'

type N = any
const X0 = -21, X1 = 21, HALF = 1.6, LEVEL = -0.35, CELL = 0.05
const bend = (x: number) => -0.045 * Math.max(0, -x - 8.5) ** 2 + 0.03 * Math.max(0, x - 10) ** 2
const bendNode = (x: N): N => x.negate().sub(8.5).max(0).pow(2).mul(-0.045).add(x.sub(10).max(0).pow(2).mul(0.03))
const level = (x: number) => LEVEL - Math.max(0, x - 15) * 0.05
const levelNode = (x: N): N => float(LEVEL).sub(x.sub(15).max(0).mul(0.05))

const STEPS = [1, 0, -1, 0, 0, 1, 0, -1], ASIDE = CELL, ASKEW = Math.hypot(1, 1) * CELL

export type Stone = { x: number; a: number; r: number }

/** The bed under the water, seen from above, on a grid of (along the stream, across it): how deep, and how far from dry land. */
function bedOf(mesh: THREE.Mesh, ground: THREE.Object3D[]) {
  const nx = Math.round((X1 - X0) / CELL) + 1, ny = Math.round((HALF * 2) / CELL) + 1, top = new Float32Array(nx * ny).fill(-9)
  const root = mesh.parent!; root.updateWorldMatrix(true, true)
  const back = root.matrixWorld.clone().invert(), m = new THREE.Matrix4(), p = new THREE.Vector3()
  for (const o of ground) {
    if (!(o instanceof THREE.Mesh)) continue
    const pos = o.geometry.attributes.position!, index = o.geometry.index?.array, count = index ? index.length : pos.count
    m.multiplyMatrices(back, o.matrixWorld)
    const at3 = new Float64Array(pos.count * 3) // every corner once: triangles share them, and this runs while somebody may be playing
    for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i).applyMatrix4(m); at3[i * 3] = p.x; at3[i * 3 + 1] = p.y; at3[i * 3 + 2] = p.z }
    for (let t = 0; t < count; t += 3) {
      const a = (index ? index[t]! : t) * 3, b = (index ? index[t + 1]! : t + 1) * 3, c = (index ? index[t + 2]! : t + 2) * 3
      // only what lies or stands low in the stream: blades, the arch and the trees reach higher than any stone here
      const ax = at3[a]!, bx = at3[b]!, cx = at3[c]!, ay = at3[a + 1]!, by = at3[b + 1]!, cy = at3[c + 1]!, high = Math.max(ay, by, cy), mid = (ax + bx + cx) / 3
      if (high > level(mid) + 0.45 || mid < X0 - 1 || mid > X1 + 1) continue
      if (Math.abs(mid) < 1.15 && high > level(mid) + 0.1) continue // the underside of the arch is not land
      const u0 = (ax - X0) / CELL, u1 = (bx - X0) / CELL, u2 = (cx - X0) / CELL, v0 = (at3[a + 2]! + bend(ax) + HALF) / CELL, v1 = (at3[b + 2]! + bend(bx) + HALF) / CELL, v2 = (at3[c + 2]! + bend(cx) + HALF) / CELL
      const area = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0)
      if (area >= -1e-6) continue // seen from below, or edge on
      const i0 = Math.max(0, Math.ceil(Math.min(u0, u1, u2))), i1 = Math.min(nx - 1, Math.floor(Math.max(u0, u1, u2)))
      const j0 = Math.max(0, Math.ceil(Math.min(v0, v1, v2))), j1 = Math.min(ny - 1, Math.floor(Math.max(v0, v1, v2)))
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const w1 = ((i - u0) * (v2 - v0) - (u2 - u0) * (j - v0)) / area, w2 = ((u1 - u0) * (j - v0) - (i - u0) * (v1 - v0)) / area
        if (w1 < -0.01 || w2 < -0.01 || w1 + w2 > 1.01) continue
        const h = ay + (by - ay) * w1 + (cy - ay) * w2, at = j * nx + i
        if (h > top[at]!) top[at] = h
      }
    }
  }
  const depth = new Float32Array(nx * ny)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) depth[j * nx + i] = top[j * nx + i]! < -8 ? 0.47 : level(X0 + i * CELL) - top[j * nx + i]!

  // dry land that hangs together with a side of the strip is bank; everything else that is dry stands in the water
  const bank = new Uint8Array(nx * ny), seen = new Uint8Array(nx * ny)
  const flood = (start: number, mark: Uint8Array, fits: (at: number) => boolean) => {
    const cells = [start]; mark[start] = 1
    for (let k = 0; k < cells.length; k++) {
      const i = cells[k]! % nx, j = (cells[k]! / nx) | 0
      for (let q = 0; q < 4; q++) {
        const u = i + STEPS[q * 2]!, v = j + STEPS[q * 2 + 1]!, at = v * nx + u
        if (u >= 0 && v >= 0 && u < nx && v < ny && !mark[at] && fits(at)) { mark[at] = 1; cells.push(at) }
      }
    }
    return cells
  }
  for (let at = 0; at < nx * ny; at++) if (!bank[at] && depth[at]! <= 0 && Math.abs(((at / nx) | 0) * CELL - HALF) > 1.42) flood(at, bank, (b) => depth[b]! <= 0)

  // stones: what breaks the surface, or nearly, and is not bank
  const stones: Stone[] = []
  for (let start = 0; start < nx * ny; start++) {
    if (seen[start] || bank[start] || depth[start]! > 0.035) continue
    const cells = flood(start, seen, (b) => !bank[b] && depth[b]! <= 0.035)
    if (cells.length < 4) continue
    let x = 0, a = 0
    for (const c of cells) { x += X0 + (c % nx) * CELL; a += ((c / nx) | 0) * CELL - HALF }
    x /= cells.length; a /= cells.length
    if (x < 15 && Math.abs(a) < 1.3) stones.push({ x, a, r: Math.min(0.3, Math.max(0.08, Math.sqrt((cells.length * CELL * CELL) / Math.PI))) })
  }

  // distance to the bank (the stones are not banks: they get their own foam)
  const far = new Float32Array(nx * ny)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const at = j * nx + i; far[at] = bank[at] || j === 0 || j === ny - 1 ? 0 : 9 }
  const near = (at: number, i: number, j: number, di: number, dj: number) => { const u = i + di, v = j + dj; if (u >= 0 && v >= 0 && u < nx && v < ny) far[at] = Math.min(far[at]!, far[v * nx + u]! + (di && dj ? ASKEW : ASIDE)) }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const at = j * nx + i; near(at, i, j, -1, 0); near(at, i, j, -1, -1); near(at, i, j, 0, -1); near(at, i, j, 1, -1) }
  for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const at = j * nx + i; near(at, i, j, 1, 0); near(at, i, j, 1, 1); near(at, i, j, 0, 1); near(at, i, j, -1, 1) }

  const data = new Uint8Array(nx * ny * 4)
  for (let i = 0; i < nx * ny; i++) { data[i * 4] = Math.min(255, (far[i]! / 1.6) * 255); data[i * 4 + 1] = Math.max(0, Math.min(255, (depth[i]! / 0.6) * 255)); data[i * 4 + 3] = 255 }
  const map = new THREE.DataTexture(data, nx, ny); map.magFilter = map.minFilter = THREE.LinearFilter; map.colorSpace = THREE.NoColorSpace; map.needsUpdate = true
  return { map, stones, nx, ny }
}

/** A finer sheet over the same outline, in place coordinates. Kept under 7000 triangles: above that src/engine/chunks.ts cuts it into
 *  pieces and thins them, and a flat sheet thins to nothing that can swell. */
function sheet() {
  const nx = 200, ny = 17, at = new Float32Array((nx + 1) * (ny + 1) * 3), index: number[] = []
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = X0 + ((X1 - X0) * i) / nx
    at.set([x, level(x), -bend(x) - HALF + (HALF * 2 * j) / ny], (j * (nx + 1) + i) * 3)
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; index.push(q, q + nx + 1, q + nx + 2, q, q + nx + 2, q + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setIndex(index); g.computeBoundingSphere()
  return g
}

/** The swell off the mouth: long uneven crests that come slowly in to the land, the same on the sea and where the stream runs
 *  into it (it is laid out in street coordinates). `colour` is what lies there; `where` 0..1 says how much of it is sea. */
function swellOf(colour: any, where: any): any {
  const p: N = placeToStreet(positionPlace), beat: N = time.mul(8).floor().div(8)
  const warp = mx_noise_float(vec3(p.x.mul(0.21), p.z.mul(0.21), 31)).mul(1.6)
  const crest = mx_noise_float(vec3(p.x.mul(0.16), p.z.mul(0.85).add(warp).sub(beat.mul(0.3)), beat.mul(0.05)))
  const short = mx_noise_float(vec3(p.x.mul(0.55), p.z.mul(2.1).add(warp).sub(beat.mul(0.75)), 33))
  const off = p.sub(vec3(-33, -0.6, -9)).xz.length(), here = smoothstep(75, 18, off).mul(where) // further out it would only crawl
  const light = smoothstep(0.18, 0.28, crest).mul(0.42).add(smoothstep(0.28, 0.35, short).mul(0.3)), dark = smoothstep(-0.18, -0.28, crest).mul(0.2)
  return mix(colour, colour.mul(float(1).add(light).sub(dark)), here)
}

/** Lights on the island that lie in the water before it: x, and how far out, in hill coordinates (see house() in game_hill.py). */
const LIT = [[-34, 34, 1], [-30, 40, 1.5], [-29, 43, 0.8], [-42, 38, 0.7], [-24, 36, 0.8]] as const
/** The sea below the hill, painted as a backdrop: tones that run into the haze under the sky, bands of light that shrink with distance, the broken path of the moon,
 *  surf round the island and the windows of the village in the water. `colour` is all that lies far off; `where` 1 is the sea, 0 is land, which gets wet feet and a tone of distance. */
export function seaSwell(colour: any, where: any): any {
  const q: N = positionPlace, beat: N = time.mul(8).floor().div(8), v: N = q.sub(cameraPlace).xz, away: N = v.length(), dir: N = v.div(away.max(0.1)), night: N = dawn.oneMinus()
  const under: N = mix(vec3(0.028, 0.112, 0.155), vec3(0.78, 0.5, 0.3), dawn) // the sky just over the edge of the sea
  // laid out by angle and by the logarithm of the distance, so a band keeps its height in the picture near the shore and far off; the one seam of the angle lies behind, over land
  const lane: N = away.max(1).log().mul(9), wide: N = atan(dir.x, dir.y.negate()).mul(4.2), slow: N = beat.mul(0.05)
  const broad = mx_noise_float(vec3(q.x.mul(0.028), q.z.mul(0.075), slow)), roll = mx_noise_float(vec3(wide.mul(0.8).add(slow), lane.mul(1.5).add(beat.mul(0.09)), 4)), fine = mx_noise_float(vec3(wide.mul(2.6), lane.mul(4.4).add(beat.mul(0.16)), 9))
  const deep: N = mix(vec3(0.008, 0.036, 0.07), vec3(0.2, 0.2, 0.27), dawn), body: N = mix(vec3(0.016, 0.07, 0.115), vec3(0.42, 0.32, 0.32), dawn), crest: N = mix(vec3(0.045, 0.145, 0.19), vec3(0.88, 0.6, 0.42), dawn)
  let c: N = mix(deep, body, smoothstep(-0.28, 0.3, broad.add(roll.mul(0.5)))); c = mix(c, crest, smoothstep(0.2, 0.32, roll.add(broad.mul(0.35))).mul(0.5).add(smoothstep(0.27, 0.36, fine).mul(0.35)))
  // the moon of sky.ts, in bars that break and close again; narrow far out, wide and torn near by
  const off = dir.x.mul(-0.81).sub(dir.y.mul(-0.587)).abs(), ahead = step(0, dir.dot(vec2(-0.587, -0.81))), torn = fine.mul(0.05).add(roll.mul(0.06)), path = smoothstep(0.115, 0.03, off.add(torn)).mul(ahead)
  c = c.add(vec3(0.5, 0.56, 0.44).mul(path).mul(smoothstep(-0.02, 0.14, fine.add(roll.mul(0.5)))).mul(smoothstep(18, 75, away)).mul(night).mul(0.55))
  // surf: two ragged lines that breathe along the foot of the island, and dark shallows inside them
  const shore = q.xz.sub(vec2(-36, -46)).div(vec2(17, 30)).length(), rag = mx_noise_float(vec3(q.x.mul(0.3), q.z.mul(0.3), 6)).mul(0.09).add(mx_noise_float(vec3(q.x.mul(1.1), q.z.mul(1.1), slow.mul(3))).mul(0.03)), breath = beat.mul(0.7).sin().mul(0.012)
  c = mix(c, deep.mul(1.25), smoothstep(1.34, 1.1, shore.add(rag)).mul(0.6)); const foam = smoothstep(0.03, 0.008, shore.add(rag).sub(1.1).add(breath).abs()).mul(0.8).add(smoothstep(0.02, 0.004, shore.add(rag.mul(1.4)).sub(1.19).sub(breath).abs()).mul(0.4)); c = mix(c, mix(vec3(0.3, 0.42, 0.46), vec3(1, 0.82, 0.66), dawn), foam)
  for (const [x, z, k] of LIT) { const from = cameraPlace.xz.sub(vec2(x, -z)), u = q.xz.sub(vec2(x, -z)), l = from.length(), a = u.dot(from.div(l)), side = u.x.mul(from.y).sub(u.y.mul(from.x)).div(l).abs(); c = c.add(vec3(0.95, 0.42, 0.12).mul(smoothstep(0.9, 0.15, side.add(fine.mul(1.3)))).mul(smoothstep(6, 10, a)).mul(smoothstep(30, 11, a)).mul(smoothstep(-0.12, 0.12, fine)).mul(k * 0.42).mul(night)) }
  c = mix(c, under, smoothstep(70, 330, away.add(broad.mul(40))).pow(0.8).mul(0.97))
  // land: wet and dark at the foot, and paler the farther it lies
  const wet = smoothstep(-8.3, -9.3, q.y.add(mx_noise_float(q.mul(0.9)).mul(0.5))).mul(smoothstep(-6, -9, q.y)), lum = colour.dot(vec3(0.3, 0.55, 0.15)), land = mix(colour, mix(vec3(0.02, 0.045, 0.06), vec3(0.2, 0.15, 0.15), dawn).mul(lum.mul(2).add(0.7)), wet.mul(0.8)), haze = smoothstep(95, 330, away).mul(0.9).mul(smoothstep(-5, -8, q.x))
  return mix(mix(land, under.mul(0.72), haze), c, where)
}

/** The bay as one sees it from the bridge: far out it grows lighter and paler towards the sky, the line of the horizon is broken by haze, and long streaks of light lie on it.
 *  For the material `far` of the street, whose bay lies flat at y -1.8. morning: 0 at night, 1 at dawn. */
export function seaHaze(colour: any, morning: N): any {
  const p: N = placeToStreet(positionPlace), away: N = p.sub(vec3(-29.8, 0, 12)).xz.length(), flat: N = smoothstep(-1.76, -1.79, p.y).mul(smoothstep(-6.5, -9, p.z))
  const lane = mx_noise_float(vec3(p.x.mul(0.035), p.z.mul(0.16), time.mul(0.03))).add(mx_noise_float(vec3(p.x.mul(0.13), p.z.mul(0.5), time.mul(0.05).add(7))).mul(0.5))
  const streak = smoothstep(0.12, 0.34, lane).mul(smoothstep(22, 45, away)), band = smoothstep(38, 112, away.add(lane.mul(16)))
  const sky: N = mix(vec3(0.03, 0.115, 0.17), vec3(0.6, 0.42, 0.4), morning), sea = mix(colour, sky, band.mul(0.8))
  return mix(colour, sea.add(sky.mul(streak).mul(0.5)), flat)
}

export type River = { ground: THREE.Object3D[]; lights: LightMix; rains: THREE.Object3D[]; /** 0 at night, 1 in the morning. */ morning: N }

/** Paints the stream on the mesh `water` of the bridge. Replaces its geometry and material; it stays one draw. */
export function river(mesh: THREE.Mesh, { ground, lights, rains, morning }: River) {
  const { map, stones, nx, ny } = bedOf(mesh, ground)
  mesh.geometry.dispose(); mesh.geometry = sheet(); mesh.position.set(0, 0, 0); mesh.quaternion.identity(); mesh.scale.set(1, 1, 1); mesh.updateMatrix()
  mesh.userData.stones = stones

  const beat: N = time.mul(8).floor().div(8)
  const x: N = positionGeometry.x, a: N = positionGeometry.z.add(bendNode(x))
  const night = float(1).sub(morning)

  // swells that travel downstream; still at the banks
  const sheetA = positionGeometry.z.add(bendNode(positionGeometry.x))
  const calm = smoothstep(1.55, 1.0, sheetA.abs())
  const swell = x.mul(2.9).sub(beat.mul(2.4)).add(sheetA.mul(1.7)).sin().mul(0.018).add(x.mul(5.3).sub(beat.mul(3.7)).sub(sheetA.mul(3.9)).sin().mul(0.01))

  // where on the bed we are, wobbling a little with each drawing, as if seen through moving water
  const jog = mx_noise_float(vec3(x.mul(3).sub(beat.mul(1.1)), a.mul(3), beat.mul(0.7))).mul(0.02)
  const uvBed = vec2(x.sub(X0).div(CELL).add(0.5).div(nx), a.add(HALF).add(jog).div(CELL).add(0.5).div(ny))
  const bed: N = texture(map, uvBed)
  const bank: N = bed.r.mul(1.6), deep: N = bed.g.mul(0.6)

  const mouth = smoothstep(8, 16, x)
  const away: N = cameraPlace.sub(positionPlace).length()
  const fine = smoothstep(26, 11, away) // the small strokes go before they can crawl

  // ---- depth, in four flat bands with brushed borders
  const brush = mx_noise_float(vec3(x.mul(1.7).sub(beat.mul(0.2)), a.mul(6.5), 3)).mul(0.13).add(mx_noise_float(vec3(x.mul(8), a.mul(17), 5)).mul(0.035).mul(fine))
  const reach = min(bank.mul(0.95), deep.mul(3.2).add(0.19)).add(brush) // over a sunk stone the bed only just shows
  const band = (from: number) => smoothstep(from, from + 0.035, reach)
  // the bed shows through at the edge: warm sand, and stones on it that stay where they are
  const pebble = mx_noise_float(vec3(x.mul(9).add(jog.mul(9)), a.mul(9), 11))
  let c: N = mix(color('#56705f'), color('#3d605f'), smoothstep(0.1, 0.16, pebble))
  c = mix(c, color('#6a7a62'), smoothstep(-0.22, -0.3, pebble).mul(fine))
  c = mix(c, color('#3d8287'), band(0.17))
  c = mix(c, color('#24667a'), band(0.42))
  c = mix(c, color('#174663'), band(0.72))
  c = mix(c, color('#123453'), band(1.06))
  c = mix(c, color('#21374e'), mouth)

  // ---- the current: long strokes in lanes that run with the stream, faster in the middle
  const strokes = (width: number, length: number, speed: number, seed: number, share: number) => {
    const wide = a.add(mx_noise_float(vec3(x.mul(0.8), seed, 7)).mul(0.12)).div(mix(float(width), float(width * 2.4), mouth)).add(seed * 0.37)
    const lane = wide.floor(), inLane = wide.fract().sub(0.5).mul(2)
    // one speed per lane, so nothing is sheared: the middle runs fastest
    const mid = lane.add(0.5).sub(seed * 0.37).mul(width).div(HALF).abs().min(1)
    const run = float(speed).mul(float(1).sub(mid.mul(mid).mul(0.65))).mul(hash(lane.add(400 + seed)).mul(0.25).add(0.88))
    // towards the sea the strokes get shorter and seem to slow
    const along = x.add(x.sub(13).max(0).pow(2).mul(0.11)).sub(beat.mul(run)).add(hash(lane.add(900 + seed)).mul(31)).div(length)
    const cell = along.floor(), t = along.fract().sub(0.5).mul(2)
    const id = hash(cell.add(lane.mul(61)).add(5000 + seed * 97))
    const half = id.mul(0.35).add(0.55)
    const taper = float(1).sub(t.div(half).pow(2)).max(0)
    const ragged = mx_noise_float(vec3(t.mul(5), lane, cell)).mul(0.22)
    const bend2 = t.mul(t).mul(hash(lane.add(cell).add(77)).sub(0.5).mul(0.7))
    return smoothstep(0.02, -0.14, inLane.add(bend2).add(ragged).abs().sub(taper.mul(0.5))).mul(step(id.mul(37).fract(), share))
  }
  const open = smoothstep(0.14, 0.34, reach)
  c = mix(c, color('#3b8791'), strokes(0.27, 1.9, 0.5, 1, 0.55).mul(open).mul(float(0.85).mul(float(1).sub(mouth))).mul(mix(float(0.55), float(1), fine)))
  c = mix(c, color('#62a3a8'), strokes(0.16, 1.7, 0.66, 2, 0.2).mul(open).mul(fine).mul(float(1).sub(mouth)))

  // ---- the stones: a crescent of foam where the water meets them, a V of lines behind
  let wake: N = float(0), foam: N = float(0), lee: N = float(0)
  const jag = mx_noise_float(vec3(x.mul(8).sub(beat.mul(4)), a.mul(8), 7)).mul(0.22) // one ragged edge for all of them
  const torn = mx_noise_float(vec3(x.mul(4.5).sub(beat.mul(0.8)), a.mul(4.5), beat.mul(0.4))) // and it never closes into a neat arc
  for (const [i, s] of stones.entries()) {
    const dx = x.sub(s.x).div(s.r), dz = a.sub(s.a).div(s.r), side = dz.abs()
    const ring = dx.mul(dx).add(dz.mul(dz)).sqrt()
    const breathe = beat.mul(3.1).add(i * 1.9).sin().mul(0.12)
    foam = max(foam, smoothstep(0.34, 0.14, ring.sub(1.2 + 0.12 * Math.sin(i * 4.1)).sub(breathe).add(jag).abs()).mul(smoothstep(0.35, -0.35, dx)).mul(smoothstep(-0.12, 0.1, torn.add(Math.sin(i * 2.4) * 0.12))))
    const arm = side.sub(dx.mul(0.3).add(1.0)).add(jag)
    const dash = smoothstep(-0.55, -0.2, dx.mul(1.25).sub(beat.mul(4.2)).add(dz.sign().mul(1.7)).add(i).sin())
    const run = smoothstep(-0.2, 0.5, dx).mul(smoothstep(11, 3, dx))
    wake = max(wake, smoothstep(0.34, 0.12, arm.abs()).mul(run).mul(dash))
    lee = max(lee, smoothstep(1.0, 0.5, side.add(dx.mul(0.08))).mul(smoothstep(0, 1, dx)).mul(smoothstep(6, 2, dx)))
  }
  c = mix(c, color('#10304a'), lee.mul(0.45))
  c = mix(c, color('#7fb6b6'), wake.mul(0.85).mul(fine.mul(0.6).add(0.4)))

  // ---- a brushed white line along the banks, which breathes
  const tide = beat.mul(1.5).add(x.mul(1.9)).sin().mul(0.022).add(beat.mul(0.8).sub(x.mul(0.7)).sin().mul(0.012))
  const scumble = mx_noise_float(vec3(x.mul(7).sub(beat.mul(1.3)), a.mul(9), beat.mul(0.6)))
  const line = smoothstep(0.022, 0.006, bank.sub(0.085).sub(tide).add(scumble.mul(0.03)).abs()).mul(smoothstep(-0.35, 0.05, scumble.add(mx_noise_float(vec3(x.mul(1.6).sub(beat.mul(0.5)), a.mul(2), 9))))).mul(float(1).sub(mouth))
  foam = max(foam, line.mul(0.7))
  c = mix(c, color('#9ec3bf'), foam.mul(fine.mul(0.45).add(0.55)).mul(float(1).sub(mouth)))

  // ---- the moon and the lanterns, broken on the water: where the eye sees each one's twin, so they stay under their lamps
  const eye: N = cameraPlace, here = positionPlace.xz, height = eye.y.sub(levelNode(x)).max(0.05)
  const glint = (at: N, wide: number, long: number, seed: number) => {
    const view = at.sub(eye.xz), dir = view.div(view.length().max(0.05)), q = here.sub(at)
    const u = q.dot(dir).div(long), v = q.x.mul(dir.y).sub(q.y.mul(dir.x))
    // short bars lying across the line of sight, each shaken sideways on its own
    const bar = q.dot(dir).div(0.13).add(mx_noise_float(vec3(here.mul(2.3), beat)).mul(1.1))
    const k = bar.floor(), shake = hash(k.add(seed * 31).add(beat.mul(8).mod(64).mul(101)).add(3000)).sub(0.5)
    const half = float(wide).mul(float(1).sub(u.mul(u)).max(0)).mul(hash(k.add(seed * 17 + 2000).add(beat.mul(8).mod(64).mul(7))).mul(1.1).add(0.1))
    return smoothstep(0.02, -0.015, v.add(shake.mul(wide * 1.3)).abs().sub(half)).mul(smoothstep(0.42, 0.3, bar.fract().sub(0.5).abs())).mul(step(u.abs(), 1)).mul(step(hash(k.add(seed * 53 + 4000).add(beat.mul(4).floor().mod(32).mul(13))), 0.7))
  }
  const moonDir = vec2(0.69, -0.5).div(0.52) // the moon of src/game/sky.ts, seen from the bridge: across per metre up
  const moon = glint(eye.xz.add(moonDir.mul(height)), 0.17, 1.1, 1).mul(night)
  c = mix(c, color('#b7d0c4'), moon.mul(open).mul(float(1).sub(mouth)).mul(0.75))
  let lamp: N = float(0)
  for (const [i, l] of ([[-1.62, 1.02, 3.05], [1.55, 1.02, 3.35]] as const).entries()) { // stone_lantern() in game_bridge.py
    const k = height.div(height.add(float(l[1]).sub(levelNode(x))))
    lamp = max(lamp, glint(mix(eye.xz, vec2(l[0], l[2]), k), 0.2, 0.8, 5 + i))
  }
  c = mix(c, color('#e8a455'), lamp.mul(lights.warm.g.min(1)).mul(night.mul(0.9)))

  // ---- rain: rings, one drop to a cell, in two grids laid over each other
  const wet = uniform(0).onFrameUpdate(() => (rains[0]?.visible ? 1 : 0))
  const rings = (size: number, seed: number) => {
    const g = here.div(size).add(seed * 0.47), home = g.floor(), id = home.x.add(512).mul(1024).add(home.y.add(512)).toUint().add(seed)
    const clock = beat.mul(hash(id).mul(0.4).add(0.9)).add(hash(id.add(7)).mul(9)), age = clock.fract(), turn = id.add(clock.floor().toUint().mod(31).mul(1048576))
    const d = g.sub(home).sub(vec2(hash(turn.add(1)), hash(turn.add(2))).mul(0.4).add(0.3)).length()
    return smoothstep(0.045, 0.012, d.sub(age.mul(0.2).add(0.02)).abs()).mul(age.oneMinus()).mul(step(0.45, hash(turn.add(3))))
  }
  c = mix(c, color('#86b4b8'), max(rings(0.34, 1), rings(0.47, 2)).mul(wet).mul(fine).mul(float(1).sub(mouth)).mul(0.8))

  // ---- snow nights: plates of thin ice at the banks, and snow on their outer rim
  const snow: N = perPlace(uniform(0), (f) => f?.snow ?? 0)
  const plate = bank.add(mx_noise_float(vec3(x.mul(1.4), a.mul(2.2), 21)).mul(0.26)).add(mx_noise_float(vec3(x.mul(11), a.mul(11), 23)).mul(0.025))
  const ice = smoothstep(0.23, 0.21, plate).mul(snow).mul(float(1).sub(mouth))
  c = mix(c, color('#557a94'), ice.mul(0.75))
  c = mix(c, color('#86a2bb'), smoothstep(0.022, 0.006, plate.sub(0.21).abs()).mul(snow).mul(float(1).sub(mouth)))
  c = mix(c, color('#9fb1c6'), smoothstep(0.13, 0.11, plate).mul(snow).mul(float(1).sub(mouth)))

  // the sea is painted in long strokes across the way out: the mouth takes them up, so there is no flat end
  const out: N = placeToStreet(positionPlace)
  const stroke = mx_noise_float(vec3(out.x.mul(0.22), out.z.mul(1.5).add(mx_noise_float(vec3(out.x.mul(0.5), out.z.mul(0.5), 41)).mul(0.8)), 43))
  c = c.mul(float(1).add(smoothstep(0.12, 0.2, stroke).mul(0.2).sub(smoothstep(-0.12, -0.2, stroke).mul(0.14)).mul(mouth)))
  c = swellOf(c, mouth)

  const m = new THREE.MeshBasicNodeMaterial()
  m.colorNode = c.mul(propTint)
  m.positionNode = positionLocal.add(vec3(0, swell.mul(calm).mul(float(1).sub(mouth)), 0))
  mesh.material = m
  return { stones }
}
