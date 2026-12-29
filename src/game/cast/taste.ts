// What somebody does with a thing they are given: they take it, they try it, and then you see what they think of it.
// The score says where the thing goes and what the body does; the hands go wherever the thing is (index.ts), so they never miss it.
import type { Act } from './acts'
import { at, ease, rise, type Body, type Pose } from './pose'

type Kind = 'hot' | 'bowl' | 'bite' | 'warm' | 'cold' | 'bag' | 'ware' | 'hat' | 'soft' | 'paper' | 'tall' | 'bell' | 'worn' | 'none'
const kinds: [RegExp, Kind][] = [
  [/^(coffee|tea)_cup|^soup_flask|^herb_tea/, 'hot'], [/^(bowl|oden)_/, 'bowl'], [/^(nikuman|bento_hot)/, 'warm'], [/^(onigiri|pan_|dango|cucumber|mikan|pudding)/, 'bite'],
  [/^(ramune|\w+_bottle|peach_drink)/, 'cold'], [/^(bento|ice|hat_bundle|seeds|needle_kit|matches)/, 'bag'], [/^hat_/, 'hat'], [/^(gloves|towel|cloth|blanket|scarf)/, 'soft'],
  [/^(newspaper|magazine|postcard|notebook|letter|photo|fax|map_)/, 'paper'], [/^(umbrella|leaf_umbrella)/, 'tall'], [/^bell/, 'bell'],
]
export const kindOf = (name: string): Kind => kinds.find(([re]) => re.test(name))?.[1] ?? 'ware'

const S = Math.sin, TAU = Math.PI * 2
/** When the taking is over, when the trying is, and the end. */
const TOOK = 0.85, TRIED = 2.45, END = 3.8, BACK = 3.3
/** The part of each that says it best, for whoever has reduced motion on. */
const still = (t: number) => (t < TOOK ? 0.6 : t < TRIED ? 1.75 : 2.95)
const mouth = (b: Body) => b.neck + (b.face - b.neck) * 0.42
const chew = (t: number) => (S(t * 13) > 0 ? 'open' as const : 'shut' as const)
type Thing = { wide: number; tall: number }
/** Up to `high` at the height of the mouth, less by `under`. Whoever's sleeve tears or has no joint for it keeps it low, and the head comes down instead. */
const low = (b: Body) => /^(baker|taxi)$/.test(b.id)
function lift(p: Pose, b: Body, g: Thing, on: number, under = 0, side = 0) {
  if (b.id === 'kasa' || b.id === 'lanternghost') { p.bow += 0.12 * on; return } // it lies on an open hand beside their eye
  if (low(b)) { p.nod += 0.3 * on; p.bow += 0.1 * on }
  const y = low(b) ? b.hip + (b.neck - b.hip) * 0.62 : mouth(b) - g.tall * 0.85 - under * b.k
  p.thing = { x: side * (b.head * 0.86), y, z: 0.2 * b.k + g.wide * 0.5, on, turn: 0, tip: 0 }
}
/** The same for everybody: what one does with this kind of thing. `t` counts from the taking, 0 to 1.6. */
function savour(p: Pose, t: number, b: Body, k: Kind, g: Thing) {
  const on = rise(t, 0.05, 0.45, 1.2, 1.6)
  if (k === 'hot') { // blown on twice, then a sip
    const sip = rise(t, 0.78, 0.98, 1.2, 1.45), blow = t < 0.78 ? Math.max(0, S((t - 0.3) * 13)) * on : 0
    lift(p, b, g, on, 0.05 * (1 - sip)); if (p.thing) p.thing.tip = -0.5 * sip; p.nod += 0.12 * on + 0.1 * blow - 0.3 * sip; p.bow += 0.05 * blow; p.eyes = sip > 0.4 ? 'closed' : 'down'; p.mouth = 'shut'
  } else if (k === 'bowl') { const bite = rise(t, 0.4, 0.6, 0.8, 0.95); lift(p, b, g, on, 0.03 * (1 - bite)); p.nod += 0.26 * bite; p.eyes = t > 0.8 ? 'closed' : 'down'; p.mouth = bite > 0.4 ? 'open' : t > 0.9 ? chew(t) : 'shut' }
  else if (k === 'bite') { const bite = rise(t, 0.35, 0.55, 0.68, 0.8); lift(p, b, g, rise(t, 0.05, 0.4, 0.7, 1.05)); p.nod += 0.16 * bite; p.eyes = t > 0.7 ? 'closed' : 'down'; p.mouth = bite > 0.3 ? 'open' : t > 0.8 ? chew(t) : 'shut' }
  else if (k === 'warm' || k === 'soft' || k === 'cold') { // against the cheek; something cold makes one start
    const o = b.main === 'l' ? -1 : 1, start = k === 'cold' ? rise(t, 0.45, 0.5, 0.6, 0.85) : 0
    lift(p, b, g, on, -g.tall * 0.25 / b.k, o); if (p.thing) p.thing.turn = 0.4 * o * on; p.tilt += -o * 0.2 * on; p.crouch += 0.03 * on - 0.06 * start; p.eyes = start > 0.4 ? 'open' : on > 0.4 ? 'closed' : 'down'; p.mouth = 'shut'
  } else if (k === 'bag') { const look = rise(t, 0.3, 0.55, 1.2, 1.5); hold(p, b, g, on, 0.72); if (p.thing) p.thing.tip = 0.35 * look; p.nod += 0.42 * look; p.bow += 0.08 * look; p.yaw += 0.16 * S(t * 7) * look; p.eyes = 'down' }
  else if (k === 'hat') { const put = rise(t, 0.05, 0.55, 1.2, 1.6); p.thing = { x: 0, y: low(b) ? b.neck : b.top - 0.04 * b.k, z: 0.06 * b.k, on: put, turn: 0, tip: 0 }; p.yaw += 0.22 * S((t - 0.6) * 9) * rise(t, 0.6, 0.65, 1.05, 1.15); p.eyes = 'open' }
  else if (k === 'paper') { hold(p, b, g, on, 0.88); if (p.thing) p.thing.z += 0.05 * b.k; p.nod += 0.14 * on; p.yaw += 0.2 * S((t - 0.2) * 8) * on; p.eyes = 'down' }
  else if (k === 'tall') { hold(p, b, g, on, 0.6); if (p.thing) p.thing.turn = 1.5 * ease((t - 0.3) / 0.9) * on; p.nod += 0.26 * rise(t, 0.1, 0.4, 0.5, 0.8) - 0.2 * rise(t, 0.6, 0.9, 1.2, 1.5); p.tilt += 0.08 * on }
  else if (k === 'bell') { const o = b.main === 'l' ? -1 : 1; lift(p, b, g, on, -0.12, o * 1.2); if (p.thing) p.thing.tip = 0.35 * S(t * 24) * on; p.tilt += o * 0.16 * on; p.eyes = 'closed' }
  else if (k === 'worn') { for (const s of ['l', 'r'] as const) if (b.free[s]) p[s] = at(b, s, 0.32, low(b) ? 0.6 : 0.84, 0.17, { as: 'grip' }); p.nod += 0.3 * on; p.crouch += 0.04 * on; p.lean += 0.02 * S(t * 7) * on; p.eyes = on > 0.4 ? 'closed' : 'down'; p.mouth = 'shut' }
  else if (k === 'ware') { hold(p, b, g, on, 0.78); if (p.thing) p.thing.turn = TAU * ease((t - 0.15) / 1.25); p.nod += 0.2 * on; p.tilt += 0.09 * S(t * 4) * on; p.eyes = 'down' }
}
/** In front of the chest, `fy` of the way from the hip to the neck. */
function hold(p: Pose, b: Body, g: Thing, on: number, fy: number) { p.thing = { x: 0, y: b.hip + (b.neck - b.hip) * Math.min(fy, low(b) ? 0.6 : 1) - g.tall * 0.4, z: 0.24 * b.k + g.wide * 0.5, on, turn: 0, tip: 0 } }
/** A smile that lasts: the eyes shut, the head comes up. */
const beam = (p: Pose, on: number, open = true) => { if (on > 0.25) { p.eyes = 'closed'; p.mouth = open ? 'open' : 'shut' } }

type Own = { /** Tries it in a way of their own. */ try?(p: Pose, t: number, b: Body, g: Thing, k: Kind): void; /** `t` from 0 to 1.35, `on` up and down again over it. */ yes(p: Pose, t: number, on: number, b: Body, g: Thing): void; no(p: Pose, t: number, on: number, b: Body): void }
const own: Record<string, Own> = {
  // lifts it as high as his brow, beside it, and bows, as his mother taught him
  office: {
    yes(p, t, on, b, g) { const up = rise(t, 0, 0.35, 0.95, 1.3); p.thing = { x: -(b.head + 0.1 * b.k), y: b.face - 0.02 * b.k - g.tall * 0.3, z: 0.26 * b.k + g.wide * 0.5, on: up, turn: 0, tip: 0 }; p.bow = 0.42 * rise(t, 0.2, 0.55, 0.9, 1.25); p.nod += 0.2 * on; beam(p, on, false) },
    no(p, t, on) { p.bow = 0.26 * rise(t, 0.6, 0.9, 1.2, 1.6); p.nod += 0.14 * on; p.yaw += 0.26 * S(t * 7) * on; p.tilt += 0.1 * on; p.eyes = 'down' },
  },
  // three gulps without a breath, and then he is awake
  student: {
    try(p, t, b, g, k) { if (!/hot|cold/.test(k)) return savour(p, t, b, k, g); const on = rise(t, 0.02, 0.3, 1.3, 1.55); lift(p, b, g, on, -0.01); if (p.thing) p.thing.tip = -0.85 * on; p.nod += -0.26 * on + 0.07 * S(t * 17) * on; p.crouch += 0.02 * Math.abs(S(t * 8.5)) * on; p.eyes = 'closed'; p.mouth = 'shut' },
    yes(p, t, on) { p.lift = 0.1 * Math.max(0, S(((t - 0.12) / 0.4) * Math.PI)) * (t > 0.12 && t < 0.52 ? 1 : 0); p.crouch += t < 0.12 ? 0.14 : 0; p.nod += -0.16 * on; p.eyes = 'open'; p.mouth = on > 0.3 ? 'open' : 'shut'; p.yaw += 0.12 * S(t * 16) * rise(t, 0.55, 0.6, 1, 1.2) },
    no(p, t, on) { p.tilt += 0.24 * on; p.crouch += -0.03 * on; p.nod += 0.2 * on; p.yaw += 0.2 * S(t * 6) * on; p.eyes = 'down' },
  },
  // so close that it nearly touches her nose, first one side, then the other
  granny: {
    try(p, t, b, g, k) { if (k === 'worn') return savour(p, t, b, k, g); const on = rise(t, 0.05, 0.4, 1.25, 1.6); lift(p, b, g, on, -g.tall * 0.4 / b.k, 0.25 * S(t * 4)); p.nod += 0.1 * on; p.tilt += 0.24 * S(t * 4) * on; p.bow += 0.12 * on; p.mouth = 'shut' },
    yes(p, t, on) { p.nod += -0.2 * on; p.crouch += 0.06 * on * Math.abs(S(t * 12)); p.lean += 0.05 * S(t * 6) * on; beam(p, on) },
    no(p, t, on) { p.yaw += 0.42 * S(t * 8.5) * on; p.nod += 0.2 * on; p.lean += 0.04 * on; p.mouth = 'shut' },
  },
  // the first warm thing in eleven hours: against her cheek, whatever it is, and she comes down an inch
  nurse: {
    try(p, t, b, g) { const on = rise(t, 0.05, 0.5, 1.5, 1.7); lift(p, b, g, on, -g.tall * 0.2 / b.k, -1); p.tilt += 0.24 * on; p.crouch += 0.075 * on; p.nod += 0.08 * on; p.eyes = on > 0.4 ? 'closed' : 'down'; p.mouth = 'shut' },
    yes(p, t, on) { p.crouch += 0.075 * (1 - ease(t / 0.5)) - 0.03 * on; p.nod += -0.12 * on + 0.2 * rise(t, 0.6, 0.75, 0.85, 1.05); beam(p, on) },
    no(p, t, on) { p.crouch += 0.09 * rise(t, 0.2, 0.7, 1, 1.35); p.nod += 0.38 * on; p.yaw += 0.1 * S(t * 6) * on; p.eyes = 'closed'; p.mouth = 'shut' },
  },
  // smells it, twice, like a loaf; the arms stay low, the nose goes to it
  baker: {
    try(p, t, b, g, k) { if (k === 'worn') return savour(p, t, b, k, g); const on = rise(t, 0.05, 0.4, 1.3, 1.6), sniff = Math.max(0, S((t - 0.35) * 9)) * on; hold(p, b, g, on, 0.6); p.bow += 0.2 * on; p.nod += 0.34 * on - 0.12 * sniff; p.crouch += -0.02 * sniff; p.eyes = 'closed'; p.mouth = 'shut' },
    yes(p, t, on) { p.nod += 0.36 * Math.max(0, S(t * 7.2)) * on - 0.06; p.bow += 0.06 * Math.max(0, S(t * 7.2)) * on; beam(p, on) },
    no(p, t, on) { p.yaw += 0.42 * S(t * 6.5) * on; p.nod += 0.12 * on; p.lean += -0.03 * on; p.eyes = 'open'; p.mouth = 'shut' },
  },
  // weighs it in his hand like a fare, and then the whole of him laughs
  taxi: {
    try(p, t, b, g, k) { if (k === 'worn') return savour(p, t, b, k, g); const on = rise(t, 0.05, 0.3, 1.3, 1.6), up = Math.abs(S(t * 5.6)) * on; hold(p, b, g, on, 0.42); if (p.thing) p.thing.x = 0.9 * b.wide, p.thing.y += 0.07 * up * b.k; p.nod += 0.24 * on - 0.08 * up; p.yaw += 0.18 * on; p.crouch += 0.02 * (1 - up) * on; p.eyes = 'down'; p.mouth = 'shut' },
    yes(p, t, on) { p.bow = -0.1 * on; p.nod += -0.2 * on; p.crouch += 0.055 * on * Math.abs(S(t * 11)); p.lean += 0.06 * S(t * 5.5) * on; beam(p, on) },
    no(p, t, on) { p.yaw += 0.24 * S(t * 6) * on; p.nod += 0.26 * on; p.tilt += -0.14 * on; p.crouch += 0.04 * on; p.eyes = 'down'; p.mouth = 'shut' },
  },
  // to her heart, and a bar of something slow
  singer: {
    yes(p, t, on, b, g) { hold(p, b, g, on, 0.74); if (p.thing) p.thing.z -= 0.06 * b.k; p.lean += 0.075 * S(t * 4.7) * on; p.tilt += -0.16 * S(t * 4.7) * on; p.nod += -0.12 * on; beam(p, on) },
    no(p, _t, on) { p.yaw += 0.48 * on; p.nod += 0.16 * on; p.tilt += -0.12 * on; p.lean += -0.03 * on; p.eyes = 'closed'; p.mouth = 'shut' },
  },
  // on top of his hat, and look: no hands. Nearly
  tanuki: {
    yes(p, t, _on, b) { const up = rise(t, 0, 0.35, 1.05, 1.35), w = S(t * 10) * rise(t, 0.35, 0.45, 0.95, 1.1); p.thing = { x: 0.05 * w * b.k - b.head * 1.15 * (1 - rise(t, 0.2, 0.4, 0.98, 1.15)), y: b.top - 0.21 * b.k, z: 0.2 * b.k, on: up, turn: 0, tip: 0, let: rise(t, 0.35, 0.5, 0.9, 1.05) }; p.lean += 0.06 * w; p.tail = S(t * 12); p.eyes = 'open'; p.mouth = up > 0.4 ? 'open' : 'shut' },
    no(p, t, on, b) { p.r = null; if (b.free.l) p.l = { x: -(b.head + 0.05 * b.k), y: b.neck + (b.face - b.neck) * 0.6, z: 0.14 * b.k, twist: 0.1 * S(t * 14) }; p.tilt += 0.2 * on; p.nod += 0.1 * on; p.lean += -0.03 * on; p.mouth = 'shut' },
  },
  // nobody sees a lady eat: behind the sleeve, and when it comes down she is smiling
  kitsune: {
    try(p, t, b, g, k) { if (k === 'worn') return savour(p, t, b, k, g); const on = rise(t, 0.1, 0.45, 1.25, 1.6); lift(p, b, g, on, 0.04); p.l = { x: -0.03 * b.k, y: b.neck - 0.1 * b.k, z: 0.3 * b.k * on + 0.1 }; p.yaw += -0.2 * on; p.nod += 0.1 * on; p.eyes = on > 0.5 ? 'closed' : 'down'; p.mouth = 'shut' },
    yes(p, t, on, b) { p.l = { x: -1.5 * b.wide, y: b.hip + (b.neck - b.hip) * 0.76, z: 0.1 * b.k, twist: 0.13 * S(t * 15) }; p.tilt += -0.12 * on; p.nod += 0.16 * rise(t, 0.3, 0.55, 0.8, 1.1); p.eyes = on > 0.25 ? 'closed' : null; p.mouth = 'shut' },
    no(p, _t, on) { p.yaw += 0.48 * on; p.nod += -0.16 * on; p.tilt += 0.08 * on; p.lean += -0.03 * on; p.eyes = 'open'; p.mouth = 'shut' },
  },
  // she has a bite, and the other mouth gets its share
  futakuchi: {
    yes(p, t, on, b, g) { const give = rise(t, 0, 0.35, 0.85, 1.25); lift(p, b, g, give, -0.06, 1.5); if (p.thing) p.thing.z = 0.05 * b.k; p.yaw += -0.5 * on; p.tilt += -0.08 * on; p.back = t > 0.25 && t < 1.2 ? t < 0.6 || S(t * 17) > 0 : false; p.eyes = on > 0.3 ? 'closed' : null; p.mouth = 'shut' },
    no(p, t, on) { p.nod += 0.14 * on; p.yaw += -0.34 * on; p.lean += 0.03 * on; p.back = S(t * 19) > 0 && on > 0.4; p.eyes = 'open'; p.mouth = 'shut' }, // the one in front stays polite; the other says it
  },
}
/** The rest: by what they are like. */
const hops = /^(zashiki|hitotsume|teapot|kasa)$/, bows = /^(crane|crane_wet|clerk|forgotten|inspector|noppera)$/
const rest: Own = {
  yes(p, t, on, b) {
    if (hops.test(b.id)) { const u = (t % 0.45) / 0.45; if (t < 0.9) { p.lift = 0.09 * Math.max(0, S(((u - 0.2) / 0.8) * Math.PI)); p.crouch += u < 0.2 ? 0.16 * S((u / 0.2) * Math.PI) : 0 } p.nod += -0.1 * on; beam(p, on); return }
    if (bows.test(b.id)) { p.bow = 0.36 * rise(t, 0.05, 0.4, 0.8, 1.2); p.nod += 0.16 * on; beam(p, on, false); return }
    if (b.id === 'lanternghost') { p.glow = on; p.lift = 0.08 * on; beam(p, on); return }
    p.nod += -0.15 * on; p.crouch += 0.04 * on * Math.abs(S(t * 11)); p.lean += 0.03 * S(t * 5.5) * on; beam(p, on) // the kappa too: he never bows, for the dish
  },
  no(p, t, on) { p.yaw += 0.36 * S(t * 7) * on; p.nod += 0.18 * on; p.tilt += 0.07 * on; p.eyes = on > 0.3 ? 'down' : null; p.mouth = 'shut' },
}

/** Something to eat or drink: with this one can sit down for a while. */
export const edible = (name: string) => /^(hot|bowl|bite|warm|cold)$/.test(kindOf(name))
/** One more sip or bite, sitting down with it. `dream`: with the eyes shut. */
export function again(name: string, g: Thing, dream: boolean): Act {
  const k = kindOf(name), as: Kind = k === 'cold' ? 'hot' : k === 'warm' ? (/bento/.test(name) ? 'bowl' : 'bite') : k
  return { d: dream ? 3 : 2.3, key: 1.5, near: true, holding: true, auto: true, f(p, t, b) { savour(p, dream && t > 1.35 ? 1.1 + (t - 1.35) * 0.3 : t * 0.8, b, as, g); if (!dream && p.eyes === 'closed') p.eyes = 'down'; else if (dream && t > 0.7) p.eyes = 'closed' } }
}

/** The whole score. `g`: the size of the thing in their hands, null when there is none to be seen. */
export function taste(id: string, name: string, good: boolean, g: Thing | null): Act {
  const k: Kind = !g ? (good && name ? 'worn' : 'none') : kindOf(name), size = g ?? { wide: 0.08, tall: 0.1 }, o = own[id] ?? rest
  return {
    d: good && k === 'none' ? 1.45 : good ? END : BACK, key: 1.75, still: good && k === 'none' ? () => 0.6 : still, near: true, holding: true, auto: true,
    f(p, t, b) {
      if (good && k === 'none') { o.yes(p, t, rise(t, 0, 0.25, 1, 1.35), b, size); p.thing = null; return }
      // taking it: the hands and the eyes go to it, before anything else
      const take = rise(t, 0, 0.3, 0.7, 1.05); p.nod += 0.3 * take; p.bow += (b.id === 'kappa' ? 0 : 0.1) * take; if (t < TOOK) { p.eyes = 'down'; p.mouth = 'shut' }
      if (good) {
        const u = t - TOOK; if (u > 0 && u < TRIED - TOOK) (o.try ?? ((p, t, b, g, k) => savour(p, t, b, k, g)))(p, u, b, size, k)
        const v = t - TRIED; if (v > 0) o.yes(p, v, rise(v, 0, 0.25, 1, 1.35), b, size)
        if (k === 'worn') p.thing = null
        return
      }
      // the wrong thing: a second look, what they think of it, and it goes back to you with both hands
      const look = rise(t, 0.75, 1, 1.3, 1.6), v = t - 1.35; p.nod += 0.12 * look; p.tilt += 0.13 * look; if (t >= TOOK && v < 0) { p.eyes = 'down'; p.mouth = 'shut' }
      const give = rise(t, 1.55, 2.05, 2.75, BACK), hands = rise(t, 0.02, 0.3, 2.8, BACK)
      if (v > 0) o.no(p, v, rise(v, 0, 0.3, 1.1, 1.5), b)
      if (!g && hands > 0.02) for (const s of ['l', 'r'] as const) if (b.free[s] && !p[s]) p[s] = at(b, s, 0.45, 0.45 + 0.1 * take, 0.2 + 0.2 * Math.max(take, give), { as: 'grip' })
      p.mouth ??= 'shut'
      if (g) p.thing = { x: 0, y: b.hip + (b.neck - b.hip) * 0.5, z: 0.46 * b.k + g.wide * 0.5, on: give, turn: 0, tip: 0 }
    },
  }
}
