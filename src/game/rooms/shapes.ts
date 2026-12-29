// The small things in the tower that no model file has: herbs, wool, paper, lamps. Shaped here, painted like the other goods.
import * as THREE from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { vertexColor } from 'three/tsl'
import { solid } from '../props'

type Part = [geo: THREE.BufferGeometry, colour: string, /** Lighter toward the top. */ lift?: number]
/** One geometry out of painted parts. */
function paint(parts: Part[]) {
  return mergeGeometries(parts.map(([geo, colour, lift = 0.16]) => {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.getAttribute('position'), c = new THREE.Color(colour), out = new Float32Array(p.count * 3)
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
    g.computeBoundingBox(); const lo = g.boundingBox!.min.y, h = g.boundingBox!.max.y - lo || 1
    for (let i = 0; i < p.count; i++) { const k = 1 - lift / 2 + (lift * (p.getY(i) - lo)) / h + 0.04 * Math.sin(p.getX(i) * 310 + p.getZ(i) * 170); out.set([c.r * k, c.g * k, c.b * k], i * 3) }
    g.setAttribute('color', new THREE.BufferAttribute(out, 3)); return g
  }))!
}
const at = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)))
const rod = (r: number, h: number, top = r) => new THREE.CylinderGeometry(top, r, h, 8).translate(0, h / 2, 0)
const slab = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0)
/** A leaf that grows along +z from its stalk, folded along the middle, with `teeth` along the edge. */
function leaf(long: number, wide: number, teeth: number, droop: number) {
  const n = 14, pos: number[] = [], idx: number[] = []
  for (let i = 0; i <= n; i++) {
    const u = i / n, w = wide * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.07)), 0.8) * (1 + (i % 2 ? teeth : -teeth)) * 0.5, y = -droop * long * u * u, z = long * u
    pos.push(-w, y + w * 0.35, z, 0, y, z, w, y + w * 0.35, z)
    if (i < n) { const a = i * 3; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
type Herb = { stem: string; leaf: string; young: string; long: number; wide: number; teeth: number; droop: number; high: number }
const herbs: Record<string, Herb> = {
  mint: { stem: '#6d7f3e', leaf: '#4f9a5a', young: '#8cc873', long: 0.05, wide: 0.036, teeth: 0.09, droop: 0.25, high: 0.2 },
  shiso: { stem: '#6e3550', leaf: '#7c3a63', young: '#a65a86', long: 0.078, wide: 0.07, teeth: 0.16, droop: 0.45, high: 0.19 },
  yomogi: { stem: '#8a8a66', leaf: '#6f9180', young: '#a9c0a4', long: 0.075, wide: 0.04, teeth: 0.5, droop: 0.12, high: 0.22 },
}
function stalk(h: Herb, high: number, floors: number, turn: number): Part[] {
  const out: Part[] = [[rod(0.0035, high, 0.002), h.stem]]
  for (let i = 0; i < floors; i++) { const u = (i + 1) / floors, k = 1.12 - 0.5 * u; for (const s of [0, Math.PI]) out.push([at(leaf(h.long * k, h.wide * k, h.teeth, h.droop), 0, high * (0.3 + 0.7 * u), 0, -0.35 - 0.45 * u, turn + i * 1.57 + s, 0), u > 0.8 ? h.young : h.leaf]) }
  return out
}
const moved = (parts: Part[], ...m: [number, number, number, number?, number?, number?]): Part[] => parts.map(([g, c, l]) => [at(g, ...m), c, l])
function plant(h: Herb, cut: boolean): Part[] { return [0, 1, 2, 3, 4].flatMap((i) => { const a = i * 2.4, r = i ? 0.035 : 0, short = cut && i < 3; return moved(stalk(h, h.high * (short ? 0.4 : 0.82 + 0.18 * Math.sin(i * 7)), short ? 1 : 4, a), Math.sin(a) * r, 0, Math.cos(a) * r, 0.16 * Math.cos(a) * (i ? 1 : 0), 0, -0.16 * Math.sin(a) * (i ? 1 : 0)) }) }
/** Hangs head down from a peg in the wall. */
function bundle(dry: boolean): Part[] {
  const pale = (h: Herb): Herb => (dry ? { ...h, leaf: '#8f8a5e', young: '#a89c6c', stem: '#8a7448', droop: 0.7, wide: h.wide * 0.7 } : h)
  return [[at(rod(0.006, 0.07), 0, 0, -0.045, Math.PI / 2), '#7a4a30'], [rod(0.0015, 0.06).translate(0, -0.06, 0), '#c9b489'], [new THREE.TorusGeometry(0.012, 0.004, 6, 14).rotateX(Math.PI / 2).translate(0, -0.075, 0), '#b8392f'],
    ...[0, 1, 2, 3].flatMap((i) => moved(stalk(pale([herbs.mint!, herbs.yomogi!, herbs.shiso!][i % 3]!), 0.17, 4, i), 0, -0.055, 0, Math.PI + 0.14 * Math.cos(i * 1.6), 0, 0.14 * Math.sin(i * 1.6)))]
}
const lampBody = () => new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => { const u = i / 12; return new THREE.Vector2(0.055 + 0.045 * Math.sin(Math.PI * u) + (i % 2 ? 0.003 : 0), 0.2 * u) }), 22)
/** Hangs from its hook: string, cap, paper, foot. */
const lampFrame = (low: boolean): Part[] => { const l = low ? 0.42 : 0.06; return [[rod(0.002, l).translate(0, -l, 0), '#3a2a2c'], [new THREE.CylinderGeometry(0.05, 0.058, 0.016, 18).translate(0, -l - 0.008, 0), '#2e2028'], [new THREE.CylinderGeometry(0.058, 0.046, 0.016, 18).translate(0, -l - 0.224, 0), '#2e2028']] }
/** Lines of writing: short touches of the brush, no two the same. The first line is the longest. */
const paperSheet = (w: number, h: number, colour: string, ink: string, lines: number): Part[] => [[slab(w, h, 0.002), colour, 0.05], ...Array.from({ length: lines }, (_, i) => {
  const out: Part[] = [], end = w * (i % 3 === 2 ? 0.02 : 0.36), y = h * (0.8 - (i * 0.6) / Math.max(1, lines - 1)), n = 0.055 * w + 0.0028
  for (let x = -w * 0.38, k = i * 5; x < end; k++) { const r = Math.abs(Math.sin(k * 12.9898 + lines) * 43758.5) % 1, long = n * (0.5 + 0.6 * r); if (r > 0.12) { out.push([at(slab(long, 0.0016, 0.001).translate(long / 2, 0, 0), x, y + 0.0016 * r, 0.0016, 0, 0, (r - 0.5) * 0.5), ink]); if (r > 0.4) out.push([at(slab(0.0015, 0.0062, 0.001), x + long * r * 0.8, y - 0.0025, 0.0017, 0, 0, (r - 0.7) * 0.9), ink]) } x += long + n * 0.32 }
  return out
}).flat()]
/** Woven cloth folded over and over: soft layers that sag at the corners, thick at the folds, with the weft showing. `mark` colours a thread. */
function clothPile(tint: string, mark: [from: number, to: number, colour: string][]): Part[] {
  const out: Part[] = [], layers = 4, wide = 0.2, deep = 0.148, T = 0.0112, wave = (x: number, z: number, i: number) => 0.0013 * Math.sin(x * 34 + i * 2.1) + 0.0011 * Math.sin(z * 47 + i * 1.3) - 0.0045 * Math.pow(Math.abs(x) / 0.1, 5) * (i / layers) - 0.002 * Math.pow(Math.abs(z) / 0.075, 4)
  const cols: [number, number, string][] = []
  { const cuts = [-0.5, ...mark.flatMap((m) => [m[0], m[1]]), 0.5]; for (let k = 0; k + 1 < cuts.length; k++) cols.push([cuts[k]!, cuts[k + 1]!, k % 2 ? mark[(k - 1) / 2]![2] : tint]) }
  for (let i = 0; i < layers; i++) {
    const fold = i % 2 ? -1 : 1, slip = 0.0024 * Math.sin(i * 2.7), long = deep - 0.005 * i, thick = T * (1 + 0.12 * Math.sin(i * 1.9))
    for (const [a, b, colour] of cols) {
      const n = Math.max(1, Math.round((b - a) * 26)), ring = 26, pos: number[] = [], idx: number[] = []
      for (let k = 0; k <= n; k++) for (let j = 0; j < ring; j++) { // a flat loop: straight below, a fat round fold on one side, a thin edge on the other
        const u = j / ring, x = (a + ((b - a) * k) / n) * wide; let z: number, y: number
        if (u < 0.36) { z = -long / 2 + (long * u) / 0.36; y = 0 } else if (u < 0.5) { const q = ((u - 0.36) / 0.14) * Math.PI; z = long / 2 + Math.sin(q) * thick * 0.62 * (fold > 0 ? 1.15 : 0.35); y = (thick * (1 - Math.cos(q))) / 2 } else if (u < 0.86) { z = long / 2 - (long * (u - 0.5)) / 0.36; y = thick } else { const q = ((u - 0.86) / 0.14) * Math.PI; z = -long / 2 - Math.sin(q) * thick * 0.62 * (fold < 0 ? 1.15 : 0.35); y = (thick * (1 + Math.cos(q))) / 2 }
        const rib = j > 13 && j < 22 ? 0.0005 * (j % 2 ? 1 : -1) : 0
        pos.push(x + slip, i * T * 0.98 + y + rib + wave(x, z, i + y / thick) * Math.min(1, (i * T + y) / T), z + 0.0012 * Math.sin(x * 60 + i))
      }
      for (let k = 0; k < n; k++) for (let j = 0; j < ring; j++) { const p = k * ring + j, q = k * ring + ((j + 1) % ring); idx.push(p, p + ring, q, q, p + ring, q + ring) }
      for (const k of [0, n]) if (k ? b === 0.5 : a === -0.5) for (let j = 1; j < ring / 2; j++) { const o = k * ring, p = [o + j - 1, o + j, o + ring - j, o + ((ring - j + 1) % ring)] as const; if (k) idx.push(p[0], p[1], p[2], p[0], p[2], p[3]); else idx.push(p[0], p[2], p[1], p[0], p[3], p[2]) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); out.push([g, colour, 0.12])
    }
  }
  return out
}

const plain: Record<string, () => Part[]> = {
  loop: () => [[new THREE.TorusGeometry(0.05, 0.003, 6, 26).rotateX(Math.PI / 2), '#b8392f'], [at(rod(0.003, 0.06), 0.05, 0, 0, 1.2, 0.6), '#b8392f']],
  bundle: () => bundle(false), 'bundle-dry': () => bundle(true),
  sprout: () => [...stalk(herbs.mint!, 0.16, 4, 0.4), ...moved(stalk(herbs.mint!, 0.11, 3, 1.4), 0.03, 0, 0.012, 0, 0, -0.2)],
  ticket: () => paperSheet(0.07, 0.1, '#e8d7ae', '#4a3038', 4), 'ticket-done': () => [...paperSheet(0.07, 0.1, '#d9c79a', '#6a5058', 3), [at(new THREE.CylinderGeometry(0.014, 0.014, 0.002, 18), 0.014, 0.024, 0.0025, Math.PI / 2), '#b8392f'], [new THREE.SphereGeometry(0.005, 8, 6).translate(0, 0.092, 0.004), '#c99a3c']],
  pinned: () => [...paperSheet(0.12, 0.16, '#eadcb8', '#3b3550', 5), [new THREE.SphereGeometry(0.006, 8, 6).translate(0, 0.15, 0.005), '#b8392f']],
  cord: () => [[rod(0.004, 0.5), '#a33a30'], [new THREE.SphereGeometry(0.02, 12, 8).translate(0, 0.02, 0), '#8c2f2a'], [new THREE.CylinderGeometry(0.008, 0.026, 0.08, 12).translate(0, -0.03, 0), '#c0473a']],
  match: () => [[at(rod(0.0016, 0.045), -0.022, 0.002, 0, 0, 0, -Math.PI / 2), '#c9b489'], [new THREE.SphereGeometry(0.003, 6, 5).translate(0.024, 0.002, 0), '#241a20']],
}
for (const [k, h] of Object.entries(herbs)) { plain[k] = () => plant(h, false); plain[k + '-cut'] = () => plant(h, true); plain['sprig-' + k] = () => stalk(h, 0.17, 4, 0) }
/** The same, in a colour. */
const dyed: Record<string, (tint: string) => Part[]> = {
  spool: (t) => [[new THREE.CylinderGeometry(0.036, 0.04, 0.012, 18).translate(0, 0.006, 0), '#9a6238'], [new THREE.LatheGeometry(Array.from({ length: 15 }, (_, i) => new THREE.Vector2(0.034 - 0.012 * (i / 14) + (i % 2 ? 0.002 : 0), 0.012 + 0.1 * (i / 14))), 20), t], [rod(0.01, 0.135), '#b87a48']],
  // a strip of plain cloth with two lines of stitches on it, half a stitch apart
  row: (t) => [[slab(0.68, 0.003, 0.055).translate(0, 0, 0.0275), t], ...Array.from({ length: 44 }, (_, i): Part => { const line = i < 22 ? 0 : 1; return [at(new THREE.CapsuleGeometry(0.0118, 0.006, 3, 7).scale(1.12, 0.6, 1).rotateX(Math.PI / 2), -0.328 + (i % 22) * 0.0305 + line * 0.0152, 0.004, 0.0145 + line * 0.0265), t] })],
  shuttle: (t) => [[new THREE.SphereGeometry(1, 20, 10).scale(0.085, 0.014, 0.02).translate(0, 0.014, 0), '#b87a48'], [new THREE.CapsuleGeometry(0.009, 0.06, 4, 10).rotateZ(Math.PI / 2).translate(0, 0.026, 0), t]],
  // off the loom and folded twice, the light border showing at one side
  folded: (t) => clothPile(t, [[0.33, 0.35, '#c9b48e'], [0.36, 0.43, '#efe6d2']]),
  // the crane's: white, one red thread across it
  threaded: (t) => clothPile(t, [[-0.24, -0.215, '#c8372d']]),
  stripe: (t) => [[slab(0.26, 0.055, 0.008).translate(0, -0.055, 0), t], ...[-1, 1].map((s): Part => [slab(0.006, 0.055, 0.01).translate(s * 0.1, -0.055, 0), '#efe6d2'])],
}
const geometries = new Map<string, THREE.BufferGeometry>()
const kept = (key: string, make: () => Part[]) => { let g = geometries.get(key); if (!g) geometries.set(key, (g = paint(make()))); return g }
const light = new THREE.MeshBasicNodeMaterial(); light.colorNode = vertexColor().rgb // paper with a flame behind it is not darkened by the room
export function shape(name: string, tint = '#efe6d2'): THREE.Object3D {
  const lamp = /^lamp(-lit|-dim)?(-low)?$/.exec(name)
  if (lamp) {
    const low = !!lamp[2], g = new THREE.Group(), y = (low ? -0.42 : -0.06) - 0.216, on = lamp[1]
    g.add(solid(kept('frame' + (low ? 'low' : ''), () => lampFrame(low)), 0.0012))
    const c = new THREE.Color(on ? tint : '#b9a88c'); if (on === '-dim') c.multiplyScalar(0.6)
    const body = kept('paper' + (on ?? '') + tint, () => [[lampBody(), '#' + c.getHexString(), on ? -0.35 : 0.2]]), m = on ? new THREE.Mesh(body, light) : solid(body, 0.0012); m.position.y = y; g.add(m); return g
  }
  if (plain[name]) return solid(kept(name, plain[name]!), 0.0009)
  if (dyed[name]) return solid(kept(name + tint, () => dyed[name]!(tint)), 0.0012)
  throw new Error('no shape called ' + name)
}
