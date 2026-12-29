// What can be walked on in the tower, in tower coordinates. A room's floor is there only when its door is.
import type { Box, Floor } from '../player'
import { finished, plans } from './spots'
import type { RoomId } from './kit'

const ramp = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)))
// four flights round an open well, each climbing from one height to the next
const north = (y0: number, y1: number): Floor => ({ bounds: [[-1.14, -1.18, 1.14, -0.76]], solid: [], height: (x) => y0 + (y1 - y0) * ramp(x, 0.5, -0.5) })
const west = (y0: number, y1: number): Floor => ({ bounds: [[-1.14, -1.18, -0.7, 1.18]], solid: [], height: (_x, z) => y0 + (y1 - y0) * ramp(z, -0.57, 0.57) })
const south = (y0: number, y1: number): Floor => ({ bounds: [[-1.14, 0.76, 1.14, 1.18]], solid: [], height: (x) => y0 + (y1 - y0) * ramp(x, -0.5, 0.5) })
const east = (y0: number, y1: number): Floor => ({ bounds: [[0.7, -1.18, 1.14, 1.18]], solid: [], height: (_x, z) => y0 + (y1 - y0) * ramp(z, 0.57, -0.57) })
const flat = (y: number, ...bounds: Box[]): Floor => ({ bounds, solid: [], height: () => y })
const stair: Floor[] = [
  north(0, 0.4), west(0.4, 0.8), south(0.8, 1.6), east(1.6, 2.4), north(2.4, 3), west(3, 3.6), south(3.6, 4.2), east(4.2, 4.8),
  north(4.8, 5.4), west(5.4, 6), south(6, 6.6), east(6.6, 7.2), north(7.2, 7.8), west(7.8, 8.4), flat(8.4, [-1.14, 0.76, -0.7, 1.18]),
]
const SOUTH: Box = [-1.1, 0.8, -0.75, 2.1], EAST: Box = [0.8, 0.82, 2, 1.17]
const own: Record<RoomId, { bounds: Box; solid: Box[]; way: Floor[] }> = {
  post: { bounds: [-2.5, 1.76, -0.05, 4.28], solid: [[-2.75, 1.52, -2.42, 4.52], [-2.42, 3.92, -0.45, 4.52], [-0.4, 3.1, 0.2, 4.52]], way: [flat(0.8, SOUTH)] },
  garden: { bounds: [-1.5, 1.76, 1, 4.86], solid: [[-1.75, 2.6, -1.25, 5.1], [0.25, 2.3, 1.25, 3.7], [-0.7, 4.6, 1.25, 5.1]], way: [flat(3.6, SOUTH)] },
  tea: { bounds: [-1.5, 1.76, 1, 3.98], solid: [[-0.6, 2.62, 0.2, 3.38], [0.8, 1.52, 1.25, 2.6]], way: [flat(6, SOUTH)] },
  lookout: { bounds: [-2.45, 1.76, 0.05, 4.26], solid: [[-1.42, 3.3, -0.98, 3.74], [-0.25, 1.52, 0.3, 2.6]], way: [flat(8.4, SOUTH)] },
  lost: { bounds: [1.7, 0.55, 4.2, 3.06], solid: [[1.95, 0.3, 4.45, 0.66], [3.95, 0.3, 4.45, 3.3], [1.45, 2.1, 1.85, 3.3]], way: [flat(4.2, EAST)] },
  weaving: { bounds: [1.7, 0.55, 4.2, 3.06], solid: [[2.55, 1.35, 3.85, 2.75], [4.05, 0.3, 4.45, 3.3]], way: [flat(6.6, EAST)] },
  // along a gallery over the passage to the bedroom, and down under the eaves
  workshop: { bounds: [5.5, 1.76, 8, 4.28], solid: [[6.3, 3.86, 8.25, 4.52], [7.8, 1.52, 8.25, 3.86], [5.25, 3.6, 5.75, 4.52]], way: [{ bounds: [[0.8, -1.18, 5.98, -0.8]], solid: [], height: (x) => (x < 1.45 ? 2.4 + 0.2 * ramp(x, 1.2, 1.45) : 2.6 - 1.4 * ramp(x, 3.45, 5.35)) }, flat(1.2, [5.62, -1.18, 5.98, 2.1])] },
}
/** The foot of the stair and the doorway to the passage. */
export const vestibule: Floor = flat(0, [0.7, -1.18, 2.7, -0.76])
export const spawn: [number, number, number] = [1, -0.97, Math.PI / 2]
export const towerFloors = (open: readonly RoomId[]): Floor[] => [...stair, ...open.flatMap((id) => [...own[id].way, { bounds: [own[id].bounds], solid: own[id].solid, height: () => plans[id].y }])]
/** Which of the grown rooms have a door. */
export const openRooms = (grown: readonly string[]): RoomId[] => finished.filter((id) => grown.includes(id))
