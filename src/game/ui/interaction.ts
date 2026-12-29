import { Box3, Matrix4, Ray, Raycaster, Vector3, type Camera, type Mesh, type Object3D } from 'three/webgpu'
import type { Settings } from '../contracts'
import type { Engine } from '../story/engine'
import { items, shelfItem } from '../story/items'
import { chooseFocus, hintTarget, keyName, returnKey } from './guidance'

type Hot = {
  id: string; at: Vector3; reach: number; wide?: number
  thing?: Object3D
  /** Where more of the same stands behind it, only to look at, seen from its hot point: the dot there means this one too. */
  more?: Box3
  /** Big furniture: all the room it takes, in the place's own coordinates. The dot anywhere on it is on this. */
  area?: Box3
  label(): string | null
  blocked?: () => boolean
}

/** Half the width of what one aims at, in metres. */
const WIDTH: Record<string, number> = { oden: 0.35, rice: 0.18, coffee: 0.18, tea: 0.15, micro: 0.2, hot: 0.18, herb: 0.05, 'spot:desk': 0.2, 'spot:sign': 0.22, 'spot:backsoon': 0.22 }
const ray = new Raycaster()
const sizes = new WeakMap<Object3D, number>()
function halfWidth(hot: Hot) {
  if (!hot.thing) return WIDTH[hot.id] ?? (hot.id.startsWith('take:') ? 0.07 : 0)
  let r = sizes.get(hot.thing)
  if (r === undefined) {
    const s = new Box3().setFromObject(hot.thing).getSize(new Vector3())
    sizes.set(hot.thing, (r = (s.x + s.y + s.z) / 6))
  }
  return r
}

/** The box a thing fills, seen from its hot point, and its meshes without the ink round them. Measured when it is first aimed at; a thing that is lifted keeps the box it had. */
const boxes = new WeakMap<Object3D, { box: Box3; skins: Object3D[] }>()
function boxOf(hot: Hot) {
  let b = boxes.get(hot.thing!)
  if (!b) {
    const skins: Object3D[] = [], had = new Set<unknown>()
    hot.thing!.traverse((o) => { const m = o as Mesh; if (m.isMesh && !had.has(m.geometry)) { had.add(m.geometry); skins.push(m) } })
    boxes.set(hot.thing!, (b = { box: new Box3().setFromObject(hot.thing!).translate(hot.at.clone().negate()).expandByScalar(0.016) /* it is lifted a little */, skins }))
  }
  return b
}

type Solid = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number]
/** Shop furniture that hides what is behind it, in shop coordinates, measured off the model. The end panels of the chilled case. */
export const CASE_ENDS: Solid[] = [[4.07, 0, -0.82, 4.62, 1.72, -0.76], [4.07, 0, 1.76, 4.62, 1.72, 1.82]]
/** The two shelf units. */
export const SHELVES: Solid[] = [[-3.4, 0, 0.9, -1.2, 1.25, 1.7], [1.2, 0, 0.9, 3.4, 1.25, 1.7]]
/** All that hides goods. The shelf units a little lower: what lies on them is not behind them. Fridge ends, the counter and the kitchen under their tops. */
const HIDES: Solid[] = [...CASE_ENDS, ...SHELVES.map(([x, y, z, X, , Z]): Solid => [x, y, z, X, 1.18, Z]), [-4.7, 0, -1.1, -4.08, 2.1, -1], [-4.7, 0, 1.68, -4.08, 2.1, 2.7], [-2.2, 0, -1.95, 3.2, 0.9, -1.25], [-1.7, 0, -3.5, 3, 0.86, -2.9]]
/** Is a piece of the shop between the eye and this spot? What a spot lies in itself does not count. */
export const behind = (eye: Vector3, at: Vector3) => screened(eye, at, HIDES.filter((b) => [0, 1, 2].some((k) => at.getComponent(k) < b[k]! - 0.05 || at.getComponent(k) > b[k + 3]! + 0.05)))

/** Everything solid near a talk, as triangles, to see who is hidden behind what. Looked up once when somebody begins to speak, a few milliseconds at a time, so no picture comes late. */
export async function sight(root: Object3D, skip: (o: Object3D) => boolean, room: Box3) {
  let began = performance.now()
  const pause = async () => { if (performance.now() - began > 3) { await new Promise((r) => setTimeout(r)); began = performance.now() } }
  const found: number[] = [], box = new Box3(), local = new Box3(), back = new Matrix4(), v = new Vector3()
  const visit = async (o: Object3D) => {
    // the big painted shapes are put out while they are out of view (world.ts, cull): they stand there all the same
    if ((!o.visible && !(o as Mesh).geometry?.userData.levels) || skip(o)) return
    for (const c of o.children) await visit(c)
    const m = o as Mesh; if (!m.isMesh || (o as unknown as { isSkinnedMesh?: boolean }).isSkinnedMesh || (o as unknown as { isInstancedMesh?: boolean }).isInstancedMesh) return
    const mat = [m.material].flat()[0]!; if (mat.transparent || !mat.depthWrite || !m.geometry.attributes.position) return
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
    if (!box.copy(m.geometry.boundingBox!).applyMatrix4(o.matrixWorld).intersectsBox(room)) return
    local.copy(room).applyMatrix4(back.copy(o.matrixWorld).invert())
    const p = m.geometry.attributes.position, ix = m.geometry.index, level = (m.geometry.userData.levels as { start: number; count: number }[] | undefined)?.[0], from = level?.start ?? 0, n = level?.count ?? ix?.count ?? p.count, { min, max } = local
    for (let k = from; k < from + n; k += 3) {
      if ((k - from) % 6000 === 0) await pause()
      const a = ix ? ix.getX(k) : k, b = ix ? ix.getX(k + 1) : k + 1, c = ix ? ix.getX(k + 2) : k + 2, x = p.getX(a), X = p.getX(b), xx = p.getX(c); if ((x < min.x && X < min.x && xx < min.x) || (x > max.x && X > max.x && xx > max.x)) continue
      const z = p.getZ(a), Z = p.getZ(b), zz = p.getZ(c); if ((z < min.z && Z < min.z && zz < min.z) || (z > max.z && Z > max.z && zz > max.z)) continue
      const y = p.getY(a), Y = p.getY(b), yy = p.getY(c); if ((y < min.y && Y < min.y && yy < min.y) || (y > max.y && Y > max.y && yy > max.y)) continue
      for (const i of [a, b, c]) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); found.push(v.x, v.y, v.z) }
    }
  }
  await visit(root)
  // by cells of 20 cm on the floor, so a line only meets what stands along it
  const T = Float32Array.from(found), C = 0.2, x0 = room.min.x, z0 = room.min.z, wide = Math.ceil((room.max.x - x0) / C), deep = Math.ceil((room.max.z - z0) / C), cells: number[][] = Array.from({ length: wide * deep }, () => []), last = new Int32Array(T.length / 9)
  const cell = (v: number, from: number, most: number) => Math.max(0, Math.min(most - 1, Math.floor((v - from) / C)))
  for (let t = 0; t < T.length; t += 9) {
    if (t % 9000 === 0) await pause()
    const a = cell(Math.min(T[t]!, T[t + 3]!, T[t + 6]!), x0, wide), b = cell(Math.max(T[t]!, T[t + 3]!, T[t + 6]!), x0, wide), c = cell(Math.min(T[t + 2]!, T[t + 5]!, T[t + 8]!), z0, deep), d = cell(Math.max(T[t + 2]!, T[t + 5]!, T[t + 8]!), z0, deep)
    for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) cells[j * wide + i]!.push(t)
  }
  let turn = 0
  /** Is the way from one spot to another free? */
  return (e: Vector3, to: Vector3) => {
    const dx = to.x - e.x, dy = to.y - e.y, dz = to.z - e.z
    turn++; let was = -1; const n = Math.ceil(Math.hypot(dx, dz) / 0.03) + 1
    for (let i = 0; i <= n; i++) {
      const at = cell(e.z + (dz * i) / n, z0, deep) * wide + cell(e.x + (dx * i) / n, x0, wide); if (at === was) continue; was = at
      for (const t of cells[at]!) { if (last[t / 9] === turn) continue; last[t / 9] = turn; if (hits(t)) return false }
    }
    return true
    function hits(t: number) {
      const x = T[t]!, y = T[t + 1]!, z = T[t + 2]!, ax = T[t + 3]! - x, ay = T[t + 4]! - y, az = T[t + 5]! - z, bx = T[t + 6]! - x, by = T[t + 7]! - y, bz = T[t + 8]! - z
      const hx = dy * bz - dz * by, hy = dz * bx - dx * bz, hz = dx * by - dy * bx, q = ax * hx + ay * hy + az * hz; if (Math.abs(q) < 1e-12) return false
      const wx = e.x - x, wy = e.y - y, wz = e.z - z, u = (wx * hx + wy * hy + wz * hz) / q; if (u < 0 || u > 1) return false
      const cx = wy * az - wz * ay, cy = wz * ax - wx * az, cz = wx * ay - wy * ax, w = (dx * cx + dy * cy + dz * cz) / q; if (w < 0 || u + w > 1) return false
      const s = (bx * cx + by * cy + bz * cz) / q; return s > 0.02 && s < 0.98
    }
  }
}
/** The case with the steamed buns. Its glass lets the light through, but nobody wants to talk to a face behind buns. */
export const BUNS: Solid[] = [[1.8, 0.9, -1.95, 2.62, 1.6, -1.32]]
/** Does the straight line from the eye to this spot run through one of these? */
export function screened(eye: Vector3, at: Vector3, solids: readonly Solid[]) {
  return solids.some((b) => {
    let t0 = 0, t1 = 1
    for (let k = 0; k < 3; k++) {
      const o = eye.getComponent(k), d = at.getComponent(k) - o, lo = b[k]!, hi = b[k + 3]!
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return false; continue }
      const u = (lo - o) / d, v = (hi - o) / d
      t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v))
    }
    return t1 - t0 > 1e-9
  })
}
/** Things that are only there to look at, and so big that a small one beside them must not be offered in their place. The oden pot at the end of the festival stall. */
export const STALL_POT = [{ at: new Vector3(-0.59, 0.97, 4.45), r: 0.25 }]

const way = new Vector3(), spot = new Vector3(), near6 = new Vector3(), dot = new Ray(), body = new Box3()
/** How far past its reach a thing still comes to hand when the dot lies on it. */
const STRETCH = 0.35
/** `free`: is the way from the eye to this spot open? Made of everything solid that stands there (see `sight`). Without it the hot point says for itself whether something hides it. */
export function aimAt<T extends Hot>(hots: T[], camera: Camera, ahead: Vector3, previous?: string, decoys: readonly { at: Vector3; r: number }[] = [], wanted?: string, free?: (from: Vector3, to: Vector3) => boolean): T | null {
  const eye = camera.position, seen = (at: Vector3, r: number) => ({ angle: way.copy(at).sub(eye).angleTo(ahead), size: Math.atan(r / Math.max(0.1, way.length())) })
  /** Open up to a hand's breadth before it: what touches a thing does not hide it. */
  const open = (hot: T, at: Vector3) => free ? free(eye, near6.copy(at).lerp(eye, 0.06 / Math.max(0.1, at.distanceTo(eye)))) : !hot.blocked?.()
  // the thing the dot really lies on comes before everything else, whatever stands beside it
  let under: T | null = null, near = Infinity; ray.set(eye, ahead); dot.set(eye, ahead)
  const through = (hot: T) => dot.intersectBox(body.copy(boxOf(hot).box).translate(hot.at), spot), crossed: T[] = []
  for (const hot of hots) {
    if (!hot.thing || hot.at.distanceTo(eye) > hot.reach + 1.5 || !through(hot) || hot.label() === null) continue
    crossed.push(hot); const h = ray.intersectObjects(boxOf(hot).skins, false)[0]
    if (h && h.distance < near && open(hot, h.point)) { near = h.distance; under = hot }
  }
  // the dot in the middle of a pair of batteries is on the batteries, not on what shows between them
  const off = (hot: T) => { const { angle, size } = seen(hot.at, halfWidth(hot)); return angle / size }
  let least = under ? Math.min(0.4, off(under) * 0.5) : 0.4
  for (const hot of crossed) { const o = off(hot), d = hot.at.distanceTo(eye); if (hot !== under && o < least && d < near && open(hot, hot.at)) { least = o; under = hot } }
  if (under && near === Infinity) near = under.at.distanceTo(eye)
  if (!under) for (const hot of hots) if (hot.more && hot.at.distanceTo(eye) < hot.reach + 1.5 && dot.intersectBox(body.copy(hot.more).translate(hot.at), spot) && spot.distanceTo(eye) < near && (free ? free(eye, spot) : !hot.blocked?.()) && hot.label() !== null) { near = spot.distanceTo(eye); under = hot }
  const targets = [], onDecoy = decoys.some((d) => { const s = seen(d.at, d.r); return s.angle < s.size })
  /** Things only: hidden is whoever shows neither the middle nor the top. */
  const hidden = (hot: T) => !free || !hot.thing ? hot.blocked?.() : !free(eye, hot.at) && !free(eye, spot.copy(hot.at).setY(hot.at.y + boxOf(hot).box.max.y * 0.8))
  for (const hot of hots) {
    if (under && hot.thing) continue // the dot is on something too far away: its neighbour is not what was meant
    const distance = hot.at.distanceTo(eye)
    if (distance > hot.reach) continue
    const { angle, size } = seen(hot.at, halfWidth(hot))
    if ((onDecoy && angle > size) || angle > Math.max(size, 0.32 * (hot.wide ?? 1)) + 0.03 || hot.label() === null) continue
    targets.push({ hot, distance, angle, size, reach: hot.reach, wide: hot.wide, id: hot.id, blocked: hidden(hot) })
  }
  // what the story waits for, close by and looked straight at, comes before the small things that stand on it or in front of it
  const asked = targets.find((t) => t.id === wanted && t.distance < t.reach && t.angle < (t.distance < 1.9 ? 0.09 : 0.05))
  if (asked) return asked.hot
  // a bench is as wide as it is: no matter which end of it one looks at
  for (const hot of hots) if (hot.area && dot.intersectBox(hot.area, spot) && spot.distanceTo(eye) < Math.min(near, hot.reach) && hot.label() !== null && open(hot, spot)) return hot
  if (under && under.at.distanceTo(eye) <= under.reach + STRETCH) return under
  // between the ribs of a comb or beside a leaning handle the dot is still on the thing
  let best: (typeof targets)[number] | undefined
  for (const t of targets) if (t.hot.thing && !t.blocked && (!best || t.angle < best.angle) && through(t.hot)) best = t
  return best?.hot ?? chooseFocus(targets, previous)?.hot ?? null
}

export const stockId = (id?: string) => id === 'hot' ? 'nikuman' : id?.startsWith('take:') ? id.slice(5) : undefined

const withThe = (n: string) => (/^(Your|The|Yesterday's) /.test(n) ? '' : 'the ') + lower(n)
const lower = (n: string) => n[0]!.toLowerCase() + n.slice(1)
/** What you hold, if it comes from the same shelf as this. */
function neighbour(e: Engine, item: string) {
  const held = e.s.bare ? undefined : e.s.bag[e.s.held], from = held && shelfItem(held) ? items[held]?.from : undefined
  return from && from === items[item]?.from ? held : undefined
}
export function stockLabel(e: Engine, item: string, name: string, keys: Settings['keys']) {
  if (!e.selling) return null
  if (!e.s.bag.includes(item)) {
    const held = neighbour(e, item)
    return 'Take ' + name + (held ? '   ·   ' + keyName(returnKey(keys)) + '  Put back ' + withThe(items[held]!.name) : '')
  }
  const inHand = !e.s.bare && e.s.bag[e.s.held] === item, back = keyName(returnKey(keys)) + '  Put back'
  // gloves, matches, batteries: the thing named first says one or more
  const many = /s$/.test(items[item]!.name.split(/ (?:of|with|from|and) /)[0]!)
  return inHand ? name[0]!.toUpperCase() + name.slice(1) + (many ? ' are' : ' is') + ' in your hand   ·   ' + back : 'Take out ' + name + '   ·   ' + back
}

export function returnStock(e: Engine, hot?: string) {
  const id = stockId(hot)
  const back = id && !e.s.bag.includes(id) ? neighbour(e, id) : id
  return back && e.putBack(back, items[back]?.from ?? '') ? items[back]!.name : null
}

export function guidancePoint(e: Engine, hots: Hot[], person: (id: string) => Vector3 | undefined) {
  const target = hintTarget(e, hots.filter(h => h.label() && h.label() !== 'Closed').map(h => h.id))
  if (!target) return
  if (target.startsWith('pocket:')) return target.slice(7)
  if (target.startsWith('person:')) return person(target.slice(7))
  return hots.find(h => h.id === target)?.at
}

/** Leave space for a face below the top of a stone head, even when looking down. */
export function promptBelow(hot: Hot | null, camera: Camera) {
  if (!hot) return 0
  const p = hot.at.clone()
  p.y -= hot.id.startsWith('statue') ? 0.32 : 0.16
  return 52 - 50 * p.project(camera).y
}
