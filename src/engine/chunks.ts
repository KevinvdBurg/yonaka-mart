// One painted model is one mesh, and half a street of it is drawn when a corner of it is in view. This cuts the list of triangles into
// pieces that lie together, so each piece can be left out by itself. Points, textures and material stay shared; not one triangle changes.
// Every piece also carries coarser lists of its own triangles behind the full one. `detail` picks the coarsest that is less than a pixel off.
import * as THREE from 'three/webgpu'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js'
import { cutUp, mark, MOST, type Level, type Piece, type Stored } from './cut'
import { coming } from './progress'
import sizes from './sizes.json'

export const ready = MeshoptSimplifier.ready
/** Draw this piece as coarse as `off` metres allows. Returns how to put it back. */
export function detail(mesh: THREE.Mesh, off: number) {
  const list = mesh.geometry.userData.levels as Level[] | undefined; if (!list) return
  let pick = list[0]!; for (const l of list) if (l.off <= off) pick = l
  mesh.geometry.setDrawRange(pick.start, pick.count)
}

type Cut = { mark: string; pieces: Piece[] }
/** The pieces made in advance by tools/pack/cuts.mjs, if this model has them. */
export async function storedCuts(name: string): Promise<((mesh: string) => Cut | undefined) | null> {
  const file = name + '.cut'; if (!(file in sizes)) return null
  try {
    const got = await fetch('/models/' + file); if (!got.ok || !got.body) return null
    const all = new Uint8Array(await new Response(got.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), long = new DataView(all.buffer).getUint32(0, true)
    const list = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + long))) as Stored, data = all.subarray(4 + long); await MeshoptDecoder.ready
    return (mesh) => { const m = list[mesh]; return m && { mark: m.mark, pieces: m.pieces.map(({ levels, box, count, at, bytes }) => { const ids = new Uint32Array(count); MeshoptDecoder.decodeIndexBuffer(new Uint8Array(ids.buffer), count, 4, data.subarray(at, at + bytes)); return { ids, levels, box } }) } }
  } catch { return null } finally { coming(file)({ loaded: Infinity }) } // without it the game cuts by itself, as it always did
}
/** How many models came in pieces, and how many had to be cut here. */
export const cutting = { stored: 0, here: 0 }

/** Hangs the pieces under the mesh, which itself no longer draws. */
export function split(mesh: THREE.Mesh): THREE.Mesh[] {
  const g = mesh.geometry, p = g.attributes.position!, from = g.index; if (!from || from.count / 3 <= MOST) return [mesh]
  const scale = mesh.matrixWorld.getMaxScaleOnAxis(), index = from.array, raw = p instanceof THREE.InterleavedBufferAttribute ? p.data.array : p.array
  const stored = (g.userData.cut as (() => Cut | undefined) | undefined)?.(); delete g.userData.cut
  let pieces = stored && stored.mark === mark(index, raw, scale) ? stored.pieces : null
  if (pieces) cutting.stored++
  else {
    const xyz = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { xyz[i * 3] = p.getX(i); xyz[i * 3 + 1] = p.getY(i); xyz[i * 3 + 2] = p.getZ(i) }
    pieces = cutUp(index, xyz, scale, MeshoptSimplifier.simplify); cutting.here++
  }
  const out = pieces.map(({ ids, levels, box: b }) => {
    const part = new THREE.BufferGeometry(), box = new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5]))
    for (const [name, a] of Object.entries(g.attributes)) part.setAttribute(name, a)
    part.setIndex(new THREE.BufferAttribute(p.count > 65535 ? ids : new Uint16Array(ids), 1)); part.boundingBox = box; part.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); part.boundingSphere.radius += 0.3 / scale; part.userData.levels = levels; part.setDrawRange(0, levels[0]!.count)
    const m = new THREE.Mesh(part, mesh.material); m.name = mesh.name; m.renderOrder = mesh.renderOrder; m.matrixAutoUpdate = false; m.matrixWorldNeedsUpdate = true; return m
  })
  mesh.layers.disableAll(); mesh.add(...out); mesh.updateMatrixWorld(true)
  return out
}
