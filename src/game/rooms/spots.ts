// Where everything in the tower is, in tower coordinates. Nothing else in this folder knows a position.
import type { RoomId } from './kit.ts'

/** x, y, z, and the way it faces. */
export type Spot = [x: number, y: number, z: number, yaw?: number]
export type RoomPlan = { /** Floor, and the inside of the walls: x0, z0, x1, z1. */ y: number; box: [number, number, number, number]; spots: Record<string, Spot> }

/** Rooms that may be entered: model FINAL in tower-layout.md, activity played in the game. A room that is not here has no door. */
export const finished: RoomId[] = ['garden', 'lost', 'tea', 'workshop', 'weaving', 'post', 'lookout']

const W = Math.PI / 2, S = Math.PI
const row = (name: string, n: number, at: (i: number) => Spot) => Object.fromEntries(Array.from({ length: n }, (_, i) => [name + (i + 1), at(i)]))
export const plans: Record<RoomId, RoomPlan> = {
  garden: { y: 3.6, box: [-1.75, 1.52, 1.25, 5.1], spots: {
    ...row('pot', 4, (i) => [-1.5, 4.56, 2.9 + i * 0.5, W]), string: [-0.3, 4.17, 4.82], ...row('line', 11, (i) => (i < 6 ? [-1.68, 5.46, 2.75 + i * 0.32, W] : [-1.68, 5.16, 2.91 + (i - 6) * 0.32, W])),
  } },
  lost: { y: 4.2, box: [1.45, 0.3, 4.45, 3.3], spots: {
    screen: [4.18, 5.06, 1.85, -W], hands: [4.1, 5.4, 1.85, -W], ledge: [4.02, 4.72, 1.85, -W], ...row('thing', 3, (i) => [2.35 + i * 0.5, 5.12, 0.5]), odd1: [3.3, 5.715, 0.48], odd2: [3.88, 5.64, 0.615], ...row('tag', 8, (i) => [2.06 + i * 0.22, 4.94, 0.67]),
  } },
  tea: { y: 6, box: [-1.75, 1.52, 1.25, 4.22], spots: {
    seat1: [-1.02, 6.07, 3, W], seat2: [0.62, 6.07, 3, -W], cup1: [-0.7, 6.06, 3.05], cup2: [0.3, 6.06, 3.05], cup3: [-0.2, 6.06, 2.52], kettle: [-0.2, 6.2, 3], ...row('strip', 6, (i) => [-1.71, 7.2, 1.95 + i * 0.26, W]), mark1: [-0.7, 6.06, 2.76, S], mark2: [0.3, 6.06, 2.76, S],
  } },
  workshop: { y: 1.2, box: [5.25, 1.52, 8.25, 4.52], spots: {
    bench: [7.1, 2.02, 4.1, S], tool: [6.68, 2.02, 4.15, S], note: [7.46, 2.02, 4.02, S], ...row('shelf', 3, (i) => [8.05, 2.75, 2.2 + i * 0.5, -W]), ...row('ticket', 7, (i) => [8.22, 2.5, 1.95 + i * 0.22, -W]),
  } },
  weaving: { y: 6.6, box: [1.45, 0.3, 4.45, 3.3], spots: {
    left: [2.92, 7.45, 1.98], right: [3.48, 7.45, 1.98], web: [3.2, 7.425, 1.65], ...row('wool', 3, (i) => [4.22, 7.32, 1.55 + i * 0.28, -W]), sample: [4.42, 8.35, 1.2, -W], worker: [2.1, 6.6, 2.2],
  } },
  post: { y: 0.8, box: [-2.75, 1.52, 0.2, 4.52], spots: {
    ...row('card', 3, (i) => [-1.6 + i * 0.32, 1.55, 4.12, S]), slot: [-2.42, 2.15, 2.9], hole: [-2.55, 2.04, 2.9, W], ...row('pin', 5, (i) => [-2.39, 2.62, 2.3 + i * 0.3, W]),
  } },
  lookout: { y: 8.4, box: [-2.7, 1.52, 0.3, 4.5], spots: {
    ...row('lamp', 12, (i) => (i < 7 ? [-2.1 + 0.3 * i, 10.42, 4.2, S] : [-1.95 + 0.3 * (i - 7), 10.42, 4.2, S])), cord: [-0.02, 9.95, 4.2], saucer: [-2.35, 9.21, 4.46],
  } },
}
/** By the kettle in the shop, in shop coordinates. */
export const shopSpots: Record<string, Spot> = { herbs: [2.72, 1.0, -2.97] }
