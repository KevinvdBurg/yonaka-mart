// Night 7, before opening: the first post of the stall, made of what the stall is made of (stall.ts), a crate to stand on, and the hammer.
import * as THREE from 'three/webgpu'
import { uniform, vec3 } from 'three/tsl'
import { frames } from '../../engine/frame'
import { box, drawn, join, lampLight, lampMaterial, line, mesh, noise, paint, picture, tube, type V3 } from './kit'
import { lanterns, timber, woodPaint } from './stall'

/** Out in the road, where one sees it from the bed upstairs. */
export const POST: V3 = [-0.6, 0, 10.6]
export const TALL = 1.3
/** The tanuki on his crate (street). */
export const NAILS = new THREE.Vector3(-1.12, 0.4, 10.66)
const W = '#9a6440', D = '#6e4430', IRON = '#3a3338', HOOK: V3 = [POST[0] + 0.36, 1.05, POST[2]]

export function postPiece() {
  const [x, , z] = POST, lit = uniform(0), object = new THREE.Group(); object.name = 'post'; object.visible = false; frames.street.group.add(object)
  const light = lampLight([{ at: new THREE.Vector3(HOOK[0], 0.86, z), colour: [2.0, 1.12, 0.46], reach: 0.8, level: lit }], vec3(0.27, 0.27, 0.36)), wood = woodPaint(light), painted = lampMaterial(light)
  const beam = mesh(timber(W, [0.075, TALL, 0.075], [x, TALL / 2, z]), wood, 0.004); object.add(beam)
  object.add(mesh(join([timber(D, [0.56, 0.05, 0.05], [x + 0.18, 1.12, z]), timber(D, [0.3, 0.035, 0.035], [x + 0.13, 0.99, z], [0, 0, 0.8])]), wood, 0.004))
  const small: THREE.BufferGeometry[] = [line(IRON, [[HOOK[0], 1.1, z], [HOOK[0], 1.06, z], [HOOK[0] + 0.018, 1.035, z], [HOOK[0], 1.02, z], [HOOK[0] - 0.014, 1.035, z]], 0.005, 14)]
  for (let i = 0; i < 4; i++) small.push(line('#c9a868', Array.from({ length: 9 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return [x + 0.054 * Math.sign(Math.cos(a)) * Math.min(1, Math.abs(Math.cos(a)) * 1.4), 1.09 + i * 0.019 + 0.006 * Math.sin(a), z + 0.054 * Math.sign(Math.sin(a)) * Math.min(1, Math.abs(Math.sin(a)) * 1.4)] as V3 }), 0.0095, 24)) // straw rope round the joint
  // river stones round the foot
  const greys = ['#7f7d82', '#69686f', '#928b84', '#5f6468']
  for (let i = 0; i < 13; i++) {
    const up = i > 8, a = i * (up ? 1.75 : 0.7) + 0.3 * noise(i), r = up ? 0.085 : 0.15 + 0.035 * noise(i + 5), size = (up ? 0.062 : 0.078) * (0.85 + 0.4 * noise(i + 11)), g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position!
    for (let k = 0; k < p.count; k++) { const X = p.getX(k), Y = p.getY(k), Zz = p.getZ(k), f = 1 + 0.12 * Math.sin(X * 2.3 + i) * Math.cos(Zz * 2.1 + i * 2) + 0.06 * Math.sin(Y * 4 + i); p.setXYZ(k, X * f * size * 1.25, Y * f * size * 0.8, Zz * f * size) }
    g.rotateY(noise(i + 20) * 6).translate(x + Math.cos(a) * r, up ? 0.125 : 0.05, z + Math.sin(a) * r); g.computeVertexNormals(); const c = new THREE.Color(greys[i % 4]!), moss = new THREE.Color('#5c6b45'); small.push(paint(g, (_x, py) => c.clone().lerp(moss, i % 3 === 0 && py > (up ? 0.14 : 0.07) ? 0.45 : 0).multiplyScalar(0.8 + 0.3 * Math.min(1, py / 0.12)), 0.05))
  }
  // the crate: slats on corner posts, a lid of boards, the festival's mark, nails left lying
  const cx = NAILS.x, cz = 10.62, w = 0.56, d = 0.42, h = NAILS.y, slats: THREE.BufferGeometry[] = []
  for (const s of [-1, 1]) for (const q of [-1, 1]) slats.push(timber(D, [0.04, h - 0.03, 0.04], [cx + s * (w / 2 - 0.035), (h - 0.03) / 2, cz + q * (d / 2 - 0.035)]))
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const y = 0.065 + i * 0.122, c = (i + s) % 2 ? '#a87448' : '#94613d'; slats.push(timber(c, [w, 0.098, 0.016], [cx, y, cz + s * (d / 2 - 0.007)], [0, 0, 0.012 * (noise(i + s) - 0.5)]), timber(c, [d - 0.03, 0.098, 0.016], [cx + s * (w / 2 - 0.007), y, cz], [0, Math.PI / 2, 0])) }
  for (let i = 0; i < 4; i++) slats.push(timber(i % 2 ? '#a06a42' : '#8d5b39', [w + 0.03, 0.022, 0.1], [cx + 0.006 * (i % 3), h - 0.011, cz - 0.16 + i * 0.107]))
  object.add(mesh(join(slats), wood, 0.003))
  const mark = drawn(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = c.fillStyle = '#d8432f'; c.lineWidth = 8; c.beginPath(); c.arc(64, 64, 52, 0, 7); c.stroke(); c.font = '400 70px Brush'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('祭', 64, 68) }), stamp = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.25), picture(mark, light)); stamp.rotation.y = Math.PI; stamp.position.set(cx + 0.1, 0.19, cz - d / 2 - 0.0035); object.add(stamp)
  for (let i = 0; i < 7; i++) { const a = noise(i + 40) * 3, X = cx - 0.2 + 0.05 * noise(i + 3) + (i % 3) * 0.035, Z = cz - 0.17 + 0.09 * noise(i + 8), q: V3 = [Math.PI / 2, 0, a]; small.push(tube(IRON, 0.0035, 0.052, [X, h + 0.005, Z], q, 0.0022, 6), tube('#6a6268', 0.0075, 0.004, [X + 0.026 * Math.sin(a), h + 0.006, Z - 0.026 * Math.cos(a)], q, 0.0075, 8)) }
  object.add(mesh(join(small), painted, 0.0025))
  const lamp = lanterns([[HOOK, 0.13, 1]], lit, true); lamp.visible = false; frames.street.group.add(lamp)

  /** Its handle begins in the paw. */
  const hammer = () => { const g = new THREE.Group(), swing = new THREE.Group(); swing.add(mesh(join([timber('#c08a52', [0.026, 0.46, 0.026], [0, 0.17, 0]), timber('#8d5b39', [0.2, 0.095, 0.095], [0, 0.4, 0])]), wood, 0.003), mesh(join([-0.082, 0.082].map((s) => box(IRON, [0.014, 0.101, 0.101], [s, 0.4, 0]))), painted)); g.add(swing); return { g, swing } }
  const held = hammer(), laid = hammer(); held.g.userData.held = true
  laid.g.position.set(cx - 0.37, 0.05, cz - 0.16); laid.swing.rotation.set(0.12, 0.5, 1.5); laid.g.visible = false; object.add(laid.g)
  let there: THREE.Object3D | null = null, angle = 0.8
  return {
    beam,
    /** Puts the hammer in his paw, or on the road beside the crate. */
    hold(who: THREE.Object3D | null) { if (who === there) return; held.g.removeFromParent(); there = who; if (who) { held.g.name = 'gift'; who.add(held.g) } },
    show(on: boolean, done: boolean) { object.visible = lamp.visible = on; laid.g.visible = on && done },
    /** `since`: seconds since the last blow. */
    update(dt: number, since: number, glows: boolean, calm: boolean) {
      lit.value += ((glows ? 1 : 0) - lit.value) * (1 - Math.exp(-dt * 2.2))
      const goal = since < 0.1 ? 1.3 : calm ? 0.8 : since < 0.45 ? 0.62 : 0.8; angle += (goal - angle) * (1 - Math.exp(-dt * (since < 0.1 ? 60 : 9))); held.swing.rotation.z = angle
    },
  }
}
