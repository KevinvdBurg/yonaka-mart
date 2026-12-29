// Two lights of an hour in the shop that no lamp gives. Snow in the street (night 4) throws its cold light up through the panes, onto the ceiling.
// And four in the morning (the hour after the break begins), in one modest step beside nine in the evening: the lamps at the back are turned down
// but for the one over the till, and it is colder where the glass is. The locked colours of the hours stay in index.ts. At 0 it is skipped.
import { exp, float, mix, mx_noise_float, smoothstep, uniform, vec3 } from 'three/tsl'
import { layout } from '../../engine/frame'

type N = any
/** 0..1 */
export const late = uniform(0), snowlight = uniform(0)
const O = layout.shop.at
/** Lays the hour over the picture. `world` in street coordinates. Use inside of If(late + snowlight > 0). */
export function atFour(picture: N, world: N): N {
  const c: N = vec3(picture).toVar()
  const p: N = vec3(world.sub(vec3(...O))).toVar(), dab: N = mx_noise_float(p.mul(2.2)).mul(0.4), deep: N = float(3.45).sub(p.z)
  const box: N = p.sub(vec3(0, 1.45, -0.55)).abs().sub(vec3(4.75, 1.65, 4.06)), here: N = smoothstep(0.03, -0.03, box.x.max(box.y).max(box.z))
  const back: N = smoothstep(1.6, 4.4, deep.add(dab)), till: N = smoothstep(2.7, 1.3, p.sub(vec3(1.0, 1.35, -1.5)).length().add(dab)), glass: N = exp(deep.max(0).mul(-0.36))
  const lamps: N = mix(vec3(1), vec3(0.6, 0.66, 0.78), back.mul(till.oneMinus())), cold: N = mix(vec3(1), vec3(0.62, 0.92, 1.3), glass)
  // it comes in low and goes up: a brushed band over each pane, gone after three metres
  const pane = (x: number, w: number): N => smoothstep(w + 0.35, w - 0.2, p.x.sub(x).abs().sub(deep.mul(0.16)).add(dab.mul(0.5))), up: N = smoothstep(2.3, 2.62, p.y)
  const thrown: N = pane(-2.65, 0.95).max(pane(2.65, 0.95)).max(pane(0, 0.5).mul(0.7)).mul(smoothstep(3.1, 0.6, deep.add(dab))).mul(up).mul(here).mul(snowlight as N)
  return c.mul(mix(vec3(1), lamps.mul(cold), here.mul(late as N))).add(c.dot(vec3(0.3, 0.55, 0.15)).add(0.012).mul(vec3(0.36, 0.74, 1.12)).mul(thrown))
}
