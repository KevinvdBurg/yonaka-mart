import type { Wait } from './story/engine'

/** Everything is done and the board on the door still says CLOSED. After some quiet seconds one small thing happens at the door, and once more much later. Then nobody says anything about it again. */
const FIRST = 10, AGAIN = 75
export const isSign = (w?: Wait | null) => w?.k === 'use' && w.spot === 'sign'
export function signHint() {
  let of: Wait | undefined, quiet = 0, given = 0, lit = 0, since = 1e9
  return {
    /** How much more lamplight there is on the board, 0 to 1. */ get light() { return Math.min(1, lit) },
    get given() { return given },
    /** It has been given: the light comes up, and the board shakes a moment on its string. */
    give() { given++; quiet = 0; lit = 7; since = 0 },
    /** The board after a tap, in radians. */
    shake: (still: boolean) => still || since > 1.4 ? 0 : 0.09 * Math.sin(since * 26) * Math.exp(-since * 3.6),
    /** `calm`: nobody talks, nothing happens and the player stands still. Only such seconds count. True as long as it is time for one. */
    update(dt: number, w: Wait | null, calm: boolean) {
      since += dt; lit = Math.max(0, lit - dt)
      if (!w || !isSign(w)) { of = undefined; lit = 0; return false }
      if (w !== of) { of = w; quiet = given = 0 }
      if (calm) quiet += dt
      return calm && given < 2 && quiet >= (given ? AGAIN : FIRST)
    },
  }
}
