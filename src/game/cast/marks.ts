// Where people stand in the shop. Everybody has a mark of their own: no two closer than their two half widths, nobody before the face of
// anybody else as the player sees it from behind the counter (or from where they are, out on the floor), and no shelf or till before it either. The story names a place ("counter",
// "party3"); the mark is that place, or the nearest free one. Only numbers, so tools/game/marks-check.mjs can use the same ones.
import { MARGIN, shopFloor } from '../walk'

/** The player's usual place behind the counter, and the height of the eyes. */
export const USUAL = { x: 0.1, y: 1.55, z: -2.45 }
/** And where they sit on night 11, as the customer. */
export const SEATED = { x: 2.1, y: 1.15, z: 2.75 }
export type Body = { /** Half the width with the arms, and half the face. */ wide: number; head: number; /** How far above the middle of the face something wide still sits, and half of that: a hat, a loop of hair. */ hat?: [up: number, half: number]; /** A tail: how far beside them its middle is, and half its width. It points to the right of the shop when they face the counter. */ tail?: [number, number] }
const BODIES: Record<string, Body> = {
  office: { wide: 0.35, head: 0.2 }, student: { wide: 0.32, head: 0.2 }, granny: { wide: 0.34, head: 0.18 }, baker: { wide: 0.38, head: 0.22 }, singer: { wide: 0.36, head: 0.2 },
  inspector: { wide: 0.26, head: 0.16 }, futakuchi: { wide: 0.45, head: 0.22, hat: [0.1, 0.42] }, hitotsume: { wide: 0.34, head: 0.3 }, tanuki: { wide: 0.5, head: 0.34, hat: [0.12, 0.46], tail: [0.64, 0.32] },
  zashiki: { wide: 0.28, head: 0.18 }, child: { wide: 0.27, head: 0.18 }, kappa: { wide: 0.32, head: 0.24 }, kitsune: { wide: 0.34, head: 0.2 }, lanternghost: { wide: 0.42, head: 0.26 }, crane: { wide: 0.32, head: 0.16 }, crane_wet: { wide: 0.32, head: 0.16 },
  clerk: { wide: 0.3, head: 0.18 }, teapot: { wide: 0.47, head: 0.22 }, forgotten: { wide: 0.38, head: 0.2, hat: [0.08, 0.36] }, kasa: { wide: 0.42, head: 0.2, hat: [0, 0.42] }, urashima: { wide: 0.34, head: 0.2 }, yamabiko: { wide: 0.75, head: 0.3 },
}
const PLAIN: Body = { wide: 0.32, head: 0.19 }
export const bodyOf = (who: string) => BODIES[who] ?? PLAIN

export type Stood = { who: string; x: number; z: number; /** Feet, middle of the face and top, over the floor. */ y: number; face: number; top: number }
type Spot = readonly [number, number]
/** The round pieces of floor somebody takes up. */
const rounds = (p: Stood) => { const b = bodyOf(p.who); return [[p.x, p.z, b.wide], ...(b.tail ? [[p.x + b.tail[0], p.z, b.tail[1]]] : [])] as [number, number, number][] }
/** By how much two stand in each other; 0 when they are free. */
export function overlap(a: Stood, b: Stood) {
  let worst = 0; for (const [x, z, r] of rounds(a)) for (const [u, v, q] of rounds(b)) worst = Math.max(worst, r + q - Math.hypot(x - u, z - v))
  return worst
}
/** How much of the face of `a` is hidden by `b`, as seen from the usual place: 0, or up to 1. */
export function hides(b: Stood, a: Stood, eye = USUAL) {
  const dx = a.x - eye.x, dz = a.z - eye.z, D = Math.hypot(dx, dz), t = ((b.x - eye.x) * dx + (b.z - eye.z) * dz) / (D * D)
  if (t < 0.05 || t > 0.98) return 0
  const px = dz / D, pz = -dx / D, side = (b.x - eye.x) * px + (b.z - eye.z) * pz, m = bodyOf(b.who), r = bodyOf(a.who).head; let n = 0
  for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 0.8], [0, -0.8]] as const) {
    const y = eye.y + (a.y + a.face + r * v - eye.y) * t, off = Math.abs(side - r * u * t); if (y > b.y + b.top) continue
    const half = y > b.y + b.face - m.head ? (m.hat && y > b.y + b.face + m.hat[0] ? m.hat[1] : m.head + 0.04) : m.wide
    if (off < half) n++
  }
  return n / 5
}
/** The two shelves with what lies on top, and the case with the steamed buns, as boxes: x0, y0, z0, x1, y1, z1. */
export const GOODS: readonly [number, number, number, number, number, number][] = [[-3.4, 0, 0.9, -1.2, 1.25, 1.7], [1.2, 0, 0.9, 3.4, 1.4, 1.7], [1.8, 0.9, -1.95, 2.62, 1.6, -1.32]]
function behind(a: Stood, eye = USUAL) {
  const D = Math.hypot(a.x - eye.x, a.z - eye.z), px = (a.z - eye.z) / D, pz = -(a.x - eye.x) / D, r = bodyOf(a.who).head; let n = 0
  for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 0.8], [0, -0.8]] as const) {
    const o = [eye.x, eye.y, eye.z], d = [a.x + px * r * u - eye.x, a.y + a.face + r * v - eye.y, a.z + pz * r * u - eye.z]
    if (GOODS.some((b) => { let t0 = 0, t1 = 0.98; for (let k = 0; k < 3; k++) { if (Math.abs(d[k]!) < 1e-9) { if (o[k]! < b[k]! || o[k]! > b[k + 3]!) return false; continue } const q = (b[k]! - o[k]!) / d[k]!, w = (b[k + 3]! - o[k]!) / d[k]!; t0 = Math.max(t0, Math.min(q, w)); t1 = Math.min(t1, Math.max(q, w)) } return t1 > t0 })) n++
  }
  return n / 5
}
const walls = [...shopFloor.solid, ...shopFloor.low], [X0, , X1, Z1] = shopFloor.bounds
/** Feet and furniture: is there floor for this body? At the counter one may stand as close as the marks there do. */
const floor = (x: number, z: number, wide: number) => z > -0.85 && x > X0 + wide && x < X1 - wide && z < Z1 - 0.2 && !walls.some((b) => { const m = z < 0 ? 0.3 : Math.min(MARGIN, wide); return x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m })

/** The mark for somebody who is sent to `home`: that very place if it is free, else the nearest from which nobody hides anybody. Whoever is there already stays where they are. */
export function markFor(me: Omit<Stood, 'x' | 'z'>, home: Spot, others: readonly Stood[], eye = USUAL): Spot {
  const wide = bodyOf(me.who).wide
  const cost = (x: number, z: number) => {
    const a = { ...me, x, z }; let c = behind(a, eye) * 2 + Math.max(0, wide + 0.7 - Math.hypot(x - eye.x, z - eye.z)) * 4
    for (const o of others) c += Math.max(0, overlap(a, o)) * 12 + (hides(o, a, eye) + hides(a, o, eye)) * 3
    return c < 0.25 ? 0 : c
  }
  let best: Spot = home, least = cost(home[0], home[1]); if (!least) return home
  for (let r = 0.12; r < 1.9; r += 0.12) for (let i = 0; i < 24; i++) {
    const x = home[0] + Math.sin((i * Math.PI) / 12) * r, z = home[1] + Math.cos((i * Math.PI) / 12) * r; if (!floor(x, z, wide)) continue
    const c = cost(x, z) + r * 0.05; if (c < least - 0.02) { best = [x, z]; least = c }
  }
  return best
}
