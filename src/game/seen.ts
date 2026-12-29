// Whoever speaks can be seen. From where the player stands lines go to the face and the breast of a guest, past the shop, the goods that lie on
// top of a shelf, and the other guests. Somebody hidden takes a few steps into the open. Only numbers, so that tools/game/seen-check.mjs
// asks exactly what the game asks.
import { Vector3 } from 'three/webgpu'
import { bodyOf, overlap, type Stood } from './cast/marks'
import { BUNS, screened } from './ui/interaction'

export type Eye = { x: number; y: number; z: number }
export type Free = (eye: Vector3, to: Vector3) => boolean
/** How much is hidden: of nine points of the face, and of three across the breast; and behind whom. */
export type Hidden = { face: number; breast: number; by: string[] }
type P = readonly [number, number]

const FACE = [[0, 0], [1, 0], [-1, 0], [0, 0.8], [0, -0.8], [0.65, 0.6], [-0.65, 0.6], [0.65, -0.6], [-0.65, -0.6]] as const
const from = new Vector3(), to = new Vector3()

/** Is this guest between the eye and that point? */
function covers(o: Stood, eye: Eye, x: number, y: number, z: number) {
  const dx = x - eye.x, dz = z - eye.z, DD = dx * dx + dz * dz || 1, t = ((o.x - eye.x) * dx + (o.z - eye.z) * dz) / DD; if (t < 0.05 || t > 0.98) return false
  const at = eye.y + (y - eye.y) * t - o.y, m = bodyOf(o.who); if (at < 0.05 || at > o.top) return false
  const half = at > o.face - m.head ? (m.hat && at > o.face + m.hat[0] ? m.hat[1] : m.head + 0.04) : m.wide
  return Math.abs((o.x - eye.x) * dz - (o.z - eye.z) * dx) / Math.sqrt(DD) < half
}
export function hidden(eye: Eye, a: Stood, others: readonly Stood[], free: Free, shop: boolean): Hidden {
  const D = Math.hypot(a.x - eye.x, a.z - eye.z) || 1, px = (a.z - eye.z) / D, pz = -(a.x - eye.x) / D, r = bodyOf(a.who).head, by = new Set<string>(); from.set(eye.x, eye.y, eye.z)
  const out = (side: number, up: number) => {
    to.set(a.x + px * side, a.y + up, a.z + pz * side); const goods = !free(from, to) || (shop && screened(from, to, BUNS)); if (goods) by.add('goods')
    const who = others.filter((o) => covers(o, eye, to.x, to.y, to.z)); for (const o of who) by.add(o.who)
    return goods || who.length > 0 ? 1 : 0
  }
  let face = 0, breast = 0; for (const [u, v] of FACE) face += out(r * u, a.face + r * v); for (const s of [-0.18, 0, 0.18]) breast += out(s, a.face * 0.74)
  return { face, breast, by: [...by] }
}
/** A face one can talk to: at most two of the nine points are covered, and it is not a head put down on a shelf. */
export const clearly = (h: Hidden) => h.breast <= 2 && h.face + h.breast <= 2 /* a hat before the mouth and the coat is in the way */
/** Could anything in the shop be in the way at all? Quick and generous: the shelves with room for what lies on them, the till, the buns, the guests. Only then the shop itself is looked at (interaction.ts, sight). */
const ROUGH = [[-3.4, 0, 0.9, -1.2, 1.6, 1.7], [1.2, 0, 0.9, 3.4, 1.6, 1.7], [0.6, 0.9, -1.95, 1.4, 1.6, -1.25]] as const
export const maybe = (eye: Eye, a: Stood, others: readonly Stood[]) => { return !clearly(hidden(eye, a, others, (e, t) => !screened(e, t, ROUGH), true)) }
/** Nobody waits in the door, or close before a shelf, the drinks or the magazines, where one takes things. */
const inTheWay = (x: number, z: number) => (z > 2.1 && Math.abs(x) < 0.75) || (Math.abs(x) > 1.05 && Math.abs(x) < 3.5 && z > 0.42 && z < 2.18) || (x > 3.4 && z > -0.9 && z < 2) || (x < -3.4 && z > -1.1) || (x < -1.4 && z > 2.5) || (x < -1.7 && z < 0.42) /* round the end of the counter */

/** The nearest place from which somebody hidden is seen, at most `reach` from the mark they were given: they come out from behind something, they never come after you. Null: there is none. */
export function intoOpen(o: { eye: Eye; me: Stood; home: P; others: readonly Stood[]; free: Free; shop: boolean; reach?: number; fits: (x: number, z: number) => boolean; /** How far it is to walk there. */ way: (x: number, z: number) => number; /** Height of the floor there. */ ground: (x: number, z: number) => number }): P | null {
  const { eye, me, home, shop } = o, was = hidden(eye, me, o.others, o.free, shop); let best: P | null = null, least = Infinity
  for (let r = 0.25; r <= 2.3; r += 0.15) for (let i = 0; i < 24; i++) {
    const x = me.x + Math.sin((i * Math.PI) / 12) * r, z = me.z + Math.cos((i * Math.PI) / 12) * r, d = Math.hypot(x - eye.x, z - eye.z)
    if (Math.hypot(x - home[0], z - home[1]) > (o.reach ?? 2.1) || d < 1.15 || !o.fits(x, z) || (shop && (inTheWay(x, z) || z < -0.95))) continue
    const a = { ...me, x, z, y: o.ground(x, z) }; if (o.others.some((q) => overlap(a, q) > 0.02)) continue
    const far = o.way(x, z); if (far > 2.9) continue
    const h = hidden(eye, a, o.others, o.free, shop); if (h.face > (was.face > 5 ? 4 : Math.min(2, was.face))) continue // out of nowhere half a face is a great deal
    const cost = far + h.breast * 0.7 + (h.face > 2 ? 9 : h.face * 0.4); if (cost >= least) continue
    // and nobody else is hidden by it who could be seen
    if (o.others.some((q) => hidden(eye, q, [a], () => true, false).face > 2 && hidden(eye, q, [me], () => true, false).face <= 2)) continue
    best = [x, z]; least = cost
  }
  if (best) { const h = hidden(eye, { ...me, x: best[0], z: best[1] }, o.others, o.free, shop); if (h.face + h.breast >= was.face + was.breast) return null }
  return best
}
/** For whoever cannot step aside: where the player glides, two steps of a hand's breadth at most, to see them. */
export function lookRound(o: { eye: Eye; me: Stood; others: readonly Stood[]; free: Free; shop: boolean; open: (x: number, z: number) => boolean }): P | null {
  for (const r of [0.25, 0.45, 0.68]) for (let i = 0; i < 16; i++) {
    const x = o.eye.x + Math.sin((i * Math.PI) / 8) * r, z = o.eye.z + Math.cos((i * Math.PI) / 8) * r
    if (o.open(x, z) && Math.hypot(o.me.x - x, o.me.z - z) > 0.8 && o.others.every((q) => Math.hypot(q.x - x, q.z - z) > 0.6) && clearly(hidden({ ...o.eye, x, z }, o.me, o.others, o.free, o.shop))) return [x, z]
  }
  return null
}
