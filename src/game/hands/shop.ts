import { trimmed } from './prepared'
// The shop's own things, for the hands: what stands there is what is picked up. The kettle, the pot and the rice balls are part of one
// painted model; here they are taken out of it by place, so they stay right when that model is baked again.
import * as T from 'three/webgpu'
import { color, mix, mx_noise_float, normalView, positionLocal, smoothstep, uniform, vec2 } from 'three/tsl'
import { frames } from '../../engine/frame'
import { inkMaterial, inkOutline } from '../../engine/ink'
import { hasProp, islands, prop, propLight, propSize, propTint } from '../props'
import { handLight, nearDepth } from './skin'

type N = any
type Box = { x: number; z: number; dx: number; dz: number; low: number; high: number }
/** As cut out of the shop by places.ts while the hands have them. */
const KETTLE: Box = { x: 2.72, z: -3.15, dx: 0.27, dz: 0.2, low: 0.966, high: 1.34 }, PAN: Box = { x: -1.3, z: -1.6, dx: 0.46, dz: 0.27, low: 0.9665, high: 1.3 }
/** The rice balls on their board (rice_board in shop_goods.py). */
const BOARD: Box = { x: -1.05, z: -3.14, dx: 0.33, dz: 0.13, low: 0.978, high: 1.1 }

const wares = () => { let found: T.Mesh | undefined; frames.shop.group.traverse((o) => { if (o.userData.bake === 'wares') found ??= o as T.Mesh }); return found }
const toShop = (m: T.Mesh) => { m.updateWorldMatrix(true, false); return new T.Matrix4().multiplyMatrices(frames.shop.inv, m.matrixWorld) }
const paint = (from: T.Mesh, mask: N, near: boolean) => { const m = new T.MeshBasicNodeMaterial(); m.colorNode = (from.material as T.MeshBasicNodeMaterial).colorNode; if (mask) m.maskNode = mask; if (near) m.depthNode = nearDepth; return m }

/** The triangles that reach into this box, as a shape of their own round `at`. */
function cut(from: T.Mesh, b: Box, at: T.Vector3, leave?: (box: T.Box3) => boolean) {
  const p = from.geometry.attributes.position!, uv = from.geometry.attributes.uv!, ix = from.geometry.index!, m = toShop(from), v = new T.Vector3()
  const pos: number[] = [], uvs: number[] = [], index: number[] = [], seen = new Map<number, number>()
  const inside = new Uint8Array(p.count); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); if (Math.abs(v.x - b.x) < b.dx && Math.abs(v.z - b.z) < b.dz && v.y > b.low && v.y < b.high) inside[i] = 1 }
  for (let i = 0; i < ix.count; i += 3) {
    const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (!t.some((k) => inside[k])) continue
    for (const k of t) { let to = seen.get(k); if (to === undefined) { seen.set(k, (to = seen.size)); v.fromBufferAttribute(p, k).applyMatrix4(m).sub(at); pos.push(v.x, v.y, v.z); uvs.push(uv.getX(k), uv.getY(k)) } index.push(to) }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); g.setIndex(index)
  if (leave) { const { of, boxes } = islands(g), keep: number[] = []; for (let i = 0; i < index.length; i += 3) if (!leave(boxes[of[index[i]!]!]!)) keep.push(index[i]!, index[i + 1]!, index[i + 2]!); g.setIndex(keep) }
  g.computeBoundingSphere(); return g
}
const within = (b: Box, at: T.Vector3) => { const p = positionLocal as N; return p.y.greaterThan(b.low - at.y).and(p.x.add(at.x - b.x).abs().lessThan(b.dx)).and(p.z.add(at.z - b.z).abs().lessThan(b.dz)) }

/** The foot of the kettle on its coaster. */
export const HOB = new T.Vector3(KETTLE.x, KETTLE.low, KETTLE.z)
/** Of the kettle, from its foot: the tip of the spout, the middle of the handle, and the hole under the lid. */
export const kettleAt = { spout: [0.235, 0.176] as const, handle: 0.311, hole: 0.0615, brim: 0.16 }
type Part = { geometry: T.BufferGeometry; material: T.Material }
/** 0 where it stands, 1 in the hand. The light of the counter is painted on the kettle, and its far side is dark: turned round in the hand it takes the light of the hand. */
export const kettleHeld = uniform(0)
function inTheHand() {
  const p = positionLocal as N, soft = (a: number, b: number, v: N): N => smoothstep(a, b, v), dent = mx_noise_float(p.mul(42)) as N
  let c: N = mix(color('#b8752a'), color('#dda044'), soft(-0.55, 0.75, dent.mul(0.55).add(p.y.sub(0.07).mul(7))))
  for (const y of [0.048, 0.083, 0.116]) { const d = p.y.sub(y) as N, on = p.x.abs().lessThan(0.16).select(1, 0); c = mix(c, color('#7c4717'), soft(0.0007, 0.0022, d.add(0.0014).abs()).oneMinus().mul(on).mul(0.8)); c = mix(c, color('#f6cf7d'), soft(0.0005, 0.002, d.sub(0.0014).abs()).oneMinus().mul(on).mul(0.75)) }
  c = mix(c, color('#a5683a').mul(dent.mul(0.12).add(1)), soft(0.279, 0.283, p.y).mul(soft(0.086, 0.082, p.x.abs()))) // the bamboo round the handle
  c = mix(c, color('#3b2a2c'), soft(0.192, 0.196, p.y).mul(soft(0.026, 0.023, vec2(p.x, p.z).length())).mul(soft(0.26, 0.25, p.y)))
  return ((inkMaterial(propLight, c, T.FrontSide, 0.6).colorNode as N).mul(handLight.goods))
}
/** Smooth over the seams of the painted model. */
function smooth(g: T.BufferGeometry) {
  g.computeVertexNormals(); const p = g.attributes.position!, n = g.attributes.normal!, sum = new Map<string, T.Vector3>(), v = new T.Vector3(), key = (i: number) => [p.getX(i), p.getY(i), p.getZ(i)].map((q) => Math.round(q * 5000)).join()
  for (let i = 0; i < p.count; i++) { const k = key(i), s = sum.get(k) ?? new T.Vector3(); s.add(v.fromBufferAttribute(n, i)); sum.set(k, s) }
  for (let i = 0; i < p.count; i++) { v.copy(sum.get(key(i))!).normalize(); n.setXYZ(i, v.x, v.y, v.z) }
}
let kettles: { whole: Part; open: Part; lid: Part } | undefined
function kettleParts() {
  const from = wares(); if (kettles || !from) return kettles
  const geometry = cut(from, KETTLE, HOB); smooth(geometry)
  const hand = inTheHand(), both = (mask: N) => { const m = paint(from, mask, true); m.colorNode = mix(m.colorNode as N, hand, kettleHeld); return m }, here = within(KETTLE, HOB), p = positionLocal as N
  const lid = vec2(p.x, p.z).length().lessThan(kettleAt.hole).and(p.y.greaterThan(0.15)).and(p.y.lessThan(0.25))
  return (kettles = { whole: { geometry, material: both(here) }, open: { geometry, material: both(here.and(lid.not())) }, lid: { geometry, material: paint(from, here.and(lid), false) } })
}
export function kettle(part: 'whole' | 'open' | 'lid') {
  const k = kettleParts()?.[part]; if (!k) return null
  const m = new T.Mesh(k.geometry, k.material); m.name = 'job kettle ' + part; m.renderOrder = 990; m.frustumCulled = false; return m
}

let panPart: Part | undefined
const PAN_AT = new T.Vector3(PAN.x, 0, PAN.z)
/** The pot on the counter with all that is in it, in the coordinates of the shop: while the job runs the shop leaves its own out, and this one stands there. The ladle that hangs in it is in your hand. */
export function panOf() {
  const from = wares(); if (!from) return null
  panPart ??= { geometry: cut(from, PAN, PAN_AT, (b) => b.max.y > 1.1), material: paint(from, within(PAN, PAN_AT), false) }
  const g = new T.Group(), pot = new T.Mesh(panPart.geometry, panPart.material), pieces: { name: string; object: T.Object3D; at: T.Vector3; size: number }[] = []
  g.name = 'job pot'; g.userData.frame = frames.shop; pot.position.copy(PAN_AT); g.add(pot)
  frames.shop.group.traverse((o) => {
    if (o.name === 'broth' && (o as T.Mesh).isMesh) { const b = o as T.Mesh, c = new T.Mesh(b.geometry, b.material); toShop(b).decompose(c.position, c.quaternion, c.scale); g.add(c) }
    if (o.userData.pot && !o.parent?.userData.pot) { const c = o.clone(true); c.visible = true; c.traverse((x) => x.layers.set(0)); g.add(c); pieces.push({ name: o.name, object: c, at: c.position.clone(), size: Math.max(...propSize(o.name).toArray()) * c.scale.x }) }
  })
  g.traverse((o) => { if ((o as T.Mesh).isMesh) o.frustumCulled = false })
  /** The shop may be laid out anew while the job runs; what it puts in the pot then stays away until the job is over. */
  const alone = () => { for (const o of frames.shop.group.children) if (o.name === 'loose shop') for (const q of o.children) if (q.userData.pot) q.visible = false }
  return { object: g, pieces, alone }
}
/** Keeps `o`, which hangs on the hands, where the shop is: inside it one counts in the coordinates of the shop. */
export function keepThere(o: T.Object3D) { o.matrixAutoUpdate = false; o.parent!.updateWorldMatrix(true, false); o.matrix.copy(o.parent!.matrixWorld).invert().multiply(frames.shop.group.matrix); o.matrixWorldNeedsUpdate = true }

// ---- the three paper lanterns for the wicks. They hang open and unlit from a beam by the counter; for the work they come down on the same cords.
/** Under the ceiling, how far below it they hang while nobody works (their feet stay over 2.2 m), and how far they come down: before the eyes. */
const CEILING = 2.71, HUNG = 0.16, DOWN = 0.6, TALL = 0.3, WIDE = 0.105
export const lampSpots = [-1, 0, 1].map((i) => new T.Vector3(1.5 - i * 0.29, 0, 1.12))
/** What they are asked to do; `move` brings them there, also after the job was broken off. */
export const lampWish = { down: 0, glow: [0, 0, 0] }
let low = 0
const burn = [0, 0, 0]
/** No two hung quite alike: a little lower, a little askew. Gone by the time they are down. */
const SLACK = [0, 0.028, 0.01], ASKEW = [0.035, -0.02, -0.045]
export function moveLamps(dt: number) {
  if (!lamps || (low === lampWish.down && !low)) return
  low += T.MathUtils.clamp(lampWish.down - low, -dt / 0.9, dt / 0.9)
  const k = T.MathUtils.smoothstep(low, 0, 1)
  lamps.forEach((l, i) => { burn[i]! += (lampWish.glow[i]! /* they burn on until they are up again */ - burn[i]!) * (1 - Math.exp(-dt * 6)); if (!low) { burn[i] = 0; l.wick.scale.y = 1 } l.set(k, burn[i]! * T.MathUtils.smoothstep(low, 0, 0.5)) })
}
type Lamp = { group: T.Group; set(/** 0 hung up, 1 down for the work. */ down: number, glow: number): void; wick: T.Mesh; top: T.Vector3 }
let lamps: Lamp[] | undefined
function makeLamps() {
  const ink = new T.MeshBasicNodeMaterial(); ink.colorNode = mix(color('#1f1720'), color('#5b4350'), (normalView as N).y.clamp(0, 1)).mul(propTint)
  // underneath: a pale round of paper in a black ring
  ink.colorNode = mix((color('#c98f5c') as N).mul(propTint), ink.colorNode as N, smoothstep(0.036, 0.039, vec2((positionLocal as N).x, (positionLocal as N).z).length()).max(smoothstep(-0.0075, -0.007, (positionLocal as N).y)))
  const cordPaint = new T.MeshBasicNodeMaterial(); cordPaint.colorNode = (color('#8c6a4a') as N).mul(propTint)
  const wickPaint = new T.MeshBasicNodeMaterial(); wickPaint.colorNode = (color('#f0dcb4') as N).mul(propTint)
  const shell = new T.LatheGeometry(Array.from({ length: 41 }, (_, i) => { const u = 1 - i / 40 /* from below upwards, or the paper is inside out */, a = (u - 0.5) * 2; return new T.Vector2(0.052 + (WIDE - 0.052) * Math.sqrt(Math.max(0, 1 - a * a)) - (i % 4 === 0 ? 0.0028 : 0), -u) }), 30)
  const cap = new T.CylinderGeometry(0.056, 0.056, 0.016, 28), cordShape = new T.CylinderGeometry(0.0028, 0.0028, 1, 6).translate(0, 0.5, 0), wickShape = new T.CylinderGeometry(0.0045, 0.006, 0.05, 8).translate(0, 0.025, 0), hookShape = new T.TorusGeometry(0.014, 0.0035, 6, 16)
  return lampSpots.map((at, i): Lamp => {
    const g = new T.Group(); g.name = 'job lantern'; g.position.set(at.x, CEILING, at.z)
    const lit = uniform(0), face = normalView.z.clamp(0, 1), rib = (positionLocal as N).y.mul(Math.PI * 20).cos().mul(0.5).add(0.5).pow(6)
    const m = new T.MeshBasicNodeMaterial()
    m.colorNode = mix(mix(color('#8f3f33'), color('#d5785a'), face.pow(1.4)).mul(propTint), mix(color('#d8431f'), color('#ffe39a'), face.pow(2)), lit.max(trimmed.mul(0.32))).mul(rib.mul(-0.3).add(1))
    const paper = new T.Mesh(shell, m), over = new T.Mesh(cap, ink), under = new T.Mesh(cap, ink), cord = new T.Mesh(cordShape, cordPaint), wick = new T.Mesh(wickShape, wickPaint), hook = new T.Mesh(hookShape, ink)
    inkOutline(over, 0.0016); wick.position.set(0.026, 0.008, 0.03)
    g.add(paper, over, under, cord, wick, hook); paper.scale.y = TALL; under.position.y = -TALL
    const lamp: Lamp = { group: g, wick, top: new T.Vector3(), set(down, glow) {
      const y = CEILING - T.MathUtils.lerp(HUNG + SLACK[i]!, DOWN, down), rise = CEILING + 0.012 - y, askew = ASKEW[i]! * (1 - down)
      g.position.y = y; g.rotation.z = askew; cord.scale.y = rise + 0.048; hook.position.y = rise; lit.value = glow
      lamp.top.set(at.x + 0.026, y + 0.05, at.z + 0.03)
    } }
    lamp.set(0, 0); return lamp
  })
}
export const lanterns = () => lamps

// ---- what lies there while nobody works
let dressed = false
/** Once, as soon as the shop is there. */
export function dress() {
  if (dressed || !hasProp('onigiri_plain')) return
  const from = wares(); if (!from) return
  dressed = true
  lamps = makeLamps(); frames.shop.group.add(...lamps.map((l) => l.group))
  // the rice balls on the board: the same as the ones you make. The painted ones give up their place
  const m = toShop(from), back = m.clone().invert(), { of, boxes } = islands(from.geometry, m, BOARD), p = from.geometry.attributes.position as T.BufferAttribute, gone = new Set<number>()
  boxes.forEach((b, i) => { const c = b.getCenter(new T.Vector3()), d = b.getSize(new T.Vector3()); if (b.min.y > BOARD.low && b.max.y < BOARD.high && Math.abs(c.x - BOARD.x) < BOARD.dx && Math.abs(c.z - BOARD.z) < BOARD.dz && d.y > 0.012 && c.x < -0.745 /* the salt bowl stays */) gone.add(i) })
  if (!gone.size) return
  const away = new T.Vector3(BOARD.x, 0.94, BOARD.z).applyMatrix4(back)
  for (let i = 0; i < p.count; i++) if (gone.has(of[i]!)) p.setXYZ(i, away.x, away.y, away.z)
  p.needsUpdate = true
  const tray = new T.Group(); tray.name = 'rice at rest'
  for (let i = 0; i < 9; i++) {
    if (i === 5) continue
    const name = 'onigiri_' + ['salmon', 'plum', 'plain'][i % 3], g = prop(name), row = Math.floor(i / 5)
    g.scale.setScalar(0.088 / propSize(name).x); g.position.set(-1.26 + (i % 5) * 0.118 + row * 0.05, 0.984, -3.205 + row * 0.12); g.rotation.y = 0.16 * Math.sin(i * 2.7); tray.add(g)
  }
  frames.shop.group.add(tray)
}

// ---- the mop: its head lies flat on the floor however the pole is held
let headShape: { from: T.BufferGeometry; geometry: T.BufferGeometry } | undefined
/** Only the head of the mop model, without its short pole. */
export function mopHead(model: T.Object3D) {
  model.traverse((o) => {
    const mesh = o as T.Mesh; if (!mesh.isMesh) return
    const g = mesh.geometry
    if (headShape?.geometry === g) return
    if (headShape?.from !== g) {
      const p = g.attributes.position!, ix = g.index!, keep: number[] = [], v = new T.Vector3(); mesh.updateMatrix()
      const low = (i: number) => v.fromBufferAttribute(p, i).applyMatrix4(mesh.name === 'mop' ? mesh.matrix : mesh.parent!.matrix).y < 0.262
      for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (t.every(low)) keep.push(...t) }
      const out = new T.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) out.setAttribute(k, a); out.setIndex(keep); out.computeBoundingSphere(); headShape = { from: g, geometry: out }
    }
    mesh.geometry = headShape!.geometry
  })
  return model
}
