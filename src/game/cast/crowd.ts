// Nobody walks through anybody. Whoever is on the way keeps about 0.55 m between them and the others: the one behind waits, or steps aside.
// Only those standing in the same place count, and only the guests: the player moves out of their way by itself (player.makeWay).
import type * as T from 'three/webgpu'
import { frameOf } from '../../engine/frame'
import { shopFloor } from '../walk'

export type Soul = {
  object: T.Object3D
  /** How much room the body takes, round its middle. */ radius: number
  /** Which way they are walking, on the floor; null while they stand. */ way: { x: number; z: number } | null
  /** Not there yet, or already going: nobody walks round a ghost. */ faded: () => boolean
  /** Seconds they have been held up in a row, seconds still to make up, and the side they are passing on. */ held: number; lost: number; side: number
  /** The clock on real headway: where to, how near they have come, seconds since that got better, and how near they push on to without minding anybody. */ head?: { x: number; z: number; best: number; dry: number; push: number }
}
export const souls = new Set<Soul>()
/** Held up this long, one goes round whoever it is; and if there is no way round, slowly past. */
const PATIENCE = 0.5, LAST = 1.3
const walls = [...shopFloor.solid, ...shopFloor.slim]
/** Can the middle of a body be there? Only the shop is crowded and narrow enough to matter. `from` may already be inside something: a seat. */
function room(o: T.Object3D, x: number, z: number, from: { x: number; z: number }, goal: { x: number; z: number }) {
  if (frameOf(o)?.id !== 'shop') return true
  if (z > 3.1 && z < 4.1 && Math.abs(x) > Math.max(0.6, Math.abs(from.x))) return false // the door
  const R = 0.18, inside = (b: number[], p: { x: number; z: number }) => p.x > b[0]! - R && p.x < b[2]! + R && p.z > b[1]! - R && p.z < b[3]! + R
  return !walls.some((b) => !inside(b, from) && !inside(b, goal) && inside(b, { x, z }))
}
/**
 * Where the walker is after this frame: up to `step` metres on, towards `goal`, along the line that began at `from`.
 * Sets `me.held` while they stand waiting.
 */
export function steer(me: Soul, goal: { x: number; z: number }, from: { x: number; z: number }, step: number, dt: number): { x: number; z: number } {
  const p = me.object.position, dx = goal.x - p.x, dz = goal.z - p.z, far = Math.hypot(dx, dz)
  if (far < 1e-6) { me.held = 0; return { x: goal.x, z: goal.z } }
  // Two who each want the spot beside the other step to and fro and wait for ever: little steps are no headway. Who makes none for two seconds goes slowly past.
  const h = me.head?.x === goal.x && me.head.z === goal.z ? me.head : (me.head = { x: goal.x, z: goal.z, best: far, dry: 0, push: -1 })
  if (far < h.best - 0.05) { h.best = far; h.dry = 0 } else h.dry += dt
  if (h.dry > 1.8) { h.push = Math.max(0, far - 0.6); h.best = far; h.dry = 0 }
  if (h.push >= 0) { if (far > h.push + 1e-3 || h.push === 0) { me.held = 0; const s = Math.min(far, step * 0.6); return s >= far ? { x: goal.x, z: goal.z } : { x: p.x + dx / far * s, z: p.z + dz / far * s } } h.push = -1 }
  // whoever was kept waiting steps out a little until it is made up, so nobody is kept long at the door behind a queue
  if (me.lost > 0) { step *= 1.3; me.lost -= dt * 0.3 }
  const s = Math.min(far, step), ux = dx / far, uz = dz / far, straight = s >= far ? { x: goal.x, z: goal.z } : { x: p.x + ux * s, z: p.z + uz * s }
  const near = [...souls].filter((o) => o !== me && o.object.parent === me.object.parent && o.object.visible && !o.faded() && Math.abs(o.object.position.y - p.y) < 1)
  const gap = (o: Soul, x: number, z: number) => Math.hypot(o.object.position.x - x, o.object.position.z - z)
  // a little ahead of the feet, and no nearer than now once two are too close already
  const free = (o: Soul, x: number, z: number, keep: number) => { const d = gap(o, x, z); return d >= me.radius + o.radius + keep || d >= gap(o, p.x, p.z) - 1e-6 }
  const look = (a: number) => Math.min(far, a)
  let blocker: Soul | null = null, nearest = Infinity
  for (const o of near) for (const d of [s, look(0.25), look(0.45)]) if (!free(o, p.x + ux * d, p.z + uz * d, 0.07)) { const g = gap(o, p.x, p.z); if (g < nearest) { nearest = g; blocker = o } }
  if (!blocker) { me.held = 0; me.side = 0; return straight }
  const b = blocker, rx = b.object.position.x - p.x, rz = b.object.position.z - p.z
  // Somebody walking who is in front goes first. If each is in front of the other, the newcomer waits.
  const theirs = b.way && !(b.way.x * ux + b.way.z * uz < -0.3)
  const behind = theirs && (!(b.way!.x * -rx + b.way!.z * -rz > 0) || me.object.id > b.object.id)
  if (behind && me.held < PATIENCE) { me.held += dt; me.lost += dt; return { x: p.x, z: p.z } }
  if (!me.side) me.side = ux * rz - uz * rx > 0 ? -1 : 1 // round the side they are not on
  const off = (x: number, z: number) => Math.abs((x - from.x) * (goal.z - from.z) - (z - from.z) * (goal.x - from.x)) / (Math.hypot(goal.x - from.x, goal.z - from.z) || 1)
  for (const turn of [30, 55, 80, 105]) for (const side of [me.side, -me.side]) {
    const a = (turn * side * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), vx = ux * c - uz * n, vz = uz * c + ux * n
    const x = p.x + vx * s, z = p.z + vz * s, lx = p.x + vx * Math.max(s, 0.2), lz = p.z + vz * Math.max(s, 0.2)
    if (off(x, z) > 0.8 || !room(me.object, x, z, p, goal) || !room(me.object, lx, lz, p, goal)) continue
    if (!near.every((o) => free(o, x, z, -0.03) && free(o, lx, lz, 0.02))) continue
    me.side = side; me.held = 0; return { x, z }
  }
  me.held += dt; me.lost += dt
  if (me.held < LAST) return { x: p.x, z: p.z }
  return { x: p.x + ux * s * 0.5, z: p.z + uz * s * 0.5 } // no way round: slowly past, never stuck
}
