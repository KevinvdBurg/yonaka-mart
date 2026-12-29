// Gestures. Each is a small score: given the time since it began, what does the body do?
import { at, ease, rise, type Body, type Hand, type Pose } from './pose'
import type { Thing } from './faces'

export type Act = {
  /** Seconds. */ d: number
  /** The moment that tells the story, for whoever has reduced motion on. */ key: number
  /** Moves a hand that has something in it. */ holding?: boolean
  /** Stays until the next act that stays, or until "rest". */ stays?: boolean
  /** Brings a hand to the mouth or the hat on purpose. */ near?: boolean
  /** The key pose of this moment, for a score of several parts. */ still?(t: number): number
  /** Done of themselves: anything the story asks for goes first. */ auto?: boolean
  /** What the eyes are on meanwhile, if it is there. */ sees?: Thing
  f(p: Pose, t: number, b: Body): void
}
const S = Math.sin, TAU = Math.PI * 2
const both = (p: Pose, b: Body, fx: number, fy: number, z = 0.12, more: Partial<Hand> = {}) => { p.l = at(b, 'l', fx, fy, z, more); p.r = at(b, 'r', fx, fy, z, more) }
const chew = (t: number) => (S(t * 13) > 0 ? 'open' as const : 'shut' as const)

const wave = (d = 2.6, pace = 9): Act => ({ d, key: 0.8, f(p, t, b) {
  const on = rise(t, 0, 0.3, d - 0.4, d), s = b.main, w = S(t * pace) * on, o = s === 'l' ? -1 : 1
  if (on > 0.02) p[s] = { ...at(b, s, 1.75, 1.22, 0.14), twist: w * 0.42 }, p[s]!.x += w * 0.045 * b.k
  p.tilt += o * 0.06 * on; p.lean += -o * 0.015 * on
} })
const bow = (deep = 0.52, d = 2): Act => ({ d, key: 0.9, f(p, t, b) {
  const on = rise(t, 0.05, 0.55, d - 0.75, d); p.bow = deep * on; p.nod = 0.22 * on; if (on > 0.5) p.eyes = 'closed'
  if (/kasa|lantern|teapot|kappa/.test(b.id)) return // arms that short stay where they are
  if (b.free.l) p.l = at(b, 'l', 1.4, 0.14, 0.06); if (b.free.r) p.r = at(b, 'r', 1.4, 0.14, 0.06)
} })
const down = (d = 2.6): Act => ({ d, key: 0.9, f(p, t) {
  const on = rise(t, 0, 0.45, d - 0.7, d - 0.3); p.nod = 0.62 * on - 0.12 * rise(t, d - 0.4, d - 0.1, d, d + 0.2); p.yaw = 0.16 * S(Math.max(0, t - 0.6) * 1.6) * on; p.bow = 0.1 * on; if (on > 0.4) p.eyes = 'down'
} })
/** Lifts something to the mouth, more than once. */
const eat = (d = 3): Act => ({ d, key: 1, f(p, t, b) {
  const u = (t % 1.5) / 1.5, up = rise(u, 0, 0.25, 0.45, 0.75) * rise(t, 0, 0.2, d - 0.3, d), s = b.main
  p[s] = at(b, s, 0.34, 0.6 + 0.36 * up, 0.17); p.nod = 0.1 * up; p.mouth = up > 0.8 ? 'open' : u > 0.5 ? chew(t) : 'shut'; if (u > 0.55) p.eyes = 'closed'
} })
const hop = (n: number, high = 0.13, each = 0.44): Act => ({ d: n * each + 0.2, key: 0.2, f(p, t) {
  const u = (t % each) / each, on = t < n * each; if (!on) { p.crouch = 0.12 * (1 - (t - n * each) / 0.2); return }
  p.lift = high * Math.max(0, S(((u - 0.18) / 0.82) * Math.PI)) * (u > 0.18 ? 1 : 0); p.crouch = u < 0.18 ? 0.2 * S((u / 0.18) * Math.PI) : 0
} })
const cupped = (b: Body, up: number): [Hand, Hand] => { if (b.id === 'yamabiko') up *= 0.12; const y = b.hip + (b.neck - b.hip) * 0.62, more = { as: 'grip', y: y + (b.neck + (b.face - b.neck) * 0.3 - y) * up }; return [at(b, 'l', 0.36, 0, 0.2, more), at(b, 'r', 0.36, 0, 0.2, more)] }

export const acts: Record<string, Act> = {
  // both arms up and a little jump: the news is too good to say with a straight face
  cheer: { d: 2.6, key: 0.7, f(p, t, b) { const on = rise(t, 0, 0.25, 2, 2.6); if (on > 0.02) for (const s of ['l', 'r'] as const) if (b.free[s]) p[s] = at(b, s, 1.8, 1.7, 0.14); p.nod = -0.14 * on; p.lift = 0.09 * on * Math.abs(S(t * 8)); if (on > 0.4) { p.eyes = 'open'; p.mouth = 'open' } } },
  nod: { d: 0.9, key: 0.2, f(p, t) { p.nod = 0.24 * Math.max(0, S(t * 7)) * rise(t, 0, 0.1, 0.7, 0.9) } },
  no: { d: 1.2, key: 0.2, f(p, t) { p.yaw = 0.34 * S(t * 9) * rise(t, 0, 0.15, 0.9, 1.2) } },
  bow: bow(), bowdeep: bow(0.8, 2.8), wave: wave(), waveslow: wave(3.6, 5),
  wavetwo: { d: 2.6, key: 0.8, f(p, t, b) { const on = rise(t, 0, 0.3, 2.2, 2.6); for (const s of ['l', 'r'] as const) if (b.free[s]) p[s] = { ...at(b, s, 1.7, 1.25, 0.14), twist: 0.4 * S(t * 9) * on } } },
  look: down(), prints: { d: 4.6, key: 0.9, f(p, t, b) { // down at the floor, along the trail, and back up at you
    const on = rise(t, 0, 0.5, 2.9, 3.3); p.nod = 0.62 * on - 0.16 * rise(t, 3.1, 3.4, 4.2, 4.6); p.yaw = on * (t < 1.4 ? -0.32 * ease((t - 0.7) / 0.5) : -0.32 + 0.6 * ease((t - 1.5) / 0.7)); p.bow = 0.14 * on; if (on > 0.4) p.eyes = 'down'
    if (b.free.r) { const o = rise(t, 1.5, 1.9, 2.8, 3.2); if (o > 0.02) p.r = at(b, 'r', 1.5, 0.35, 0.18) } } },
  /** Hand out towards something that is behind the player. */
  point: { d: 2.4, key: 0.9, f(p, t, b) { const s = b.main, on = rise(t, 0, 0.35, 1.9, 2.4); if (on > 0.02) p[s] = at(b, s, 1.9, 1.2, 0.42, { as: 'point', dir: s === 'l' ? 2.4 : 0.74 }); p.nod = -0.08 * on } },
  shrug: { d: 1.5, key: 0.6, f(p, t, b) { const on = rise(t, 0, 0.25, 0.9, 1.4); if (on > 0.02) both(p, b, 1.6, 0.55, 0.18); p.tilt = 0.12 * on; p.lift = 0; p.crouch = -0.02 * on } },
  think: { d: 2.6, key: 1, f(p, t, b) { const s = b.main; p[s] = at(b, s, 0.28, 0.86, 0.16); p.tilt = 0.12; p.yaw = 0.22 * S(t * 1.3); p.nod = -0.08 } },
  laugh: { d: 1.8, key: 0.5, f(p, t, b) { const on = rise(t, 0, 0.2, 1.4, 1.8); p.nod = -0.16 * on; p.crouch = 0.035 * on * Math.abs(S(t * 13)); p.eyes = 'closed'; p.mouth = 'open'; if (b.free.l) p.l = at(b, 'l', 0.4, 0.35, 0.12) } },
  shiver: { d: 1.8, key: 0.5, f(p, t, b) { p.lean = 0.018 * S(t * 46) * rise(t, 0, 0.1, 1.5, 1.8); p.crouch = 0.05; p.nod = 0.12; if (b.free.l && b.free.r) both(p, b, -0.35, 0.72, 0.12) } },
  rub: { d: 3, key: 0.8, f(p, t, b) { const y = 0.7 + 0.13 * S(t * 7); if (b.free.l) p.l = at(b, 'l', 0.02, y, 0.16); if (b.free.r) p.r = at(b, 'r', 0.02, 1.38 - y, 0.19); p.crouch = 0.04; p.lean = 0.008 * S(t * 14); p.nod = 0.08 } },
  hop: hop(2), jump: hop(1, 0.2, 0.6), eat: eat(),
  drink: { near: true, d: 3.4, key: 1.4, f(p, t, b) { const up = rise(t, 0.3, 1, 2.2, 2.9), [l, r] = cupped(b, up); if (b.free.l) p.l = l; if (b.free.r) p.r = r; p.nod = 0.1 * rise(t, 0.6, 1, 1.1, 1.3) - 0.26 * rise(t, 1.1, 1.5, 2.1, 2.6); if (up > 0.6) p.eyes = 'closed' } },
  /** Both hands round a cup that is not there yet, up to where a mouth would be, and a long breath. */
  cup: { near: true, d: 4, key: 1.6, f(p, t, b) { const up = rise(t, 0.9, 1.7, 2.7, 3.4); if (rise(t, 0, 0.4, 3.6, 4) > 0.02) [p.l, p.r] = cupped(b, up * 0.9); p.nod = 0.14 * rise(t, 1.2, 1.7, 1.9, 2.2) - 0.24 * rise(t, 1.9, 2.4, 2.9, 3.4); p.crouch = -0.03 * rise(t, 1.9, 2.5, 2.8, 3.3); if (up > 0.7) p.eyes = 'closed' } },
  /** One finger, flat on the counter, all the way round. */
  circle: { d: 3.6, key: 2.9, f(p, t, b) { const s = b.main, u = ease((t - 0.5) / 2), a = u * TAU + Math.PI / 2, on = rise(t, 0, 0.4, 3.1, 3.6), o = s === 'l' ? -1 : 1
    if (on > 0.02) p[s] = { x: o * 0.03 * b.k + Math.cos(a) * 0.13 * b.k, y: b.hip + (b.neck - b.hip) * 0.36 + S(a) * 0.055 * b.k, z: 0.34 * b.k, as: 'point', dir: s === 'l' ? -0.75 : -2.4 }
    if (t > 0.5 && t < 2.6) p.trace = s; p.nod = 0.3 * rise(t, 0.2, 0.6, 2.5, 2.9); p.bow = 0.12 * on; p.yaw = o * 0.05 } },
  /** The corners of a box, drawn in the air. */
  square: { d: 3.6, key: 2.8, f(p, t, b) { const s = b.main, u = Math.min(3.999, Math.max(0, (t - 0.5) / 0.5)), i = Math.floor(u), v = ease((u - i) * 1.25), c: [number, number][] = [[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]], q = c[i]!, n = c[i + 1]!, on = rise(t, 0, 0.4, 3.1, 3.6), o = s === 'l' ? -1 : 1
    if (on > 0.02) p[s] = { x: o * 0.06 * b.k + (q[0] + (n[0] - q[0]) * v) * 0.12 * b.k, y: b.hip + (b.neck - b.hip) * 0.78 + (q[1] + (n[1] - q[1]) * v) * 0.1 * b.k, z: 0.32 * b.k, as: 'point', dir: s === 'l' ? 0.75 : 2.4 }
    if (t > 0.45 && t < 2.6) p.trace = s; p.yaw = o * 0.12 * on } },
  one: { d: 2.4, key: 0.8, f(p, t, b) { const s = b.main, on = rise(t, 0, 0.3, 1.9, 2.4); if (on > 0.02) p[s] = at(b, s, 1.35, 1.32, 0.2, { as: 'point', dir: s === 'l' ? 1.7 : 1.44 }); p.nod = 0.05 * on; p.tilt = -0.05 * on } },
  /** The mouth in her hair has its say. The one in front keeps smiling. */
  back: { d: 1.9, key: 0.3, f(p, t) { const on = rise(t, 0, 0.12, 1.6, 1.9); p.back = S(t * 15) > -0.35 && on > 0.3; p.yaw = -0.5 * on; p.tilt = -0.06 * on; p.lean = 0.03 * on; p.mouth = 'shut' } },
  rice: { d: 1, key: 1, stays: true, f(p) { p.layers.push('propL_rice') } },
  dumplings: { d: 2.6, key: 0.6, f(p, t) { p.layers.push('front_dango'); p.back = S(t * 12) > 0; p.yaw = -0.34; p.mouth = 'shut' } },
  tofu: { d: 1.6, key: 0.4, f(p, t) { p.tilt = 0.07 * S(t * 9) * (1 - t / 1.6); p.nod = 0.2 * rise(t, 0, 0.3, 1.2, 1.6) } },
  cucumber: { d: 1, key: 1, stays: true, f(p) { p.layers.push('propR_cucumber') } },
  tea: { d: 1, key: 1, stays: true, f(p) { p.layers.push('propR_cup') } },
  /** Still as a statue. For about four seconds. */
  statue: { d: 4.2, key: 1, f(p, t, b) { p.eyes = 'open'; p.mouth = 'shut'; p.l = at(b, 'l', 1.4, 1.2, 0.14); p.yaw = 0.001; p.lean = t > 3.4 ? 0.02 * S(t * 40) : 0; p.crouch = -0.03 } },
  whistle: { d: 3.6, key: 1.2, f(p, t, b) { p.layers.push('whistle'); p.nod = -0.12; p.yaw = 0.3 * S(t * 1.5); p.lean = 0.025 * S(t * 4.2); for (let i = 0; i < 4; i++) { const u = (t - 0.2 - i * 0.75) / 1.5; if (u > 0 && u < 1) p.shown.push({ name: i % 2 ? 'notes' : 'note', at: 'mouth', x: b.head / b.k + 0.1 + 0.22 * u + 0.03 * S(u * 9), y: 0.06 + 0.34 * u, turn: 0.2 * S(u * 7), size: 0.75, fade: S(u * Math.PI) }) } } },
  /** Cannot keep off it: the drinks fridge, and what is in it. */
  peek: { d: 0.6, key: 0.6, stays: true, f() {} },
  sit: { d: 0.6, key: 0.6, stays: true, f(p) { p.seat = 0.45 } },
  read: { holding: true, d: 0.8, key: 0.8, stays: true, f(p, t, b) { p.l = at(b, 'l', 0.62, 0.52, 0.24); p.r = { ...at(b, 'r', 0.62, 0.52, 0.24), as: 'paw' }; p.nod = 0.3 + 0.03 * S(t * 0.9); p.yaw = 0.09 * S(t * 0.8); p.eyes = 'down'; p.shown.push({ name: 'book', at: 'both', y: 0.03 }) } },
  paper: { d: 3, key: 0.8, f(p, t, b) { const s = b.free.l ? 'l' : b.main, on = rise(t, 0, 0.4, 2.6, 3); if (on > 0.02) { p[s] = at(b, s, 0.75, 0.86, 0.3); p.shown.push({ name: b.id === 'tanuki' ? 'leaf' : 'paper', at: s, y: 0.05, turn: 0.06 * S(t * 3), size: b.id === 'tanuki' ? 2 : 1, fade: on }) } } },
  list: { d: 3.4, key: 0.8, f(p, t, b) { const s = b.free.l ? 'l' : b.main, on = rise(t, 0, 0.4, 3, 3.4); if (on > 0.02) { p[s] = at(b, s, 0.7, 0.82, 0.3); p.nod = 0.18; p.shown.push({ name: 'paper', at: s, y: 0.05, fade: on }) } } },
  /** Turns round. Ask again with "face". */
  turn: { d: 0.7, key: 0.7, stays: true, f(p, t) { p.spin = ease(t / 0.6) } },
  away: { d: 2.6, key: 1.2, f(p, t) { p.spin = rise(t, 0, 0.5, 2, 2.5) } },
  /** Holds itself up like a lamp and burns brighter. */
  show: { d: 3.2, key: 1.2, f(p, t, b) { const on = rise(t, 0, 0.6, 2.4, 3.2); p.glow = on; p.lift = 0.09 * on; for (const s of ['l', 'r'] as const) if (b.free[s]) p[s] = at(b, s, 1.55, 1.1 + 0.05 * S(t * 3), 0.12); p.nod = -0.1 * on } },
  boo: { d: 1.4, key: 0.3, f(p, t, b) { const on = rise(t, 0, 0.12, 0.6, 1.2); if (on > 0.02) both(p, b, 1.5, 1.35, 0.3); p.bow = 0.22 * on; p.glow = 0.7 * on; p.lift = 0.05 * on; p.mouth = on > 0.4 ? 'open' : null } },
  hat: { d: 1.9, key: 0.7, f(p, t, b) { const s = b.free.r ? 'r' : 'l', on = rise(t, 0, 0.4, 1.3, 1.9); if (on > 0.02) p[s] = { x: (s === 'l' ? -1 : 1) * (b.head + 0.06 * b.k), y: b.face + (b.top - b.face) * 0.6, z: 0.16 * b.k, as: 'grip' }; p.nod = 0.2 * rise(t, 0.4, 0.7, 1.1, 1.5); p.bow = 0.08 * on } },
  face: { d: 1.6, key: 0.6, f(p, t, b) { const s = b.free.l ? 'l' : b.main, on = rise(t, 0, 0.35, 1.1, 1.6); if (on > 0.02) p[s] = { x: (s === 'l' ? -1 : 1) * (b.head + 0.05 * b.k), y: b.neck + (b.face - b.neck) * 0.6, z: 0.14 * b.k }; p.nod = 0.08 * on; p.tilt = (s === 'l' ? 0.1 : -0.1) * on } },
  jot: { d: 2.6, key: 0.8, f(p, t, b) { p.r = at(b, 'r', -0.55, 0.42 + 0.03 * S(t * 11), 0.18); p.r.x += 0.03 * b.k * S(t * 7); p.nod = 0.34 * rise(t, 0, 0.3, 2.1, 2.6); p.yaw = -0.2 } },
  sigh: { d: 2.2, key: 1, f(p, t) { p.crouch = -0.02 * rise(t, 0, 0.6, 0.7, 1.1) + 0.035 * rise(t, 0.9, 1.4, 1.8, 2.2); p.nod = 0.2 * rise(t, 0.8, 1.3, 1.7, 2.2) } },
  sway: { d: 3.6, key: 0.9, f(p, t, b) { const on = rise(t, 0, 0.4, 3, 3.6); p.lean = 0.05 * S(t * 2.6) * on; p.tilt = -0.09 * S(t * 2.6) * on; if (b.free.l) p.l = at(b, 'l', 1.5, 0.62 + 0.14 * S(t * 2.6), 0.14); p.eyes = 'closed' } },
  // ---- eight ways of waiting, one each
  /** The free hand out to the steam of the pot, turned over once, and back to the coat. */
  thaw: { d: 4.6, key: 1.6, sees: 'pot', f(p, t, b) { const s = b.main, o = s === 'l' ? -1 : 1, on = rise(t, 0, 0.5, 3.4, 4), turn = rise(t, 1.7, 2.1, 3.2, 3.6); if (on > 0.02) p[s] = { ...at(b, s, 0.5 - 0.35 * turn, 0.58 + 0.03 * S(t * 5), 0.36), twist: o * (0.5 * turn + 0.12 * S(t * 9)) * on }; p.bow = 0.1 * on; p.nod = 0.14 * on; p.crouch = 0.03 * on } },
  /** Goes to sleep standing up. Nearly. */
  doze: { d: 5, key: 2.4, f(p, t) { const down = t < 3.3 ? ease(t / 3.1) : 1 - ease((t - 3.3) / 0.16), up = rise(t, 3.35, 3.5, 3.9, 4.8); p.nod = 0.6 * down - 0.16 * up; p.lean = 0.05 * down * S(t * 0.9); p.bow = 0.12 * down; p.crouch = 0.05 * down; p.yaw = 0.2 * S((t - 3.4) * 5) * up; p.eyes = t > 0.8 && t < 3.3 ? 'closed' : 'open' } },
  /** Off one foot, on to the other, and the neck goes round once. */
  feet: { d: 5, key: 1.2, f(p, t) { const on = rise(t, 0, 0.5, 4.3, 5), w = S(t * 1.26); p.lean = 0.065 * w * on; p.crouch = (0.02 + 0.03 * Math.abs(w)) * on; p.tilt = -0.2 * S(t * 1.26 + 0.5) * on; p.nod = 0.16 * Math.cos(t * 1.26) * on; if (t > 1.4 && t < 3.6) p.eyes = 'closed' } },
  /** All his weight on the case, and an eye on the cab. */
  lounge: { d: 6, key: 2, sees: 'window', f(p, t) { const on = rise(t, 0, 0.8, 5.1, 6); p.lean = 0.085 * on; p.tilt = -0.07 * on; p.crouch = 0.05 * on; p.bow = 0.05 * on; p.nod = 0.07 * Math.max(0, S(t * 5)) * rise(t, 2.6, 2.8, 3.8, 4) } },
  /** Leans over the steam with her eyes shut, and fans some of it her way. */
  waft: { d: 4.4, key: 1.6, sees: 'pot', f(p, t, b) { const on = rise(t, 0, 0.6, 3.5, 4.3), s = b.main; if (on > 0.02) p[s] = at(b, s, 0.5 + 0.35 * S(t * 6), 0.62, 0.3); p.bow = 0.16 * on; p.nod = 0.1 * on - 0.2 * rise(t, 2.2, 2.7, 3.2, 3.8); p.eyes = t > 0.8 && t < 3.5 ? 'closed' : null } },
  /** Smells what somebody else has baked. Twice. Then thinks about it. */
  sniff: { d: 4, key: 0.8, sees: 'steamer', f(p, t) { const on = rise(t, 0, 0.3, 1.9, 2.3), s = Math.max(0, S((t - 0.2) * 6.5)) * on; p.nod = -0.15 * on - 0.1 * s + 0.16 * Math.max(0, S(t * 5.5)) * rise(t, 2.5, 2.6, 3.4, 3.7); p.crouch = -0.025 * s; p.tilt = 0.1 * rise(t, 2.2, 2.5, 3.5, 3.9); p.eyes = on > 0.3 ? 'closed' : null } },
  /** Along with whatever the radio plays, one hand keeping the bar. */
  hum: { d: 6, key: 1, f(p, t, b) { const on = rise(t, 0, 0.5, 5.2, 6), s = b.main, w = S(t * 2.6); p.lean = 0.055 * w * on; p.tilt = -0.1 * w * on; p.nod = -0.05 * on; if (on > 0.02) p[s] = at(b, s, 0.9 + 0.35 * w, 0.66 + 0.1 * Math.abs(S(t * 2.6)), 0.24); p.eyes = t % 3 > 0.7 ? 'closed' : null; p.mouth = t > 2.4 && t < 3.3 ? 'open' : 'shut' } },
  /** Reads the tags along the shelf, one after the other, and one of them again. */
  tags: { d: 5.2, key: 1.4, sees: 'shelf', f(p, t) { const on = rise(t, 0, 0.4, 4.6, 5.2), i = Math.min(4, Math.floor(t / 0.85)), x = [-0.2, -0.07, 0.07, 0.2, 0.07][i]!; p.yaw = x * on; p.nod = (0.18 + (i === 4 ? 0.12 : 0)) * on; p.bow = 0.09 * on } },
  look2: { d: 2.2, key: 0.6, f(p, t) { p.yaw = 0.42 * S(t * 2.9) * rise(t, 0, 0.2, 1.8, 2.2) } },
  flutter: { holding: true, d: 1.8, key: 0.5, f(p, t, b) { p.l = { x: -1.5 * b.wide, y: b.hip + (b.neck - b.hip) * 0.76, z: 0.1 * b.k, twist: 0.13 * S(t * 15) }; p.nod = 0.06; p.yaw = 0.18; p.eyes = t > 0.5 && t < 1.2 ? 'closed' : null } },
  pat: { d: 1.8, key: 0.4, f(p, t, b) { const s = b.free.l ? 'l' : b.main; p[s] = at(b, s, 0.25, 0.3, 0.14 + 0.05 * Math.abs(S(t * 8))); p.lean = 0.02 * S(t * 4); p.nod = -0.08; p.tail = S(t * 8) } },
  spread: { d: 1.8, key: 0.5, f(p, t, b) { const on = rise(t, 0, 0.25, 1.2, 1.8); if (on > 0.02) for (const s of ['l', 'r'] as const) p[s] = at(b, s, 1.95, 0.55, 0.2); p.nod = -0.12 * on; p.bow = -0.05 * on; p.tail = on * S(t * 6) } },
  hush: { d: 1.7, key: 0.6, f(p, t, b) { const s = b.main, on = rise(t, 0, 0.3, 1.2, 1.7); if (on > 0.02) p[s] = { ...at(b, s, 0.12, 0, 0.2, { as: 'point' }), y: b.neck + (b.face - b.neck) * 0.45 }; p.bow = 0.16 * on; p.yaw = 0.1 } },
  /** Four times on the floor, and caught. */
  ball: { d: 2.9, key: 0, f(p, t) { const v = (t - 0.2) / 0.62, u = v % 1, on = v > 0 && v < 4; if (on) p.ball = (2 * Math.min(u, 1 - u)) ** 2; p.crouch = on ? 0.05 * (1 - p.ball) : 0; p.nod = 0.2 * rise(t, 0, 0.2, 2.6, 2.9); p.yaw = -0.24 * rise(t, 0, 0.25, 2.5, 2.9); p.lean = on ? 0.02 * S(v * TAU) : 0 } },
  arms: { d: 3, key: 0.8, f(p, _t, b) { if (b.free.l) p.l = at(b, 'l', -0.3, 0.6, 0.12); if (b.free.r) p.r = at(b, 'r', -0.3, 0.52, 0.15); p.nod = -0.08 } },
  /** Takes the player's side: hands folded in front, waiting. */
  wait: { d: 3, key: 0.8, f(p, _t, b) { if (b.free.l) p.l = at(b, 'l', 0.12, 0.1, 0.13); if (b.free.r) p.r = at(b, 'r', 0.12, 0.06, 0.15) } },
  /** Night 7. Each in their own way. */
  dance: { holding: true, d: 8, key: 0.6, f(p, t, b) {
    const beat = t * 1.9, u = beat % 1, i = Math.floor(beat)
    if (b.id === 'kasa') { // a hop on one leg, a hop, a wobble that nearly goes wrong, and a bow
      if (t < 4.7) { p.lift = 0.15 * Math.max(0, S(((u - 0.2) / 0.8) * Math.PI)); p.crouch = u < 0.2 ? 0.2 * S((u / 0.2) * Math.PI) : 0; p.lean = 0.16 * (i % 2 ? 1 : -1) * S(u * Math.PI); p.spin = i === 4 ? ease(u) : i === 5 ? 1 - ease(u) : 0; both(p, b, 1.7, i % 2 ? 1 : 0.4, 0.1) }
      else if (t < 6.2) { const w = 1 - (t - 4.7) / 1.5; p.lean = 0.26 * S((t - 4.7) * 11) * w; p.l = at(b, 'l', 1.9, 0.9 + S(t * 14) * 0.5 * w, 0.1); p.r = at(b, 'r', 1.9, 0.9 - S(t * 14) * 0.5 * w, 0.1); p.eyes = 'open' }
      else { const on = rise(t, 6.2, 6.7, 7.4, 8); p.bow = 0.55 * on; if (on > 0.6) p.eyes = 'closed' }
    } else if (b.id === 'tanuki') { // always just behind the beat
      const v = t * 1.9 - 0.28, q = v % 1, n = Math.floor(v), o = n % 2 ? 1 : -1; p.lean = 0.09 * o * S(q * Math.PI); p.lift = 0.05 * Math.abs(S(v * Math.PI)); p.crouch = 0.06 * Math.abs(Math.cos(v * Math.PI)); p.l = at(b, 'l', 1.6, n % 2 ? 1.25 : 0.4, 0.15); p.r = at(b, 'r', 1.5, n % 2 ? 0.55 : 1.25, 0.15); p.yaw = 0.25 * o; p.tail = o; p.mouth = n % 4 < 2 ? 'open' : 'shut'; if (n % 7 === 6) { p.eyes = 'closed'; p.lean += 0.07 * S(t * 22) }
    } else { const o = i % 2 ? 1 : -1; p.lean = 0.045 * o * S(u * Math.PI); p.lift = 0.022 * Math.abs(S(beat * Math.PI)); p.tilt = 0.08 * o; if (b.free.l) p.l = at(b, 'l', 1.45, i % 4 < 2 ? 1.3 : 0.7, 0.14); if (b.free.r) p.r = at(b, 'r', 1.45, i % 4 < 2 ? 0.7 : 1.3, 0.14) }
  } },
  /** The end of a handover: a look at it, and a look at you. */
  thanks: { d: 1.6, key: 0.4, f(p, t) { p.nod = 0.34 * rise(t, 0, 0.25, 0.6, 0.85) + 0.18 * rise(t, 1, 1.15, 1.25, 1.5) } },
  // you, before the mirror (game.ts): a small tug at the scarf, the apron pulled straight, hair out of the eyes, a yawn late at night
  tidyscarf: { d: 2.8, key: 1, f(p, t, b) { const on = rise(t, 0.1, 0.7, 2, 2.7), tug = S(Math.max(0, t - 0.8) * 5.5) * rise(t, 0.8, 1, 1.7, 2); if (on > 0.02) p.r = at(b, 'r', 0.34, 0.9 - 0.045 * tug, 0.17, { as: 'grip' }); p.nod = 0.09 * on; p.tilt = -0.05 * on } },
  tidyapron: { d: 2.8, key: 0.9, f(p, t, b) { const on = rise(t, 0.1, 0.6, 2.1, 2.7), y = 0.5 - 0.3 * ease((t - 0.8) / 0.6); if (on > 0.02) both(p, b, 0.62, y, 0.15); p.nod = 0.2 * rise(t, 0.2, 0.7, 1.5, 2); if (t > 0.5 && t < 1.6) p.eyes = 'down' } },
  tidyhair: { near: true, d: 2.2, key: 0.8, f(p, t, b) { const on = rise(t, 0.05, 0.6, 1.4, 2.1), u = ease((t - 0.6) / 0.6); if (on > 0.02) p.l = { x: -b.head * (0.5 + 0.55 * u), y: b.face + (b.top - b.face) * (0.42 - 0.2 * u), z: 0.17 * b.k }; p.nod = 0.07 * on; p.tilt = 0.07 * on } },
  yawn: { near: true, d: 3.4, key: 1.5, f(p, t, b) { const on = rise(t, 0.2, 0.9, 2.3, 3); if (on > 0.02) p.l = { x: -0.05 * b.k, y: b.neck + (b.face - b.neck) * 0.22, z: 0.2 * b.k }; p.nod = -0.17 * rise(t, 0.4, 1.3, 2, 2.8); p.crouch = -0.03 * rise(t, 0.3, 1.3, 1.9, 2.6); if (t > 0.7 && t < 2.5) { p.eyes = 'closed'; p.mouth = 'open' } } },
}
/** Other words for the same thing, so a script can say what it means. */
export const words: Record<string, string> = { yes: 'nod', shake: 'no', floor: 'look', cold: 'rub', five: 'back', leaflet: 'paper', card: 'paper', lantern: 'show', stand: 'rest', front: 'rest', pricelist: 'list', order: 'one' }
acts.stone = { ...acts.statue!, d: 60, stays: true }
