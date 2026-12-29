import { kettleFull, polished, skimmed } from './hands/prepared'
import * as THREE from 'three/webgpu'
import { spring } from './rooms/spring'
import { river, seaSwell, seaHaze } from './water'
import { houseBack, laneEdge, roomMend } from './pieces/mend'
import { farm, stubble } from './pieces/farm'
import { bell, curtainBack, farmWindows, hangBell, laneWall, noLooseCrown, opposite, pools } from './pieces/outside'
import { SLEEPER } from './pieces/cab'
import { dryFields } from './pieces/paddies'
import { color, float, max, mix, mx_fractal_noise_float, mx_noise_float, positionGeometry, positionLocal, smoothstep, step, time, vec2, vec3, vertexColor, uniform, reflector, sin } from 'three/tsl'
import { cameraPlace, frames, normalPlace, perPlace, positionPlace } from '../engine/frame'
import { easeGround } from '../engine/ease'
import { lightMix, loadPainted, type LightMix } from '../engine/painted'
import { inkMaterial } from '../engine/ink'
import { rain } from '../fx/rain'
import { aquarium } from './pieces/aquarium'
import { rippleOffset, splashes } from '../fx/ripples'
import { steam } from '../fx/steam'
import type { Place } from './contracts'
import type { Floor, Ground } from './player'
import { spawn, towerFloors, vestibule } from './rooms/floors'
import { finished } from './rooms/spots'
import type { RoomId } from './rooms/kit'
import { prop, propLight, propTint } from './props'
import { loadAnnex } from './annex'
import { shopFloor } from './walk'
import { looseCurtain } from './pieces/curtain'

type V3 = [number, number, number]
export type Built = {
  id: Place; root: THREE.Group; lights: LightMix; ground: Ground
  spots: Record<string, V3>; stands: Record<string, V3>; way: V3[] // the way customers walk in, from the door
  rains: THREE.Object3D[]; sky: boolean; train?: THREE.Object3D; live: Record<string, THREE.Mesh>; noren?: THREE.Object3D
  /** Floors that come and go. */ floors?: Floor[]; /** The tower: the one list of rooms that have a door now. The way in, the walls and the floors all follow it. */ rooms?: { readonly open: readonly RoomId[]; load(ids: readonly RoomId[]): Promise<unknown>; set(open: readonly RoomId[]): void; /** Everything there for a moment, to be made ready. It opens nothing. */ all(on: boolean): void }
  update: (dt: number, t: number) => void
}
/** The path up the hill falls away behind the place where one arrives (z over 9). Whoever comes from there has to stand on the ground as it is drawn: its height every 25 cm, looked up once. */
function dips(mesh: THREE.Mesh) {
  const X = -4, Z = 9, N = 33, M = 21, S = 0.25, y = new Float32Array(N * M).fill(NaN), p = mesh.geometry.attributes.position!, index = mesh.geometry.index!, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); mesh.updateWorldMatrix(true, false)
  const m = new THREE.Matrix4().copy(mesh.matrixWorld); { const own = new THREE.Matrix4(); let top: THREE.Object3D = mesh; while (top.parent) top = top.parent; m.premultiply(own.copy(top.matrixWorld).invert()) }
  for (let i = 0; i < index.count; i += 3) {
    A.fromBufferAttribute(p, index.getX(i)).applyMatrix4(m); B.fromBufferAttribute(p, index.getX(i + 1)).applyMatrix4(m); C.fromBufferAttribute(p, index.getX(i + 2)).applyMatrix4(m)
    const d = (B.z - C.z) * (A.x - C.x) + (C.x - B.x) * (A.z - C.z); if (Math.abs(d) < 0.02) continue // blades and flowers are small
    for (let j = Math.max(0, Math.ceil((Math.min(A.z, B.z, C.z) - Z) / S)); j < M && Z + j * S <= Math.max(A.z, B.z, C.z); j++) for (let k = Math.max(0, Math.ceil((Math.min(A.x, B.x, C.x) - X) / S)); k < N && X + k * S <= Math.max(A.x, B.x, C.x); k++) {
      const x = X + k * S, z = Z + j * S, u = ((B.z - C.z) * (x - C.x) + (C.x - B.x) * (z - C.z)) / d, v = ((C.z - A.z) * (x - C.x) + (A.x - C.x) * (z - C.z)) / d; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue
      const h = u * A.y + v * B.y + (1 - u - v) * C.y, at = j * N + k; if (h < 0.1 && !(y[at]! >= h)) y[at] = h
    }
  }
  const at = (j: number, k: number) => { const h = y[Math.min(M - 1, j) * N + Math.max(0, Math.min(N - 1, k))]!; return Number.isNaN(h) ? 0 : h }
  return (x: number, z: number) => { if (z <= Z) return 0; const a = (x - X) / S, b = (z - Z) / S, k = Math.floor(a), j = Math.floor(b), f = a - k, g = b - j; return (at(j, k) * (1 - f) + at(j, k + 1) * f) * (1 - g) + (at(j + 1, k) * (1 - f) + at(j + 1, k + 1) * f) * g }
}
const facing = (deg: number) => (deg * Math.PI) / 180
const rains = (list: { e: { object: THREE.Object3D; update(dt: number, t: number): void }; at: V3 }[], root: THREE.Group) => list.map(({ e, at }) => { e.object.position.set(...at); root.add(e.object); return e })

async function base(id: Place, file: string, extra: Omit<Built, 'id' | 'root' | 'lights' | 'live' | 'update' | 'rains' | 'sky'> & { sky?: boolean }, /** Lamps of its own in one corner: 0..1, how much warm light there is here. */ lit?: unknown) {
  const lights = lightMix(), { root: scene, live, baked } = await loadPainted(file, lit ? { cool: lights.cool, warm: lights.warm.mul(lit as typeof snow) as unknown as LightMix['warm'] } : lights), root = new THREE.Group(); root.add(scene)
  const ups: ((dt: number, t: number) => void)[] = []
  const b: Built = { id, root, lights, live, sky: true, rains: [], ...extra, update: (dt, t) => { for (const u of ups) u(dt, t) } }
  return { b, baked, ups, root, live }
}

export function snowCover(baked: Awaited<ReturnType<typeof loadPainted>>['baked'], deep: unknown = snow, wood: unknown = float(0), ragged = '') {
  const n = mx_fractal_noise_float(vec3(positionPlace.xz.mul(1.1), 3), 3)
  const lie = smoothstep(0.18, 0.62, normalPlace.y.add(n.mul(0.3))).mul(deep as typeof snow)
  // on trunks and roots every facet turns its own way, so there it only lies where it is nearly level, in broken dabs
  const dabs = mx_noise_float(positionPlace.mul(7)).mul(0.22).add(mx_noise_float(positionPlace.mul(19)).mul(0.12)), level = smoothstep(0.74, 1.02, normalPlace.y.add(dabs)).mul(deep as typeof snow).mul(0.75)
  for (const [name, part] of Object.entries(baked)) {
    const m = part.mesh.material
    if (!(m instanceof THREE.MeshBasicNodeMaterial)) continue
    const bark = name === 'trees' ? smoothstep(0.3, 0.12, part.color.g.sub(part.color.r).div(part.color.g.max(0.002))).max(wood as typeof snow) : float(0)
    if (name === 'lane_stop' || name === 'far') { // the edge of the ground at the foot of the stone bank was baked dark where two pieces overlap: moss lies there too (street coordinates)
      const p = positionPlace, there = smoothstep(10.3, 10.42, p.x).mul(smoothstep(11.3, 11.05, p.x)).mul(smoothstep(9.6, 9.8, p.z)).mul(smoothstep(15, 14.7, p.z)).mul(smoothstep(0.03, 0, p.y)).mul(smoothstep(-0.5, -0.4, p.y)).mul(smoothstep(0.85, 0.95, normalPlace.y).max(smoothstep(10.8, 10.74, p.x)))
      const moss = mix(vec3(0.024, 0.05, 0.03), vec3(0.045, 0.066, 0.028), smoothstep(-0.2, 0.3, mx_fractal_noise_float(vec3(p.x.mul(3.5), p.z.mul(1.7), 6), 2))).mul(morning.mul(0.9).add(1))
      part.color = mix(part.color, part.color.max(moss), there) as typeof part.color
    }
    let cover = mix(lie, level, bark)
    if (name === ragged) { // on a steep bank it holds in ragged patches, or the triangles of the slope would show in it
      const p = positionPlace, rag = mx_fractal_noise_float(p.mul(vec3(1.7, 1.1, 1.7)), 3), bank = smoothstep(-3.4, -3.9, p.z).mul(smoothstep(0.16, 0.3, normalPlace.y)) /* not on grass and poles */
      const held = smoothstep(0.25, 0.8, normalPlace.y.add(rag.mul(0.5))), drift = smoothstep(0.55, -0.15, p.y.add(rag.mul(0.45)))
      cover = mix(cover, held.max(drift).mul(deep as typeof snow), bank.mul(smoothstep(0.99, 0.93, normalPlace.y).max(drift))) as typeof cover
    }
    if (name === 'lane_stop') { // no snow on the floor of the tunnel
      const p = positionPlace
      cover = cover.mul(smoothstep(-0.45, -0.35, p.y).max(smoothstep(17.7, 18.3, p.x)).max(smoothstep(11.4, 11.2, p.x)).max(smoothstep(10.9, 10.7, p.z))) as typeof cover
    }
    const lum = part.color.dot(vec3(0.3, 0.55, 0.15))
    const white = vec3(0.42, 0.56, 0.72).mul(lum.mul(1.5).add(0.34)).add(n.mul(0.05))
    m.colorNode = mix(part.color, white, cover.mul(0.92))
    if (name === 'lane_bridge') { // the old tree left of the drinks machine: its star of roots showed every facet, so snow has drifted over the tips and only the trunk stands out
      const r = positionPlace.xz.sub(vec2(-11, 3.25)).length().add(mx_noise_float(positionPlace.mul(5)).mul(0.05)), wooden = smoothstep(0.35, 0.15, part.color.g.sub(part.color.r).div(part.color.g.max(0.002)))
      m.colorNode = mix(m.colorNode as any, vec3(0.42, 0.56, 0.72).mul(n.mul(0.04).add(0.41)), smoothstep(0.26, 0.42, r).mul(smoothstep(1.05, 0.9, r)).mul(wooden).mul(smoothstep(1.25, 0.98, positionPlace.y)).mul(deep as typeof snow))
    }
  }
}

/** Snow for what stands between the town and the hill: when it only snows up there, it starts on the way up. Street coordinates. */
export const slopeSnow = () => max(uniform(0).onObjectUpdate((() => frames.street.snow) as never), uniform(0).onObjectUpdate((() => frames.hill.snow) as never).mul(smoothstep(-2, -16, positionPlace.z)).mul(smoothstep(0.8, 5, positionPlace.y)))
/** The weather in a place. One sky for all, but on the night of the train it snows on the hill and drizzles in town. Mornings are clear. */
export const weatherAt = (place: Place, s: { night: number; phase: string; weather: string }) => (s.phase === 'dawn' ? 'clear' : s.night === 8 && s.weather === 'snow' && place !== 'hill' ? 'drizzle' : s.weather)
export const doorState = uniform(0)
/** Snow outdoors, 0..1, and whether the town has electricity. */
export const snow = perPlace(uniform(0), (f) => (f ?? frames.street).snow), power = uniform(1)
/** The door of the back room, in the end wall of the passage at the foot of the stairs: shop coordinates, middle of the door and its face (pieces/workroom.ts). */
export const WORK_DOOR = { x: 4.04, z: -4.5 }
export const workHole = () => { const w = positionPlace; return w.x.sub(WORK_DOOR.x).abs().lessThan(0.466).and(w.y.lessThan(2.13)).and(w.y.greaterThan(0.012)).and(w.z.lessThan(-4.53)).and(w.z.greaterThan(-4.9)).not() }
/** 1 while a set piece stands in the way of what is painted there, or a job has it in the hands. `work`: somebody is at work in the back room, and the curtain before the passage is drawn aside; 2 with the door open. */
export const openings = { /** 1 while it is in your hands: it cannot stand in the shop as well. */ kettle: uniform(0), pot: uniform(0), work: uniform(0), stock: uniform(0), /** The lane across the street goes on behind the first houses (pieces/lane.ts). */ lane: uniform(0), /** The way from the passage into the tower. world.ts opens it in cull(), only while the inside behind it is drawn. */ tower: uniform(0) }
/** In game_stairs, shop coordinates: where the wall of the passage makes room for that way. */
/** The walls of the workshop's gallery go down further than its floor, into the passage below: what hangs under the floor and its steps is left out. */
const overGallery = () => { const p = positionGeometry, floor = float(2.6).sub(p.x.sub(3.45).max(0).mul(1.4 / 1.9)).max(1.2).sub(0.2); return p.z.greaterThan(-0.5).or(p.x.greaterThan(5.3)).or(p.y.greaterThan(floor)) }
export const towerHole = () => {
  const w = positionPlace, deep = w.z.greaterThan(-3.34).and(w.z.lessThan(-2.62)), hole = w.x.greaterThan(-0.17).and(w.x.lessThan(0.02)).and(w.y.greaterThan(3.2)).and(w.y.lessThan(5.06)).and(deep)
  // over the door the back of this wall stands in front of the plaster of the tower's own wall
  const back = w.x.greaterThan(-0.17).and(w.x.lessThan(-0.105)).and(w.y.greaterThan(5)).and(w.y.lessThan(5.55)).and(w.z.greaterThan(-3.45)).and(w.z.lessThan(-2.5))
  return hole.or(back).and(openings.tower.greaterThan(0.5)).not()
}
/** The lamp in the hut on the hill, 0..1, and how much of the warm light at a spot of the hill is left when it is out: only the hut and the ground round it go dark. */
export const hutLit = uniform(1)
export const byHut = (p: any): any => mix(hutLit, float(1), smoothstep(2.6, 4.2, p.xz.sub(vec2(5.2, 0)).length()))
/** 0 night, 1 morning. */
export const morning = uniform(0)
/** Fresh drawings of the six places. */
export const builders: Record<Place, () => Promise<Built>> = {
  async shop() {
    const { b, baked, ups, root, live } = await base('shop', 'game_shop', {
      sky: false,
      ground: { bounds: [shopFloor.bounds], spawn: [0.1, -2.45, Math.PI], solid: [...shopFloor.solid, ...shopFloor.slim, ...shopFloor.walls] /* bought things come and go in it */ },
      spots: { window: [3, 1.1, 3.1], sign: [0, 1.5, 3.4], backsoon: [0, 1.5, 3.4], till: [1, 1.15, -1.6], fax: [-0.37, 1.08, -3.1], photos: [-2.2, 1.52, -3.35], party: [-0.3, 1.2, 1.8], mirror: [4.2, 2.5, 3.2], seat: [3, 0.7, 3.1], stockroom: [-3.9, 1.3, -3.3], stairs: [4.0, 1.25, -4.3], broth: [-1.3, 1.05, -1.6], shelf: [-2.3, 1.0, 1.3], stool: [-1.9, 0.6, -0.8], calendar: [3, 1.6, -3.33], clock: [0, 2.74, 3.45], umbrellas: [1.25, 0.7, 3.2], door: [0, 1.2, 3.45] },
      stands: shopFloor.stands,
      way: [[1.4, -0.15, 6.6], [0, -0.15, 4.6], [0, 0, 3.5], [0, 0, 1.3]],
    })
    { // the stockroom doorway can be emptied: the door painted between its posts gives way. The one to the stairs is a real opening
      const w = positionPlace
      if (baked.room) (baked.room.mesh.material as THREE.MeshBasicNodeMaterial).maskNode = w.x.add(3.9).abs().lessThan(0.4645).and(w.y.lessThan(2.135)).and(w.y.greaterThan(-0.05)).and(w.z.lessThan(-3.2)).and(openings.stock.greaterThan(0.5)).not()
    }
    if (baked.room) {
      const tile = baked.room, w = positionPlace
      const pool = vec2(w.x.add(0.08).mul(1.9), w.z.sub(1.85).mul(0.76)).length()
      const streak = w.z.mul(29).add(w.x.mul(2)).sin().mul(0.24).add(0.76)
      const sheen = smoothstep(1, 0, pool).mul(streak).mul(smoothstep(0.012, 0.003, w.y.abs())).mul(polished)
      const m = tile.mesh.material
      if (m instanceof THREE.MeshBasicNodeMaterial) m.colorNode = tile.color.add(vec3(0.14, 0.074, 0.028).mul(propTint.rgb).mul(sheen))
    }
    if (baked.wares) { // the kettle down to its trivet, the oden pot down to its board
      const w = positionPlace, box = (x: number, z: number, dx: number, dz: number, y: number, top: number) => w.x.sub(x).abs().lessThan(dx).and(w.z.sub(z).abs().lessThan(dz)).and(w.y.greaterThan(y)).and(w.y.lessThan(top))
      ;(baked.wares.mesh.material as THREE.MeshBasicNodeMaterial).maskNode = box(2.72, -3.15, 0.27, 0.2, 0.966, 1.34).and(openings.kettle.greaterThan(0.5)).or(box(-1.3, -1.6, 0.46, 0.27, 0.9665, 1.3).and(openings.pot.greaterThan(0.5))).not()
    }
    if (baked.shelves) { // a painted board hung in the row of cards on each shelf: the row is whole now (pieces/picture-cards.ts)
      const w = positionPlace; (baked.shelves.mesh.material as THREE.MeshBasicNodeMaterial).maskNode = w.x.abs().sub(2.86).abs().lessThan(0.34).and(w.y.greaterThan(1.02)).and(w.y.lessThan(1.182)).and(w.z.greaterThan(0.84)).and(w.z.lessThan(0.889)).not()
    }
    b.noren = baked.noren?.mesh
    { // the ceiling boards lie a finger apart: a dark board above them, or the sky shines through
      const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = color('#170c0b'); const above = new THREE.Mesh(new THREE.PlaneGeometry(9.1, 6.9), m); above.rotation.x = Math.PI / 2; above.position.set(0, 3.0, 0.08); root.add(above)
    }
    const spout = steam({ width: 0.047, height: 0.23, density: 0.72, color: '#ffe6c4', light: propTint })
    spout.object.position.set(2.955, 1.142, -3.15)
    root.add(spout.object)
    ups.push(() => { spout.object.visible = kettleFull && !openings.kettle.value })
    const s = steam({ width: 0.55, height: 0.75, density: 0.5, color: '#ffe0b8', light: propTint }); s.object.position.set(-1.3, 1.0, -1.6); root.add(s.object); ups.push(s.update)
    if (s.object instanceof THREE.Mesh && s.object.material instanceof THREE.MeshBasicNodeMaterial) {
      const m = s.object.material
      if (m.opacityNode) m.opacityNode = skimmed.mul(0.35).add(1).mul(m.opacityNode as THREE.Node<'float'>)
    }
    if (live.broth) {
      const m = new THREE.MeshBasicNodeMaterial(), n = mx_noise_float(vec3(positionPlace.xz.mul(16), time.mul(0.25)))
      const amber = mix(color('#8a4a1c'), color('#e2a04c'), smoothstep(-0.5, 0.6, n))
      const shine = smoothstep(0.18, 0.55, n).mul(skimmed).mul(0.62)
      m.colorNode = mix(amber, color('#ffdf87'), shine).mul(propTint).mul(1.05)
      live.broth.material = m
    }
    for (const [name, side] of [['doorL', -1], ['doorR', 1]] as const) { const d = live[name]; if (!d) continue; d.material = inkMaterial(propLight, vertexColor().rgb.mul(propTint).mul(0.6)); const x = d.position.x; ups.push(() => { d.position.x = x + side * doorState.value * 0.7 }) }
    return b
  },
  async room() {
    const { b, baked, root } = await base('room', 'game_room', {
      sky: false, ground: { bounds: [[-1.7, -1.2, 1.7, 1.3]], spawn: [0.3, 0.9, 0], solid: [[-0.2, -1.6, 1.25, -0.9], [-2.2, 0.95, -1.75, 1.5]] },
      spots: { hook: [2.1, 1.45, 1.0], mirror: [2.1, 1.3, 0.2], desk: [0.5, 0.55, -1.2], window: [0.5, 1.4, -1.75], bed: [-1.3, 0.3, -0.4], door: [0, 1.1, 1.8], light: [1.38, 0.35, -1.38] }, stands: { counter: [0.8, 0, 0.4], far: [-1, 0, 1] }, way: [],
    })
    if (baked.room) { const free = looseCurtain(baked.room.mesh, baked.room.color); if (free) root.add(free) } // night 10
    if (b.live.mirror) {
      const refl = reflector({ resolutionScale: 1, bounces: false }), glass = new THREE.MeshBasicNodeMaterial(), box = new THREE.Box3().setFromObject(b.live.mirror), at = box.getCenter(new THREE.Vector3())
      refl.target.position.set(box.min.x, at.y, at.z); refl.target.rotation.y = -Math.PI / 2; root.add(refl.target); lean(refl)
      glass.colorNode = refl.rgb.mul(vec3(0.86, 0.95, 0.93)).add(smoothstep(0.03, 0, positionPlace.y.sub(positionPlace.z.mul(1.3)).sub(1.25).abs().sub(0.05)).mul(0.03)); b.live.mirror.material = glass
    }
    return b
  },
  async street() {
    const { b, baked, ups, root } = await base('street', 'exterior', {
      ground: { bounds: [[-6.4, 3.4, 6.6, 13.4]], spawn: [2.6, 12.6, facing(14)], solid: [] },
      spots: { door: [1.75, 1.17, 9.55], window: [4.1, 1.25, 2.9], water: [6.4, 0.9, 9.4], left: [-6.6, 1.3, 8.5], right: [6.8, 1.3, 8.5], up: [-5.7, 1.3, 3.2], postbox: [4.6, 1.0, 3.3] },
      stands: { stall: [-1.75, 0.18, 4.12], stand2: [0.6, 0, 5.8], counter: [0.35, 0, 5.2], far: [-4.6, 0, 6.5], post: [-1.12, 0.4, 10.66], right: [4.9, 0, 7.4], cab: SLEEPER }, way: [[5.5, 0, 9]],
    })
    b.ground.solid = [[-8, 2.2, -6.9, 3.3], [4.55, 3.05, 5.17, 3.67], [5.75, 3.85, 6.15, 4.25], [-5.25, 2.6, -3.3, 3.45], [-3.2, 2.6, -1, 3.65], [1.3, 2.6, 1.85, 3.5], [2.05, 3.4, 2.8, 4.15], [3.1, 2.6, 4.4, 3.6], [-8.2, 13, -7.8, 13.4], [-3.35, 13.2, -1.9, 13.9]]
    b.ground.height = (_x, z) => (z < 4.5 || z > 12.25 ? 0.08 : 0); b.spots.postbox = [4.86, 1, 3.4]
    const ground = baked.ground!, refl = reflector({ resolutionScale: 0.5, generateMipmaps: true, bounces: false }); refl.target.rotateX(-Math.PI / 2); root.add(refl.target); lean(refl)
    const w = positionPlace.xz, puddle = smoothstep(0.02, 0.2, mx_fractal_noise_float(vec3(w.mul(0.55), 1.7), 3).add(mx_fractal_noise_float(vec3(w.mul(2.6), 4), 2).mul(0.2))).max(pools(w))
    const fresnel = float(1).sub(cameraPlace.sub(positionPlace).normalize().y.abs()).pow(3).mul(0.8).add(0.1)
    refl.uvNode = refl.uvNode!.add(rippleOffset(w, 0.013).mul(puddle.mul(0.75).add(0.35))) as never
    const ends = smoothstep(-9.4, -7.0, w.x).mul(smoothstep(10.9, 8.5, w.x)) // the wet comes in over the broken ends of the road, not with a line
    const paintLeft = roadPaint().mul(snow.mul(0.94).oneMinus())
    ground.color = mix(ground.color.mul(mix(float(1.05), float(0.62), puddle)).mul(paintLeft.mul(1.9).add(1)).add(vec3(0.1, 0.12, 0.14).mul(paintLeft)), refl.rgb.mul(vec3(0.94, 0.97, 1)), fresnel.mul(puddle.mul(0.72).add(0.2)).mul(snow.mul(0.88).oneMinus()).mul(ends))
    if (baked.front) { // the back of the curtain over the door: dyed cloth with the lamps of the shop on it, and the street glowing through a little
      const q = positionPlace, cloth = step(q.x.sub(0.35).abs(), 0.92).mul(step(q.y.sub(2.135).abs(), 0.216)).mul(step(q.z.sub(2.94).abs(), 0.1)).mul(step(cameraPlace.z, q.z)) /* only from inside */
      baked.front.color = mix(baked.front.color, curtainBack(q, b.lights.warm, power, morning), cloth) as typeof baked.front.color
    }
    if (baked.front) { // the lamps of the shop stand right against the sides of its window holes: that wood was burnt out to one flat yellow
      const q = positionPlace, x = q.x.sub(0.35), hole = (a: number, b: number) => smoothstep(a - 0.03, a, x).mul(smoothstep(b + 0.03, b, x)), side = hole(-3.72, -1.43).max(hole(1.53, 4.07)).mul(smoothstep(1.0, 1.04, q.y)).mul(smoothstep(2.52, 2.48, q.y)).mul(smoothstep(2.79, 2.76, q.z)).mul(smoothstep(0.6, 0.8, normalPlace.z.abs()).oneMinus())
      const c = baked.front.color, lum = c.dot(vec3(0.3, 0.55, 0.15)), streak = mx_noise_float(vec3(q.x.mul(6), q.y.mul(2.2), q.z.mul(46))).mul(0.16).add(1), up = smoothstep(2.5, 1.0, q.y).mul(0.45).add(0.6)
      baked.front.color = mix(c, vec3(0.42, 0.2, 0.088).mul(lum.div(lum.add(0.5)).mul(1.35)).mul(streak).mul(up), side) as typeof c
    }
    if (baked.props) { // the window of the drinks machine was one white sheet: bring its light down until bottles and labels show
      const q = positionPlace, c = baked.props.color, pane = smoothstep(0.47, 0.43, q.x.add(7.4).abs()).mul(smoothstep(0.88, 0.94, q.y)).mul(smoothstep(1.98, 1.9, q.y)).mul(smoothstep(3.02, 3.06, q.z)).mul(smoothstep(3.6, 3.5, q.z)), top = c.r.max(c.g).max(c.b).max(0.001)
      baked.props.color = mix(c, c.div(top).pow(vec3(2.6)).mul(top.div(top.add(1.1)).mul(1.15)), pane) as typeof c
    }
    if (baked.far) baked.far.color = farmWindows(seaHaze(baked.far.color, morning)) as typeof baked.far.color
    if (baked.houses) laneWall(baked.houses.mesh, openings.lane)
    if (baked.houses) baked.houses.color = opposite(baked.houses.color, b.lights.warm) as typeof baked.houses.color
    snowCover(baked, slopeSnow().mul(smoothstep(-1.79, -1.76, positionPlace.y).max(smoothstep(-9, -6.5, positionPlace.z)))) /* not on the sea, as in seaHaze */
    root.updateMatrixWorld(true); root.add(houseBack(baked.tower, b.lights, power), laneEdge(baked.props)); if (baked.far) root.add(farm(baked.far.mesh))
    await loadAnnex(b.lights, (rooms) => snowCover(rooms, slopeSnow()))
    { // one car went by hours ago: two soft tracks, half filled again, and drifts against both kerbs
      const m = ground.mesh.material as THREE.MeshBasicNodeMaterial, p = positionPlace, wander = p.x.mul(0.21).add(0.6).sin().mul(0.28).add(mx_noise_float(vec3(p.x.mul(0.9), 1, 2)).mul(0.07))
      const ragged = mx_noise_float(vec3(p.x.mul(2.6), p.z.mul(6), 5)).mul(0.13).add(mx_noise_float(vec3(p.x.mul(9), p.z.mul(14), 6)).mul(0.05)), rut = (z: number) => p.z.sub(wander).sub(z).abs()
      const d = rut(7.75).min(rut(9.2)), groove = smoothstep(0.24, 0.07, d.add(ragged)), lip = smoothstep(0.12, 0.23, d).mul(smoothstep(0.42, 0.25, d.add(ragged)))
      const blown = mx_fractal_noise_float(vec3(p.x.mul(0.55), p.z.mul(0.5), 11), 2).mul(0.4), side = p.z.sub(4.9).min(float(12.1).sub(p.z)), drift = smoothstep(1.15, 0.2, side.add(blown)), foot = smoothstep(0.35, 0, side.add(blown).sub(1.15).abs()).mul(0.5)
      const onRoad = smoothstep(4.5, 4.62, p.z).mul(smoothstep(12.24, 12.1, p.z)).mul(smoothstep(0.06, 0.03, p.y)).mul(snow), c = m.colorNode as any
      m.colorNode = mix(c, c.max(vec3(0.42, 0.56, 0.72).mul(0.42)), onRoad.mul(0.85)) /* lids and seams are covered too */.mul(mix(vec3(1), mix(vec3(1), vec3(0.68, 0.77, 0.88), groove.mul(smoothstep(-0.55, 0.1, mx_noise_float(vec3(p.x.mul(0.7), p.z.mul(0.8), 9))).mul(0.6).add(0.4))).mul(lip.mul(0.13).add(1)).mul(mix(vec3(1), vec3(1.42, 1.36, 1.26), drift)).mul(mix(vec3(1), vec3(0.76, 0.84, 0.94), foot)), onRoad))
    }
    if (baked.props) { // the lid in the road lies under the same snow: only a soft hollow and a bit of iron at its rim show where it is
      const m = baked.props.mesh.material as THREE.MeshBasicNodeMaterial, p = positionPlace, c = m.colorNode as any, r = p.xz.sub(vec2(-2.2, 8.7)).length()
      const lid = smoothstep(0.37, 0.35, r).mul(step(p.y.abs(), 0.05)).mul(snow), thin = smoothstep(0.1, 0.5, mx_noise_float(vec3(p.xz.mul(5), 4))).mul(0.3), white = vec3(0.42, 0.56, 0.72).mul(smoothstep(0.2, 0.36, r).mul(-0.04).add(0.47))
      m.colorNode = mix(c, white, lid.mul(float(0.93).sub(thin)))
    }
    for (const [name, hook, amount] of [['lanterns', 2.75, 0.035], ['laundry', 5.95, 0.16]] as const) { const m = baked[name]?.mesh.material as THREE.MeshBasicNodeMaterial | undefined; if (!m) continue; m.side = THREE.DoubleSide; const q = positionLocal, drop = float(hook).sub(q.y).max(0), a = sin(time.mul(1.15).add(q.x.mul(0.9))).add(sin(time.mul(1.9).add(q.x.mul(2.1))).mul(0.4)); m.positionNode = vec3(q.x.add(drop.mul(a).mul(amount * 0.6)), q.y, q.z.add(drop.mul(a.add(0.5)).mul(amount))) }
    const r = rains([{ e: rain({ over: 'street', count: 1500, wind: 0.5, color: '#b6d6d2' }), at: [0, 0, 0] }, { e: splashes({ size: [18, 9], count: 90 }), at: [0, 0.03, 6.4] }], root); b.rains.push(...r.map((e) => e.object)); ups.push(...r.map((e) => e.update))
    return b
  },
  async bridge() {
    const { b, baked, ups, root, live } = await base('bridge', 'game_bridge', {
      ground: { bounds: [[-6.2, 4.75, 1.6, 9.4], [-0.85, -5.4, 0.85, 5]], solid: [[-6.05, 5.5, -5.65, 6.35]] /* bamboo */, spawn: [0, 8.8, facing(18)], height: (_x, z) => (Math.abs(z) < 3 ? 0.5 * Math.cos((Math.PI * z) / 6) : 0) },
      spots: { ivy: [-3.2, 0.7, 4.2], water: [0.7, 1.0, 0.3], sea: [9.6, 1.9, 1.4], back: [0, 1.2, 9.8] },
      stands: { far: [-4.9, 0, 5.4], counter: [0.5, 0, 6.4], counter2: [-0.8, 0, 6.2], stand2: [-0.8, 0, 6.6], stall: [0.6, 0, 6.8] }, way: [[0.4, 0, 9.6]],
    })
    // the two old trunks by the path wear moss: green, but wood all the same
    const trunk = (x: number, z: number) => smoothstep(1.7, 1.4, positionPlace.xz.sub(vec2(x, z)).length()).mul(smoothstep(2.9, 2.6, positionPlace.y))
    easeGround(baked.ground, 'bridge', 'far'); if (baked.trees) noLooseCrown(baked.trees.mesh)
    snowCover(baked, snow, trunk(-5.1, 2.4).max(trunk(4.6, 3.6)))
    if (live.water) river(live.water, { ground: Object.values(baked).map((x) => x.mesh), lights: b.lights, rains: b.rains, morning })
    const r = rains([{ e: rain({ over: 'bridge', count: 1000, wind: 0.3, color: '#a8ccd0' }), at: [0, 0, 0] }, { e: splashes({ size: [10, 6], count: 50 }), at: [-1, 0.03, 6.5] }], root); b.rains.push(...r.map((e) => e.object)); ups.push(...r.map((e) => e.update))
    return b
  },
  async hill() {
    let dip = (_x: number, _z: number) => 0
    const { b, baked, ups, root } = await base('hill', 'game_hill', {
      ground: { bounds: [[-3.95, -2.9, 4.2, 8.6]], solid: [[-3.5, 2.5, -2.5, 3.5], [3.7, -1, 4.2, 0.4] /* the hut's eaves */], spawn: [0, 7.8, 0], height: (_x, z) => Math.max(0, (4 - z) * 0.13), lies: (x, z) => dip(x, z) },
      spots: { stump: [-3, 0.5, 3], shrine: [0, 1.9, -4.4], back: [0, 1.2, 8.9] },
      stands: { hut: [3.38, 0, 1.3], far: [-1.4, 0, 1.2], counter: [-1.6, 0, 3.6], stand2: [1.2, 0, 3.4], stool: [-2.0, 0, 3.9] }, way: [[0.5, 0, 8.4]],
    }, byHut(positionPlace))
    dip = baked.ground ? dips(baked.ground.mesh) : dip
    // with the lamp out, the paper and the panes of the hut are only paper and panes
    const hutAt = positionPlace.sub(vec3(5.1, 0.454, -0.1)), hx = hutAt.x.mul(0.9135).add(hutAt.z.mul(0.4067)).abs(), hz = hutAt.z.mul(0.9135).sub(hutAt.x.mul(0.4067)).abs(), inHut = step(hx, 1.3).mul(step(hz, 1.1)).mul(step(hutAt.y.sub(1.35).abs(), 0.6)), out = smoothstep(0.35, 0.08, b.lights.warm.g.mul(hutLit)).mul(inHut)
    for (const part of Object.values(baked)) { const c = part.color, amber = smoothstep(0.03, 0.12, c.r.sub(c.b)).mul(out); part.color = mix(c, c.dot(vec3(0.3, 0.55, 0.15)).mul(vec3(0.2, 0.27, 0.36)), amber) as typeof c }
    if (baked.ground) { hangBell(baked.ground.mesh); ups.push((dt) => bell.update(dt)) }
    if (baked.ground && baked.far) hillTones(baked.ground, baked.far, b.lights)
    easeGround(baked.ground, 'hill', 'far')
    snowCover(baked, snow.mul(smoothstep(-9.2, -8.6, positionPlace.y))) /* not on the sea, at y -9.6 */
    const r = rains([{ e: rain({ over: 'hill', count: 1000, wind: 0.6, color: '#b0c8cc' }), at: [0, 0, 0] }], root); b.rains.push(...r.map((e) => e.object)); ups.push(...r.map((e) => e.update))
    return b
  },
  async stop() {
    const { b, baked, ups, root } = await base('stop', 'game_stop', {
      ground: { bounds: [[-6.4, -0.7, 6.2, 2.9]], solid: [[-1.1, 2.0, 1.1, 2.9], [-5.8, 2.1, -2.6, 2.9], [1.75, 2.3, 3.2, 2.9],
        /* the name board, askew */ [-2.58, -0.34, -2.4, 0.02], [-2.4, 0.02, -2.3, 0.42], [-2.3, 0.42, -2.1, 0.82], [-2.1, 0.82, -1.87, 1.32], /* posts */ [1.5, 1.35, 1.5, 1.35], [-2.92, 1.35, -2.92, 1.35], [-5.12, 1.35, -5.12, 1.35], [-5.1, 1.85, -5.1, 1.85], [-4.32, -0.38, -4.27, -0.25]], spawn: [5, 1.4, facing(80)] },
      spots: { locker: [-4, 0.9, 2.5], board: [0.9, 1.35, 2.775], train: [0, 0.9, -1.0], stamp: [2.4, 0.9, 2.6], back: [6.4, 1.2, 1.4] },
      stands: { bench: [0.3, 0, 1.75], far: [-2.6, 0, 1.2], counter: [1.2, 0, 1.1], stand2: [-0.8, 0, 1.0], stall: [2, 0, 1.4] }, way: [[5.6, 0, 1.2]],
    })
    dryFields(Object.values(baked)); snowCover(baked, snow, float(0), 'ground')
    if (baked.ground) root.add(stubble(baked.ground.mesh))
    const r = rains([{ e: rain({ over: 'stop', count: 1000, wind: 0.5, color: '#a8ccd0' }), at: [0, 0, 0] }], root); if (baked.train) b.train = baked.train.mesh
    // the line in front of the platform is in the model: rails, sleepers, ballast and weeds
    b.rains.push(...r.map((e) => e.object)); ups.push(...r.map((e) => e.update))
    return b
  },
  /** Inside the leaning tower. The rooms come one by one, each from its own file, when they have grown. */
  async tower() {
    const { b, root } = await base('tower', 'game_tower', { sky: false, ground: { ...vestibule, spawn }, spots: {}, stands: { counter: [0.95, 0, -0.97] }, way: [] })
    const parts = new Map<RoomId, Promise<THREE.Object3D>>(), here = new Map<RoomId, THREE.Object3D>(), show = (name: string, on: boolean) => { const o = root.getObjectByName(name); if (o) o.visible = on }
    let open: readonly RoomId[] = [], all = false
    const settle = () => {
      for (const [id, part] of here) part.visible = all || open.includes(id)
      for (const id of finished) show('plug_' + id, !open.includes(id))
      show('boarded', !open.length); show('entry', all || open.length > 0); b.floors = towerFloors(open)
    }
    const part = async (id: RoomId) => { const m = await loadPainted('game_tower_' + id, b.lights); if (id === 'garden') spring(m.live); if (id === 'workshop') for (const x of Object.values(m.baked)) (x.mesh.material as THREE.MeshBasicNodeMaterial).maskNode = overGallery(); m.root.add(roomMend(id, Object.values(m.baked)[0]?.mesh)); here.set(id, m.root); m.root.visible = all; root.add(m.root); return m.root }
    b.rooms = {
      get open() { return open },
      load: (ids) => Promise.all(ids.map((id) => { let p = parts.get(id); if (!p) { p = part(id); parts.set(id, p); p.catch(() => parts.delete(id)) } return p })),
      set(now) { open = now.filter((id) => here.has(id)); settle() },
      all(on) { all = on; settle() },
    }
    settle()
    return b
  },
}
/** What a reflection may leave out. world.ts fills it; it hides things and returns how to bring them back. */
export const reflections = { trim: (() => () => {}) as () => () => void }
/** A mirror draws the whole scene once more. This keeps it to what can be seen in it. */
function lean(refl: ReturnType<typeof reflector>) {
  const r = refl.reflector as unknown as { updateBefore(frame: unknown): unknown }, draw = r.updateBefore
  r.updateBefore = function (frame) { const back = reflections.trim(); try { return draw.call(this, frame) } finally { back() } }
}
/** Path, grass and sea of the hill come apart in tone: a light, warm track, grass in a few painted clumps, a dark sea with one calm line of light. Lamplight is laid round the shrine and down its first stones. */
function hillTones(ground: { color: any }, far: { color: any }, lights: LightMix) {
  const q = positionPlace, back = q.z.negate(), night = morning.mul(0.75).oneMinus()
  const dab = mx_fractal_noise_float(vec3(q.x.mul(1.5), q.z.mul(1.9), 7), 3), edge = mx_noise_float(vec3(q.xz.mul(5.5), 2)).mul(0.13)
  const c = ground.color, lum = c.dot(vec3(0.3, 0.55, 0.15)), lies = smoothstep(0.45, 0.8, normalPlace.y)
  // the middle of the track, as pathx() in tools/blender/scenes/game_hill.py draws it
  const mid = back.mul(0.42).add(0.4).sin().mul(0.7).mul(smoothstep(-7.5, -4, back)).mul(smoothstep(0.5, 3, back).oneMinus())
  const low = smoothstep(0.34, 0.2, q.y.sub(back.add(4).mul(0.13).max(0)))
  const track = smoothstep(0.8, 0.6, q.x.sub(mid).abs().add(edge)).mul(smoothstep(-13, -12, back)).mul(smoothstep(4.5, 4.1, back)).mul(lies).mul(low)
  const green = smoothstep(0.0, 0.22, c.g.sub(c.r.max(c.b.mul(0.92))).div(c.g.max(0.002))).mul(track.oneMinus())
  const clump = smoothstep(-0.06, 0.02, dab).mul(0.16).add(smoothstep(0.2, 0.27, dab).mul(0.2)).add(0.8)
  let g: any = mix(c, c.mul(mix(float(1), clump, night)), green)
  g = mix(g, mix(c, vec3(lum), 0.35).mul(vec3(1.95, 1.56, 1.06)).add(vec3(0.012, 0.009, 0.004)), track.mul(night).mul(0.85))
  // the two stone lamps and the light behind the doors, laid on in two soft steps
  const flat = q.xz.sub(vec2(0, -3.1)), pool = flat.mul(vec2(0.3, 0.22)).length().add(dab.mul(0.16)), lamps = smoothstep(1.0, 0.72, pool).mul(0.6).add(smoothstep(0.62, 0.3, pool).mul(0.55)).mul(smoothstep(4.2, 2.4, q.y))
  const honey = vec3(1.0, 0.56, 0.2).mul(lum.mul(1.7).add(0.02)).mul(lights.warm)
  ground.color = g.add(honey.mul(lamps).mul(night).mul(normalPlace.y.max(0).mul(0.6).add(0.4)))
  // the sea lies at y -9.6; one path of light runs over it to the horizon, broken by the swell
  const sea = smoothstep(-9.42, -9.5, q.y).mul(night), away = q.z.negate(), swell = mx_noise_float(vec3(q.x.mul(0.1), q.z.mul(0.55), time.mul(0.1)))
  const line = smoothstep(1, 0.2, q.x.add(away.add(8).mul(0.62)).add(9).abs().div(away.max(0).mul(0.05).add(2.6))).mul(smoothstep(-0.3, 0.35, swell)).mul(smoothstep(90, 170, away)) // far out only: from the edge of the drop it would be a white patch
  // the glitter in the model starts right under the drop, where it is hard white strips: near by it sinks into the water
  const wet = far.color.dot(vec3(0.3, 0.55, 0.15)).max(0.001), calm = mix(float(1), float(0.08).div(wet).min(1), smoothstep(110, 60, away))
  far.color = mix(far.color, far.color.mul(calm).mul(vec3(0.5, 0.56, 0.62)).add(vec3(0.3, 0.42, 0.44).mul(line).mul(lights.cool)), sea)
  far.color = seaSwell(far.color, smoothstep(-9.42, -9.5, q.y))
}

/** Worn white paint on the asphalt: a crossing in front of the shop door and a line along each kerb. 0..1. */
function roadPaint() {
  const p = positionPlace, soft = (d: any, w: number) => smoothstep(w, w - 0.035, d.abs()), wear = smoothstep(-0.45, 0.05, mx_fractal_noise_float(vec3(p.x.mul(2.2), p.z.mul(2.2), 9), 3))
  const bars = soft(p.z.sub(5.55).div(0.86).fract().sub(0.5).mul(0.86), 0.22).mul(soft(p.x, 1.45)).mul(step(5.55, p.z)).mul(step(p.z, 11.4))
  const kerbs = soft(p.z.sub(5.05), 0.06).add(soft(p.z.sub(11.7), 0.06)).mul(smoothstep(1.7, 1.75, p.x.abs()))
  return bars.add(kerbs).clamp(0, 1).mul(wear)
}
/** Where goods stand. y comes from the shelves drawn in Blender. */
export const shelves: Record<string, (i: number) => V3> = {
  goodsA: (i) => [-3.08 + (i % 4) * 0.52, 1.24, i < 4 ? 1.1 : 1.5], goodsB: (i) => [1.52 + (i % 4) * 0.52, 1.24, i < 4 ? 1.1 : 1.5],
  chilled: (i) => [4.24, 1.1, -0.55 + i * 0.42], fridge: (i) => [-4.24, 1.2, [-0.75, -0.36, 0.15, 0.56, 1.25][i]!], rack: (i) => [-3.2 + i * 0.55, 0.87, 3.24], stand: (i) => [[1.2, 1.3, 1.25][i % 3]!, 0.07, [3.16, 3.16, 3.25][i % 3]!],
}
/** Things bought at dawn. [position, turn]. The shop has faded patches and rings on the floor waiting for them. */
export const wareSpots: Record<string, [V3, number]> = {
  radio: [[-1.95, 0.95, -1.72], 0.35], plant: [[-4.12, 0, 3.05], 0], curtain: [[4.52, 1.34, -1.95], -Math.PI / 2], lamp: [[4.22, 0, 2.62], 0], fishbowl: [[2.98, 0.95, -1.45], 0], clock: [[-4.5, 1.34, -2.3], Math.PI / 2],
  rug: [[0, 0.004, 1.3], Math.PI / 2], steamer: [[1.62, 0.95, -1.62], 0], grinder: [[1.35, 0.95, -3.12], 0], kotatsu: [[3.05, 0, 2.28], 0.12], jukebox: [[-4.1, 0, -2.13], Math.PI / 2], aquarium: [[4.28, 0, -2.0], -Math.PI / 2],
}
export function wareProp(id: string) { const g = id === 'aquarium' ? aquarium() : prop('buy_' + id), w = wareSpots[id]!; g.position.set(...w[0]); g.rotation.y = w[1]; return g }
