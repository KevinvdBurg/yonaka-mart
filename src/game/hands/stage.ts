import * as T from 'three/webgpu'
import { attribute, color, mix, normalView, positionLocal, uniform, uv } from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { inkMaterial, inkOutline } from '../../engine/ink'
import type { HandsHost } from '../contracts'
import { WRIST, type Grip, type Order, type V3 } from './hand'
import { round } from './round'
import { HAND, handFor, heldAs, order } from './store'
import { grips, thin } from './grips'
import { BOARD, POT, SPREAD, PAN, ringShape, bench, coffeeShape, dressed, plainPaint, shade, streamPaint, streamShape } from './bench'
import { handLight, nearDepth, paints, sleeveShape } from './skin'


const light = {
  key: new T.Vector3(-0.4, 0.85, 0.4),
  rim: new T.Vector3(0.6, 0.4, -1),
  keyColor: '#ffdfb6',
  rimColor: '#98c8de',
  fill: '#c9a98a',
}

/** Goods in the hand keep one material each, so nothing is built again the next time. They take the light of the hand. */
const inHand = new Map<T.Material, T.Material>()
function lit(from: T.Material) {
  let m = inHand.get(from) as T.MeshBasicNodeMaterial | undefined
  if (!m) {
    const source = from as T.MeshBasicNodeMaterial, paint = source.colorNode as any
    if (source.outputNode) m = paints().goods as T.MeshBasicNodeMaterial
    else { m = source.clone() as T.MeshBasicNodeMaterial; if (paint) m.colorNode = paint.rgb.mul(handLight.goods) }
    m.depthNode = nearDepth; inHand.set(from, m)
  }
  return m
}

/** One paint and one line for everything built in code. */
let boardPaint: T.MeshBasicNodeMaterial | undefined, boardLine: T.Material
function board() {
  if (!boardPaint) {
    boardPaint = inkMaterial(light); boardPaint.colorNode = (boardPaint.colorNode as any).mul(handLight.goods)
    boardLine = inkOutline(new T.Mesh(new T.PlaneGeometry(), boardPaint), 0.0013).material as T.Material
  }
  return boardPaint
}

/** The same paint with a light brush, for large flat things such as the microwave. */
let calmPaint: T.MeshBasicNodeMaterial | undefined
export function calm(o: T.Object3D) {
  if (!calmPaint) { calmPaint = inkMaterial(light, undefined, undefined, 0.2); calmPaint.colorNode = (calmPaint.colorNode as any).mul(handLight.goods); calmPaint.depthNode = nearDepth /* as everything in the hands, or its own inside and lines show in front of it */ }
  o.traverse((m) => { if (m instanceof T.Mesh && m.material === boardPaint) m.material = calmPaint! })
}

let frothPaint: T.MeshBasicNodeMaterial | undefined
function froth() {
  if (!frothPaint) { frothPaint = new T.MeshBasicNodeMaterial(); frothPaint.colorNode = attribute<'vec3'>('color', 'vec3').mul(handLight.goods) }
  return frothPaint
}

/** `orders`: nothing is made, only written down what hands it would take. */
/** One curl of steam, soft at its edges. */
export function wisp() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 192
  const g = c.getContext('2d')!
  for (let i = 0; i < 60; i++) {
    const t = i / 59, x = 32 + 13 * Math.sin(t * 7.5), y = 176 - t * 160, r = 7 + 9 * Math.sin(t * Math.PI), a = g.createRadialGradient(x, y, 0, x, y, r)
    a.addColorStop(0, '#fff7e622'); a.addColorStop(1, '#fff7e600'); g.fillStyle = a; g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; return map
}
export function stage(parent: T.Group, host: HandsHost, orders?: Order[]) {
  const root = new T.Group()
  parent.add(root)
  const geometries = new Set<T.BufferGeometry>()
  const materials = new Set<T.Material>()
  const textures: T.Texture[] = []
  /** Over the room. `own`: made for this stage only, and thrown away with it. */
  function overlay(obj: T.Object3D, own = true) {
    obj.renderOrder = 990
    if (obj instanceof T.Mesh) {
      for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        m.depthNode = nearDepth
        if (own) materials.add(m)
      }
    }
  }
  function group(x = 0, y = 0, z = 0, p: T.Object3D = root) {
    const g = new T.Group()
    g.position.set(x, y, z)
    p.add(g)
    return g
  }
  function prop(name: string | T.Object3D, size: number, x = 0, y = 0, z = 0, p: T.Object3D = root) {
    const g = group(x, y, z, p)
    try {
      const model = typeof name === 'string' ? host.prop(name) : name
      const bounds = new T.Box3().setFromObject(model)
      const d = bounds.getSize(new T.Vector3())
      const span = Math.max(d.x, d.y, d.z)
      if (!span || !Number.isFinite(span)) throw Error('Empty bounds')
      model.position.sub(bounds.getCenter(new T.Vector3()))
      const fit = group(0, 0, 0, g)
      fit.scale.setScalar(size / span)
      fit.add(model)
      model.traverse((obj) => {
        if (obj instanceof T.Mesh) obj.material = Array.isArray(obj.material) ? obj.material.map(lit) : typeof name === 'string' && dressed[name] && (obj.material as any).outputNode ? dressed[name]!() : lit(obj.material)
        obj.renderOrder = 990
      })
    } catch (error) {
      console.warn('Missing hand prop', name, error)
      shape('#dd7353', size * 0.55, size * 0.55, size * 0.55, 0, 0, 0, g)
    }
    return g
  }
  /** A thing in the paint of the hands at its own size and place, not fitted to anything. */
  function goods(model: T.Object3D, p: T.Object3D = root) {
    model.traverse((o) => { if (o instanceof T.Mesh) o.material = lit(o.material); o.renderOrder = 990 })
    p.add(model); return model
  }
  function shape(
    tint: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    p: T.Object3D = root,
    round = false,
  ) {
    const geo = round
      ? new T.SphereGeometry(1, 18, 12).scale(w / 2, h / 2, d / 2)
      : new RoundedBoxGeometry(w, h, d, 2, Math.min(0.014, w * 0.36, h * 0.36, d * 0.36))
    return solid(geo, tint, x, y, z, p, Math.min(w, h, d) > 0.009, h)
  }
  /** Any shape built in code, in the paint and the line of the board. `tall` is over what height the colour runs from dark to light. */
  function solid(geo: T.BufferGeometry, tint: string, x: number, y: number, z: number, p: T.Object3D = root, line = true, tall = 1) {
    const rgb = new T.Color(tint)
    const pos = geo.getAttribute('position')
    const colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
    for (let i = 0; i < pos.count; i++) {
      const k = 0.94 + (0.2 * pos.getY(i)) / tall + 0.045 * Math.sin(i * 42)
      colors.setXYZ(i, rgb.r * k, rgb.g * k, rgb.b * k)
    }
    geo.setAttribute('color', colors)
    geometries.add(geo)
    const m = new T.Mesh(geo, board())
    p.add(m)
    m.position.set(x, y, z)
    if (line) m.add(new T.Mesh(geo, boardLine))
    m.traverse((o) => overlay(o, false))
    return m
  }
  /** A flat or soft thing with a paint of its own: glass, lettering, a wisp. Thrown away with the stage. */
  function own(geo: T.BufferGeometry, paint: T.MeshBasicNodeMaterial, p: T.Object3D = root) {
    geometries.add(geo)
    if (paint.map) textures.push(paint.map)
    const m = new T.Mesh(geo, paint)
    p.add(m); overlay(m)
    return m
  }
  /** Something round, turned on a lathe: [radius, height] from the bottom up. */
  function turned(tint: string, outline: number[][], x: number, y: number, z: number, p: T.Object3D = root) {
    const geo = new T.LatheGeometry(outline.map(([r, h]) => new T.Vector2(r, h)), 28)
    const rgb = new T.Color(tint),
      pos = geo.getAttribute('position'),
      colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
    for (let i = 0; i < pos.count; i++) {
      const k = 0.92 + 1.1 * Math.max(-0.2, pos.getY(i)) + 0.04 * Math.sin(i * 42)
      colors.setXYZ(i, rgb.r * k, rgb.g * k, rgb.b * k)
    }
    geo.setAttribute('color', colors)
    geometries.add(geo)
    const m = new T.Mesh(geo, board())
    p.add(m)
    m.position.set(x, y, z)
    m.add(new T.Mesh(geo, boardLine))
    m.traverse((o) => overlay(o, false))
    return m
  }
  function flat(geo: T.BufferGeometry, paint: T.Material, x: number, y: number, z: number, p: T.Object3D = root) {
    geometries.add(geo)
    const m = new T.Mesh(geo, paint)
    m.position.set(x, y, z); m.renderOrder = 990; p.add(m)
    return m
  }
  /** The soft shadow of something that lies on the counter. */
  const under = (w: number, h: number, x = 0, y = 0, z = -0.02) => flat(new T.PlaneGeometry(w + 2 * SPREAD, h + 2 * SPREAD), shade(w, h), x, y, z)
  /** The old cutting board, with its shadow. */
  function boardOf() {
    const m = flat(new RoundedBoxGeometry(...BOARD, 3, 0.011), bench.wood(), 0, 0, -0.009); m.add(new T.Mesh(m.geometry, (board(), boardLine))); m.children[0]!.renderOrder = 990
    under(BOARD[0], BOARD[1], 0.006, -0.022, -0.03)
    return m
  }
  const brothIn = (z: number) => flat(new T.PlaneGeometry(...PAN), bench.broth(), 0, 0.0425, z)
  /** A raft of foam lying on broth that stands in the room. It keeps its own depth, so what sticks out of the broth hides it. */
  function foam() {
    // one raft is a big bubble and two small ones clinging to it
    const middle = new T.Color('#fff8e2'), rim = new T.Color('#ecd29a')
    const rounds = [[0, 0, 1, 0], [0.95, 0.3, 0.48, 0.0002], [-0.6, -0.78, 0.36, 0.0004]].map(([x, z, r, y]) => {
      const g = new T.CircleGeometry(r, 18).rotateX(-Math.PI / 2).translate(x!, y!, z!), tint = new Float32Array(g.getAttribute('position').count * 3)
      for (let i = 0; i < tint.length / 3; i++) (i ? rim : middle).toArray(tint, i * 3)
      g.setAttribute('color', new T.BufferAttribute(tint, 3)); return g
    })
    const geo = mergeGeometries(rounds); for (const g of rounds) g.dispose()
    geometries.add(geo)
    const m = new T.Mesh(geo, froth()); m.renderOrder = 990; m.frustumCulled = false; root.add(m)
    return m
  }
  /** Fills a coffee pot made with `prop`. */
  const coffeeIn = (g: T.Object3D) => flat(coffeeShape(), bench.coffee(), POT, 0, 0, g.children[0]!.children[0]!)
  const ring = (r: number, y: number, p: T.Object3D) => flat(ringShape(r), plainPaint(), 0, y, 0, p)
  /** The inside of a kettle, seen through the hole where its lid was. */
  function well(r: number, deep: number, p: T.Object3D, belly = 1.5) {
    const geo = new T.LatheGeometry([[0, -deep], [r * belly, -deep], [r * (0.9 * belly), -deep * 0.4], [r, 0]].map(([x, y]) => new T.Vector2(x, y)), 32), dark = new T.Color('#2c190f'), light = new T.Color('#8a5a24')
    const at = geo.attributes.position!, tint = new Float32Array(at.count * 3), c = new T.Color()
    for (let i = 0; i < at.count; i++) c.copy(dark).lerp(light, Math.max(0, 1 + at.getY(i) / deep) ** 2).toArray(tint, i * 3)
    geo.setAttribute('color', new T.BufferAttribute(tint, 3)); return flat(geo, plainPaint(), 0, 0, 0, p)
  }
  const stream = (tint: string) => flat(streamShape(tint), streamPaint(), 0, 0, 0)
  function surface(canvas: HTMLCanvasElement, w = 0.53, h = 0.318, clear = false) {
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    textures.push(map)
    const geo = new T.PlaneGeometry(w, h)
    geometries.add(geo)
    const mesh = new T.Mesh(geo, new T.MeshBasicNodeMaterial({ map, transparent: clear, depthWrite: !clear }))
    mesh.position.z = clear ? -0.05 : 0.026
    root.add(mesh)
    overlay(mesh)
    return { map, mesh }
  }
  /** Paper with a flame behind it: bright in the middle, red at the rim. Dark until lit. */
  function lampPaper(w: number, h: number, d: number, x: number, y: number, z: number) {
    const geo = new T.SphereGeometry(1, 28, 18).scale(w / 2, h / 2, d / 2)
    geometries.add(geo)
    const lit = uniform(0), face = normalView.z.clamp(0, 1), ribs = positionLocal.y.mul(190).sin().mul(0.5).add(0.5).pow(6)
    const cold = mix(color('#6b2f35'), color('#c6644a'), face.pow(1.4)), warm = mix(color('#d8431f'), color('#ffe39a'), face.pow(2.2))
    const m = new T.MeshBasicNodeMaterial()
    m.colorNode = mix(cold, warm, lit).mul(ribs.mul(-0.32).add(1))
    const mesh = new T.Mesh(geo, m)
    mesh.position.set(x, y, z)
    root.add(mesh)
    inkOutline(mesh, 0.0016)
    mesh.traverse((o) => overlay(o))
    const halo = new T.Mesh(new T.PlaneGeometry(w * 3, h * 3), new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
    geometries.add(halo.geometry)
    halo.material.colorNode = color('#ff9a3c').mul(uv().sub(0.5).length().mul(2).oneMinus().clamp(0, 1).pow(2.4)).mul(lit).mul(0.6)
    halo.position.set(x, y, z - 0.09)
    root.add(halo)
    overlay(halo)
    return lit
  }
  /** Closes a hand on `points` (coordinates of `parent`); `side` -1 is the left one. The same name always gives the same hand, so it is made once. */
  function hold(name: string, side: number, points: () => V3[], g: Grip, parent: T.Object3D, blocked?: () => V3[]) {
    if (orders && !heldAs(name)) { orders.push(order(name, side, points(), g, blocked?.())); return null }
    const { pose, frame, shape } = handFor(name, side, points, g, blocked), { skin, coat, skinLine, coatLine } = paints()
    const flip = group(0, 0, 0, parent), h = group(0, 0, 0, flip), m = new T.Matrix4().fromArray(frame)
    flip.scale.set(side * HAND, HAND, HAND)
    h.applyMatrix4(m)
    const up = new T.Vector3(...pose.arm).negate().normalize(), at = new T.Vector3(...WRIST).addScaledVector(up, round(0, 0.022)), arm = group(at.x, at.y, at.z, h), front = new T.Vector3(0, 0, 1).transformDirection(m.invert()), x = new T.Vector3().crossVectors(up, front).normalize()
    arm.scale.set(round(1, 1.06), 1, round(1, 1.06))
    arm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, up, front.crossVectors(x, up)))
    for (const [geo, paint, line, p] of [[shape, skin, skinLine, h], [sleeveShape(), coat, coatLine, arm]] as const) {
      const mesh = new T.Mesh(geo, paint); mesh.add(new T.Mesh(geo, line)); p.add(mesh)
      mesh.traverse((o) => { o.renderOrder = 990; o.userData.sleeve = p === arm })
    }
    return flip
  }
  const rod = (r: number, turn: number, long = 0.3): V3[] => Array.from({ length: 900 }, (_, i) => { const a = i * 2.39996, y = long * (i / 899 - 0.5), x = Math.cos(a) * r; return [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn), Math.sin(a) * r] })
  // The origin is the centre of the shaft. Turn the fingers with the tool, independently of the forearm.
  function grip(side: number, radius: number, roll = 0, parent = root, forearm: V3 = [0.5, -0.78, 0.4], wrist = 0) {
    const g = group(0, 0, 0, parent), c = Math.cos(roll), n = Math.sin(roll), turn = ([x, y, z]: V3): V3 => [x * side * c - y * n, (x * side * n + y * c), z]
    // A tool that lies across is taken from above: back of the hand to the eye, thumb along the handle to the working end.
    const over = Math.abs(roll) > 0.98, palm: V3 = over ? [c * 0.12, n * 0.12, -0.98] : turn(grips.wrap.palm)
    const fingers: V3 = over ? [-c * 0.98, -n * 0.98, -0.12] : turn(grips.wrap.fingers)
    // `wrist` rolls the hand about the shaft, so that a fist taken from above shows its knuckles
    const k: V3 = [-n, c, 0], rolled = (v: V3): V3 => { const d = (k[0] * v[0] + k[1] * v[1]) * (1 - Math.cos(wrist)), across = [k[1] * v[2], -k[0] * v[2], k[0] * v[1] - k[1] * v[0]]; return [0, 1, 2].map((i) => v[i]! * Math.cos(wrist) + across[i]! * Math.sin(wrist) + k[i]! * d) as V3 }
    const mirror = ([x, y, z]: V3): V3 => [x * side, y, z]
    hold(`grip ${side} ${radius} ${roll} ${forearm} ${wrist}`, side, () => rod(radius, roll), { ...grips.wrap, fingers: mirror(rolled(fingers)), palm: mirror(rolled(palm)), ...(radius < 0.02 ? thin : {}), ...(over ? { arm: forearm, aim: [0.8, 0.1, 0.55] as V3, aimTo: [0.85, 0.25, 0.5] as V3, thumb: [0, 0.35, 0.35] } : {}) }, g)
    return g
  }
  // The top of the palm is y=0. Fingers cup the underside and the thumb rests on the near edge.
  function support(side: number, width: number, depth: number, parent = root) {
    const g = group(0, 0, 0, parent)
    const dish = (): V3[] => Array.from({ length: 1100 }, (_, i) => { const a = i * 2.39996, t = i / 1099, r = t < 0.4 ? t / 0.4 : 1, y = t < 0.4 ? 0 : ((t - 0.4) / 0.6) * 0.07; return [Math.cos(a) * r * width * (1 + y * 2), y, Math.sin(a) * r * depth * (1 + y * 2)] })
    hold(`under ${side} ${width} ${depth}`, side, dish, { ...grips.carry, at: [side * width * 0.8, 0.005, 0.02] }, g)
    return g
  }
  /** An empty hand, open and at ease. */
  function hand(side: number, curl = 0, spread = 1) {
    const g = group(side * 0.26, -0.13, 0.09)
    hold(`open ${side} ${curl} ${spread}`, side, () => [[0, 0, 9]], { ...grips.pinch, fingers: [-0.55, 0.8, -0.2], palm: [-0.3, -0.1, -0.95], off: 0, open: [0.16 + curl, 0.24 + curl, 0.16 + curl * 0.6], shut: [0.2 + curl, 0.3 + curl, 0.2 + curl * 0.6], aim: [0.75 * spread, 0.62, 0.35], aimTo: [0.75 * spread, 0.62, 0.35], thumb: [0, 0.2, 0.2] }, g)
    return g
  }
  function dispose() {
    root.removeFromParent()
    for (const resource of [...materials, ...geometries, ...textures]) resource.dispose()
  }
  root.renderOrder = 990
  return { root, group, goods, well, solid, own, prop, shape, under, boardOf, brothIn, foam, coffeeIn, ring, stream, turned, flat, lampPaper, hand, grip, support, hold, surface, dispose }
}
