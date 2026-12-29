// The seven given rooms as one sees them from outside: pieces of the crooked house, painted and lit with it (tools/blender/scenes/game_rooms.py).
// They share the two light groups of the street, so dusk, dawn and the power cut reach them together with the walls they stand against.
import * as THREE from 'three/webgpu'
import { mix, smoothstep, vec3 } from 'three/tsl'
import { loadPainted, type LightMix } from '../engine/painted'

/** Where a room holds on to the house, in street coordinates. It grows from there. The model itself already stands in its place. */
const nooks: Record<string, [number, number, number]> = { garden: [-1.7, 6.6, 0.3], lost: [3.35, 8.2, -0.35], tea: [-0.6, 8.9, -0.5], workshop: [3.9, 4.0, 1.0], weaving: [1.7, 11.3, -0.75], post: [-2.4, 4.0, 1.6], lookout: [0.65, 13.3, -0.75] }
/** Rooms whose walls and timbers all came out brighter than the wall beside them (measured by tools/game/annex-check.mjs). Lit windows keep their light. */
const tints: Record<string, number> = { tea: 0.77, lost: 0.87 }
const rooms = new Map<string, THREE.Mesh>()

/** Loads the rooms with the street they belong to. `dress` puts on what the street wears as well: snow. */
export async function loadAnnex(lights: LightMix, dress: (baked: Awaited<ReturnType<typeof loadPainted>>['baked']) => void) {
  const { root, baked } = await loadPainted('game_rooms', lights)
  for (const [group, part] of Object.entries(baked)) { const k = tints[group.replace('room_', '')]; if (k) part.color = part.color.mul(mix(k, 1, smoothstep(0.45, 0.8, part.color.dot(vec3(0.3, 0.55, 0.15))))) as typeof part.color }
  dress(baked); root.updateMatrixWorld(true) // the snow takes the colour from here
  for (const [group, { mesh }] of Object.entries(baked)) rooms.set(group.replace('room_', ''), mesh)
}
/** A room that has grown on the tower. */
export function towerRoom(id: string) {
  const at = nooks[id]!, g = new THREE.Group(), src = rooms.get(id); g.name = 'room_' + id; g.position.set(...at)
  if (!src) { console.warn('no tower room called', id); return g }
  const m = new THREE.Mesh(src.geometry, src.material); m.name = 'annex_' + id // files may carry a scale on the node
  src.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.position.sub(g.position); g.add(m); return g
}
