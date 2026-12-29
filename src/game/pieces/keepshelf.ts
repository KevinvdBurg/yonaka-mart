// The board over the bench, beside the cups. Each night leaves one small thing on it, and which one depends on what this player did.
import * as THREE from 'three/webgpu'
import { hasProp, painted, prop } from '../props'
import { inkOutline } from '../../engine/ink'
import type { State } from '../story/engine'
import { clear } from './fishbowl'
import { box, down, drawn, join, line, noise, paint, paper, tube, turned, type Piece, type V3 } from './kit'
import { dim, era, move, print, scrap, shadows } from './showa'

type G = THREE.BufferGeometry
type Sort = { solid: G[]; print: G[]; glass: G[]; shade: [number, number, number, number, number, number][] }
/** In shop coordinates: the ends of the board, its upper side and its middle from the wall. */
const X0 = 1.36, X1 = 2.71, TOP = 1.5, Z = -3.262, DUSK: V3 = [0.8, 0.68, 0.64]

const SHEET: [number, number] = [384, 256]
const sheet = () => drawn(...SHEET, (x) => {
  const at = (X: number, Y: number, w: number, h: number, draw: () => void) => { x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.translate(X, Y); draw(); x.restore() }
  const word = (t: string, size: number, c: string, X: number, Y: number, step = 0) => { x.font = `400 ${size}px Brush`; x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; if (step) down(x, t, X, Y, step); else x.fillText(t, X, Y) }
  at(0, 0, 96, 128, () => { paper(x, 96, 128, '#efe3c4'); x.strokeStyle = '#3f5a8a'; x.lineWidth = 2; x.strokeRect(7, 7, 82, 114); x.beginPath(); x.moveTo(30, 7); x.lineTo(30, 121); x.stroke(); word('送り状', 17, '#3f5a8a', 19, 28, 24); word('寒い人へ', 24, '#2a1c1e', 58, 26, 25) }) // the slip: to whoever is cold, from nobody
  at(96, 0, 128, 96, () => { paper(x, 128, 96, '#f3e8cb'); word('スプーン', 25, '#2a1c1e', 62, 30); word('ごめんね', 25, '#2a1c1e', 66, 64); x.fillStyle = '#7a4a2a'; for (const [X, Y] of [[112, 82], [119, 78], [116, 88]] as const) { x.beginPath(); x.arc(X, Y, 3, 0, 7); x.fill() } })
  at(224, 0, 96, 96, () => { paper(x, 96, 96, '#f1ead6'); x.strokeStyle = '#3f6a8a'; x.lineWidth = 3; x.beginPath(); x.arc(48, 48, 38, 0, 7); x.stroke(); word('豆腐', 34, '#2f5574', 48, 50) })
  at(224, 96, 96, 128, () => { paper(x, 96, 128, '#e9d6ac'); x.fillStyle = '#5a4438'; for (let i = 0; i < 11; i++) x.fillRect(12, 16 + i * 6, 34 + 34 * noise(i), 2); for (let i = 0; i < 22; i++) x.fillRect(14 + i * 3, 92, 1 + (i * 7) % 2, 22) }) // the back of a packet
  at(0, 128, 128, 96, () => { x.fillStyle = '#efe8d4'; x.fillRect(0, 0, 128, 96); x.fillStyle = '#5a5866'; for (let i = 0; i < 13; i++) x.fillRect(10, 8 + i * 7, 40 + 64 * noise(i + 3), 2.4) }) // what is left to read of a fax
  at(128, 96, 96, 128, () => { paper(x, 96, 128, '#e8d6b0'); x.strokeStyle = '#3a4a3c'; x.lineWidth = 2.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(14, 96); x.quadraticCurveTo(40, 70, 46, 84); x.quadraticCurveTo(60, 104, 80, 60); x.stroke(); x.beginPath(); x.moveTo(20, 40); x.lineTo(30, 24); x.lineTo(40, 40); x.moveTo(56, 44); x.lineTo(64, 28); x.lineTo(74, 44); x.stroke(); word('北', 20, '#a8321f', 80, 22); word('×', 24, '#a8321f', 80, 58) })
  at(320, 0, 64, 96, () => { paper(x, 64, 96, '#ecd9ae'); x.fillStyle = '#e58f74'; x.beginPath(); x.arc(32, 36, 23, 0, 7); x.fill(); word('桃水', 23, '#7a2a20', 32, 78) })
})
const cut = (c: [number, number, number, number], w: number, h: number, at: V3, turn: V3 = [0, 0, 0]) => scrap(SHEET, c, w, h, at, turn)
/** A model of the game as plain painted points, so that the whole shelf is one shape. Its clear parts are left out. */
function model(name: string, k: number, at: V3, turn: V3 = [0, 0, 0]): G[] {
  if (!hasProp(name)) return []
  const m = prop(name).children[0] as THREE.Mesh, src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), g = new THREE.BufferGeometry(), c = src.attributes.color!, rgb = new Float32Array(c.count * 3)
  for (let i = 0; i < c.count; i++) rgb.set([c.getX(i), c.getY(i), c.getZ(i)], i * 3)
  for (const a of ['position', 'normal'] as const) { const from = src.attributes[a]!, to = new Float32Array(from.count * 3); for (let i = 0; i < from.count; i++) to.set([from.getX(i), from.getY(i), from.getZ(i)], i * 3); g.setAttribute(a, new THREE.BufferAttribute(to, 3)) }
  g.setAttribute('color', new THREE.BufferAttribute(rgb, 3)); m.updateMatrix(); g.applyMatrix4(m.matrix); return [move(g, at, turn, k)]
}
/** Paper folded along straight lines. */
const folded = (c: string, faces: V3[][]) => { const pos: number[] = []; for (const f of faces) for (let i = 1; i + 1 < f.length; i++) for (const q of [f[0]!, f[i]!, f[i + 1]!, f[0]!, f[i + 1]!, f[i]!]) pos.push(...q); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); return paint(g, c, 0.03) }

const saw = (s: State, id: string) => s.notes.some((n) => n.id === id)
type Keep = { night: number; make(s: State, out: Sort, x: number): void; x: number; back?: boolean }
/** Left to right as they stand, not as they came. `back`: against the wall. Everything is turned a little, as by hand. */
const KEEP: Keep[] = [
  { night: 7, x: 1.45, make: (_s, o, x) => { o.solid.push(...model('mask_paper', 0.72, [x, TOP, Z - 0.045], [-0.16, 0.12, 0])); o.shade.push([x, TOP, Z - 0.04, 0.17, 0.1, 0]) } },
  { night: 13, x: 1.592, make: (s, o, x) => { if (!saw(s, 'chip')) return; o.solid.push(...model('teacup_chipped', 0.86, [x, TOP, Z + 0.035], [0, -0.5, 0])); o.shade.push([x, TOP, Z + 0.035, 0.13, 0.13, 0]) } },
  { night: 4, x: 1.665, make: (s, o, x) => { // the paper the tofu came in
    if (!saw(s, 'futakuchi')) return
    o.solid.push(box('#e6dcc2', [0.118, 0.118, 0.003], [x, TOP + 0.0585, Z - 0.072], [-0.17, -0.05, 0.02])); o.print.push(cut([224, 0, 96, 96], 0.116, 0.116, [x, TOP + 0.0588, Z - 0.0702], [-0.17, -0.05, 0.02])) } },
  { night: 2, x: 1.755, make: (s, o, x) => { if (!saw(s, 'fax')) return; const L = 0.07, B = 0.026, H = 0.036, at: V3 = [x, TOP, Z + 0.045], turn: V3 = [0, 0.35, 0]
    const hull: V3[][] = []; for (const q of [-1, 1]) hull.push([[-0.036, 0, 0], [0.036, 0, 0], [L, H, 0], [0.028, H * 0.72, q * B], [-0.028, H * 0.72, q * B], [-L, H, 0]], [[-0.03, 0.012, 0], [0.03, 0.012, 0], [0, 0.068, q * 0.003]])
    o.solid.push(move(folded('#eee6d0', hull), at, turn)); for (const q of [-1, 1]) o.print.push(move(cut([4, 132, 100, 40], 0.05, 0.0165, [0, 0.0131, q * 0.0142], [q > 0 ? 0.62 : -0.62, q > 0 ? 0 : Math.PI, 0]), at, turn)); o.shade.push([x, TOP, Z + 0.045, 0.15, 0.06, 0.35]) } },
  { night: 10, x: 1.83, make: (s, o, x) => { // the bottle he drank from, washed, with a twig in it
    if (!saw(s, 'ura_end')) return
    const at: V3 = [x, TOP, Z - 0.035]; o.glass.push(move(new THREE.LatheGeometry([[0.001, 0.003], [0.03, 0], [0.034, 0.01], [0.034, 0.105], [0.028, 0.128], [0.015, 0.152], [0.013, 0.182], [0.016, 0.186], [0.016, 0.194]].map(([r, y]) => new THREE.Vector2(r!, y!)), 24), at).toNonIndexed())
    for (let i = -2; i < 2; i++) { const a = (i + 0.5) * 0.4; o.print.push(move(cut([320 + (i + 2) * 16, 0, 16, 96], 0.0138, 0.07, [Math.sin(a) * 0.0347, 0.058, Math.cos(a) * 0.0347], [0, a, 0]), at)) }
    if (s.facts.ura_bottle) o.solid.push(move(turned('#e08a70', [[0, 0.004], [0.029, 0.004], [0.0315, 0.012], [0.0315, 0.022], [0, 0.022]], [0, 0, 0]), at))
    const b = '#5a3c2c'; o.solid.push(move(join([line(b, [[0.004, 0.02, 0], [0.002, 0.18, 0], [0.02, 0.225, 0.004], [0.052, 0.258, 0.01]], 0.0022, 16), line(b, [[0.012, 0.212, 0.002], [-0.012, 0.236, 0.006], [-0.03, 0.262, 0.004]], 0.0016, 10), ...([[0.052, 0.259, 0.01], [0.034, 0.243, 0.008], [-0.03, 0.262, 0.004], [-0.015, 0.242, 0.007]] as V3[]).map((q, i) => paint(new THREE.IcosahedronGeometry(0.0062 + 0.0015 * noise(i), 1).scale(1, 0.85, 1).translate(...q), i % 2 ? '#e8a090' : '#f0c4b4'))]), at)); o.shade.push([x, TOP, Z - 0.035, 0.1, 0.1, 0]) } },
  { night: 6, x: 1.925, make: (_s, o, x) => { // what is left of the candle
    o.solid.push(turned('#8fa7a0', [[0, 0], [0.036, 0], [0.052, 0.009], [0.05, 0.012], [0.03, 0.006], [0, 0.006]], [x, TOP, Z + 0.03]), turned('#efe4c8', [[0, 0.005], [0.03, 0.005], [0.024, 0.012], [0.02, 0.014], [0.0185, 0.036], [0.021, 0.041], [0.012, 0.038], [0, 0.036]], [x, TOP, Z + 0.03]), line('#1f1a2b', [[x, TOP + 0.036, Z + 0.03], [x + 0.001, TOP + 0.046, Z + 0.03], [x + 0.005, TOP + 0.053, Z + 0.031]], 0.0014, 6)); o.shade.push([x, TOP, Z + 0.03, 0.13, 0.13, 0]) } },
  { night: 1, x: 2.02, make: (s, o, x) => {
    if (s.facts.tanuki === 'accept' && hasProp('leaf_umbrella')) o.solid.push(...model('leaf_umbrella', 0.42, [x - 0.01, TOP, Z - 0.045], [0.12, 0.6, 0.2]))
    else if (s.facts.tanuki === 'barter') { o.solid.push(box('#cdb88c', [0.108, 0.144, 0.002], [x, TOP + 0.071, Z - 0.066], [-0.2, 0.06, -0.03])); o.print.push(cut([128, 96, 96, 128], 0.107, 0.143, [x, TOP + 0.0712, Z - 0.0647], [-0.2, 0.06, -0.03])) }
    else { // the one coin, on the leaf he kept it in
      o.solid.push(...model('leaf', 0.5, [x, TOP, Z + 0.01], [0, 0.9, 0]), ...model('coin', 0.62, [x - 0.004, TOP + 0.011, Z + 0.012], [0.12, 0.3, 0])) }
    o.shade.push([x, TOP, Z - 0.03, 0.12, 0.09, 0]) } },
  { night: 9, x: 2.135, make: (s, o, x) => { if (!saw(s, 'facing')) return; const at: V3 = [x, TOP, Z - 0.035], turn: V3 = [0, 0.14, 0]; o.solid.push(move(box('#b9553c', [0.084, 0.128, 0.044], [0, 0.064, 0]), at, turn), move(box('#e9d6ac', [0.0845, 0.008, 0.0445], [0, 0.122, 0]), at, turn)); o.print.push(move(cut([224, 96, 96, 128], 0.08, 0.116, [0, 0.06, 0.0224]), at, turn)); o.shade.push([x, TOP, Z - 0.035, 0.13, 0.08, 0.14]) } },
  { night: 3, x: 2.215, make: (s, o, x) => { if (!saw(s, 'urashima')) return // the cap of the Peach Water, and the string he had it on
    o.solid.push(turned('#d98a72', [[0, 0], [0.019, 0], [0.0205, 0.004], [0.0165, 0.012], [0, 0.0125]], [x, TOP, Z + 0.062], [0, 0, 0]), turned('#f3e3c3', [[0, 0.0122], [0.009, 0.0126], [0, 0.0132]], [x, TOP, Z + 0.062]), ...Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return box('#c0705a', [0.003, 0.005, 0.003], [x + Math.cos(a) * 0.0195, TOP + 0.0035, Z + 0.062 + Math.sin(a) * 0.0195], [0, -a, 0]) })); o.shade.push([x, TOP, Z + 0.062, 0.06, 0.06, 0]) } },
  { night: 12, x: 2.285, make: (s, o, x) => { if (!saw(s, 'why')) return; o.solid.push(...model('name_plate', 0.74, [x, TOP, Z + 0.02], [0, -0.16, 0])); o.shade.push([x, TOP, Z + 0.02, 0.17, 0.07, -0.16]) } },
  { night: 8, x: 2.385, make: (s, o, x) => { if (!saw(s, 'slip')) return; o.solid.push(box('#d9caa4', [0.107, 0.142, 0.002], [x, TOP + 0.07, Z - 0.066], [-0.2, 0.05, 0.03])); o.print.push(cut([0, 0, 96, 128], 0.106, 0.141, [x, TOP + 0.0702, Z - 0.0647], [-0.2, 0.05, 0.03])) } },
  { night: 11, x: 2.505, make: (s, o, x) => { if (!saw(s, 'fetch') && !saw(s, 'need')) return; const nut = (dx: number, dz: number, r: number) => o.solid.push(turned('#9a6231', [[0, 0], [0.0075, 0.004], [0.009, 0.012], [0.006, 0.02], [0, 0.023]], [x + dx, TOP + 0.0085, Z + dz], [1.5, r, 0]), turned('#5f4229', [[0, -0.001], [0.01, 0], [0.0105, 0.004], [0.006, 0.009], [0, 0.01]], [x + dx, TOP + 0.0085, Z + dz], [-1.6, 0, -r]))
    o.solid.push(box('#dccfa8', [0.124, 0.093, 0.002], [x, TOP + 0.046, Z - 0.05], [-0.22, -0.08, -0.02])); o.print.push(cut([96, 0, 128, 96], 0.123, 0.092, [x, TOP + 0.0462, Z - 0.0487], [-0.22, -0.08, -0.02])); nut(-0.03, 0.045, 0.4); nut(0.004, 0.055, 2.2); nut(0.03, 0.036, 4.1); o.shade.push([x, TOP, Z + 0.045, 0.11, 0.06, 0]) } },
  { night: 5, x: 2.64, make: (s, o, x) => { if (!saw(s, 'status') && !saw(s, 'timetable')) return // she left her stamp behind; it said "does not exist"
    o.solid.push(...model('stamp', 0.7, [x, TOP + 0.016, Z + 0.005], [0, 0.4, 0]), box('#2f3f5c', [0.088, 0.014, 0.066], [x, TOP + 0.007, Z + 0.005], [0, 0.18, 0]), box('#8a2a24', [0.074, 0.003, 0.052], [x, TOP + 0.0145, Z + 0.005], [0, 0.18, 0])); o.shade.push([x, TOP, Z + 0.005, 0.13, 0.1, 0.18]) } },
]

export function keepShelf(): Piece {
  const object = new THREE.Group(), things = new THREE.Group(), W = '#b98254', long = X1 - X0, mid = (X0 + X1) / 2, plank = new THREE.BoxGeometry(long, 0.03, 0.2, 24, 2, 4), p = plank.attributes.position!
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.0018 * Math.sin(p.getX(i) * 9) * (p.getY(i) < 0 ? 1 : 0)) // its upper side stays level
  const board = [paint(plank.translate(mid, TOP - 0.015, -3.272), W, 0.05), box('#a06c43', [long - 0.04, 0.03, 0.014], [mid, TOP - 0.045, -3.366])]
  for (const x of [X0 + 0.2, X1 - 0.2]) board.push(line('#2f2a30', [[x, TOP - 0.032, -3.19], [x, TOP - 0.05, -3.24], [x, TOP - 0.13, -3.345], [x, TOP - 0.165, -3.368]], 0.0075, 12), tube('#2f2a30', 0.0075, 0.13, [x, TOP - 0.1, -3.366]))
  const paintOf = painted(false), solid = (g: G, w: number) => { const o = new THREE.Mesh(g, paintOf); inkOutline(o, w); return o }
  object.add(solid(dim(join(board), DUSK), 0.0022), things)
  const pm = print(sheet()), gm = clear('#cfe6dc', '#f6fffa', 0.08, 0.66); let made = ''
  function lay(s: State) {
    const o: Sort = { solid: [], print: [], glass: [], shade: [] }
    for (const k of KEEP) if (s.night > k.night) k.make(s, o, k.x)
    things.traverse((x) => (x as THREE.Mesh).geometry?.dispose()); things.clear()
    if (o.solid.length) things.add(solid(dim(join(o.solid), DUSK), 0.0011))
    if (o.print.length) things.add(new THREE.Mesh(dim(join(o.print), DUSK), pm))
    if (o.shade.length) things.add(shadows(o.shade))
    if (o.glass.length) { for (const g of o.glass) g.deleteAttribute('uv'); const g = new THREE.Mesh(join(o.glass), gm); g.renderOrder = 3; things.add(g) }
  }
  return {
    object, look: [mid, TOP + 0.08, Z],
    mode(_n, _i, s) { const key = [s.night, s.facts.tanuki, s.facts.ura_bottle, s.notes.length].join(); if (key !== made) { made = key; lay(s) } },
    // in 1978 none of it has happened yet
    update() { object.visible = !era.old },
  }
}
