// Your own room, once you live in it: the print of every night on the wall between the bed and the window, tonight's drying on the desk once it is painted (until then an empty sheet),
// something of yours on the hook, a second eye for the doll, and at dawn the first sun over desk and quilt.
import * as THREE from 'three/webgpu'
import { attribute, float, mix, mx_noise_float, smoothstep, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { frames, positionPlace } from '../../engine/frame'
import { morning, weatherAt } from '../places'
import { propTint, solid } from '../props'
import { make, type PrintInput } from '../print'
import { wools } from '../rooms/weaving'
import { hungScarf } from '../soft'
import { book } from '../story/book'
import { Engine, type State } from '../story/engine'
import { noise, paper, type Piece, type V3 } from './kit'
import type { Answer, Order } from './roomwall.worker'

type N = any
// ---- what each night's print shows ---------------------------------------------------------------------------
const casts = new Map<number, Set<string>>()
const castOf = (n: number) => { let c = casts.get(n); if (!c) casts.set(n, (c = Engine.prototype.cast.call({ book } as unknown as Engine, n))); return c }
/** The same picture the player painted that dawn (game.ts, `painting`), worked out again from what the save knows. */
function pageOf(s: State, n: number): PrintInput {
  const met = Object.keys(s.stats).filter((k) => k.startsWith('met.')).map((k) => k.split('.')), came = met.filter((k) => +k[1]! === n).map((k) => k[2]!), main = castOf(n), given: Record<string, string[]> = {}
  const ids = n === 14 ? ['you', ...new Set(met.map((k) => k[2]!).filter((i) => i !== 'you'))].slice(0, 14) : [...came.filter((i) => main.has(i)).reverse(), ...came.filter((i) => !main.has(i))].slice(0, 5)
  for (const k of Object.keys(s.stats)) { const [word, night, who, item] = k.split('.'); if (word === 'gave' && +night! === n) (given[who!] ??= []).push(item!) }
  return { night: n, ids, given, hats: s.statues.filter(Boolean).length, rooms: s.rooms.filter((r) => (s.stats['room.' + r] ?? n) <= n).length }
}

// ---- one sheet for everything: fourteen prints, and in the last corner blank paper, tape, a pin and ink -------
const CW = 288, CH = 172.8, SIZE = 864
const cell = (n: number): [number, number, number, number] => [((n - 1) % 3) * CW, Math.floor((n - 1) / 3) * CH, CW, CH]
const X = 2 * CW, Y = 4 * CH
const BLANK: Cut = [X + 2, Y + 2, 126, 151], SHADE: Cut = [X + 136, Y + 4, 72, 72], TAPE: Cut = [X + 136, Y + 90, 72, 22], PIN: Cut = [X + 222, Y + 4, 26, 26], INK: Cut = [X + 222, Y + 40, 26, 26]
type Cut = [number, number, number, number]
const sheet = document.createElement('canvas'); let map: THREE.CanvasTexture | undefined
function draw() {
  sheet.width = sheet.height = SIZE; const x = sheet.getContext('2d')!
  x.save(); x.beginPath(); x.rect(BLANK[0] - 2, BLANK[1] - 2, BLANK[2] + 4, BLANK[3] + 4); x.clip(); x.translate(BLANK[0] - 2, BLANK[1] - 2); paper(x, BLANK[2] + 4, BLANK[3] + 4, '#efe2c2'); x.restore()
  { const [a, b, w, h] = SHADE, d = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const u = Math.abs(((i % w) + 0.5) / w - 0.5) * 2, v = Math.abs((Math.floor(i / w) + 0.5) / h - 0.5) * 2, r = (u ** 4 + v ** 4) ** 0.25, k = Math.min(1, Math.max(0, (1 - r) / 0.42)); d.data.set([30, 12, 14, 150 * k * k * (3 - 2 * k)], i * 4) } x.putImageData(d, a, b) }
  { const [a, b, w, h] = TAPE; x.fillStyle = '#ecd9a4c8'; x.beginPath(); x.moveTo(a + 3, b + 2); for (let i = 0; i <= 5; i++) x.lineTo(a + w - 2 - (i % 2) * 4, b + 2 + (i * (h - 4)) / 5); for (let i = 0; i <= 5; i++) x.lineTo(a + 2 + (i % 2) * 4, b + h - 2 - (i * (h - 4)) / 5); x.fill(); x.fillStyle = '#fff6d83c'; x.fillRect(a + 6, b + 5, w - 12, 5) }
  for (const [[a, b, w], c, light] of [[PIN, '#c23a2c', '#ffb59a'], [INK, '#1b1518', '#1b1518']] as const) { x.fillStyle = c; x.beginPath(); x.arc(a + w / 2, b + w / 2, w / 2 - 2, 0, 7); x.fill(); x.fillStyle = light; x.beginPath(); x.arc(a + w * 0.4, b + w * 0.38, w * 0.12, 0, 7); x.fill() }
}

// ---- pulling them -------------------------------------------------------------------------------------------
/** What lies in each cell, and what has been sent for. */
const there: string[] = [], asked = new Set<string>()
let queue: Order['list'] = [], working = false, hung: (() => void) | undefined
const keyOf = (i: PrintInput) => JSON.stringify(i)
function put(key: string, night: number, picture: CanvasImageSource | null) {
  if (!picture) return
  const [x, y, w, h] = cell(night), g = sheet.getContext('2d')!
  if (!map) draw()
  g.clearRect(x, y, w, h); g.drawImage(picture, x + 1, y + 1, w - 2, h - 2); there[night - 1] = key; if (map) map.needsUpdate = true; hung?.()
}
/** Three nights to a worker, then a new one: the painted figures it opened are large, and go with it. */
async function pull() {
  if (working) return; working = true
  while (queue.length) {
    const list = queue.splice(0, 3)
    await new Promise<void>((done) => {
      let left = list.length, w: Worker
      const slow = async () => { for (const { key, input } of list) if (there[input.night - 1] !== key) { put(key, input.night, (await make(input).catch(() => null))?.final ?? null); await new Promise((r) => setTimeout(r, 400)) } done() } // no worker here: one at a time, with a breath between
      try { w = new Worker(new URL('./roomwall.worker.ts', import.meta.url), { type: 'module' }) } catch { void slow(); return }
      w.onerror = () => { w.terminate(); void slow() }
      w.onmessage = ({ data }: MessageEvent<Answer>) => { put(data.key, data.night, data.picture); data.picture?.close(); if (!--left) { w.terminate(); done() } }
      w.postMessage({ list, w: CW - 2, h: Math.round(CH) - 2 } satisfies Order)
    })
  }
  working = false
}
/** Send for the prints of these nights, the newest first. */
function send(s: State, nights: number[]) {
  for (const n of nights) { const input = pageOf(s, n), key = keyOf(input); if (there[n - 1] === key || asked.has(key)) continue; asked.add(key); queue.push({ key, input }) }
  if (!map) draw(); void pull()
}
const painted = (s: State) => s.facts.page_hung === s.night || !!s.done
const before = (s: State) => Array.from({ length: Math.max(0, Math.min(14, s.night) - 1) }, (_, i) => Math.min(14, s.night) - 1 - i)
/** While the title is up, for the night somebody goes on with; and at the desk, while tonight's page is being painted. */
export function hangAhead(s: State | null, tonight = false) { if (s) send(s, tonight ? [Math.min(14, s.night)] : [...(painted(s) ? [Math.min(14, s.night)] : []), ...before(s)]) }

// ---- where they hang: put up one evening at a time, by somebody without a ruler ----------------------------------
/** Middle x and y on the wall by the window, turn in degrees, width. The first ones hang where one looks; later ones go where there is room. */
const PLACE: [number, number, number, number][] = [
  [-1.17, 1.4, -2.5, 0.3], [-0.84, 1.33, 3.2, 0.28], [-1.05, 1.185, 1.6, 0.26], [-1.51, 1.37, 2.4, 0.27], [-0.75, 1.12, -3.4, 0.25], [-1.36, 1.17, -2.4, 0.28], [-1.4, 1.59, 1.4, 0.25],
  [-0.94, 1.57, -2.4, 0.27], [-1.11, 0.985, 3.4, 0.29], [-1.71, 1.19, -4, 0.26], [-1.76, 1.485, 3, 0.28], [-1.47, 0.95, 1.2, 0.25], [-0.77, 0.9, -1.4, 0.28],
]
const WALL = -1.7985, RATIO = CH / CW
type Bag = { at: number[]; uv: number[]; tone: number[]; index: number[] }
/** A sheet of paper in the bag: `to` brings a point of it (across, up, away from what it lies on) to the room. */
function lay(b: Bag, cut: Cut, w: number, h: number, nx: number, ny: number, to: (x: number, y: number, z: number) => THREE.Vector3, lift: (u: number, v: number) => number, tone: (u: number, v: number) => number = () => 1) {
  const from = b.at.length / 3, in_ = 1.5
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, v = j / ny; to((u - 0.5) * w, (0.5 - v) * h, lift(u, v)).toArray(b.at, b.at.length)
    b.uv.push((cut[0] + in_ + u * (cut[2] - 2 * in_)) / SIZE, 1 - (cut[1] + in_ + v * (cut[3] - 2 * in_)) / SIZE); const t = tone(u, v); b.tone.push(t, t, t)
    if (i < nx && j < ny) { const a = from + j * (nx + 1) + i; b.index.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2) }
  }
}
const flat = (z: number) => () => z
/** Everything that is paper, in one mesh: shade first, then the sheets from old to new, then what holds them. */
function hang(nights: number[], desk: number | null, eye: boolean): THREE.BufferGeometry {
  const b: Bag = { at: [], uv: [], tone: [], index: [] }, v = new THREE.Vector3(), all = nights.map((n) => {
    const [x, y, turn, w] = PLACE[n - 1]!, a = (turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), to = (q: number, r: number, z: number) => v.set(x + q * c - r * s, y + q * s + r * c, WALL + z)
    return { n, w, h: w * RATIO, to, up: 0.0014 + 0.0004 * n }
  })
  for (const { w, h, to } of all) lay(b, SHADE, w * 1.13, h * 1.2, 1, 1, (x, y, z) => to(x + 0.004, y - 0.011, z), flat(0.0006))
  for (const { n, w, h, to, up } of all) { // held at the top, so the foot comes away from the wall a little, one corner more than the other
    const far = 0.006 + 0.012 * noise(n), side = noise(n + 20) < 0.5 ? -1 : 1, off = (u: number, t: number) => far * t ** 2.4 * (0.55 + 0.45 * side * (u * 2 - 1)) + 0.0012 * Math.sin(u * 7 + n) * t
    lay(b, cell(n), w, h, 6, 5, to, (u, t) => up + Math.max(0, off(u, t)), (u, t) => 1 - 0.1 * t ** 3 * (0.5 + 0.5 * side * (u * 2 - 1)) + 0.03 * (noise(n + 40) - 0.5))
  }
  for (const { n, w, h, to, up } of all) {
    const strip = (x: number, y: number, turn: number) => { const c = Math.cos(turn), s = Math.sin(turn); lay(b, TAPE, 0.052, 0.016, 1, 1, (q, r, z) => to(x + q * c - r * s, y + q * s + r * c, z), flat(up + 0.0012)) }
    const how = [0, 1, 2, 0, 1, 0, 2, 1, 0, 2, 0, 1, 2][n - 1]!
    if (how === 0) strip((noise(n + 60) - 0.5) * 0.03, h / 2 - 0.001, 0.1 * (noise(n + 61) - 0.5)); else if (how === 1) for (const s of [-1, 1]) strip(s * (w / 2 - 0.012), h / 2 - 0.009, s * -0.72)
    else { lay(b, SHADE, 0.022, 0.022, 1, 1, (x, y, z) => to(x + 0.003, y + h / 2 - 0.018, z), flat(up + 0.0008)); lay(b, PIN, 0.0135, 0.0135, 1, 1, (x, y, z) => to(x, y + h / 2 - 0.012, z), flat(up + 0.004)) }
  }
  { // the desk (game_room.py, `desk`): the baked sheet lies at .44, -1.17, turned five degrees, under the paperweight. A clean one covers it
    const on = (x0: number, z0: number, turn: number, high: number) => { const a = (turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return (x: number, y: number, z: number) => v.set(x0 + x * c - y * s, high + z, z0 - x * s - y * c) }
    lay(b, BLANK, 0.304, 0.364, 1, 1, on(0.44, -1.17, 5, 0.3482), flat(0))
    if (desk) { const to = on(0.437, -1.155, 8.5, 0.3487), w = 0.286, h = w * RATIO; lay(b, SHADE, w * 1.07, h * 1.1, 1, 1, to, flat(0.0002)); lay(b, cell(desk), w, h, 6, 4, to, (u, t) => 0.0009 + 0.007 * (Math.max(0, u - 0.6) / 0.4) ** 2 * t ** 2, () => 1.02) }
  }
  if (eye) lay(b, INK, 0.0125, 0.0125, 1, 1, (x, y, z) => v.set(-2.04 + 0.082 + z, 1.299 + y, 1.383 - x), flat(0)) // the doll on the shelf (`shelf`): its other eye, for a wish come true
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute('tone', new THREE.Float32BufferAttribute(b.tone, 3)); g.setIndex(b.index)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(-0.6, 1.1, -0.6), 2.8); return g
}
/** The light in the room is baked: the paper lamp on the floor carries it. Near it paper is honey, by the bed brown. */
function lampOn() {
  const d: N = positionPlace.sub(vec3(1.34, 0.62, -1.2)).length(), k: N = float(1).div(d.div(1.25).pow(2).add(1))
  return vec3(0.27, 0.155, 0.075).add(vec3(1.02, 0.67, 0.36).mul(k)).mul(propTint).mul(mx_noise_float(positionPlace.mul(22)).mul(0.05).add(1))
}

// ---- the hook by the mirror ----------------------------------------------------------------------------------
/** The spare apron, washed pale and mended once. Its neck band goes over the hook; seen from +z, hangs from its origin. */
function apron() {
  const NX = 54, NY = 84, g = new THREE.PlaneGeometry(1, 1, NX, NY), p = g.attributes.position!, col = new Float32Array(p.count * 3), c = new THREE.Color(), soft = THREE.MathUtils.smoothstep, L = 0.72
  const cloth = new THREE.Color('#41705c'), deep = new THREE.Color('#1f4438'), moon = new THREE.Color('#cdb67e'), patch = new THREE.Color('#5f7f98'), hem = new THREE.Color('#55846d')
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, t = 0.5 - p.getY(i), bib = 1 - soft(t, 0.3, 0.42) // u across -1..1, t down 0..1
    const flatW = 0.125 * bib + 0.205 * (1 - bib), hang = 0.6 + 0.2 * soft(t, 0, 0.7), x = u * flatW * hang // cloth held at one point falls together
    const fold = Math.sin(u * 7.4 + 0.8 + 0.7 * Math.sin(t * 5)) + 0.45 * Math.sin(u * 13 + t * 4), depth = 0.006 + 0.017 * soft(t, 0.02, 0.6)
    p.setXYZ(i, x + 0.016 * Math.sin(t * 4.2) * t, -0.1 - t * L - 0.035 * Math.abs(u) ** 1.6 * (1 - soft(t, 0, 0.35)) - 0.012 * Math.sin(u * 5 + 1) * t, 0.036 - 0.018 * u * u + depth * fold)
    c.copy(cloth).lerp(deep, 0.34 * soft(-fold, -0.2, 1.2) + 0.12 * t); if (t > 0.965 || (bib > 0.9 && t < 0.025)) c.lerp(hem, 0.8)
    const mx = u * 0.125, my = t * L - 0.115, a = Math.hypot(mx, my), b = Math.hypot(mx - 0.017, my + 0.01); if (a < 0.036 && b > 0.031) c.copy(moon)
    const qx = u * 0.2, qy = t * L; if (qy > 0.4 && qy < 0.56 && Math.abs(qx) < 0.105) { c.multiplyScalar(1.1); if (qy < 0.412 || Math.abs(qx) > 0.097 || qy > 0.551) c.lerp(deep, 0.75) }
    if (qx > 0.05 && qx < 0.125 && qy > 0.605 && qy < 0.675) { c.copy(patch); if (qx < 0.057 || qx > 0.118 || qy < 0.612 || qy > 0.668) c.lerp(moon, (Math.round(qx * 190) + Math.round(qy * 190)) % 2 ? 0.7 : 0) }
    c.multiplyScalar(0.95 + 0.05 * Math.sin(u * 40) * Math.sin(t * 160)).toArray(col, i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals()
  const parts: THREE.BufferGeometry[] = [g.toNonIndexed()]
  const band = (pts: V3[], r: number) => { const b = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 26, r, 6).toNonIndexed(), k = new Float32Array(b.attributes.position!.count * 3); for (let i = 0; i < k.length; i += 3) deep.toArray(k, i); b.setAttribute('color', new THREE.BufferAttribute(k, 3)); b.deleteAttribute('uv'); parts.push(b) }
  band([[-0.066, -0.128, 0.03], [-0.03, -0.05, 0.045], [-0.009, 0.004, 0.056], [0.009, 0.004, 0.056], [0.032, -0.05, 0.045], [0.068, -0.128, 0.03]], 0.0062)
  band([[-0.105, -0.37, 0.03], [-0.128, -0.46, 0.026], [-0.118, -0.6, 0.03], [-0.13, -0.74, 0.024]], 0.0055); band([[0.112, -0.37, 0.03], [0.13, -0.44, 0.024], [0.126, -0.55, 0.028]], 0.0055) // its strings, one longer
  return solid(mergeGeometries(parts)!, 0.0016)
}
/** A length of the cloth you wove, over the other hook: the wool of the last one, with its pale last row. */
function woven(tint: string) {
  const o = hungScarf(), wool = new THREE.Color(tint), red = new THREE.Color('#c8372f')
  o.traverse((m) => { const c = (m as THREE.Mesh).geometry?.attributes.color; if (!c) return; for (let i = 0; i < c.count; i++) { const r = c.getX(i), g = c.getY(i); if (g > r * 0.45) continue; const k = r / red.r; c.setXYZ(i, wool.r * k, wool.g * k, wool.b * k) } })
  o.scale.set(1.28, 0.86, 1); return o
}

// ---- the first sun ------------------------------------------------------------------------------------------
/** Low over the roofs across the street, in at the window, over the desk and the floor to the quilt. */
const SUN = new THREE.Vector3(-1.7, -1.25, 1.2).normalize(), GLASS = [0.0, 0.8, 1.23, 1.64] as const
const sunShape = (at: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0], lit = [0, 0, 0]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('lit', new THREE.Float32BufferAttribute(lit, 1)); return g }
/** The part of the room itself that this light can reach, moved a centimetre back along the rays: the picture on it stays where it is, and no two triangles overlap. */
function reached(room: THREE.Object3D): THREE.BufferGeometry | null {
  let mesh: THREE.Mesh | undefined; room.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry.index && m.geometry.index.count > (mesh?.geometry.index?.count ?? 60000)) mesh = m })
  if (!mesh) return null
  const p = mesh.geometry.attributes.position!, index = mesh.geometry.index!, to = new THREE.Matrix4().copy(room.matrixWorld).invert().multiply(mesh.matrixWorld), pts = new Float32Array(p.count * 3), v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(to).toArray(pts, i * 3)
  const at: number[] = [], lit: number[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3()
  for (let i = 0; i < index.count; i += 3) {
    a.fromArray(pts, index.getX(i) * 3); b.fromArray(pts, index.getX(i + 1) * 3); c.fromArray(pts, index.getX(i + 2) * 3)
    const z = (a.z + b.z + c.z) / 3; if (z < -1.76) continue
    const k = (z + 1.8) / SUN.z, x = (a.x + b.x + c.x) / 3 - SUN.x * k, y = (a.y + b.y + c.y) / 3 - SUN.y * k, r = Math.max(a.distanceTo(b), a.distanceTo(c)) + 0.12
    if (x < GLASS[0] - r || x > GLASS[2] + r || y < GLASS[1] - r || y > GLASS[3] + r) continue
    n.subVectors(b, a).cross(e.subVectors(c, a)).normalize(); const face = -n.dot(SUN); if (!(face > 0.04)) continue
    for (const q of [a, b, c]) { q.addScaledVector(SUN, -0.011).toArray(at, at.length); lit.push(Math.min(1, face * 1.5)) }
  }
  return at.length ? sunShape(at, lit) : null
}
function sunPaint() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), p: N = positionPlace, far: N = p.z.add(1.8).div(SUN.z), x: N = p.x.sub(far.mul(SUN.x)), y: N = p.y.sub(far.mul(SUN.y))
  const edge: N = far.mul(0.028).add(0.012), box = (q: N, lo: N, hi: N, s: N = edge): N => smoothstep(float(lo).sub(s), float(lo).add(s), q).mul(smoothstep(float(hi).sub(s), float(hi).add(s), q).oneMinus())
  const bar = (q: N, at: number, half: number): N => smoothstep(float(half).add(edge.mul(1.2)), float(half).sub(edge.mul(0.6)), q.sub(at).abs()).mul(0.72).oneMinus() // the bars of the window, soft with the way
  // what lies under the desk lies in its shade
  const up: N = float(0.33).sub(p.y).div(-SUN.y).max(0), dx: N = p.x.sub(up.mul(SUN.x)), dz: N = p.z.sub(up.mul(SUN.z)), under: N = box(dx, 0, 1, 0.03).mul(box(dz, -1.46, -0.94, 0.03)).mul(smoothstep(0.3, 0.27, p.y))
  const dab: N = mx_noise_float(p.mul(5)).mul(0.16).add(mx_noise_float(p.mul(17)).mul(0.08)).add(0.94)
  const k: N = box(x, GLASS[0], GLASS[2]).mul(box(y, GLASS[1], GLASS[3])).mul(bar(x, 0.25, 0.018)).mul(bar(x, 0.75, 0.018)).mul(bar(y, 1.22, 0.016)).mul(under.oneMinus()).mul(dab).mul(attribute('lit', 'float') as N).mul(morning)
  m.colorNode = vec4(vec3(2.3, 1.7, 1.15).mul(k), 1)
  // it multiplies what is there (picture + picture x sun): each thing keeps its own colour and only gets lighter
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.DstColorFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor
  return m
}

/** 1 when somebody has just straightened the apron; it swings out by itself. */
export const swing = { value: 0 }
/** The fog of the third night in the window: a lantern across the road and the vending machine, smeared by the wet air, coming and going. It hangs just outside, and is only seen from within. */
function fogLights() {
  const breathing = uniform(0), q: N = uv().mul(vec2(FOG.w, FOG.h)), m = new THREE.MeshBasicNodeMaterial({ transparent: true })
  const wave = (n: number): N => mx_noise_float(vec3(q.mul(vec2(1.7, 1.1)), breathing.add(n))), drift: N = wave(0).mul(0.5).add(0.5)
  const smear = (x: number, y: number, w: number, h: number, n: number): N => { const d: N = q.sub(vec2(x, y)).add(wave(n).mul(0.05)).div(vec2(w, h)); return d.dot(d).mul(-1).exp() }
  const slow = (n: number): N => (breathing.mul(2.1).add(n) as N).sin().mul(0.3).add(0.7)
  const warm: N = smear(0.42, 0.62, 0.2, 0.25, 4).mul(0.5).add(smear(0.42, 0.66, 0.07, 0.1, 4).mul(0.6)).mul(slow(0)), cool: N = smear(1.08, 0.36, 0.17, 0.3, 9).mul(0.42).add(smear(1.08, 0.36, 0.08, 0.17, 9).mul(0.3)).mul(slow(2.4))
  m.colorNode = mix(vec3(0.12, 0.215, 0.285), vec3(0.2, 0.31, 0.37), smoothstep(0.1, 0.95, q.y.add(wave(2).mul(0.35)))).add(vec3(0.85, 0.42, 0.13).mul(warm)).add(vec3(0.3, 0.62, 0.68).mul(cool)); m.opacityNode = drift.mul(0.08).add(0.88)
  const o = new THREE.Mesh(new THREE.PlaneGeometry(FOG.w, FOG.h), m); o.name = 'lights in the fog'; o.visible = false
  o.position.set(0.5, 1.22, -1.9); o.updateMatrix(); o.matrix.premultiply(frames.room.toStreet); o.matrix.decompose(o.position, o.quaternion, o.scale); frames.street.group.add(o)
  return { object: o, breathing }
}
const FOG = { w: 1.5, h: 1.0 }

/** All of it, in the coordinates of the room. */
export function roomWall(): Piece {
  const object = new THREE.Group(); object.name = 'room wall'
  if (!sheet.width || sheet.width !== SIZE) draw()
  if (!map) { map = new THREE.CanvasTexture(sheet); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8 }
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, alphaTest: 0.004 }), t = texture(map, uv()) as N; m.colorNode = t.rgb.mul(attribute('tone', 'vec3') as N).mul(lampOn()); m.opacityNode = t.a
  const papers = new THREE.Mesh(hang([], null, false), m); papers.name = 'nights'; object.add(papers)
  const hook = new THREE.Group(); hook.position.set(2.09, 1.55, 0); hook.rotation.y = -Math.PI / 2; const spare = apron(); spare.position.set(0.91, 0.03, -0.045); hook.add(spare); object.add(hook)
  const sun = new THREE.Mesh(sunShape(), sunPaint()); sun.name = 'first sun'; sun.visible = false; sun.frustumCulled = false; sun.renderOrder = 2; object.add(sun)
  const fog = fogLights()
  let state: State | null = null, shown = '', cloth: THREE.Object3D | null = null, dyed = '', cast = false
  const dress = () => {
    if (!state) return
    const s = state, last = Math.min(14, s.night), up = (n: number) => there[n - 1] === keyOf(pageOf(s, n)), desk = painted(s) ? last : 0 // last night's hangs on the wall
    const list = before(s).filter(up).reverse(), key = JSON.stringify([list, up(desk) && desk, painted(s) && last === 14, list.map((n) => there[n - 1]?.length)])
    if (key === shown) return; shown = key; papers.geometry.dispose(); papers.geometry = hang(list, desk > 0 && up(desk) ? desk : null, painted(s) && last === 14)
  }
  return {
    object, look: [-1.2, 1.35, -1.75],
    mode(_name, _now, s) {
      state = s; hung = dress; hangAhead(s); dress()
      spare.visible = s.night > 1; fog.object.visible = weatherAt('room', s) === 'fog'
      const wool = s.night > 1 ? s.tower?.weaving.cloths.at(-1) ?? '' : ''
      if (wool !== dyed) { dyed = wool; cloth?.removeFromParent(); cloth?.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); cloth = null; if (wool) { cloth = woven(wools[wool]?.tint ?? '#efe6d2'); cloth.position.set(1.09, -0.01, -0.03); hook.add(cloth) } }
      if (!cast && s.phase === 'dawn') { const g = reached(frames.room.group); if (g) { cast = true; sun.geometry.dispose(); sun.geometry = g } }
    },
    update(dt, time) { fog.breathing.value = time * 0.16; if (swing.value > 0) { swing.value = Math.max(0, swing.value - dt / 3); spare.rotation.z = Math.sin((1 - swing.value) * 17) * swing.value ** 2 * 0.13 }
      sun.visible = cast && morning.value > 0.01 },
  }
}
