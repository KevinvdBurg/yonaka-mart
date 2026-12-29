// The six places as one walk: what joins them, where one takes over from the next, what can be seen from where, and how light and
// sound go along. Everything here is told in street coordinates; src/engine/frame.ts knows where each place stands.
import { partingCloth, wornEdges } from './pieces/stair-cloth'
import * as THREE from 'three/webgpu'
import { positionLocal, smoothstep, uniform, vec3 } from 'three/tsl'
import { dryBoxes, frameOf, frames, indoors, inTower, layout, originPlace, PLACES, rebase, towerBox, worldToStreet, type V3 } from '../engine/frame'
import { detail, ready, split } from '../engine/chunks'
import { easeGround } from '../engine/ease'
import { lightMix, loadPainted, type LightMix } from '../engine/painted'
import type { Place } from './contracts'
import { housePictures } from './pieces/house-pictures'
import { builders, doorState, openings, power, reflections, slopeSnow, snowCover, towerHole, workHole, type Built } from './places'
import type { RoomId } from './rooms/kit'
import { vestibule } from './rooms/floors'
import type { Box, Floor, Gate, Ground, Player } from './player'
import { still } from './still'
import { mergedGoods } from './goods'
import { terraces } from './pieces/terrace'
import { slopeScrub } from './pieces/slope-scrub'
import { foxAside, foxBox } from './pieces/mend'

/** 1 while the camera is under the roof, 0 in the open, and everything between in the doorway. */
export const indoor = uniform(0)

type Side = { gate: { box: Box; y: number; out: [number, number] }; end: V3 }
export type Passage = {
  id: string; a: Place; b: Place; floor: Floor
  /** Below 0 it belongs to a, above 0 to b. The changeover is where nothing else happens to be going on. */ side: (p: THREE.Vector3) => number
  from: Record<'a' | 'b', Side>
  /** The way through the middle, from a to b. */ path: V3[]
}
const ramp = (v: number, from: number, to: number) => Math.min(1, Math.max(0, (v - from) / (to - from)))
const at = layout.shop.at, tw = layout.tower.at
/** A box told in shop coordinates. */
const s = (b: Box): Box => [b[0] + at[0], b[1] + at[2], b[2] + at[0], b[3] + at[2]]
const sp = (x: number, y: number, z: number): V3 => [x + at[0], y + at[1], z + at[2]]

export const passages: Passage[] = [
  {
    id: 'door', a: 'street', b: 'shop', side: (p) => (p.x < -4.4 || p.x > 5.1 ? -1 : 2.6 - p.z), path: [[0.35, 0, 4.3], [0.35, 0.15, 2.6], [0.35, 0.15, 1.7]],
    floor: { bounds: [[-0.2, 2.1, 0.9, 3.7]], solid: [], height: (_x, z) => 0.15 * ramp(z, 3.25, 2.95) },
    from: { a: { gate: { box: [-0.6, 2.5, 1.3, 2.9], y: 0.1, out: [0, -1] }, end: [0.35, 0, 4.7] }, b: { gate: { box: [-0.6, 2.42, 1.3, 2.7], y: 0.15, out: [0, 1] }, end: [0.35, 0.15, 1.3] } },
  },
  {
    // up behind the shop, over its ceiling, to the bedroom door. Boxes from INTERIOR, in shop coordinates
    id: 'stairs', a: 'shop', b: 'room', side: (p) => (p.y > 2.5 ? p.z + 1.45 : -1),
    floor: { bounds: [s([3.92, -4.21, 4.11, -2.9]), s([0.4, -4.21, 4.11, -3.98]), s([-0.38, -4.21, 0.8, -3.98]), s([0.38, -4.21, 0.62, 0.1])], solid: [], height: (x, z) => at[1] + (z - at[2] > -3.5 && x - at[0] > 1.2 ? 0 : 3.2 * ramp(x - at[0], 3.7, 0.75)) },
    path: [sp(4, 0, -3.0), sp(4, 0, -4.08), sp(3.7, 0, -4.08), sp(0.52, 3.2, -4.08), sp(0.5, 3.2, -0.4), sp(0.5, 3.2, 0.3)],
    from: { a: { gate: { box: s([2.4, -4.8, 2.66, -3.4]), y: 1.15, out: [-1, 0] }, end: sp(3.8, 0, -2.5) }, b: { gate: { box: s([0, -0.52, 1, -0.4]), y: 3.35, out: [0, -1] }, end: sp(0.5, 3.2, 0.5) } },
  },
  {
    id: 'left', a: 'street', b: 'bridge', side: (p) => -13.6 - p.x, path: [[-5.8, 0, 8.5], [-12.6, 0, 8.6], [-13.4, 0, 11.6], [-15.5, 0, 12], [-20.8, 0, 12]],
    floor: { bounds: [[-12.6, 7.5, -6, 9.5], [-14.5, 7.5, -12, 12.9], [-20.9, 11, -12.2, 13]], solid: [] },
    from: { a: { gate: { box: [-7.3, 6.6, -6.7, 10.4], y: 0, out: [-1, 0] }, end: [-5, 0, 8.4] }, b: { gate: { box: [-13.4, 7, -12.9, 14], y: 0, out: [1, 0] }, end: [-21.3, 0, 12] } },
  },
  {
    id: 'right', a: 'street', b: 'stop', side: (p) => p.x - 12.6, path: [[5.8, 0, 8.5], [11.4, 0, 8.5], [12.1, 0, 5.6], [16.6, 0, 5.6], [17.1, 0, 9], [21, 0, 9]],
    floor: { bounds: [[6.3, 7.5, 12.9, 9.5], [11.3, 4.7, 12.9, 9.5], [11.3, 4.7, 17.8, 6.5], [16.2, 4.7, 17.8, 9.9], [16.2, 8.1, 21.7, 9.9]], solid: [] },
    from: { a: { gate: { box: [6.9, 6.6, 7.4, 10.4], y: 0, out: [1, 0] }, end: [5, 0, 8.4] }, b: { gate: { box: [12, 4, 12.4, 9.8], y: 0, out: [-1, 0] }, end: [22.2, 0, 9.1] } },
  },
  {
    id: 'up', a: 'street', b: 'hill', side: (p) => -9 - p.z, path: [[-5.7, 0, 3.7], [-5.7, 0, 1], [-5.7, 4.5, -8.2], [-6.2, 4.5, -9], [-8, 4.5, -9.4], [-8, 4.5, -10.2], [-8, 9, -21.3], [-8, 9, -22.4]],
    floor: { bounds: [[-6.4, -8.2, -5, 4], [-8.8, -9.8, -5, -8.1], [-8.8, -22.9, -7.2, -8.4]], solid: [foxBox], height: (x, z) => (z > -9.9 && x > -6.9 ? 4.5 * ramp(z, 1, -8) : 4.5 + 4.5 * ramp(z, -10, -21)) },
    from: { a: { gate: { box: [-7, 1.7, -4.5, 2.1], y: 0, out: [0, -1] }, end: [-4.6, 0, 5.2] }, b: { gate: { box: [-9.5, -10.6, -6.6, -10.2], y: 4.6, out: [0, 1] }, end: [-8, 9, -23.2] } },
  },
  {
    // through the west wall of the passage to the bedroom
    id: 'tower', a: 'shop', b: 'tower', side: (p) => (p.y < 2.5 || p.z < -4.5 ? -1 : p.y > 3.9 ? 1 : 0.15 - p.x), path: [[0.86, 3.35, -4], [0.1, 3.35, -3.98], [-0.6, 3.35, -3.97]],
    floor: { bounds: vestibule.bounds.map((b) => [b[0] + tw[0], b[1] + tw[2], b[2] + tw[0], b[3] + tw[2]] as Box), solid: [], height: () => tw[1] },
    from: { a: { gate: { box: [-0.1, -4.5, 0.04, -3.5], y: 3.35, out: [-1, 0] }, end: [0.86, 3.35, -4] }, b: { gate: { box: [0, -4.5, 0.4, -3.5], y: 3.35, out: [1, 0] }, end: [-0.85, 3.35, -3.97] } },
  },
]
/** The next place on the way from one to another. */
export function next(from: Place, to: string): Place | null {
  const seen = new Set([from]), walk: [Place, Place | null][] = [[from, null]]
  for (const [p, first] of walk) { if (p === to) return first; for (const w of passages) for (const [x, y] of [[w.a, w.b], [w.b, w.a]] as const) if (x === p && !seen.has(y)) { seen.add(y); walk.push([y, first ?? y]) } }
  return null
}
const joins = (p: Place) => passages.filter((w) => w.a === p || w.b === p)
export const passage = (from: Place, to: Place) => passages.find((w) => (w.a === from && w.b === to) || (w.b === from && w.a === to))

// ---- the same box in another place's coordinates ----
const v = new THREE.Vector3()
function box(b: Box, m: THREE.Matrix4): Box {
  const p = v.set(b[0], 0, b[1]).applyMatrix4(m), x = p.x, z = p.z, q = v.set(b[2], 0, b[3]).applyMatrix4(m)
  return [Math.min(x, q.x), Math.min(z, q.z), Math.max(x, q.x), Math.max(z, q.z)]
}
function floorIn(f: Floor, own: Place, to: Place): Floor {
  const m = new THREE.Matrix4().multiplyMatrices(frames[to].fromStreet, frames[own].toStreet), back = m.clone().invert(), lift = m.elements[13]!, h = f.height, q = new THREE.Vector3()
  return { bounds: f.bounds.map((b) => box(b, m)), solid: f.solid.map((b) => box(b, m)), height: (x, z) => { if (!h) return lift; q.set(x, 0, z).applyMatrix4(back); return h(q.x, q.z) + lift } }
}
const inStreet = (p: V3, to: Place) => new THREE.Vector3(...p).applyMatrix4(frames[to].fromStreet)

/** The doors between the rooms of dryBoxes (-1 is outdoors): which two, z of the wall, and the hole in it. */
const doors: [number, number, number, number, number, number, number][] = [[0, -1, 2.6, -0.5, 0.1, 1.2, 2.33], [0, 1, -4.5, 3.88, 0.1, 4.82, 2.29], [1, 2, -4.5, 0.15, 3.15, 1.55, 5.85], [2, 3, -1.45, 0.37, 3.3, 1.33, 5.4]]
const p0 = new THREE.Vector3(), p1 = new THREE.Vector3()

export function createWorld({ scene, camera, player, renderer }: { scene: THREE.Scene; camera: THREE.PerspectiveCamera; player: Player; renderer: THREE.WebGPURenderer }) {
  const loading = new Map<Place, Promise<Built>>(), built = new Map<Place, Built>(), c = new THREE.Vector3(), feet = new THREE.Vector3()
  for (const f of Object.values(frames)) scene.add(f.group)
  /** What lies between places. It follows a frame without hanging in it, so it can be seen when the place itself is not. */
  const between = (id: string, of: Place) => { const g = new THREE.Group(); g.name = id; g.matrixAutoUpdate = false; g.matrix = frames[of].group.matrix; g.userData.frame = frames[of]; scene.add(g); return g }
  const lanes = { left: between('lane_bridge', 'street'), right: between('lane_stop', 'street'), up: between('steps_hill', 'street') }, stairs = between('stairs', 'shop')
  const mixes: { of: Place; lights: LightMix }[] = []; let parting: ReturnType<typeof partingCloth> | undefined
  /** Lanes and stairs, from their model files. */
  async function joinery() {
    await ready
    await Promise.all([
      (async () => {
        const lights = lightMix(); mixes.push({ of: 'street', lights })
        const m = await loadPainted('game_lanes', lights), names = { left: 'lane_bridge', right: 'lane_stop', up: 'steps_hill' } as const
        easeGround(m.baked.steps_hill, 'hill', 'near'); easeGround(m.baked.lane_bridge, 'bridge', 'near')
        snowCover(m.baked, slopeSnow())
        for (const k of ['left', 'right', 'up'] as const) { const g = m.baked[names[k]]?.mesh; if (!g) throw new Error(`public/models/game_lanes.glb has no group ${names[k]}`); g.updateWorldMatrix(true, false); g.matrixWorld.decompose(g.position, g.quaternion, g.scale); lanes[k].add(g) }
        lanes.up.updateMatrixWorld(true); lanes.up.add(foxAside(m.baked.steps_hill!.mesh))
        await breath(); lanes.left.updateMatrixWorld(true); lanes.up.add(slopeScrub(m.baked.steps_hill!.mesh, m.baked.lane_bridge!.mesh))
      })(),
      (async () => { const lights = lightMix(); mixes.push({ of: 'shop', lights }); const m = await loadPainted('game_stairs', lights); for (const x of Object.values(m.baked)) { const own = x.mesh.material as THREE.MeshBasicNodeMaterial; own.maskNode = towerHole().and(workHole()); own.colorNode = wornEdges(own.colorNode); if (x === Object.values(m.baked)[0]) m.root.add(housePictures(x.mesh)) } stairs.add(m.root)
        // behind the rail on the shop side the wall is open, and a thin slit let the outdoors through: a dark board lies inside the wall
        const lath = new THREE.Mesh(new THREE.PlaneGeometry(3.22, 0.16), new THREE.MeshBasicNodeMaterial({ color: '#2a130b', side: THREE.DoubleSide })); lath.position.set(2.175, 2.523, -3.557); lath.rotation.z = -Math.atan2(3.2 / 15, 2.85 / 14); stairs.add(lath) })(),
    ])
    for (const g of [...Object.values(lanes), stairs]) { g.updateMatrixWorld(true); await weigh(g, g === stairs ? 'shop' : 'street'); if (g === lanes.right) { const lane = g.children.find((x) => (x as THREE.Mesh).isMesh) as THREE.Mesh; await breath(); g.updateMatrixWorld(true); g.add(terraces(lane)); g.updateMatrixWorld(true) } g.children.forEach(still) }
  }
  /** The rooms in the tower that have a door. Without any there is no way in, and it is as if there were no inside. */
  const grown = () => built.get('tower')?.rooms!.open.length ?? 0, near = (p: Place) => joins(p).filter((w) => w.id !== 'tower' || grown() > 0)
  const within = new THREE.Vector3()
  /** Is this street point inside the tower? The bedroom and the stairs stick into the same box. */
  const towered = (p: THREE.Vector3) => { const [lo, hi] = towerBox; return grown() > 0 && p.x > lo[0] && p.x < hi[0] && p.y > lo[1] && p.y < hi[1] && p.z > lo[2] && p.z < hi[2] && !dryBoxes.some(([a, b]) => p.x > a[0] && p.x < b[0] && p.y > a[1] && p.y < b[1] && p.z > a[2] && p.z < b[2]) }
  function load(place: Place) {
    let p = loading.get(place)
    if (!p) loading.set(place, (p = Promise.all([builders[place](), ready]).then(async ([b]) => {
      frames[place].group.add(b.root); b.root.updateMatrixWorld(true); if (place !== 'tower') await weigh(b.root, place, [b.train, b.noren]); built.set(place, b); if (place === 'shop') { stairs.userData.noren = b.noren; if (b.noren) parting = partingCloth(b.noren as THREE.Mesh, (b.noren as THREE.Mesh).material as THREE.MeshBasicNodeMaterial, camera) } b.root.updateMatrixWorld(true); still(b.root)
      return b
    })))
    return p
  }
  /** A place's own ground with everything that can be walked to from it. */
  function ground(place: Place): Ground {
    const g = built.get(place)!.ground
    g.more = [...(built.get(place)!.floors ?? []), ...near(place).flatMap((w) => { const o = w.a === place ? w.b : w.a, far = built.get(o); return [{ ...floorIn(w.floor, 'street', place), ...(w.id === 'stairs' ? { flight: w.path.map((p) => inStreet(p, place)) } : {}) }, ...(far ? [far.ground, ...(far.floors ?? [])].map((f) => floorIn(f, o, place)) : [])] })]
    return g
  }
  const settle = () => { scene.updateMatrixWorld(true) }
  /** Can the way into the tower be seen from here: on the landing itself, from the stairs over its corner, or from the bedroom through its door? */
  const wayIn = (p: THREE.Vector3, [well, landing, room]: [boolean, boolean, boolean]) => {
    if (landing) return true; if (!well && !room) return false
    const [z, x0, x1, y0, y1] = well ? [-4.5, 0.1, 1.6, 3.1, 5.9] : [-1.45, 0.32, 1.38, 3.25, 5.45]
    return [-4.36, -3.98, -3.6].some((to) => [3.35, 4.3, 5.25].some((high) => { const k = (z - p.z) / (to - p.z), x = p.x + (0.3 - p.x) * k, y = p.y + (high - p.y) * k; return x > x0 && x < x1 && y > y0 && y < y1 }))
  }
  let gates: { way: Passage; gate: Gate }[] = []
  function bar(place: Place) { gates = near(place).map((way) => { const g = way.from[way.a === place ? 'a' : 'b'].gate, o = v.set(g.out[0], 0, g.out[1]).transformDirection(frames[place].fromStreet); const out: [number, number] = [o.x, o.z]; return { way, gate: { id: way.id, box: box(g.box, frames[place].fromStreet), y: g.y - layout[place].at[1], out } } }) }

  // the far side of a window is painted before its glass, the near side after it
  const rank = new WeakMap<THREE.Object3D, number>() // 1 under the roof, 0 outside, 2 with the camera, 3 glass
  const kind = (o: THREE.Object3D) => { let k = rank.get(o); if (k === undefined) { const f = frameOf(o); k = o.userData.window ? 3 : !f ? 2 : indoors(f.id) ? 1 : 0; if (o.parent) rank.set(o, k) } return k }
  /** Something has been hung in another place: what was known about it no longer holds. */
  const moved = (o: THREE.Object3D) => o.traverse((x) => { rank.delete(x) })
  let under = false, upstairs = false
  const turn = (o: THREE.Object3D) => { const k = kind(o); return k === 3 ? 1 : k === 2 ? 2 : (k === 1) === under ? 2 : 0 }
  type Item = { groupOrder: number; renderOrder: number; z: number; id: number; object: THREE.Object3D }
  renderer.setTransparentSort(((a: Item, b: Item) => turn(a.object) - turn(b.object) || a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || b.z - a.z || a.id - b.id) as never)

  /** The big painted shapes, with their true boxes in street coordinates. three.js tests a ball round them, and a ball round a row of houses is always in view. */
  const big: { of: Place; mesh: THREE.Mesh; box: THREE.Box3; low: THREE.Box3 }[] = [], cone = new THREE.Frustum(), look = new THREE.Matrix4(), toEye = new THREE.Matrix4()
  /** Cutting up a model takes a twentieth of a second. Between two of them the picture gets a turn. */
  const breath = () => new Promise((r) => setTimeout(r))
  async function weigh(root: THREE.Object3D, of: Place, skip: (THREE.Object3D | undefined)[] = []) {
    const inv = frames[of].inv, to = frames[of].toStreet, found: THREE.Mesh[] = []
    root.traverse((o) => { if (o instanceof THREE.Mesh && !skip.includes(o) && (o.geometry.index?.count ?? 0) >= 12000) found.push(o) })
    for (const o of found) { await breath(); for (const mesh of split(o)) {
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      const box = mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld).applyMatrix4(inv).applyMatrix4(to).expandByScalar(0.12)
      big.push({ of, mesh, box, low: new THREE.Box3(new THREE.Vector3(box.min.x, -box.max.y, box.min.z), new THREE.Vector3(box.max.x, -box.min.y, box.max.z)) })
    } }
  }
  const inside = (b: { of: Place }) => b.of === 'shop' || b.of === 'room'
  /** Part of the passage: that is what one sees through the door of the tower. */
  const ofPassage = (o: THREE.Object3D | null): boolean => !!o && (o === stairs || ofPassage(o.parent))
  const aimCone = () => { toEye.multiplyMatrices(worldToStreet, camera.matrixWorld).invert(); cone.setFromProjectionMatrix(look.multiplyMatrices(camera.projectionMatrix, toEye), camera.coordinateSystem) }
  /** The world outside and the rooms see each other only through these: storefront, bedroom window, round window over the stairs. */
  const holes = { /** The door between bedroom and passage. */ inner: [0.37, 3.3, 1.33, 5.4, -1.45], /** The doorway from the shop to the foot of the stairs. */ foot: [3.88, 0.1, 4.82, 2.32, -4.5], front: [-3.4, 0.1, 4.45, 2.7, 2.6], bed: [-0.45, 4.1, 1.15, 5.05, 2.32], round: [-0.1, 4.45, 0.8, 5.35, -5.8] } as const
  const part = new THREE.Box3(), edges = [0, 1, 2, 3].map(() => new THREE.Plane()), corner = [0, 1, 2, 3].map(() => new THREE.Vector3()), mid = new THREE.Vector3(), far = new THREE.Vector3()
  /** The doorway at the foot of the stairs, as a box: is it in the picture at all? */
  const footway = new THREE.Box3(new THREE.Vector3(holes.foot[0], holes.foot[1], -4.65), new THREE.Vector3(holes.foot[2], holes.foot[3], -4.35))
  function through(name: keyof typeof holes, b: THREE.Box3, from = c) {
    const [x0, y0, x1, y1, z] = holes[name], ahead = Math.sign(z - from.z); if (Math.abs(z - from.z) < 0.25) return true
    part.copy(b); if (ahead > 0) part.min.z = Math.max(part.min.z, z); else part.max.z = Math.min(part.max.z, z); if (part.isEmpty()) return false
    corner[0]!.set(x0, y0, z); corner[1]!.set(x1, y0, z); corner[2]!.set(x1, y1, z); corner[3]!.set(x0, y1, z); mid.set((x0 + x1) / 2, (y0 + y1) / 2, z)
    return edges.every((e, i) => { e.setFromCoplanarPoints(from, corner[i]!, corner[(i + 1) % 4]!); if (e.distanceToPoint(mid) < 0) e.negate(); return e.distanceToPoint(far.set(e.normal.x > 0 ? part.max.x : part.min.x, e.normal.y > 0 ? part.max.y : part.min.y, e.normal.z > 0 ? part.max.z : part.min.z)) >= 0 })
  }
  /** Solid blocks nobody looks through from outside, a little smaller than what is built there. What lies behind one with all its corners lies behind it whole. */
  const solids: [V3, V3][] = [[[-4.3, 0, -5.6], [5, 3, 2.4]]]
  function behind(b: THREE.Box3, from = c) {
    return solids.some(([lo, hi]) => { for (let i = 0; i < 8; i++) {
      let t0 = 0, t1 = 1
      for (let k = 0; k < 3; k++) { const o = from.getComponent(k), d = ((i >> k) & 1 ? b.max : b.min).getComponent(k) - o, u = (lo[k]! - o) / d, w = (hi[k]! - o) / d; if (d === 0) { if (o < lo[k]! || o > hi[k]!) return false; continue } t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)) }
      if (t0 > t1) return false
    } return true })
  }
  /** How coarse a piece may be drawn from here: `px` pixels off in a picture 1080 lines high. */
  const pixel = () => (2 * Math.tan((camera.fov * Math.PI) / 360)) / 1080
  /** Everything there for a moment, for a picture from another point of view. */
  const showAll = () => { const was = big.map((b) => [b.mesh.visible, b.mesh.geometry.drawRange.start, b.mesh.geometry.drawRange.count] as const); for (const b of big) b.mesh.visible = true; return () => { big.forEach((b, i) => { b.mesh.visible = was[i]![0]; b.mesh.geometry.setDrawRange(was[i]![1], was[i]![2]) }) } }

  /** Extra things standing in a place that need not be in a reflection. */
  const loose: Record<string, THREE.Object3D[]> = {}, goods = mergedGoods(), stood = new WeakSet<THREE.Object3D>()
  const eye = new THREE.Vector3()
  reflections.trim = () => {
    const off: THREE.Object3D[] = [], hide = (o: THREE.Object3D | undefined | null) => { if (o?.visible) { o.visible = false; off.push(o) } }, back = showAll(), indoors = indoor.value > 0.5
    if (upstairs) { // the bedroom mirror, on the wall at x -1.25: the passage behind the open door is in it. The way into the tower is in the wall on this side of that passage and never is
      for (const p of PLACES) if (p !== 'room' && p !== 'street') hide(frames[p].group); for (const g of Object.values(lanes)) hide(g); eye.set(-2.5 - c.x, c.y, c.z); aimCone()
      /** What the glass can show is what the camera would see of the room folded over at the wall. */
      const shown = (b: THREE.Box3) => { part.copy(b); part.min.x = -2.5 - b.max.x; part.max.x = -2.5 - b.min.x; return cone.intersectsBox(part) }
      for (const b of big) if (!shown(b.box) || (ofPassage(b.mesh) ? !through('inner', b.box, eye) : b.of === 'street' && !/^(far|houses)/.test(b.mesh.name))) hide(b.mesh)
    }
    else { // the wet road
      for (const p of ['hill', 'bridge', 'stop', 'room', 'tower'] as const) hide(frames[p].group); if (indoors) hide(frames.shop.group); hide(stairs); if (indoors) { hide(lanes.left); hide(lanes.right) } /* the lanes stay in the road wherever one stands: dropping them at x 6 made the mirror jump */ hide(lanes.up)
      for (const b of built.values()) for (const r of b.rains) hide(r); for (const o of loose.shop ?? []) hide(o)
      aimCone(); eye.set(c.x, -c.y, c.z) // the picture in the road is the one seen from as far below it
      /** From far off the road is a strip: what is small, or stands low, is a speck or less in it. */
      const off_ = Math.hypot(Math.max(-9 - c.x, 0, c.x - 10), Math.max(4 - c.z, 0, c.z - 12)), afar = off_ > 9, lane = off_ > 13 /* seen from round the bend: only the big shapes */, least = pixel() * (afar ? 60 : 16)
      const speck = (b: THREE.Box3) => b.getSize(part.min).length() < b.distanceToPoint(eye) * least
      for (const o of frames.street.group.children) if (o.name === 'cats') { if (afar) hide(o); else for (const cat of o.children) if (Math.hypot(cat.position.x - c.x, cat.position.z - c.z) > 9) hide(cat) }
      if (afar) for (const l of Object.values(lanes)) hide(l)
      for (const b of big) if ((b.of === 'shop' && /^(shelves|wares|cold|counter)/.test(b.mesh.name)) || speck(b.box) || (lane && !/^(far|houses|front|tower)/.test(b.mesh.name)) || !cone.intersectsBox(b.low) || (indoors ? !through('front', b.low) : inside(b) ? !through('front', b.box, eye) : behind(b.box, eye))) hide(b.mesh); else detail(b.mesh, b.box.distanceToPoint(c) * pixel() * 4)
    }
    for (const p of PLACES) { const g = frames[p].group.getObjectByName('glass ' + p); hide(g) }
    return () => { for (const o of off) o.visible = true; back() }
  }
  /** For the round mirror over the shop floor: the shop, what is in it and who is in it, and nothing else in the world. `sees` is the mirror's own view, in shop coordinates. */
  const shopOnly = (sees: THREE.Frustum) => {
    const off: THREE.Object3D[] = [], hide = (o: THREE.Object3D) => { if (o.visible) { o.visible = false; off.push(o) } }, back = showAll(), m = frames.shop.fromStreet
    for (const o of scene.children) if (o !== frames.shop.group && !(o as THREE.Camera).isCamera) hide(o)
    for (const b of big) if (b.of === 'shop' && !sees.intersectsBox(part.copy(b.box).applyMatrix4(m))) hide(b.mesh); else detail(b.mesh, 0.01)
    return () => { for (const o of off) o.visible = true; back() }
  }

  /** From far away the shop is only light behind its windows. */
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(7.85, 2.6).translate(0.525, 1.4, 2.5), new THREE.MeshBasicNodeMaterial()); glow.name = 'shop light'; glow.visible = false
  { const lights = lightMix(); mixes.push({ of: 'shop', lights }); (glow.material as THREE.MeshBasicNodeMaterial).colorNode = vec3(0.3, 0.13, 0.04).mul(lights.warm).mul(smoothstep(0, 2.6, positionLocal.y).mul(0.7).add(0.5)).mul(power) }
  frames.street.group.add(glow)
  const outsides = () => { const s = built.get('street')?.root; return [...['tower', 'house back'].flatMap((n) => s?.getObjectByName(n) ?? []), ...(loose.street ?? []).flatMap((g) => g.children.filter((o) => o.name.startsWith('room_')))] }
  let alone = false, asked = 0; const quiet: THREE.Object3D[] = []
  return {
    /** These rooms have grown and are ready to be entered. Loads what is missing. */
    async tower(open: RoomId[]) {
      const n = ++asked; if (!open.length && !built.has('tower')) return
      const rooms = (await load('tower')).rooms!; await rooms.load(open); if (n === asked) rooms.set(open) // files may come in any order; only the last one asked for counts
    },
    /** The curtain at the foot of the stairs makes way. */ cloth: (dt: number, calm: boolean) => parting?.update(dt, openings.work.value < 0.5, calm),
    shopOnly, built, load, joinery, loose, stairs, lanes, mixes,
    here: () => originPlace(),
    /** Put the player in a place, wherever they were. */
    jump(place: Place, spawn?: [number, number, number]) { rebase(place); settle(); player.enter(ground(place), spawn); bar(place) },
    /** The player walked over a threshold: this place is now the one at the origin. Not a thing on screen may move. */
    cross(place: Place) {
      const from = originPlace(), m = new THREE.Matrix4().multiplyMatrices(frames[place].fromStreet, frames[from].toStreet), turned = -frames[place].turn
      rebase(place); settle(); player.cross(ground(place), (p) => p.applyMatrix4(m), turned); bar(place)
    },
    /** The place the player has walked into, if that is another one than the one at the origin. */
    over(): Place | null {
      const here = originPlace(); feet.set(player.pos.x, player.level, player.pos.z).applyMatrix4(frames[here].toStreet)
      for (const w of near(here)) { const d = w.side(feet), o = here === w.a ? w.b : w.a; if ((here === w.a ? d : -d) > 0.1 && built.has(o)) return o }
      return null
    },
    /** Is nothing of the building between the camera and this spot (in world coordinates)? Two rooms see each other only through the door between them, and nobody reaches through glass. */
    sees(spot: THREE.Vector3) {
      const a = p0.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(worldToStreet), b = p1.copy(spot).applyMatrix4(worldToStreet), t = 0.12
      const inside = (p: THREE.Vector3, [lo, hi]: [V3, V3], by: number) => p.x > lo[0] - by && p.x < hi[0] + by && p.y > lo[1] - by && p.y < hi[1] + by && p.z > lo[2] - by && p.z < hi[2] + by
      if (dryBoxes.some((x) => inside(a, x, 0) && inside(b, x, t))) return true
      const from = dryBoxes.findIndex((x) => inside(a, x, 0)), to = dryBoxes.findIndex((x) => inside(b, x, 0)); if (from === to) return true
      return doors.some(([i, j, z, x0, y0, x1, y1]) => { if (!((i === from && j === to) || (i === to && j === from)) || (j === -1 && doorState.value < 0.5)) return false; const k = (z - a.z) / (b.z - a.z), x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k; return k >= 0 && k <= 1 && x > x0 && x < x1 && y > y0 && y < y1 })
    },
    feet: () => feet.set(player.pos.x, player.level, player.pos.z).applyMatrix4(frames[originPlace()].toStreet),
    moved,
    /** Has the player come out of the lane or up the steps, into the open of the place itself? */
    arrived() { const p = originPlace(), f = this.feet(); return p === 'stop' ? f.x > 17 : p === 'bridge' ? f.x < -17.5 : p === 'hill' ? f.z < -19.5 : true },
    /** Shut every way for which this says so. */
    shut(which: (way: Passage, to: Place) => boolean) { const here = originPlace(); player.gates = gates.filter(({ way }) => { const to = way.a === here ? way.b : way.a; return !built.has(to) || which(way, to) }).map((g) => g.gate) },
    /** The way through to a neighbour, from where the player stands, in the coordinates of the place they are in. */
    route(to: Place): THREE.Vector3[] {
      const here = originPlace(), w = passage(here, to); if (!w) return []
      const pts = w.a === here ? [...w.path, w.from.b.end] : [...[...w.path].reverse(), w.from.a.end], list = pts.map((p) => inStreet(p, here)), me = new THREE.Vector3(player.pos.x, player.level, player.pos.z), on = new THREE.Vector3(), line = new THREE.Line3()
      // on from the stretch the player is standing on, also halfway up a flight of stairs
      let i = 0, best = Infinity
      for (let k = 0; k + 1 < list.length; k++) { const t = line.set(list[k]!, list[k + 1]!).closestPointToPointParameter(me, true), d = line.at(t, on).distanceTo(me); if (d < best - 0.01) { best = d; i = t > 0 ? k + 1 : k } }
      return list.slice(i)
    },
    /** How far this spot is into the open, and how warm it is graded there. */
    standing(title: boolean): { open: number; warmth: number } {
      c.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(worldToStreet)
      const smooth = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, up = dryBoxes.slice(1).some(([a, b]) => c.x > a[0] && c.x < b[0] && c.y > a[1] && c.y < b[1] && c.z > a[2] && c.z < b[2]) || towered(c)
      const shop = c.y < 3.15 && c.z > -4.5 ? (1 - smooth(c.z, 1.9, 3.3)) * smooth(c.x, -4.9, -4.4) * (1 - smooth(c.x, 5.1, 5.6)) : 0, open = up ? 0 : 1 - shop; indoor.value = 1 - open; under = open < 0.5
      const bridge = smooth(-c.x, 8, 19), stop = smooth(c.x, 8, 19), hill = smooth(-c.z, 2, 18) * open, out = lerp(lerp(lerp(0.94, 0.87, bridge), 0.93, stop), 0.9, hill), room = c.y > 3.2 && c.z > -3 ? smooth(c.z, -2, -0.6) : 0
      return { open, warmth: title ? 1.03 : lerp(lerp(1, 1.06, room), out, open) }
    },
    /** Hide what cannot be seen from where the camera is. It looks at the spot, never at which place is at the origin, so a threshold changes nothing.
     *  `solo`: something else has the whole picture. */
    cull(solo: boolean, all = false) {
      for (const k in loose) for (const g of loose[k]!) if (!stood.has(g)) { stood.add(g); still(g) } // the goods are stood anew now and then
      c.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(worldToStreet)
      const [shop, well, landing, room] = dryBoxes.map(([a, b]) => c.x > a[0] && c.x < b[0] && c.y > a[1] && c.y < b[1] && c.z > a[2] && c.z < b[2]) as [boolean, boolean, boolean, boolean], tower = towered(within.copy(c)); inTower.value = tower ? 1 : 0
      camera.updateMatrixWorld(); aimCone()
      upstairs = room || landing; const climb = well || landing, under = shop || climb || room || tower, front = !under && c.x > -16.5 && c.x < 16.5 && c.z > -1, away = !under && Math.abs(c.x) >= 16.5
      const see: Record<Place, boolean> = {
        street: true, shop: shop || (well && cone.intersectsBox(footway)) || front, room: room || climb || (front && c.z > 2.8), bridge: tower || (!under && c.x < 21), stop: tower || (!under && c.x > -21) /* all along the street: with a limit in the street itself its far end came out of nowhere. These two lie past the bends of the lanes, where trees hide the change (tools/game/pop-check.mjs) */, hill: tower || (!under && c.z <= 3) || climb, tower: tower || (grown() > 0 && wayIn(c, [well, landing, room])),
      }
      for (const p of PLACES) frames[p].group.visible = solo ? p === 'stop' && originPlace() === 'stop' : all || see[p]
      goods.update(loose.shop?.[0], !under && !solo, all)
      openings.tower.value = grown() && frames.tower.group.visible ? 1 : 0 // the one place where the wall opens: never without the inside behind it
      // on the night train only the carriage stays; ride.ts clears the rest of the station's own model
      if (solo && !alone) for (const o of frames.stop.group.children) { if (o !== built.get('stop')?.root && o.visible) { o.visible = false; quiet.push(o) } }
      if (!solo) for (const o of quiet.splice(0)) o.visible = true
      alone = solo
      for (const l of Object.values(lanes)) l.visible = !solo
      const px = pixel() * 0.8; if (!solo) for (const b of big) if ((b.mesh.visible = all || (cone.intersectsBox(b.box) && (tower ? !/^tower/.test(b.mesh.name) && (!inside(b) || ofPassage(b.mesh)) : inside(b) ? (well && b.of === 'shop' && !ofPassage(b.mesh) ? through('foot', b.box) : under) || through(b.of === 'shop' ? 'front' : 'bed', b.box) : under ? (!(room || landing) && through('front', b.box)) || (!shop && (through('bed', b.box) || through('round', b.box))) : !behind(b.box))))) detail(b.mesh, all ? 0 : b.box.distanceToPoint(c) * px)
      // the tower outside, and the little rooms on it, fill the space the real rooms are in
      if (grown()) { const off = tower || (!all && see.tower); for (const o of outsides()) o.visible = !off }
      const pane = built.get('street')?.live.bedpane; if (pane) pane.visible = !frames.room.group.visible // a curtain, while nobody draws the bedroom behind it
      const looking = built.get('room')?.live.mirror; if (looking) looking.visible = all || upstairs // it draws the world again, so only for somebody who can stand before it
      glow.visible = all || (!solo && away && !frames.shop.group.visible)
      stairs.visible = !solo && (all || under || (front && c.z < 6))
      // with that door open, the back room is where the foot of the tower and the steps to the hill are
      if (!all && openings.work.value > 1.5 && stairs.visible) { lanes.up.visible = false; for (const o of outsides()) o.visible = false }
      // while somebody is at work behind the paper door, the curtain before the passage is drawn aside
      const noren = stairs.userData.noren as THREE.Object3D | undefined, aside = openings.work.value > 0.5; if (noren && !!noren.userData.aside !== aside) { noren.userData.aside = aside; noren.scale.x = aside ? 0.24 : 1; noren.position.x += (aside ? 1 : -1) * 3.56 * 0.76; noren.updateMatrix(); noren.updateMatrixWorld(true) }
    },
  }
}
export type World = ReturnType<typeof createWorld>
