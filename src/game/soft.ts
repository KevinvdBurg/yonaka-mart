import * as THREE from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { solid } from './props'

/** Things shaped in code: cloth, leaves and the sign on the door. */
const RED = '#c8372f', CREAM = '#f3dcb0'
const noise = (n: number) => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5; return v - Math.floor(v) }
function paint(g: THREE.BufferGeometry, at: (x: number, y: number, z: number, i: number) => THREE.Color) {
  const p = g.attributes.position!, c = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) at(p.getX(i), p.getY(i), p.getZ(i), i).toArray(c, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g.index ? g.toNonIndexed() : g
}
/** A hanging end of the scarf: knitted, slightly wavy, with two cream bands and a fringe. */
function tail(length: number, width: number, sway: number) {
  const g = new THREE.BoxGeometry(width, length, 0.016, 10, 30, 1).translate(0, -length / 2, 0), p = g.attributes.position!
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), u = -y / length; p.setXYZ(i, x * (1 - 0.18 * Math.sin(u * 3.1)) + sway * u * u, y - (u > 0.985 ? (Math.round((x / width + 0.5) * 10) % 2 ? 0.022 : 0) : 0), p.getZ(i) + 0.014 * Math.sin(u * 7 + sway * 20) + 0.004 * Math.cos((x / width) * 14)) }
  const out = paint(g, (x, y) => { const u = -y / length, band = (u > 0.72 && u < 0.79) || (u > 0.85 && u < 0.92) || u > 0.99; return new THREE.Color(band ? CREAM : RED).multiplyScalar(0.92 + 0.12 * Math.sin(x * 420) + (u > 0.7 ? 0 : 0.06 * Math.sin(y * 260))) }); out.computeVertexNormals(); return out
}
function loop(radius: number, thick: number, tilt: number, y: number) {
  const g = new THREE.TorusGeometry(radius, thick, 10, 40).rotateX(Math.PI / 2).scale(1, 1.35, 0.92).rotateZ(tilt).rotateX(tilt * 0.6).translate(0, y, 0)
  const out = paint(g, (x, yy, z) => new THREE.Color(RED).multiplyScalar(0.9 + 0.1 * Math.sin(Math.atan2(z, x) * 46) + 0.05 * Math.sin(yy * 300))); return out
}
/** Your scarf, wound round a neck of the given radius. Origin at the neck. */
export function wornScarf(radius = 0.12) {
  const g = new THREE.Group(), k = radius / 0.12
  const a = tail(0.27 * k, 0.085 * k, 0.03), b = tail(0.19 * k, 0.08 * k, -0.035)
  a.rotateX(-0.16).translate(0.045 * k, -0.01 * k, 0.15 * k); b.rotateX(-0.12).translate(-0.028 * k, -0.01 * k, 0.142 * k)
  const parts = [loop(radius * 1.02, 0.035 * k, 0.1, 0), loop(radius * 0.94, 0.032 * k, -0.13, 0.04 * k), a, b, loop(0.03 * k, 0.022 * k, 0.4, 0).rotateX(1.2).translate(0.012 * k, 0, 0.15 * k)]
  for (const p of parts) p.deleteAttribute('uv')
  g.add(solid(mergeGeometries(parts)!)); return g
}
/** The same scarf over a hook, both ends down. Hangs from its origin, seen from +z. */
export function hungScarf() {
  const long = 0.62, short = 0.47, L = long + short, W = 0.13
  const g = new THREE.BoxGeometry(W, L, 0.012, 18, 84, 1).translate(0, long - L / 2, 0), p = g.attributes.position!, soft = THREE.MathUtils.smoothstep
  // one strip of cloth: gathered where it lies over the hook, falling open below it in three deep folds, the long end in front
  for (let i = 0; i < p.count; i++) {
    const v = p.getX(i) / W, s = p.getY(i), off = p.getZ(i), d = Math.abs(s), front = s > 0 ? 1 : -1, open = 0.36 + 0.5 * soft(d, 0.01, 0.3), fold = 0.011 * (1 - 0.45 * soft(d, 0.1, 0.6)), wave = Math.sin(v * Math.PI * 5 + front * 0.7 + d * 2.2)
    const end = front > 0 ? long : short, u = d / end, over = soft(s, -0.03, 0.03)
    const fringe = u > 0.985 && Math.round((v + 0.5) * 18) % 2 ? 0.02 : 0
    p.setXYZ(i, v * W * open + (front > 0 ? -0.034 : 0.04) * soft(d, 0.01, 0.34) + 0.012 * Math.sin(d * 6 + front), 0.03 - Math.max(0, d - 0.018) - 0.55 * Math.min(d, 0.018) - 0.012 * (1 - soft(d, 0, 0.05)) * Math.abs(v * 2) ** 2 - fringe, 0.02 + 0.05 * over + wave * fold * soft(d, 0, 0.07) + off * (front > 0 ? 1 : 1))
  }
  g.computeVertexNormals(); const out = paint(g.toNonIndexed(), () => new THREE.Color(RED)); const flat = new THREE.BoxGeometry(W, L, 0.012, 18, 84, 1).translate(0, long - L / 2, 0).toNonIndexed().attributes.position!, c = out.attributes.color!, one = new THREE.Color()
  for (let i = 0; i < c.count; i++) {
    const v = flat.getX(i) / W, s = flat.getY(i), front = s > 0 ? 1 : -1, d = Math.abs(s), u = d / (front > 0 ? long : short), wave = Math.sin(v * Math.PI * 5 + front * 0.7 + d * 2.2), band = (u > 0.74 && u < 0.81) || (u > 0.87 && u < 0.94) || u > 0.99
    one.set(band ? CREAM : RED).multiplyScalar((band ? 1.18 + 0.12 * wave : 0.8 + 0.2 * wave * soft(d, 0, 0.07)) * (front > 0 ? 1 : 0.86) + 0.05 * Math.sin(v * 60) + 0.03 * Math.sin(s * 260)); c.setXYZ(i, one.r, one.g, one.b)
  }
  out.deleteAttribute('uv'); const all = new THREE.Group(); all.add(solid(out, 0.0016)); return all
}
/** Ivy up to the chin of a statue this tall. Origin at its foot. */
export function ivy(tall: number, seed: number) {
  const leaves: THREE.BufferGeometry[] = [], shape = new THREE.Shape(); shape.moveTo(0, -0.5); shape.bezierCurveTo(0.7, -0.35, 0.5, 0.25, 0, 0.6); shape.bezierCurveTo(-0.5, 0.25, -0.7, -0.35, 0, -0.5)
  for (let i = 0; i < 95; i++) {
    const u = noise(seed * 200 + i), a = noise(seed * 300 + i) * Math.PI * 2, r = 0.13 + 0.1 * (1 - u) + 0.02 * noise(i), s = 0.055 + 0.05 * noise(seed + i * 3)
    const g = new THREE.ShapeGeometry(shape, 4).scale(s, s, s).rotateX(-0.55 + noise(i + 7) * 0.5).rotateZ((noise(i + 5) - 0.5) * 2.4).rotateY(a).translate(Math.sin(a) * r, u * tall, Math.cos(a) * r)
    const c = new THREE.Color(['#4f8a4c', '#38703f', '#75a552', '#2b5a3f'][i % 4]!); g.deleteAttribute('uv'); leaves.push(paint(g, (_x, y) => c.clone().multiplyScalar(0.75 + 0.35 * (y / tall))))
  }
  const g = new THREE.Group(); g.add(solid(mergeGeometries(leaves)!, 0)); return g
}
/** The board on the shop door. It says the same on both sides, so it is true from the shop and from the street. Hangs from its origin. */
export async function doorSign() {
  await Promise.all([document.fonts.load('400 90px Sign', '営業中'), document.fonts.load('400 40px Maru', 'OPEN')]).catch(() => {})
  const side = (jp: string, en: string, back: string, ink: string) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 300; const x = c.getContext('2d')!
    x.fillStyle = back; x.fillRect(0, 0, 512, 300); for (let i = 0; i < 60; i++) { x.fillStyle = '#5a2c1412'; x.fillRect(0, noise(i) * 300, 512, 1 + 4 * noise(i + 4)) }
    x.strokeStyle = ink; x.lineWidth = 7; x.strokeRect(17, 17, 478, 266); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `400 ${jp.length > 4 ? 70 : 122}px Sign`; x.fillText(jp, 256, 122); x.font = '400 46px Maru'; x.fillText(en, 256, 233)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshBasicNodeMaterial({ map: t })
  }
  const edge = new THREE.MeshBasicNodeMaterial({ color: '#4a2a26' }), W = 0.44, H = 0.258
  const board = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.008) /* flat against the door: when that slides open, it has to pass behind the face of the wall */.translate(0, -0.22, 0), [edge, edge, edge, edge, edge, edge])
  const open = side('営業中', 'OPEN', '#c23d2c', '#ffe9bd'), ready = side('準備中', 'CLOSED', '#e9cf9b', '#3a2a3c'), soon = side('すぐ戻ります', 'BACK SOON', '#e9cf9b', '#3a2a3c')
  const g = new THREE.Group(), string = new THREE.MeshBasicNodeMaterial({ color: '#e7d3a6' }); g.add(board)
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.225, 5), string); r.position.set(s * 0.1, -0.046, 0); r.rotation.z = s * 1.12; g.add(r) }
  // it hangs from a peg on the door itself, so it goes where the door goes; the peg shows on both sides
  const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 8).rotateX(Math.PI / 2), edge); peg.position.y = 0.004; g.add(peg)
  // the words change halfway the turn, when the board is seen on its edge. Turned round it says open
  let shut = ready; const faces = board.material as THREE.Material[]
  const read = () => { faces[4] = faces[5] = Math.abs(g.rotation.y) > Math.PI / 2 ? open : shut }
  g.userData.say = (what: string) => { shut = what === 'backsoon' ? soon : ready; read() }
  read(); board.onBeforeRender = read
  return g
}
