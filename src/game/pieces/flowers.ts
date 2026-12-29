// The packet of seeds of the first night, given away: pot marigolds (kinsenka) where they went. A few the night after, more every night.
import * as THREE from 'three/webgpu'
import { solid } from '../props'
import type { State } from '../story/engine'
import { box, join, line, noise, paint, turned, type Piece, type V3 } from './kit'
import { shadows } from './showa'

type G = THREE.BufferGeometry
type Spot = [x: number, y: number, z: number]
/** One plant with its foot at 0: pale green tongues, one to three heads, a bud. Lit from above by its own paint: dark at the ground. */
function plant(seed: number, tall: number): G {
  const n = (i: number) => noise(seed * 17.3 + i), g: G[] = [], leaf = (a: number, y: number, long: number, wide: number, up: number, c: string) => {
    const s = new THREE.PlaneGeometry(1, 1, 2, 4), p = s.attributes.position!, C = Math.cos(a), S = Math.sin(a)
    for (let i = 0; i < p.count; i++) { const u = p.getY(i) + 0.5, side = p.getX(i) * 2, r = 0.004 + u * long * Math.cos(up * (1 - 0.7 * u)), w = side * wide * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.86) ** 0.9); p.setXYZ(i, C * r - S * w, y + long * Math.sin(up) * u * (1.15 - 0.55 * u) + Math.abs(side) * 0.004, S * r + C * w) }
    s.computeVertexNormals(); g.push(paint(s, (_x, h) => new THREE.Color(c).multiplyScalar(0.34 + Math.min(0.5, h * 3.4))))
  }
  for (let i = 0; i < 9; i++) leaf(n(i) * 6.3, 0.004 + 0.012 * i * (tall / 0.2), 0.075 + 0.045 * n(i + 20), 0.012 + 0.004 * n(i + 30), 0.35 + 0.75 * n(i + 40), ['#6f9a5a', '#4f8050', '#84a862'][i % 3]!)
  const heads = 1 + Math.floor(n(50) * 2.6)
  for (let h = 0; h <= heads; h++) {
    const bud = h === heads, a = n(60 + h) * 6.3, out = 0.02 + 0.05 * n(70 + h), y = tall * (bud ? 0.72 : 0.82 + 0.25 * n(80 + h)), X = Math.cos(a) * out, Z = Math.sin(a) * out, r = bud ? 0.012 : 0.03 + 0.009 * n(90 + h)
    g.push(line('#6f9150', [[0, 0, 0], [X * 0.35, y * 0.55, Z * 0.35], [X, y, Z]], 0.0028, 6)); if (bud) { g.push(turned('#86a45c', [[0, -0.008], [0.01, -0.002], [0.009, 0.008], [0, 0.016]], [X, y, Z], undefined, 8), turned('#ea8a2a', [[0.005, 0.008], [0.006, 0.013], [0, 0.021]], [X, y, Z], undefined, 7)); continue }
    // three rings of narrow petals round a brown eye, the head turned a little towards the light
    const head: G[] = [turned('#7fa257', [[0, -0.008], [0.009, -0.005], [0.012, 0.001], [0, 0.002]], [0, 0, 0], undefined, 8), turned('#8a4a1c', [[0, 0.004], [r * 0.3, 0.003], [r * 0.2, 0.008], [0, 0.009]], [0, 0, 0], undefined, 9)]
    for (const [ring, count, long, up, c] of [[0, 13, 1, 0.12, '#ee7a1a'], [1, 11, 0.8, 0.42, '#f6952a'], [2, 8, 0.56, 0.85, '#fbb445']] as const) for (let k = 0; k < count; k++) {
      const b = (k / count) * Math.PI * 2 + ring * 0.23 + 0.12 * n(k + ring * 13), L = r * long * (0.92 + 0.16 * n(k + 7)), w = r * 0.16, C = Math.cos(b), S = Math.sin(b), pt = (u: number, s: number): V3 => { const q = L * u * Math.cos(up), v = s * w * (u > 0.9 ? 0.55 : 1); return [C * q - S * v, 0.003 + L * u * Math.sin(up) * (1.2 - 0.3 * u), S * q + C * v] }
      const q = [pt(0.18, -0.7), pt(0.18, 0.7), pt(0.72, -1), pt(0.72, 1), pt(1, -1), pt(1, 1)], f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4].flatMap((i) => q[i]!), 3)); f.computeVertexNormals(); f.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(24), 2))
      head.push(paint(f, (x, _y, z) => new THREE.Color(c).multiplyScalar(0.72 + 0.34 * Math.min(1, Math.hypot(x, z) / r))))
    }
    const tip = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.45 * Math.sin(a) + 0.2, 0, -0.45 * Math.cos(a))).setPosition(X, y, Z); g.push(join(head).applyMatrix4(tip))
  }
  return join(g)
}

/** Where they stand in the coordinates of the place, in the order in which they come up, and how many the first night has. */
type Bed = { spots: Spot[]; first: number; each: number; tall: number; with?: G[]; shade: [number, number, number, number, number, number][] }
const rand = (i: number) => noise(i * 3.7 + 2) - 0.5
const beds: Record<Who, () => Bed> = {
  /** Under the window of the hut, then round its corner. The hut stands askew. */
  yamabiko: () => { const at = (u: number, v: number): Spot => { const x = 5.1 + 0.9135 * u - 0.4067 * v, z = -0.1 + 0.4067 * u + 0.9135 * v; return [x, Math.max(0, (4 - z) * 0.13) - 0.01, z] }; return { first: 5, each: 5, tall: 0.2, spots: Array.from({ length: 34 }, (_, i) => i < 22 ? at(-0.72 + ((i * 7) % 11) * 0.06 * (i % 2 ? 1 : -1) + 0.16 * rand(i), 1.36 + 0.36 * noise(i + 5) ** 1.6) : at(-1.56 - 0.32 * noise(i) ** 1.6, 1.25 - ((i * 5) % 12) * 0.13 + 0.16 * rand(i))), shade: [] } },
  /** At the feet of the six, the smallest first. */
  statues: () => ({ first: 6, each: 6, tall: 0.15, spots: Array.from({ length: 42 }, (_, i): Spot => { const k = 5 - (i % 6), a = [-1.9, -1.1, 2.3, 0.6, -2.7, 1.5, -0.4][Math.floor(i / 6)]! + 0.5 * rand(i), r = (k === 5 ? 0.17 : 0.235) + 0.05 * noise(i + 3); return [[-1.7, -2.45, -3.2, -3.95, -4.7, -5.35][k]! + Math.cos(a) * r, 0.015, 4.2 + Math.sin(a) * r] }), shade: [] }),
  /** In a glazed pot by the door of the shop, brought by the old woman. */
  granny: () => { const [x, y, z] = POT, B = '#3f6a86', L = '#c9d2c4'; return { first: 2, each: 1, tall: 0.17, spots: Array.from({ length: 9 }, (_, i): Spot => { const a = i * 2.4, r = i ? 0.035 + 0.045 * noise(i) : 0; return [x + Math.cos(a) * r, y + 0.165, z + Math.sin(a) * r] }), shade: [[x, y, z, 0.4, 0.36, 0]],
    with: [turned(B, [[0, 0], [0.082, 0], [0.09, 0.012], [0.118, 0.13], [0.128, 0.172], [0.136, 0.178], [0.136, 0.19], [0.122, 0.19], [0.116, 0.17], [0, 0.17]], [x, y, z], undefined, 26), turned(L, [[0.1175, 0.122], [0.1205, 0.124], [0.1265, 0.152], [0.1245, 0.152]], [x, y, z], undefined, 26), turned('#3a2a22', [[0, 0.168], [0.117, 0.168], [0, 0.1735]], [x, y, z], undefined, 16), turned('#8a5a3c', [[0, -0.004], [0.13, -0.004], [0.14, 0.008], [0.132, 0.008], [0.09, 0.002], [0, 0.002]], [x, y, z], undefined, 24), ...[0.4, 2.2, 3.9].map((a) => box('#7a9a5a', [0.016, 0.004, 0.012], [x + Math.cos(a) * 0.1, y + 0.174, z + Math.sin(a) * 0.1], [0, a, 0]))] } },
}
const POT: Spot = [-0.52, 0.15, 3.12]

type Who = 'yamabiko' | 'granny' | 'statues'
/** They are there the night after the packet was given (`seeds_night`, game.ts). */
const bloom = (s: State) => (s.facts.seeds_to ? Math.max(0, s.night - Number(s.facts.seeds_night ?? s.night)) : 0)
export const flowers = (to: Who) => (): Piece => {
  const bed = beds[to](), object = new THREE.Group(), parts: G[] = [...(bed.with ?? [])], ends: number[] = []; let count = parts.reduce((n, g) => n + g.attributes.position!.count, 0)
  bed.spots.forEach((at, i) => { const g = plant(i + to.length * 40, bed.tall * (0.8 + 0.45 * noise(i + 60))).rotateY(noise(i) * 6).translate(...at); parts.push(g); ends.push((count += g.attributes.position!.count)) })
  const all = join(parts), m = solid(all, 0.0011); object.add(m); if (bed.shade.length) object.add(shadows(bed.shade))
  return { object, look: bed.spots[0]!, mode(_n, _i, s) { const d = bloom(s); object.visible = s.facts.seeds_to === to && d > 0; all.setDrawRange(0, ends[Math.min(ends.length, bed.first + bed.each * (d - 1)) - 1] ?? 0) } }
}
