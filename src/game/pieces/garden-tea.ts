// The cup of tea from the moss garden, on a saucer of its own on the inner edge of the counter: beside the paper bags and the notebooks, on neither.
import * as THREE from 'three/webgpu'
import { prop, solid } from '../props'
import { turned, type V3 } from './kit'

export const GARDEN_TEA: V3 = [0.42, 0.95, -1.852]
export function gardenTea() {
  const g = new THREE.Group(), cup = prop('tea_cup'); cup.position.y = 0.0065; g.position.set(...GARDEN_TEA)
  g.add(solid(turned('#c8b48a', [[0, 0], [0.034, 0], [0.038, 0.004], [0.062, 0.0115], [0.066, 0.0125], [0.066, 0.015], [0.06, 0.0145], [0.038, 0.007], [0, 0.0065]], [0, 0, 0], undefined, 28), 0.0014), cup); return g
}
