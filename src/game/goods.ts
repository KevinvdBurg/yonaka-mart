// The loose goods of the shop are some fifty things with one paint, each drawn by itself. Seen from the street they are a few
// pixels behind a window: there they are drawn as one mesh, and their lines as another. The things themselves stay where they are
// and stay "visible" (what can be taken is read from that); they are only put off the drawn layer while the merged ones stand in.
import * as THREE from 'three/webgpu'
import { attribute } from 'three/tsl'
import { inkLine } from '../engine/ink'
import { hasProp, painted, prop } from './props'

type Part = { body: THREE.Mesh; line: THREE.Mesh; width: number; shown: boolean; at: Float64Array }
/** Where one is on the thing itself, for the brush. */
const own = attribute('part', 'vec3')

export function mergedGoods() {
  let body: THREE.Mesh | null = null, lines: THREE.Mesh | null = null, shared: THREE.Material | null = null
  let group: THREE.Object3D | null = null, parts: Part[] = [], stale = true, on: boolean | null = false
  const shown = (o: THREE.Object3D, root: THREE.Object3D) => { for (let x: THREE.Object3D | null = o; x && x !== root; x = x.parent) if (!x.visible) return false; return true }
  /** The props standing in this group: a mesh in the common paint and its line. Anything of another kind draws as before. */
  function find(root: THREE.Object3D) {
    const found: Part[] = []
    if (!hasProp('mikan')) return found
    const common = (shared ??= (prop('mikan').children[0] as THREE.Mesh).material as THREE.Material)
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh || mesh.material !== common || !hasProp(mesh.name) || mesh.parent?.name !== mesh.name) return
      const rim = mesh.children.find((c) => (c as THREE.Mesh).geometry === mesh.geometry) as THREE.Mesh | undefined
      if (!rim || !mesh.geometry.attributes.color) return
      const skin = mesh.children.length > 1
      found.push({ body: mesh, line: rim, width: mesh.name.startsWith('room_') ? 0.008 : skin ? 0.0007 : 0.00155, shown: false, at: new Float64Array(10).fill(NaN) })
    })
    return found
  }
  /** Has one of them moved, gone or come back since the merged mesh was made? Read within the group, so a place going elsewhere counts for nothing. */
  function changed(root: THREE.Object3D) {
    let any = false
    for (const p of parts) {
      const now = shown(p.body, root), o = p.body.parent!, at = p.at, t = o.position, q = o.quaternion, s = o.scale
      if (now !== p.shown) { p.shown = now; any = true }
      if (t.x !== at[0] || t.y !== at[1] || t.z !== at[2] || q.x !== at[3] || q.y !== at[4] || q.z !== at[5] || q.w !== at[6] || s.x !== at[7] || s.y !== at[8] || s.z !== at[9]) { at[0] = t.x; at[1] = t.y; at[2] = t.z; at[3] = q.x; at[4] = q.y; at[5] = q.z; at[6] = q.w; at[7] = s.x; at[8] = s.y; at[9] = s.z; any = true }
    }
    return any
  }
  function build(root: THREE.Object3D) {
    const use = parts.filter((p) => p.shown)
    let verts = 0, tris = 0
    for (const p of use) { verts += p.body.geometry.attributes.position!.count; tris += p.body.geometry.index!.count }
    const pos = new Float32Array(verts * 3), nor = new Float32Array(verts * 3), col = new Float32Array(verts * 4), mine = new Float32Array(verts * 3), swell = new Float32Array(verts * 3), ids = new Uint32Array(tris)
    root.updateWorldMatrix(true, false)
    const v = new THREE.Vector3(), to = new THREE.Matrix4(), turn = new THREE.Matrix3(), grow = new THREE.Matrix3(), back = root.matrixWorld.clone().invert()
    let at = 0, n = 0
    for (const p of use) {
      p.body.updateWorldMatrix(true, false); to.multiplyMatrices(back, p.body.matrixWorld); turn.getNormalMatrix(to); grow.setFromMatrix4(to)
      const g = p.body.geometry, P = g.attributes.position!, N = g.attributes.normal!, C = g.attributes.color!
      for (let i = 0; i < P.count; i++) {
        const o = (at + i) * 3
        v.fromBufferAttribute(P, i); v.toArray(mine, o); v.applyMatrix4(to).toArray(pos, o)
        v.fromBufferAttribute(N, i).applyMatrix3(grow).multiplyScalar(p.width).toArray(swell, o)
        v.fromBufferAttribute(N, i).applyMatrix3(turn).normalize().toArray(nor, o)
        col[(at + i) * 4] = C.getX(i); col[(at + i) * 4 + 1] = C.getY(i); col[(at + i) * 4 + 2] = C.getZ(i); col[(at + i) * 4 + 3] = C.itemSize > 3 ? C.getW(i) : 1
      }
      const I = g.index!; for (let i = 0; i < I.count; i++) ids[n++] = I.getX(i) + at
      at += P.count
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setAttribute('part', new THREE.BufferAttribute(mine, 3)); g.setAttribute('swell', new THREE.BufferAttribute(swell, 3)); g.setIndex(new THREE.BufferAttribute(ids, 1))
    g.computeBoundingSphere(); g.boundingSphere!.radius += 0.02
    if (!body) { body = new THREE.Mesh(g, painted(false, undefined, own)); lines = new THREE.Mesh(g, inkLine(attribute('swell', 'vec3'), own)); body.name = lines.name = 'goods as one' } else { body.geometry.dispose(); body.geometry = lines!.geometry = g }
    root.add(body, lines!)
  }
  const draw = (merged: boolean, singly: boolean) => {
    for (const p of parts) for (const m of [p.body, p.line]) { if (singly || !p.shown) m.layers.enable(0); else m.layers.disable(0) }
    if (body) body.visible = lines!.visible = merged
  }
  return {
    /** `outside`: the goods are only seen through the window. `all`: everything is drawn once so it is made ready, both ways. */
    update(root: THREE.Object3D | undefined, outside: boolean, all: boolean) {
      if (root !== group) { draw(false, true); /* the ones that stood there may be stood in the next group again: the fish tank is */ group = root ?? null; parts = root ? find(root) : []; stale = true; on = false }
      if (!root || parts.length < 2) { if (body) body.visible = lines!.visible = false; return }
      if (!outside && !all) { if (on !== false) { on = false; draw(false, true) } return }
      if (changed(root) || stale) { stale = false; build(root); on = false }
      if (all) { draw(true, true); on = null /* both are drawn: whatever comes next has to choose */ } else if (!on) { on = true; draw(true, false) }
    },
  }
}
