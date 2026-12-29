// The bedroom window has one small thing that differs on each night. Nights 1 (as you found it), 3 (fog), 5 (the lamp of the sign), 10 (the loose curtain) have what they need already.
import * as THREE from 'three/webgpu'
import { smoothstep, texture, vec3 } from 'three/tsl'
import { positionPlace } from '../../engine/frame'
import { propTint, solid } from '../props'
import { drawn, join, line, mesh, paint, picture, tube, turned, type V3 } from './kit'

const LEDGE = 0.785, PANE = -1.852 // the board under the window, and a finger before the glass
/** Folded paper: corners by name, three at a time, seen from both sides. */
function folded(colours: string[], tris: V3[][]) {
  return join(tris.map((t, i) => { const g = new THREE.BufferGeometry(), at = [...t, t[0]!, t[2]!, t[1]!].flat(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.computeVertexNormals(); return paint(g, colours[i % colours.length]!, 0.03) }))
}
const flat = (w: number, h: number, pw: number, ph: number, draw: (x: CanvasRenderingContext2D) => void, light: any = propTint) => { const m = picture(drawn(pw, ph, draw), light); m.side = THREE.DoubleSide; return new THREE.Mesh(new THREE.PlaneGeometry(w, h, 8, 6), m) }

const things: Record<number, () => THREE.Object3D> = {
  // somebody breathed on the glass and drew an umbrella in it
  2() {
    const t = drawn(256, 256, (x) => {
      const g = x.createRadialGradient(128, 130, 30, 128, 130, 122); g.addColorStop(0, '#ffffffe6'); g.addColorStop(0.62, '#ffffffc0'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.save(); x.translate(128, 128); x.scale(1, 0.9); x.translate(-128, -128); x.fillRect(0, 0, 256, 256); x.restore()
      x.globalCompositeOperation = 'destination-out'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 11
      x.beginPath(); x.moveTo(62, 130); x.bezierCurveTo(70, 52, 186, 48, 198, 128); x.quadraticCurveTo(176, 110, 154, 129); x.quadraticCurveTo(130, 110, 107, 131); x.quadraticCurveTo(84, 113, 62, 130); x.stroke()
      x.beginPath(); x.moveTo(130, 126); x.lineTo(133, 188); x.quadraticCurveTo(134, 209, 116, 203); x.stroke()
    }, true)
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), p = texture(t) as any; m.colorNode = vec3(0.34, 0.42, 0.42).mul(propTint); m.opacityNode = p.a.mul(0.6)
    const o = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), m); o.position.set(0.5, 1.0, PANE); return o
  },
  // snow on the board outside
  4() {
    const g = new THREE.SphereGeometry(1, 40, 10), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setXYZ(i, x * 0.79, p.getY(i) * (0.085 + 0.022 * Math.sin(x * 7 + 1) + 0.012 * Math.sin(x * 17)), p.getZ(i) * 0.07) } g.computeVertexNormals()
    const o = mesh(paint(g, '#c9d6e6', 0.03), new THREE.MeshBasicNodeMaterial()), m = o.material as THREE.MeshBasicNodeMaterial, n = smoothstep(0.76, 0.88, positionPlace.y) as any
    m.colorNode = vec3(0.17, 0.25, 0.36).mul(n.mul(0.9).add(0.6)); o.position.set(0.5, 0.78, -1.965); return o
  },
  // a moth on the pane, drawn there by the sign
  6() {
    const o = flat(0.15, 0.12, 192, 154, (x) => { x.fillStyle = '#e6d3a8'; const wing = (s: number) => { x.save(); x.translate(96, 70); x.scale(s, 1); x.beginPath(); x.moveTo(2, -14); x.bezierCurveTo(40, -58, 86, -46, 88, -30); x.bezierCurveTo(84, 0, 52, 8, 34, 8); x.bezierCurveTo(60, 20, 56, 50, 34, 60); x.bezierCurveTo(16, 56, 6, 34, 2, 20); x.fill(); x.fillStyle = '#6d4a34'; x.beginPath(); x.ellipse(56, -22, 9, 6, 0, 0, 7); x.fill(); x.strokeStyle = x.fillStyle = '#8d6a48'; x.lineWidth = 3; x.beginPath(); x.moveTo(2, -22); x.quadraticCurveTo(10, -46, 24, -56); x.stroke(); x.restore() }; wing(1); wing(-1); x.beginPath(); x.ellipse(96, 76, 7, 32, 0, 0, 7); x.fill() }, vec3(0.62, 0.52, 0.36))
    o.position.set(0.42, 1.36, PANE); o.rotation.z = 0.35; return o
  },
  // a pinwheel from the festival, stuck in with the plant
  7() {
    const o = new THREE.Group(), wheel: V3[][] = []; for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3, r = 0.105, at = (b: number, d: number, z = 0): V3 => [Math.cos(b) * d, Math.sin(b) * d, z]; wheel.push([[0, 0, 0.012], at(a, r), at(a + 0.62, r * 0.78, 0.022)], [[0, 0, 0.012], at(a + 0.62, r * 0.78, 0.022), at(a + 0.8, r * 0.36, 0.004)]) }
    const head = solid(folded(['#c23b2b', '#e8c25a', '#efe3c4', '#c9ad84', '#2f6f73', '#7fb0a4'], wheel), 0); head.position.set(0.86, 1.17, -1.66); head.rotation.z = 0.2
    o.add(solid(join([line('#c9a86a', [[1.03, 0.86, -1.7], [0.94, 1.02, -1.68], [0.86, 1.17, -1.668]], 0.0045, 8), tube('#8a2f24', 0.009, 0.012, [0.86, 1.17, -1.645], [Math.PI / 2, 0, 0])]), 0.001), head); return o
  },
  // two cloths and a pair of socks, drying indoors because of the rain
  8() {
    const o = new THREE.Group(), y = 1.6, z = -1.655; o.add(solid(line('#d8c7a0', [[-0.34, y + 0.02, z], [0.4, y - 0.025, z], [1.3, y + 0.02, z]], 0.0035, 16), 0))
    const cloth = (x: number, w: number, h: number, turn: number, draw: (c: CanvasRenderingContext2D) => void) => { const c = flat(w, h, 128, Math.round((128 * h) / w), draw), p = c.geometry.attributes.position!; for (let i = 0; i < p.count; i++) p.setZ(i, 0.012 * Math.sin(p.getX(i) * 46 + turn * 20) * (0.6 - p.getY(i) / h)); c.position.set(x, y - 0.018 - h / 2, z + 0.006); c.rotation.z = turn; o.add(c) }
    cloth(0.16, 0.21, 0.31, 0.02, (x) => { x.fillStyle = '#eee4cb'; x.fillRect(0, 0, 128, 200); x.fillStyle = '#39507e'; for (let i = 0; i < 7; i++) x.fillRect(0, 14 + i * 27, 128, 11) })
    cloth(0.43, 0.19, 0.27, -0.025, (x) => { x.fillStyle = '#b2452f'; x.fillRect(0, 0, 128, 200); x.fillStyle = '#efe0bd'; for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(22 + (i % 3) * 42, 24 + Math.floor(i / 3) * 44, 9, 0, 7); x.fill() } })
    for (const s of [0, 1]) cloth(0.9 + s * 0.1, 0.085, 0.17, 0.05 - s * 0.1, (x) => { x.fillStyle = '#d9b34f'; x.beginPath(); x.moveTo(28, 0); x.lineTo(92, 0); x.lineTo(92, 150); x.quadraticCurveTo(100, 236, 60, 244); x.quadraticCurveTo(4, 250, 6, 214); x.quadraticCurveTo(10, 180, 30, 150); x.fill(); x.fillStyle = '#7a3b2c'; x.fillRect(28, 0, 64, 26) })
    return o
  },
  // a crane, folded out of the register's paper
  9() {
    const tail: V3 = [-0.1, 0.1, 0], neck: V3 = [0.085, 0.115, 0], beak: V3 = [0.122, 0.09, 0], left: V3 = [-0.035, 0.088, 0.125], right: V3 = [-0.035, 0.088, -0.125], front: V3 = [0.04, 0.03, 0], back: V3 = [-0.045, 0.03, 0], foot: V3 = [0, 0, 0], top: V3 = [0, 0.062, 0]
    const o = solid(folded(['#cf4a30', '#b33a26', '#dd6a44', '#efdcb4'], [[front, left, back], [front, right, back], [front, foot, back], [front, neck, foot], [neck, beak, [0.082, 0.1, 0.004]], [back, tail, foot], [front, top, [0, 0.03, 0.03]], [back, top, [0, 0.03, -0.03]]]), 0); o.position.set(0.46, LEDGE, -1.665); o.rotation.y = 0.35; o.scale.setScalar(1.3); return o
  },
  // left for whoever slept through the alarm: three mikan and a cup of tea
  11() {
    const ball = (x: number, y: number, z: number) => [turned('#e0812a', [[0, 0], [0.026, 0.004], [0.04, 0.022], [0.038, 0.042], [0.02, 0.056], [0, 0.054]], [x, y, z]), tube('#4f7a3c', 0.007, 0.004, [x, y + 0.056, z])]
    const o = new THREE.Group(); o.add(solid(join([...ball(0.36, LEDGE, -1.66), ...ball(0.445, LEDGE, -1.675), ...ball(0.4, LEDGE + 0.045, -1.67)]), 0.0014), solid(join([turned('#3f6f78', [[0, 0], [0.026, 0], [0.036, 0.02], [0.038, 0.075], [0.034, 0.075], [0.031, 0.06], [0, 0.058]], [0.58, LEDGE, -1.66])]), 0.0014)); return o
  },
  // the wind has pressed leaves against the glass
  12() {
    const o = new THREE.Group(), leaf = (x: number, y: number, turn: number, size: number, c: string, vein: string) => { const f = flat(size, size, 128, 128, (g) => { g.translate(64, 78); g.fillStyle = c; g.strokeStyle = vein; g.lineWidth = 3; g.beginPath(); for (const [i, l] of [0.62, 0.86, 1, 0.86, 0.62].entries()) { const a = -Math.PI / 2 + (i - 2) * 0.78, r = 66 * l; g.lineTo(Math.cos(a - 0.36) * 24, Math.sin(a - 0.36) * 24); g.lineTo(Math.cos(a - 0.12) * r * 0.7, Math.sin(a - 0.12) * r * 0.7); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + 0.12) * r * 0.7, Math.sin(a + 0.12) * r * 0.7) } g.lineTo(10, 14); g.lineTo(-10, 14); g.closePath(); g.fill(); g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.78; g.moveTo(0, 8); g.lineTo(Math.cos(a) * 46, Math.sin(a) * 46) } g.moveTo(0, 8); g.quadraticCurveTo(4, 30, 14, 44); g.stroke() }); f.position.set(x, y, -1.95); f.rotation.z = turn; o.add(f) }
    leaf(0.36, 1.42, 0.5, 0.13, '#b8472a', '#6d2418'); leaf(0.6, 1.02, -0.9, 0.15, '#cf7a2c', '#7d3c1a'); leaf(0.9, 1.33, 2.2, 0.11, '#a83a2a', '#5e1f18'); leaf(0.17, 1.02, -0.2, 0.1, '#c9952f', '#7d541a'); return o
  },
  // persimmons, peeled and hung to dry
  13() {
    const parts: THREE.BufferGeometry[] = []; for (const [k, x] of [0.34, 0.5].entries()) { parts.push(line('#cdbb91', [[x, 1.78, -1.69], [x + 0.004, 1.4, -1.675], [x, 1.1 + k * 0.07, -1.675]], 0.003, 8)); for (let i = 0; i < 4 - k; i++) { const y = 1.13 + k * 0.075 + i * 0.105, s = i % 2 ? 0.012 : -0.012; parts.push(turned(['#c4622a', '#b9531f', '#cb7032'][(i + k) % 3]!, [[0, 0], [0.018, 0.006], [0.034, 0.03], [0.032, 0.052], [0.016, 0.062], [0, 0.06]], [x + s, y, -1.67]), tube('#6b4a26', 0.015, 0.005, [x + s, y + 0.063, -1.67])) } }
    return solid(join(parts), 0.0014)
  },
  // a second doll beside the first, in a yellow coat: it has to be dry tonight
  14() {
    const x = 0.55, y = 1.33, z = -1.69
    return solid(join([line('#2b2430', [[x, 1.68, z], [x, y + 0.09, z]], 0.002, 2), turned('#e8ddc6', [[0, -0.028], [0.022, -0.018], [0.029, 0.002], [0.021, 0.022], [0, 0.029]], [x, y + 0.062, z]), turned('#dfae35', [[0.056, -0.062], [0.034, -0.02], [0.014, 0.026], [0, 0.032]], [x, y, z]), turned('#dfae35', [[0.034, 0.026], [0.041, 0.05], [0.038, 0.082], [0.018, 0.106], [0, 0.112]], [x, y, z - 0.017]), tube('#1d1a26', 0.004, 0.003, [x - 0.01, y + 0.064, z + 0.028], [Math.PI / 2, 0, 0]), tube('#1d1a26', 0.004, 0.003, [x + 0.01, y + 0.064, z + 0.028], [Math.PI / 2, 0, 0])]), 0.0014)
  },
}

/** What is in the window tonight. Made on its own evening, and out of the way on every other. */
export function sills(room: THREE.Object3D) {
  const made = new Map<number, THREE.Object3D>(); let now = 0
  return (night: number) => {
    if (night === now) return; const old = made.get(now); if (old) old.visible = false; now = night
    let o = made.get(night); if (!o && things[night]) { o = things[night]!(); o.name = 'window ' + night; room.add(o); made.set(night, o) } if (o) o.visible = true
  }
}
