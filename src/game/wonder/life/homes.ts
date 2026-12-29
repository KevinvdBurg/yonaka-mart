// Who lives where. Coordinates are those of src/game/places.ts and the Blender scenes (metres, y up).
// Nothing here is placed by where goods, shelves or customers are: lamps, water, grass, sky and road only.
import * as THREE from 'three/webgpu'
import type { Place } from '../../contracts'
import { LIFT, PETAL, SEED, SKITTER, SNOW, BIRD, MOTH, type Bit, type Wing } from './flutter'
import { BLINK, DUST, EMBER, ORBIT, RISE, WAVE, type Light } from './glow'
import { dice, type Dice } from './shared'

export type Time = 'eve' | 'two' | 'dawn'
export type Sky = 'dry' | 'wind' | 'light' | 'heavy' | 'snow'
export type Cast = { lights: Light[]; wings: Wing[]; bits: Bit[]; water: Light[] } // water: lights that also lie on the stream

type V3 = [number, number, number]
const rgb = (hex: string, k = 1): V3 => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k] }
const FIREFLY = rgb('#d6f56a', 1.25), DUSTY = rgb('#ffbe6e', 1.1), GOLD = rgb('#ffc65e', 1.15), JADE = rgb('#9ff0d4', 1.05), AMBER = rgb('#ffb04a', 1.2), MIST = rgb('#ffe2a8')
const LEAVES = ['#b4542a', '#c78f32', '#8a5a2c', '#a8782e'].map((h) => rgb(h))
const PETALS = ['#f4c6bd', '#f8ded0', '#e9aeb0'].map((h) => rgb(h))

const scatter = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i))

/** Specks that only show where a lamp catches them: brightest at the heart of the light. */
function dust(r: Dice, n: number, [x, y, z]: V3, [rx, ry, rz]: V3, color: V3, o: Partial<Light> = {}): Light[] {
  return scatter(n, () => {
    let a = 0, b = 0, c = 0
    do { a = r.in(-1, 1); b = r.in(-1, 1); c = r.in(-1, 1) } while (a * a + b * b + c * c > 1)
    const k = 1 - 0.75 * (a * a + b * b + c * c), size = r.in(0.004, 0.0085)
    return { at: [x + a * rx, y + b * ry, z + c * rz], mode: DUST, roam: [r.in(0.08, 0.2), r.in(0.06, 0.14), r.in(0.08, 0.2)], speed: r.in(0.12, 0.3), color: [color[0] * k, color[1] * k, color[2] * k], lit: true, core: size, halo: size * 3.2, glow: 0.22, ...o }
  })
}
const firefly = (r: Dice, at: V3, mode: number): Light => ({
  at, mode, roam: [r.in(0.25, 0.6), r.in(0.08, 0.22), r.in(0.2, 0.5)], speed: r.in(0.22, 0.45), color: FIREFLY, core: r.in(0.018, 0.025), halo: r.in(0.12, 0.17), glow: 0.28,
})
const moth = (r: Dice, at: V3, radius: number, span: number): Wing => ({ at, roam: [radius * r.in(0.8, 1.15), radius * r.in(0.25, 0.45), radius * r.in(0.8, 1.15)], speed: r.in(1.6, 2.4), span: span * r.in(0.85, 1.1), kind: MOTH })
const leaf = (r: Dice, kind: number, x: V3, z: [number, number], dir: number, rise = 1.3, y = 0): Bit => ({
  at: [r.in(x[0], x[0] + x[1]), y, r.in(...z)], kind, size: r.in(0.11, 0.17), color: LEAVES[Math.floor(r() * LEAVES.length)]!, lo: x[0], span: x[1], dir, rise,
})
const petal = (r: Dice, lo: number, span: number, z: [number, number], top: number): Bit => ({
  at: [r.in(lo, lo + span), r.in(0, top), r.in(...z)], kind: PETAL, size: r.in(0.04, 0.065), color: PETALS[Math.floor(r() * PETALS.length)]!, lo, span, dir: 1, rise: top,
})
const seedling = (r: Dice, lo: number, span: number, z: [number, number], y: (z: number) => number): Bit => {
  const at = r.in(...z)
  return { at: [r.in(lo, lo + span), y(at) + r.in(0.35, 2.1), at], kind: SEED, size: r.in(0.085, 0.14), color: rgb('#cfd8bc', 0.8), lo, span, dir: 1 }
}
const flake = (r: Dice, box: V3, follow: boolean, centre: V3 = [0, 0, 0]): Bit => ({
  at: follow ? [r.in(-20, 20), r.in(0, 40), r.in(-20, 20)] : centre, kind: SNOW, size: r.in(0.026, 0.06), color: rgb('#e4eef6', 0.95), box, follow,
})

const hillY = (z: number) => Math.max(0, (4 - z) * 0.13)

export function castOf(place: Place, time: Time, sky: Sky): Cast {
  const r = dice(place.length * 131 + place.charCodeAt(0) * 7 + place.charCodeAt(1))
  const c: Cast = { lights: [], wings: [], bits: [], water: [] }
  const snow = sky === 'snow', mild = sky === 'dry' || sky === 'light' || sky === 'wind', blown = sky === 'wind' || sky === 'light' || sky === 'heavy'
  const two = time === 'two', dawn = time === 'dawn'

  if (place === 'shop') {
    const lamps: V3[] = [[-2.3, 2.12, 1.05], [2.3, 2.12, 1.05], [0, 2.2, 2.2], [-3.2, 2.18, -0.55], [3.2, 2.18, -0.55]]
    if (dawn) c.lights.push(...dust(r, 90, [0, 1.25, 2.5], [1.25, 1.05, 1], GOLD, { speed: 0.14 }))
    else {
      for (const l of lamps) c.lights.push(...dust(r, two ? 7 : 13, l, [0.62, 0.6, 0.62], DUSTY))
      if (sky !== 'snow') c.wings.push(moth(r, [0, 2.36, 2.2], 0.38, 0.14), moth(r, [0, 2.24, 2.2], 0.52, 0.115))
    }
    // after two the dust forgets which way is down
    if (two) c.lights.push(...scatter(34, (i): Light => ({ at: [r.in(-3.6, 3.6), r.in(0.15, 0.5), r.in(-1.0, 2.8)], mode: RISE, rise: r.in(1.7, 2.3), speed: r.in(0.3, 0.6), roam: [0.14, 0.05, 0.14], color: i % 4 ? GOLD : JADE, core: r.in(0.006, 0.011), halo: r.in(0.04, 0.06), glow: 0.22 })))
  }

  if (place === 'room') {
    if (dawn) c.lights.push(...dust(r, 60, [0.45, 1.15, -1.0], [0.9, 0.75, 0.75], GOLD))
    else c.lights.push(...dust(r, two ? 30 : 34, [1.34, 0.78, -1.3], [0.55, 0.55, 0.55], DUSTY, two ? { lit: false, glow: 0.3, color: rgb('#ffc87a', 0.55) } : {}))
  }

  if (place === 'street') {
    if (!dawn && !snow) { const [x, z] = [4.8, 4.05]; c.wings.push(moth(r, [x, 4.02, z], 0.4, 0.22), moth(r, [x, 3.86, z], 0.62, 0.18)) }
    if (blown) c.bits.push(...scatter(sky === 'wind' ? 26 : 16, () => leaf(r, SKITTER, [-7, 14, 0], [3.4, 11.5], 1)))
    if (two) {
      c.lights.push(...scatter(11, (i): Light => ({
        at: [r.in(-0.5, 0.5), 4.4 + (i / 10) * 7.6 + r.in(-0.3, 0.3), -1.6], mode: ORBIT, roam: [r.in(2.8, 4.4) * (1 - (i / 10) * 0.45), r.in(0.25, 0.55), r.in(2.3, 3)],
        speed: r.in(0.16, 0.34), color: i % 3 ? JADE : AMBER, core: r.in(0.075, 0.11), halo: r.in(0.42, 0.56), glow: 0.3,
      })))
    }
    if (dawn) {
      c.bits.push(...scatter(46, () => petal(r, -7, 15, [2, 12], 4.2)))
      c.wings.push(...scatter(7, (i): Wing => ({ at: [-11 + r.in(-2.5, 2.5) + i * 0.6, 15 + r.in(-1.2, 1.2), -30 + r.in(-3, 3)], roam: [r.in(8, 11), r.in(0.5, 1.4), r.in(4, 6)], speed: 0.42 + r.in(-0.015, 0.015), span: r.in(0.8, 1.05), kind: BIRD })))
    }
  }

  if (place === 'bridge') {
    const over = (): V3 => [r() < 0.72 ? r.in(-5.6, -0.3) : r.in(1.2, 4.6), r.in(-0.14, 0.42), r.in(-1.05, 1.05)]
    const banks = (): V3 => (r() < 0.65 ? [r.in(-6, -1.3), r.in(0.12, 0.85), r.in(1.9, 6.6)] : r() < 0.5 ? [r.in(1.3, 4.8), r.in(0.15, 0.9), r.in(1.9, 6)] : [r.in(-5, 4.5), r.in(0.15, 1), r.in(-5, -2)])
    if (!dawn && mild) {
      const mode = two ? WAVE : BLINK
      c.water = scatter(26, () => firefly(r, over(), mode))
      c.lights.push(...c.water, ...scatter(26, () => firefly(r, banks(), mode)))
    }
    if (dawn) c.lights.push(...scatter(80, (): Light => {
      const s = r.in(0.006, 0.014)
      return { at: [r.in(-6, 5), r.in(-0.1, 1.1), r.in(-2.2, 2.6)], mode: DUST, roam: [0.35, 0.12, 0.2], speed: r.in(0.1, 0.22), color: MIST, lit: true, core: s, halo: s * 3.4, glow: 0.22 }
    }))
  }

  if (place === 'hill') {
    const grass = (mode: number) => { const z = r.in(-2.2, 6.2); return firefly(r, [r.in(-3.9, 4.2), hillY(z) + r.in(0.14, 0.85), z], mode) }
    if (!dawn && mild) c.lights.push(...scatter(two ? 12 : 34, () => grass(BLINK)))
    if (mild && !two) c.bits.push(...scatter(sky === 'wind' ? 40 : 24, () => seedling(r, -7, 14, [-3, 6.4], hillY)))
    if (two) c.lights.push(...scatter(30, (i): Light => {
      const z = r.in(-7.3, -5.2)
      return { at: [r.in(-2.1, 2.2), hillY(z) + r.in(-0.1, 0.5), z], mode: RISE, rise: r.in(4.2, 6.2), speed: r.in(0.55, 1), roam: [0.3, 0.12, 0.3], color: i % 3 ? AMBER : JADE, core: r.in(0.028, 0.05), halo: r.in(0.18, 0.3), glow: 0.3 }
    }))
    if (dawn) c.bits.push(...scatter(34, () => petal(r, -6, 12, [-2, 6], 3.4)))
  }

  if (place === 'stop') {
    if (!dawn && !snow) c.wings.push(moth(r, [-4.3, 2.55, 0.2], 0.34, 0.18), moth(r, [-4.3, 2.72, 0.2], 0.52, 0.15), moth(r, [-4.45, 2.1, 1.18], 0.36, 0.14))
    if (two && !snow) c.bits.push(...scatter(30, () => leaf(r, LIFT, [-4.5, 9.5, 0], [-0.4, 2.2], -1, 2)))
    else if (blown) c.bits.push(...scatter(sky === 'wind' ? 28 : 18, () => leaf(r, SKITTER, [-6.4, 12.6, 0], [-0.55, 2.3], -1)))
    if (dawn) c.lights.push(...dust(r, 110, [0.5, 1.2, 0.9], [5, 1.1, 1.7], GOLD, { speed: 0.12 }))
  }

  // mixed up, so that lower quality thins every kind alike
  for (const list of [c.lights, c.bits, c.water] as unknown[][]) for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]] }
  return c
}

/** Snow over the whole world, in street coordinates: a box of it that goes where the player goes, and more in front of the shop's and the bedroom's window. */
export function snowfall(): Bit[] {
  const r = dice(53)
  const all = [...scatter(330, () => flake(r, [14, 5.5, 14], true)), ...scatter(150, () => flake(r, [11, 4.5, 4.6], false, [0.35, 2.05, 5.4])), ...scatter(60, () => flake(r, [4, 3.6, 1.8], false, [0.35, 4.95, 3.6]))]
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j]!, all[i]!] }
  return all
}

/** Embers over the torches. The roads are copied from src/game/parade.ts, which keeps them to itself. */
const roads = {
  hill: { wide: 24, at: [[-7.2, -1.2, -5.2], [-6.2, 0.85, -4.7], [-4.6, 0.95, -3.7], [-1, 0.86, -2.2], [3, 0.8, -1.9], [7, 0.9, -2.5], [12, 1.8, -4]] },
  shop: { wide: 15, at: [[14, 0, 9.6], [5, 0, 9.2], [-5, 0, 9.2], [-14, 0, 9.6]] },
}
export function embersOf(place: 'hill' | 'shop'): Light[] {
  const r = dice(97), road = roads[place], curve = new THREE.CatmullRomCurve3(road.at.map((p) => new THREE.Vector3(...(p as V3)))), length = curve.getLength()
  const tall = road.wide * (640 / 4096), base = -0.22 * (road.wide / 24)
  return scatter(place === 'hill' ? 110 : 70, (): Light => {
    const u = r(), p = curve.getPointAt(u), core = r.in(0.012, 0.024)
    return { at: [p.x + r.in(-0.3, 0.3), p.y + base + tall * r.in(0.38, 0.62), p.z + r.in(-0.1, 0.25)], mode: EMBER, along: u * length, roam: [r.in(0, 0.9), 0, 0], color: rgb('#ff8a2a', 1.5), core, halo: core * 4.5, glow: 0.24 }
  })
}
/** The stool slid back by itself: warmth lifts off the whole floor at once, never from one spot. */
export function breathOf(): Light[] {
  const r = dice(31)
  return scatter(46, (): Light => {
    const core = r.in(0.007, 0.013)
    return { at: [r.in(-3.6, 3.6), r.in(0.1, 0.7), r.in(-0.6, 2.9)], mode: EMBER, along: 0, roam: [r.in(0, 0.6), 0, 0], color: rgb('#ff9a3c', 1.3), core, halo: core * 4.5, glow: 0.22 }
  })
}
