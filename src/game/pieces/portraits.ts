// Loose pictures in the tower, where the model has only stand-ins: who hangs in the three frames on the stair, what goes past the
// paper screen in lost and found when nobody is waiting behind it, and the painted cards on the two lines in the post room.
import * as THREE from 'three/webgpu'
import { attribute, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl'
import { inkLine } from '../../engine/ink'
import { positionPlace } from '../../engine/frame'
import { load, sprite } from '../print/art'
import { painted, presentationScale, prop, propTint } from '../props'
import { paper } from '../rooms/lost'
import { one, own, type One } from './behind'
import { drawn, noise, picture, soft, type Piece } from './kit'

// ---- the stair
/** The paper in each frame as it hangs, a little askew, seen from the stair: left top, right top, left bottom, right bottom [x, y], in tower coordinates; and its place on the sheet. */
const FRAMES: { who: string; at: [number, number][]; cut: [number, number, number, number]; wash: [string, string]; /** How much of the paper eyes and mouth take, across. */ broad: number }[] = [
  { who: 'granny', at: [[0.423, 5.617], [0.223, 5.623], [0.416, 5.377], [0.216, 5.383]], cut: [0, 0, 340, 408], wash: ['#c9a06a', '#a8683f'], broad: 0.4 },
  { who: 'taxi', at: [[0.183, 5.747], [0.024, 5.753], [0.177, 5.587], [0.017, 5.593]], cut: [344, 0, 340, 340], wash: ['#8fa394', '#50707a'], broad: 0.46 },
  { who: 'office', at: [[-0.059, 5.687], [-0.259, 5.674], [-0.042, 5.427], [-0.241, 5.414]], cut: [688, 0, 320, 408], wash: ['#d2b27a', '#8c7f63'], broad: 0.46 },
]
const SHEET = [1008, 408] as const, WALL = 1.392
/** Three regulars, painted by somebody who came by. */
export function portraits(): Piece {
  let there = false
  const art = drawn(...SHEET, (x) => {
    FRAMES.forEach(({ who, cut: [X, Y, w, h], wash, broad }, n) => {
      x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.translate(X, Y); x.fillStyle = wash[0]; x.fillRect(0, 0, w, h); x.lineCap = 'round'
      // the ground in broad strokes, darker toward the edges
      for (let i = 0; i < 70; i++) { const u = noise(i + n * 90), v = noise(i + 31 + n * 90), far = Math.hypot(u - 0.5, v - 0.42) * 1.5, a = -0.5 + noise(i + 7) * 0.7, l = 30 + 60 * noise(i + 11); x.globalAlpha = 0.16 + 0.1 * noise(i + 3); x.strokeStyle = noise(i + 60) < far ? wash[1] : i % 3 ? wash[0] : '#f3deb0'; x.lineWidth = 14 + 22 * noise(i + 5); x.beginPath(); x.moveTo(u * w - Math.cos(a) * l, v * h - Math.sin(a) * l); x.lineTo(u * w + Math.cos(a) * l, v * h + Math.sin(a) * l); x.stroke() }
      x.globalAlpha = 1
      const s = there ? sprite(who, 1100) : null
      if (s) { const [a, b, c, d] = s.face, k = (w * broad) / (c - a); x.save(); x.translate(w / 2 - ((a + c) / 2) * k, h * 0.45 - ((b + d) / 2) * k); x.scale(k, k); x.drawImage(s.fill, 0, 0); x.globalAlpha = 0.8; x.drawImage(s.key, 0, 0); x.restore() }
      // dry strokes over it all, and the varnish gone dark at the rim
      for (let i = 0; i < 40; i++) { x.globalAlpha = 0.07; x.strokeStyle = i % 2 ? '#fff0c8' : '#5a3524'; x.lineWidth = 3 + 7 * noise(i + n); const u = noise(i + 17 + n * 50) * w, v = noise(i + 71 + n * 50) * h, l = 16 + 40 * noise(i); x.beginPath(); x.moveTo(u, v); x.quadraticCurveTo(u + l * 0.5, v - 6, u + l, v + 5); x.stroke() }
      x.globalAlpha = 1; const g = x.createRadialGradient(w / 2, h * 0.45, w * 0.32, w / 2, h * 0.5, h * 0.72); g.addColorStop(0, '#0000'); g.addColorStop(1, '#4a281888'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore()
    })
  })
  // each a thin board over the paper of the model, with sides, so no gap shows on a slant
  const pos: number[] = [], tex: number[] = [], ids: number[] = [], front = WALL - 0.0066
  for (const { at, cut: [X, Y, w, h] } of FRAMES) {
    const o = pos.length / 3, q = [[X, Y], [X + w, Y], [X, Y + h], [X + w, Y + h]].map(([a, b]) => [(a! + (a! > X ? -2 : 2)) / SHEET[0], 1 - (b! + (b! > Y ? -2 : 2)) / SHEET[1]])
    for (const z of [front, WALL + 0.002]) at.forEach(([x, y], i) => { pos.push(x, y, z); tex.push(...q[i]!) })
    ids.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); for (const [a, b] of [[0, 1], [1, 3], [3, 2], [2, 0]] as const) ids.push(o + a, o + b, o + a + 4, o + b, o + b + 4, o + a + 4)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(ids); g.computeVertexNormals()
  const m = picture(art, (propTint as any).mul(vec3(0.84, 0.72, 0.58))); m.transparent = false; m.alphaTest = 0; m.opacityNode = null; m.side = THREE.DoubleSide
  const object = new THREE.Mesh(g, m); object.name = 'portraits'; let asked = false
  return { object, look: [0.1, 5.55, front], mode() { if (asked) return; asked = true; void Promise.all(FRAMES.map((f) => load(f.who))).then(() => { there = true; art.redraw() }) } }
}

// ---- lost and found
const PAPER = { x: 4.186, y: 5.055, z0: 0.96, z1: 2.74 }, INK = '#2b1c2e', CELL = [256, 192] as const, STEPS = 8
/** A cat from the side, walking to the right: `u` is how far it is in its step, null when it sits. `tail` -1..1. */
function cat(x: CanvasRenderingContext2D, u: number | null, tail: number) {
  const leg = (X: number, Y: number, at: number, w: number, hind: boolean) => { // forward along the ground, back through the air
    const p = (((u ?? 0) + at) % 1 + 1) % 1, ground = p < 0.62, k = ground ? p / 0.62 : (p - 0.62) / 0.38, foot = X + (ground ? 24 - 48 * k : -24 + 48 * k), lift = ground ? 0 : 15 * Math.sin(Math.PI * k), y = 184 - lift, bend = hind ? -9 : 7
    x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo((X + foot) / 2 + bend, (Y + y) / 2, foot, y); x.stroke(); x.beginPath(); x.ellipse(foot + 4, y, 8, 4.5, 0, 0, 7); x.fill()
  }
  const head = (X: number, Y: number) => { x.beginPath(); x.ellipse(X, Y, 24, 20, 0.1, 0, 7); x.fill(); x.beginPath(); x.ellipse(X + 18, Y + 6, 10, 8, 0, 0, 7); x.fill(); for (const [a, b] of [[-16, -4], [8, 13]] as const) { x.beginPath(); x.moveTo(X + a - 3, Y - 11); x.quadraticCurveTo(X + a - 1, Y - 30, X + (a + b) / 2 - 3, Y - 35); x.quadraticCurveTo(X + b + 2, Y - 26, X + b + 4, Y - 10); x.fill() } }
  if (u === null) {
    x.beginPath(); x.moveTo(74, 188); x.bezierCurveTo(48, 150, 74, 104, 112, 82); x.bezierCurveTo(140, 66, 160, 80, 158, 112); x.bezierCurveTo(157, 150, 158, 170, 160, 188); x.closePath(); x.fill(); x.beginPath(); x.ellipse(98, 164, 38, 26, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(160, 184, 13, 6, 0, 0, 7); x.fill(); head(146, 60)
    x.lineWidth = 12; x.beginPath(); x.moveTo(74, 180); x.bezierCurveTo(44, 188, 26, 182, 20, 164 - 12 * tail); x.stroke(); return
  }
  const bob = 2.5 * Math.sin(u * Math.PI * 4); leg(82, 122 + bob, 0.05, 15, true); leg(168, 122 + bob, 0.3, 13, false); leg(88, 122 + bob, 0.55, 16, true); leg(174, 122 + bob, 0.8, 14, false)
  x.beginPath(); x.moveTo(64, 106 + bob); x.bezierCurveTo(74, 80 + bob, 104, 90 + bob, 128, 90 + bob); x.bezierCurveTo(154, 88 + bob, 172, 74 + bob, 190, 84 + bob); x.bezierCurveTo(200, 102 + bob, 188, 134 + bob, 164, 136 + bob); x.bezierCurveTo(130, 134 + bob, 104, 128 + bob, 86, 138 + bob); x.bezierCurveTo(66, 138 + bob, 58, 124 + bob, 64, 106 + bob); x.fill()
  x.lineWidth = 26; x.beginPath(); x.moveTo(180, 96 + bob); x.lineTo(202, 74 + bob); x.stroke(); head(210, 66 + bob * 0.5); x.lineWidth = 11; x.beginPath(); x.moveTo(68, 104 + bob); x.bezierCurveTo(38, 92, 36, 62, 30 + 8 * tail, 34); x.stroke()
}
/** Now and then a cat goes along the foot of the lit paper and sits down half way, or a moth comes to the light. Only shadows: there is nothing to touch. */
export function passing(): Piece {
  const cells = STEPS + 2, sheet = drawn(CELL[0] * cells, CELL[1], (x) => { for (let i = 0; i < cells; i++) soft(x, INK, 5, (q) => { q.save(); q.translate(i * CELL[0], 0); cat(q, i < STEPS ? i / STEPS : null, i < STEPS ? Math.sin((i / STEPS) * 6.283) : i > STEPS ? 1 : -1); q.restore() }) })
  const wings = drawn(128, 128, (x) => soft(x, INK, 4, (q) => { for (const s of [-1, 1]) { q.beginPath(); q.moveTo(64 + s * 3, 58); q.bezierCurveTo(64 + s * 20, 22, 64 + s * 58, 18, 64 + s * 58, 42); q.bezierCurveTo(64 + s * 56, 62, 64 + s * 30, 70, 64 + s * 4, 70); q.fill(); q.beginPath(); q.ellipse(64 + s * 22, 80, 20, 15, s * 0.6, 0, 7); q.fill() } q.beginPath(); q.ellipse(64, 66, 5, 21, 0, 0, 7); q.fill() }))
  const frame = uniform(0), onPaper = (q: any) => smoothstep(PAPER.z0, PAPER.z0 + 0.03, positionPlace.z).mul(smoothstep(PAPER.z1, PAPER.z1 - 0.03, positionPlace.z)).mul(q)
  const shade = (a: any) => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, color: INK }); m.opacityNode = onPaper(a); return m }
  const W = 0.56, H = (W * CELL[1]) / CELL[0], T = (n: number) => -Math.PI / 2 + (n < 0 ? Math.PI : 0)
  const walker = new THREE.Mesh(new THREE.PlaneGeometry(W, H).translate(0, H / 2, 0), shade(texture(sheet, vec2(uv().x.add(frame).div(cells), uv().y)).a.mul(0.8))), moth = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), shade(texture(wings).a.mul(0.72)))
  const object = new THREE.Group(); object.name = 'passing'; object.add(walker, moth); walker.position.set(PAPER.x, PAPER.y, 0); moth.position.x = PAPER.x; walker.visible = moth.visible = false
  // seen from the room one looks along +x, so to the right is +z
  let what: 'cat' | 'moth' | null = null, clock = 0, next = 3.5, turns = 0, way = 1, z = 0, sat = 0
  const end = () => { what = null; clock = 0; next = 7 + 6 * noise(turns); walker.visible = moth.visible = false }
  return {
    object, look: [PAPER.x, 5.6, 1.85],
    update(dt, t) {
      if (!paper.bare) { if (what || walker.visible) end(); next = 3.5; clock = 0; return }
      if (paper.still) { moth.visible = false; walker.visible = true; walker.rotation.y = T(1); walker.position.z = 2.2; frame.value = STEPS; return } // it only sits there
      clock += dt
      if (!what) { if (clock < next) return; what = turns++ % 2 ? 'moth' : 'cat'; clock = sat = 0; way = noise(turns * 3) > 0.5 ? 1 : -1; z = way > 0 ? PAPER.z0 - 0.3 : PAPER.z1 + 0.3; walker.visible = what === 'cat'; moth.visible = what === 'moth'; walker.rotation.y = T(way) }
      if (what === 'cat') {
        const mid = way > 0 ? z > 2 : z < 1.75
        if (mid && sat < 5) { sat += dt; frame.value = STEPS + (Math.sin(t * 1.7) > 0.4 ? 1 : 0) } else { z += way * 0.34 * dt; frame.value = Math.floor((((z * way) / 0.21) % 1 + 1) % 1 * STEPS) }
        walker.position.z = z; if (z < PAPER.z0 - 0.35 || z > PAPER.z1 + 0.35) end()
      } else {
        const rest = clock > 7 && clock < 12, u = clock < 7 ? clock : 7 + Math.max(0, clock - 12), far = clock < 1.5 ? 1 - clock / 1.5 : clock > 16 ? (clock - 16) / 2 : 0
        moth.position.z = 1.95 + 0.42 * Math.sin(u * 0.9) + 0.1 * Math.sin(u * 3.7) + far * 1.1; moth.position.y = 5.72 + 0.22 * Math.sin(u * 1.3 + 1) + 0.05 * Math.sin(u * 6.1); moth.rotation.set(0, T(1), 0.35 * Math.cos(u * 0.9)); moth.scale.x = rest ? 0.92 + 0.08 * Math.sin(t * 1.5) : 0.25 + 0.75 * Math.abs(Math.sin(t * 17)); if (clock > 18) end()
      }
    },
  }
}

// ---- the post room
const LINES: { z: number; y: number; out: 1 | -1; pegs: number[] }[] = [{ z: 2.35, y: 2.92, out: 1, pegs: [1, 2, 3, 5, 6, 7, 9] }, { z: 3.35, y: 2.96, out: -1, pegs: [1, 3, 4, 5, 7, 8, 9] }]
const CARDS = ['postcard_ferry', 'postcard_bridge', 'postcard_town', 'postcard_light', 'postcard', 'postcard_shop']
/** The cards on the strings under the ceiling, picture side out: one line to whoever comes in, one to whoever leaves. */
export function postLine(): Piece {
  const list: One[] = []
  LINES.forEach(({ z, y, out, pegs }, n) => pegs.forEach((k, i) => {
    const name = CARDS[(i * 5 + n * 2) % CARDS.length]!, body = prop(name).children[0] as THREE.Mesh, s = presentationScale(name) * 1.06, high = y - 0.09 * Math.sin((Math.PI * k) / 10)
    // on the desk a card leans back against its foot; on the line it hangs straight
    const m = new THREE.Matrix4().compose(new THREE.Vector3(-2.35 + 0.25 * k, high - 0.163, z + out * 0.012), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.47, (out > 0 ? 0 : Math.PI) + 0.12 * (noise(k + n * 20) - 0.5), 0.12 * (noise(k + 5 + n * 20) - 0.5), 'YXZ')), new THREE.Vector3(s, s, s)).multiply(new THREE.Matrix4().compose(new THREE.Vector3(), body.quaternion, body.scale))
    list.push({ g: body.geometry, m, line: 0.0012 })
  }))
  const g = one(list), object = new THREE.Group(); object.name = 'post line'; object.add(new THREE.Mesh(g, painted(false, undefined, own)), new THREE.Mesh(g, inkLine(attribute('swell', 'vec3'), own))); return { object, look: [-1.2, 2.8, 2.85] }
}
