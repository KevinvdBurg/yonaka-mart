// The cold case and the clear shelf of the fridge: behind the one thing you can take stand more of the same, a little turned.
// Only to look at. They are no goods: nothing here can be aimed at, and they stay when the front one is in your pocket.
// All of a shelf is one mesh, its lines another and its glass a third, as goods.ts does it for the view from the street.
import * as THREE from 'three/webgpu'
import { attribute } from 'three/tsl'
import { inkLine } from '../../engine/ink'
import { shelves } from '../places'
import { painted, presentationScale, prop } from '../props'
import { items } from '../story/items'
import { turned, type V3 } from './kit'

/** From the one in front, in metres: along the shelf, towards the back, up; and how far it is turned. */
type Mate = [along: number, back: number, up: number, turn: number]
const bottles: Mate[] = [[-0.092, 0.118, 0, 0.35], [0.088, 0.126, 0, -0.5]]
const mates: Record<string, Mate[]> = {
  bento: [[0.012, 0.18, 0, 0.02], [0.03, 0.18, 0.08, -0.035]], pan_melon: [[-0.09, 0.168, 0, 0.7], [0.088, 0.166, 0, 2.1]], pudding: [[-0.1, 0.163, 0, 1.2], [0.1, 0.165, 0, -0.9]],
  dango: [[-0.085, 0.15, 0, 0.5], [0.075, 0.17, 0, 1.4]], cucumber: [[0.012, 0.088, 0, 0.05], [-0.01, 0.172, 0, -0.06]],
  mikan: [[-0.121, 0.165, 0, 1.1], [0, 0.17, 0, 2.5], [0.121, 0.163, 0, 4], [-0.06, 0.168, 0.088, 0.4], [0.062, 0.165, 0.088, 3.1]],
  tea_bottle: bottles, ramune: [[-0.09, 0.124, 0, -0.45], [0.093, 0.116, 0, 0.3]], milk_bottle: [[-0.093, 0.122, 0, 0.4], [0.092, 0.118, 0, -0.25]], peach_drink: [[-0.09, 0.12, 0, -0.3], [0.092, 0.124, 0, 0.45]], ice: [[-0.108, 0.158, 0, 0.12], [0.108, 0.162, 0, -0.1]],
}
/** Where one is on the thing itself, for the brush. */
export const own = attribute('part', 'vec3')
export type One = { g: THREE.BufferGeometry; m: THREE.Matrix4; line: number }
/** All of them in one geometry, with their lines. */
export function one(list: One[]) {
  let n = 0, k = 0; for (const { g } of list) { n += g.attributes.position!.count; k += g.index?.count ?? g.attributes.position!.count }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 4), part = new Float32Array(n * 3), swell = new Float32Array(n * 3), ids = new Uint32Array(k), v = new THREE.Vector3(), turn = new THREE.Matrix3(), grow = new THREE.Matrix3()
  let at = 0, i = 0
  for (const { g, m, line } of list) {
    const P = g.attributes.position!, N = g.attributes.normal!, C = g.attributes.color!; turn.getNormalMatrix(m); grow.setFromMatrix4(m)
    for (let j = 0; j < P.count; j++) {
      const o = (at + j) * 3; v.fromBufferAttribute(P, j).toArray(part, o); v.applyMatrix4(m).toArray(pos, o)
      v.fromBufferAttribute(N, j).applyMatrix3(grow).multiplyScalar(line).toArray(swell, o); v.fromBufferAttribute(N, j).applyMatrix3(turn).normalize().toArray(nor, o)
      col.set([C.getX(j), C.getY(j), C.getZ(j), C.itemSize > 3 ? C.getW(j) : 1], (at + j) * 4)
    }
    const I = g.index; for (let j = 0, c = I?.count ?? P.count; j < c; j++) ids[i++] = (I ? I.getX(j) : j) + at
    at += P.count
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setAttribute('part', new THREE.BufferAttribute(part, 3)); g.setAttribute('swell', new THREE.BufferAttribute(swell, 3)); g.setIndex(new THREE.BufferAttribute(ids, 1)); return g
}
/** The same without what faces the wall behind the shelf (`back`: that way, along x): nobody can stand there. Its line needs all of it. */
function seen(g: THREE.BufferGeometry, back: number) {
  const N = g.attributes.normal!, I = g.index!.array, keep: number[] = []; for (let i = 0; i < I.length; i += 3) if ((N.getX(I[i]!) + N.getX(I[i + 1]!) + N.getX(I[i + 2]!)) * back < 1.2) keep.push(I[i]!, I[i + 1]!, I[i + 2]!)
  const out = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, a); out.setIndex(new THREE.BufferAttribute(new Uint32Array(keep), 1)); return out
}
let made: THREE.Group | null = null
/** In shop coordinates. Made once; the shop is dressed anew now and then and hangs up the same one again. */
export function coldStock(): THREE.Group {
  if (made) return made
  made = new THREE.Group(); made.name = 'cold stock'
  const paint = painted(false, undefined, own), lines = inkLine(attribute('swell', 'vec3'), own)
  for (const [from, yaw, back] of [['chilled', -Math.PI / 2, 1], ['fridge', Math.PI / 2, -1]] as const) {
    const solid: One[] = [], glass: One[] = [], [x0] = shelves[from]!(0), root = new THREE.Vector3(x0 + back * 0.2, 1.1, 0.5); let clear: THREE.Material | null = null
    Object.entries(items).filter(([, it]) => it.from === from).forEach(([id, it], i) => {
      const name = it.model ?? id, body = prop(name).children[0] as THREE.Mesh, skin = body.children.length > 1 ? (body.children[0] as THREE.Mesh) : null, k = presentationScale(name), p = shelves[from]!(i)
      for (const [along, deep, up, turn] of mates[id] ?? []) {
        const at: V3 = [p[0] + back * deep - root.x, p[1] + up - root.y, p[2] + along - root.z], m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw + turn, 0)), new THREE.Vector3(k, k, k)).multiply(new THREE.Matrix4().compose(new THREE.Vector3(), body.quaternion, body.scale))
        solid.push({ g: body.geometry, m, line: skin ? 0.0007 : 0.00155 }); if (skin) { glass.push({ g: skin.geometry, m, line: 0 }); clear = skin.material as THREE.Material }
        // each dango has a cup to stand in, like the one in front (shop.ts, displayStands)
        if (id === 'dango') { const cup = turned('#b89a5a', [[0, 0], [0.03, 0], [0.032, 0.008], [0.027, 0.012], [0.027, 0.07], [0.031, 0.075], [0.031, 0.08], [0.006, 0.076], [0, 0.076]], [0, 0, 0], undefined, 20); solid.push({ g: cup, m: new THREE.Matrix4().makeTranslation(...at), line: 0.0026 }) }
      }
    })
    const g = one(solid), all = [new THREE.Mesh(seen(g, back), paint), new THREE.Mesh(g, lines)]; if (clear) all.push(new THREE.Mesh(one(glass), clear))
    for (const o of all) { o.position.copy(root); made.add(o) } // stood at the back of the shelf, so its glass is drawn before the glass in front of it
  }
  return made
}
