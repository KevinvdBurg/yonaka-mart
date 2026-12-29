import { uniform } from 'three/tsl'

/** Seconds that pass for living things, the fish in their tank and bowl: it stands still while the game is paused and with reduced motion.
 *  Wound on by the candle's update (game/wonder/moments/candle.ts), which the game calls every frame. */
export const livingClock = uniform(0)
