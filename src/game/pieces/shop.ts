// Small things in the shop: the fax machine, the staff register, what somebody left by the stool, the till or the pot.
import * as THREE from 'three/webgpu'
import { float, mix, mx_fractal_noise_float, mx_noise_float, positionLocal, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl'
import { frames, normalPlace, positionPlace } from '../../engine/frame'
import { steam } from '../../fx/steam'
import { hasProp, prop, propTint, solid } from '../props'
import type { State } from '../story/engine'
import { era } from './showa'
import { box, down, drawn, glow, join, lampLight, lampMaterial, line, mesh, noise, paint, paper, round, soft, tube, turned, type Piece, type V3 } from './kit'

/** Paper, print and labels: lit like the shop, from above and a little from the front. */
const shade = () => propTint.mul(normalPlace.y.abs().mul(0.18).add(0.82)).mul(mx_noise_float(positionPlace.mul(30)).mul(0.07).add(0.98))
const printed = (t: THREE.Texture, clear = false) => { const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, ...(clear ? { transparent: true, alphaTest: 0.5 } : {}) }), p = texture(t); m.colorNode = p.rgb.mul(shade()); if (clear) m.opacityNode = p.a; return m }
const thing = (name: string, at: V3, turn: V3 = [0, 0, 0], k = 1) => { const g = prop(name); g.position.set(...at); g.rotation.set(...turn); g.scale.setScalar(k); return g }
const group = (at: V3, ...parts: THREE.Object3D[]) => { const g = new THREE.Group(); g.position.set(...at); g.add(...parts); return g }
/** A strip of paper that follows a line, printed along its length. */
function ribbon(points: V3[], width: number, n = 40) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), g = new THREE.PlaneGeometry(width, 1, 2, n), p = g.attributes.position!, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) { c.getPointAt(0.5 - p.getY(i), v); p.setXYZ(i, v.x + p.getX(i), v.y, v.z) } g.computeVertexNormals(); return g
}

// ---- the fax machine -------------------------------------------------------------------------------------
export function faxMachine(): Piece {
  const S = '#cfc3a4', D = '#8f8468', K = '#2a2530', parts = [box(S, [0.36, 0.085, 0.3], [0, 0.05, 0]), box(S, [0.36, 0.05, 0.15], [0, 0.112, -0.075]), box(D, [0.365, 0.016, 0.305], [0, 0.014, 0]), box('#b9ab88', [0.2, 0.012, 0.13], [0.06, 0.098, 0.075], [0.09, 0, 0]), box(K, [0.235, 0.012, 0.022], [0.055, 0.137, -0.03])]
  parts.push(box(K, [0.065, 0.034, 0.25], [-0.13, 0.142, 0]), box(K, [0.072, 0.045, 0.06], [-0.13, 0.13, -0.095]), box(K, [0.072, 0.045, 0.06], [-0.13, 0.13, 0.095])) // the handset
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) parts.push(box(j === 2 && i === 3 ? '#c8372f' : '#f3ead2', [0.017, 0.012, 0.014], [0.0 + i * 0.026, 0.108 - j * 0.0018, 0.045 + j * 0.022])); parts.push(box('#3c6a5e', [0.05, 0.008, 0.026], [0.125, 0.108, 0.055]), box('#e8dfc4', [0.24, 0.004, 0.16], [0.055, 0.19, -0.15], [1.15, 0, 0]))
  const coil: V3[] = Array.from({ length: 40 }, (_, i) => [-0.185 - 0.012 * Math.cos(i * 1.6), 0.1 - 0.075 * Math.sin((i / 39) * Math.PI) + 0.012 * Math.sin(i * 1.6), 0.08 - (i / 39) * 0.16]); parts.push(line(K, coil, 0.0035, 110))
  parts.push(line(K, [[0.17, 0.03, -0.12], [0.25, 0.008, -0.1], [0.27, 0.006, 0.05], [0.2, 0.006, 0.17]], 0.005, 20), box('#e9dfc6', [0.034, 0.02, 0.028], [0.19, 0.012, 0.182], [0, 0.5, 0]), box('#c9a24a', [0.004, 0.009, 0.02], [0.178, 0.013, 0.202], [0, 0.5, 0]), box('#c9a24a', [0.004, 0.009, 0.02], [0.19, 0.013, 0.206], [0, 0.5, 0])) // and its plug, lying on the bench
  const object = group([-0.37, 0.95, -3.17], solid(join(parts)))
  return { object, look: [0, 0.12, 0], update() { object.visible = !era.old } }
}
export function faxPaper(): Piece {
  const t = drawn(420, 1000, (x) => {
    x.fillStyle = '#f7f0dc'; x.fillRect(0, 0, 420, 1000); x.fillStyle = '#2b2a38'; x.textAlign = 'center'; x.font = '700 24px Maru'; x.fillText('夜中マート 本社', 210, 420); x.fillRect(40, 440, 340, 3); x.font = '400 50px Sign'; x.fillText('ゼロ号店 御中', 210, 520)
    x.textAlign = 'left'; x.font = '700 21px Maru'; ['貴店は当社の一覧に', '見あたりません。', '', '存在することを', 'ご確認ください。'].forEach((s, i) => x.fillText(s, 74, 590 + i * 38)); x.strokeStyle = '#b3261c'; x.fillStyle = '#b3261c'; x.lineWidth = 6; x.save(); x.translate(318, 842); x.rotate(-0.18); x.strokeRect(-46, -46, 92, 92); x.font = '400 38px Brush'; x.textAlign = 'center'; x.fillText('至急', 0, 14); x.restore()
    for (let i = 0; i < 40; i++) { x.fillStyle = '#5a566018'; x.fillRect(0, noise(i) * 1000, 420, 1 + noise(i + 3) * 2) }
  })
  const g = ribbon([[0.055, 0.135, -0.03], [0.055, 0.2, 0.0], [0.055, 0.215, 0.07], [0.055, 0.15, 0.15], [0.055, 0.04, 0.215], [0.055, -0.1, 0.25], [0.057, -0.27, 0.252], [0.06, -0.36, 0.275]], 0.21, 60)
  const m = printed(t), sway = positionLocal.y.mul(-1).max(0); m.positionNode = positionLocal.add(vec3(0, 0, sway.mul(mx_noise_float(vec3(positionPlace.x, 0, uniform(0).onFrameUpdate(() => performance.now() / 2600)))).mul(0.1)))
  return { object: group([-0.37, 0.95, -3.17], new THREE.Mesh(g, m)), look: [0.05, 0.02, 0.2], small: true }
}

// ---- the slip beside the oden prices --------------------------------------------------------------------------
const slips = new Map<boolean, THREE.Mesh>()
/** What a bowl costs on top of the piece in it: served hot, and with tonight's own broth when that was made before opening (engine.ts, offer). */
export function bowlTag(broth: boolean): THREE.Mesh {
  let slip = slips.get(broth); if (slip) return slip
  const t = drawn(240, 500, (x) => {
    paper(x, 240, 500, '#e6cdb0'); x.textAlign = 'center'; x.textBaseline = 'middle'; const rows: [string, string, string][] = [['お椀', 'bowl', '+¥30'], ...(broth ? [['だし', 'broth', '+¥40'] as [string, string, string]] : [])]
    // all of it in the upper part: the tea jar stands before the rest
    rows.forEach(([jp, en, yen], i) => { const y = (broth ? 62 : 130) + i * 190; x.fillStyle = '#2a1c30'; x.font = '400 80px Brush'; x.fillText(jp, 120, y); x.font = '700 34px Maru'; x.fillText(en, 68, y + 72); x.fillStyle = '#b3261c'; x.font = '700 48px Maru'; x.fillText(yen, 172, y + 70) })
  })
  slip = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.5), printed(t)); slip.position.set(-0.03, 1.94, -3.335); slip.rotation.z = -0.03; slips.set(broth, slip); return slip
}

// ---- the staff register ------------------------------------------------------------------------------------
export function register(): Piece {
  const W = 1200, H = 800, HOLE = [222, 166, 104, 300] as const // the last column on the left page
  const names = ['山田 トメ', '佐久間 一', '小林 ハナ', '石川 清', '大野 ツル', '森 与作', '白井 千代', '川上 進', '村田 キミ', '早川 光'], years = ['昭和三', '九', '十四', '二二', '二八', '三三', '三九', '四六', '五一', '五三']
  const col = (i: number) => (i < 6 ? 1120 - i * 88 : 508 - (i - 6) * 74)
  const spread = drawn(W, H, (x) => {
    paper(x, W, H, '#ead7ac'); const g = x.createLinearGradient(520, 0, 680, 0); g.addColorStop(0, '#5a2f1a00'); g.addColorStop(0.5, '#3a1c14bb'); g.addColorStop(1, '#5a2f1a00'); x.fillStyle = g; x.fillRect(520, 0, 160, H)
    x.strokeStyle = '#b5563f88'; x.lineWidth = 2.5; for (let i = 0; i < 11; i++) for (const X of [i < 6 ? 1164 - i * 88 : 545 - (i - 6) * 74]) { x.beginPath(); x.moveTo(X, 60); x.lineTo(X, 742); x.stroke() } for (const y of [60, 140, 742]) { x.beginPath(); x.moveTo(40, y); x.lineTo(560, y); x.moveTo(640, y); x.lineTo(1164, y); x.stroke() }
    x.textAlign = 'center'; x.textBaseline = 'middle'
    names.forEach((n, i) => { const X = col(i); x.fillStyle = '#33232c'; x.font = '400 22px Brush'; down(x, years[i]!, X, 84, 22); x.fillStyle = ['#1f1a2b', '#2e2a3a', '#3b2a2a'][i % 3]!; x.font = `400 ${52 + (i % 3) * 5}px Brush`; x.save(); x.translate(X, 196); x.rotate((noise(i) - 0.5) * 0.04); down(x, n, 0, 0, 62); x.restore(); x.strokeStyle = '#b3261ccc'; x.lineWidth = 3; x.beginPath(); x.arc(X, 610 + noise(i + 5) * 30, 21, 0, 7); x.stroke(); x.fillStyle = '#b3261ccc'; x.font = '400 24px Brush'; x.fillText(n[0]!, X, 611 + noise(i + 5) * 30) })
    // the hole: the empty leaf beneath shows, in the shadow of the cut
    const [hx, hy, hw, hh] = HOLE; x.fillStyle = '#a98a5c'; x.fillRect(hx, hy, hw, hh); const s = x.createLinearGradient(hx, hy, hx + 26, hy + 30); s.addColorStop(0, '#2a1410ee'); s.addColorStop(1, '#2a141000'); x.fillStyle = s; x.fillRect(hx, hy, hw, hh); x.fillStyle = '#2a1410cc'; x.fillRect(hx, hy, hw, 9); x.fillRect(hx, hy, 8, hh); x.fillStyle = '#fff3d0'; x.fillRect(hx, hy + hh, hw, 4); x.fillRect(hx + hw, hy, 4, hh)
    x.strokeStyle = '#6a6470aa'; x.lineWidth = 2; x.strokeRect(hx - 9, hy - 9, hw + 18, hh + 18); x.fillStyle = '#5a5462'; x.font = '400 19px Sign'; x.save(); x.translate(hx - 30, hy + 74); x.transform(1, 0.0, 0.32, 1, 0, 0); down(x, 'ここを切る', 0, 0, 23); x.restore(); x.fillStyle = '#33232c'; x.font = '400 22px Brush'; down(x, '五八', hx + hw / 2, 92, 22)
  })
  // where the pen pressed through to the next leaf: only a lamp behind it shows this
  const pressed = drawn(W, H, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); const [hx, hy, hw, hh] = HOLE; soft(x, '#00f', 26, (c) => c.fillRect(hx, hy, hw, hh)); soft(x, '#0f0', 2, (c) => c.fillRect(hx + 3, hy + 6, hw - 6, hh - 10)); soft(x, '#f00', 3, (c) => { c.font = '400 112px Brush'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.translate(hx + hw / 2 + 2, hy + 92); c.transform(1, 0, 0.17, 1, 0, 0); c.fillText('ハ', 0, 0); c.fillText('ル', 0, 116) }) }, true)
  const lit = uniform(0), flick = uniform(1), page = new THREE.PlaneGeometry(0.66, 0.44, 44, 4), p = page.attributes.position!
  for (let i = 0; i < p.count; i++) { const u = Math.abs(p.getX(i)) / 0.33; p.setZ(i, 0.034 * Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.7 * (1 - 0.35 * u) + 0.018) } page.computeVertexNormals()
  const m = new THREE.MeshBasicNodeMaterial(), ink = texture(spread).rgb, press = texture(pressed), q = uv().sub(vec2(0.235, 0.6)).mul(vec2(1.5, 1)), behind = smoothstep(0.62, 0.02, q.length()).mul(flick), fibre = mx_fractal_noise_float(vec3(uv().mul(vec2(30, 80)), 2), 2).mul(0.13).add(1)
  const through = ink.pow(1.35).mul(mix(vec3(0.24, 0.1, 0.05), vec3(1.55, 0.98, 0.45), behind)).mul(fibre), hole = mix(vec3(0.95, 0.42, 0.12).mul(behind.add(0.15)), vec3(2.4, 1.95, 1.2), press.r)
  m.colorNode = mix(ink.mul(shade()).mul(smoothstep(0, 0.12, uv().x.sub(0.5).abs()).mul(0.3).add(0.7)), mix(through, hole, press.g).add(vec3(1, 0.55, 0.2).mul(press.b).mul(0.22)), lit)
  const back = solid(join([box('#4b2f2a', [0.7, 0.48, 0.022], [0, 0, -0.008]), box('#7c2f2a', [0.68, 0.46, 0.012], [0, 0, 0.004]), box('#c9a24a', [0.03, 0.03, 0.03], [0, 0.275, 0.004]), line('#e0c88f', [[-0.2, 0.235, 0.0], [0, 0.28, 0.012], [0.2, 0.235, 0.0]], 0.0045, 12), line('#c8372f', [[0.01, -0.21, 0.03], [0.018, -0.27, 0.036], [0.004, -0.33, 0.03]], 0.006, 10)]))
  const lamp = new THREE.Group(); lamp.position.set(-0.3, 0.1, -0.02) // a hand lamp hung behind the last page
  lamp.add(solid(join([tube('#b0793c', 0.055, 0.03, [-0.1, -0.13, 0.05]), tube('#b0793c', 0.05, 0.025, [-0.1, 0.1, 0.05], undefined, 0.02), line('#b0793c', [[-0.15, 0.08, 0.05], [-0.17, 0.17, 0.05], [-0.1, 0.22, 0.05], [-0.03, 0.17, 0.05], [-0.05, 0.08, 0.05]], 0.005, 20)])))
  const chimney = new THREE.MeshBasicNodeMaterial(); chimney.colorNode = mix(vec3(1.0, 0.5, 0.16), vec3(2.2, 1.7, 0.95), smoothstep(0.07, 0, positionLocal.y.add(0.02).abs())).mul(flick); lamp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.2, 14).translate(-0.1, -0.015, 0.05), chimney))
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.5).translate(-0.28, 0.08, 0.075), glow(vec3(1, 0.52, 0.18).mul(round().pow(2.2)).mul(lit).mul(flick).mul(0.42))); halo.renderOrder = 4
  const book = new THREE.Group(); book.add(back, new THREE.Mesh(page, m)); let goal = 0
  return {
    object: group([-2.2, 1.52, -3.355], book, lamp, halo), look: [-0.06, 0.02, 0.05],
    mode(name, instant) { goal = name === 'register_lit' ? 1 : 0; if (instant) lit.value = goal },
    update(dt, t) { lit.value += (goal - lit.value) * (1 - Math.exp(-dt * 1.7)); lamp.visible = halo.visible = lit.value > 0.02; flick.value = 1 + 0.05 * Math.sin(t * 7.1 + Math.sin(t * 2.7) * 2) + 0.03 * Math.sin(t * 13); book.rotation.z = 0.008 * Math.sin(t * 0.7) },
  }
}

// ---- by the stool, the pot and the till --------------------------------------------------------------------
const PLATE: V3 = [-1.86, 0.95, -1.385]
const plate = () => solid(turned('#6d8f97', [[0, 0], [0.05, 0], [0.055, 0.008], [0.1, 0.018], [0.104, 0.024], [0.06, 0.014], [0, 0.012]], [0, 0, 0], undefined, 24))
export const stoolRice = (): Piece => ({ object: group(PLATE, plate(), thing('onigiri_plain', [0, 0.014, 0], [-0.12, 0.3, 0], 1.15)), look: [0, 0.07, 0], small: true })
export function stoolSplit(): Piece {
  const half = (s: number) => { // white inside, broken unevenly
    const g = new THREE.SphereGeometry(0.052, 20, 14), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i) * 1.02, z = p.getZ(i) * 0.62; const k = 1 + 0.05 * Math.sin(x * 260) * Math.sin(y * 240 + z * 200); x *= k; y *= k; const cut = 0.012 + 0.009 * Math.sin(y * 150) + 0.006 * Math.sin(z * 210); if (x * s < -cut) x = -cut * s; p.setXYZ(i, x, Math.max(y, -0.032), z) }
    g.computeVertexNormals(); return paint(g, (x, y, z) => new THREE.Color(y < -0.004 && Math.abs(z) > 0.021 ? '#25352c' : '#f5efdf').multiplyScalar(0.93 + 0.07 * Math.sin(x * 330) * Math.sin(y * 300 + z * 260)))
  }
  const a = solid(half(-1), 0.0022), b = solid(half(1), 0.0022); a.position.set(-0.045, 0.05, 0.004); a.rotation.set(-0.1, 0.35, 0.22); b.position.set(0.047, 0.048, 0.008); b.rotation.set(-0.1, -0.3, -0.3)
  const crumbs = solid(join(Array.from({ length: 9 }, (_, i) => paint(new THREE.SphereGeometry(0.0045, 6, 4).scale(1.5, 1, 1).translate((noise(i) - 0.5) * 0.09, 0.018, 0.02 + noise(i + 4) * 0.045), '#f7f2e4'))), 0)
  return { object: group(PLATE, plate(), a, b, crumbs), look: [0, 0.05, 0], small: true }
}
export function stoolTea(): Piece {
  const cup = thing('teacup_chipped', [0, 0, 0], [0, 2.6, 0], 1.12), tea = solid(turned('#a8662c', [[0, 0], [0.042, 0], [0.042, 0.003], [0, 0.003]], [0, 0.078, 0]), 0), s = steam({ width: 0.07, height: 0.22, density: 0.7, color: '#ffe6c4' }); s.object.position.y = 0.09
  return { object: group([-2.05, 0.95, -1.4], cup, tea, s.object), look: [0, 0.06, 0], small: true, mode(_n, _i, st) { const full = !!st.facts.stool_tea; tea.visible = s.object.visible = full; cup.rotation.y = full ? -0.6 : 2.6 }, update: (dt, t) => s.update(dt, t) }
}
export function soupNote(): Piece {
  const word = drawn(256, 512, (x) => { x.fillStyle = '#2a1a16'; x.font = '400 74px Brush'; x.textAlign = 'center'; x.textBaseline = 'middle'; down(x, 'スープ', 140, 130, 84); x.font = '400 40px Brush'; down(x, 'スープ', 66, 250, 44) })
  const lift = (x: number, y: number) => 0.006 + 0.9 * x * x + 1.35 * Math.max(0, y - 0.05) ** 2, wide = (y: number) => 0.108 * Math.sin(Math.PI * Math.min(1, Math.max(0, (y + 0.17) / 0.35)) ** 0.8) ** 0.85 + 0.0015
  const g = new THREE.PlaneGeometry(2, 0.35, 16, 26).translate(0, 0.005, 0), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i) * wide(y); p.setXYZ(i, x, y, lift(x, y)) } g.computeVertexNormals()
  const c = new THREE.Color(), leaf = solid(join([paint(g.clone(), (x, y) => c.set(x > 0 ? '#b9541f' : '#cf7426').multiplyScalar(0.86 + 0.14 * Math.sin((Math.abs(x) * 1.2 - y) * 190) * (Math.abs(x) > 0.004 ? 1 : 0) + (Math.abs(x) < 0.005 ? 0.25 : 0))), line('#8a4a26', [[0, -0.165, 0.006], [0.008, -0.2, 0.01], [0.022, -0.235, 0.02]], 0.0035, 8)]), 0.0022)
  const text = new THREE.PlaneGeometry(0.145, 0.29, 16, 26), tp = text.attributes.position!; for (let i = 0; i < tp.count; i++) tp.setZ(i, lift(tp.getX(i), tp.getY(i)) + 0.0025); const note = new THREE.Group(); note.add(leaf, new THREE.Mesh(text, printed(word, true))); note.rotation.set(-Math.PI / 2, 0, 0.35)
  note.rotation.order = 'YXZ'; note.rotation.set(-Math.PI / 2, 2.75, 0)
  const pebble = solid(paint(new THREE.SphereGeometry(0.036, 18, 12).scale(1.2, 0.66, 0.95).translate(-0.045, 0.026, 0.075), (x, y) => c.set('#7f8790').multiplyScalar(0.85 + 5 * Math.max(0, y - 0.02) + 0.08 * Math.sin(x * 300))))
  const flask = thing('soup_flask', [-1.12, 0, -0.1], [0, 2.7, 0], 1)
  return { object: group([0.36, 0.95, -1.55], note, pebble, flask), look: [0, 0.03, 0], small: true }
}
export const tillLeaf = (): Piece => ({ object: group([1.36, 0.95, -1.74], hasProp('leaf_umbrella') ? thing('leaf_umbrella', [0, 0.012, 0], [0.12, 0.5, 0.42], 0.26) : thing('leaf', [0, 0, 0])), look: [0, 0.08, 0], small: true })
export function tillSeeds(): Piece {
  const t = drawn(300, 200, (x) => { paper(x, 300, 200, '#f3e6c4'); x.fillStyle = '#33232c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '400 44px Brush'; x.fillText('ありがとう', 150, 92); x.fillStyle = '#5a8a4a'; x.beginPath(); x.ellipse(138, 154, 16, 7, 0.5, 0, 7); x.ellipse(166, 152, 16, 7, -0.5, 0, 7); x.fill() })
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.08), printed(t)); card.position.set(0.02, 0.003, -0.1); card.rotation.order = 'YXZ'; card.rotation.set(-Math.PI / 2, Math.PI - 0.15, 0)
  return { object: group([1.36, 0.95, -1.66], thing('seeds', [0, 0, 0], [0, Math.PI + 0.25, 0], 1.05), card), look: [0, 0.07, -0.03], small: true }
}
export function candleOut(): Piece {
  const g = solid(join([turned('#8fa7a0', [[0, 0], [0.06, 0], [0.085, 0.014], [0.082, 0.018], [0.05, 0.008], [0, 0.008]], [0, 0, 0]), turned('#efe4c8', [[0, 0.006], [0.03, 0.006], [0.029, 0.09], [0.032, 0.1], [0.022, 0.108], [0, 0.102]], [0, 0, 0]), turned('#efe4c8', [[0, 0], [0.007, 0.008], [0.005, 0.03], [0, 0.034]], [0.03, 0.06, 0.004]), line('#1f1a2b', [[0, 0.1, 0], [0.001, 0.116, 0], [0.006, 0.127, 0.002]], 0.0024, 6)]), 0.0022)
  return { object: group([0.56, 0.95, -1.44], g), look: [0, 0.08, 0], small: true, mode(_n, _i, s) { g.visible = s.fx !== 'candle' } }
}
/** Three old bottles of Peach Water: one empty, one half drunk, one never opened. The lady on each label is a little older. */
export function bottles(): Piece {
  const o = new THREE.Group(), glass = uniform(new THREE.Color('#9fd0c4'))
  const label = drawn(768, 320, (x) => { [0, 1, 2].forEach((i) => {
    x.save(); x.translate(i * 256, 0); x.fillStyle = ['#e9d6a8', '#f0d9b0', '#f3c9b4'][i]!; x.fillRect(0, 0, 256, 320); x.strokeStyle = '#a5472f'; x.lineWidth = 8; x.strokeRect(10, 10, 236, 300); x.fillStyle = '#e58f74'; x.beginPath(); x.arc(128, 142, 82, 0, 7); x.fill()
    x.fillStyle = '#2a1c26'; if (i === 0) { x.beginPath(); x.ellipse(128, 118, 54, 52, 0, 0, 7); x.fill(); x.beginPath(); x.arc(128, 62, 24, 0, 7); x.fill() } else if (i === 1) { x.beginPath(); x.ellipse(128, 132, 58, 66, 0, 0, 7); x.fill(); x.fillRect(72, 130, 112, 66) } else { x.beginPath(); x.ellipse(128, 118, 50, 44, 0, 0, 7); x.fill() }
    x.fillStyle = '#f9e6d0'; x.beginPath(); x.ellipse(128, 138, 34, 42, 0, 0, 7); x.fill(); x.fillStyle = ['#37508a', '#3f7a66', '#b3261c'][i]!; x.beginPath(); x.moveTo(74, 224); x.quadraticCurveTo(128, 158, 182, 224); x.fill()
    x.strokeStyle = '#2a1c26'; x.lineWidth = 4; for (const s of [-1, 1]) { x.beginPath(); x.arc(128 + s * 14, 134, 6, Math.PI, 0); x.stroke() } x.strokeStyle = '#c2342a'; x.beginPath(); x.arc(128, 154, 7, 0.2, 2.9); x.stroke(); x.fillStyle = '#7a2a20'; x.font = '400 54px Brush'; x.textAlign = 'center'; x.fillText('桃水', 128, 284); x.restore()
  }) })
  const gm = new THREE.MeshBasicNodeMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false }), rim = normalPlace.normalize().dot(positionPlace.sub(vec3(0.2, 1.55, -2.2)).normalize()).abs(); gm.colorNode = mix(vec3(0.95, 1.0, 0.92), glass, smoothstep(0.1, 0.6, rim)).mul(propTint); gm.opacityNode = mix(float(0.7), float(0.1), smoothstep(0.05, 0.5, rim))
  const body: [number, number][] = [[0, 0.004], [0.036, 0], [0.041, 0.012], [0.041, 0.135], [0.034, 0.165], [0.018, 0.195], [0.0155, 0.235], [0.019, 0.24], [0.019, 0.25]], outline = body.map(([r, y]) => new THREE.Vector2(r, y))
  const tops: THREE.BufferGeometry[] = [], drink: THREE.BufferGeometry[] = [], clear: THREE.BufferGeometry[] = [], tags: THREE.BufferGeometry[] = []
  ;[-1, 0, 1].forEach((k, i) => { // seen from behind the counter, so left is +x
    const x = -k * 0.135, z = i === 1 ? 0.012 : 0; clear.push(new THREE.LatheGeometry(outline, 22).translate(x, 0, z))
    const level = [0, 0.128, 0.205][i]!; if (level) drink.push(turned('#f08a6c', level > 0.15 ? [[0, 0.006], [0.036, 0.006], [0.0375, 0.134], [0.031, 0.163], [0.015, 0.195], [0.014, level], [0, level]] : [[0, 0.006], [0.036, 0.006], [0.0375, level], [0, level]], [x, 0, z], undefined, 20)); else drink.push(turned('#ee9f86', [[0, 0.006], [0.03, 0.006], [0.02, 0.01], [0, 0.01]], [x, 0, z]))
    if (i === 2) tops.push(turned('#c9a24a', [[0, 0], [0.022, 0], [0.023, 0.012], [0.018, 0.018], [0, 0.019]], [x, 0.243, z], undefined, 14)); else if (i === 0) tops.push(turned('#c9a24a', [[0, 0], [0.022, 0], [0.023, 0.012], [0.018, 0.018], [0, 0.019]], [x + 0.075, 0.002, z - 0.05], [0.25, 0, 0.1], 14)); else tops.push(turned('#b98a5a', [[0, 0], [0.013, 0], [0.016, 0.026], [0, 0.027]], [x, 0.241, z]))
    const tag = new THREE.CylinderGeometry(0.0418, 0.0418, 0.074, 14, 1, true, -0.95, 1.9), u = tag.attributes.uv!; for (let j = 0; j < u.count; j++) u.setX(j, (u.getX(j) + i) / 3); tags.push(tag.rotateY(Math.PI).translate(x, 0.056, z))
  })
  const shell = new THREE.Mesh(join(clear), gm); shell.renderOrder = 3; o.add(solid(join(drink), 0), solid(join(tops), 0.0018), new THREE.Mesh(join(tags), printed(label)), shell)
  return { object: group([0.18, 0.95, -1.66], o), look: [0, 0.12, 0], small: true }
}

// What stands on the two faces of the shelf unit nearest the till, as tools/blender/scenes/shop_goods.py stocks it (seeds 80 and
// 84): row, kind, x, y, height over the board, width, height, depth in mm in the face's own frame, two colours, turn in degrees.
// If that stocking changes, this has to be read from it again.
const SHELF = [
  '0 j -991 -113 0 86 145 86 navy moss -3, 0 j -898 -116 0 86 145 86 navy moss -3, 0 j -803 -104 0 86 145 86 navy moss -2, 0 j -709 -108 0 86 145 86 navy moss -3, 0 t -593 -118 0 80 110 80 teal verm -15, 0 t -591 -111 110 80 110 80 teal verm 0, 0 t -502 -108 0 80 110 80 teal verm -3, 0 t -415 -119 0 80 110 80 teal verm 4, 0 t -411 -110 110 80 110 80 teal verm 0, 0 t -324 -113 0 80 110 80 teal verm 3, 0 t -328 -113 110 80 110 80 teal verm -1, 0 u -209 -101 0 100 115 100 coral teal -2, 0 u -101 -104 0 100 115 100 coral teal 3, 0 u -98 -98 115 100 115 100 coral teal -2, 0 s 120 -118 0 70 285 70 plum gold -4, 0 s 197 -120 0 70 285 70 plum gold -2, 0 s 277 -122 0 70 285 70 plum gold 3, 0 s 356 -112 0 70 285 70 plum gold 4, 0 c 482 -122 0 139 237 72 plum coral -2, 0 c 626 -118 0 139 237 72 plum coral -2, 0 j 782 -116 0 86 136 86 coral navy -2, 0 j 875 -110 0 86 136 86 coral navy -3, 0 j 970 -108 0 86 136 86 coral navy -3, 1 t -992 -113 0 80 110 80 gold jade 3, 1 t -997 -109 110 80 110 80 gold jade 0, 1 t -906 -116 0 80 110 80 gold jade -1, 1 t -908 -119 110 80 110 80 gold jade -16, 1 t -818 -119 0 80 110 80 gold jade 2, 1 t -819 -115 110 80 110 80 gold jade 16, 1 t -731 -113 0 80 110 80 gold jade -2, 1 t -732 -119 110 80 110 80 gold jade -3, 1 b -575 -110 0 153 231 75 cream plum 3, 1 b -415 -111 0 153 231 75 cream plum -2, 1 c -248 -112 0 119 177 77 cream teal 0, 1 c -124 -117 0 119 177 77 cream teal 0, 1 c 7 -122 0 119 177 77 cream teal -2, 1 b 170 -118 0 158 248 75 teal copper -3, 1 b 337 -121 0 158 248 75 teal copper 3, 1 c 512 -121 0 127 253 65 coral verm -1, 1 c 652 -117 0 127 253 65 coral verm -1, 1 c 783 -124 0 127 253 65 coral verm 3, 1 t 925 -113 0 80 110 80 coral cream 3, 2 c -984 -120 0 98 269 59 coral navy 1, 2 c -878 -120 0 98 269 59 coral navy -4, 2 u -638 -102 0 100 115 100 gold teal -4, 2 u -637 -108 115 100 115 100 gold teal 0, 2 u -530 -108 0 100 115 100 gold teal -14, 2 c -292 -125 0 103 268 69 coral plum -4, 2 c -182 -124 0 103 268 69 coral plum 0, 2 c -72 -116 0 103 268 69 coral plum -2, 2 j 52 -109 0 86 155 86 cream moss 3, 2 j 148 -107 0 86 155 86 cream moss -2, 2 j 244 -116 0 86 155 86 cream moss -1, 2 b 487 -110 0 162 272 75 navy teal 3, 2 b 662 -112 0 162 272 75 navy teal -3, 2 c 826 -131 0 102 248 53 gold copper 0, 2 c 936 -122 0 102 248 53 gold copper 3',
  '0 c -964 -116 0 139 223 76 coral verm -1, 0 c -819 -120 0 139 223 76 coral verm 1, 0 t -680 -113 0 80 110 80 cream moss -3, 0 t -676 -121 110 80 110 80 cream moss 1, 0 t -589 -108 0 80 110 80 cream moss -3, 0 t -589 -119 110 80 110 80 cream moss 2, 0 t -501 -112 0 80 110 80 cream moss 1, 0 b -273 -114 0 150 200 75 moss navy -2, 0 b -115 -111 0 150 200 75 moss navy 3, 0 c 59 -122 0 141 264 54 verm coral -3, 0 c 211 -132 0 141 264 54 verm coral 3, 0 b 387 -119 0 141 280 75 copper verm 4, 0 b 536 -118 0 141 280 75 copper verm 1, 0 c 684 -119 0 107 198 58 cream moss 2, 0 c 801 -119 0 107 198 58 cream moss 0, 0 c 916 -131 0 107 198 58 cream moss 4, 1 c -977 -116 0 118 233 64 plum gold -1, 1 c -852 -118 0 118 233 64 plum gold -3, 1 c -722 -121 0 118 233 64 plum gold -2, 1 u -580 -109 0 100 115 100 verm cream 4, 1 u -582 -105 115 100 115 100 verm cream 0, 1 u -475 -105 0 100 115 100 verm cream 0, 1 u -473 -104 115 100 115 100 verm cream -2, 1 c -235 -133 0 100 243 54 gold moss -1, 1 c -122 -120 0 100 243 54 gold moss -1, 1 c -16 -129 0 100 243 54 gold moss -1, 1 j 99 -112 0 86 143 86 copper teal -3, 1 j 195 -110 0 86 143 86 copper teal -2, 1 j 290 -109 0 86 143 86 copper teal 2, 1 b 532 -110 0 146 277 75 copper cream 0, 1 b 688 -118 0 146 277 75 copper cream 3, 1 c 842 -122 0 112 247 68 gold jade 2, 1 c 959 -123 0 112 247 68 gold jade 2, 2 s -1001 -120 0 70 285 70 navy gold 1, 2 s -924 -113 0 70 285 70 navy gold 2, 2 s -845 -114 0 70 285 70 navy gold -1, 2 s -764 -122 0 70 285 70 navy gold -1, 2 c -638 -120 0 107 194 76 copper jade 3, 2 c -527 -112 0 107 194 76 copper jade 1, 2 c -407 -121 0 107 194 76 copper jade -2, 2 j -282 -111 0 86 131 86 copper gold 4, 2 j -186 -105 0 86 131 86 copper gold -3, 2 j -91 -104 0 86 131 86 copper gold -3, 2 t 114 -109 0 80 110 80 gold verm 4, 2 t 114 -117 110 80 110 80 gold verm 3, 2 t 203 -118 0 80 110 80 gold verm 4, 2 t 294 -107 0 80 110 80 gold verm 3, 2 t 291 -121 110 80 110 80 gold verm 2, 2 t 383 -109 0 80 110 80 gold verm 3, 2 t 383 -111 110 80 110 80 gold verm 3, 2 u 496 -109 0 100 115 100 copper teal -4, 2 u 499 -98 115 100 115 100 copper teal 2, 2 u 606 -107 0 100 115 100 copper teal -1, 2 u 605 -98 115 100 115 100 copper teal -3, 2 s 823 -122 0 70 285 70 copper jade -1, 2 s 900 -117 0 70 285 70 copper jade -3, 2 s 976 -114 0 70 285 70 copper jade 0',
]
const TINT: Record<string, string> = { coral: '#e8836b', gold: '#f2c14e', jade: '#5aa58a', teal: '#3f8f94', cream: '#f3e3c3', plum: '#7a5070', navy: '#3a4d78', verm: '#d2452f', moss: '#6d8a4a', copper: '#b9714a' }
/** The middle of the unit, the two faces (which way they look, how far out their middle is) and the tops of the three boards. */
const UNIT = { x: -2.3, faces: [{ out: 1, z: 1.5 }, { out: -1, z: 1.1 }], boards: [0.155, 0.515, 0.875] }
const SHADE = [0.55, 0.64, 0.92] as const
/** The one cracker that is missing: front face, top board, this x in mm. */
const GONE = 487
type Range = [from: number, count: number]
export type Packs = {
  /** Those on the side the player turns round, left to right in each row. */ items: { x: number; y: number; row: number }[]
  /** u: from its back to the room (0) to the real thing standing there again (1). */ turn(i: number, u: number): void
  /** All of them face the wall again. */ reset(): void
}

/** Backs of packets: one sheet of four, nothing where the body's colour shows. */
function backs() {
  return drawn(1024, 256, (x) => {
    const bars = (X: number, Y: number, w: number, h: number) => { x.fillStyle = '#f7f1e4'; x.fillRect(X, Y, w, h); x.fillStyle = '#2a2028'; for (let i = 0, at = X + 7; at < X + w - 8; i++) { const t = 2 + 4 * noise(i + 2); x.fillRect(at, Y + 6, t, h - 12); at += t + 3 } }
    const rows = (X: number, Y: number, w: number, n: number, gap = 15) => { x.fillStyle = '#5a4030'; for (let i = 0; i < n; i++) x.fillRect(X, Y + i * gap, w * (0.65 + 0.35 * noise(i + X)), 5) }
    const card = (X: number, Y: number, w: number, h: number) => { x.fillStyle = '#f2e6c8'; x.beginPath(); x.roundRect(X, Y, w, h, 10); x.fill() }
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'
    // 0: a carton: what is in it, and the bars
    card(34, 26, 188, 204); x.fillStyle = '#4a3426'; x.font = '700 27px Maru'; x.fillText('原材料名', 50, 62); x.font = '700 21px Maru'; x.fillText('米・しょうゆ', 50, 92); rows(50, 108, 150, 4); bars(104, 172, 104, 46)
    // 1: round things: a small table and the bars
    card(286, 40, 196, 176); x.strokeStyle = '#5a4030'; x.lineWidth = 3; x.strokeRect(300, 54, 168, 78); for (const Y of [80, 106]) { x.beginPath(); x.moveTo(300, Y); x.lineTo(468, Y); x.stroke() } x.beginPath(); x.moveTo(392, 54); x.lineTo(392, 132); x.stroke(); bars(324, 146, 120, 56)
    // 2: a bag: the crimped ends and the fold down its back
    x.fillStyle = '#f7ecd0'; x.fillRect(624, 0, 32, 256); x.fillStyle = '#4a342688'; x.fillRect(652, 0, 6, 256); for (const Y of [4, 230]) { for (let i = 0; i < 20; i++) x.fillRect(516 + i * 12.6, Y, 5, 22) } card(668, 96, 90, 108); rows(678, 112, 70, 3); bars(676, 160, 74, 36)
    // 3: a jar or bottle: the label on its back
    card(774, 6, 244, 244); x.fillStyle = '#4a3426'; x.font = '700 34px Maru'; x.fillText('原材料名', 800, 58); rows(800, 80, 196, 5, 20); bars(836, 184, 120, 50)
  })
}

/** The shelf unit by the till with everything on it turned to face the wall, and one cracker missing. */
export function goodsTurned(): Piece {
  const body: THREE.BufferGeometry[] = [], prints: THREE.BufferGeometry[] = [], fronts: THREE.BufferGeometry[] = []
  type One = { face: number; row: number; x: number; z: number; w: number; gone: boolean; y: number; body: Range; print: Range; front: Range }
  const all: One[] = [], at = [0, 0, 0]
  const add = (to: THREE.BufferGeometry[], k: number, g: THREE.BufferGeometry) => { to.push(g); at[k]! += g.attributes.position!.count }
  const flat = (w: number, h: number, c: string) => paint(new THREE.PlaneGeometry(w, h), c, 0.04)
  SHELF.forEach((list, face) => list.split(', ').forEach((text, n) => {
    const f = text.split(' '), [row, kind, c1, c2] = [+f[0]!, f[1]!, TINT[f[8]!]!, TINT[f[9]!]!], [lx, ly, dz, w, h, d] = [2, 3, 4, 5, 6, 7].map((i) => +f[i]! / 1000) as [number, number, number, number, number, number]
    const { out, z: mid } = UNIT.faces[face]!, x = UNIT.x + out * lx, z = mid - out * ly, y = UNIT.boards[row]! + dz, gone = face === 0 && row === 2 && +f[2]! === GONE
    const one: One = { face, row, x, z, y: y + h / 2, w, gone, body: [at[0]!, 0], print: [at[1]!, 0], front: [at[2]!, 0] }; all.push(one); if (gone) return
    const stand = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY((out > 0 ? 0 : Math.PI) + (+f[10]! * Math.PI) / 180))
    const put = (to: THREE.BufferGeometry[], k: number, g: THREE.BufferGeometry) => add(to, k, g.applyMatrix4(stand))
    /** A picture from the sheet, on whatever shape. */
    const label = (cell: number, g: THREE.BufferGeometry) => { const uv = g.attributes.uv!; for (let i = 0; i < uv.count; i++) uv.setX(i, (cell + uv.getX(i)) / 4); put(prints, 1, g) }
    const wrap = (r: number, y0: number, y1: number, arc: number, from = -arc / 2) => new THREE.CylinderGeometry(r, r, y1 - y0, 14, 1, true, from, arc).translate(0, (y0 + y1) / 2, 0)
    const lathe = (c: string, pts: [number, number][]) => put(body, 0, turned(c, pts, [0, 0, 0], undefined, 16))
    const r = w / 2
    if (kind === 'c') { put(body, 0, paint(new THREE.BoxGeometry(w, h, d, 3, 3, 1).translate(0, h / 2, 0), c1)); label(0, new THREE.PlaneGeometry(w * 0.92, h * 0.9).translate(0, h / 2, d / 2 + 0.0016)) }
    else if (kind === 'b') {
      // the same pillow of air between two seams as the model's
      const puff = (u: number, v: number) => Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (v - 0.07) / 0.86)))) ** 0.55 * Math.max(0, 1 - Math.abs(u) ** 2.6) ** 0.6
      const pillow = (g: THREE.BufferGeometry, side: number, lift: number) => { const P = g.attributes.position!; for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i), p = puff(u, v), edge = 1 - 0.07 * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (v - 0.07) / 0.86)))) ** 0.55; P.setXYZ(i, u * r * edge, v * h, side * ((d / 2) * p + 0.0025 + lift)) } g.computeVertexNormals(); return g }
      for (const side of [1, -1]) { const g = new THREE.PlaneGeometry(2, 1, 10, 10).translate(0, 0.5, 0); if (side < 0) g.rotateY(Math.PI); put(body, 0, paint(pillow(g, side, 0), c1)) }
      label(2, pillow(new THREE.PlaneGeometry(2, 1, 10, 10).translate(0, 0.5, 0), 1, 0.0015))
    } else if (kind === 'j') { lathe(c1, [[0, 0], [r * 0.92, 0], [r, h * 0.06], [r, h * 0.66], [r * 0.72, h * 0.78], [r * 0.72, h * 0.82], [0, h * 0.82]]); lathe(c2, [[0, h * 0.81], [r * 0.8, h * 0.81], [r * 0.8, h * 0.97], [0, h]]); label(3, wrap(r * 1.04, h * 0.14, h * 0.58, 2)) }
    else if (kind === 's') { lathe(c1, [[0, 0], [r, 0], [r, h * 0.55], [r * 0.82, h * 0.67], [r * 0.36, h * 0.78], [r * 0.33, h * 0.9], [0, h * 0.9]]); lathe(c2, [[r * 0.42, h * 0.9], [r * 0.42, h], [0, h]]); label(3, wrap(r * 1.04, h * 0.1, h * 0.48, 2)) }
    else if (kind === 't') { lathe('#b9b4a6', [[0, 0], [r, 0], [r * 0.97, 0.011], [r * 0.97, h - 0.011], [r, h], [0, h - 0.005]]); put(body, 0, paint(wrap(r * 1.0, 0.014, h - 0.014, Math.PI * 2), c1)); label(1, wrap(r * 1.04, h * 0.2, h * 0.8, 2)) }
    else { lathe('#f7f1e4', [[0, 0], [r * 0.72, 0], [r * 0.95, h * 0.92], [r * 1.03, h * 0.94], [r * 1.03, h * 0.985], [0, h]]); put(body, 0, paint(new THREE.CylinderGeometry(r * 0.945, r * 0.775, h * 0.66, 16, 1, true).translate(0, h * 0.49, 0), c1)); label(1, new THREE.CylinderGeometry(r * 0.93, r * 0.84, h * 0.4, 12, 1, true, -0.8, 1.6).translate(0, h * 0.48, 0)) }
    // the one behind it
    if (kind === 'c' || kind === 'b') put(body, 0, paint(new THREE.BoxGeometry(w * 0.94, h * 0.97, d * 0.8).translate(0, h * 0.485, -d - 0.02), c1))
    else put(body, 0, turned(kind === 't' ? '#b9b4a6' : kind === 'u' ? '#f7f1e4' : c1, [[0, 0], [r * 0.96, 0], [r * 0.96, h * 0.8], [r * 0.6, h * 0.92], [0, h * 0.95]], [0, 0, -d - 0.02], undefined, 10))
    // what will be seen of its front while it comes round: its colour, a pale round, a dark foot
    const back = kind === 'c' || kind === 'b' ? -d / 2 - 0.004 : -r * 1.06, turnedAway = (g: THREE.BufferGeometry) => put(fronts, 2, g.rotateY(Math.PI))
    turnedAway(flat(w * 0.9, h * (kind === 'j' || kind === 's' ? 0.44 : 0.78), c1).translate(0, h * (kind === 'j' || kind === 's' ? 0.32 : 0.46), -back))
    turnedAway(paint(new THREE.CircleGeometry(w * 0.26, 14), '#f4e6c6', 0.03).translate(0, h * 0.4, -back + 0.001))
    one.body[1] = at[0]! - one.body[0]; one.print[1] = at[1]! - one.print[0]; one.front[1] = at[2]! - one.front[0]
  }))
  const sheet = backs(), ink = printed(sheet, true); ink.colorNode = (ink.colorNode as ReturnType<typeof vec3>).mul(vec3(...SHADE))
  /** As dark and as cool as the model's painted goods on the same boards. */
  const shaded = (g: THREE.BufferGeometry) => { const c = g.attributes.color!; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * SHADE[0], c.getY(i) * SHADE[1], c.getZ(i) * SHADE[2]); return g }
  const bodies = solid(shaded(join(body)), 0.0018), labels = new THREE.Mesh(join(prints), ink), faces = solid(shaded(join(fronts)), 0)
  const cut = (c: string, x: number, y: number, z: number, i: number) => paint(new THREE.IcosahedronGeometry(0.005 + 0.007 * noise(i), 0).scale(1.4, 0.7, 1).translate(x, y, z), c)
  const gap = all.find((o) => o.gone)!
  const crumbs = solid(join([...Array.from({ length: 13 }, (_, i) => cut('#d9a05a', -1.86 + (noise(i + 20) - 0.5) * 0.3 - i * 0.03, 0.006, 1.86 + (noise(i + 9) - 0.5) * 0.24, i)), ...Array.from({ length: 6 }, (_, i) => cut('#e2ab62', gap.x + (noise(i + 31) - 0.5) * 0.13, UNIT.boards[2]! + 0.004, 1.63 + (noise(i + 37) - 0.5) * 0.06, i + 3))]), 0)
  const object = new THREE.Group(); object.add(bodies, labels, faces, crumbs)

  // the real goods of the model stand where these do: their triangles are folded away, and come back one by one
  type Folded = { index: THREE.BufferAttribute; kept: ArrayLike<number> & { slice(): any }; of: number[][] }
  let hidden: Folded[] | null = null, plan: { model: THREE.Mesh; parts: number; lists: Folded[] } | null = null
  /** Which triangles are whose. Looked up once, when the piece is made (behind the game), so showing it later costs nothing. */
  function survey() {
    let model: THREE.Mesh | undefined; frames.shop.group.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.userData.bake === 'shelves') model = o as THREE.Mesh }); if (!model) return null
    if (plan?.model === model && plan.parts === model.children.length) return plan
    frames.shop.group.updateMatrixWorld(true)
    const into = frames.shop.group.matrixWorld.clone().invert(), to = new THREE.Matrix4(), reach = new THREE.Box3(), unit = new THREE.Box3(new THREE.Vector3(-3.362, 0.155, 0.922), new THREE.Vector3(-1.238, 1.194, 1.678))
    const done = new Set<THREE.BufferAttribute>(), shelves: number[][] = Array.from({ length: 6 }, () => []), lists: Folded[] = []
    all.forEach((o, i) => shelves[o.face * 3 + o.row]!.push(i))
    // the mesh and the pieces it is drawn in (engine/chunks.ts), each with its own list of triangles
    model.traverse((part) => {
      const g = (part as THREE.Mesh).geometry, P = g?.attributes.position, index = g?.index as THREE.BufferAttribute | undefined; if (!P || !index || done.has(index)) return; done.add(index)
      to.multiplyMatrices(into, part.matrixWorld); if (!g.boundingBox) g.computeBoundingBox(); if (!reach.copy(g.boundingBox!).applyMatrix4(to).intersectsBox(unit)) return
      // whose a corner is: the thing on its own face and board that stands nearest; -1 for the unit itself and everything else
      const whose = new Int16Array(P.count).fill(-1), e = to.elements
      for (let n = 0; n < P.count; n++) {
        const a = P.getX(n), b = P.getY(n), c = P.getZ(n), x = e[0]! * a + e[4]! * b + e[8]! * c + e[12]!; if (x < unit.min.x || x > unit.max.x) continue
        const z = e[2]! * a + e[6]! * b + e[10]! * c + e[14]!, face = z > 1.36 && z < 1.678 ? 0 : z < 1.24 && z > 0.922 ? 1 : -1; if (face < 0) continue
        const y = e[1]! * a + e[5]! * b + e[9]! * c + e[13]!, row = UNIT.boards.findIndex((h) => y > h + 0.0002 && y < h + 0.318); if (row < 0) continue
        let far = 1e9; for (const i of shelves[face * 3 + row]!) { const o = all[i]!, d = Math.abs(o.x - x) / o.w; if (d < far) { far = d; whose[n] = i } }
      }
      const I = index.array, of: number[][] = all.map(() => [])
      for (let t = 0; t < index.count; t += 3) {
        const i = whose[I[t]!]!; if (i < 0) continue
        const j = whose[I[t + 1]!]!, k = whose[I[t + 2]!]!, o = all[i]!; if (j < 0 || k < 0 || all[j]!.face !== o.face || all[j]!.row !== o.row || all[k]!.face !== o.face || all[k]!.row !== o.row) continue
        of[i]!.push(t)
      }
      if (of.some((l) => l.length)) lists.push({ index, kept: I.slice(), of })
    })
    return (plan = { model, parts: model.children.length, lists })
  }
  function takeAway() {
    if (hidden) return
    hidden = survey()?.lists ?? null; all.forEach((_, i) => bring(i, false))
  }
  function bring(i: number, there: boolean) {
    for (const { index, kept, of } of hidden ?? []) { if (!of[i]!.length) continue; for (const t of of[i]!) { index.array[t + 1] = kept[there ? t + 1 : t]!; index.array[t + 2] = kept[there ? t + 2 : t]! } index.needsUpdate = true }
  }
  const giveBack = () => { all.forEach((_, i) => bring(i, true)); hidden = null }
  object.addEventListener('removed', giveBack)
  survey()

  const moving = [bodies, labels, faces].map((m) => ({ g: m.geometry, p: (m.geometry.attributes.position as THREE.BufferAttribute).clone(), n: (m.geometry.attributes.normal as THREE.BufferAttribute).clone() }))
  faces.visible = false; for (const m of [bodies, labels, faces]) m.frustumCulled = false
  /** One of them turned on its own middle by `a`, or out of sight under the floor. */
  function place(o: One, a: number, away: boolean, up = 0) {
    const c = Math.cos(a), s = Math.sin(a)
    ;[o.body, o.print, o.front].forEach(([from, count], k) => {
      const { g, p, n } = moving[k]!, P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute
      for (let i = from; i < from + count; i++) { const x = p.getX(i) - o.x, z = p.getZ(i) - o.z; P.setXYZ(i, o.x + x * c + z * s, away ? -5 : p.getY(i) + up, o.z + z * c - x * s); N.setXYZ(i, n.getX(i) * c + n.getZ(i) * s, n.getY(i), n.getZ(i) * c - n.getX(i) * s) }
      P.needsUpdate = N.needsUpdate = true
    })
  }
  const front = all.map((o, i) => [o, i] as const).filter(([o]) => o.face === 0 && !o.gone).sort(([a], [b]) => a.row - b.row || a.x - b.x)
  const packs: Packs = {
    items: front.map(([o]) => ({ x: o.x, y: o.y, row: o.row })),
    turn(k, u) {
      const [o, i] = front[k]!, done = u >= 1; faces.visible = true
      place(o, Math.PI * u * u * (3 - 2 * u), done, 0.014 * Math.sin(Math.PI * Math.min(1, u))); bring(i, done)
    },
    reset() { faces.visible = false; all.forEach((o, i) => { if (!o.gone) place(o, 0, false); bring(i, false) }) },
  }
  object.userData.packs = packs
  return { object, look: [-1.9, 0.98, 1.6], mode() { takeAway() } }
}

/** The stockroom door, open a crack. A bulb is on in there. */
export function stockAjar(): Piece {
  const object = new THREE.Group(); object.position.set(-3.9, 0, -3.36); const flick = uniform(1)
  const lamp = { at: new THREE.Vector3(-3.62, 1.72, -4.05), colour: [2.6, 1.42, 0.6] as [number, number, number], reach: 0.95, level: flick }, inside = lampMaterial(lampLight([lamp], vec3(0.12, 0.1, 0.15)))
  const room = [box('#6d5340', [2.0, 0.04, 1.7], [0.1, -0.02, -0.95]), box('#93775a', [2.0, 2.5, 0.04], [0.1, 1.2, -1.75]), box('#93775a', [0.04, 2.5, 1.7], [1.05, 1.2, -0.95]), box('#93775a', [0.04, 2.5, 1.7], [-0.85, 1.2, -0.95]), box('#4a2f27', [2.0, 0.04, 1.7], [0.1, 2.4, -0.95])]
  for (const y of [0.62, 1.22, 1.78]) room.push(box('#5a3a2a', [1.8, 0.035, 0.42], [0.1, y, -1.5])); const c = ['#c08a56', '#a9744a', '#cf9f68', '#8f6a4a']
  for (let i = 0; i < 17; i++) { const row = i % 3, w = 0.2 + 0.14 * noise(i), h = 0.18 + 0.2 * noise(i + 5); room.push(box(c[i % 4]!, [w, h, 0.3], [-0.6 + Math.floor(i / 3) * 0.3 + noise(i + 2) * 0.05, [0.64, 1.24, 1.8][row]! + h / 2, -1.5], [0, (noise(i + 8) - 0.5) * 0.3, 0])) }
  for (const [x, y, z, s] of [[0.55, 0.2, -1.2, 0.4], [0.5, 0.55, -1.22, 0.3], [-0.5, 0.17, -1.3, 0.34]] as const) room.push(box('#b98455', [s, s * 0.9, s], [x, y, z], [0, 0.3, 0]), box('#e8d6a8', [s * 0.2, s * 0.905, s * 1.005], [x, y, z], [0, 0.3, 0]))
  object.add(mesh(join(room), inside)); const temari = paint(new THREE.SphereGeometry(0.075, 20, 14).translate(0.2, 0.076, -0.42), (x, y, z) => new THREE.Color(Math.sin(Math.atan2(z + 0.42, x - 0.2) * 6 + y * 40) > 0.1 ? '#c8372f' : '#f2d9a0')); object.add(mesh(temari, inside, 0.002))
  const bulb = new THREE.MeshBasicNodeMaterial(); bulb.colorNode = vec3(2.3, 1.7, 0.95).mul(flick); object.add(new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8).translate(0.28, 1.72, -0.69), bulb), mesh(tube('#1f1a2b', 0.004, 0.62, [0.28, 2.06, -0.69]), inside))
  // the leaf, as the painted one: five teal planks, two rails, a card
  const T = '#1d4550', planks: THREE.BufferGeometry[] = []; for (let i = 0; i < 5; i++) planks.push(box(i % 2 ? T : '#1a3e4a', [0.176, 2.08, 0.03], [0.095 + i * 0.183, 1.05, 0])); for (const y of [0.35, 1.75]) planks.push(box('#2f6b6c', [0.915, 0.11, 0.028], [0.462, y, 0.026])); planks.push(turned('#a5633a', [[0, 0], [0.035, 0.01], [0.04, 0.035], [0, 0.055]], [0.79, 1.03, 0.016], [Math.PI / 2, 0, 0], 14))
  const leaf = new THREE.Group(); leaf.position.set(-0.462, 0, -0.02); leaf.add(mesh(join(planks), lampMaterial(lampLight([{ at: new THREE.Vector3(-1.6, 2.2, -1.2), colour: [0.95, 0.68, 0.45], reach: 2.6 }, lamp], vec3(0.3, 0.32, 0.4))), 0.002)); const label = drawn(520, 200, (x) => { paper(x, 520, 200, '#efe0bc'); x.fillStyle = '#2a2230'; x.font = '400 110px Sign'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('倉庫', 260, 108); x.fillStyle = '#c8372f'; x.beginPath(); x.arc(260, 20, 9, 0, 7); x.fill() }); leaf.add(new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.2).translate(0.462, 1.45, 0.045), printed(label))); object.add(leaf)
  const w = positionPlace.sub(vec3(-3.9, 0, -3.36)), a = w.x.sub(0.36).sub(w.z.mul(0.12)).abs().div(w.z.mul(0.34).add(0.1)), wedge = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.9).rotateX(-Math.PI / 2).translate(0.4, 0.006, 0.98), glow(vec3(1, 0.52, 0.18).mul(smoothstep(1, 0.55, a)).mul(smoothstep(1.9, 0.1, w.z)).mul(smoothstep(0, 0.05, w.z)).mul(flick).mul(0.7))); wedge.renderOrder = 3; object.add(wedge)
  return { object, look: [0.3, 1.0, 0], update(_dt, t) { leaf.rotation.y = 0.82 + 0.03 * Math.sin(t * 0.8); flick.value = 1 + 0.04 * Math.sin(t * 5.3 + Math.sin(t * 1.9) * 2) } }
}

/** The clock over the shop door. Its painted hands always stood at two; these follow the night. */
export const HOURS: Record<string, number> = { dusk: 18, evening: 21, two: 26, break: 28, dawn: 29.5 }
/** What would otherwise balance on its tip: the dango stands in a cup, the fan in a slotted block, the mask on a little easel.
 *  The places are those of the shop's shelves (places.ts): goodsA 1 and 6, chilled 3. */
function displayStands() {
  const W = '#8b5a3a', D = '#5e3a2a'
  return solid(join([
    turned('#b89a5a', [[0, 0], [0.03, 0], [0.032, 0.008], [0.027, 0.012], [0.027, 0.07], [0.031, 0.075], [0.031, 0.08], [0.006, 0.076], [0, 0.076]], [4.24, 1.1, 0.71], undefined, 20),
    box(W, [0.095, 0.04, 0.06], [-2.04, 1.26, 1.5]), box(D, [0.05, 0.006, 0.02], [-2.04, 1.282, 1.5]),
    box(W, [0.12, 0.018, 0.1], [-2.56, 1.249, 1.12]), box(D, [0.022, 0.15, 0.014], [-2.56, 1.32, 1.155], [-0.12, 0, 0]), box(W, [0.1, 0.012, 0.02], [-2.56, 1.264, 1.085]),
  ]))
}
/** The two green displays of the till: what came in last. The painted ¥0 of the model lies a millimetre behind them. */
function tillDisplay() {
  const SEG: Record<string, string> = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd' }; let sum = 0
  const art = drawn(256, 64, (x) => {
    x.fillStyle = '#1b1622'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#8df0b4'; const t = 6, w = 24, h = 44, gap = 34, s = String(sum), left = 236 - s.length * gap
    ;[...s].forEach((d, i) => { const X = left + i * gap, Y = 10, P: Record<string, [number, number, number, number]> = { a: [X, Y, w, t], b: [X + w - t, Y, t, h / 2], c: [X + w - t, Y + h / 2, t, h / 2], d: [X, Y + h - t, w, t], e: [X, Y + h / 2, t, h / 2], f: [X, Y, t, h / 2], g: [X, Y + h / 2 - t / 2, w, t] }; for (const k of SEG[d]!) x.fillRect(...P[k]!) })
    x.strokeStyle = '#8df0b4'; x.lineWidth = t; const c = left - 24; x.beginPath(); x.moveTo(c - 13, 9); x.lineTo(c, 29); x.lineTo(c + 13, 9); x.moveTo(c, 28); x.lineTo(c, 55); x.moveTo(c - 13, 33); x.lineTo(c + 13, 33); x.moveTo(c - 13, 43); x.lineTo(c + 13, 43); x.stroke()
  })
  const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = texture(art).rgb; const o = new THREE.Group()
  // game_shop.py puts the till at (1.0, .95, -1.66), keys towards the clerk; shop_goods.py leans the clerk's display back 17 degrees, the guest's 8
  for (const [w, h, at, turn, out] of [[0.2, 0.036, [1.055, 1.234, -1.6165], [0.2967, Math.PI, 0], 0.0108], [0.156, 0.04, [1.12, 1.375, -1.54], [-0.1396, 0, 0], 0.0322]] as const) {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.rotation.order = 'YXZ'; q.rotation.set(-Math.abs(turn[0]), turn[1], 0); q.position.set(at[0], at[1], at[2]); q.translateZ(out); o.add(q)
  }
  let book: State | undefined, yen = 0
  const write = (n: number) => { if (n !== sum) { sum = n; art.redraw() } }
  return { object: o, open(s: State) { if (book !== s) { book = s; yen = s.yen; write(0) } }, look() { if (book && book.yen !== yen) { if (book.yen > yen) write(book.yen - yen); yen = book.yen } } }
}
export function clock(): Piece {
  const face = drawn(256, 256, (x) => { x.fillStyle = '#f0e2bf'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.fillStyle = '#2a2230'; x.font = '700 30px Maru'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 12; i++) { const a = (i / 6) * Math.PI, r = i % 3 ? 104 : 96; if (i % 3) { x.beginPath(); x.arc(128 + Math.sin(a) * r, 128 - Math.cos(a) * r, 5, 0, 7); x.fill() } else x.fillText(String(i || 12), 128 + Math.sin(a) * r, 130 - Math.cos(a) * r) } })
  const ink = new THREE.MeshBasicNodeMaterial(); ink.colorNode = vec3(0.03, 0.02, 0.04); const hand = (l: number, w: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).translate(0, l * 0.42, 0), ink); return m }
  const g = new THREE.Group(), h = hand(0.085, 0.017), m = hand(0.125, 0.01); h.position.z = 0.003; m.position.z = 0.005; g.add(new THREE.Mesh(new THREE.CircleGeometry(0.143, 32), printed(face, true)), h, m); g.position.set(0, 2.74, 3.481); g.rotation.y = Math.PI
  let now = 18, goal = 18; const till = tillDisplay()
  const o = new THREE.Group(); o.add(g, displayStands(), till.object) // the clock is the one piece that always hangs in the shop
  return { object: o, look: [0, 2.74, 3.481], mode(_n, instant, s) { till.open(s); goal = HOURS[s.phase] ?? 21; if (goal < now) now = goal; if (instant) now = goal }, update(dt) { till.look(); till.object.visible = !era.old; now += (goal - now) * (1 - Math.exp(-dt * 1.1)); h.rotation.z = -(now / 12) * Math.PI * 2; m.rotation.z = -now * Math.PI * 2 } }
}
