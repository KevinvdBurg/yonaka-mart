// Three umbrellas with bamboo handles, on the night the kappa wants his back (n02.night). They stand by the door,
// and hands/handles.ts holds one of them close by. Here: their shape, where they stand, and which question of the story they answer.
import * as THREE from 'three/webgpu'
import type { Engine, Wait } from '../story/engine'
import { solid } from '../props'
import { join, turned, type Piece } from './kit'

/** Worn on the right, his (worn on the left, and bitten), and the one that is no umbrella. */
export type Handle = 'right' | 'left' | 'kasa'
export const KINDS: Handle[] = ['right', 'kasa', 'left']
export const HOTSPOT = 'handles'

/** What is written in the scroll, one at a time. */
const HINTS = ['He is left-handed. Turn it until the hook points at you.', 'He once had new teeth. Look for what they did.', 'The one worn on the left, with a small bite mark in it.']
const kindOf = (text: string): Handle | undefined => (/worn on the right/i.test(text) ? 'right' : /bite mark/i.test(text) ? 'left' : /looks back/i.test(text) ? 'kasa' : undefined)
/** Which handles the story still asks about, with the answer that belongs to each. null when it asks something else. */
export function handlesAsked(w: Wait): Map<Handle, number> | null {
  if (w.k !== 'ask' || w.who !== 'kappa') return null
  const out = new Map<Handle, number>()
  for (const o of w.opts) { const k = kindOf(o.text); if (!k) return null; out.set(k, o.i) }
  return out.size ? out : null
}
/** The same story, for the scroll and the reminder: this question is answered with the hands, so it is waited for like a place or a wish. */
export function asWait(e: Engine, k: 'use' | 'want'): Engine {
  const w = e.wait; if (w.k !== 'ask' || !handlesAsked(w)) return e
  const wait: Wait = k === 'want' ? { k, who: w.who, text: w.text, hints: HINTS } : { k, spot: 'umbrellas', text: 'Look at the handles', goal: w.text, hints: HINTS }
  return Object.create(e, { wait: { value: wait } }) as Engine
}

// ---- the shape ---------------------------------------------------------------------------------------------------
/** Handle coordinates: up is y, and the hook comes towards you, +z. So -x is on the left of whoever holds it.
 *  The hook is a crook of root bamboo: a short bend and a straight piece, sawn off, so one looks into the hollow. With the stump of a twig on the bend and a cord round the neck it has no smooth round top from any side. */
export const R = 0.04, TOP = 0.165, HOOK = 0.05
const BEND = 1.78, REACH = 0.072
/** The hollow the thumb has worn: from where to where, a third of the handle and more. */
const WORN = [-0.125, 0.085] as const
const clamp = (v: number) => Math.max(0, Math.min(1, v)), soft = THREE.MathUtils.smoothstep
/** Teeth: two short rows that nearly meet, a little to the front of the hollow, so that they show with the hook towards you too. [along, round] in metres from the middle of the bite. */
const TEETH = [-1, 1].flatMap((row) => [-1.5, -0.5, 0.5, 1.5].map((k) => [row * (0.026 - 0.0042 * k * k), k * 0.0128] as const))
/** The middle of the hollow lies a little to the front of the side, so that it is there to see with the hook towards you. */
const FRONT = 0.5, BITE = { y: -0.015, a: -Math.PI / 2 + FRONT }
const TINTS: Record<Handle, [body: string, node: string, light: string]> = { right: ['#a98a44', '#5f4a1f', '#cdb469'], left: ['#b9843f', '#6a421c', '#dcae63'], kasa: ['#9a6a3e', '#53301c', '#c08a52'] }
const CORDS: Record<Handle, string> = { right: '#9a2f28', left: '#2f5570', kasa: '#6a3a68' }
const NODES: Record<Handle, number[]> = { right: [-0.2, 0.12], left: [-0.165, 0.128], kasa: [-0.19, -0.1, 0.13] }
const made = new Map<string, THREE.BufferGeometry>()
export function handleShape(kind: Handle, fine: boolean): THREE.BufferGeometry {
  const key = kind + fine, was = made.get(key); if (was) return was
  // along the middle: up from below the picture, round the hook, and a little down again
  const ys: number[] = [], step = fine ? 0.0021 : 0.012
  for (let y = fine ? -0.5 : -0.34; y < TOP - 0.001; y += y > WORN[0] - 0.02 && y < WORN[1] + 0.02 ? step : step * (fine ? 3.4 : 1.5)) ys.push(y)
  const path: [y: number, z: number, ty: number, tz: number, along: number][] = ys.map((y) => [y, 0, 1, 0, y])
  const bends = fine ? 26 : 9
  for (let i = 0; i <= bends; i++) { const a = (i / bends) * BEND; path.push([TOP + HOOK * Math.sin(a), HOOK * (1 - Math.cos(a)), Math.cos(a), Math.sin(a), TOP + a * HOOK]) }
  const outs = fine ? 24 : 4; { const [y, z, ty, tz, s] = path.at(-1)!; for (let i = 1; i <= outs; i++) { const d = (i / outs) * REACH; path.push([y + ty * d, z + tz * d, ty, tz, s + d]) } }
  const end = path.at(-1)![4], M = fine ? 120 : 16, pos: number[] = [], col: number[] = [], index: number[] = [], bare: number[] = [], side = kind === 'right' ? 1 : -1
  const [body, node, light] = TINTS[kind].map((c) => new THREE.Color(c)) as [THREE.Color, THREE.Color, THREE.Color], pale = new THREE.Color('#fff3cf'), dark = new THREE.Color('#5a3417'), tooth = new THREE.Color('#3a1c0c'), c = new THREE.Color()
  path.forEach(([y, z, ty, tz, s], i) => {
    const straight = i < ys.length, u = clamp((s - WORN[0]) / (WORN[1] - WORN[0])), lengthways = straight ? Math.sin(u * Math.PI) ** 0.42 * (u > 0 && u < 1 ? 1 : 0) : 0
    let ring = 0, band = 0; for (const n of [...NODES[kind], end - 0.046]) { const d = Math.abs(s - n); ring = Math.max(ring, Math.exp(-((d / 0.0055) ** 2))); band = Math.max(band, Math.exp(-(((d - 0.011) / 0.004) ** 2))) }
    for (let j = 0; j < M; j++) {
      const a = (j / M) * 2 * Math.PI; let skin = 0, r = R * (1 + 0.075 * ring)
      c.copy(body).lerp(light, 0.35 * band + 0.22 * (0.5 + 0.5 * Math.sin(a * 9 + Math.sin(s * 40)))).lerp(node, 0.85 * ring)
      if (kind !== 'kasa') {
        const at = side * (Math.PI / 2 - FRONT), off = Math.abs(Math.atan2(Math.sin(a - at), Math.cos(a - at))), edge = 1.28 * lengthways, w = lengthways ? soft(edge - off, 0, 0.5) : 0, rim = lengthways ? Math.exp(-(((edge - off) / 0.07) ** 2)) : 0
        r -= 0.0165 * w * (0.65 + 0.35 * Math.cos(off)) - 0.0012 * rim
        skin = lengthways ? soft(edge - off, 0.02, 0.2) : 0; c.lerp(pale, skin).lerp(dark, 0.75 * rim)
        if (kind === 'left' && fine && skin > 0 && Math.abs(s - BITE.y) < 0.045) for (const [dy, dx] of TEETH) { const d = Math.hypot((s - BITE.y - dy) * 0.85, Math.atan2(Math.sin(a - BITE.a), Math.cos(a - BITE.a)) * R * 0.85 - dx), t = 1 - soft(d, 0.0042, 0.0062); r -= 0.0038 * t; c.lerp(tooth, t) }
      }
      // across: x to the right, and the other way is forward along the hook
      const X = Math.sin(a) * r, Z = Math.cos(a) * r; pos.push(X, y - Z * tz, z + Z * ty); col.push(c.r, c.g, c.b); bare.push(skin)
      if (i + 1 < path.length) { const p = i * M + j, q = i * M + ((j + 1) % M); index.push(p, q, p + M, q, q + M, p + M) }
    }
  })
  /** A round of points across the way (ty, tz) there. */
  const at = new THREE.Vector3(), way = new THREE.Vector3(), one = new THREE.Vector3(), two = new THREE.Vector3(), rim = (p: THREE.Vector3, t: THREE.Vector3, r: number, k: number, tint: THREE.Color) => {
    one.set(1, 0, 0); if (Math.abs(t.x) > 0.7) one.set(0, 0, 1); two.crossVectors(t, one).normalize(); one.crossVectors(two, t).normalize(); const n = pos.length / 3
    for (let j = 0; j < k; j++) { const a = (j / k) * 2 * Math.PI; for (const c of ['x', 'y', 'z'] as const) pos.push(p[c] + r * (one[c] * Math.cos(a) + two[c] * Math.sin(a))); col.push(tint.r, tint.g, tint.b); bare.push(0) } return n
  }
  const join2 = (p: number, q: number, k: number) => { for (let j = 0; j < k; j++) { const i = (j + 1) % k; index.push(p + j, p + i, q + j, p + i, q + i, q + j) } }
  /** Sawn straight off: pale wood round a dark hollow. */
  const sawn = (p: THREE.Vector3, t: THREE.Vector3, r: number, k: number) => {
    const wood = new THREE.Color('#e9d09a'), ringed = new THREE.Color('#b98f52'), deep = new THREE.Color('#2a170d'), in_ = p.clone().addScaledVector(t, -r * 0.9)
    join2(rim(p, t, r, k, ringed), rim(p, t, r * 0.9, k, wood), k); join2(pos.length / 3 - k, rim(p, t, r * 0.62, k, wood), k); join2(rim(p, t, r * 0.62, k, ringed), rim(in_, t, r * 0.55, k, deep), k); join2(rim(in_, t, r * 0.55, k, deep), rim(in_, t, 0.0002, k, deep), k)
  }
  /** A thin thing along these points. */
  const strand = (points: THREE.Vector3[], r: (u: number) => number, k: number, tint: THREE.Color) => { let was = -1; points.forEach((p, i) => { const t = way.copy(points[Math.min(i + 1, points.length - 1)]!).sub(points[Math.max(i - 1, 0)]!).normalize(), n = rim(p, t, r(i / (points.length - 1)), k, tint); if (was >= 0) join2(was, n, k); was = n }) }
  { const [y, z, ty, tz] = path.at(-1)!; sawn(at.set(0, y, z), new THREE.Vector3(0, ty, tz), R, M) }
  // two twigs that were cut away where the bamboo bends: one to the side, a thinner one up, so that it is a branch from behind too
  for (const [T, F, r, long] of [[[-side * 0.8, 0.58, -0.16], [-side * 0.012, HOOK * 0.62, HOOK * 0.2], 0.0155, 0.066], [[side * 0.32, 0.86, -0.36], [side * 0.008, HOOK * 0.72, HOOK * 0.22], 0.0125, 0.074]] as const) {
    const t = new THREE.Vector3(...T).normalize(), foot = new THREE.Vector3(F[0], TOP + F[1], F[2]), k = fine ? 24 : 8, up = (d: number) => foot.clone().addScaledVector(t, d)
    strand([0, 0.45, 0.52, 0.58, 1].map((u) => up(u * long)), (u) => r * [1.35, 1.06, 1.22, 1.06, 1][Math.round(u * 4)]!, k, body); sawn(up(long), t, r, k)
  }
  { // a cord round the neck, tied at the side, its two ends hanging
    const cord = new THREE.Color(CORDS[kind]), k = fine ? 10 : 5, n = fine ? 48 : 12, X = -side
    for (let q = 0; q < 3; q++) strand(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 2 * Math.PI; return new THREE.Vector3(Math.sin(a) * R * 1.09, TOP - 0.012 - q * 0.0105 + 0.002 * Math.sin(a), Math.cos(a) * R * 1.09) }), () => 0.0058, k, cord)
    const curl = (list: [number, number, number][]) => new THREE.CatmullRomCurve3(list.map(([x, y, z]) => new THREE.Vector3(X * (R + x), TOP - 0.022 + y, z))).getPoints(fine ? 26 : 7)
    strand(curl([[-0.002, 0, -0.006], [0.012, 0.003, 0], [0.004, 0, 0.012]]), () => 0.0095, k, cord)
    for (const s of [-1, 1]) { strand(curl([[0.006, 0, 0], [0.024, 0.02, s * 0.026], [0.03, -0.006, s * 0.036], [0.006, -0.002, 0]]), () => 0.0048, k, cord); strand(curl([[0.008, 0, 0], [0.02, -0.022, s * 0.012], [0.017 + s * 0.004, -0.06, s * 0.016], [0.015, -0.086 + s * 0.008, s * 0.019]]), (u) => (u > 0.86 ? 0.0085 : 0.0046), k, cord) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); g.setIndex(index); g.computeVertexNormals()
  // what is worn smooth takes the lamp from above, whichever way it is turned: one side of the hand is no darker than the other
  const N = g.attributes.normal!, v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); bare.forEach((w, i) => { if (w) { v.fromBufferAttribute(N, i).lerp(up, 0.72 * w).normalize(); N.setXYZ(i, v.x, v.y, v.z) } })
  made.set(key, g); return g
}

// ---- where they stand --------------------------------------------------------------------------------------------
const CLOTH: Record<Handle, string> = { right: '#3d5a52', left: '#6f7d3a', kasa: '#7a4060' }
/** Beside the stand, leaning on the wall by the door. */
export function umbrellaHandles(): Piece {
  const object = new THREE.Group(); object.position.set(1.25, 0, 3.2)
  KINDS.forEach((kind, i) => {
    const K = 0.42, g = new THREE.Group(), handle = handleShape(kind, false).clone().scale(K, K, K).translate(0, 0.86, 0)
    const cloth = turned(CLOTH[kind], [[0.004, 0], [0.008, 0.05], [0.03, 0.12], [0.036, 0.3], [0.03, 0.55], [0.018, 0.7], [0.012, 0.73]], [0, 0, 0], undefined, 14)
    const h = handle.toNonIndexed(); g.add(solid(join([cloth, h]), 0.0022))
    g.position.set([-0.06, 0.02, 0.1][i]!, 0.06, [-0.05, -0.09, -0.04][i]!); g.rotation.set(-0.12 - 0.03 * i, [0.5, 2.6, -0.7][i]!, [0.09, -0.02, -0.12][i]!, 'ZXY'); object.add(g)
  })
  return { object, look: [0, 0.86, -0.06] }
}
