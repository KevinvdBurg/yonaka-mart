import { MathUtils, type Group } from 'three/webgpu'
import type { HandsHost } from '../contracts'
import { stage } from './stage'

/** How long the hand is up, in seconds. */
const LONG = 1.9
/** Your own hand, up and from side to side. The left one when the right one holds something. */
export function wave(host: HandsHost, root: Group, side: 1 | -1) {
  const s = stage(root, host), hand = s.hand(side), rest = hand.position.y
  let age = 0
  const pose = () => {
    const up = MathUtils.smoothstep(age, 0, 0.3) * (1 - MathUtils.smoothstep(age, LONG - 0.4, LONG)), still = host.settings().reducedMotion
    hand.position.y = rest - 0.42 * (1 - up)
    hand.rotation.z = still ? 0 : 0.2 * Math.sin(age * 9) * up
  }
  pose()
  return {
    /** False once it has gone down again. */
    update(dt: number) { age += dt; pose(); return age < LONG },
    dispose: () => s.dispose(),
  }
}
