// Night 11: they run the shop the way you wrote it, and it can be seen. Night 12: what stands and lies about while they tell what was in the box.
import * as THREE from 'three/webgpu'
import { steam } from '../../fx/steam'
import { prop, propTint, servedProp, solid } from '../props'
import { box, join, line, paint, tube, turned, type Piece, type V3 } from './kit'

const put = (o: THREE.Object3D, at: V3, yaw = 0, k = 1) => { o.position.set(...at); o.rotation.y = yaw; o.scale.setScalar(k); return o }
const all = (...parts: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...parts); return g }
/** The counter top, on your side of the case. */
const TOP = 0.95
/** Two aprons tied into one another by the neck: a fat soft knot, a blue one and an ochre one hanging out of it, and the strings loose. */
function knot() {
  const loop = (k: number, r: number): V3[] => Array.from({ length: 18 }, (_, i) => { const a = (i / 17) * Math.PI * 1.9 + k; return [Math.cos(a) * r + (k > 1 ? 0.045 : -0.045), Math.sin(a) * r * 0.9, Math.sin(a * 2 + k) * 0.06] })
  /** One apron from the knot down, gathered above and wide below, with a pocket. */
  const apron = (c: string, light: string, side: number, long: number) => {
    const sheet = (w0: number, w1: number, y0: number, y1: number, off: number) => {
      const g = new THREE.PlaneGeometry(1, 1, 14, 14), p = g.attributes.position!
      for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = 0.5 - p.getY(i), y = y0 + (y1 - y0) * v, d = y / long, w = w0 + (w1 - w0) * v; p.setXYZ(i, side * (0.03 + 0.17 * Math.sqrt(d)) + u * w, -y, off + 0.035 * side + 0.022 * (1 - 0.5 * d) * Math.sin(u * 15 + side) - 0.05 * d * d) }
      g.computeVertexNormals(); return g
    }
    const wide = (d: number) => 0.09 + 0.3 * Math.sqrt(d), of = (g: THREE.BufferGeometry, colour: string) => { const back = g.clone(); back.setIndex([...back.index!.array].reverse()); return [paint(g, colour), paint(back, colour)] }
    return [...of(sheet(wide(0), wide(0.4), 0, long * 0.4, 0), c), ...of(sheet(wide(0.4), wide(1), long * 0.4, long, 0), c), ...of(sheet(0.17, 0.18, long * 0.52, long * 0.74, 0.014), light), ...of(sheet(wide(0.93), wide(1) + 0.004, long * 0.94, long, 0.005), light)]
  }
  const string = (x: number, y: number) => line('#e8dcc0', [[x * 0.3, 0, 0.05], [x, 0.05, 0.09], [x * 1.5, -0.12, 0.08], [x * 1.35, y, 0.07]], 0.008, 16)
  // no ink round the cloth itself: it is seen from both sides, and the line would lie over all of it
  return all(solid(join([...apron('#2f5a78', '#6f98ab', -1, 0.62), ...apron('#c58a35', '#e6c078', 1, 0.54)]), 0), solid(join([line('#2f5a78', loop(0.4, 0.075), 0.047, 40), line('#c58a35', loop(3.5, 0.075), 0.047, 40), string(0.13, -0.4), string(-0.12, -0.33), line('#e8dcc0', [[0, 0.09, 0], [0.01, 0.4, 0], [0, 0.95, 0]], 0.007, 8)]), 0.003))
}
const puddle = (r: number) => { const s = new THREE.Shape(); for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2, d = r * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 5)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d * 0.7) } return new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: '#8fb4c4', transparent: true, opacity: 0.42, depthWrite: false })) }

/** Everything that hangs on what you wrote (line2, line4) and is there from the first look round the shop. */
export function yourTurn(): Piece {
  const hat = put(prop('hat_knit'), [-1.3, 1.17, -1.62], 0.5, 1.25), aprons = put(knot(), [1.75, 2.02, -0.95], -0.15)
  const six = new THREE.Group(); ['nikuman', 'onigiri_plain', 'mikan'].forEach((name, row) => { for (let i = 0; i < 6; i++) six.add(put(prop(name), [-0.62 + i * 0.19, TOP, -1.28 - row * 0.15], 0.7 * i + row)) })
  const wet = all(puddle(0.34), put(prop('water_jug'), [0.42, 0, 0.1], 0.6)); wet.position.set(2.95, 0.012, 2.45)
  const drunk = all(...[0, 1, 2, 3].map((i) => put(prop('tea_empty'), [2.4 + 0.095 * i, 0.872, 3.37 + (i % 2) * 0.05], i)))
  const swept = prop('broom'); { const d = new THREE.Box3().setFromObject(swept).getSize(new THREE.Vector3()); swept.rotation.set(0, 0.25, d.y > d.x ? Math.PI / 2 : 0, 'YXZ'); swept.position.set(-3.2, 0.05, 0.75) } // they have looked under the fridge
  const parts: [THREE.Object3D, (f: Record<string, unknown>) => boolean][] = [[hat, (f) => f.line4 === 'hat'], [six, (f) => f.line4 === 'five'], [swept, (f) => f.line4 === 'toes'], [aprons, (f) => f.line2 === 'knot'], [wet, (f) => f.line2 === 'plant'], [drunk, (f) => f.line2 === 'cups']]
  const object = all(...parts.map(([o]) => o)); object.name = 'your turn'
  return { object, look: [0, 1, -1.4], mode(_n, _i, s) { const on = s.night === 11 && s.phase !== 'dusk' && s.phase !== 'dawn'; for (const [o, is] of parts) o.visible = on && is(s.facts) } }
}
/** The tanuki has your ladle by the wrong end. */
export function ladle() { const g = new THREE.Group(), l = prop('ladle'), b = new THREE.Box3().setFromObject(l), d = b.getSize(new THREE.Vector3()); l.rotation.z = Math.PI + (d.x > d.y ? Math.PI / 2 : 0); l.rotation.x = d.z > d.y && d.z > d.x ? Math.PI / 2 : 0; g.add(l); g.userData.long = Math.max(d.x, d.y, d.z); return g }
/** Five teas for the clerk, on the sill at your elbow. The kettle would not stretch: one of them is soup. */
export function fiveTeas(): Piece {
  const g = new THREE.Group(), curls = [0, 1, 3].map((i) => { const s = steam({ width: 0.07, height: 0.2, density: 0.6, color: '#ffe6c4', light: propTint }); s.object.position.set(i * 0.15, 0.09, 0); g.add(s.object); return s })
  for (let i = 0; i < 5; i++) if (i !== 2) g.add(put(prop('tea_cup'), [i * 0.15, 0, i % 2 ? 0.03 : 0], i * 1.3))
  g.add(put(servedProp('oden_egg'), [0.3, 0, -0.02], 0.4, 0.8)); g.position.set(1.62, 0.872, 3.38)
  g.name = 'five teas'
  return { object: g, look: [0.3, 0.05, 0], small: true, update: (dt, t) => { for (const c of curls) c.update(dt, t) } }
}
/** How high the third box is, and how high the fox lady sits: x, z of both. */
export const BOX = { h: 0.42, x: -3.71, z: -2.82 }, PERCH = { up: 0.15, x: 0.95, z: -0.45 }
/** Her stool. It goes with her, for a drawn figure sits a little behind the spot it stands on. */
export function perch() {
  const top = PERCH.up + 0.5, legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => tube('#5d3a28', 0.017, top - 0.04, [x! * 0.12, top / 2 - 0.02, z! * 0.12], [z! * 0.06, 0, -x! * 0.06]))
  const o = solid(join([...legs, turned('#8a4a32', [[0, 0], [0.17, 0], [0.18, 0.03], [0.16, 0.055], [0, 0.06]], [0, top - 0.055, 0])]), 0.003); o.position.set(0, -PERCH.up, -0.13); return o
}
/** Night 12, at two: the third box, for the child to stand on. */
export function telling(): Piece {
  const chest = solid(join([box('#b98455', [0.52, BOX.h, 0.42], [0, BOX.h / 2, 0], [0, 0.12, 0]), box('#e8d6a8', [0.09, BOX.h + 0.004, 0.424], [0, BOX.h / 2, 0], [0, 0.12, 0])]), 0.004); chest.position.set(BOX.x, 0, BOX.z)
  const o = all(chest)
  return { object: o, look: [0, 1, 0], mode(_n, _i, s) { chest.visible = s.night === 12 && s.phase === 'two' } }
}
/** What was told about lies on the counter, in front of whoever told it. */
export const toldCup = (): Piece => ({ object: put(prop('teacup_chipped'), [0.86, TOP, -1.2], 2.6, 1.12), look: [0, 0.05, 0], small: true })
export const foldedCloth = () => solid(join([box('#1c1a24', [0.26, 0.018, 0.19], [0, 0.009, 0]), box('#26232f', [0.25, 0.016, 0.18], [0.006, 0.026, 0.003], [0, 0.05, 0]), box('#1c1a24', [0.24, 0.014, 0.175], [-0.004, 0.041, 0], [0, -0.04, 0])]), 0.003)
export const toldCloth = (): Piece => ({ object: put(foldedCloth(), [-0.86, TOP, -1.22], 0.3), look: [0, 0.03, 0], small: true })
