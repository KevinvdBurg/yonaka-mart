// The big tank bought at dawn, the goldfish bowl's big brother: the cabinet, the sand and the plastic castle are painted in the model
// (buy_aquarium, tools/blender/scenes/game_props.py), the water and everything that lives in it is here. All of it is moved by its own
// paint on `livingClock`, so nothing has to be done for it frame by frame, and it holds still when the game does.
import * as THREE from 'three/webgpu'
import { attribute, color, float, mix, mx_noise_float, positionLocal, smoothstep, uv, vec2, vec3 } from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { livingClock } from '../../fx/clock'
import { prop, propTint } from '../props'
import { clear, painted, tinted } from './fishbowl'

type N = any
const T = livingClock as N
const rough = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
/** The inside of the tank, in the model's own units (the model is written out 1.15 times as large): sand, water line, half width, half depth. */
const BED = 0.335, TOP = 0.606, X = 0.338, Z = 0.13
const dim = (): N => mix(vec3(1), propTint as N, 0.55)
const glassy = (o: THREE.MeshBasicNodeMaterialParameters = {}) => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, ...o })
const plane = (w: number, h: number, x: number, y: number, z: number, m: THREE.Material, order: number, turn = 0) => {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = turn; o.renderOrder = order; return o
}
function stamp(g: THREE.BufferGeometry, name: string, values: number[]) {
  const n = g.getAttribute('position').count, a = new Float32Array(n * values.length)
  for (let i = 0; i < n; i++) a.set(values, i * values.length)
  g.setAttribute(name, new THREE.BufferAttribute(a, values.length)); return g
}

/** Six fish in one mesh. `swim`: where in its round, how fast, how high, how near the front. `shape`: how far to either side, how big. */
function shoal() {
  const who: [body: string, fin: string, size: number, y: number, z: number, speed: number, at: number][] = [
    ['#f4671f', '#ff8a3c', 1.65, 0.522, 0.06, 0.42, 0.3], ['#f8b030', '#ffd061', 1.35, 0.43, 0.085, 0.55, 2.4], ['#f2e6cf', '#f4a07a', 1.2, 0.49, 0.02, 0.36, 4.1],
    ['#e2452c', '#ff7a4c', 1.1, 0.545, -0.03, 0.66, 5.3], ['#f6f1e4', '#e8613c', 0.95, 0.39, 0.05, 0.71, 1.1], ['#2f3658', '#c9542f', 1.15, 0.462, -0.015, 0.48, 3.3],
  ]
  const all = who.map(([body, fin, size, y, z, speed, at]) => {
    const skin = tinted(new THREE.SphereGeometry(1, 16, 10).scale(0.032, 0.02, 0.012), body, (x, h) => 1 + 0.6 * Math.max(0, -h / 0.02) + (x > 0.014 ? 0.1 : 0))
    const leaf = (points: [number, number][]) => tinted(new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, h]) => new THREE.Vector2(x, h)))).toNonIndexed(), fin, (x) => 1 + Math.max(0, -x - 0.025) * 12)
    const tail = leaf([[-0.026, 0], [-0.055, 0.025], [-0.047, 0.004], [-0.056, -0.022], [-0.037, -0.012]]), back = leaf([[0.01, 0.018], [-0.008, 0.033], [-0.02, 0.015]])
    const eyes = [-1, 1].flatMap((s) => [tinted(new THREE.SphereGeometry(0.0052, 8, 6).translate(0.019, 0.004, s * 0.0095), '#fff6e0'), tinted(new THREE.SphereGeometry(0.003, 8, 6).translate(0.0205, 0.004, s * 0.013), '#1d1420')])
    const g = mergeGeometries([skin.toNonIndexed(), tail, back, ...eyes.map((e) => e.toNonIndexed())])!
    stamp(g, 'swim', [at, speed, y, z]); stamp(g, 'shape', [X - 0.06 * size, size]); return g
  })
  const g = mergeGeometries(all)!; g.computeVertexNormals()
  const m = painted(), p = positionLocal as N, swim = attribute<'vec4'>('swim', 'vec4') as N, shape = attribute<'vec2'>('shape', 'vec2') as N
  // to one wall, round, and back: slower as it comes to the glass, and it turns there, showing you its flank on the way
  const a = T.mul(swim.y).add(swim.x), heading = a.cos().mul(2.6).clamp(-1, 1), side = float(1).sub(heading.mul(heading)).max(0).sqrt()
  const q = p.mul(shape.y), beat = smoothstep(0.012, -0.055, p.x).mul(T.mul(swim.y.mul(12)).add(p.x.mul(70)).add(swim.x).sin()).mul(0.009).mul(shape.y), side2 = q.z.add(beat)
  m.positionNode = vec3(a.sin().mul(shape.x).add(heading.mul(q.x)).sub(side.mul(side2)), swim.z.add(q.y).add(T.mul(0.8).add(swim.x.mul(3)).sin().mul(0.012)), swim.w.add(side.mul(q.x)).add(heading.mul(side2)))
  const mesh = new THREE.Mesh(g, m); mesh.name = 'fish'; mesh.frustumCulled = false; return mesh
}

/** Water plants in the back corners and along the back, each leaf rooted and swaying more the higher it goes. */
function weeds() {
  const leaves: THREE.BufferGeometry[] = []
  const clumps: [x: number, z: number, tall: number, n: number, hex: string, wide: number][] = [
    [-0.285, -0.075, 0.25, 6, '#3f9a52', 0.017], [-0.21, -0.095, 0.16, 5, '#7ab648', 0.016], [0.295, -0.07, 0.22, 5, '#3f9a52', 0.016], [-0.07, -0.1, 0.12, 6, '#b0586a', 0.015], [0.27, 0.07, 0.07, 4, '#7ab648', 0.014],
  ]
  clumps.forEach(([x, z, tall, n, hex, wide], c) => {
    for (let k = 0; k < n; k++) {
      const r = c * 11 + k, h = tall * (0.6 + 0.4 * rough(r)), lean = (rough(r + 3) - 0.5) * 0.07, leaf = new THREE.PlaneGeometry(wide, 1, 1, 9), p = leaf.getAttribute('position')
      for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5; p.setXYZ(i, p.getX(i) * (1 - t * t * 0.9) + lean * t + 0.008 * Math.sin(t * 6 + r), t * h, 0) }
      const g = leaf.rotateY((rough(r + 7) - 0.5) * 1.6).translate(x + (k - n / 2) * 0.011, BED - 0.012, z + (rough(r + 9) - 0.5) * 0.035)
      const bend = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) bend.set([(p.getY(i) - BED) / 0.25, rough(r + 2) * 6], i * 2)
      tinted(g, hex, (_x, y) => 0.65 + (y - BED) * 2.4); g.setAttribute('bend', new THREE.BufferAttribute(bend, 2)); leaves.push(g)
    }
  })
  const g = mergeGeometries(leaves)!, m = painted(), b = attribute<'vec2'>('bend', 'vec2') as N, p = positionLocal as N
  g.computeVertexNormals()
  m.positionNode = p.add(vec3(T.mul(1.1).add(b.y).add(b.x.mul(2.4)).sin().mul(b.x.mul(b.x)).mul(0.022), 0, 0))
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh
}

/** Small rings of air coming up behind the plants, wobbling, and gone at the top. */
function bubbles() {
  const all = Array.from({ length: 16 }, (_, i) => stamp(new THREE.SphereGeometry(0.0035 + 0.0035 * rough(i + 40), 10, 8), 'rise', [i < 11 ? -0.245 : 0.25, rough(i), rough(i + 20)]))
  const g = mergeGeometries(all)!, m = clear('#bdeef0', '#ffffff', 0.12, 0.95), r = attribute<'vec3'>('rise', 'vec3') as N, t = T.mul(r.z.mul(0.08).add(0.2)).add(r.y).fract()
  m.positionNode = (positionLocal as N).add(vec3(r.x.add(t.mul(17).add(r.z.mul(6)).sin().mul(0.009)), mix(float(BED), float(TOP - 0.006), t), -0.035))
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; return mesh
}

let made: THREE.Group | null = null
export function aquarium() {
  if (made) return made
  const g = new THREE.Group(), in_ = new THREE.Group(); g.name = 'buy_aquarium'; in_.scale.setScalar(1.15); g.add(prop('buy_aquarium'), in_)
  in_.add(weeds(), shoal(), bubbles())
  const u = (uv() as N).x, v: N = (uv() as N).y
  // light from the lid's lamp, in slow slanting shafts
  const shafts = glassy({ blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), along = u.add(v.oneMinus().mul(0.16))
  const beam = mx_noise_float(vec3(along.mul(9), T.mul(0.12), 3)).mul(0.65).add(mx_noise_float(vec3(along.mul(23), T.mul(0.2), 7)).mul(0.35))
  const lit: N = smoothstep(0.02, 0.5, beam).mul(v.pow(1.6)).mul(0.3).add(smoothstep(0.75, 1, v).mul(0.08)).mul(smoothstep(0, 0.1, u).mul(smoothstep(1, 0.9, u)))
  shafts.colorNode = (color('#bff4e4') as N).mul(lit).mul(dim())
  in_.add(plane(X * 2, TOP - BED, 0, (BED + TOP) / 2, -0.112, shafts, 1))
  // the body of the water: a thin tint, deeper low down, with a net of light wavering on the sand
  const low = 0.29, body = glassy()
  const net = mx_noise_float(vec3(vec2(u.mul(16), v.mul(30)), T.mul(0.5))).abs().oneMinus().pow(7).mul(smoothstep(0.3, 0.02, v))
  body.colorNode = mix(mix(color('#2c96a8'), color('#9fe6df'), v), color('#e8fff2'), net).mul(dim())
  body.opacityNode = mix(float(0.19), float(0.09), v).add(net.mul(0.2))
  for (const [w, x, z, turn] of [[X * 2, 0, Z + 0.006, 0], [Z * 2, -X - 0.001, 0, -Math.PI / 2], [Z * 2, X + 0.001, 0, Math.PI / 2]] as const) in_.add(plane(w, TOP - low, x, (TOP + low) / 2, z, body, 3, turn))
  // its surface: a sheet with slow rings, and the bright line where it meets the glass
  const top = glassy({ side: THREE.DoubleSide }), rings = smoothstep(0.6, 1, mx_noise_float(vec3(u.mul(14), v.mul(7), T.mul(0.7))).mul(9).sin()).mul(0.2)
  top.colorNode = mix(color('#a9e4e4'), color('#f4fffb'), rings.mul(3)).mul(dim()); top.opacityNode = float(0.3).add(rings)
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, Z * 2 + 0.012).rotateX(-Math.PI / 2), top); surface.position.y = TOP; surface.renderOrder = 4; in_.add(surface)
  const line = glassy(); line.colorNode = color('#dcfdf6').mul(dim()); line.opacityNode = float(0.6)
  for (const [w, d, x, z] of [[X * 2, 0.003, 0, Z + 0.007], [0.003, Z * 2, -X, 0], [0.003, Z * 2, X, 0], [X * 2, 0.003, 0, -0.113]] as const) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(w, 0.0055, d), line); edge.position.set(x, TOP, z); edge.renderOrder = 5; in_.add(edge)
  }
  // the pane: nothing but one soft slanting highlight and a small one beside it
  const pane = glassy(), slant: N = u.mul(1.9).sub(v.mul(0.55))
  pane.colorNode = color('#fffdf2').mul(dim())
  pane.opacityNode = smoothstep(0.075, 0.01, slant.sub(0.12).abs()).mul(0.13).add(smoothstep(0.022, 0.004, slant.sub(0.25).abs()).mul(0.11)).mul(smoothstep(0.02, 0.3, v).mul(smoothstep(0.98, 0.7, v)))
  in_.add(plane(0.67, 0.36, 0, 0.475, 0.149, pane, 6))
  return (made = g)
}
