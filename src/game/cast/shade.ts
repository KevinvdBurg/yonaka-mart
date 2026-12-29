// Lamplight on the drawn people. Every drawing has a small picture of its form beside it (tools/game/cast/kit/form.js): which way the
// paint faces, and what the head, the arms and the hem keep the light from. Here that meets the lamps of the place somebody stands in.
// One graph per material, made once. Per frame only a handful of numbers per person change.
import * as T from 'three/webgpu'
import { dFdx, dFdy, float, max, mix, positionGeometry, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl'
import { frameOf } from '../../engine/frame'
import type { Place } from '../contracts'

type N = any
/** 1 below `a`, 0 above `b`. (smoothstep with its edges swapped is undefined on some machines.) */
const down = (a: number, b: number, x: N): N => float(1).sub(smoothstep(a, b, x))
type Lamp = { at: [number, number, number]; color: string; power: number }
type Air = {
  lamps: Lamp[]
  /** The colder light: a window, the moon, the fridges. */ cool: Lamp[]
  /** What is everywhere, from the lamps and from the night. */ warm: [number, number, number]; dim: [number, number, number]
  /** What floor and counter send back up. */ floor: string
}
const lamp = (x: number, y: number, z: number, power: number, color = '#ffb566'): Lamp => ({ at: [x, y, z], color, power })
const FAR = 40 // the moon and the sun: so far off that walking changes nothing
const sky = (x: number, y: number, z: number, power: number, color: string): Lamp => ({ at: [x * FAR, y * FAR, z * FAR], color, power })
// The lamps are those of the Blender scenes, in the coordinates of each place.
const airs: Record<Place, Air> = {
  shop: {
    lamps: [lamp(-2.3, 2.12, 1.05, 1), lamp(2.3, 2.12, 1.05, 1), lamp(0, 2.2, 2.2, 1.1, '#ff9a58'), lamp(-3.2, 2.18, -0.55, 0.9), lamp(3.2, 2.18, -0.55, 0.9), lamp(-1.2, 1.95, -1.62, 1.1, '#ffbd70'), lamp(1.2, 1.95, -1.62, 2, '#ffbd70')], // painters choose a side: the lantern at your left hand leads
    cool: [lamp(4.1, 1.3, 0.5, 1.5, '#cfeee0'), lamp(-2.7, 1.55, 4, 1.1, '#7da4e6'), lamp(2.8, 1.55, 4, 1.1, '#7da4e6'), lamp(0, 1.4, 4, 0.8, '#7da4e6')],
    warm: [0.33, 0.25, 0.19], dim: [0.15, 0.17, 0.18], floor: '#e08a48',
  },
  room: { lamps: [lamp(1.34, 0.95, -1.3, 1.5), lamp(0.4, 2.1, 0.4, 0.8)], cool: [lamp(0.5, 1.4, -2.2, 1.2, '#7da4e6')], warm: [0.5, 0.4, 0.32], dim: [0.14, 0.16, 0.22], floor: '#c97c48' },
  street: {
    lamps: [lamp(-2.57, 1.7, 2.7, 2), lamp(2.8, 1.7, 2.7, 2), lamp(0.2, 1.4, 2.7, 1.6), lamp(-4.3, 2.3, 3.8, 0.8), lamp(-2.35, 2.3, 3.8, 0.8, '#ff7a48'), lamp(2.35, 2.3, 3.8, 0.8, '#ff7a48'), lamp(4.3, 2.3, 3.8, 0.8), lamp(4.8, 3.9, 4.05, 1.4, '#ffd08c')],
    cool: [sky(-0.5, 0.52, -0.69, 1, '#8fb6e8')], warm: [0.3, 0.24, 0.2], dim: [0.33, 0.38, 0.46], floor: '#b98068',
  },
  bridge: { lamps: [lamp(-1.62, 1.05, 3.05, 1.5, '#ffab4e'), lamp(1.55, 1.05, 3.35, 1.5, '#ffab4e'), lamp(-3.6, 2.4, 6.2, 1.2, '#ffbd72')], cool: [sky(-0.68, 0.55, 0.3, 1.15, '#9adfe6')], warm: [0.24, 0.19, 0.15], dim: [0.36, 0.44, 0.5], floor: '#7f95a0' },
  stop: { lamps: [lamp(-4.3, 2.45, 0.2, 2), lamp(-1.6, 2.2, 2.1, 1.3, '#ffc070'), lamp(2.6, 2.7, 0.6, 1.2, '#ffbd70')], cool: [sky(0.35, 0.6, -0.55, 1, '#a2d8e6')], warm: [0.32, 0.26, 0.2], dim: [0.32, 0.38, 0.46], floor: '#a88a78' },
  hill: { lamps: [lamp(5.2, 1.9, 0.6, 1.8, '#ffa64a'), lamp(4.1, 1.8, -0.2, 1.4), lamp(0, 2.2, -8, 0.7, '#ffab52')], cool: [sky(-0.55, 0.55, 0.55, 1.1, '#a8cfe8')], warm: [0.22, 0.18, 0.14], dim: [0.38, 0.44, 0.52], floor: '#7c8a94' },
  // the hearth of the tea room, the lamp over the loom, and the evening in the windows on the street side
  tower: { lamps: [lamp(-0.2, 6.5, 3, 1.3, '#ffb060'), lamp(-0.2, 7.9, 2.6, 1), lamp(3, 8.5, 1.4, 1.2)], cool: [lamp(-0.2, 7.2, 4.8, 1, '#7da4e6'), lamp(3.1, 8, 3.9, 1, '#7da4e6')], warm: [0.48, 0.38, 0.3], dim: [0.14, 0.16, 0.22], floor: '#c97c48' },
}
/** Where nobody has said where they are: a picture on a page, a test. */
const plain: Air = { lamps: [lamp(-2, 2.6, 2.6, 2, '#ffd9a8')], cool: [lamp(3, 1.6, -1.5, 1, '#a9c4ea')], warm: [0.42, 0.38, 0.34], dim: [0.26, 0.27, 0.3], floor: '#d8a070' }
const sun: Record<'in' | 'out', Lamp> = { in: lamp(0.6, 1.9, 4.6, 3, '#ffb684'), out: sky(-0.82, 0.42, 0.25, 1.9, '#ffae84') }
const candle = lamp(0.56, 1.0, -1.44, 2.2, '#ff9d42')

/** The light of the hour, the same numbers the painted scenery gets. Once a frame, before the people are updated. */
export const castLight = {
  warm: [1, 1, 1] as [number, number, number], cool: [1, 1, 1] as [number, number, number],
  /** 0 night, 1 a sun that has just come up. */ dawn: 0, /** 1 while a candle is all there is. */ candle: 0, told: false,
  set(lights: { warm: [number, number, number]; cool: [number, number, number] }, dawn: number, byCandle: boolean, dt = 1 / 60) {
    for (let i = 0; i < 3; i++) { this.warm[i] = lights.warm[i]!; this.cool[i] = lights.cool[i]! }
    this.dawn = dawn; this.candle += ((byCandle ? 1 : 0) - this.candle) * (1 - Math.exp(-dt * 4)); this.told = true
  },
}

/** The hand of the painter, the same for everybody: broad dabs, the tooth of the paper, and the hairs of a dry brush. It repeats after a metre. */
let hand: T.DataTexture | undefined
function brush() {
  if (hand) return hand
  const n = 256, out = new Uint8Array(n * n * 4)
  /** Noise that fits onto itself, `px` by `py` bumps on the tile. */
  const net = (px: number, py: number, seed: number) => {
    const v = Float32Array.from({ length: px * py }, (_, i) => { const x = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453; return x - Math.floor(x) }), s = (u: number) => u * u * (3 - 2 * u)
    return (x: number, y: number) => { const a = (x / n) * px, b = (y / n) * py, i = Math.floor(a), j = Math.floor(b), u = s(a - i), w = s(b - j), at = (k: number, l: number) => v[(l % py) * px + (k % px)]!; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w }
  }
  const broad = net(7, 6, 1), mid = net(17, 15, 2), edge = net(43, 41, 3), tooth = net(128, 128, 4), pulp = net(61, 67, 5), hairs = net(150, 9, 6), load = net(13, 7, 7)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = broad(x, y) * 0.55 + mid(x, y) * 0.33 + edge(x, y) * 0.12, dab = Math.min(1, Math.max(0, (d - 0.36) / 0.28)), i = (y * n + x) * 4 // pushed apart, so a dab has an edge
    out[i] = 255 * dab; out[i + 1] = 255 * (tooth(x, y) * 0.6 + pulp(x, y) * 0.4); out[i + 2] = 255 * Math.min(1, hairs(x, y) * (0.5 + load(x, y))); out[i + 3] = 255
  }
  hand = new T.DataTexture(out, n, n, T.RGBAFormat); hand.wrapS = hand.wrapT = T.RepeatWrapping; hand.magFilter = T.LinearFilter; hand.minFilter = T.LinearMipmapLinearFilter; hand.generateMipmaps = true; hand.needsUpdate = true
  return hand
}

export type Shade = {
  /** The drawing's own colour (linear), lit. `y`: 0 at the feet, 1 at the crown. `grain`: any slow noise from -1 to 1, so no edge of light is a clean curve. */
  lit(ink: N, form: T.Texture | null, y: N, grain: N, /** Where this is on the drawing, in metres: it stays when the body moves. */ on?: N): N
  /** After the figure has been placed and turned. */
  update(object: T.Object3D, dt: number): void
  /** Which way their shadow falls on the ground, as the figure itself sees it, and how much of the light comes from one side: at most 1 long. */ readonly falls: T.Vector2
}
/** `chest`: metres up to where the light is measured. `own`: how much of this one is its own light and takes no shadow, 0..1. */
export function createShade(chest: number, own = 0, tall = chest / 0.72, /** People: the same paint as the scenery round them, less shine, and a shadow with a colour under chin, hair and sleeves. */ person = false): Shade {
  const keyDir = uniform(new T.Vector3(-0.4, 0.6, 0.7)), key = uniform(new T.Color(0.5, 0.4, 0.3)), sideDir = uniform(new T.Vector3(0.7, 0.3, -0.6)), side = uniform(new T.Color(0.2, 0.25, 0.3)),
    all = uniform(new T.Color(0.7, 0.66, 0.62)), up = uniform(new T.Color(0.2, 0.12, 0.06)), desk = uniform(0), healthy = uniform(new T.Color(1, 1, 1)), human = uniform(person ? 1 : 0), dusk = uniform(new T.Color(0.6, 0.55, 0.62))
  let first = true
  const falls = new T.Vector2(), fall = new T.Vector2()
  const d = new T.Vector3(), c = new T.Color(), way = new T.Vector3(), sum = new T.Color(), near = [new T.Vector3(), new T.Vector3()], shine = [new T.Color(), new T.Color()], ground = new T.Color(), skin = new T.Color()
  /** All lamps together, as one direction and one colour in `near[k]` and `shine[k]`. */
  function gather(k: 0 | 1, lamps: Lamp[], extra: Lamp | null, more: number, o: T.Object3D, scale: [number, number, number]) {
    way.set(0, 0, 0); sum.setRGB(0, 0, 0); let total = 0
    for (let i = 0; i <= lamps.length; i++) {
      const l = i < lamps.length ? lamps[i]! : extra; if (!l) continue
      d.set(l.at[0] - o.position.x, l.at[1] - o.position.y - chest, l.at[2] - o.position.z); const far = d.length(), w = ((l.power * (i < lamps.length ? 1 : more)) / (far > FAR / 2 ? 1 : 0.55 + far * far * 0.32)) ** 1.7; if (w <= 0) continue // the nearest one leads
      way.addScaledVector(d, w / (far || 1)); c.set(l.color).lerp(PALE, k ? 0.1 : 0.4); sum.r += c.r * w; sum.g += c.g * w; sum.b += c.b * w; total += w
    }
    if (total < 1e-4) { near[k]!.set(0, 1, 0.3).normalize(); shine[k]!.setRGB(0, 0, 0); return }
    const amount = Math.min(1, 0.35 + total * 0.5) / total
    // painted light comes from a side: what stands left or right counts for more than what is in front
    near[k]!.copy(way).normalize().applyAxisAngle(T.Object3D.DEFAULT_UP, -o.rotation.y); if (!k) fall.set(-near[0]!.x, -near[0]!.z).multiplyScalar(Math.min(1, way.length() / total) / Math.max(0.6, near[0]!.y + 0.5)); near[k]!.x *= 2.8; near[k]!.z = near[k]!.z * 0.42 + (k ? 0 : 0.08); near[k]!.normalize()
    shine[k]!.setRGB(sum.r * amount * scale[0], sum.g * amount * scale[1], sum.b * amount * scale[2])
  }
  return {
    falls,
    lit(ink, form, y, grain, on) {
      if (!form) return ink.mul((all as N).add(vec3(key as N).mul(0.55)))
      const f: N = texture(form, uv()), at: N = uv(), p: N = positionGeometry.xy
      // an arm that is raised takes its form with it: which way is the drawing's own "right" here?
      const px: N = dFdx(p), py: N = dFdy(p), ux: N = dFdx(at), uy: N = dFdy(at), det: N = ux.x.mul(uy.y).sub(uy.x.mul(ux.y)), t: N = px.mul(uy.y).sub(py.mul(ux.y)).mul(det.sign()), len = t.length()
      const right: N = mix(vec2(1, 0), t.div(max(len, 1e-9)), smoothstep(1e-10, 1e-9, len))
      const flat: N = f.xy.mul(2).sub(1.004), n: N = vec3(flat.x.mul(right.x).sub(flat.y.mul(right.y)), flat.x.mul(right.y).add(flat.y.mul(right.x)), float(1).sub(flat.dot(flat)).max(0.02).sqrt())
      const open: N = mix(f.z, 1, own), at0: N = (on ?? positionGeometry).xy, dabs: N = texture(brush(), at0.mul(0.95)), fine: N = texture(brush(), at0.mul(2.7).add(0.37)), blot: N = dabs.r.sub(0.5).add(fine.r.sub(0.5).mul(0.3)),
        // hardly any of it on a face, or it looks unwashed
        calm: N = mix(1, mix(0.22, 0.42, human), smoothstep((chest - 0.09) / tall, (chest + 0.01) / tall, y)), rag: N = blot.mul(0.17).add(fine.b.sub(0.4).mul(0.07)).mul(calm).mul(mix(1, 1.45, human)),
        // a half dry brush pulled down over the cloth, broken off where the hand was lifted. It lies on the drawing, so it goes where the figure goes
        dry: N = texture(brush(), at0.mul(vec2(1.15, 0.5)).add(0.21)).b, load: N = smoothstep(0.35, 0.75, texture(brush(), at0.mul(1.6).add(0.63)).r), hair: N = dry.sub(0.46).mul(load.mul(0.85).add(0.15)).mul(calm.sub(0.3).div(0.7).max(0)).mul(human) /* none of it on a face: there it is scratches */
      // paper-white paint would burn out under the lamps
      const pale: N = mix(1, 0.74, smoothstep(0.35, 0.9, ink.dot(vec3(0.3, 0.59, 0.11))))
      // three tones, laid beside each other as with gouache: in the shade, lit, and where the lamp really looks at it
      const x: N = n.dot(keyDir as N).add(rag), light: N = smoothstep(-0.18, 0.06, x).mul(0.38).add(smoothstep(0.24, 0.46, x).mul(0.34)).add(smoothstep(0.58, 0.82, x).mul(0.28))
      const z: N = n.dot(sideDir as N).add(rag), aside: N = smoothstep(0.1, 0.34, z).mul(0.5).add(smoothstep(0.5, 0.74, z).mul(0.5))
      const edge: N = smoothstep(0.5, 0.92, float(1).sub(n.z)), rim: N = smoothstep(0.3, 0.8, n.xy.dot((keyDir as N).xy)).mul(edge), back: N = smoothstep(0.25, 0.75, n.xy.dot(vec2((keyDir as N).x.negate(), 0.25))).mul(smoothstep(0.72, 0.95, float(1).sub(n.z)))
      const below: N = down(-0.75, 0.1, n.y), feet: N = mix(0.66, 1, smoothstep(0, 0.2, y)), metres: N = y.mul(uniform(tall))
      // at the counter: dark where they stand against it, and its warm wood shining up under chin and hands
      const against: N = mix(1, mix(0.5, 1, smoothstep(0.82, 1.24, metres.add(rag.mul(0.3)))), desk), board: N = down(-0.6, 0.15, n.y).mul(down(1.02, 1.62, metres)).mul(desk)
      const sumOf: N = (all as N).mul(mix(vec3(0.6, 0.55, 0.56), vec3(1), light)).add((key as N).mul(light.mul(open).mul(1.4))).add((side as N).mul(aside.mul(0.6))).add((up as N).mul(below.mul(down(0.1, 0.75, y).mul(0.7).add(0.3).add(board.mul(1.1)))))
      // the paint itself is not even: thin and warm here, thick and cool there. The lower third takes the colour of the floor
      const low: N = down(0.02, 0.4, y.add(blot.mul(0.12))), pigment: N = mix(vec3(0.93, 0.98, 1.05), vec3(1.06, 1.015, 0.94), blot.mul(calm).add(0.5)).mul(blot.mul(0.17).add(fine.g.sub(0.5).mul(0.11)).mul(calm).add(1))
      // what chin, hair and sleeves keep the light from is one tone, laid in with a brush, in the cooler colour of the place
      const deep: N = down(0.6, 0.84, open.add(rag.mul(0.55)).add(hair.mul(0.12))).mul(human), under: N = mix(vec3(1), dusk as N, deep)
      const shaded: N = ink.mul(pigment).mul(hair.mul(mix(0.36, 0.17, smoothstep(0.3, 0.75, ink.dot(vec3(0.3, 0.59, 0.11))))).add(1)).mul(under).mul(pale).mul(sumOf.add((up as N).mul(low.mul(0.75)))).mul(mix(0.55, 1, open)).mul(feet).mul(against)
      // along the edge the paper itself catches it, also where there is only a dark line
      const shown: N = shaded.add((key as N).mul(rim.mul(open).mul(mix(0.09, 0.03, human))).mul(ink.mul(0.8).add(0.12))).add((key as N).mul(back.mul(open).mul(mix(0.25, 0.13, human))).mul(ink.mul(0.85).add(0.1))).add((side as N).mul(edge.mul(smoothstep(0.2, 0.8, z)).mul(0.12)).mul(ink.mul(0.8).add(0.14)))
      return (own ? mix(shown, ink.mul((all as N).add((key as N).mul(0.6))), own) : shown).mul(healthy)
    },
    update(o, dt) {
      const place = frameOf(o)?.id, a = place ? airs[place] : plain, inside = place === 'shop' || place === 'room' || place === 'tower', L = castLight, told = L.told && !!place, W = told ? L.warm : ONE, C = told ? L.cool : ONE, dawn = told ? L.dawn : 0, flame = told && place === 'shop' ? L.candle : 0
      gather(0, flame > 0.5 ? NONE : a.lamps, flame > 0.01 ? candle : null, flame, o, W) // the lamps are out: only the flame gives a side
      if (flame > 0.01) { c.set(candle.color); shine[0]!.lerp(c.multiplyScalar(0.75), flame) }
      gather(1, a.cool, dawn > 0.01 ? (inside ? sun.in : sun.out) : null, dawn, o, C)
      shine[0]!.multiplyScalar(1 - 0.4 * dawn); shine[1]!.multiplyScalar(0.62 + 0.5 * dawn)
      desk.value = place === 'shop' && o.position.z < 0.1 && o.position.z > -1.2 ? 1 - Math.max(0, (o.position.z + 0.5) / 0.6) : 0
      const k = first || dt > 0.2 ? 1 : 1 - Math.exp(-dt * 6); first = false
      ;(keyDir.value as T.Vector3).lerp(near[0]!, k).normalize(); (sideDir.value as T.Vector3).lerp(near[1]!, k).normalize()
      falls.lerp(fall.clampLength(0, 1), k); key.value.lerp(shine[0]!, k); side.value.lerp(shine[1]!, k)
      // never so dark that a face is lost
      c.setRGB(a.warm[0] * W[0] + a.dim[0] * C[0] + 0.05 + dawn * 0.1, a.warm[1] * W[1] + a.dim[1] * C[1] + 0.05 + dawn * 0.06, a.warm[2] * W[2] + a.dim[2] * C[2] + 0.06 + dawn * 0.05); all.value.lerp(c, k)
      // the colour of a shadow: what is everywhere, without the lamp. By one candle, or where the whole room is dim, it is hardly there, or a chin is a hole
      { const r = a.dim[0] * C[0], g = a.dim[1] * C[1], b = a.dim[2] * C[2], m = Math.max(r, g, b, 0.01), weak = 1 - 0.55 * flame; dusk.value.lerp(c.setRGB(1 - (1 - (0.46 + 0.2 * r / m)) * weak, 1 - (1 - (0.42 + 0.2 * g / m)) * weak, 1 - (1 - (0.46 + 0.24 * b / m)) * weak), k) }
      // at two the room turns teal; skin and pale fur keep the colour of the lamp, or people look ill
      const teal = inside && told ? Math.min(1, Math.max(0, (0.86 - C[0] / C[1]) / 0.16)) : 0
      healthy.value.lerp(skin.setRGB(1 + 0.3 * teal, 1 - 0.03 * teal, 1 - 0.16 * teal), k)
      ground.set(a.floor); c.setRGB(ground.r * 0.42 * W[0], ground.g * 0.42 * W[1], ground.b * 0.42 * W[2]); up.value.lerp(c, k)
    },
  }
}
const NONE: Lamp[] = []
const PALE = new T.Color(1, 0.9, 0.78)
const ONE: [number, number, number] = [1, 1, 1]

/** The soft dark mark somebody leaves on the edge of the counter they stand at. A child of the figure; place it after the figure has been turned. */
export function createTouch(wide: number, fade: N) {
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, color: 0x2a120c }), near = uniform(0), at: N = uv().sub(0.5).mul(2)
  // a round patch, darkest close to them and gone on every side before the plane ends
  m.opacityNode = down(0, 1, vec2(at.x, at.y.sub(0.22).div(at.y.greaterThan(0.22).select(0.78, 1.22))).length()).pow(1.25).mul(near as N).mul(fade)
  const mesh = new T.Mesh(new T.PlaneGeometry(wide, 0.34).rotateX(-Math.PI / 2).rotateY(Math.PI), m); mesh.name = 'touch'; mesh.visible = false
  return {
    mesh,
    /** `seat`: they sit on something this far off the ground, `back` behind where they stand. */
    update(o: T.Object3D, sits = 0, seat = 0, back = 0) {
      mesh.scale.z = 1 + 0.35 * sits
      if (sits > 0.05) { mesh.visible = true; near.value = 0.85 * sits; mesh.position.set(0, seat + 0.004, -back - 0.1); mesh.rotation.y = 0; return }
      const z = o.position.z, on = frameOf(o)?.id === 'shop' ? Math.max(0, 1 - Math.max(0, z + 0.45) / 0.5) : 0
      mesh.visible = on > 0.01 && Math.abs(o.position.x) < 3 && z > -1.25; if (!mesh.visible) return
      near.value = 0.8 * on; mesh.position.set(0, 0.98 - o.position.y, -1.438 - z).applyAxisAngle(T.Object3D.DEFAULT_UP, -o.rotation.y); mesh.rotation.y = -o.rotation.y
    },
    dispose() { mesh.geometry.dispose(); m.dispose() },
  }
}
