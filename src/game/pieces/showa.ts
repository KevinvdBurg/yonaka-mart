// Night 10, from two until dawn: the counter and the bench of a small shop in the country in December 1978. What is painted into
// the model and did not exist yet is folded away while its older sister stands in its place. The abacus is still there afterwards.
import * as THREE from 'three/webgpu'
import { attribute, mx_noise_float, positionLocal, smoothstep, texture, uniform, uv, vec3, vec4 } from 'three/tsl'
import { frames, normalPlace, positionPlace } from '../../engine/frame'
import { inkOutline } from '../../engine/ink'
import { islands, painted, propTint } from '../props'
import type { State } from '../story/engine'
import { clear } from './fishbowl'
import { box, down, drawn, glow, join, line, noise, paint, round, tube, turned, type Piece, type V3 } from './kit'

/** While this is true the things of today keep out of sight (shop.ts, keepshelf.ts). */
export const era = { old: false }
type N = any
type G = THREE.BufferGeometry
/** How dark the painted room is there: the bench and the wall behind lie in the dusk of the shop, the counter under its lamps. */
const BENCH: V3 = [0.62, 0.52, 0.52], WALL: V3 = [0.8, 0.68, 0.62], TOP: V3 = [0.95, 0.86, 0.78]
export const move = (g: G, at: V3, turn: V3 = [0, 0, 0], k = 1) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, 'YXZ')), new THREE.Vector3(k, k, k)))
export const dim = (g: G, k: V3) => { const c = g.attributes.color!; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * k[0], c.getY(i) * k[1], c.getZ(i) * k[2]); return g }
/** A slab with this outline [z, y], w wide along x. */
function prism(c: string, outline: [number, number][], w: number, at: V3 = [0, 0, 0]) {
  const s = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(-z, y))), g = new THREE.ExtrudeGeometry(s, { depth: w - 0.016, bevelThickness: 0.008, bevelSize: 0.008, bevelOffset: -0.008, bevelSegments: 2 })
  return paint(g.translate(0, 0, -(w - 0.016) / 2).rotateY(Math.PI / 2).translate(...at), c)
}
/** A piece of a drawn sheet, facing +z before it is turned. `sheet` is the size of the sheet, `cut` x, y, w, h on it. */
export function scrap(sheet: [number, number], cut: [number, number, number, number], w: number, h: number, at: V3, turn: V3 = [0, 0, 0], tint: V3 = [1, 1, 1]) {
  const g = new THREE.PlaneGeometry(w, h).toNonIndexed(), u = g.attributes.uv!, c = new Float32Array(u.count * 3)
  for (let i = 0; i < u.count; i++) { u.setXY(i, (cut[0] + u.getX(i) * cut[2]) / sheet[0], 1 - (cut[1] + (1 - u.getY(i)) * cut[3]) / sheet[1]); c.set(tint, i * 3) }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return move(g, at, turn)
}
export const print = (t: THREE.Texture) => { const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = texture(t).rgb.mul(attribute('color', 'vec3') as N).mul(propTint).mul(normalPlace.y.abs().mul(0.14).add(0.86)).mul(mx_noise_float(positionPlace.mul(30)).mul(0.07).add(0.98)); return m }
/** Where a thing keeps the light of the lamps off what it stands on. [x, y, z, width, depth, turn] */
export function shadows(list: [number, number, number, number, number, number][]) {
  const g = join(list.map(([x, y, z, w, d, turn]) => move(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), [x, y + 0.0012, z], [0, turn, 0])))
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), p = (uv() as N).sub(0.5).abs().mul(2); m.colorNode = vec3(0.045, 0.02, 0.025)
  m.opacityNode = smoothstep(1, 0.45, p.x.pow(3).add(p.y.pow(3)).pow(1 / 3)).mul(0.62); const o = new THREE.Mesh(g, m); o.renderOrder = 1; return o
}

// ---- the lettering of the time, on one sheet
const SHEET: [number, number] = [896, 512]
const sheet = () => drawn(...SHEET, (x) => {
  const at = (X: number, Y: number, w: number, h: number, draw: () => void) => { x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.translate(X, Y); draw(); x.restore() }
  const word = (t: string, font: string, c: string, X: number, Y: number) => { x.font = font; x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, X, Y) }
  const tall = (t: string, font: string, c: string, X: number, Y: number, step: number) => { x.font = font; x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; down(x, t, X, Y, step) }
  /** Paper gone yellow from its edges, without the blots a small slip has no room for. */
  const paper = (w: number, h: number, tone: string) => { x.fillStyle = tone; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.7); g.addColorStop(0, '#0000'); g.addColorStop(1, '#8a4a1c44'); x.fillStyle = g; x.fillRect(0, 0, w, h) }
  ;([['大根', '四十円'], ['たまご', '四十円'], ['ちくわ', '四十円'], ['こんにゃく', '三十円'], ['もち巾着', '六十円']] as const).forEach(([name, price], i) => at(i * 84, 0, 84, 180, () => {
    paper(84, 180, ['#e9d7ad', '#efdfba', '#e6d2a6'][i % 3]); const long = name.length, size = long > 4 ? 25 : 30; tall(name, `400 ${size}px Brush`, '#2a1c1e', 54, 24, size * 0.98); tall(price, '400 21px Brush', '#a8321f', 22, 98, 23)
  }))
  at(424, 0, 270, 184, () => { // enamel on iron, knocked off where the nails are
    x.fillStyle = '#20407c'; x.fillRect(0, 0, 270, 184); x.strokeStyle = '#efe8d2'; x.lineWidth = 6; x.strokeRect(11, 11, 248, 162); word('塩', '400 118px Sign', '#f4eeda', 96, 96); tall('小売所', '400 42px Sign', '#f4eeda', 206, 48, 45)
    for (const [X, Y, r] of [[16, 16, 13], [254, 15, 10], [17, 168, 9], [253, 168, 16], [150, 181, 11], [262, 92, 7]] as const) { x.fillStyle = '#6a3016'; x.beginPath(); for (let k = 0; k < 9; k++) x.lineTo(X + Math.cos(k * 0.7) * r * (0.7 + 0.5 * noise(k + X)), Y + Math.sin(k * 0.7) * r * (0.7 + 0.5 * noise(k + Y))); x.fill(); x.fillStyle = '#24150f'; x.beginPath(); x.arc(X, Y, r * 0.42, 0, 7); x.fill(); x.fillStyle = '#7a3a1c55'; x.fillRect(X - 2, Y, 3, 18 + r) }
  })
  at(700, 0, 150, 162, () => { paper(150, 162, '#dfa93c'); word('肉まん', '400 42px Brush', '#a62a1c', 75, 48); word('五十円', '400 34px Brush', '#2a1c1e', 75, 108) })
  at(0, 184, 176, 224, () => { // one leaf for a day
    paper(176, 224, '#efe3c6'); x.fillStyle = '#7a3226'; x.fillRect(0, 0, 176, 20); word('昭和五十三年', '700 20px Maru', '#2a2230', 88, 40); word('十二月', '400 30px Sign', '#2a2230', 88, 72); word('16', '400 92px Sign', '#23518a', 88, 132); word('土曜日', '700 24px Maru', '#23518a', 88, 194)
    for (let i = 0; i < 24; i++) { x.fillStyle = i % 2 ? '#efe3c6' : '#c9b88f'; x.fillRect(i * 8, 18 + 4 * noise(i), 8, 4) } // where the days before were torn off
  })
  at(180, 184, 216, 136, () => { // the radio
    x.fillStyle = '#33292b'; x.fillRect(0, 0, 216, 136); x.fillStyle = '#c9bfa6'; x.fillRect(5, 5, 206, 126); x.fillStyle = '#3a3032'; x.fillRect(10, 46, 124, 80)
    for (let i = 0; i < 15; i++) for (let k = 0; k < 9; k++) { x.fillStyle = '#a59c86'; x.beginPath(); x.arc(17 + i * 8, 54 + k * 8, 2.3, 0, 7); x.fill() }
    x.fillStyle = '#f3d58a'; x.fillRect(12, 12, 192, 28); x.fillStyle = '#3a2620'; x.font = '700 13px Maru'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['5.4', '6', '7', '8', '10', '12', '16'].forEach((n, i) => x.fillText(n, 26 + i * 27, 22)); for (let i = 0; i < 34; i++) x.fillRect(16 + i * 5.5, 31, 1, i % 5 ? 4 : 7)
    x.fillStyle = '#c4351f'; x.fillRect(88, 12, 2.5, 28); x.fillStyle = '#5a5048'; x.beginPath(); x.arc(172, 88, 27, 0, 7); x.fill(); x.fillStyle = '#d8cfb8'; x.beginPath(); x.arc(172, 88, 22, 0, 7); x.fill(); x.strokeStyle = '#5a5048'; x.lineWidth = 3; x.beginPath(); x.moveTo(172, 88); x.lineTo(160, 72); x.stroke()
  })
  at(400, 188, 128, 128, () => { // the dial of the telephone, seen through its ten holes
    x.fillStyle = '#7d1712'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#d9d0bc'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.fillStyle = '#b9b2a2'; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill()
    for (let i = 0; i < 10; i++) { const a = -0.95 - i * 0.52, X = 64 + Math.cos(a) * 40, Y = 64 + Math.sin(a) * 40; x.fillStyle = '#f6efdc'; x.beginPath(); x.arc(X, Y, 9, 0, 7); x.fill(); x.strokeStyle = '#6a6258'; x.lineWidth = 1.5; x.stroke(); word(String((i + 1) % 10), '700 12px Maru', '#221a22', X, Y + 1) }
    x.fillStyle = '#efe6cd'; x.beginPath(); x.arc(64, 64, 22, 0, 7); x.fill(); x.fillStyle = '#5a5250'; x.fillRect(101, 86, 14, 5)
  })
  ;[['たまご', '四十円'], ['お茶', '五十円']].forEach(([a, b], i) => at(532 + i * 124, 188, 120, 84, () => { paper(120, 84, '#f0e4c4'); word(a!, '400 32px Brush', '#2a1c1e', 60, 27); word(b!, '400 26px Brush', '#a8321f', 60, 60) }))
  ;['4', '0', '円'].forEach((t, i) => at(780 + i * 38, 188, 36, 56, () => { x.fillStyle = '#f2ead4'; x.fillRect(0, 0, 36, 56); word(t, t === '円' ? '700 26px Maru' : '400 42px Sign', i === 2 ? '#a8321f' : '#1f1a22', 18, 30) }))
  for (let i = 0; i < 10; i++) at(180 + i * 32, 330, 32, 32, () => { x.fillStyle = i % 5 === 4 ? '#2c2629' : '#efe5cc'; x.fillRect(0, 0, 32, 32); word(String(i), '700 21px Maru', i % 5 === 4 ? '#f2e8d0' : '#2c2629', 16, 17) })
  at(180, 366, 96, 116, () => { paper(96, 116, '#efe3c4'); tall('あんパン', '400 27px Brush', '#a8321f', 50, 20, 26) })
  at(510, 330, 96, 64, () => { paper(96, 64, '#e9d9b2'); word('珈琲', '400 36px Brush', '#5a2a18', 48, 33) })
  at(620, 280, 120, 120, () => { paper(120, 120, '#d9775c'); word('ラムネ', '400 34px Brush', '#fbf3dc', 60, 44); word('五十円', '400 25px Brush', '#2a1c1e', 60, 86) })
  at(750, 280, 64, 64, () => { x.fillStyle = '#c9a24a'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#f2e8cc'; x.beginPath(); x.arc(32, 32, 26, 0, 7); x.fill(); x.fillStyle = '#2a2024'; for (let i = 0; i < 9; i++) { const a = 2.3 + i * 0.6; x.fillRect(31 + Math.cos(a) * 21, 31 + Math.sin(a) * 21, 3, 3) } x.strokeStyle = '#b3261c'; x.lineWidth = 3; x.beginPath(); x.moveTo(32, 32); x.lineTo(44, 17); x.stroke() })
})
const cut = (c: [number, number, number, number], w: number, h: number, at: V3, turn: V3 = [0, 0, 0], tint: V3 = [1, 1, 1]) => scrap(SHEET, c, w, h, at, turn, tint)

// ---- the things. Each is made round its own foot, with its face to +z.
/** The till: a crank, round keys, and little flags that jump up behind the glass with the price. The drawer is the one of today (drawer.ts), so it opens here as well. */
function till(prints: G[], glass: G[]) {
  const M = '#8fa08a', D = '#5f7364', B = '#c39a45', at: V3 = [1, 0.95, -1.66], turn: V3 = [0, Math.PI, 0], g: G[] = [box('#1c1519', [0.374, 0.07, 0.004], [0, 0.055, 0.2025]), box('#1f4a41', [0.43, 0.096, 0.4], [0, 0.062, 0]), box('#2a5f53', [0.375, 0.064, 0.012], [0, 0.056, 0.205]), box(B, [0.12, 0.012, 0.012], [0, 0.072, 0.215])]
  for (const X of [-0.17, 0.17]) for (const Z of [-0.16, 0.16]) g.push(tube('#2a2228', 0.016, 0.016, [X, 0.008, Z]))
  g.push(prism(M, [[0.185, 0.11], [0.185, 0.145], [0.055, 0.285], [0.05, 0.36], [-0.185, 0.36], [-0.185, 0.11]], 0.4), box(D, [0.41, 0.012, 0.39], [0, 0.112, 0]), box(B, [0.4, 0.006, 0.006], [0, 0.352, 0.053]))
  // the head with its window to both sides
  g.push(box(M, [0.3, 0.018, 0.13], [0, 0.368, -0.07]), box(M, [0.31, 0.022, 0.14], [0, 0.49, -0.07]), box(D, [0.24, 0.012, 0.09], [0, 0.506, -0.07])); for (const s of [-1, 1]) g.push(box(M, [0.028, 0.12, 0.13], [s * 0.137, 0.43, -0.07]), box(B, [0.25, 0.005, 0.005], [0, 0.378 + (s + 1) * 0.0505, -0.004]), box(B, [0.25, 0.005, 0.005], [0, 0.378 + (s + 1) * 0.0505, -0.136]))
  g.push(box('#221a20', [0.246, 0.1, 0.006], [0, 0.429, -0.07]))
  for (let i = 0; i < 3; i++) for (const s of [1, -1]) { const X = (i - 1) * 0.056 * s; g.push(box('#d8cfb6', [0.044, 0.066, 0.003], [X, 0.42, -0.07 + s * 0.014]), box('#8a7a5a', [0.007, 0.04, 0.003], [X, 0.388, -0.07 + s * 0.012])); prints.push(move(cut([780 + i * 38, 188, 36, 56], 0.042, 0.064, [X, 0.421, -0.07 + s * 0.0165], [0, s > 0 ? 0 : Math.PI, 0], TOP), at, turn)) }
  for (const s of [1, -1]) glass.push(move(move(new THREE.PlaneGeometry(0.246, 0.1), [0, 0.429, -0.07 + s * 0.06], [0, s > 0 ? 0 : Math.PI, 0]), at, turn).toNonIndexed())
  // the keys stand on the slope, each on its stalk
  const lean = Math.atan2(0.13, 0.14), n: V3 = [0, Math.sin(lean), Math.cos(lean)]
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
    const u = 0.12 + r * 0.19, X = -0.14 + c * 0.05, y = 0.145 + 0.14 * u, z = 0.185 - 0.13 * u, red = c === 5, up = 0.02 + (c === 2 && r === 1 ? -0.008 : 0)
    g.push(tube('#4a4446', 0.004, 0.024, [X, y + 0.01, z + 0.008], [0.75, 0, 0], undefined, 6), tube(red ? '#a8321f' : (r + c) % 5 === 4 ? '#2c2629' : '#e5dabd', 0.0165, 0.008, [X, y + n[1] * up, z + n[2] * up], [0.75, 0, 0], 0.0145, 14), tube(B, 0.0178, 0.004, [X, y + n[1] * (up - 0.003), z + n[2] * (up - 0.003)], [0.75, 0, 0], undefined, 14))
    if (!red) prints.push(move(cut([184 + ((r + c) % 10) * 32, 334, 24, 24], 0.0185, 0.0185, [X, y + n[1] * (up + 0.0046), z + n[2] * (up + 0.0046)], [-Math.PI / 2 + 0.75, 0, 0], TOP), at, turn))
  }
  // the crank
  g.push(tube(B, 0.026, 0.02, [0.21, 0.24, -0.06], [0, 0, Math.PI / 2]), line('#9a9688', [[0.222, 0.24, -0.06], [0.232, 0.2, 0], [0.234, 0.165, 0.06]], 0.007, 10), tube('#6d3f28', 0.013, 0.062, [0.262, 0.165, 0.06], [0, 0, Math.PI / 2], 0.016))
  // where hands have been for twenty years the paint is gone
  for (const [X, y, z, w] of [[-0.198, 0.17, 0.15, 0.02], [0.197, 0.2, 0.12, 0.02], [0.1, 0.361, 0.03, 0.05], [-0.12, 0.361, 0.035, 0.035]] as const) g.push(box('#a99a78', [w > 0.02 ? w : 0.006, 0.003, 0.02], [X, y, z]))
  return dim(move(join(g), at, turn), TOP)
}
/** Behind and under the machine of today the room was never painted: a lacquer tray lies there, and a board with hooks hangs behind it. */
function stand() {
  const T = '#7d2f22', g: G[] = [box(T, [0.5, 0.012, 0.385], [0.04, -0.007, 0.005])]; for (const s of [-1, 1]) g.push(box('#933a2a', [0.5, 0.022, 0.012], [0.04, -0.001, 0.005 + s * 0.19]), box('#933a2a', [0.012, 0.022, 0.385], [0.04 + s * 0.246, -0.001, 0.005]))
  for (let i = 0; i < 4; i++) g.push(box(['#a9764a', '#9d6b42', '#b07e50', '#a27046'][i]!, [0.1145, 0.55, 0.016], [-0.132 + i * 0.1155, 0.262, -0.168], [0, 0, 0.004 * (noise(i) - 0.5)])); for (const y of [0.06, 0.475]) g.push(box('#7d5232', [0.478, 0.03, 0.012], [0.041, y, -0.156]))
  // a strainer and a cloth on their hooks
  for (const x of [0.12, 0.215]) g.push(line('#2f2a30', [[x, 0.48, -0.15], [x, 0.465, -0.132], [x, 0.456, -0.124], [x, 0.464, -0.116]], 0.003, 8))
  g.push(line('#b9b4a6', [[0.12, 0.46, -0.122], [0.12, 0.4, -0.13], [0.12, 0.345, -0.134]], 0.0035, 8), turned('#c9bfa6', [[0.03, 0], [0.031, 0.004], [0.022, 0.02], [0, 0.027]], [0.12, 0.318, -0.142], [Math.PI / 2, 0, 0], 18), line('#8f8a7c', Array.from({ length: 13 }, (_, i): V3 => [0.12 + 0.0305 * Math.cos(i * 0.5236), 0.318 + 0.0305 * Math.sin(i * 0.5236), -0.138]), 0.0028, 30))
  const cloth = new THREE.PlaneGeometry(0.09, 0.19, 12, 8), p = cloth.attributes.position!; for (let i = 0; i < p.count; i++) { const u = 0.5 - p.getY(i) / 0.19; p.setXYZ(i, p.getX(i) * (0.25 + 0.75 * Math.sqrt(u)), p.getY(i) - (0.012 * u * Math.abs(p.getX(i))) / 0.045, 0.006 * Math.cos(p.getX(i) * 210) * (0.4 + u)) }
  cloth.computeVertexNormals(); g.push(paint(cloth.translate(0.215, 0.364, -0.13), (_x, y) => new THREE.Color((y < 0.3 && y > 0.288) || (y < 0.284 && y > 0.274) ? '#35508a' : '#e6dcc4'))); return g
}
/** Coffee in 1978: a glass siphon over its spirit lamp, a white enamel pot with a chip in it, and the beans in a tin. */
function siphon(prints: G[], glass: G[]) {
  const at: V3 = [0.76, 0.963, -3.19], X = -0.02, g: G[] = [...stand(), box('#5a3826', [0.2, 0.022, 0.15], [X, 0.011, 0]), box('#6d4630', [0.18, 0.004, 0.13], [X, 0.023, 0]), tube('#8f8a7c', 0.006, 0.36, [X - 0.075, 0.2, -0.03]), tube('#c39a45', 0.012, 0.012, [X - 0.075, 0.03, -0.03]), tube('#8f8a7c', 0.005, 0.075, [X - 0.037, 0.283, -0.015], [0, -0.4, Math.PI / 2]), turned('#8f8a7c', [[0.021, -0.012], [0.025, -0.012], [0.025, 0.012], [0.021, 0.012]], [X, 0.283, 0]), line('#4d2e20', [[X + 0.024, 0.283, 0.004], [X + 0.06, 0.276, 0.014], [X + 0.115, 0.236, 0.03]], 0.011, 10)]
  // the lamp: spirit below, a brass collar, a wick
  g.push(turned('#6f8fb0', [[0, 0.026], [0.034, 0.026], [0.037, 0.045], [0.028, 0.056], [0, 0.056]], [X, 0, 0]), turned('#c39a45', [[0.013, 0.066], [0.017, 0.068], [0.017, 0.08], [0.008, 0.083], [0, 0.083]], [X, 0, 0]), tube('#e9dcc0', 0.005, 0.012, [X, 0.087, 0]))
  // the coffee has gone up, and comes down again
  const R = 0.056, C = 0.192, low = Array.from({ length: 9 }, (_, i): [number, number] => { const a = -Math.PI / 2 + (i / 8) * 1.75; return [Math.cos(a) * (R - 0.003), C + Math.sin(a) * (R - 0.003)] }); g.push(turned('#3a1a10', [...low, [0, low[8]![1]]], [X, 0, 0], undefined, 24), turned('#4a2414', [[0, 0.31], [0.03, 0.312], [0.042, 0.33], [0.043, 0.362], [0, 0.362]], [X, 0, 0], undefined, 24), turned('#a8713e', [[0, 0.361], [0.042, 0.361], [0.036, 0.367], [0, 0.366]], [X, 0, 0], undefined, 24), tube('#e8dcc4', 0.004, 0.13, [X, 0.235, 0]))
  const ball = Array.from({ length: 16 }, (_, i) => { const a = -Math.PI / 2 + (i / 15) * 2.75; return new THREE.Vector2(Math.cos(a) * R, C + Math.sin(a) * R) })
  glass.push(move(new THREE.LatheGeometry([...ball, new THREE.Vector2(0.019, 0.262), new THREE.Vector2(0.019, 0.3)], 28), at).toNonIndexed(), move(new THREE.LatheGeometry([[0.012, 0.296], [0.032, 0.306], [0.046, 0.328], [0.047, 0.43], [0.05, 0.434]].map(([r, y]) => new THREE.Vector2(r, y)), 28), at).toNonIndexed(), move(new THREE.LatheGeometry([[0.036, 0.026], [0.04, 0.045], [0.03, 0.06], [0.016, 0.068]].map(([r, y]) => new THREE.Vector2(r, y)), 20), at).toNonIndexed())
  // the pot, its spout to the left, chipped to the iron at the foot and on the lid
  const W = '#e6e0cf', K = '#2f4f86', p: V3 = [0.185, 0, -0.03], pot = [turned(W, [[0, 0.004], [0.068, 0.004], [0.072, 0.012], [0.062, 0.1], [0.05, 0.135], [0, 0.135]], p, undefined, 26), turned(K, [[0.07, 0], [0.074, 0.004], [0.073, 0.012], [0.069, 0.012]], p, undefined, 26), turned(K, [[0.049, 0.132], [0.054, 0.134], [0.053, 0.141], [0.03, 0.15], [0.012, 0.155], [0, 0.155]], p, undefined, 26), turned('#2a2228', [[0, 0.154], [0.008, 0.156], [0.013, 0.166], [0.008, 0.175], [0, 0.176]], p), line(W, [[0.123, 0.05, -0.02], [0.095, 0.07, -0.016], [0.088, 0.115, -0.014], [0.07, 0.137, -0.01]], 0.0085, 16), line(K, [[0.236, 0.12, -0.034], [0.282, 0.122, -0.036], [0.286, 0.07, -0.036], [0.252, 0.04, -0.034]], 0.0065, 16)]
  for (const [a, y, r] of [[1.3, 0.02, 0.007], [0.9, 0.012, 0.005], [1.75, 0.095, 0.005], [2.1, 0.03, 0.004]] as const) { const R2 = 0.072 - Math.max(0, y - 0.012) * 0.114; pot.push(paint(new THREE.SphereGeometry(r, 8, 6).scale(1, 0.8, 0.25).rotateY(Math.PI / 2 - a).translate(p[0] + Math.cos(a) * R2, y, p[2] + Math.sin(a) * R2), '#3a2320')) }
  // beans, and a cup that is waiting
  g.push(...pot, turned('#7a3226', [[0, 0], [0.043, 0], [0.043, 0.11], [0, 0.11]], [-0.19, 0, -0.03]), turned('#c39a45', [[0, 0.106], [0.0455, 0.106], [0.0455, 0.124], [0, 0.127]], [-0.19, 0, -0.03]), turned('#e9e3d2', [[0, 0.003], [0.024, 0], [0.038, 0.022], [0.041, 0.05], [0.037, 0.05], [0.03, 0.012], [0, 0.01]], [0.105, 0.006, 0.105]), turned('#e9e3d2', [[0, 0], [0.034, 0], [0.058, 0.01], [0.034, 0.006], [0, 0.006]], [0.105, 0, 0.105], undefined, 24), turned(K, [[0.0408, 0.038], [0.0418, 0.039], [0.0418, 0.043], [0.0412, 0.044]], [0.105, 0.006, 0.105]), line('#e9e3d2', [[0.143, 0.046, 0.115], [0.166, 0.042, 0.122], [0.158, 0.022, 0.12], [0.137, 0.018, 0.114]], 0.0042, 10))
  for (let i = -2; i < 2; i++) { const a = (i + 0.5) * 0.36; prints.push(move(cut([510 + (i + 2) * 24, 330, 24, 64], 0.0158, 0.05, [-0.19 + Math.sin(a) * 0.0435, 0.052, -0.03 + Math.cos(a) * 0.0435], [0, a, 0], BENCH), at)) }
  return dim(move(join(g), at), BENCH)
}
/** The warming case, as wide as the oven it stands in for: the hands open the same door (hands/oven.ts). */
function cabinet(prints: G[], glass: G[]) {
  const W = '#6b3a20', L = '#8a4d2a', B = '#c39a45', at: V3 = [2, 0.95, -3.18], g: G[] = [box(W, [0.56, 0.05, 0.35], [0, 0.038, 0]), box(W, [0.56, 0.046, 0.35], [0, 0.303, 0]), box(W, [0.026, 0.23, 0.35], [-0.267, 0.17, 0]), box(W, [0.17, 0.23, 0.35], [0.195, 0.17, 0]), box('#4a2e20', [0.38, 0.23, 0.012], [-0.07, 0.17, -0.165]), box('#5e3c28', [0.36, 0.006, 0.3], [-0.075, 0.066, 0])]
  for (const X of [-0.24, 0.24]) for (const Z of [-0.13, 0.13]) g.push(tube('#3a2a22', 0.018, 0.016, [X, 0.008, Z]))
  // the door: four laths round a pane, hinges, a brass pull
  g.push(box(L, [0.4, 0.036, 0.016], [-0.075, 0.045, 0.182]), box(L, [0.4, 0.036, 0.016], [-0.075, 0.297, 0.182]), box(L, [0.036, 0.22, 0.016], [-0.257, 0.171, 0.182]), box(L, [0.036, 0.22, 0.016], [0.107, 0.171, 0.182]), box(B, [0.012, 0.07, 0.014], [0.107, 0.17, 0.198])); for (const y of [0.09, 0.25]) g.push(box(B, [0.012, 0.034, 0.02], [-0.277, y, 0.176]))
  // boards, not a pressed shell: joints on the sides and a lid that stands over
  for (const y of [0.1, 0.182, 0.262]) for (const s of [-1, 1]) g.push(box('#371d12', [0.004, 0.004, 0.34], [s * 0.2795, y, 0])); g.push(box('#7d4526', [0.584, 0.018, 0.374], [0, 0.319, 0]), box('#4a2817', [0.57, 0.02, 0.36], [0, 0.022, 0]))
  // what is warm in it, on a rack of wires
  for (let i = 0; i < 12; i++) g.push(tube('#8a8272', 0.002, 0.27, [-0.235 + i * 0.029, 0.165, 0.01], [Math.PI / 2, 0, 0], undefined, 5)); g.push(tube('#8a8272', 0.003, 0.35, [-0.075, 0.163, 0.14], [0, 0, Math.PI / 2], undefined, 5))
  for (let i = 0; i < 7; i++) { const up = i > 3, X = up ? -0.18 + (i - 4) * 0.105 : -0.205 + i * 0.087, r = 0.039 + 0.004 * noise(i); g.push(paint(new THREE.SphereGeometry(r, 16, 10, 0, 6.3, 0, 1.75).scale(1.1, 0.86, 1.05).translate(X, up ? 0.174 : 0.076, 0.07 + 0.05 * noise(i + 4)), (_x, y) => new THREE.Color(i % 3 === 1 ? '#c98f4a' : '#6e3212').lerp(new THREE.Color('#c08a50'), Math.min(1, Math.max(0, (up ? 0.187 : 0.089) - y) * 60)))) }
  g.push(tube(B, 0.03, 0.008, [0.2, 0.225, 0.178], [Math.PI / 2, 0, 0], undefined, 22), tube(B, 0.012, 0.03, [0.2, 0.118, 0.188], [Math.PI / 2, 0, 0]), box('#6d3f28', [0.052, 0.014, 0.012], [0.2, 0.118, 0.206], [0, 0, 0.35])); for (let k = 0; k < 5; k++) g.push(box('#3a251a', [0.07, 0.005, 0.004], [0.2, 0.05 + k * 0.01, 0.1755]))
  prints.push(move(cut([750, 280, 64, 64], 0.05, 0.05, [0.2, 0.225, 0.1825], [0, 0, 0], BENCH), at)); prints.push(move(cut([180, 366, 96, 116], 0.062, 0.075, [-0.19, 0.24, 0.1845], [0, 0, -0.04], BENCH), at)); glass.push(move(new THREE.PlaneGeometry(0.33, 0.216), [at[0] - 0.075, at[1] + 0.171, at[2] + 0.182]).toNonIndexed())
  return dim(move(join(g), at), BENCH)
}
function radio(prints: G[]) {
  const at: V3 = [-0.37, 0.95, -3.14], turn: V3 = [-0.1, 0.22, 0], g = [box('#5a3626', [0.25, 0.156, 0.062], [0, 0.086, 0]), box('#c9bfa6', [0.236, 0.142, 0.004], [0, 0.086, 0.031]), line('#4a2c20', [[-0.118, 0.155, 0], [-0.1, 0.19, 0], [0, 0.2, 0], [0.1, 0.19, 0], [0.118, 0.155, 0]], 0.006, 20), tube('#b9b4a6', 0.0025, 0.3, [0.16, 0.29, -0.022], [0, 0, -0.35], 0.0016, 6), tube('#b9b4a6', 0.0045, 0.05, [0.106, 0.16, -0.022], [0, 0, -0.35], undefined, 6), tube('#b9b4a6', 0.005, 0.008, [0.2125, 0.434, -0.022], [0, 0, -0.35], undefined, 8), box('#3a251c', [0.2, 0.01, 0.07], [0, 0.005, 0.004])]
  prints.push(move(cut([180, 184, 216, 136], 0.23, 0.137, [0, 0.086, 0.0335], [0, 0, 0], [0.85, 0.72, 0.66]), at, turn)); return dim(move(join(g), at, turn), BENCH)
}
/** The red telephone every shop had on its counter, on a mat somebody has crocheted. */
function telephone(prints: G[]) {
  const R = '#b3261c', D = '#8a1b15', K = '#241c22', at: V3 = [-1.92, 0.95, -1.44], turn: V3 = [0, 0.75, 0], g = [turned('#e6dcc4', [[0, 0], [0.15, 0], [0.156, 0.002], [0.15, 0.004], [0, 0.004]], [0, 0, 0], undefined, 22), prism(R, [[0.1, 0.01], [0.1, 0.04], [0.045, 0.14], [0.0, 0.158], [-0.085, 0.158], [-0.09, 0.01]], 0.2), box(D, [0.206, 0.012, 0.2], [0, 0.012, 0.004]), box('#b9b4a6', [0.05, 0.018, 0.028], [-0.066, 0.163, 0.0]), box(K, [0.024, 0.003, 0.005], [-0.066, 0.1735, 0.0])]
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.push(turned('#e6dcc4', [[0, 0], [0.017, 0], [0.018, 0.0025], [0, 0.0035]], [Math.cos(a) * 0.156, 0, Math.sin(a) * 0.156], undefined, 8)) }
  for (const s of [-1, 1]) g.push(box(D, [0.024, 0.03, 0.05], [s * 0.066, 0.172, -0.045]), paint(new THREE.SphereGeometry(0.031, 14, 10).scale(1, 0.72, 1).translate(s * 0.108, 0.196, -0.045), R), tube(D, 0.026, 0.016, [s * 0.112, 0.176, -0.045]))
  g.push(line(R, [[-0.108, 0.205, -0.045], [-0.05, 0.224, -0.045], [0.05, 0.224, -0.045], [0.108, 0.205, -0.045]], 0.0155, 18))
  const coil: V3[] = Array.from({ length: 60 }, (_, i) => { const u = i / 59; return [-0.125 - 0.04 * Math.sin(u * Math.PI) + 0.007 * Math.cos(i * 1.5), 0.17 - 0.15 * u + 0.007 * Math.sin(i * 1.5), -0.045 - 0.03 * u] }); g.push(line(K, coil, 0.003, 130))
  const lean = Math.atan2(0.055, 0.1); g.push(tube(D, 0.051, 0.008, [0, 0.0925, 0.0755], [Math.PI / 2 - lean, 0, 0], undefined, 26))
  for (let k = 0; k < 7; k++) prints.push(move(cut([400 + 64 - Math.round(61 * Math.cos((k - 3) * 0.42)), 188 + 6 + k * 16.6, Math.round(122 * Math.cos((k - 3) * 0.42)), 16.6], 0.098 * Math.cos((k - 3) * 0.42), 0.0134, [0, 0.0925 + 0.005 * Math.sin(lean) + (3 - k) * 0.0133 * Math.cos(lean), 0.0755 + 0.005 * Math.cos(lean) - (3 - k) * 0.0133 * Math.sin(lean)], [-lean, 0, 0], TOP), at, turn))
  return dim(move(join(g), at, turn), TOP)
}
/** Milk, coffee milk and fruit milk in glass, with a paper cap: the upper board of the drinks shelf. */
function milk() {
  const g: G[] = []; for (let c = 0; c < 4; c++) for (let i = 0; i < 9; i++) for (const row of [0, 1]) {
    if (!row && (i * 5 + c * 3) % 11 === 4) continue; const kind = (c + (i > 4 ? 1 : 0)) % 3, fill = ['#efe9da', '#a9774c', '#eebf6a'][kind]!, x = -4.21 - row * 0.095 + 0.006 * noise(i + c), z = 2.6 - (c + 0.5) * 0.9 - 0.33 + i * 0.0825 + 0.008 * (noise(i * 3 + c) - 0.5), n = row ? 7 : 14
    g.push(turned(fill, [[0, 0], [0.027, 0], [0.03, 0.008], [0.03, 0.088], [0.021, 0.115], [0.0195, 0.122]], [x, 1.63, z], undefined, n), turned('#d3e2da', [[0.0195, 0.121], [0.0195, 0.138], [0.0225, 0.142], [0.0225, 0.15], [0.017, 0.151]], [x, 1.63, z], undefined, n)); if (row) continue
    g.push(turned(['#4a5fa0', '#8a3a2a', '#d0663a'][kind]!, [[0, 0.1535], [0.0175, 0.153], [0.018, 0.149]], [x, 1.63, z], undefined, n), turned(['#3f5796', '#6d2f22', '#c4552e'][kind]!, [[0.0304, 0.036], [0.0308, 0.037], [0.0308, 0.066], [0.0304, 0.067]], [x, 1.63, z], undefined, n))
  }
  return dim(join(g), [0.9, 0.95, 0.86])
}
/** Slips, a sign and a calendar over the ones of today. */
function wall(prints: G[]) {
  const g: G[] = [], back = (w: number, h: number, x: number, y: number, z: number, turn = 0, c = '#d9c79c', deep = 0.008) => g.push(box(c, [w, h, deep], [x, y, z - deep / 2 - 0.0005], [0, 0, turn]))
  for (let i = 0; i < 5; i++) { const x = -1.55 + i * 0.3, t = 0.03 * (noise(i + 2) - 0.5); back(0.262, 0.53, x, 1.94, -3.323, t); prints.push(cut([i * 84, 0, 84, 180], 0.262, 0.53, [x, 1.94, -3.323], [0, 0, t], WALL)) }
  back(0.7, 0.478, 1.3, 2.05, -3.33, -0.02, '#1a3260', 0.014); prints.push(cut([424, 0, 270, 184], 0.7, 0.478, [1.3, 2.05, -3.33], [0, 0, -0.02], WALL))
  back(0.52, 0.56, 2.35, 2.08, -3.33, 0.03, '#c99434'); prints.push(cut([700, 0, 150, 162], 0.52, 0.56, [2.35, 2.08, -3.33], [0, 0, 0.03], WALL))
  back(0.4, 0.51, 3, 1.655, -3.335, 0, '#6d4630', 0.01); back(0.37, 0.47, 3, 1.645, -3.312, 0, '#e2d5b4', 0.022); prints.push(cut([0, 184, 176, 224], 0.37, 0.47, [3, 1.645, -3.312], [0, 0, 0], WALL))
  prints.push(cut([620, 280, 120, 120], 0.52, 0.52, [-4.53, 2.58, 1.35], [0, Math.PI / 2, 0.02], WALL)); g.push(box('#b9593f', [0.008, 0.52, 0.52], [-4.5345, 2.58, 1.35], [0.02, 0, 0]))
  return dim(join(g), WALL)
}
/** Two folded cards with a price on both sides. */
function tags(prints: G[]) {
  const g: G[] = []; ([[532, [-0.57, 0.95, -1.37], 0.2, TOP], [656, [2.44, 0.95, -2.995], -0.12, BENCH]] as [number, V3, number, V3][]).forEach(([u, at, turn, tint]) => { for (const s of [0, Math.PI]) { prints.push(move(cut([u, 188, 120, 84], 0.11, 0.077, [0, 0.0375, 0.0195], [-0.26, 0, 0], tint), at, [0, turn + s, 0])); g.push(dim(move(box('#d9c79c', [0.11, 0.077, 0.0015], [0, 0.0372, 0.0182], [-0.26, 0, 0]), at, [0, turn + s, 0]), tint)) } })
  return join(g)
}
/** Haru said "I'm no good at sums". It stays on the counter for good. */
function abacus() {
  const W = '#5e3524', g: G[] = [], L = 0.3, D = 0.094; for (const s of [-1, 1]) g.push(box(W, [L, 0.018, 0.009], [0, 0.011, s * (D / 2 - 0.0045)]), box(W, [0.01, 0.018, D], [s * (L / 2 - 0.005), 0.011, 0]), box('#c39a45', [0.012, 0.0195, 0.012], [s * (L / 2 - 0.005), 0.011, D / 2 - 0.005]), box('#c39a45', [0.012, 0.0195, 0.012], [s * (L / 2 - 0.005), 0.011, -D / 2 + 0.005]))
  g.push(box('#7a4a30', [L - 0.016, 0.013, 0.006], [0, 0.011, -0.016])); for (let i = 0; i < 5; i++) g.push(box('#e9dfc6', [0.002, 0.0006, 0.002], [-0.11 + i * 0.055, 0.0178, -0.016]))
  const bead = (x: number, z: number, i: number) => g.push(turned(['#c98a50', '#bb7a44', '#d29a5c'][i % 3]!, [[0.0015, -0.0042], [0.0082, -0.0004], [0.0082, 0.0004], [0.0015, 0.0042]], [x, 0.011, z], [Math.PI / 2, 0, 0], 8)), sum = [0, 0, 0, 0, 0, 0, 0, 1, 9, 7, 8, 0, 0]
  for (let c = 0; c < 13; c++) { const x = -0.132 + c * 0.022, n = sum[c]!, one = n % 5; g.push(tube('#c9a878', 0.0011, D - 0.01, [x, 0.011, 0], [Math.PI / 2, 0, 0], undefined, 5)); bead(x, n >= 5 ? -0.0238 : -0.0325, c); for (let k = 0; k < 4; k++) bead(x, k < one ? -0.0082 + k * 0.0088 : 0.0365 - (3 - k) * 0.0088, c + k) }
  return dim(join(g), TOP)
}

/** What is painted into the model at these places is folded to nothing, and comes back whole. Looked up when the piece is made, behind the game. */
function folding() {
  type Zone = { bake: string; x: number; z: number; dx: number; dz: number; low: number; high: number }
  const zones: Zone[] = [ // the bowls on their cloth stay on the case, and so does everything else that stands near
    { bake: 'wares', x: 1, z: -1.66, dx: 0.26, dz: 0.26, low: 0.95, high: 1.6 }, { bake: 'wares', x: 0.8, z: -3.19, dx: 0.26, dz: 0.24, low: 0.95, high: 1.51 }, { bake: 'wares', x: 2, z: -3.18, dx: 0.3, dz: 0.22, low: 0.95, high: 1.279 },
    { bake: 'cold', x: -4.27, z: 0.8, dx: 0.14, dz: 1.78, low: 1.627, high: 1.94 }]
  const lists: { index: THREE.BufferAttribute; tri: number[]; kept: number[] }[] = [], c = new THREE.Vector3()
  frames.shop.group.updateMatrixWorld(true); const into = frames.shop.group.matrixWorld.clone().invert()
  for (const bake of ['wares', 'cold']) {
    let model: THREE.Mesh | undefined; frames.shop.group.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.userData.bake === bake) model ??= o as THREE.Mesh }); if (!model) continue
    const m = into.clone().multiply(model.matrixWorld), gone = new Uint8Array(model.geometry.attributes.position!.count)
    for (const q of zones.filter((q) => q.bake === bake)) { const { of, boxes } = islands(model.geometry, m, q), away = boxes.map((b) => { b.getCenter(c); return b.min.y > q.low - 0.004 && b.max.y < q.high && b.min.x > q.x - q.dx && b.max.x < q.x + q.dx && b.min.z > q.z - q.dz && b.max.z < q.z + q.dz && !own(q, c) }); for (let i = 0; i < of.length; i++) if (of[i]! >= 0 && away[of[i]!]) gone[i] = 1 }
    for (const part of model.children.length ? model.children : [model]) { const index = (part as THREE.Mesh).geometry?.index as THREE.BufferAttribute | undefined; if (!index) continue; const I = index.array, tri: number[] = [], kept: number[] = []; for (let t = 0; t < index.count; t += 3) if (gone[I[t]!] && gone[I[t + 1]!] && gone[I[t + 2]!]) { tri.push(t); kept.push(I[t + 1]!, I[t + 2]!) } if (tri.length) lists.push({ index, tri, kept }) }
  }
  return (away: boolean) => { for (const { index, tri, kept } of lists) { const I = index.array; tri.forEach((t, i) => { I[t + 1] = away ? I[t]! : kept[i * 2]!; I[t + 2] = away ? I[t]! : kept[i * 2 + 1]! }); index.needsUpdate = true } }
}
/** Small things of the counter that stand within reach of the old till. */
const own = (q: { x: number; z: number }, c: THREE.Vector3) => q.x === 1 && ((c.x < 0.79 && c.z < -1.76) || (c.x > 1.24 && c.z < -1.8) || (c.x < 0.88 && c.z > -1.43))

/** Night 10, from two until dawn. */
export function showa(): Piece {
  const object = new THREE.Group(), old = new THREE.Group(), prints: G[] = [], glass: G[] = [], k = uniform(0), kept = uniform(0)
  /** They fade in over the others, whole, and go the same way: never with holes in them. While they are on their way they are drawn thin (`thin`), their depth first so that nothing shines through from inside; there, they are as solid as everything else. */
  type Coming = { full: THREE.Object3D; thin: THREE.Object3D; k: { value: number } }
  const comings: Coming[] = [], some = (k: N): N => k.greaterThan(0.002)
  const coming = (g: G, k: N & { value: number }, paint: () => THREE.MeshBasicNodeMaterial, width = 0) => {
    const full = new THREE.Mesh(g, paint()), thin = new THREE.Group(), out = new THREE.Group(); (full.material as THREE.MeshBasicNodeMaterial).maskNode = some(k); if (width) (inkOutline(full, width).material as THREE.MeshBasicNodeMaterial).maskNode = some(k)
    const first = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); first.maskNode = some(k); const depth = new THREE.Mesh(g, first); depth.renderOrder = 0.1; thin.add(depth)
    const m = paint(); m.transparent = true; if (m.outputNode) m.outputNode = vec4((m.outputNode as N).rgb, k); else m.opacityNode = k; const o = new THREE.Mesh(g, m); o.renderOrder = 0.3; thin.add(o)
    if (width) { const line = inkOutline(o, width), l = line.material as THREE.MeshBasicNodeMaterial; l.transparent = true; l.opacityNode = k; line.renderOrder = 0.2 }
    out.add(full, thin); comings.push({ full, thin, k }); return out
  }
  const things = join([till(prints, glass), siphon(prints, glass), cabinet(prints, glass), radio(prints), telephone(prints), milk(), wall(prints), tags(prints)])
  const words = sheet(), gm = clear('#dcefe6', '#f6fffa', 0.05, 0.6); gm.maskNode = some(k); if (gm.outputNode) gm.outputNode = (gm.outputNode as N).mul(vec4(1, 1, 1, k)); else gm.opacityNode = ((gm.opacityNode ?? 1) as N).mul(k)
  for (const g of glass) { g.deleteAttribute('uv') } const panes = new THREE.Mesh(join(glass), gm); panes.renderOrder = 3
  // the spirit lamp burns: the smallest light in the shop, and the only one that is new
  const flick = uniform(1), p = positionLocal as N, fire = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.13).translate(0, 0.012, 0), glow(vec3(0.45, 0.5, 1).mul(smoothstep(0.02, 0.002, p.x.abs().add(p.y.add(0.018).abs().mul(0.5)))).mul(0.9).add(vec3(1, 0.5, 0.16).mul(smoothstep(0.013, 0.002, p.x.abs().add(p.y.sub(0.006).abs().mul(0.42)))).mul(1.3)).add(vec3(1, 0.5, 0.2).mul((round() as N).pow(2.4)).mul(0.28)).mul(flick).mul(k))); fire.position.set(0.74, 1.065, -3.186); fire.renderOrder = 2
  const shade = shadows([[-0.37, 0.95, -3.135, 0.34, 0.16, 0.22], [-1.92, 0.95, -1.44, 0.4, 0.4, 0.75], [-0.57, 0.95, -1.37, 0.15, 0.09, 0.2], [2.44, 0.95, -2.995, 0.15, 0.09, -0.12], [0.96, 0.95, -3.21, 0.22, 0.2, 0], [0.72, 0.95, -3.19, 0.28, 0.22, 0], [0.57, 0.95, -3.22, 0.14, 0.14, 0]]); (shade.material as THREE.MeshBasicNodeMaterial).opacityNode = ((shade.material as THREE.MeshBasicNodeMaterial).opacityNode as N).mul(k)
  old.add(coming(things, k, () => painted(false), 0.0018), coming(join(prints), k, () => print(words)), panes, shade, fire); old.visible = false
  const beads = new THREE.Group(), BEADS: V3 = [1.335, 0.95, -1.57]; beads.add(coming(abacus(), kept, () => painted(false), 0.0009), shadows([[0, 0, 0, 0.345, 0.135, 0]])); beads.position.set(...BEADS); beads.rotation.y = Math.PI / 2 + 0.07; beads.visible = false; object.add(old, beads)
  // Every part is drawn once ahead of time with nothing of it showing, each in a frame of its own: at two there is nothing left to send or to make ready
  const waiting: THREE.Object3D[] = []; for (const top of [...old.children, ...beads.children]) top.traverse((o) => { if ((o as THREE.Mesh).isMesh) waiting.push(o) })
  let trying: THREE.Object3D | undefined, drawn = false
  function rehearse() {
    if (trying && !drawn) return
    if (trying) { trying.layers.set(0); trying.frustumCulled = true; trying.onBeforeRender = () => {} }
    trying = waiting.shift(); drawn = false; if (trying) for (const c of comings) c.full.visible = c.thin.visible = true; old.visible = beads.visible = !!trying; for (const o of waiting) o.layers.disableAll()
    if (trying) { trying.layers.set(0); trying.frustumCulled = false; trying.onBeforeRender = () => { drawn = true } } else show()
  }
  const fold = folding(); let s: State | undefined, u = 0, folded = false
  const wanted = () => s?.fx === 'showa' && s.phase !== 'dawn', stays = () => !!s && (s.night > 10 || (s.night === 10 && s.phase === 'dawn'))
  const show = () => { const now = u > 0.55; if (now !== folded) { folded = now; era.old = now; fold(now) } k.value = Math.min(1, u / 0.55); kept.value = stays() ? 1 : k.value; for (const c of comings) { c.full.visible = c.k.value >= 1; c.thin.visible = !c.full.visible } old.visible = u > 0; beads.visible = kept.value > 0 }
  return {
    object, look: [1, 1.3, -1.66],
    mode(_n, instant, state) { s = state; if (instant) u = wanted() ? 1 : 0; show() },
    update(dt, t) {
      const goal = wanted() ? 1 : 0, early = s?.night === 10 && !stays()
      if (early && !goal && !u && (trying || waiting.length)) return rehearse()
      if (trying) { waiting.unshift(trying); trying = undefined; for (const o of waiting.splice(0)) { o.layers.set(0); o.frustumCulled = true; o.onBeforeRender = () => {} } show() } // two o'clock came first
      if (u !== goal) { u = goal ? Math.min(1, u + dt / 1.1) : Math.max(0, u - dt / 0.9); show() }
      if (old.visible) flick.value = 1 + 0.1 * Math.sin(t * 9 + Math.sin(t * 3.1) * 2)
    },
  }
}
