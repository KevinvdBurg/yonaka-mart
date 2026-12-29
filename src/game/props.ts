import { coming } from '../engine/progress'
import * as THREE from 'three/webgpu'
import { attribute, color, mix, mx_noise_float, normalView, output, positionGeometry, positionLocal, select, smoothstep, time, uniform, vec2, vec3, vec4, vertexColor } from 'three/tsl'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { inkMaterial, inkOutline, type InkLight } from '../engine/ink'
import { steam } from '../fx/steam'

export const propLight: InkLight = { key: new THREE.Vector3(-0.35, 0.8, 0.5), keyColor: '#ffd9a0', rim: new THREE.Vector3(0.6, 0.4, -0.7), rimColor: '#7fb8c4', fill: '#6b7f9c' }
/** Multiplies every prop standing in the world, so they darken with the room. */
export const propTint = uniform(new THREE.Color(1, 1, 1))

const shapes = new Map<string, THREE.Mesh>()
/** The parts, never the first copy's mesh: whoever holds a copy may swap its material. */
const outlines = new Map<string, Pick<THREE.Mesh, 'geometry' | 'material'>>()
const shells = new Map<string, THREE.BufferGeometry>()
/** local: as in inkMaterial. */
export function painted(held: boolean, redo = (c: any): any => c, local?: any) {
  const was = vertexColor(), pigment = { rgb: redo(was.rgb), a: was.a }
  const base = held ? pigment.rgb : pigment.rgb.mul(propTint)
  const m = inkMaterial(propLight, base, THREE.DoubleSide, 1, local)
  // Printed ink stays legible in shadow. The wick and lamp paper carry their own light.
  const print = mix(pigment.rgb, base.mul(0.88), smoothstep(0.4, 0.6, pigment.a))
  m.outputNode = vec4(mix(print, output.rgb, smoothstep(0.65, 1, pigment.a).mul(held ? 0.73 : 0.84)), 1)
  return m
}
const worldMat = painted(false), heldMat = painted(true)
/** The kettle has one look everywhere: hammered brass with three ribs, by the same formula as at the counter (hands/bench.ts, `brass`). */
let brassMat: ReturnType<typeof painted> | undefined
const brass = () => (brassMat ??= painted(false, (c) => {
  const p = positionLocal as any, dent = mx_noise_float(p.mul(48)) as any
  let gold: any = mix(color('#b8752a'), color('#dda044'), smoothstep(-0.55, 0.75, dent.mul(0.55).add(p.y.sub(0.055).mul(9))))
  const body = smoothstep(0.09, 0.094, vec2(p.x.sub(0.0079), p.z).length()).oneMinus()
  for (const y of [0.034, 0.059, 0.083]) {
    const d = p.y.sub(y * 1.15)
    gold = mix(gold, color('#7c4717'), smoothstep(0.0007, 0.0018, d.add(0.0012).abs()).oneMinus().mul(body).mul(0.8))
    gold = mix(gold, color('#f6cf7d'), smoothstep(0.0005, 0.0016, d.sub(0.0012).abs()).oneMinus().mul(body).mul(0.75))
  }
  return select(c.g.greaterThan(0.25).and(c.b.lessThan(0.15)), gold, c)
}))
const clear = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
const glint = normalView.z.abs().oneMinus().pow(2)
clear.colorNode = mix(vertexColor().rgb, color('#fffce7'), glint)
clear.opacityNode = glint.mul(0.48).add(0.115)

// Blender stores clear vinyl, glass and film with zero alpha. They need a separate
// transparent draw so the shaft, marble and food inside still write depth.
function splitShell(name: string, geometry: THREE.BufferGeometry) {
  const index = geometry.index, paint = geometry.attributes.color
  if (!index || paint?.itemSize !== 4) return
  const shell: number[] = [], body: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i)
    const target = paint.getW(a) < 0.1 ? shell : body
    target.push(a, index.getX(i + 1), index.getX(i + 2))
  }
  if (!shell.length) return
  const skin = new THREE.BufferGeometry()
  for (const [key, attr] of Object.entries(geometry.attributes)) skin.setAttribute(key, attr)
  skin.setIndex(shell)
  shells.set(name, skin)
  geometry.setIndex(body)
}

/** The loose parts of a shape: which part each point belongs to, and the box round each part. With `near` only the points in reach of it are looked at. */
export function islands(g: THREE.BufferGeometry, m?: THREE.Matrix4, near?: { x: number; z: number; dx: number; dz: number }) {
  const p = g.attributes.position!, ix = g.index!, of = new Int32Array(p.count).fill(-1), v = new THREE.Vector3(), at = new Map<string, number>(), up: number[] = [], where: THREE.Vector3[] = []
  const top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]!]!; return i }
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m)
    if (near && (Math.abs(v.x - near.x) > near.dx + 0.1 || Math.abs(v.z - near.z) > near.dz + 0.1)) continue
    const key = `${Math.round(v.x * 2e4)} ${Math.round(v.y * 2e4)} ${Math.round(v.z * 2e4)}`; let k = at.get(key)
    if (k === undefined) { at.set(key, (k = up.length)); up.push(k); where.push(v.clone()) }
    of[i] = k
  }
  for (let i = 0; i < ix.count; i += 3) { const a = of[ix.getX(i)]!, b = of[ix.getX(i + 1)]!, c = of[ix.getX(i + 2)]!; if (a < 0 || b < 0 || c < 0) continue; up[top(a)] = top(b); up[top(b)] = top(c) }
  const boxes: THREE.Box3[] = [], name = new Map<number, number>()
  for (let i = 0; i < p.count; i++) { if (of[i]! < 0) continue; const k = of[i]!, t = top(k); let n = name.get(t); if (n === undefined) { name.set(t, (n = boxes.length)); boxes.push(new THREE.Box3()) } boxes[n]!.expandByPoint(where[k]!); of[i] = n }
  return { of, boxes }
}
/** The tea in the cup has the colour of the tea that is poured (hands/index.ts), not of coffee. */
function amber(g: THREE.BufferGeometry) {
  const p = g.attributes.position!, c = g.attributes.color!, deep = new THREE.Color('#b05a14'), light = new THREE.Color('#eda02c'), now = new THREE.Color()
  g.computeBoundingBox(); const high = g.boundingBox!.max.y, k = high / 0.086
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / k, r = Math.hypot(p.getX(i), p.getZ(i)) / k
    if (y < 0.0722 || y > 0.0762 || r > 0.0368 || c.getX(i) > 0.85) continue
    now.copy(deep).lerp(light, THREE.MathUtils.clamp((c.getX(i) - 0.2) / 0.38, 0, 1)); c.setXYZ(i, now.r, now.g, now.b)
  }
  c.needsUpdate = true
}
/** The coffee looked green: the model closes the ring round it with a flat lid of the pale rim colour, a millimetre above the coffee itself, and in the
 *  hand that lid turned olive. The lid goes, and what lies under it is a brown one can see is brown. */
function roasted(g: THREE.BufferGeometry) {
  const p = g.attributes.position!, c = g.attributes.color!, index = g.index!, deep = new THREE.Color('#7a3216'), light = new THREE.Color('#c0703a'), now = new THREE.Color()
  g.computeBoundingBox(); const k = g.boundingBox!.max.y / 0.105, high = (i: number) => p.getY(i) / k, out = (i: number) => Math.hypot(p.getX(i), p.getZ(i)) / k
  const lid = (i: number) => high(i) > 0.0915 && high(i) < 0.0925 && out(i) > 0.0385 && out(i) < 0.0395, kept: number[] = []
  for (let i = 0; i < index.count; i += 3) { const t = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]; if (!t.every(lid)) kept.push(...t) }
  g.setIndex(kept)
  for (let i = 0; i < p.count; i++) {
    if (high(i) < 0.0895 || high(i) > 0.0925 || out(i) > 0.0375 || c.getX(i) > 0.8) continue
    now.copy(deep).lerp(light, THREE.MathUtils.clamp((c.getX(i) - 0.1) / 0.6, 0, 1)); c.setXYZ(i, now.r, now.g, now.b)
  }
  c.needsUpdate = true
}
/** "Soaked all day": the radish has taken the colour of the broth, the cut and the rim more than the middle. */
function soaked(g: THREE.BufferGeometry) {
  const c = g.attributes.color!, tea = new THREE.Color('#ebb466')
  for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * tea.r, c.getY(i) * tea.g, c.getZ(i) * tea.b)
  c.needsUpdate = true
}
/** The black cloth of night 12 is the towel's shape without its stripes: near black, with the folds a little lighter. */
function blackened(towel: THREE.Mesh) {
  const m = towel.clone(); m.name = 'cloth_black'; m.geometry = towel.geometry.clone()
  const c = m.geometry.attributes.color!, dark = new THREE.Color('#1b1a26'), pale = new THREE.Color('#34323f'), now = new THREE.Color()
  for (let i = 0; i < c.count; i++) { now.copy(dark).lerp(pale, Math.min(c.getX(i), c.getY(i), c.getZ(i))); c.setXYZ(i, now.r, now.g, now.b) }
  return m
}
/** The pendulum of the wall clock (buy_clock in game_props.py) goes to and fro, a second each way. It is one mesh with the clock, so its points are marked. */
const PIN = [0, 0.165 * 1.15] as const, HANG = 0.185
function swinging(at: any) {
  const turn = time.mul(Math.PI).sin().mul(HANG).sub(HANG).mul(attribute('swing', 'float')) as any, x = at.x.sub(PIN[0]), y = at.y.sub(PIN[1]), c = turn.cos(), s = turn.sin()
  return vec3(x.mul(c).sub(y.mul(s)).add(PIN[0]), x.mul(s).add(y.mul(c)).add(PIN[1]), at.z)
}
function pendulum(g: THREE.BufferGeometry) {
  const { of, boxes } = islands(g), swing = new Float32Array(of.length)
  const goes = boxes.map((b) => b.max.y < 0.2 && b.min.y > 0.045 && b.max.x - b.min.x < 0.085 && b.max.z > 0.036 && b.min.x > -0.03)
  for (let i = 0; i < of.length; i++) if (of[i]! >= 0 && goes[of[i]!]) swing[i] = 1
  g.setAttribute('swing', new THREE.BufferAttribute(swing, 1))
}
let clockMat: ReturnType<typeof painted> | undefined
const clock = () => { if (!clockMat) { clockMat = painted(false, undefined, positionGeometry); clockMat.positionNode = swinging(positionLocal) } return clockMat }
/** Two sticks hold the lid of the steamer up, and steam comes out in front of it. */
function steaming(g: THREE.Group) {
  for (const side of [-1, 1]) {
    const stick = new THREE.CylinderGeometry(0.0075, 0.009, 0.15, 10).toNonIndexed(), n = stick.attributes.position!.count, wood = new THREE.Color('#a8703a')
    stick.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [wood.r, wood.g, wood.b]).flat(), 3))
    const m = solid(stick, 0.0016); m.position.set(side * 0.15, 0.487, 0.158); m.rotation.z = side * 0.06; g.add(m)
  }
  // under the lid it is low and gone before it touches the weave; what comes out rises from the buns at the open side, inside the rim, just in front of the edge of the lid, which cuts off a veil that runs into it: further out it seemed to come from the counter
  for (const [x, y, z, width, height, density] of [[0, 0.435, 0.1, 0.24, 0.07, 0.8], [-0.075, 0.49, 0.225, 0.13, 0.4, 0.95], [0.08, 0.49, 0.222, 0.13, 0.46, 0.95]] as const) {
    const s = steam({ width, height, density, color: '#ffe0b8', light: propTint }); s.object.position.set(x, y, z); g.add(s.object)
  }
}

export async function loadProps() {
  await Promise.all(['game_props'].map(async (f) => {
    try {
      const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/models/${f}.glb`, coming(`${f}.glb`))
      scene.traverse((o) => { if (o instanceof THREE.Mesh) { if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); if (f === 'game_props') splitShell(o.name, o.geometry); shapes.set(o.name, o); if (o.name === 'towel') shapes.set('cloth_black', blackened(o)); if (o.name === 'tea_cup') amber(o.geometry); if (o.name === 'coffee_cup') roasted(o.geometry); if (o.name === 'oden_daikon') soaked(o.geometry); if (o.name === 'buy_clock') pendulum(o.geometry) } })
    } catch (e) { console.warn('could not load', f, e) }
  }))
}
/** A copy that shares its shape with every other copy. Origin at the bottom centre. */
export function prop(name: string, held = false): THREE.Object3D {
  const src = shapes.get(name)
  if (!src) { console.warn('no prop called', name); const box = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15).translate(0, 0.075, 0), new THREE.MeshBasicNodeMaterial({ color: '#d2452f' })); box.name = name; return box }
  const mesh = new THREE.Mesh(src.geometry, held ? heldMat : name === 'tea_kettle' ? brass() : name === 'buy_clock' ? clock() : worldMat); mesh.name = name
  // files may carry a scale or turn on the node; keep it inside a clean parent
  mesh.quaternion.copy(src.quaternion); mesh.scale.copy(src.scale)
  const skin = shells.get(name)
  if (skin) mesh.add(new THREE.Mesh(skin, clear))
  let outline = outlines.get(name)
  if (!outline) {
    const { geometry, material } = inkOutline(mesh, name.startsWith('room_') ? 0.008 : skin ? 0.0007 : 0.00155)
    if (name === 'buy_clock') (material as THREE.MeshBasicNodeMaterial).positionNode = swinging((material as THREE.MeshBasicNodeMaterial).positionNode)
    outlines.set(name, { geometry, material })
  } else mesh.add(new THREE.Mesh(outline.geometry, outline.material))
  const g = new THREE.Group(); g.name = name; g.add(mesh); if (name === 'buy_steamer' && !held) steaming(g); return g
}
export const hasProp = (name: string) => shapes.has(name)
export function propSize(name: string) { const m = shapes.get(name); if (!m) return new THREE.Vector3(0.15, 0.15, 0.15); m.geometry.computeBoundingBox(); return m.geometry.boundingBox!.getSize(new THREE.Vector3()).multiply(m.scale) }
/** Something shaped in code, shaded like the other goods. The geometry needs vertex colours. */
export function solid(geometry: THREE.BufferGeometry, line = 0.0026) { const m = new THREE.Mesh(geometry, worldMat); if (line) inkOutline(m, line); return m }

/** The level of the broth in bowl_broth, in metres over the foot of the bowl. */
const BROTH = 0.0696
const shores = new Map<string, THREE.BufferGeometry | null>()
/** The pale line where the broth touches the food: the food cut at that level, two millimetres wide. */
function shore(name: string, scale: number, y: number) {
  if (shores.has(name)) return shores.get(name)!
  const src = shapes.get(name), P = src?.geometry.attributes.position, N = src?.geometry.attributes.normal, I = src?.geometry.index
  const at: number[] = [], paint: number[] = [], up: number[] = []
  if (src && P && N && I) {
    const cut = (BROTH - y) / scale, inner = new THREE.Color('#f0c274'), outer = new THREE.Color('#a8702a'), v = [0, 1, 2].map(() => new THREE.Vector3()), n = [0, 1, 2].map(() => new THREE.Vector3())
    for (let i = 0; i < I.count; i += 3) {
      for (let k = 0; k < 3; k++) { const a = I.getX(i + k); v[k]!.fromBufferAttribute(P, a).multiply(src.scale).applyQuaternion(src.quaternion); n[k]!.fromBufferAttribute(N, a).applyQuaternion(src.quaternion) }
      const ends: [THREE.Vector3, THREE.Vector3][] = []
      for (let k = 0; k < 3; k++) {
        const a = v[k]!, b = v[(k + 1) % 3]!
        if (a.y < cut === b.y < cut) continue
        const f = (cut - a.y) / (b.y - a.y), out = n[k]!.clone().lerp(n[(k + 1) % 3]!, f); out.y = 0
        ends.push([a.clone().lerp(b, f), out.normalize()])
      }
      if (ends.length !== 2) continue
      const [[a, na], [b, nb]] = ends as [[THREE.Vector3, THREE.Vector3], [THREE.Vector3, THREE.Vector3]]
      const w = 0.0024 / scale, corner = (p: THREE.Vector3, d: THREE.Vector3, far: number) => { at.push(p.x + d.x * w * far, cut + 0.0006 / scale, p.z + d.z * w * far); const c = far ? outer : inner; paint.push(c.r, c.g, c.b, 0.65); up.push(0, 1, 0) }
      corner(a, na, 0); corner(b, nb, 0); corner(b, nb, 1); corner(a, na, 0); corner(b, nb, 1); corner(a, na, 1)
    }
  }
  const g = at.length ? new THREE.BufferGeometry() : null
  if (g) { g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 4)) }
  shores.set(name, g); return g
}
/** One serving: the piece lies in the broth up to its middle. The pot uses the loose ingredient. */
export function servedProp(name: string, held = false) {
  const food = prop(name, held)
  if (!name.startsWith('oden_')) return food
  const bowl = prop(hasProp('bowl_broth') ? 'bowl_broth' : 'bowl_empty', held)
  const size = propSize(name), k = Math.min(1, 0.122 / Math.max(size.x, size.z))
  food.scale.setScalar(k)
  food.position.y = Math.max(0.029, BROTH - size.y * k * 0.5)
  const line = shore(name, k, food.position.y)
  if (line) food.add(new THREE.Mesh(line, held ? heldMat : worldMat))
  bowl.add(food)
  return bowl
}

export function presentationScale(name: string) {
  const size = propSize(name)
  return Math.min(1.15, (name.startsWith('umbrella_') ? 0.8 : 0.34) / Math.max(size.x, size.y, size.z))
}
