// What the player gave to the street (story/items.ts, wares with `street`): a house for the cats, a plum tree, a red bench with a
// parasol, lanterns along the houses opposite. It stands there from the next evening on, and is seen from the window seat too.
import * as THREE from 'three/webgpu'
import { frames } from '../engine/frame'
import { vertexColor } from 'three/tsl'
import { inkMaterial } from '../engine/ink'
import { box, join, line, mesh, tube } from './pieces/kit'
import { benchAndParasol, plumTree } from './pieces/street-things'
import { hasProp, prop, propLight, propTint } from './props'
import { still } from './still'
import { forStreet, wares } from './story/items'
import { underfoot, type Box } from './walk'

/** In street coordinates: where each stands and how it is turned. The lanterns hang in three swags. */
const AT: Record<string, [x: number, y: number, z: number, turn: number][]> = {
  cathouse: [[11.1, 0, 9.95, Math.PI]], plum: [[1.95, 0, 12.3, 0.6]], parasol: [[-1.95, 0, 13.46, 0]],
  streetlights: [-4.8, 0, 4.8].map((x) => [x, -0.16, 12.98, 0]),
}
/** What they cover on the ground. The bench stands over the old one. */
const BOXES: Record<string, Box> = { cathouse: [10.75, 9.65, 11.45, 10.25], plum: [1.68, 12.03, 2.22, 12.57], parasol: [-3.35, 13.05, -1.1, 13.95], parasol_foot: [-3.13, 12.68, -2.81, 13.0] }

/** These two are built here (pieces/street-things.ts); the models in game_props still serve wherever a small one is shown. */
const BUILT: Record<string, () => THREE.Object3D> = { plum: plumTree, parasol: benchAndParasol }

/** What the cords are tied to: at each end of a swag an iron arm from under the eave behind it (its height there, house by house), with a hook that turns up round the cord. */
const EAVES: [x: number, eave: number][] = [[-7.2, 2.78], [-2.4, 2.66], [2.4, 2.8], [7.2, 2.62]]
function hooks() {
  const CORD = 3.005 - 0.16, Z = 12.98, parts = EAVES.flatMap(([x, y]) => [
    line('#2b2630', [[x, y - 0.05, 13.62], [x, y - 0.06, 13.3], [x, y - 0.05, 13.04], [x, y + 0.01, Z - 0.035], [x, CORD - 0.05, Z - 0.05], [x, CORD + 0.03, Z - 0.02], [x, CORD + 0.03, Z + 0.03], [x, CORD - 0.015, Z + 0.045]], 0.013, 40),
    box('#2b2630', [0.07, 0.016, 0.16], [x, y - 0.035, 13.58]), tube('#8d7a5c', 0.024, 0.05, [x, CORD, Z], [0, 0, Math.PI / 2]), // the plate it is nailed up with, and the knot
    line('#8d7a5c', [[x + 0.01, CORD, Z], [x + 0.03, CORD - 0.07, Z - 0.01], [x + 0.02, CORD - 0.15, Z]], 0.006, 8)])
  return mesh(join(parts), inkMaterial(propLight, vertexColor().rgb.mul(propTint)))
}

export function streetGifts() {
  const group = new THREE.Group(); group.name = 'street gifts'; frames.street.group.add(group)
  const there = new Map<string, THREE.Object3D[]>()
  return {
    /** `away`: a camera stands on the far side of the road, where these things are. */
    update(owned: readonly string[], away: boolean, solid: Box[] | undefined, x: number, z: number) {
      group.visible = !away
      for (const id in AT) {
        const want = owned.includes(id) && forStreet(id) && hasProp(wares[id]!.model), has = there.get(id)
        if (want && !has) there.set(id, AT[id]!.map(([px, py, pz, turn]) => { const g = BUILT[id]?.() ?? prop(wares[id]!.model); g.position.set(px, py, pz); g.rotation.y = turn; if (id === 'streetlights' && px === 0) { const h = hooks(); h.position.set(-px, -py, -pz); g.add(h) } group.add(g); still(g); return g }))
        else if (!want && has) { for (const g of has) g.removeFromParent(); there.delete(id) }
      }
      if (solid) underfoot(solid, owned.includes('parasol') ? [...owned, 'parasol_foot'] : owned, x, z, BOXES)
    },
  }
}
