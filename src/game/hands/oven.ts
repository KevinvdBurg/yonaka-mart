/** The microwave at work: a copy of the old one on the back bench, a hair larger, standing exactly over it, but hollow and with a door that opens. */
import * as T from 'three/webgpu'
import { color, mix, uniform, uv } from 'three/tsl'
import { frames } from '../../engine/frame'
import type { HandsHost } from '../contracts'
import { handLight } from './skin'
import { calm, wisp, type stage } from './stage'

// tools/blender/scenes/shop_goods.py microwave(), placed in game_shop.py. Here: x to the right, y up, z towards the clerk
const AT = new T.Vector3(2.0, 0.95, -3.18), SIZE = 1.015
/** The back bench lies in the dusk of the shop, and that shade is baked into the real one. */
const DUSK = new T.Color().setRGB(0.4, 0.3, 0.33), dusk = (tint: string) => '#' + new T.Color(tint).multiply(DUSK).getHexString()
const NOW = { IVORY: '#e2d2ac', TIN: '#b9b4a6', CHROME: '#c9c6bc', BLACK: '#2c2733', INK: '#1f1a2b', IRON: '#4b4a52' }
/** In 1978 it is a wooden warming case with brass on it (pieces/showa.ts). */
const THEN = { IVORY: '#7a4324', TIN: '#9a5830', CHROME: '#d0a850', BLACK: '#5a3019', INK: '#2a1712', IRON: '#a59a84' }

export function oven(s: ReturnType<typeof stage>, host: HandsHost) {
  const old = host.state?.()?.fx === 'showa', { IVORY, TIN, CHROME, BLACK, INK, IRON } = old ? THEN : NOW
  const root = s.group()
  root.matrixAutoUpdate = false
  const rect = (path: T.Path, x0: number, y0: number, x1: number, y1: number, r: number) => {
    path.moveTo(x0 + r, y0); path.lineTo(x1 - r, y0); path.quadraticCurveTo(x1, y0, x1, y0 + r); path.lineTo(x1, y1 - r); path.quadraticCurveTo(x1, y1, x1 - r, y1)
    path.lineTo(x0 + r, y1); path.quadraticCurveTo(x0, y1, x0, y1 - r); path.lineTo(x0, y0 + r); path.quadraticCurveTo(x0, y0, x0 + r, y0)
    return path
  }
  type Box = [number, number, number, number]
  /** A rounded slab, with a window through it if asked. */
  const slab = (outer: Box, inner: Box | null, back: number, front: number, tint: string, p: T.Object3D = root, r = 0.02) => {
    const shape = rect(new T.Shape(), ...outer, r) as T.Shape, edge = Math.min(0.006, (front - back) / 3)
    if (inner) shape.holes.push(rect(new T.Path(), ...inner, Math.min(r, 0.012)))
    const geo = new T.ExtrudeGeometry(shape, { depth: front - back - 2 * edge, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, back + edge)
    return s.solid(geo, dusk(tint), 0, 0, 0, p, false)
  }
  const block = (w: number, h: number, d: number, x: number, y: number, z: number, tint: string, p: T.Object3D = root) => s.shape(dusk(tint), w, h, d, x, y, z, p)
  const knob = (r: number, deep: number, tint: string, x: number, y: number, z: number, p: T.Object3D = root) => {
    const g = s.group(x, y, z, p)
    s.turned(dusk(tint), [[0, 0], [r, 0], [r * 0.94, deep * 0.85], [0, deep]], 0, 0, 0, g).rotation.x = Math.PI / 2
    return g
  }
  /** Lettering as it is painted on the real one. */
  const word = (text: string, tint: string, high: number, x: number, y: number, z: number, p: T.Object3D = root) => {
    const c = document.createElement('canvas'); c.width = 64 * text.length; c.height = 80
    const g = c.getContext('2d')!; g.font = '62px Sign, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = tint; g.fillText(text, c.width / 2, 42)
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace
    const paint = new T.MeshBasicNodeMaterial({ map, transparent: true, depthWrite: false })
    s.own(new T.PlaneGeometry((high * c.width) / 80, high), paint, p).position.set(x, y, z)
  }

  // ---- the cabinet: a shell round a dark hollow
  const hollow: Box = [-0.252, 0.062, 0.102, 0.282]
  for (const x of [-0.24, 0.24]) for (const z of [-0.13, 0.13]) s.turned(dusk('#3a4a50'), [[0, 0], [0.018, 0], [0.018, 0.016], [0, 0.016]], x, 0, z, root)
  slab([-0.28, 0.014, 0.28, 0.326], hollow, -0.14, 0.175, IVORY)
  slab([-0.28, 0.014, 0.28, 0.326], null, -0.175, -0.13, IVORY)
  for (let k = 0; k < 6; k++) for (const x of [-0.2815, 0.2815]) block(0.003, 0.008, 0.08, x, 0.22, 0.06 - k * 0.02, IRON)
  // the walls inside, dark until the lamp is on: brightest on the back wall, over the food
  const heat = uniform(0)
  // just inside the walls of the shell, which its rounded edge draws in a little
  const [x0, y0, x1, y1] = hollow.map((v, i) => v + (i < 2 ? 0.0065 : -0.0065)) as Box, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2
  const liner = (wide: number, high: number, shade: number) => {
    const m = new T.MeshBasicNodeMaterial({ side: T.DoubleSide }), glow = uv().sub(0.5).length().mul(1.5).oneMinus().clamp(0, 1)
    m.colorNode = mix(color('#2c2733').mul(shade), mix(color('#a8561f'), color('#ffd58a'), glow).mul(shade), heat).mul(handLight.goods.mul(0.5).add(0.5))
    return s.own(new T.PlaneGeometry(wide, high), m, root)
  }
  liner(w, h, 1).position.set(cx, (y0 + y1) / 2, -0.129)
  const floor = liner(w, 0.304, 0.8); floor.rotation.x = -Math.PI / 2; floor.position.set(cx, y0 + 0.001, 0.023)
  const roof = liner(w, 0.304, 1.1); roof.rotation.x = Math.PI / 2; roof.position.set(cx, y1 - 0.001, 0.023)
  for (const [x, turn] of [[x0 + 0.001, 1], [x1 - 0.001, -1]] as const) { const side = liner(0.304, h, 0.65); side.rotation.y = (turn * Math.PI) / 2; side.position.set(x, (y0 + y1) / 2, 0.023) }
  // the plate and the bento on it
  s.turned(TIN, [[0, 0], [0.13, 0], [0.14, 0.012], [0, 0.012]], cx, y0, 0.045, root)
  const cold = s.prop('bento', 0.23, cx, y0 + 0.052, 0.05, root), hot = s.prop('bento_hot', 0.23, cx, y0 + 0.052, 0.05, root)

  // ---- the controls
  slab([0.141, 0.032, 0.259, 0.308], null, 0.172, 0.18, TIN, root, 0.008)
  const dials = [[0.225, 0.034], [0.12, 0.026]].map(([y, r]) => {
    const g = knob(r!, 0.018, BLACK, 0.2, y!, 0.181)
    block(0.004, r! * 0.7, 0.003, 0, r! * 0.55, 0.019, '#f3e3c3', g)
    for (let k = 0; k < 9; k++) { const a = ((225 - k * 33.75) * Math.PI) / 180; knob(0.0024, 0.002, INK, 0.2 + (r! + 0.009) * Math.cos(a), y! + (r! + 0.009) * Math.sin(a), 0.181) }
    return g
  })
  if (!old) word('分', INK, 0.02, 0.2, 0.278, 0.182)
  if (!old) word('強', INK, 0.017, 0.2, 0.167, 0.182)
  const bulb = uniform(0), red = new T.MeshBasicNodeMaterial()
  red.colorNode = mix(color('#7a2a22'), color('#ff8a4a'), bulb)
  s.own(new T.SphereGeometry(0.007, 12, 8), red, root).position.set(0.2, 0.058, 0.182)

  // ---- the door, on a hinge at its left edge
  const door = s.group(-0.271, 0, 0.178, root), mid = -0.075 + 0.271
  const pane: Box = [mid - 0.162, 0.066, mid + 0.162, 0.276]
  slab([mid - 0.196, 0.032, mid + 0.196, 0.308], pane, 0, 0.012, TIN, door, 0.012)
  slab(pane, [mid - 0.145, 0.082, mid + 0.145, 0.26], 0.01, 0.018, BLACK, door, 0.014)
  const glass = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
  glass.colorNode = color('#8fb0a6'); glass.opacityNode = uniform(0.1)
  s.own(new T.PlaneGeometry(0.292, 0.18), glass, door).position.set(mid, 0.171, 0.013)
  for (let i = 0; i < 13; i++) block(0.0028, 0.176, 0.002, mid - 0.126 + i * 0.021, 0.171, 0.015, IRON, door)
  for (const [u, y, long] of [[-0.112, 0.224, 0.062], [-0.096, 0.2, 0.034]] as const) block(long, 0.005, 0.002, mid + u, y, 0.02, '#e8fff2', door).rotation.z = 0.85
  const grip = new T.Vector3(mid + 0.181, 0.17, 0.038)
  block(0.016, 0.2, 0.016, grip.x, 0.17, 0.03, CHROME, door)
  for (const y of [0.085, 0.255]) block(0.014, 0.014, 0.024, grip.x, y, 0.018, CHROME, door)
  if (!old) word('あたため', '#d2452f', 0.024, mid, 0.292, 0.0135, door)

  // ---- on top, as on the real one: the cloth and two bowls upside down
  block(0.4, 0.009, 0.24, 0, 0.331, -0.02, '#e8836b')
  for (const [i, tint] of ['#5aa58a', '#3a4d78'].entries())
    s.turned(dusk(tint), [[0.092, 0], [0.095, 0.006], [0.08, 0.045], [0.04, 0.062], [0.036, 0.062], [0.036, 0.072], [0, 0.07]], -0.095 + i * 0.2, 0.336, -0.02, root)

  calm(root)

  // ---- steam: soft wisps, only once the door is open
  const map = wisp()
  const wisps = [0, 1, 2].map(() => {
    const m = new T.MeshBasicNodeMaterial({ map, transparent: true, depthWrite: false, opacity: 0 })
    return s.own(new T.PlaneGeometry(0.07, 0.2), m, root)
  })

  const world = new T.Matrix4(), local = new T.Matrix4(), eye = new T.Vector3(), here = new T.Vector3()
  const at = (p: T.Object3D, v: T.Vector3, out: T.Vector3) => { p.updateWorldMatrix(true, false); return out.copy(v).applyMatrix4(p.matrixWorld) }
  return {
    /** Every frame, so it stays where the room is although it hangs on the camera with the hands. */
    place() {
      world.makeScale(SIZE, SIZE, SIZE).setPosition(AT).premultiply(frames.shop.group.matrix)
      // nowhere near it (the test page has no shop): straight ahead instead
      if (here.setFromMatrixPosition(world).distanceTo(host.camera.getWorldPosition(eye)) > 3.5) world.multiplyMatrices(host.camera.matrixWorld, local.makeTranslation(0, -0.3, -1.1))
      s.root.updateWorldMatrix(true, false)
      root.matrix.copy(s.root.matrixWorld).invert().multiply(world)
      root.matrixWorldNeedsUpdate = true
    },
    run(turn: number, lamp: boolean, done: boolean, open: number) {
      dials[0]!.rotation.z = turn
      heat.value = lamp ? 1 : 0.25 * open
      bulb.value = lamp ? 1 : 0
      cold.visible = !done; hot.visible = done
      door.rotation.y = -1.7 * open
    },
    steam(strength: number, time: number) {
      wisps.forEach((v, i) => {
        const phase = (time * 0.55 + i / 3) % 1
        v.visible = strength > 0
        v.position.set(cx + (i - 1) * 0.07, 0.17 + phase * 0.16, 0.14 + phase * 0.1)
        v.scale.set(0.8 + phase * 0.7, 0.7 + phase * 0.5, 1)
        ;(v.material as T.MeshBasicNodeMaterial).opacity = strength * Math.sin(phase * Math.PI)
      })
    },
    dial: (out: T.Vector3) => at(dials[0]!, new T.Vector3(0, 0, 0.018), out),
    handle: (out: T.Vector3) => at(door, grip, out),
  }
}
