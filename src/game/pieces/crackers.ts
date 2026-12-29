// Four rice crackers out of the tin, on the night the inspector wants one "in one piece" (n05.night). hands/crackers.ts holds
// them up one at a time. Here: their shape, what is wrong with three of them, and which question of the story they answer.
import * as THREE from 'three/webgpu'
import type { Engine, Wait } from '../story/engine'
import { join, noise } from './kit'

/** Two halves under a strip of seaweed, one somebody has begun on, the whole one, and one without its corner. In the order they lie in the tin. */
export type Cracker = 'halves' | 'bitten' | 'whole' | 'corner'
export const CRACKERS: Cracker[] = ['halves', 'bitten', 'whole', 'corner']

const HINTS = ['A cracker has two sides.', 'One of them has seaweed over a crack. You can see it from the back.', 'The one with burnt spots is whole.']
const kindOf = (text: string): Cracker | 'none' | undefined => (/held together/i.test(text) ? 'halves' : /bite in it/i.test(text) ? 'bitten' : /corner gone/i.test(text) ? 'corner' : /in one piece/i.test(text) ? 'whole' : /put them back/i.test(text) ? 'none' : undefined)
/** The answer that belongs to each cracker, and to putting them back. null when the story asks something else. */
export function crackersAsked(w: Wait): Map<Cracker | 'none', number> | null {
  if (w.k !== 'ask' || w.who !== 'inspector') return null
  const out = new Map<Cracker | 'none', number>()
  for (const o of w.opts) { const k = kindOf(o.text); if (!k) return null; out.set(k, o.i) }
  return out.has('none') ? out : null
}
/** The same story, for the scroll: this question is answered with the hands. */
export function crackerWait(e: Engine): Engine {
  const w = e.wait; if (w.k !== 'ask' || !crackersAsked(w)) return e
  const wait: Wait = { k: 'want', who: w.who, text: w.text, hints: HINTS }
  return Object.create(e, { wait: { value: wait } }) as Engine
}

// ---- the shape ---------------------------------------------------------------------------------------------------
/** Half as wide as it is, and half as thick. */
export const WIDE = 0.136, THICK = 0.0135
const soft = THREE.MathUtils.smoothstep, bump = (d: number, r: number) => Math.exp(-((d / r) ** 2))
/** A square with round corners. */
const outline = (a: number) => WIDE / (Math.abs(Math.cos(a)) ** 4.2 + Math.abs(Math.sin(a)) ** 4.2) ** (1 / 4.2)
/** Where the crack runs, from top to bottom. */
const crack = (y: number) => 0.006 + 0.011 * Math.sin(y * 34) + 0.0055 * Math.abs(((y * 38 + 9) % 1) - 0.5)
/** Three teeth wide, out of the left side. */
const TEETH = [[-0.132, 0.071, 0.031], [-0.116, 0.036, 0.034], [-0.133, 0, 0.031]] as const
/** What is no longer there. */
const missing = (kind: Cracker, x: number, y: number) =>
  kind === 'bitten' ? TEETH.some(([X, Y, r]) => Math.hypot(x - X, y - Y) < r)
  : kind === 'corner' ? x + y > 0.143 + 0.006 * Math.sin((x - y) * 95) + 0.003 * Math.sin((x - y) * 260) : false

const made = new Map<Cracker, THREE.BufferGeometry>()
export function crackerShape(kind: Cracker): THREE.BufferGeometry {
  const was = made.get(kind); if (was) return was
  const seed = CRACKERS.indexOf(kind) * 17 + 3, blisters = Array.from({ length: 13 }, (_, i) => { const a = noise(seed + i) * 6.283, r = WIDE * 0.88 * Math.sqrt(noise(seed + i + 40)); return [Math.cos(a) * r, Math.sin(a) * r, 0.009 + 0.012 * noise(seed + i + 80), i % 2 ? 1 : -1] as const })
  const burnt = kind === 'whole' ? [[-0.075, 0.066, 0.025], [0.083, -0.012, 0.02], [0.074, 0.088, 0.015]] : [[0.07, -0.05, 0.012]]
  /** How far out the surface lies, on the front (1) or the back (-1). */
  const lift = (x: number, y: number, side: number) => {
    const k = Math.min(1, Math.hypot(x, y) / outline(Math.atan2(y, x)))
    let z = THICK * Math.sqrt(Math.max(0, 1 - k ** 7)) + 0.0016 * Math.sin(x * 61 + seed) * Math.sin(y * 53 + side)
    for (const [X, Y, r, s] of blisters) if (s === side) z += 0.0052 * bump(Math.hypot(x - X, y - Y), r) * (1 - k ** 6)
    return z
  }
  const pos: number[] = [], col: number[] = [], index: number[] = [], c = new THREE.Color()
  const body = new THREE.Color('#d08a3c'), brown = new THREE.Color('#9a5523'), light = new THREE.Color('#ecb869'), rice = new THREE.Color('#fff0cb'), dark = new THREE.Color('#3b1d10')
  const M = 300, N = 46, reach = Array.from({ length: M }, (_, j) => { const a = (j / M) * 2 * Math.PI, full = outline(a); let r = 0.02; while (r < full && !missing(kind, Math.cos(a) * r, Math.sin(a) * r)) r += 0.0008; return [Math.min(r, full), r < full - 0.001] as const })
  for (const side of [1, -1]) {
    const from = pos.length / 3
    for (let i = 0; i <= N; i++) for (let j = 0; j < M; j++) {
      const a = (j / M) * 2 * Math.PI, [end, cut] = reach[j]!, r = end * (i / N) ** 0.8, x = Math.cos(a) * r, y = Math.sin(a) * r
      let z = lift(x, y, side), Y = y
      c.copy(body).lerp(light, 0.3 + 0.3 * Math.sin(x * 47 + seed) * Math.sin(y * 39 + side)).lerp(brown, 0.75 * soft(r / outline(a), 0.8, 1) * (cut ? 0 : 1)).lerp(brown, 0.22 * noise(i * 31 + j * 7 + seed))
      for (const [X, Q, R, s] of blisters) if (s === side) c.lerp(light, 0.6 * bump(Math.hypot(x - X + 0.003, y - Q - 0.003), R * 0.7))
      for (const [X, Q, R] of burnt) c.lerp(dark, 0.62 * bump(Math.hypot(x - X!, y - Q!), R!))
      if (kind === 'halves') { // one half has slipped a little
        const d = x - crack(y); if (d > 0) Y -= 0.008
        c.lerp(rice, 0.9 * (1 - soft(Math.abs(d), 0.004, 0.0085))).lerp(dark, 1 - soft(Math.abs(d), 0.0022, 0.0044)); z -= 0.008 * (1 - soft(Math.abs(d), 0.001, 0.005))
      }
      if (cut) c.lerp(rice, soft(i / N, 0.93, 0.98)) // where it broke one sees the rice
      pos.push(x, Y, side * z); col.push(c.r, c.g, c.b)
      if (i < N) { const p = from + i * M + j, q = from + i * M + ((j + 1) % M); if (side > 0) index.push(p, p + M, q, q, p + M, q + M); else index.push(p, q, p + M, q, q + M, p + M) }
    }
  }
  // the edge between the two faces, with corners of its own where it broke
  const ring = (N + 1) * M, first = pos.length / 3
  for (const at of [N * M, ring + N * M]) for (let j = 0; j < M; j++) { const p = at + j, broke = reach[j]![1]; pos.push(...pos.slice(p * 3, p * 3 + 3)); c.copy(broke ? rice : brown); col.push(c.r, c.g, c.b) }
  for (let j = 0; j < M; j++) { const p = first + j, q = first + ((j + 1) % M); index.push(p, p + M, q, q, p + M, q + M) }
  const whole = new THREE.BufferGeometry(); whole.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); whole.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); whole.setIndex(index); whole.computeVertexNormals()
  const g = join([whole.toNonIndexed(), seaweed(lift).toNonIndexed()]); whole.dispose(); made.set(kind, g); return g
}
/** A strip down the front, round the bottom and a little way up the back. */
function seaweed(lift: (x: number, y: number, side: number) => number) {
  const pos: number[] = [], col: number[] = [], index: number[] = [], a = new THREE.Color('#1d2b22'), b = new THREE.Color('#40543a'), c = new THREE.Color(), W = 14, rows: [number, number][] = []
  for (let y = 0.112; y > -WIDE; y -= 0.006) rows.push([y, 1]); rows.push([-WIDE - 0.002, 0]); for (let y = -WIDE + 0.002; y < -0.082; y += 0.006) rows.push([y, -1])
  rows.forEach(([y, side], i) => { for (let j = 0; j <= W; j++) {
    const x = (j / W - 0.5) * 0.092 + 0.0016 * Math.sin(i * 1.7), z = side ? side * (lift(x, Math.max(-WIDE + 0.001, y), side) + 0.0024) : 0
    pos.push(x, y + (i === 0 ? 0.002 * Math.sin(j * 2.1) : 0), z); c.copy(a).lerp(b, 0.55 * noise(i * 13 + j * 5)); col.push(c.r, c.g, c.b)
    if (i + 1 < rows.length && j < W) { const p = i * (W + 1) + j; index.push(p, p + W + 1, p + 1, p + 1, p + W + 1, p + W + 2) }
  } })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); g.setIndex(index); g.computeVertexNormals(); return g
}
