// What hangs in the front windows faces the street. From inside one sees the backs: thin paper with the street's light in it, the writing the wrong way round, and the tape.
// The posters themselves are baked with the shop front (tools/blender/scenes/exterior.py, "posters"); there each has one flat colour behind. These lie on those backs and are only drawn from inside.
import * as THREE from 'three/webgpu'
import { mix, mx_noise_float, smoothstep, texture, uniform, uv, vec3 } from 'three/tsl'
import { frames, positionPlace } from '../../engine/frame'
import { power } from '../places'
import { propTint } from '../props'
import { down, drawn, noise, paper, type Piece } from './kit'

/** middle, half width and half height as baked (measured with rays), the paper, the ink. */
const SHEETS = [
  { x: -3.42, y: 1.229, w: 0.36, h: 0.5, tone: '#d9583a', ink: '#ffe9c8', word: 'おでん' },
  { x: -1.68, y: 1.17, w: 0.32, h: 0.42, tone: '#e9b04a', ink: '#7c2416', word: '肉まん' },
  { x: 3.8, y: 1.19, w: 0.36, h: 0.5, tone: '#ecd6a2', ink: '#8a2c1c', word: '夜食' },
]
const BACK = 3.6815, EDGE = 0.045, PX = 760
/** Sheet number i seen from behind, with room round it for the tape. */
function back(i: number) {
  const s = SHEETS[i]!, W = Math.round((s.w + 2 * EDGE) * PX), H = Math.round((s.h + 2 * EDGE) * PX), e = EDGE * PX, w = W - 2 * e, h = H - 2 * e, n = (k: number) => noise(k + i * 50)
  return drawn(W, H, (x) => {
    const sheet = document.createElement('canvas'); sheet.width = w; sheet.height = h; const p = sheet.getContext('2d')!; paper(p, w, h, s.tone)
    // it was rolled up once, and has hung in the damp: two folds and a wave along the foot
    for (const [at, a] of [[0.34, 0.2], [0.67, 0.16]] as const) { const y = h * at, g = p.createLinearGradient(0, y - 9, 0, y + 9); g.addColorStop(0, '#0000'); g.addColorStop(0.48, `rgba(70,30,15,${a})`); g.addColorStop(0.56, `rgba(255,240,205,${a * 1.6})`); g.addColorStop(1, '#0000'); p.fillStyle = g; p.fillRect(0, y - 9, w, 18) }
    // the ink from the other side: the wrong way round, soft, and only partly through
    p.save(); p.translate(w, 0); p.scale(-1, 1); p.fillStyle = s.ink; p.textAlign = 'center'; p.textBaseline = 'middle'; const size = (h / s.word.length) * 0.78; p.font = `400 ${size}px Brush`
    for (const [dx, dy, a] of [[-3, 1, 0.13], [3, -2, 0.13], [0, 3, 0.13], [0, 0, 0.3]] as const) { p.globalAlpha = a; down(p, s.word, w / 2 + dx, h / 2 - ((s.word.length - 1) * size * 1.02) / 2 + dy, size * 1.02) } p.restore()
    // a sheet that has been carried about: no edge quite straight, one corner come loose
    x.save(); x.beginPath(); const loose = i % 2 ? 0 : 1
    const side = (ax: number, ay: number, bx: number, by: number, k: number) => { for (let j = 0; j <= 7; j++) { const u = j / 7, o = 3.2 * (n(k + j) - 0.3); x.lineTo(ax + (bx - ax) * u + (ay === by ? 0 : o), ay + (by - ay) * u + (ay === by ? o : 0)) } }
    side(e, e, e + w, e, 1); side(e + w, e, e + w, e + h - (loose ? 26 : 0), 11); side(e + w - (loose ? 26 : 0), e + h, e + (loose ? 0 : 26), e + h, 21); side(e, e + h - (loose ? 0 : 26), e, e, 31); x.closePath(); x.clip(); x.drawImage(sheet, e, e); x.restore()
    const cx = loose ? e + w : e, cy = e + h, d = loose ? -1 : 1; x.fillStyle = '#f4dfb4'; x.beginPath(); x.moveTo(cx, cy - 26); x.lineTo(cx + d * 26, cy); x.lineTo(cx + d * 23, cy - 24); x.closePath(); x.fill()
    // tape over the corners, half on the glass
    for (const [k, [u, v]] of ([[0, 0], [1, 0], [0, 1], [1, 1]] as const).entries()) { if (v && u === loose) continue; x.save(); x.translate(e + u * w, e + v * h); x.rotate((u === v ? -0.78 : 0.78) + 0.3 * (n(k + 60) - 0.5)); x.fillStyle = '#f1dfb0'; x.fillRect(-29, -11, 58, 22); x.fillStyle = '#c9a56a66'; x.fillRect(-29, 5, 58, 6); x.fillStyle = '#fffbe8aa'; x.fillRect(-29, -9, 58, 3); x.restore() }
  })
}
/** The menu board on the pavement, over the sill: a wooden frame, a hinge at each end, and what was in the pot, rubbed out with a sleeve. */
const board = () => drawn(560, 420, (x) => {
  x.fillStyle = '#a9713f'; x.fillRect(0, 0, 560, 420); for (let i = 0; i < 26; i++) { x.fillStyle = i % 2 ? '#6d3f2333' : '#e2b27a40'; x.fillRect(0, noise(i) * 46, 560, 1 + 3 * noise(i + 7)); x.fillRect(noise(i + 3) > 0.5 ? noise(i + 9) * 36 : 524 + noise(i + 9) * 36, 0, 2, 420) }
  x.fillStyle = '#4a2a1a'; x.fillRect(36, 46, 488, 374); x.fillStyle = '#35554a'; x.fillRect(42, 52, 476, 368)
  x.fillStyle = '#dfe6d61c'; for (let i = 0; i < 16; i++) { x.beginPath(); x.ellipse(80 + 400 * noise(i + 20), 80 + 200 * noise(i + 31), 90, 13, -0.35, 0, 7); x.fill() }
  x.strokeStyle = '#f0ead4'; x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(70, 118); x.lineTo(492, 108); x.stroke() // a skewer
  x.fillStyle = '#35554a'; x.lineWidth = 8; const bit = (f: () => void) => { x.beginPath(); f(); x.closePath(); x.fill(); x.stroke() }
  bit(() => { x.moveTo(140, 150); x.lineTo(186, 72); x.lineTo(232, 148) }); bit(() => x.ellipse(292, 113, 40, 39, 0, 0, 7)); bit(() => { x.rect(362, 76, 74, 70) })
  x.fillStyle = '#c9a24a'; for (const X of [70, 460]) x.fillRect(X, 6, 34, 34)
})

export function notices(): Piece {
  const object = new THREE.Group(), street = uniform(new THREE.Vector3(1, 1, 1)); object.name = 'notices'
  /** With the power out only the night itself is behind them. */ const lit = mix(vec3(0.13, 0.17, 0.24), vec3(1, 1, 1), power).mul(street)
  for (const [i, s] of SHEETS.entries()) {
    const g = new THREE.PlaneGeometry(s.w + 2 * EDGE, s.h + 2 * EDGE, 10, 12), p = g.attributes.position!
    // it stands a little off the baked back at its loose edges, never behind it
    for (let k = 0; k < p.count; k++) { const u = p.getX(k) / s.w, v = p.getY(k) / s.h; p.setZ(k, 0.012 * Math.max(0, -v) ** 2 * (1 + Math.sin(u * 7 + i * 2)) + 0.004 * Math.abs(u)) }
    const m = new THREE.MeshBasicNodeMaterial({ alphaTest: 0.5 }), t = texture(back(i)), q = uv()
    // the lantern over it shines through from above; the lamps of the shop only just reach this side
    const through = smoothstep(-0.1, 1.05, q.y.add(mx_noise_float(positionPlace.mul(5)).mul(0.16))), fibre = mx_noise_float(positionPlace.mul(vec3(90, 34, 1))).mul(0.07).add(1)
    m.colorNode = t.rgb.mul(mix(vec3(0.42, 0.33, 0.3), vec3(1.22, 0.9, 0.6), through).mul(lit).add(propTint.mul(power.mul(0.11).add(0.03)))).mul(fibre); m.opacityNode = t.a
    const o = new THREE.Mesh(g, m); o.position.set(s.x, s.y, BACK); o.rotation.y = Math.PI; object.add(o)
  }
  const m = new THREE.MeshBasicNodeMaterial(), t = texture(board()); m.colorNode = t.rgb.mul(lit).mul(0.5)
  const o = new THREE.Mesh(new THREE.PlaneGeometry(0.585, 0.413), m); o.name = 'back of the board'; o.position.set(2.062, 0.59, 4.722); o.rotation.set(-0.2515, Math.PI - 0.2094, 0, 'YXZ'); object.add(o)
  return { object, look: [3.8, 1.19, BACK], update() { const c = frames.street.tint; street.value.set(c.r, c.g, c.b) } }
}
